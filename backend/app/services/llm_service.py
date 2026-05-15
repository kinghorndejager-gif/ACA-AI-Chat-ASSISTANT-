import asyncio
import os
import json
from typing import Any, AsyncGenerator, List

from openai import AsyncOpenAI

from app.models.schemas import Message
from app.services.tool_service import ToolRegistry

_client: AsyncOpenAI | None = None


def get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        api_key = os.getenv("DEEPSEEK_API_KEY")
        base_url = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
        _client = AsyncOpenAI(api_key=api_key, base_url=f"{base_url}/v1")
    return _client


def _to_openai_messages(messages: List[Message]) -> list:
    return [{"role": m.role, "content": m.content} for m in messages]


async def stream_chat(
    messages: List[Message],
    model: str | None = None,
    temperature: float = 0.7,
    max_tokens: int = 4096,
    tool_registry: ToolRegistry | None = None,
    system_prompt: str | None = None,
) -> AsyncGenerator[dict[str, Any], None]:
    """Stream chat with optional tool-calling (ReAct loop).

    All calls use stream=True so text is pushed to the frontend as it
    is generated — no waiting for the full response.

    Yields event dicts:
      {"type": "chunk", "content": "..."}
      {"type": "tool_call_start", "name": "...", "args": {...}, "tool_id": "..."}
      {"type": "tool_call_end",   "name": "...", "result": "...", "tool_id": "..."}
      {"type": "done"}
    """
    client = get_client()
    model_name = model or os.getenv("DEEPSEEK_MODEL", "deepseek-chat")

    msg_dicts: list[dict] = []
    if system_prompt:
        msg_dicts.append({"role": "system", "content": system_prompt})
    msg_dicts.extend(_to_openai_messages(messages))

    tools_def = tool_registry.get_openai_tools() if tool_registry else None

    for _round in range(5):  # Max 5 ReAct rounds
        stream = await client.chat.completions.create(
            model=model_name,
            messages=msg_dicts,
            temperature=temperature,
            max_tokens=max_tokens,
            tools=tools_def,
            tool_choice="auto",
            stream=True,
        )

        tool_calls_acc: dict[int, dict[str, Any]] = {}
        text_buffer = ""
        finish_reason: str | None = None

        async for chunk in stream:
            choice = chunk.choices[0] if chunk.choices else None
            if not choice:
                continue
            delta = choice.delta
            finish_reason = choice.finish_reason

            # Stream text immediately
            if delta.content:
                text_buffer += delta.content
                yield {"type": "chunk", "content": delta.content}

            # Accumulate tool-call deltas
            if delta.tool_calls:
                for tc_delta in delta.tool_calls:
                    idx = tc_delta.index
                    if idx not in tool_calls_acc:
                        tool_calls_acc[idx] = {
                            "id": "",
                            "function": {"name": "", "arguments": ""},
                        }
                    tc = tool_calls_acc[idx]
                    if tc_delta.id:
                        tc["id"] += tc_delta.id
                    if tc_delta.function:
                        if tc_delta.function.name:
                            tc["function"]["name"] += tc_delta.function.name
                        if tc_delta.function.arguments:
                            tc["function"]["arguments"] += tc_delta.function.arguments

            if finish_reason:
                break

        if finish_reason == "tool_calls" and tool_calls_acc:
            # --- Parse tool calls & yield start events ---
            tool_entries = []
            for idx in sorted(tool_calls_acc.keys()):
                tc = tool_calls_acc[idx]
                name = tc["function"]["name"]
                try:
                    args = json.loads(tc["function"]["arguments"])
                except json.JSONDecodeError:
                    args = {}
                tool_entries.append((name, args, tc))
                yield {
                    "type": "tool_call_start",
                    "name": name,
                    "args": args,
                    "tool_id": tc["id"],
                }

            # --- Execute all tools in parallel ---
            coros = [tool_registry.execute(name, args) for name, args, _ in tool_entries]
            results = await asyncio.gather(*coros)

            # --- Record results ---
            for (name, args, tc), result in zip(tool_entries, results):
                yield {
                    "type": "tool_call_end",
                    "name": name,
                    "result": result,
                    "tool_id": tc["id"],
                }

                msg_dicts.append({
                    "role": "assistant",
                    "content": text_buffer,
                    "tool_calls": [
                        {
                            "id": tc["id"],
                            "type": "function",
                            "function": {
                                "name": name,
                                "arguments": tc["function"]["arguments"],
                            },
                        }
                    ],
                })
                msg_dicts.append({
                    "role": "tool",
                    "tool_call_id": tc["id"],
                    "content": result,
                })

            continue  # Next ReAct round

        # Text response complete
        yield {"type": "done"}
        return

    yield {"type": "done"}
