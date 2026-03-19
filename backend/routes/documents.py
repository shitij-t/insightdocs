from fastapi import APIRouter,UploadFile,File,HTTPException
import asyncio
from pgvector.psycopg2 import register_vector
from database import get_connection

from services.chunker import extract_text_from_file,chunk_text
from services.embedder import get_embedding

router = APIRouter()

@router.post("/")
async def upload_document(file:UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400,detail="No filename Provided")

    try:
        # extract and chunk the file
        file_bytes = await file.read()
        text = extract_text_from_file(file_bytes,file.filename)
        chunks = chunk_text(text)

        # get the vector embeddings for the chunks from the cpp server
        embedding_tasks = [get_embedding(chunk) for chunk in chunks]
        # calling c++ over multiple async calls|| basically a promise.all
        embeddings = await asyncio.gather(*embedding_tasks)

        # save these embeddings to vector
        with get_connection() as conn:
            # register 
            register_vector(conn)
            with conn.cursor() as cur:
                cur.execute("INSERT INTO documents (filename) VALUES (%s) RETURNING id",(file.filename,))
                doc_id = cur.fetchone()[0]

                for chunk,embedding in zip(chunks,embeddings):
                    cur.execute("INSERT INTO chunks (document_id, text_content, embedding) VALUES (%s, %s, %s)",
                        (doc_id, chunk, embedding)
                    )
                conn.commit()

        return {
            "status":"success",
            "filename":file.filename,
            "chunks_processed":len(chunks)
        }
    except Exception as e:
        raise HTTPException(status_code=400,detail=str(e))