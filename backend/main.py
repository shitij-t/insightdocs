from fastapi import FastAPI
from routes import documents,chat

app = FastAPI(title="InsightDocs API")

app.include_router(documents.router,prefix="/v1/documents",tags=["Documents"])
app.include_router(chat.router,prefix="/v1/chat",tags=["Chat"])

@app.get("/health")
def health():
    return {"status":"ok"}

