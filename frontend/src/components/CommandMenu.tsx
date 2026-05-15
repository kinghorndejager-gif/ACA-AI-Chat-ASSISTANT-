"use client";

import { useEffect, useRef } from "react";
import { Command, COMMANDS } from "@/lib/commands";

interface Props {
  filter: string;
  selectedIndex: number;
  onSelect: (cmd: Command) => void;
  onClose: () => void;
}

export default function CommandMenu({
  filter,
  selectedIndex,
  onSelect,
}: Props) {
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const filtered = COMMANDS.filter((c) =>
    c.trigger.includes(filter.toLowerCase()),
  );

  useEffect(() => {
    itemsRef.current[selectedIndex]?.scrollIntoView({
      block: "nearest",
    });
  }, [selectedIndex]);

  return (
    <div className="absolute bottom-full left-0 right-0 mb-2 dropdown-menu z-50 p-1.5 overflow-hidden max-h-72 overflow-y-auto">
      {filtered.map((cmd, i) => (
        <button
          key={cmd.id}
          ref={(el) => {
            itemsRef.current[i] = el;
          }}
          type="button"
          onClick={() => onSelect(cmd)}
          onMouseEnter={() => {}}
          className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors ${
            i === selectedIndex
              ? "bg-accent/15 text-text-primary"
              : "text-text-secondary hover:text-text-primary hover:bg-surface-hover/50"
          }`}
        >
          <span className="text-lg leading-none">{cmd.emoji}</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium">
              <span className="text-text-primary">/</span>
              {cmd.trigger.split("").map((char, j) => (
                <span
                  key={j}
                  className={
                    j < filter.length
                      ? "text-accent-light font-semibold"
                      : "text-text-secondary"
                  }
                >
                  {char}
                </span>
              ))}
            </div>
            <div className="text-[11px] text-text-secondary truncate leading-tight mt-0.5">
              {cmd.description}
            </div>
          </div>
          <kbd className="text-[10px] text-text-secondary/40 font-mono border border-surface-border rounded px-1.5 py-0.5 leading-none">
            ⏎
          </kbd>
        </button>
      ))}
      {filtered.length > 1 && (
        <div className="text-[10px] text-text-secondary/30 text-center pt-1.5 pb-0.5 border-t border-surface-border/50 mt-1 sticky bottom-0 bg-surface">
          ↑↓ 切换 · ⏎ 选择 · Esc 取消
        </div>
      )}
    </div>
  );
}
