import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.chat import router as chat_router
from app.routes.rag import router as rag_router
from app.database import init_db
from app.services.rag_service import init_rag

load_dotenv()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    await init_rag()
    yield


app = FastAPI(
    title="AI Chat Assistant",
    description="基于 DeepSeek API 的 AI 聊天助手",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router)
app.include_router(rag_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-chat-assistant"}
