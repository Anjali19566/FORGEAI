import json
import httpx
from .config import settings


async def ollama_generate(prompt: str, system: str = "") -> str:
    payload = {
        "model": settings.ollama_model,
        "prompt": prompt,
        "system": system,
        "stream": False,
        "format": "json",
    }
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(f"{settings.ollama_base_url}/api/generate", json=payload)
            response.raise_for_status()
            return response.json().get("response", "")
    except (httpx.HTTPError, json.JSONDecodeError) as exc:
        raise RuntimeError(
            f"LLM unavailable. Start Ollama and pull '{settings.ollama_model}'. Details: {exc}"
        )


async def generate_json(prompt: str, system: str = "") -> dict:
    response = await ollama_generate(prompt, system)
    try:
        return json.loads(response)
    except json.JSONDecodeError as exc:
        raise RuntimeError("The LLM returned invalid JSON. Re-run or use a JSON-capable model.") from exc
