from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes import documents,chat

app = FastAPI(title="InsightDocs API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents.router,prefix="/v1/documents",tags=["Documents"])
app.include_router(chat.router,prefix="/v1/chat",tags=["Chat"])

@app.get("/health")
def health():
    return {"status":"ok"}

