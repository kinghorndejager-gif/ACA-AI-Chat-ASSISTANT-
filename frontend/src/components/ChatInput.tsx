"use client";

import { useState, useRef, useEffect, FormEvent, KeyboardEvent, forwardRef, useImperativeHandle } from "react";
import CommandMenu from "./CommandMenu";
import { Command, COMMANDS } from "@/lib/commands";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export interface ChatInputHandle {
  focus: () => void;
  setValue: (v: string) => void;
}

const ChatInput = forwardRef<ChatInputHandle, ChatInputProps>(
  ({ onSend, disabled }, ref) => {
    const [input, setInput] = useState("");
    const [selectedCmdIndex, setSelectedCmdIndex] = useState(0);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useImperativeHandle(ref, () => ({
      focus: () => textareaRef.current?.focus(),
      setValue: (v: string) => setInput(v),
    }));

    const isCommandMode =
      input.startsWith("/") && !input.includes(" ") && !disabled;
    const cmdFilter = isCommandMode ? input.slice(1) : "";

    const filteredCommands = isCommandMode
      ? COMMANDS.filter((c) => c.trigger.includes(cmdFilter.toLowerCase()))
      : [];

    useEffect(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.style.height =
          Math.min(textareaRef.current.scrollHeight, 160) + "px";
      }
    }, [input]);

    useEffect(() => {
      setSelectedCmdIndex(0);
    }, [cmdFilter]);

    const handleSubmit = (e?: FormEvent) => {
      e?.preventDefault();
      const trimmed = input.trim();
      if (!trimmed || disabled) return;
      onSend(trimmed);
      setInput("");
    };

    const selectCommand = (cmd: Command) => {
      setInput(cmd.prompt);
      textareaRef.current?.focus();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCommandMode && filteredCommands.length > 0) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setSelectedCmdIndex((i) => (i + 1) % filteredCommands.length);
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setSelectedCmdIndex(
            (i) => (i - 1 + filteredCommands.length) % filteredCommands.length,
          );
          return;
        }
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          selectCommand(filteredCommands[selectedCmdIndex]);
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          setInput("");
          return;
        }
      }

      if (e.key === "Enter" && !e.shiftKey && !isCommandMode) {
        e.preventDefault();
        handleSubmit();
      }
    };

    const handleChange = (value: string) => {
      setInput(value);
    };

    return (
      <div className="bg-surface-alt/80 border-t border-surface-border px-4 py-3">
        <div className="max-w-[760px] mx-auto">
          <form onSubmit={handleSubmit} className="flex gap-2 items-end">
            <div className="flex-1 relative">
              {isCommandMode && filteredCommands.length > 0 && (
                <CommandMenu
                  filter={cmdFilter}
                  selectedIndex={selectedCmdIndex}
                  onSelect={selectCommand}
                  onClose={() => setInput("")}
                />
              )}
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => handleChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isCommandMode ? "输入命令名..." : "输入消息... / 查看命令"}
                rows={1}
                disabled={disabled}
                className="input-chat w-full px-4 py-2.5 text-sm resize-none disabled:opacity-40 leading-relaxed"
              />
            </div>
            <button
              type="submit"
              disabled={disabled || !input.trim()}
              className="btn-send h-9 w-9 flex items-center justify-center shrink-0"
              aria-label="发送"
            >
              <svg
                className="w-3.5 h-3.5 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M5 12h14M12 5l7 7-7 7"
                />
              </svg>
            </button>
          </form>
        </div>
      </div>
    );
  },
);

ChatInput.displayName = "ChatInput";
export default ChatInput;
