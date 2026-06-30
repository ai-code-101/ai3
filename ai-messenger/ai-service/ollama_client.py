"""
ollama_client.py

Thin HTTP client around the local Ollama server.

IMPORTANT: Ollama's /api/generate endpoint returns a JSON *dict* like:
    {"model": "qwen2.5:3b", "response": "...", "done": true, ...}

requests.Response.json() returns that as a plain Python dict, so the
generated text must be accessed with dict-style indexing:
    data = response.json()
    text = data["response"]          # correct
NOT attribute access like `response.response` or `data.response`, which
raises AttributeError because dicts don't support dot-notation by default.
This is the dict-vs-object mismatch that commonly trips people up when
porting examples from SDKs (like the official `ollama` Python package,
which DOES return an object/Mapping with `.response`) to raw `requests`
calls against the HTTP API directly.
"""
import os
import logging
import requests

logger = logging.getLogger("ai-service.ollama_client")

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "qwen2.5:3b")
REQUEST_TIMEOUT = int(os.getenv("REQUEST_TIMEOUT_SECONDS", "60"))


class OllamaError(Exception):
    """Raised when Ollama is unreachable or returns an unexpected payload."""


def generate(
    prompt: str,
    model: str = DEFAULT_MODEL,
    temperature: float = 0.7,
    max_tokens: int = 500,
    system: str | None = None,
) -> str:
    """
    Calls Ollama's /api/generate with stream disabled and returns the
    generated text as a plain string.

    Raises OllamaError on any network failure, non-200 response, or a
    response payload missing the expected "response" field.
    """
    url = f"{OLLAMA_BASE_URL}/api/generate"

    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False,  # critical: with stream=True, Ollama returns one
                           # JSON object PER LINE (newline-delimited JSON),
                           # not a single JSON document. Always use
                           # stream=False for simple request/response use,
                           # or parse line-by-line if you need streaming.
        "options": {
            "temperature": temperature,
            "num_predict": max_tokens,
        },
    }
    if system:
        payload["system"] = system

    try:
        resp = requests.post(url, json=payload, timeout=REQUEST_TIMEOUT)
    except requests.exceptions.ConnectionError as exc:
        raise OllamaError(
            f"Could not connect to Ollama at {OLLAMA_BASE_URL}. "
            f"Is `ollama serve` running and is the model pulled "
            f"(`ollama pull {model}`)?"
        ) from exc
    except requests.exceptions.Timeout as exc:
        raise OllamaError(f"Ollama request timed out after {REQUEST_TIMEOUT}s") from exc

    if resp.status_code != 200:
        raise OllamaError(
            f"Ollama returned HTTP {resp.status_code}: {resp.text[:500]}"
        )

    try:
        data = resp.json()  # this is a dict, NOT an object — use data["response"]
    except ValueError as exc:
        raise OllamaError(f"Ollama returned non-JSON content: {resp.text[:500]}") from exc

    # Defensive dict-style access. Using .get() avoids a KeyError and lets us
    # raise a clear, debuggable error instead of crashing with a vague
    # 'str' object has no attribute / KeyError deep in a stack trace.
    if not isinstance(data, dict):
        raise OllamaError(f"Unexpected Ollama response type: {type(data)}")

    text = data.get("response")
    if text is None:
        # Some error conditions come back as {"error": "model 'x' not found"}
        if "error" in data:
            raise OllamaError(f"Ollama error: {data['error']}")
        raise OllamaError(f"Ollama response missing 'response' field: {data}")

    return text.strip()


def check_health() -> bool:
    """Returns True if the Ollama server responds to a basic ping."""
    try:
        resp = requests.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=5)
        return resp.status_code == 200
    except requests.exceptions.RequestException:
        return False


def list_models() -> list[str]:
    """Returns the list of model names currently pulled in Ollama."""
    try:
        resp = requests.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=5)
        resp.raise_for_status()
        data = resp.json()  # dict: {"models": [{"name": "qwen2.5:3b", ...}, ...]}
        return [m.get("name", "") for m in data.get("models", [])]
    except (requests.exceptions.RequestException, ValueError):
        return []
