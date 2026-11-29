# FORGEAI – The Autonomous AI Agent Factory

FORGEAI is a full-stack AI engineering workspace that turns a brief and uploaded documents into a tested, optimized RAG agent.

Hosted app link : https://anjali19566.github.io/FORGEAI/

Demo Video link : https://drive.google.com/file/d/1_wof4vK0GV32xdCIzp3KbElrh7SUozzB/view?usp=drive_link

## Stack
- React + TypeScript + Vite + Tailwind CSS
- Framer Motion, Lucide React, Recharts
- Python + FastAPI
- Ollama-compatible LLM interface
- Sentence Transformers + FAISS
- PyPDF2, python-docx, pandas
- SQLite + SQLAlchemy

## Setup

### Frontend
```powershell
cd frontend
npm install
npm run dev
```

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

Frontend: http://localhost:5173
API docs: http://localhost:8000/docs

## Ollama
Install Ollama and pull a model:
```powershell
ollama pull qwen2.5:3b
```
Configure `OLLAMA_BASE_URL` and `OLLAMA_MODEL` in `backend/.env`.

## Architecture
The backend separates configuration, database models, document processing, LLM integration, RAG, test generation, evaluation, optimization, and tool execution into modular services. The SQLite database records complete runs and iteration history. The frontend has dedicated dashboard, factory, library, lab, chat, and history workspaces.

## Demonstration 1 – HR Assistant
Brief:
> Create an HR assistant that answers employee questions about annual leave, sick leave, parental leave, benefits and insurance using the uploaded documents.

Upload:
- `sample_documents/hr_leave_policy.txt`
- `sample_documents/employee_benefits.txt`

## Demonstration 2 – Benefits Refusal Test
Brief:
> Create a benefits assistant that explains covered benefits and clearly refuses questions for salary or compensation details that are not included in the documents.

Upload `sample_documents/employee_benefits.txt` and ask for unsupported salary information in the chat.

## Agent quality transparency
Trust/quality scores are calculated from real test results:
- 45% answer correctness
- 25% evidence grounding
- 20% source citation validity
- 10% correct refusal behavior

A test passes at 70/100. Unsupported questions must be refused. The factory never claims success when remaining failures exist.

## API
- `GET /api/health`
- `GET /api/metrics`
- `GET /api/runs`
- `GET /api/runs/{id}`
- `POST /api/runs` multipart brief and documents
- `POST /api/runs/{id}/chat`
- `GET /api/runs/{id}/export`
