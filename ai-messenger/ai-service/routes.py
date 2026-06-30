"""
routes.py

FastAPI route handlers for the AI microservice.
"""
import logging

from fastapi import APIRouter, HTTPException

import ollama_client
import knowledge_base
from prompt_builder import build_prompt, build_system_prompt
from models import (
    GenerateReplyRequest,
    GenerateReplyResponse,
    HealthResponse,
)

logger = logging.getLogger("ai-service.routes")
router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="ok",
        ollama_reachable=ollama_client.check_health(),
        default_model=ollama_client.DEFAULT_MODEL,
    )


@router.get("/models")
def models():
    return {"models": ollama_client.list_models()}


@router.post("/generate-reply", response_model=GenerateReplyResponse)
def generate_reply(req: GenerateReplyRequest):
    """
    Main entrypoint called by the Go backend:
        POST /generate-reply
        { "organization_id": "...", "message": "..." }

    1. Look up the organization's AI settings + knowledge base in MongoDB.
    2. Build a grounded prompt.
    3. Call Ollama (qwen2.5:3b by default) and return the generated reply.
    """
    settings = knowledge_base.get_organization_settings(req.organization_id)

    if settings is None:
        raise HTTPException(status_code=404, detail="Organization not found")

    prompt = build_prompt(settings, req.message)
    system_prompt = build_system_prompt(settings)

    try:
        reply_text = ollama_client.generate(
            prompt=prompt,
            model=settings.model,
            temperature=settings.temperature,
            max_tokens=settings.max_tokens,
            system=system_prompt,
        )
    except ollama_client.OllamaError as exc:
        logger.error("Ollama generation failed for org %s: %s", req.organization_id, exc)
        raise HTTPException(status_code=502, detail=str(exc))

    if not reply_text:
        raise HTTPException(status_code=502, detail="Ollama returned an empty response")

    return GenerateReplyResponse(
        reply=reply_text,
        model=settings.model,
        organization_id=req.organization_id,
    )
