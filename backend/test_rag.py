"""Quick test for RAG service."""
import time, asyncio
from app.services.rag_service import add_document, search, list_documents

async def test():
    t = time.time()
    doc_id = await add_document("test_upload.md", "test_upload.md")
    t1 = time.time()
    print(f"Upload: {t1-t:.2f}s, doc_id={doc_id}")

    docs = await list_documents()
    print(f"Docs: {docs}")

    for q in ["DeepSeek", "Claude", "GPT"]:
        results = await search(q, k=3)
        print(f"\nSearch [{q}] ({len(results)} results):")
        for r in results:
            s = r["content"][:80].replace("\n", " ")
            print(f'  [{r["score"]}] {r["source"]}: {s}')

if __name__ == "__main__":
    asyncio.run(test())
