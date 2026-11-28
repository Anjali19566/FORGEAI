from fastapi import FastAPI, File, Form, UploadFile, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from .config import settings
from .database import Base, engine, get_db, ensure_evaluation_column
from . import models
from .documents import process_document
from .pipeline import run_factory
from .rag import DocumentRAG
from .documents import chunk_text
from .llm import generate_json

Base.metadata.create_all(bind=engine)
ensure_evaluation_column()

app = FastAPI(title="FORGEAI API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "FORGEAI", "llm": settings.ollama_model}


@app.post("/api/runs")
async def create_run(
    brief: str = Form(..., min_length=20),
    files: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(status_code=400, detail="Upload at least one source document")

    documents = []
    document_errors = []
    for upload in files:
        content = await upload.read()
        try:
            documents.append(process_document(upload.filename or "unnamed", content))
        except ValueError as exc:
            document_errors.append(str(exc))

    if not documents:
        raise HTTPException(status_code=400, detail="No usable documents: " + "; ".join(document_errors))

    run = models.AgentRun(brief=brief, name="Analyzing agent", status="running", documents=documents)
    db.add(run)
    db.commit()
    db.refresh(run)

    try:
        result = await run_factory(brief, documents)
        run.name = result["agent"].get("agent_name", "Generated Agent")
        run.status = "completed"
        run.initial_score = result["initial_score"]
        run.final_score = result["final_score"]
        run.iterations = len(result["history"])
        run.requirements = result["requirements"]
        run.agent_config = result["agent"]
        run.test_cases = result["tests"]
        run.evaluation_results = result["results"]
        run.iteration_history = result["history"]
        run.report = result["report"]
        db.commit()
        db.refresh(run)
        return {"run_id": run.id, "status": run.status, "summary": result}
    except Exception as exc:
        run.status = "failed"
        run.report = {"error": str(exc)}
        db.commit()
        raise HTTPException(status_code=502, detail=str(exc))


@app.get("/api/runs")
def list_runs(db: Session = Depends(get_db)):
    runs = db.query(models.AgentRun).order_by(models.AgentRun.created_at.desc()).all()
    return [{"id": r.id, "name": r.name, "brief": r.brief, "status": r.status,
             "initial_score": r.initial_score, "final_score": r.final_score,
             "iterations": r.iterations, "created_at": r.created_at.isoformat(),
             "documents": r.documents} for r in runs]


@app.get("/api/runs/{run_id}")
def get_run(run_id: int, db: Session = Depends(get_db)):
    run = db.query(models.AgentRun).filter(models.AgentRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return {"id": run.id, "name": run.name, "brief": run.brief, "status": run.status,
            "initial_score": run.initial_score, "final_score": run.final_score,
            "iterations": run.iterations, "requirements": run.requirements,
            "agent_config": run.agent_config, "test_cases": run.test_cases,
            "evaluation_results": run.evaluation_results,
            "iteration_history": run.iteration_history, "report": run.report,
            "documents": run.documents, "created_at": run.created_at.isoformat()}


@app.post("/api/runs/{run_id}/chat")
async def chat(run_id: int, payload: dict, db: Session = Depends(get_db)):
    run = db.query(models.AgentRun).filter(models.AgentRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    message = str(payload.get("message", "")).strip()
    if not message:
        raise HTTPException(status_code=400, detail="Message is required")

    documents = run.documents or []
    chunks = []
    for document in documents:
        if isinstance(document, dict) and "text" in document:
            chunks.extend(chunk_text(document["text"], document["filename"]))
    if not chunks:
        raise HTTPException(status_code=409, detail="This run has no stored document text for retrieval")

    rag = DocumentRAG()
    rag.build(chunks)
    evidence = rag.retrieve(message, top_k=5)
    context = "\n\n".join(f"SOURCE [{item['filename']}]:\n{item['text']}" for item in evidence)
    system = (run.agent_config or {}).get("system_prompt", "Answer only from source evidence and state when information is unavailable.")
    prompt = f"Question: {message}\n\nEvidence:\n{context}\n\nReturn JSON with answer and citations (filenames). Refuse if the evidence does not support an answer."
    try:
        result = await generate_json(prompt, system)
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    return {"answer": result.get("answer", ""), "citations": result.get("citations", []), "sources": evidence}


@app.get("/api/metrics")
def metrics(db: Session = Depends(get_db)):
    runs = db.query(models.AgentRun).all()
    completed = [run for run in runs if run.status == "completed" and run.final_score is not None]
    scores = [run.final_score for run in completed]
    return {
        "total_agents": len(completed),
        "avg_quality": round(sum(scores) / len(scores), 1) if scores else None,
        "optimization_loops": sum(run.iterations or 0 for run in completed),
        "deployed": sum(1 for run in completed if (run.report or {}).get("remaining_failures") == []),
        "performance": [{"day": f"R{i+1}", "score": score} for i, score in enumerate(scores[-7:])],
    }


@app.get("/api/runs/{run_id}/export")
def export_run(run_id: int, db: Session = Depends(get_db)):
    from fastapi.responses import JSONResponse
    run = db.query(models.AgentRun).filter(models.AgentRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    payload = {
        "agent_name": run.name,
        "original_requirements": run.brief,
        "requirements": run.requirements,
        "agent_config": run.agent_config,
        "test_cases": run.test_cases,
        "evaluation_results": run.evaluation_results,
        "initial_score": run.initial_score,
        "final_score": run.final_score,
        "iterations": run.iteration_history,
        "report": run.report,
        "known_limitations": (run.report or {}).get("known_limitations", []),
    }
    return JSONResponse(payload, headers={"Content-Disposition": f"attachment; filename=forgeai-agent-{run_id}.json"})
