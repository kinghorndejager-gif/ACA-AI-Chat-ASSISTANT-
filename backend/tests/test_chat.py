import pytest
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.models.schemas import Message, ChatRequest


@pytest.fixture
def client():
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


@pytest.mark.asyncio
async def test_health():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_chat_stream():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        req = ChatRequest(
            messages=[Message(role="user", content="Hello")]
        )
        resp = await ac.post(
            "/api/chat/stream",
            json=req.model_dump(),
        )
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_list_conversations():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get("/api/conversations")
    assert resp.status_code == 200
