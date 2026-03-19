from fastapi import APIRouter,HTTPException
from pydantic import BaseModel
from fastapi.responses import StreamingResponse
from pgvector.psycopg2 import register_vector

import httpx
import json

from database import get_connection
from services.embedder import get_embedding

router = APIRouter()

class ChatRequest(BaseModel):
    query:str

LLAMA_SERVER_URL = "http://localhost:8081/v1/chat/completions"

async def stream_llm_response(prompt:str):
    payload = {
        "messages": [
            {"role": "system", "content": "You are InsightDocs, a helpful AI assistant. Answer the user's question using ONLY the provided context. If the context does not contain the answer, say 'I cannot answer this based on the provided documents.'"},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.3,
        "stream": True 
    }

    async with httpx.AsyncClient() as client:
        async with client.stream("POST",LLAMA_SERVER_URL,json=payload,timeout=60.0) as response:
            async for line in response.aiter_lines():
                if line.startswith("data: "):
                    data_str = line[6:]
                    if data_str == "[DONE]":
                        break

                    data = json.loads(data_str)

                    if "choices" in data and len(data["choices"]) > 0:
                        delta = data["choices"][0].get("delta",{})
                        content = delta.get("content")
                        
                        if content:
                            yield content


@router.post("/")
async def chat(request: ChatRequest):
    try:
        # send request to c++ server to turn user question to embedding
        query_embedding = await get_embedding(request.query)
        # search postgres 
        with get_connection() as conn:
            register_vector(conn)
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT text_content 
                    FROM chunks 
                    ORDER BY embedding <=> %s::vector 
                    LIMIT 3;
                    """,
                    (query_embedding,)
                )
                results = cur.fetchall()
        
        # combine the text
        context = "\n\n".join([row[0] for row in results])
        
        # create final prompt 
        final_prompt = f"Context:\n{context}\n\nQuestion: {request.query}"
        print("Sending prompt to LLM...")
        # stream response back
        return StreamingResponse(
            stream_llm_response(final_prompt), 
            media_type="text/event-stream"
        )
                
    except Exception as e:
        print(f"Error in chat route: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))