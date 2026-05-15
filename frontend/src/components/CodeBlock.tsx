"use client";

import { useState } from "react";

interface CodeBlockProps {
  language: string;
  code: string;
}

export default function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const lines = code.split("\n");
  // If last line is empty, remove it to avoid extra line number
  if (lines[lines.length - 1] === "") lines.pop();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-surface-border bg-[#1a1a1e]">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-[#222228] border-b border-surface-border/50">
        <span className="text-[11px] text-text-secondary font-mono">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="text-[10px] text-text-secondary hover:text-text-primary transition-colors tracking-wide"
          aria-label="复制代码"
        >
          {copied ? "已复制" : "复制"}
        </button>
      </div>

      {/* Code with line numbers */}
      <pre className="relative overflow-x-auto p-0 m-0">
        <code className="block text-sm leading-relaxed">
          {lines.map((line, i) => (
            <span key={i} className="flex hover:bg-white/[0.02]">
              <span className="select-none text-right w-[2.5rem] pr-3 text-[11px] text-text-secondary/25 shrink-0 leading-relaxed">
                {i + 1}
              </span>
              <span className="flex-1 whitespace-pre">{line || " "}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
