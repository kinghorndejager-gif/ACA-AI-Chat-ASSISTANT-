import uuid
import json
from datetime import datetime

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from app.models.schemas import ChatRequest, Message, Conversation
from app.services.llm_service import stream_chat
from app.services.tool_service import get_default_registry
from app.services.rag_service import search as rag_search, list_documents as rag_list
from app.database import (
    list_conversations as db_list,
    get_conversation as db_get,
    save_conversation as db_save,
    delete_conversation as db_delete,
    update_conversation as db_update,
)

router = APIRouter(prefix="/api")


@router.get("/conversations")
async def list_conversations():
    return await db_list()


@router.get("/conversations/{conv_id}")
async def get_conversation(conv_id: str):
    data = await db_get(conv_id)
    if not data:
        raise HTTPException(status_code=404, detail="对话不存在")
    return data


@router.delete("/conversations/{conv_id}")
async def delete_conversation(conv_id: str):
    await db_delete(conv_id)
    return {"ok": True}


@router.patch("/conversations/{conv_id}")
async def update_conversation(conv_id: str, data: dict):
    ok = await db_update(conv_id, **data)
    if not ok:
        raise HTTPException(status_code=404, detail="对话不存在")
    return {"ok": True}


@router.post("/chat/stream")
async def chat_stream(request: ChatRequest):
    conv_id = request.conversation_id or str(uuid.uuid4())[:8]

    async def generate():
        user_msg = request.messages[-1]
        now_str = datetime.now().isoformat()

        # Load or init conversation
        existing = await db_get(conv_id)
        if existing:
            conv = Conversation(**existing)
            conv.messages.append(user_msg)
            title = conv.title
            tags = conv.tags
        else:
            title = user_msg.content[:30] + ("..." if len(user_msg.content) > 30 else "")
            tags = []
            conv = Conversation(
                id=conv_id,
                title=title,
                messages=list(request.messages),
            )

        # Inject personality system prompt
        llm_messages = list(conv.messages)
        if request.system_prompt:
            llm_messages = [
                Message(role="system", content=request.system_prompt),
                *(m for m in llm_messages if m.role != "system"),
            ]

        yield f"data: {json.dumps({'type': 'meta', 'conversation_id': conv_id})}\n\n"

        # ── RAG: search knowledge base & inject context ──
        try:
            rag_docs = await rag_list()
            if rag_docs:
                rag_results = await rag_search(user_msg.content, k=3)
                if rag_results:
                    context = "\n\n".join(
                        f"[{r['source']}]\n{r['content']}" for r in rag_results
                    )
                    rag_inject = Message(
                        role="system",
                        content=(
                            "以下是知识库中与用户问题相关的文档片段：\n\n"
                            f"---\n{context}\n---\n\n"
                            "请优先基于上述文档内容回答。如果文档不足以回答，"
                            "结合你的知识补充，但需说明哪些是文档中的信息。"
                        ),
                    )
                    llm_messages.insert(0, rag_inject)
        except Exception:
            pass  # RAG unavailable — proceed without context

        full_content = ""
        tool_registry = get_default_registry()

        async for event in stream_chat(
            messages=llm_messages,
            temperature=request.temperature,
            max_tokens=request.max_tokens,
            tool_registry=tool_registry,
        ):
            etype = event["type"]

            if etype == "chunk":
                full_content += event["content"]
                yield f"data: {json.dumps({'type': 'chunk', 'content': event['content']})}\n\n"

            elif etype == "tool_call_start":
                yield f"data: {json.dumps({
                    'type': 'tool_call_start',
                    'name': event['name'],
                    'args': event['args'],
                    'tool_id': event['tool_id'],
                })}\n\n"

            elif etype == "tool_call_end":
                yield f"data: {json.dumps({
                    'type': 'tool_call_end',
                    'name': event['name'],
                    'result': event['result'],
                    'tool_id': event['tool_id'],
                })}\n\n"

            elif etype == "done":
                conv.messages.append(Message(role="assistant", content=full_content))
                await db_save(
                    conv_id=conv_id,
                    title=title,
                    messages=[m.model_dump() for m in conv.messages],
                    tags=tags,
                )
                yield f"data: {json.dumps({'type': 'done', 'conversation_id': conv_id})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")
