import os
import uuid
from typing import Optional

from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from fastapi.responses import JSONResponse

from app.services.rag_service import (
    add_document,
    search,
    list_documents,
    delete_document,
    DOCS_DIR,
)

router = APIRouter(prefix="/api/rag")


@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    if file.filename is None:
        raise HTTPException(400, "文件名为空")
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in (".pdf", ".txt", ".md"):
        raise HTTPException(400, "仅支持 PDF / TXT / MD 文件")

    # Save file
    os.makedirs(DOCS_DIR, exist_ok=True)
    save_name = f"{uuid.uuid4().hex[:8]}{ext}"
    save_path = os.path.join(DOCS_DIR, save_name)
    content = await file.read()
    with open(save_path, "wb") as f:
        f.write(content)

    # Process
    try:
        doc_id = await add_document(save_path, file.filename)
    except Exception as e:
        os.remove(save_path)
        raise HTTPException(500, f"文档处理失败: {e}")

    return {"id": doc_id, "name": file.filename}


@router.get("/documents")
async def list_docs():
    return await list_documents()


@router.delete("/documents/{doc_id}")
async def remove_document(doc_id: str):
    ok = await delete_document(doc_id)
    if not ok:
        raise HTTPException(404, "文档不存在")
    return {"ok": True}


@router.post("/search")
async def search_docs(query: str = Form(...), k: int = Form(5)):
    results = await search(query, k=k)
    return {"results": results}
