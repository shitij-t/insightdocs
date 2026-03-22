# InsightDocs

> **A fully local, private RAG (Retrieval-Augmented Generation) system.**  
> Upload your PDFs and text files, then have a conversation with an AI that actually understands them.

**InsightDocs is 100% offline.** Your documents never leave your machine. No API keys, no cloud costs, no subscriptions.

---

## What is this?

InsightDocs lets you chat with your documents using a local Large Language Model. Drop in a 1,000-page textbook, a research paper, or a legal contract — and ask questions about it in plain English.

Under the hood, it uses a technique called **Retrieval-Augmented Generation (RAG)**:
1. Your document is split into overlapping text chunks.
2. Each chunk is converted into a semantic vector embedding (a mathematical fingerprint of its meaning).
3. When you ask a question, the most relevant chunks are fetched from the database using vector similarity search.
4. Those chunks are injected into the LLM's context before it generates an answer.

The result is an AI that answers specifically from your documents, rather than hallucinating from general training data.

---

## Architecture

InsightDocs is built as a set of independent microservices that communicate over HTTP:

```
┌─────────────────┐         ┌──────────────────────┐
│   Next.js UI    │  ─────► │  FastAPI Backend      │
│   (Port 3000)   │         │  (Port 8000)          │
└─────────────────┘         └──────────┬────────────┘
                                        │
                    ┌───────────────────┼───────────────────────┐
                    ▼                   ▼                       ▼
         ┌──────────────────┐ ┌──────────────────┐  ┌──────────────────────┐
         │  C++ Embed Engine │ │  llama-server    │  │  PostgreSQL          │
         │  (Port 8080)      │ │  (Port 8081)     │  │  + pgvector          │
         │  nomic-embed-text │ │  Mistral 7B etc. │  │  (Port 5432)         │
         └──────────────────┘ └──────────────────┘  └──────────────────────┘
```

| Component | Technology | Role |
|---|---|---|
| **Frontend** | Next.js + Tailwind CSS | Chat UI, document sidebar, drag-and-drop upload |
| **Backend** | Python + FastAPI | Orchestrates chunking, embedding, retrieval, and streaming |
| **Embed Engine** | C++ + llama.cpp | Generates vector embeddings using `nomic-embed-text-v1.5` |
| **Chat Server** | llama-server (from llama.cpp) | Streams LLM completions using a GGUF chat model |
| **Database** | PostgreSQL + pgvector | Stores document metadata and dense vector embeddings |

---

## Features

- 📄 **PDF and TXT support** — drag-and-drop upload via the browser
- 🔍 **Semantic search** — finds relevant chunks even if you don't use exact keywords
- 🌊 **Streaming responses** — AI replies appear token-by-token as they are generated
- ⚡ **Background processing** — large documents are embedded asynchronously so the UI never hangs
- 🔒 **Fully local & private** — no internet connection required after setup
- 🧵 **Thread-safe C++ engine** — concurrent upload requests are handled safely with a mutex

---

## Prerequisites

Make sure you have the following installed before getting started:

