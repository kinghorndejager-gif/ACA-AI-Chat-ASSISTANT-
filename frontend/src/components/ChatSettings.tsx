"use client";

import { useState, useRef, useEffect } from "react";

export interface ChatSettings {
  temperature: number;
  maxTokens: number;
}

interface Props {
  value: ChatSettings;
  onChange: (v: ChatSettings) => void;
}

const PRESETS = [
  { label: "快速", temp: 0.3, tokens: 1024, desc: "简短" },
  { label: "均衡", temp: 0.7, tokens: 2048, desc: "默认" },
  { label: "创意", temp: 1.2, tokens: 4096, desc: "长文" },
];

export default function ChatSettingsPanel({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const isPreset = (t: number, m: number) =>
    PRESETS.some((p) => p.temp === t && p.tokens === m);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`btn-secondary px-2 py-1 text-[11px] flex items-center gap-1 ${
          open ? "ring-1 ring-accent/40" : ""
        }`}
        aria-label="生成设置"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-72 dropdown-menu z-40 p-4 space-y-4">
          <div className="flex gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange({ temperature: p.temp, maxTokens: p.tokens })}
                className={`flex-1 text-center px-2 py-1.5 rounded-lg text-[11px] border transition-all ${
                  value.temperature === p.temp && value.maxTokens === p.tokens
                    ? "bg-accent/15 border-accent/40 text-accent-light"
                    : "border-surface-border text-text-secondary hover:text-text-primary hover:border-text-secondary/30"
                }`}
              >
                <div className="font-medium">{p.label}</div>
                <div className="opacity-60">{p.desc}</div>
              </button>
            ))}
          </div>

          <div className="h-px bg-surface-border" />

          <div>
            <div className="flex justify-between text-[11px] text-text-secondary mb-1.5">
              <span>温度</span>
              <span className="tabular-nums">{value.temperature.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={value.temperature}
              onChange={(e) => onChange({ ...value, temperature: parseFloat(e.target.value) })}
              className="w-full h-1 rounded-full appearance-none cursor-pointer range-slider"
              style={{
                background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${(value.temperature / 2) * 100}%, var(--border) ${(value.temperature / 2) * 100}%, var(--border) 100%)`,
              }}
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-text-secondary mb-1.5">
              <span>最大长度</span>
              <span className="tabular-nums">{value.maxTokens}</span>
            </div>
            <input
              type="range"
              min="512"
              max="8192"
              step="256"
              value={value.maxTokens}
              onChange={(e) => onChange({ ...value, maxTokens: parseInt(e.target.value) })}
              className="w-full h-1 rounded-full appearance-none cursor-pointer range-slider"
              style={{
                background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${((value.maxTokens - 512) / (8192 - 512)) * 100}%, var(--border) ${((value.maxTokens - 512) / (8192 - 512)) * 100}%, var(--border) 100%)`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
