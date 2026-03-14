# Why split C++ and Python (FastAPI)?

If we are writing a complete HTTP server in C++ just to process AI tokens, why don't we just write the *entire* web app in C++? Why involve Python and FastAPI at all?

This is a classic question of **Microservice Architecture** vs. **Monolith Architecture**.

## The Monolith Approach (All C++)
We *could* build everything in C++. Our `cpp-httplib` server could:
1.  Receive the raw PDF uploads from Next.js.
2.  Parse the PDF binaries to extract text.
3.  Implement the array slicing logic to chunk the text.
4.  Connect to PostgreSQL using the `libpqxx` C++ driver.
5.  Run the actual `pgvector` SQL queries.
6.  Generate the embeddings.

**The Problem:** C++ is extremely fast, but it takes incredibly long to write and debug. Parsing PDFs in C++, chunking arrays, and writing raw SQL boilerplate in C++ would turn a 1-week project into a 2-month project.

## The Microservice Approach (C++ Worker / Python Router)
Instead, we play to the strengths of each language:

1.  **Python (FastAPI)** is famous for being the absolute fastest language to *write* business logic in. 
    *   Extracting text from a PDF in Python? 3 lines of code (using `PyMuPDF`).
    *   Connecting to Postgres and inserting arrays? 5 lines of code (using `SQLAlchemy`).
    *   Routing traffic and verifying user sessions? Built-in to FastAPI.

2.  **C++** is famous for being the absolute fastest language to *execute* math on a CPU/GPU.
    *   By isolating C++ to strictly handle the `llama.cpp` inference engine, we get maximum raw speed where it actually matters (the AI math).

### The "Orchestrator" Pattern
In our architecture, FastAPI acts as the "Orchestrator" or "API Gateway":
*   Next.js talks *only* to FastAPI.
*   FastAPI handles the messy business logic (PDFs, chunking, database queries).
*   When FastAPI needs heavy math done instantly, it acts as a client itself and asks our C++ `engine` for the answer.

This is exactly how massive companies scale their systems. If 1,000 users upload PDFs at the same time, you can spin up 10 instances of your C++ Engine across different servers, and your one Python FastAPI server can cleanly route math requests to all of them!
