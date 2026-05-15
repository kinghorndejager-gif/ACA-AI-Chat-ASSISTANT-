export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ToolCallEvent {
  type: "tool_call_start" | "tool_call_end";
  name: string;
  args?: Record<string, unknown>;
  result?: string;
  tool_id: string;
}

export interface Conversation {
  id: string;
  title: string;
  message_count?: number;
  messages?: Message[];
  tags?: string[];
}

export async function fetchConversations(): Promise<Conversation[]> {
  const res = await fetch("/api/conversations");
  if (!res.ok) throw new Error("获取对话列表失败");
  return res.json();
}

export async function getConversation(id: string): Promise<Conversation> {
  const res = await fetch(`/api/conversations/${id}`);
  if (!res.ok) throw new Error("获取对话失败");
  return res.json();
}

export async function deleteConversation(id: string): Promise<void> {
  await fetch(`/api/conversations/${id}`, { method: "DELETE" });
}

export async function renameConversation(id: string, title: string): Promise<void> {
  await fetch(`/api/conversations/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
}

export async function updateTags(id: string, tags: string[]): Promise<void> {
  await fetch(`/api/conversations/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tags }),
  });
}

export function streamChat(
  messages: Message[],
  onChunk: (text: string) => void,
  onDone: (convId: string) => void,
  onError: (err: Error) => void,
  conversationId?: string | null,
  temperature?: number,
  maxTokens?: number,
  systemPrompt?: string,
  onToolCall?: (event: ToolCallEvent) => void,
): AbortController {
  const controller = new AbortController();

  fetch("/api/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages,
      conversation_id: conversationId || undefined,
      temperature: temperature ?? 0.7,
      max_tokens: maxTokens ?? 2048,
      system_prompt: systemPrompt,
    }),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === "chunk") {
              onChunk(data.content);
            } else if (data.type === "tool_call_start" || data.type === "tool_call_end") {
              onToolCall?.(data as ToolCallEvent);
            } else if (data.type === "done") {
              onDone(data.conversation_id);
            }
          } catch {
            // 忽略解析错误
          }
        }
      }
    })
    .catch((err) => {
      if (err.name !== "AbortError") onError(err);
    });

  return controller;
}

// ── RAG / Knowledge Base ────────────────────────────────────────────

export interface RagDocument {
  id: string;
  name: string;
  chunks: number;
}

export async function fetchRagDocuments(): Promise<RagDocument[]> {
  const res = await fetch("/api/rag/documents");
  if (!res.ok) throw new Error("获取知识库列表失败");
  return res.json();
}

export async function uploadRagDocument(file: File): Promise<{ id: string; name: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/rag/upload", { method: "POST", body: form });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "上传失败");
  }
  return res.json();
}

export async function deleteRagDocument(id: string): Promise<void> {
  const res = await fetch(`/api/rag/documents/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("删除失败");
}
