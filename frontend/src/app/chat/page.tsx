"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import ChatMessage from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";
import {
  Message,
  Conversation,
  ToolCallEvent,
  fetchConversations,
  getConversation,
  deleteConversation,
  renameConversation,
  updateTags,
  streamChat,
} from "@/lib/api";
import ChatSettingsPanel, { ChatSettings } from "@/components/ChatSettings";
import ToolCallCard from "@/components/ToolCallCard";
import PersonalitySelector from "@/components/PersonalitySelector";
import KnowledgeBase from "@/components/KnowledgeBase";
import {
  Personality,
  PERSONALITIES,
  DEFAULT_PERSONALITY_ID,
} from "@/lib/personalities";

const CACHE_KEY = "cached_conversations";

const SUGGESTIONS = [
  { text: "用简单的语言解释什么是量子计算", emoji: "💡" },
  { text: "帮我写一段 Python 读取 CSV 的代码", emoji: "📝" },
  { text: "有哪些提高代码质量的好习惯", emoji: "🔍" },
  { text: "解释 RESTful API 的设计原则", emoji: "🌐" },
];

function saveCache(convs: Conversation[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(convs.slice(0, 50)));
  } catch {}
}

function loadCache(): Conversation[] {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
  } catch {
    return [];
  }
}

function useTheme() {
  const [theme, setThemeState] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const isLight = document.documentElement.classList.contains("light");
    setThemeState(isLight ? "light" : "dark");
  }, []);

  const setTheme = useCallback((t: "dark" | "light") => {
    document.documentElement.classList.toggle("light", t === "light");
    localStorage.setItem("theme", t);
    setThemeState(t);
  }, []);

  const toggle = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  return { theme, toggle };
}

