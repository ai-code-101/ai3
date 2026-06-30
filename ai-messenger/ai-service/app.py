"""
app.py

FastAPI application entrypoint for the AI Business Messenger AI service.

Run locally:
    uvicorn app:app --host 0.0.0.0 --port 8000 --reload

Make sure Ollama is running and the model is pulled first:
    ollama serve
    ollama pull qwen2.5:3b
"""
import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ai-service")

from routes import router  # noqa: E402  (import after logging/env setup)

app = FastAPI(
    title="AI Business Messenger - AI Service",
    description="Generates customer support replies using a local Ollama model (qwen2.5:3b).",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # internal service, called only by the Go backend
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/")
def root():
    return {"service": "ai-business-messenger-ai-service", "status": "running"}


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("AI_SERVICE_PORT", "8000"))
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=True)
