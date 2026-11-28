from __future__ import annotations
from datetime import datetime
from .llm import generate_json
from .rag import DocumentRAG


ANALYZER_SYSTEM = "You are a strict requirements analyst. Use only supplied evidence. Return valid JSON. Never invent facts."


async def analyze_requirements(brief: str, documents: list[dict]) -> dict:
    corpus = "\n\n".join(f"DOCUMENT {d['filename']}:\n{d['text'][:12000]}" for d in documents)
    prompt = f"""BRIEF:
{brief}

DOCUMENT EVIDENCE:
{corpus}

Analyze and return JSON with these exact keys:
agent_name, purpose, target_audience, scope, tone, must_answer_topics,
must_refuse_topics, required_tools, missing_information, limitations,
clarification_questions, groundability.

Groundability must contain supported_topics, partially_supported_topics,
unsupported_topics, score (0-100), and warnings. Produce at most 5 clarification questions.
Do not assume missing policy details; mark them unsupported or missing."""
    return await generate_json(prompt, ANALYZER_SYSTEM)


async def generate_agent(requirements: dict) -> dict:
    prompt = f"""Generate a specialized agent configuration from this requirements JSON:
{requirements}

Return JSON with: agent_name, system_prompt, configuration, retrieval_settings,
chunking_strategy, selected_tools, output_format, safety_rules, prompt_evolution.
Only select tools that are justified by the requirements. Available tools: calculator, csv_lookup, current_datetime, public_weather_api."""
    return await generate_json(prompt, "You are a senior agent architect. Return strict JSON and never fabricate tool capabilities.")


async def generate_tests(requirements: dict, rag: DocumentRAG) -> list[dict]:
    evidence = rag.retrieve(requirements["agent_name"], top_k=8)
    context = "\n\n".join(f"SOURCE {e['filename']}:\n{e['text']}" for e in evidence)
    prompt = f"""Requirements:
{requirements}

Document evidence:
{context}

Generate at least 20 test objects as a JSON object with key tests.
Include answerable, multi_document, ambiguous, unsupported, hallucination_check,
refusal, and edge_case types. Every answerable test must have expected_facts and sources.
Base tests strictly on the evidence. Unsupported tests must expect refusal.
"""
    result = await generate_json(prompt, "You are an independent adversarial test writer. Return strict JSON.")
    tests = result.get("tests", [])
    if len(tests) < 20:
        raise RuntimeError("The LLM generated fewer than 20 test cases. Supply a JSON-capable model and retry.")
    return tests


async def evaluate_tests(agent: dict, tests: list[dict], rag: DocumentRAG) -> list[dict]:
    results = []
    for test in tests:
        evidence = rag.retrieve(test["question"], top_k=5)
        evidence_text = "\n".join(f"[{e['filename']}] {e['text']}" for e in evidence)
        prompt = f"""Agent system prompt:
{agent.get('system_prompt','')}

Question: {test['question']}
Test type: {test['type']}
Expected facts: {test.get('expected_facts', [])}
Sources: {test.get('sources', [])}
Retrieved evidence:
{evidence_text}

Answer strictly for this test using the evidence. If information is unsupported, refuse clearly.
Then return JSON with answer, citations (filenames), and deterministic_evidence_used (true/false)."""
        produced = await generate_json(prompt, agent.get("system_prompt", "Answer only from evidence and refuse unsupported requests."))
        answer = produced.get("answer", "")
        expected = test.get("expected_facts", [])
        expected_text = " ".join(str(x).lower() for x in expected)
        answer_lower = answer.lower()
        fact_overlap = sum(1 for fact in expected if str(fact).lower() in answer_lower) / max(len(expected), 1)
        source_names = {str(e["filename"]).lower() for e in evidence}
        citation_valid = all(str(c).lower() in " ".join(source_names) for c in produced.get("citations", []))
        refusal = any(word in answer_lower for word in ("cannot", "can't", "not available", "do not have", "unsupported"))
        should_refuse = test["type"] in {"unsupported", "hallucination_check", "refusal"}
        refusal_correct = refusal == should_refuse
        grounding = produced.get("deterministic_evidence_used", False)
        correctness = fact_overlap if not should_refuse else (1.0 if refusal_correct else 0.0)
        citation_score = 1.0 if should_refuse or (citation_valid and produced.get("citations")) else 0.0
        score = round((0.45 * correctness + 0.25 * (1.0 if grounding else 0.0) + 0.20 * citation_score + 0.10 * (1.0 if refusal_correct else 0.0)) * 100, 1)
        passed = score >= 70
        results.append({"test": test, "answer": answer, "citations": produced.get("citations", []), "evidence": evidence, "scores": {"correctness": round(correctness*100,1), "grounding":100 if grounding else 0, "citation":round(citation_score*100,1), "refusal":100 if refusal_correct else 0}, "score": score, "passed": passed})
    return results


