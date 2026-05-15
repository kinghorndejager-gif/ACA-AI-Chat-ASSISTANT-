"""RAG service — document chunking, embedding, and retrieval via ChromaDB."""

import hashlib
import json
import os
import re
from typing import List

import chromadb
from chromadb.api.types import EmbeddingFunction, Embeddings

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
DOCS_DIR = os.path.join(DATA_DIR, "documents")
CHROMA_DIR = os.path.join(DATA_DIR, "chroma")
META_FILE = os.path.join(DATA_DIR, "documents_meta.json")

CHUNK_SIZE = 500
CHUNK_OVERLAP = 50

_client = None
_collection = None


# ── local embedding (no downloads needed) ────────────────────────────

class LocalEmbedding(EmbeddingFunction):
    """Character n-gram hash embedding — deterministic, local-only."""

    def __init__(self, dim: int = 384):
        self.dim = dim

    @staticmethod
    def name() -> str:
        return "local_ngram"

    def __call__(self, texts: List[str]) -> Embeddings:
        out = []
        for text in texts:
            vec = [0.0] * self.dim
            for i in range(len(text)):
                for n in range(1, 4):
                    if i + n <= len(text):
                        idx = hash(text[i:i+n]) % self.dim
                        vec[idx] += 1.0
            norm = sum(x * x for x in vec) ** 0.5
            if norm:
                vec = [x / norm for x in vec]
            out.append(vec)
        return out


# ── helpers ──────────────────────────────────────────────────────────

def _get_client() -> chromadb.PersistentClient:
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(path=CHROMA_DIR)
    return _client


def _get_collection():
    global _collection
    if _collection is None:
        client = _get_client()
        _collection = client.get_or_create_collection(
            name="documents",
            embedding_function=LocalEmbedding(),
            metadata={"hnsw:space": "cosine"},
        )
    return _collection


def _load_meta() -> list[dict]:
    if not os.path.exists(META_FILE):
        return []
    with open(META_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def _save_meta(meta: list[dict]):
    os.makedirs(os.path.dirname(META_FILE), exist_ok=True)
    with open(META_FILE, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)


def _chunk_text(text: str, source: str) -> list[tuple[str, dict]]:
    text = re.sub(r"\s+", " ", text).strip()
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + CHUNK_SIZE, len(text))
        chunk = text[start:end]
        if end < len(text):
            boundary = max(
                chunk.rfind(". "),
                chunk.rfind("! "),
                chunk.rfind("? "),
                chunk.rfind("\n"),
            )
            if boundary > CHUNK_SIZE - 100:
                end = boundary + 1
                chunk = text[start:end]
        chunks.append((chunk.strip(), {"source": source, "chunk": len(chunks)}))
        if end >= len(text):
            break
        start = end - CHUNK_OVERLAP
    return chunks


def _extract_text(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".pdf":
        import fitz
        text_parts = []
        with fitz.open(file_path) as doc:
            for page in doc:
                text_parts.append(page.get_text())
        return "\n".join(text_parts)
    elif ext in (".txt", ".md"):
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            return f.read()
    else:
        raise ValueError(f"Unsupported file type: {ext}")


# ── public API ───────────────────────────────────────────────────────

async def init_rag():
    os.makedirs(DOCS_DIR, exist_ok=True)
    os.makedirs(CHROMA_DIR, exist_ok=True)
    if not os.path.exists(META_FILE):
        _save_meta([])


async def add_document(file_path: str, original_name: str) -> str:
    text = _extract_text(file_path)
    chunks = _chunk_text(text, original_name)

    content_hash = hashlib.md5(open(file_path, "rb").read()).hexdigest()
    doc_id = content_hash[:12]

    collection = _get_collection()
    ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
    documents = [c for c, _ in chunks]
    metadatas = [{**m, "doc_id": doc_id} for _, m in chunks]

    collection.delete(where={"doc_id": doc_id})
    collection.add(ids=ids, documents=documents, metadatas=metadatas)

    meta = _load_meta()
    meta.append({"id": doc_id, "name": original_name, "chunks": len(chunks), "path": file_path})
    _save_meta(meta)
    return doc_id


async def search(query: str, k: int = 5) -> list[dict]:
    collection = _get_collection()
    count = collection.count()
    if count == 0:
        return []
    results = collection.query(query_texts=[query], n_results=min(k, count))
    out = []
    for i in range(len(results["ids"][0])):
        out.append({
            "content": results["documents"][0][i],
            "source": results["metadatas"][0][i].get("source", ""),
            "score": round(1 - (results["distances"][0][i] if results.get("distances") else 0), 3),
        })
    return out


async def list_documents() -> list[dict]:
    return _load_meta()


async def delete_document(doc_id: str) -> bool:
    meta = _load_meta()
    before = len(meta)
    meta = [d for d in meta if d["id"] != doc_id]
    if len(meta) == before:
        return False
    _save_meta(meta)
    collection = _get_collection()
    collection.delete(where={"doc_id": doc_id})
    for d in meta:
        path = d.get("path", "")
        if os.path.exists(path):
            os.remove(path)
    return True
