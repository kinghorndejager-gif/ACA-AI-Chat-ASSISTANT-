"use client";

import { useState, useRef, useEffect } from "react";
import { Personality, PERSONALITIES } from "@/lib/personalities";

interface Props {
  current: Personality;
  onSelect: (p: Personality) => void;
}

export default function PersonalitySelector({ current, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [animating, setAnimating] = useState<Personality | null>(null);
  const [animPhase, setAnimPhase] = useState<"in" | "out" | null>(null);
  const [flashText, setFlashText] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const handleSelect = (p: Personality) => {
    if (p.id === current.id) {
      setOpen(false);
      return;
    }

    setFlashText(`${p.emoji} ${p.name}`);
    setAnimating(p);
    setAnimPhase("in");
    setOpen(false);

    setTimeout(() => {
      onSelect(p);
      setAnimPhase("out");
    }, 400);

    setTimeout(() => {
      setAnimating(null);
      setAnimPhase(null);
      setFlashText("");
    }, 650);
  };

  return (
    <>
      {/* Full-screen sweep transition */}
      {animating && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <div
            className={`absolute inset-0 ${
              animPhase === "in"
                ? "animate-personality-sweep"
                : "animate-personality-fade"
            }`}
            style={{ background: animating.color }}
          />
          {animPhase === "in" && (
            <span
              className="relative z-10 text-white font-bold text-lg tracking-wide animate-personality-flash"
            >
              {flashText}
            </span>
          )}
        </div>
      )}

      {/* Trigger + Dropdown */}
      <div className="relative" ref={ref}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] transition-all duration-200 hover:bg-surface-hover/50"
          style={{ color: current.color }}
          aria-label="切换人格"
        >
          <span className="text-sm leading-none">{current.emoji}</span>
          <span className="font-semibold tracking-wide">{current.name}</span>
          <svg className="w-3 h-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div className="absolute left-0 top-full mt-1.5 w-80 dropdown-menu z-40 p-2 space-y-1">
            {PERSONALITIES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelect(p)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-all duration-150 flex items-center gap-3 ${
                  p.id === current.id
                    ? "bg-accent/10 ring-1 ring-accent/30"
                    : "hover:bg-surface-hover/50 active:scale-[0.98]"
                }`}
              >
                <span className="text-xl leading-none">{p.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-text-primary">{p.name}</div>
                  <div className="text-[11px] text-text-secondary truncate leading-tight mt-0.5">
                    {p.description}
                  </div>
                </div>
                {p.id === current.id && (
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: p.color }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
