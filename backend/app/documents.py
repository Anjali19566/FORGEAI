from io import BytesIO
from pathlib import Path
import pandas as pd
from PyPDF2 import PdfReader
from docx import Document


SUPPORTED = {".pdf", ".txt", ".csv", ".docx"}


def process_document(filename: str, content: bytes) -> dict:
    suffix = Path(filename).suffix.lower()
    if suffix not in SUPPORTED:
        raise ValueError(f"Unsupported file type: {suffix}")

    text = ""
    if suffix == ".pdf":
        reader = PdfReader(BytesIO(content))
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
    elif suffix == ".txt":
        text = content.decode("utf-8", errors="replace")
    elif suffix == ".csv":
        frame = pd.read_csv(BytesIO(content))
        text = frame.to_csv(index=False)
    elif suffix == ".docx":
        doc = Document(BytesIO(content))
        text = "\n".join(p.text for p in doc.paragraphs)

    text = text.strip()
    if not text:
        raise ValueError(f"The document '{filename}' contains no readable text")
    return {"filename": filename, "text": text, "chars": len(text)}


def chunk_text(text: str, filename: str, chunk_size: int = 700, overlap: int = 100) -> list[dict]:
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        chunk = text[start:end].strip()
        if chunk:
            chunks.append({"filename": filename, "text": chunk, "start": start, "end": end})
        start += chunk_size - overlap
    return chunks
