# InsightDocs 🧠

InsightDocs is a stupidly fast, fully local, private Retrieval-Augmented Generation (RAG) web application. It allows you to upload PDFs and text documents and instantly chat with an AI about their contents—without sending any of your data to the cloud.

## Architecture
This project is built from scratch strictly adhering to microservice architecture to achieve maximum performance and separation of concerns.

1. **Frontend**: A modern UI built with Next.js, React, and Tailwind CSS.
2. **Orchestrator**: A Python FastAPI backend that handles file uploads, text chunking, and routing.
3. **Database**: PostgreSQL with the `pgvector` extension (running via Docker) to store and perform mathematical Cosine Similarity searches on text vectors.
4. **AI Inference Engines (The heavy lifting)**:
   - **Custom C++ Engine**: A custom HTTP server built in C++ using `llama.cpp` and `cpp-httplib` that generates 768-dimensional text embeddings in milliseconds.
   - **Generation Engine**: A pre-compiled `llama-server` binary that streams the final LLM response back to the user token-by-token.

## Prerequisites
- Docker & Docker Compose
- Node.js & pnpm
- Python 3.12+
- C++ Build Tools (CMake, Make, Clang/GCC)
- A downloaded GGUF large language model for chat (e.g., `mistral-7b-instruct.gguf`). *(Note: The 50MB `nomic-embed-text-v1.5.gguf` embedding model is already bundled in this repository for seamless setup!)*

## How to Run the Stack
Because InsightDocs is a microservice architecture, you need to spin up the four components in parallel.

### 0. Build the C++ Engine
Before running the engine for the first time, you must compile it (and `llama-server`) using CMake:
```bash
cd engine
mkdir build
cd build
cmake ..
make -j8
```

### 1. Start the Vector Database
```bash
docker compose up -d
```

### 2. Start the C++ Embedding Engine
Handles text -> math conversion on Port 8080.
```bash
cd engine/build
./engine
```

### 3. Start the C++ LLM Server
Handles math + context -> human language on Port 8081.
*(Update the path to wherever your large language model is stored)*
```bash
cd engine/build
./bin/llama-server -m /path/to/mistral-7b-instruct.gguf --port 8081
```

### 4. Start the Python Backend
Handles file uploads, chunking, and database queries on Port 8000.
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
fastapi dev
```

### 5. Start the Next.js Frontend
Runs the web UI on Port 3000.
```bash
cd frontend
pnpm dev
```

---
Navigate to [http://localhost:3000](http://localhost:3000) and drop a PDF to get started!
