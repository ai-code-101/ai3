"""
knowledge_base.py

Responsible for fetching organization-specific context (business info, AI
settings) directly from MongoDB so the Python AI service does not need to
round-trip through the Go backend for every customer message.
"""
import os
import logging
from typing import Optional

from pymongo import MongoClient
from pymongo.errors import PyMongoError
from bson import ObjectId
from bson.errors import InvalidId

from models import OrganizationAISettings

logger = logging.getLogger("ai-service.knowledge_base")

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "ai_messenger")

_client: Optional[MongoClient] = None


def get_client() -> MongoClient:
    """Lazily initializes a single shared MongoClient instance."""
    global _client
    if _client is None:
        _client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    return _client


def get_organization_settings(organization_id: str) -> Optional[OrganizationAISettings]:
    """
    Fetches the organization's profile + AI configuration from MongoDB.
    Returns None if the organization does not exist or the id is malformed.
    """
    try:
        oid = ObjectId(organization_id)
    except (InvalidId, TypeError):
        logger.warning("Invalid organization_id supplied: %s", organization_id)
        return None

    try:
        db = get_client()[MONGO_DB_NAME]
        doc = db["organizations"].find_one({"_id": oid})
    except PyMongoError as exc:
        logger.error("MongoDB error fetching organization %s: %s", organization_id, exc)
        return None

    if not doc:
        return None

    return OrganizationAISettings(
        organization_id=str(doc["_id"]),
        organization_name=doc.get("organizationName", "our business"),
        category=doc.get("category", ""),
        description=doc.get("description", ""),
        model=doc.get("selectedModel") or "qwen2.5:3b",
        temperature=doc.get("temperature", 0.7),
        max_tokens=doc.get("maxTokens", 500),
        knowledge_base=doc.get("knowledgeBase", ""),
        system_prompt=None,
    )
