from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
import asyncio
from pgvector.psycopg2 import register_vector
from database import get_connection

from services.chunker import extract_text_from_file, chunk_text
from services.embedder import get_embedding

router = APIRouter()

# i use this for status of uplaoded document
doc_statuses = {}

# max 10 concurrent embedding requests
EMBEDDING_SEMAPHORE = asyncio.Semaphore(10)


async def get_embedding_limited(chunk):
    async with EMBEDDING_SEMAPHORE:
        return await get_embedding(chunk)


@router.get("/")
async def get_documents():
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT filename FROM documents ORDER BY upload_date DESC")
                results = cur.fetchall()

        db_filenames = {row[0] for row in results}
        documents_list = [
            {"name": row[0], "status": doc_statuses.get(row[0], "completed")}
            for row in results
        ]

        
        for filename, status in doc_statuses.items():
            if filename not in db_filenames:
                documents_list.append({"name": filename, "status": status})

        return {"documents": documents_list}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status/{filename}")
async def get_document_status(filename: str):
    # if its in the map return the status
    if filename in doc_statuses:
        return {"filename": filename, "status": doc_statuses[filename]}
    
    # if its not present in the map, prolly finished processing and in the db
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT id FROM documents WHERE filename = %s", (filename,))
                if cur.fetchone():
                    return {"filename": filename, "status": "completed"}
    except Exception:
        pass

    raise HTTPException(status_code=404, detail="Document not found")


def save_to_db(filename, chunks, embeddings):
    with get_connection() as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            cur.execute("INSERT INTO documents (filename) VALUES (%s) RETURNING id", (filename,))
            doc_id = cur.fetchone()[0]
            for chunk, embedding in zip(chunks, embeddings):
                clean_chunk = chunk.replace("\x00", "")  # strip NUL characters
                cur.execute(
                    "INSERT INTO chunks (document_id, text_content, embedding) VALUES (%s, %s, %s)",
                    (doc_id, clean_chunk, embedding)
                )
            conn.commit()


async def process_document_background(filename: str, file_bytes: bytes):
    try:
        text = extract_text_from_file(file_bytes, filename)
        chunks = chunk_text(text)

        embedding_tasks = [get_embedding_limited(chunk) for chunk in chunks]
        embeddings = await asyncio.gather(*embedding_tasks)

        # new thread so no block my event loopy
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, save_to_db, filename, chunks, embeddings)

        doc_statuses[filename] = "completed"
        print(f"[{filename}] Background processing completed successfully.")

    except Exception as e:
        doc_statuses[filename] = "error"
        print(f"[{filename}] Background processing failed: {str(e)}")


@router.post("/")
async def upload_document(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename Provided")

    try:
        # read the file bytes asynchronously
        file_bytes = await file.read()

        # in the dictionary mark as processing
        doc_statuses[file.filename] = "processing"

        # process it in the bg
        background_tasks.add_task(process_document_background, file.filename, file_bytes)

        return {
            "status": "processing",
            "filename": file.filename,
            "message": "Document is being embedded in the background."
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))