export default function Home() {
  const { theme, toggle } = useTheme();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [thinking, setThinking] = useState(false);
  const [toolEvents, setToolEvents] = useState<ToolCallEvent[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showKnowledgeBase, setShowKnowledgeBase] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<{ focus: () => void; setValue: (v: string) => void }>(null);

  // --- 生成设置（localStorage 持久化） ---
  const [settings, setSettings] = useState<ChatSettings>({
    temperature: 0.7,
    maxTokens: 2048,
  });
  useEffect(() => {
    try {
      const saved = localStorage.getItem("chat_settings");
      if (saved) setSettings(JSON.parse(saved));
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem("chat_settings", JSON.stringify(settings));
  }, [settings]);

  // --- AI 人格 ---
  const [personality, setPersonality] = useState<Personality>(() => {
    return PERSONALITIES.find((p) => p.id === DEFAULT_PERSONALITY_ID)!;
  });
  const handlePersonalityChange = useCallback((p: Personality) => {
    setPersonality(p);
    localStorage.setItem("personality", p.id);
  }, []);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("personality");
      if (saved) {
        const found = PERSONALITIES.find((p) => p.id === saved);
        if (found) setPersonality(found);
      }
    } catch {}
  }, []);

  // --- 本地缓存 + 远程同步 ---
  const refreshConversations = useCallback(() => {
    fetchConversations()
      .then((data) => {
        setConversations(data);
        saveCache(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const cached = loadCache();
    if (cached.length > 0) setConversations(cached);
    refreshConversations();
  }, [refreshConversations]);

  useEffect(() => {
    if (conversations.length > 0) saveCache(conversations);
  }, [conversations]);

  const loadConversation = async (id: string) => {
    setActiveId(id);
    setError(null);
    try {
      const conv = await getConversation(id);
      setMessages(conv.messages || []);
    } catch {
      setError("加载对话失败");
    }
    setSidebarOpen(false);
  };

  const handleNew = () => {
    setActiveId(null);
    setMessages([]);
    setStreamingContent("");
    setThinking(false);
    thinkingRef.current = false;
    setToolEvents([]);
    setError(null);
    setSidebarOpen(false);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteConversation(id);
      const next = conversations.filter((c) => c.id !== id);
      setConversations(next);
      saveCache(next);
      if (activeId === id) handleNew();
    } catch {
      setError("删除失败");
    }
  };

  const handleRename = async (id: string, title: string) => {
    try {
      await renameConversation(id, title);
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title } : c)),
      );
    } catch {
      setError("重命名失败");
    }
  };

  const handleToggleTag = async (id: string, tag: string) => {
    const conv = conversations.find((c) => c.id === id);
    if (!conv) return;
    const tags = conv.tags || [];
    const next = tags.includes(tag)
      ? tags.filter((t) => t !== tag)
      : [...tags, tag];
    try {
      await updateTags(id, next);
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, tags: next } : c)),
      );
    } catch {
      setError("标签更新失败");
    }
  };

  const streamingRef = useRef("");
  const thinkingRef = useRef(false);

  const handleSend = (content: string) => {
    const userMsg: Message = { role: "user", content };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setStreaming(true);
    setStreamingContent("");
    setThinking(true);
    thinkingRef.current = true;
    streamingRef.current = "";
    setToolEvents([]);
    setError(null);

    streamChat(
      updatedMessages,
      (chunk) => {
        if (thinkingRef.current) {
          setThinking(false);
          thinkingRef.current = false;
        }
        streamingRef.current += chunk;
        setStreamingContent(streamingRef.current);
      },
      (convId) => {
        const finalContent = streamingRef.current;
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: finalContent },
        ]);
        setStreamingContent("");
        setThinking(false);
        thinkingRef.current = false;
        streamingRef.current = "";
        setToolEvents([]);
        setStreaming(false);
        refreshConversations();
        setActiveId(convId);
      },
      (err) => {
        setError(err.message);
        setStreaming(false);
        setThinking(false);
        thinkingRef.current = false;
      },
      activeId,
      settings.temperature,
      settings.maxTokens,
      personality.systemPrompt,
      (toolEvent) => {
        if (toolEvent.type === "tool_call_start") {
          if (thinkingRef.current) {
            setThinking(false);
            thinkingRef.current = false;
          }
          setToolEvents((prev) => [...prev, toolEvent]);
        } else if (toolEvent.type === "tool_call_end") {
          setToolEvents((prev) =>
            prev.map((e) =>
              e.tool_id === toolEvent.tool_id ? toolEvent : e,
            ),
          );
        }
      },
    );
  };

  // --- Auto-scroll logic ---
  const handleScroll = useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const threshold = 60;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
    setIsAtBottom(atBottom);
  }, []);

  useEffect(() => {
    if (isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, streamingContent, toolEvents, isAtBottom]);

  // Focus input on conversation change
  useEffect(() => {
    chatInputRef.current?.focus();
  }, [activeId]);

  const handleSuggestion = (text: string) => {
    chatInputRef.current?.setValue(text);
    chatInputRef.current?.focus();
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setIsAtBottom(true);
  };

  return (
    <div className="flex h-screen">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={loadConversation}
        onNew={handleNew}
        onDelete={handleDelete}
        onRename={handleRename}
        onToggleTag={handleToggleTag}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <main className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="bg-surface-alt/80 border-b border-surface-border px-4 h-11 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="btn-secondary p-1.5 md:hidden"
              aria-label="菜单"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <PersonalitySelector
              current={personality}
              onSelect={handlePersonalityChange}
            />
            <span className="text-xs text-text-secondary tracking-wide">
              {activeId ? "对话" : "新对话"}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowKnowledgeBase(true)}
              className="btn-secondary p-1.5"
              aria-label="知识库"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </button>

            <button
              type="button"
              onClick={toggle}
              className="theme-toggle"
              aria-label="切换主题"
            >
              {theme === "dark" ? (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={messagesContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto scroll-clean"
        >
          {messages.length === 0 && !streaming ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center px-6 max-w-sm">
                <div className="w-12 h-12 rounded-2xl bg-surface border border-surface-border flex items-center justify-center mx-auto mb-4">
                  <svg className="w-5 h-5 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <h1 className="text-base font-medium text-text-primary/60 mb-1">
                  AI Chat Assistant
                </h1>
                <p className="text-xs text-text-secondary mb-6 leading-relaxed">
                  基于 DeepSeek API 的流式对话助手 · 支持 Tool Calling Agent
                </p>

                <div className="space-y-2">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSuggestion(s.text)}
                      className="w-full text-left px-4 py-2.5 rounded-xl bg-surface border border-surface-border hover:border-accent/40 hover:bg-surface-hover transition-all text-sm text-text-secondary hover:text-text-primary flex items-center gap-3 group"
                    >
                      <span className="text-base">{s.emoji}</span>
                      <span className="flex-1 truncate">{s.text}</span>
                      <svg className="w-3.5 h-3.5 text-text-secondary/20 group-hover:text-text-secondary/50 transition-colors shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-[760px] mx-auto py-3">
              {messages.map((msg, i) => (
                <div key={i} className="animate-message-in" style={{ animationDelay: `${i * 0.03}s` }}>
                  <ChatMessage message={msg} />
                </div>
              ))}

              {/* Tool call events during streaming */}
              {toolEvents.length > 0 && (
                <div className="space-y-1.5 mb-2">
                  {toolEvents.map((evt) => (
                    <div key={evt.tool_id} className="animate-message-in">
                      <ToolCallCard event={evt} />
                    </div>
                  ))}
                </div>
              )}

              {streaming && (
                <div className="animate-message-in">
                  <ChatMessage
                    message={{ role: "assistant", content: streamingContent }}
                    isStreaming
                    thinking={thinking}
                  />
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Scroll to bottom button */}
          {!isAtBottom && messages.length > 0 && (
            <button
              type="button"
              onClick={scrollToBottom}
              className="btn-bottom fixed bottom-28 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
              回到最新
            </button>
          )}
        </div>

        {error && (
          <div className="px-4 py-2 mx-4 mb-2 rounded-lg bg-red-500/8 border border-red-500/15 text-xs text-red-400/70 text-center">
            {error}
          </div>
        )}

        {/* Settings + Input */}
        <div className="max-w-[760px] mx-auto w-full px-4 pb-2 pt-0 flex items-center gap-2">
          <ChatSettingsPanel value={settings} onChange={setSettings} />
          <span className="text-[10px] text-text-secondary/40">
            {settings.temperature <= 0.4
              ? "快速模式"
              : settings.temperature >= 1.0
                ? "创意模式"
                : "均衡模式"}
          </span>
        </div>
        <ChatInput ref={chatInputRef} onSend={handleSend} disabled={streaming} />
      </main>

      {showKnowledgeBase && <KnowledgeBase onClose={() => setShowKnowledgeBase(false)} />}
    </div>
  );
}
