"use client";

import { useState, useEffect } from "react";
import { ToolCallEvent } from "@/lib/api";

interface ToolCallCardProps {
  event: ToolCallEvent;
}

const TOOL_META: Record<string, { emoji: string; label: string }> = {
  get_datetime: { emoji: "🕐", label: "获取时间" },
  calculator: { emoji: "🔢", label: "计算器" },
  web_search: { emoji: "🌐", label: "搜索网络" },
  fetch_webpage: { emoji: "📄", label: "读取网页" },
};

export default function ToolCallCard({ event }: ToolCallCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const isRunning = event.type === "tool_call_start";
  const meta = TOOL_META[event.name] || { emoji: "🔧", label: event.name };

  // Elapsed time counter
  useEffect(() => {
    if (!isRunning) {
      setElapsed(0);
      return;
    }
    const t = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(t);
  }, [isRunning]);

  return (
    <div className="flex justify-start">
      <div className="bubble-ai px-3 py-2 max-w-[680px] min-w-0">
        <div className="flex items-center gap-2">
          {/* Status icon */}
          <span className="text-sm shrink-0">
            {isRunning ? (
              <span className="inline-block animate-spin">⚙</span>
            ) : (
              <span>✓</span>
            )}
          </span>

          {/* Tool name */}
          <span className="text-xs text-text-secondary truncate">
            <span className="mr-1">{meta.emoji}</span>
            {isRunning
              ? `正在 ${meta.label}${elapsed >= 2 ? ` (${elapsed}s)` : "..."}`
              : `${meta.label} 完成`}
          </span>

          {/* Expand toggle */}
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="ml-auto text-text-secondary/40 hover:text-text-secondary/70 transition-colors shrink-0"
          >
            <svg
              className={`w-3 h-3 transition-transform ${expanded ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {/* Expanded details */}
        {expanded && (
          <div className="mt-2 pt-2 border-t border-surface-border space-y-1.5 text-xs">
            {/* Args */}
            {event.args && Object.keys(event.args).length > 0 && (
              <div>
                <span className="text-text-secondary/50">参数: </span>
                <code className="text-text-secondary bg-surface px-1.5 py-0.5 rounded text-[11px] break-all">
                  {JSON.stringify(event.args)}
                </code>
              </div>
            )}

            {/* Result */}
            {event.result && (
              <div>
                <span className="text-text-secondary/50">结果: </span>
                <code className="text-text-secondary bg-surface px-1.5 py-0.5 rounded text-[11px] block mt-0.5 max-h-32 overflow-y-auto leading-relaxed whitespace-pre-wrap break-all">
                  {(() => {
                    try {
                      const parsed = JSON.parse(event.result);
                      return JSON.stringify(parsed, null, 1);
                    } catch {
                      return event.result;
                    }
                  })()}
                </code>
              </div>
            )}

            {isRunning && (
              <div className="flex items-center gap-1.5 text-text-secondary/40">
                <span className="w-1 h-1 rounded-full bg-accent animate-pulse" />
                <span>处理中... ({elapsed}s)</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
