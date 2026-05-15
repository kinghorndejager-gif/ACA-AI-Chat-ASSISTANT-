"""Tool calling service — registry & execution for AI Agent tools."""

import ast
import datetime
import json
import operator
import re
from abc import ABC, abstractmethod
from typing import Any

import httpx


class BaseTool(ABC):
    @property
    @abstractmethod
    def name(self) -> str: ...

    @property
    @abstractmethod
    def description(self) -> str: ...

    @property
    @abstractmethod
    def parameters(self) -> dict: ...

    @abstractmethod
    async def execute(self, **kwargs) -> str: ...


class GetDateTimeTool(BaseTool):
    @property
    def name(self) -> str:
        return "get_datetime"

    @property
    def description(self) -> str:
        return "获取当前日期、时间和星期信息"

    @property
    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {},
            "required": [],
        }

    async def execute(self, **kwargs) -> str:
        now = datetime.datetime.now()
        weekdays = ["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"]
        wd = weekdays[now.weekday()]
        return json.dumps(
            {
                "date": now.strftime("%Y-%m-%d"),
                "time": now.strftime("%H:%M:%S"),
                "weekday": wd,
                "timezone": "Asia/Shanghai",
            },
            ensure_ascii=False,
        )


class CalculatorTool(BaseTool):
    _ALLOWED_OPS = {
        ast.Add: operator.add,
        ast.Sub: operator.sub,
        ast.Mult: operator.mul,
        ast.Div: operator.truediv,
        ast.Pow: operator.pow,
        ast.USub: operator.neg,
        ast.Mod: operator.mod,
        ast.FloorDiv: operator.floordiv,
    }

    @property
    def name(self) -> str:
        return "calculator"

    @property
    def description(self) -> str:
        return "执行数学计算，支持 + - * / ** % // 和括号"

    @property
    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "expression": {
                    "type": "string",
                    "description": "数学表达式，如 '(3.5 + 2) * 10'",
                }
            },
            "required": ["expression"],
        }

    async def execute(self, **kwargs) -> str:
        expr = kwargs.get("expression", "")
        try:
            result = self._safe_eval(expr)
            return json.dumps({"expression": expr, "result": result}, ensure_ascii=False)
        except Exception as e:
            return json.dumps({"error": str(e)}, ensure_ascii=False)

    @staticmethod
    def _safe_eval(expr: str) -> float:
        tree = ast.parse(expr.strip(), mode="eval")
        return CalculatorTool._eval_node(tree.body)

    @staticmethod
    def _eval_node(node: ast.AST) -> float:
        if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
            return node.value
        if isinstance(node, ast.BinOp):
            left = CalculatorTool._eval_node(node.left)
            right = CalculatorTool._eval_node(node.right)
            op = CalculatorTool._ALLOWED_OPS.get(type(node.op))
            if op is None:
                raise ValueError(f"不支持的操作: {type(node.op).__name__}")
            return op(left, right)
        if isinstance(node, ast.UnaryOp):
            operand = CalculatorTool._eval_node(node.operand)
            op = CalculatorTool._ALLOWED_OPS.get(type(node.op))
            if op is None:
                raise ValueError(f"不支持的操作: {type(node.op).__name__}")
            return op(operand)
        raise ValueError(f"不支持的表达式: {type(node).__name__}")


