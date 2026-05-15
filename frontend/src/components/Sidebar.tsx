"use client";

import { useState, useRef, useEffect } from "react";
import { Conversation } from "@/lib/api";
import { ALL_TAGS, getTagDef } from "@/lib/tags";
import clsx from "clsx";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onToggleTag: (id: string, tag: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onDelete,
  onNew,
  onRename,
  onToggleTag,
  isOpen,
  onToggle,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [groupByTag, setGroupByTag] = useState(false);
  const [tagPicker, setTagPicker] = useState<string | null>(null);
  const tagPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (tagPickerRef.current && !tagPickerRef.current.contains(e.target as Node)) {
        setTagPicker(null);
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const startEdit = (id: string, title: string) => {
    setEditingId(id);
    setEditValue(title);
  };

  const confirmEdit = () => {
    if (editingId && editValue.trim()) {
      onRename(editingId, editValue.trim());
    }
    setEditingId(null);
  };

  const cancelEdit = () => setEditingId(null);

  // Group conversations by tag when groupByTag is active
  const grouped = groupByTag
    ? (() => {
        const groups: { tag?: (typeof ALL_TAGS)[number]; convs: Conversation[] }[] = [];
        const tagged = new Set<string>();

        for (const tag of ALL_TAGS) {
          const match = conversations.filter((c) => c.tags?.includes(tag.id));
          if (match.length > 0) {
            match.forEach((c) => tagged.add(c.id));
            groups.push({ tag, convs: match });
          }
        }

        const untagged = conversations.filter((c) => !tagged.has(c.id));
        if (untagged.length > 0) groups.push({ convs: untagged });

        return groups;
      })()
    : null;

  const TagBadges = ({ conv }: { conv: Conversation }) => (
    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
      {conv.tags?.map((tid) => {
        const def = getTagDef(tid);
        return def ? (
          <button
            key={tid}
            type="button"
            onClick={() => onToggleTag(conv.id, tid)}
            className="text-xs leading-none hover:scale-110 transition-transform"
            title={`${def.label}（点击移除）`}
          >
            {def.emoji}
          </button>
        ) : null;
      })}
      {/* Tag adder */}
      <div className="relative" ref={tagPicker}>
        <button
          type="button"
          onClick={() => setTagPicker(tagPicker === conv.id ? null : conv.id)}
          className="text-[10px] text-text-secondary/30 hover:text-text-secondary/70 transition-colors leading-none px-0.5"
          title="添加标签"
        >
          +
        </button>
        {tagPicker === conv.id && (
          <div
            ref={tagPickerRef}
            className="absolute left-0 bottom-full mb-1 bg-surface border border-surface-border rounded-lg shadow-lg z-50 p-1 min-w-[120px]"
            onClick={(e) => e.stopPropagation()}
          >
            {ALL_TAGS.map((tag) => {
              const active = conv.tags?.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => onToggleTag(conv.id, tag.id)}
                  className={clsx(
                    "w-full text-left px-2 py-1.5 rounded-md text-xs flex items-center gap-2 transition-colors",
                    active
                      ? "bg-accent/10 text-text-primary"
                      : "text-text-secondary hover:text-text-primary hover:bg-surface-hover/50",
                  )}
                >
                  <span>{tag.emoji}</span>
                  <span className="flex-1">{tag.label}</span>
                  {active && (
                    <svg className="w-3 h-3 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={onToggle}
        />
      )}

      <aside
        className={clsx(
          "flex flex-col h-full z-30",
          "fixed md:relative bg-bg-secondary",
          "transition-all duration-300 ease-out",
          isOpen ? "left-0" : "-left-72 md:left-0",
          "w-60",
        )}
      >
        <div className="p-4 pb-3">
          <div className="flex items-center justify-between mb-5">
            <span className="text-xs font-semibold tracking-wider text-text-secondary uppercase">
              对话
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setGroupByTag(!groupByTag)}
                className={clsx(
                  "p-1.5 rounded-lg transition-colors text-xs leading-none",
                  groupByTag
                    ? "bg-accent/15 text-accent-light"
                    : "btn-secondary",
                )}
                aria-label="标签分组"
                title="按标签分组"
              >
                🏷️
              </button>
              <button
                type="button"
                onClick={onNew}
                className="btn-secondary p-1.5"
                aria-label="新对话"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-0.5 scroll-clean">
          {conversations.length === 0 && (
            <p className="text-xs text-text-secondary text-center pt-8">
              暂无对话
            </p>
          )}

          {/* Grouped by tag */}
          {grouped
            ? grouped.map((g, gi) => (
                <div key={gi} className="mb-3">
                  <div className="flex items-center gap-1.5 px-1 py-1.5">
                    {g.tag ? (
                      <>
                        <span className="text-sm">{g.tag.emoji}</span>
                        <span className="text-[11px] font-medium text-text-secondary tracking-wide">
                          {g.tag.label}
                        </span>
                        <span className="text-[10px] text-text-secondary/30">
                          {g.convs.length}
                        </span>
                      </>
                    ) : (
                      <span className="text-[11px] text-text-secondary/40 tracking-wide px-0.5">
                        未分类
                      </span>
                    )}
                  </div>
                  {g.convs.map((conv) => (
                    <SidebarItem
                      key={conv.id}
                      conv={conv}
                      active={conv.id === activeId}
                      editing={editingId === conv.id}
                      editValue={editValue}
                      onSelect={() => { onSelect(conv.id); if (window.innerWidth < 768) onToggle(); }}
                      onDelete={() => onDelete(conv.id)}
                      onStartEdit={() => startEdit(conv.id, conv.title)}
                      onEditChange={(v) => setEditValue(v)}
                      onEditConfirm={confirmEdit}
                      onEditCancel={cancelEdit}
                      tagBadges={<TagBadges conv={conv} />}
                    />
                  ))}
                </div>
              ))
            : /* Flat list */
              conversations.map((conv) => (
                <SidebarItem
                  key={conv.id}
                  conv={conv}
                  active={conv.id === activeId}
                  editing={editingId === conv.id}
                  editValue={editValue}
                  onSelect={() => { onSelect(conv.id); if (window.innerWidth < 768) onToggle(); }}
                  onDelete={() => onDelete(conv.id)}
                  onStartEdit={() => startEdit(conv.id, conv.title)}
                  onEditChange={(v) => setEditValue(v)}
                  onEditConfirm={confirmEdit}
                  onEditCancel={cancelEdit}
                  tagBadges={<TagBadges conv={conv} />}
                />
              ))}
        </nav>

        <div className="p-3">
          <div className="text-[10px] text-text-secondary tracking-wider">
            AI Chat
          </div>
        </div>
      </aside>
    </>
  );
}

// --- Sub-component ---

interface SidebarItemProps {
  conv: Conversation;
  active: boolean;
  editing: boolean;
  editValue: string;
  onSelect: () => void;
  onDelete: () => void;
  onStartEdit: () => void;
  onEditChange: (v: string) => void;
  onEditConfirm: () => void;
  onEditCancel: () => void;
  tagBadges: React.ReactNode;
}

function SidebarItem({
  conv,
  active,
  editing,
  editValue,
  onSelect,
  onDelete,
  onStartEdit,
  onEditChange,
  onEditConfirm,
  onEditCancel,
  tagBadges,
}: SidebarItemProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);
  return (
    <div
      className={clsx(
        "sidebar-item group flex items-center justify-between",
        active && "active",
      )}
      onClick={onSelect}
    >
      {editing ? (
        <input
          ref={inputRef}
          value={editValue}
          onChange={(e) => onEditChange(e.target.value)}
          onBlur={onEditConfirm}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEditConfirm();
            if (e.key === "Escape") onEditCancel();
          }}
          onClick={(e) => e.stopPropagation()}
          aria-label="重命名对话"
          className="flex-1 text-xs bg-surface border border-accent/50 rounded px-1.5 py-0.5 outline-none text-text-primary min-w-0"
        />
      ) : (
        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          <span
            className="truncate flex-1 text-xs"
            onDoubleClick={(e) => {
              e.stopPropagation();
              onStartEdit();
            }}
            title="双击重命名"
          >
            {conv.title}
          </span>
          <div className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            {tagBadges}
          </div>
        </div>
      )}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="opacity-0 group-hover:opacity-100 ml-1.5 text-text-secondary hover:text-red-400 transition-all leading-none text-sm shrink-0"
        aria-label="删除"
      >
        ×
      </button>
    </div>
  );
}
