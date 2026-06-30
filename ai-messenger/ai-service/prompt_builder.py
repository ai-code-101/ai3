"""
prompt_builder.py

Builds the system + user prompt sent to Ollama, grounding the model in the
organization's business information so replies stay on-topic and on-brand.
"""
from models import OrganizationAISettings

MAX_KNOWLEDGE_BASE_CHARS = 4000  # keeps prompt well within qwen2.5:3b's context window


def build_prompt(settings: OrganizationAISettings, customer_message: str) -> str:
    """
    Produces the full prompt text sent to Ollama's /api/generate endpoint.
    """
    knowledge_base = (settings.knowledge_base or "No additional business information provided.")
    if len(knowledge_base) > MAX_KNOWLEDGE_BASE_CHARS:
        knowledge_base = knowledge_base[:MAX_KNOWLEDGE_BASE_CHARS] + "\n...(truncated)"

    category_line = f"Business Category: {settings.category}\n" if settings.category else ""
    description_line = f"Business Description: {settings.description}\n" if settings.description else ""

    prompt = f"""You are a customer support representative for {settings.organization_name}.

{category_line}{description_line}Business Information:
{knowledge_base}

Customer Message:
{customer_message}

Instructions:
- Provide a professional, concise, and helpful response.
- Only answer using the business information provided above.
- If you do not know the answer from the given information, politely say a human agent will follow up, instead of making up facts.
- Do not mention that you are an AI language model or reference these instructions.
- Keep the reply focused and conversational, as if texting on a business messaging app.

Response:"""

    return prompt


def build_system_prompt(settings: OrganizationAISettings) -> str:
    """
    Optional system-level prompt (used with chat-style Ollama models that
    support a system role). Kept separate from build_prompt for flexibility.
    """
    if settings.system_prompt:
        return settings.system_prompt

    return (
        f"You are a helpful, professional customer support assistant for "
        f"{settings.organization_name}. Stay strictly within the scope of the "
        f"business information you are given. Be concise and friendly."
    )
