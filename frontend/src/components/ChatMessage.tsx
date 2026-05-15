"use client";

import { useState } from "react";
import { Message } from "@/lib/api";
import clsx from "clsx";
import MarkdownRenderer from "./MarkdownRenderer";
import ThinkingAnimation from "./ThinkingAnimation";

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
  thinking?: boolean;
}

export default function ChatMessage({
  message,
  isStreaming,
  thinking,
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div
      className={clsx(
        "msg-group flex gap-3 py-4 px-5",
        isUser ? "justify-end" : "justify-start",
      )}
    >
      <div className={clsx("max-w-[680px] min-w-0", isUser && "order-1")}>
        <div className={clsx(
          "text-[10px] text-text-secondary mb-1.5 tracking-wide",
          isUser ? "text-right" : "text-left"
        )}>
          {isUser ? "你" : thinking ? "思考中" : "AI"}
        </div>

        <div
          className={clsx(
            "relative px-4 py-2.5 text-sm leading-relaxed",
            isUser ? "bubble-user" : "bubble-ai",
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap text-[15px]">{message.content}</p>
          ) : thinking ? (
            <ThinkingAnimation />
          ) : (
            <div>
              <MarkdownRenderer content={message.content} />
              {isStreaming && <span className="typing-cursor" />}
            </div>
          )}
        </div>

        {!isStreaming && !thinking && (
          <div className={clsx("mt-1", isUser ? "text-right" : "text-left")}>
            <button
              type="button"
              onClick={handleCopy}
              className="copy-btn text-[10px] text-text-secondary hover:text-text-primary transition-colors tracking-wide"
              aria-label="复制"
            >
              {copied ? "已复制" : "复制"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
