"use client";

import { useState, useEffect, useRef } from "react";
import {
  RagDocument,
  fetchRagDocuments,
  uploadRagDocument,
  deleteRagDocument,
} from "@/lib/api";

interface Props {
  onClose: () => void;
}

export default function KnowledgeBase({ onClose }: Props) {
  const [docs, setDocs] = useState<RagDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = () => {
    fetchRagDocuments()
      .then(setDocs)
      .catch(() => setError("加载知识库失败"));
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      await uploadRagDocument(file);
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRagDocument(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
    } catch {
      setError("删除失败");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div
        className="w-[480px] max-h-[80vh] flex flex-col rounded-xl shadow-2xl"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b shrink-0"
          style={{ borderColor: "var(--border)" }}>
          <h2 className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
            知识库
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg transition-colors"
            style={{ color: "var(--text-secondary)" }}
            aria-label="关闭"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 scroll-clean">
          {/* Upload area */}
          <label
            className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed cursor-pointer transition-colors"
            style={{
              borderColor: "var(--accent-muted)",
              background: "var(--accent-muted)",
            }}
          >
            <svg className="w-6 h-6" style={{ color: "var(--accent)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {uploading ? "处理中..." : "点击上传 PDF / TXT / MD"}
            </span>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.txt,.md"
              onChange={handleUpload}
              className="hidden"
              disabled={uploading}
            />
          </label>

          {error && (
            <div className="text-xs px-3 py-2 rounded-lg"
              style={{
                color: "rgba(239,68,68,0.8)",
                background: "rgba(239,68,68,0.08)",
                border: "1px solid rgba(239,68,68,0.15)",
              }}>
              {error}
            </div>
          )}

          {/* Document list */}
          {docs.length === 0 ? (
            <div className="text-xs text-center py-6" style={{ color: "var(--text-secondary)" }}>
              还没有上传文档
            </div>
          ) : (
            docs.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors"
                style={{
                  background: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                }}
              >
                <div className="flex-1 min-w-0 mr-3">
                  <div className="text-xs truncate" style={{ color: "var(--text-primary)" }}>
                    {doc.name}
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                    {doc.chunks} 个片段
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(doc.id)}
                  className="p-1 rounded transition-colors shrink-0"
                  style={{ color: "var(--text-secondary)" }}
                  aria-label="删除"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