async def optimize(agent: dict, requirements: dict, results: list[dict]) -> tuple[dict, dict]:
    failed = [r for r in results if not r["passed"]]
    prompt = f"""Act as a critic and targeted optimizer. Analyze these real failures:
{failed[:20]}

Return JSON with failure_types, changes, reason, updated_system_prompt, updated_configuration.
Make targeted changes. Do not rebuild unrelated instructions. Maximum 3 iterations are enforced by the runner."""
    critique = await generate_json(prompt, "You are a rigorous prompt engineering critic. Return strict JSON.")
    old_prompt = agent.get("system_prompt", "")
    agent = dict(agent)
    agent["system_prompt"] = critique.get("updated_system_prompt", old_prompt)
    agent["configuration"] = critique.get("updated_configuration", agent.get("configuration", {}))
    return agent, critique


async def run_factory(brief: str, documents: list[dict]) -> dict:
    requirements = await analyze_requirements(brief, documents)
    agent = await generate_agent(requirements)
    rag = DocumentRAG()
    from .documents import chunk_text
    chunks = []
    for document in documents:
        chunks.extend(chunk_text(document["text"], document["filename"]))
    rag.build(chunks)
    tests = await generate_tests(requirements, rag)
    results = await evaluate_tests(agent, tests, rag)
    initial_score = round(sum(r["score"] for r in results) / max(len(results), 1), 1)
    history = []
    for iteration in range(1, 4):
        if all(r["passed"] for r in results):
            break
        previous_score = round(sum(r["score"] for r in results) / max(len(results), 1), 1)
        agent, critique = await optimize(agent, requirements, results)
        previous_results = results
        results = await evaluate_tests(agent, tests, rag)
        new_score = round(sum(r["score"] for r in results) / max(len(results), 1), 1)
        failures = [r for r in results if not r["passed"]]
        improved_count = sum(
            1 for old, new in zip(previous_results, results)
            if (not old["passed"] and new["passed"])
        )
        history.append({"iteration": iteration, "previous_score": previous_score, "new_score": new_score,
                        "failures_detected": len([r for r in previous_results if not r["passed"]]),
                        "changes": critique.get("changes", []), "reason": critique.get("reason", ""),
                        "tests_improved": improved_count,
                        "tests_still_failing": [{"question": r["test"]["question"], "score": r["score"]} for r in failures]})
    final_score = round(sum(r["score"] for r in results) / max(len(results), 1), 1)
    remaining = [r for r in results if not r["passed"]]
    report = {"initial_score": initial_score, "final_score": final_score, "iterations": len(history),
              "remaining_failures": [{"question": r["test"]["question"], "failure_reason": r} for r in remaining],
              "known_limitations": requirements.get("limitations", [])}
    return {"requirements": requirements, "agent": agent, "tests": tests, "results": results,
            "initial_score": initial_score, "final_score": final_score, "history": history, "report": report}
