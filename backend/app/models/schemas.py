from pydantic import BaseModel, Field
from typing import List


class Message(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str


class ChatRequest(BaseModel):
    messages: List[Message]
    conversation_id: str | None = None
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)
    max_tokens: int = Field(default=4096, ge=1, le=32768)
    system_prompt: str | None = None


class ChatResponse(BaseModel):
    id: str
    model: str
    choices: List[dict]


class ConversationCreate(BaseModel):
    title: str = "新对话"


class Conversation(BaseModel):
    id: str
    title: str
    messages: List[Message] = []
    tags: List[str] = []
