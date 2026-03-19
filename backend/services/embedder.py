import httpx
from typing import List

CPP_ENGINE_URL = "http://localhost:8080/v1/embeddings"

async def get_embedding(text:str) -> List[float]:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            CPP_ENGINE_URL,
            json={"input":text},
            timeout=30.0
        )

        if response.status_code != 200:
            raise Exception(f"C++ engine error: {response.text}")
        
        data = response.json()
        return data["embedding"]
