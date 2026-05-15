export interface TagDef {
  id: string;
  emoji: string;
  label: string;
  color: string;
}

export const ALL_TAGS: TagDef[] = [
  { id: "important", emoji: "⭐", label: "重要", color: "#F59E0B" },
  { id: "work", emoji: "📌", label: "工作", color: "#3B82F6" },
  { id: "idea", emoji: "💡", label: "灵感", color: "#8B5CF6" },
  { id: "learning", emoji: "📚", label: "学习", color: "#10B981" },
];

export function getTagDef(id: string): TagDef | undefined {
  return ALL_TAGS.find((t) => t.id === id);
}