class WebSearchTool(BaseTool):
    @property
    def name(self) -> str:
        return "web_search"

    @property
    def description(self) -> str:
        return "搜索网络获取实时信息，如新闻、天气、百科等"

    @property
    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "搜索关键词",
                }
            },
            "required": ["query"],
        }

    async def execute(self, **kwargs) -> str:
        query = kwargs.get("query", "")
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    "https://lite.duckduckgo.com/lite/",
                    params={"q": query},
                    headers={
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                        "AppleWebKit/537.36 (KHTML, like Gecko) "
                        "Chrome/120.0.0.0 Safari/537.36"
                    },
                )
                results = self._parse_results(resp.text, limit=5)
                return json.dumps(
                    {"query": query, "results": results},
                    ensure_ascii=False,
                )
        except Exception as e:
            return json.dumps({"query": query, "error": str(e)}, ensure_ascii=False)

    @staticmethod
    def _parse_results(html: str, limit: int = 5) -> list[dict]:
        """Parse DuckDuckGo lite HTML results."""
        items: list[dict] = []
        # Extract from <a> tags in result rows
        for match in re.finditer(
            r'<a[^>]*href="([^"]*)"[^>]*class="result-link"[^>]*>(.*?)</a>',
            html,
            re.DOTALL,
        ):
            url = match.group(1)
            title = re.sub(r"<[^>]+>", "", match.group(2)).strip()
            if url and title:
                items.append({"title": title, "url": url})
                if len(items) >= limit:
                    break

        # If no results found via regex, try simpler extraction
        if not items:
            for match in re.finditer(
                r'<a[^>]*href="(https?://[^"]+)"[^>]*>(.*?)</a>',
                html,
                re.DOTALL,
            ):
                url = match.group(1)
                title = re.sub(r"<[^>]+>", "", match.group(2)).strip()
                if url and title and len(title) > 5:
                    items.append({"title": title, "url": url})
                    if len(items) >= limit:
                        break

        return items


class FetchWebpageTool(BaseTool):
    @property
    def name(self) -> str:
        return "fetch_webpage"

    @property
    def description(self) -> str:
        return "获取指定 URL 的网页内容摘要"

    @property
    def parameters(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "url": {
                    "type": "string",
                    "description": "网页完整 URL，如 https://example.com",
                }
            },
            "required": ["url"],
        }

    async def execute(self, **kwargs) -> str:
        url = kwargs.get("url", "")
        try:
            async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
                resp = await client.get(
                    url,
                    headers={
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                        "AppleWebKit/537.36"
                    },
                )
                text = resp.text
                # Strip HTML tags for a plain-text summary (first ~2000 chars)
                plain = re.sub(r"<[^>]+>", " ", text)
                plain = re.sub(r"\s+", " ", plain).strip()
                summary = plain[:2000]
                return json.dumps(
                    {
                        "url": url,
                        "status": resp.status_code,
                        "content_length": len(text),
                        "summary": summary,
                    },
                    ensure_ascii=False,
                )
        except Exception as e:
            return json.dumps({"url": url, "error": str(e)}, ensure_ascii=False)


class ToolRegistry:
    def __init__(self):
        self._tools: dict[str, BaseTool] = {}

    def register(self, tool: BaseTool) -> None:
        self._tools[tool.name] = tool

    def get_openai_tools(self) -> list[dict]:
        """Return tool definitions in OpenAI function-calling format."""
        return [
            {
                "type": "function",
                "function": {
                    "name": t.name,
                    "description": t.description,
                    "parameters": t.parameters,
                },
            }
            for t in self._tools.values()
        ]

    async def execute(self, name: str, args: dict) -> str:
        tool = self._tools.get(name)
        if not tool:
            return json.dumps({"error": f"未知工具: {name}"}, ensure_ascii=False)
        try:
            return await tool.execute(**args)
        except Exception as e:
            return json.dumps({"name": name, "error": str(e)}, ensure_ascii=False)

    @property
    def tool_names(self) -> list[str]:
        return list(self._tools.keys())


# --- Default registry ---
_default_registry: ToolRegistry | None = None


def get_default_registry() -> ToolRegistry:
    global _default_registry
    if _default_registry is None:
        _default_registry = ToolRegistry()
        _default_registry.register(GetDateTimeTool())
        _default_registry.register(CalculatorTool())
        _default_registry.register(WebSearchTool())
        _default_registry.register(FetchWebpageTool())
    return _default_registry
