"""
Pydantic request/response models for the AI microservice.
"""
from typing import Optional
from pydantic import BaseModel, Field


class GenerateReplyRequest(BaseModel):
    organization_id: str = Field(..., description="Mongo ObjectId (hex string) of the organization")
    message: str = Field(..., description="The customer's message text")


class GenerateReplyResponse(BaseModel):
    reply: str
    model: str
    organization_id: str


class HealthResponse(BaseModel):
    status: str
    ollama_reachable: bool
    default_model: str


class KnowledgeBaseUpdateRequest(BaseModel):
    organization_id: str
    knowledge_base: str


class OrganizationAISettings(BaseModel):
    organization_id: str
    organization_name: str
    category: Optional[str] = ""
    description: Optional[str] = ""
    model: str = "qwen2.5:3b"
    temperature: float = 0.7
    max_tokens: int = 500
    knowledge_base: Optional[str] = ""
    system_prompt: Optional[str] = None