| Dependency | Purpose |
|---|---|
| [Docker](https://www.docker.com/products/docker-desktop) | Runs PostgreSQL with the pgvector extension |
| [CMake](https://cmake.org/download/) & a C++ compiler | Builds the embedding engine from source |
| [Python 3.10+](https://www.python.org/downloads/) | Runs the FastAPI backend |
| [Node.js 18+](https://nodejs.org/) & pnpm | Runs the Next.js frontend |
| A GGUF chat model | Download a GGUF instruction-tuned model (see Step 3) |
| A GGUF embedding model | Download `nomic-embed-text-v1.5.gguf` (see Step 4) |

> **Note:** Both GGUF model files need to be downloaded manually and placed in the `engine/` directory. They are not included in this repository due to file size limits.

---

## Setup Guide

### Step 1 — Clone the repository

```bash
git clone <YOUR_REPO_URL>
cd InsightDocs
```

### Step 2 — Set up the Database

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
# Open .env and set your POSTGRES_USER, POSTGRES_PASSWORD, and POSTGRES_DB
```

Then start PostgreSQL with Docker:

```bash
docker compose up -d
```

Once running, apply the database schema. You only need to do this once:

```bash
# Replace the values below with whatever you set in your .env
psql -h localhost -U myuser -d insightdocs -f backend/schema.sql
```

---

### Step 3 — Download a Chat LLM

Download any GGUF-format instruction-tuned model and place it in the `engine/` folder.

A recommended starting point (~4GB, runs on most machines):
```
https://huggingface.co/bartowski/Mistral-7B-Instruct-v0.3-GGUF
```
Download `Mistral-7B-Instruct-v0.3-Q4_K_M.gguf` and save it to `engine/`.

---

### Step 4 — Download the Embedding Model & Build the C++ Engine

First, download the embedding model and place it in the `engine/` folder:

```
https://huggingface.co/nomic-ai/nomic-embed-text-v1.5-GGUF
```

Download `nomic-embed-text-v1.5.f16.gguf` and save it to `engine/` as `nomic-embed-text-v1.5.gguf`.

Then build the C++ engine:

```bash
cd engine
mkdir -p build && cd build
cmake .. -DCMAKE_BUILD_TYPE=Release
make -j$(nproc)
```

Then start the embedding server:
```bash
# From the engine/build directory
./engine
```
This starts the embedding engine on **port 8080**.

---

### Step 5 — Start the Chat Server (llama-server)

The `llama-server` binary is built as part of the llama.cpp submodule during Step 4.

```bash
# From the engine/ directory — replace the model filename if using a different one
./build/llama.cpp/bin/llama-server \
  --model mistral-7b-instruct-v0.3-q4_k_m.gguf \
  --host 0.0.0.0 \
  --port 8081
```

---

### Step 6 — Start the Python Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # On Windows: venv\Scripts\activate
pip install -r requirements.txt

uvicorn main:app --reload --port 8000
```

---

### Step 7 — Start the Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Usage

1. **Upload a document** — drag a PDF or TXT file into the sidebar, or click the upload zone.
2. **Wait for processing** — you will see a yellow "Scanning..." badge next to the document name while it's being embedded in the background.
3. **Start chatting** — once the badge disappears, type your question in the chat bar and press Enter.

---

## Running the Tests

```bash
cd backend
source venv/bin/activate
export PYTHONPATH=$PWD

# Unit tests (chunker logic)
pytest tests/test_chunker.py

# Database verification (confirms pgvector cosine similarity is working)
python tests/test_db_vector.py
```

---

## Project Structure

```
InsightDocs/
├── backend/
│   ├── main.py              # FastAPI app entrypoint
│   ├── database.py          # PostgreSQL connection helper
│   ├── schema.sql           # DB table definitions (run once to initialize)
│   ├── requirements.txt     # Python dependencies
│   ├── routes/
│   │   ├── documents.py     # Upload, list, and status endpoints
│   │   └── chat.py          # RAG query + streaming response endpoint
│   ├── services/
│   │   ├── chunker.py       # Text extraction and chunk splitting logic
│   │   └── embedder.py      # HTTP client to the C++ embedding engine
│   └── tests/
│       ├── test_chunker.py  # Unit tests for chunking
│       └── test_db_vector.py # Integration test for pgvector
├── engine/
│   ├── src/main.cpp         # C++ embedding server source
│   ├── CMakeLists.txt       # Build configuration
│   ├── llama.cpp/           # llama.cpp submodule
│   └── nomic-embed-text-v1.5.gguf  # Bundled embedding model
├── frontend/
│   └── src/app/
│       ├── page.tsx          # Main React UI component
│       └── globals.css       # Global styles
├── docker-compose.yml        # PostgreSQL + pgvector container
└── .env.example              # Template for environment variables
```

---

## Platform Support

This project is **cross-platform**. The C++ source code compiles natively on macOS, Linux, and Windows.

When you run `cmake .. && make`, the compiler automatically detects your CPU architecture. If you have an Nvidia GPU, llama.cpp will detect CUDA and compile GPU acceleration automatically.

---

## License

MIT
