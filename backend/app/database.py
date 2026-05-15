"""Async SQLite persistence via SQLAlchemy."""

import json
import os
from datetime import datetime

from sqlalchemy import String, Text, select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

DB_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
DB_PATH = os.path.join(DB_DIR, "chat.db")
DATABASE_URL = f"sqlite+aiosqlite:///{DB_PATH}"

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class ConversationRow(Base):
    __tablename__ = "conversations"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), default="新对话")
    messages: Mapped[str] = mapped_column(Text, default="[]")
    tags: Mapped[str] = mapped_column(Text, default="[]")
    created_at: Mapped[str] = mapped_column(String, default=lambda: datetime.now().isoformat())


async def init_db():
    os.makedirs(DB_DIR, exist_ok=True)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def list_conversations() -> list[dict]:
    async with async_session() as session:
        rows = (await session.execute(select(ConversationRow).order_by(ConversationRow.created_at.desc()))).scalars().all()
    return [
        {
            "id": r.id,
            "title": r.title,
            "message_count": len(json.loads(r.messages)),
            "tags": json.loads(r.tags),
        }
        for r in rows
    ]


async def get_conversation(conv_id: str) -> dict | None:
    async with async_session() as session:
        row = await session.get(ConversationRow, conv_id)
    if not row:
        return None
    return {
        "id": row.id,
        "title": row.title,
        "messages": json.loads(row.messages),
        "tags": json.loads(row.tags),
    }


async def save_conversation(conv_id: str, title: str, messages: list[dict], tags: list[str]):
    async with async_session() as session:
        row = await session.get(ConversationRow, conv_id)
        if row:
            row.title = title
            row.messages = json.dumps(messages, ensure_ascii=False)
            row.tags = json.dumps(tags, ensure_ascii=False)
        else:
            session.add(ConversationRow(
                id=conv_id,
                title=title,
                messages=json.dumps(messages, ensure_ascii=False),
                tags=json.dumps(tags, ensure_ascii=False),
            ))
        await session.commit()


async def delete_conversation(conv_id: str):
    async with async_session() as session:
        row = await session.get(ConversationRow, conv_id)
        if row:
            await session.delete(row)
            await session.commit()


async def update_conversation(conv_id: str, **kwargs):
    async with async_session() as session:
        row = await session.get(ConversationRow, conv_id)
        if not row:
            return False
        for k, v in kwargs.items():
            if k == "tags":
                v = json.dumps(v, ensure_ascii=False)
            setattr(row, k, v)
        await session.commit()
    return True
