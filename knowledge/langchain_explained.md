# Understanding LangChain

**LangChain** is arguably the most famous open-source framework in the AI ecosystem right now. It is a Python (and JavaScript) library designed to make building LLM applications (like our RAG system) easier.

If you think of an LLM (like ChatGPT or Llama-3) as the "brain," LangChain is the "nervous system" that connects that brain to the outside world.

## Why was LangChain created?
By default, LLMs only do one thing: they take text in, and they spit text out. They cannot:
* Read a PDF.
* Search Google.
* Send an email.
* Query a PostgreSQL database.
* Remember what you said 5 minutes ago.

**LangChain** provides thousands of pre-built "tools" and "wrappers" to give LLMs these abilities. 

## The Core Concepts of LangChain

1. **Document Loaders**: Pre-built tools to suck text out of PDFs, Notion, Word docs, YouTube transcripts, etc.
2. **Text Splitters (Chunking)**: Code that automatically chops your documents into the "chunks" we talked about earlier.
3. **Chains**: The core idea. A "chain" links multiple steps together. For example, a basic RAG chain is:
   `User Query -> Search Database -> Inject Chunks into Prompt -> Call LLM -> Return Answer`
4. **Agents**: An advanced concept where you give the LLM a list of tools (like a calculator, a web browser, and a database) and say "figure out how to answer the user's question." The LLM decides *on its own* which tools to use and in what order.

## Are we using LangChain in InsightDocs?
**No, we are intentionally NOT using LangChain for this project.**

Here is why:
1. **The "Black Box" Problem**: LangChain hides a lot of the magic behind its classes. Because this is a learning project, we want to write the core logic ourselves. We want to *see* exactly how the prompt is built and how the database is queried.
2. **Speed and Bloat**: LangChain is massive and can be slow. Since we are building a high-performance C++ backend, wrapping it in heavy Python abstractions defeats the purpose.
3. **Control**: By writing the RAG logic ourselves in FastAPI, we have absolute 100% control over the architecture.

By building InsightDocs *without* LangChain, you will actually understand exactly *how* LangChain works under the hood. Once you finish this project, if you ever decide to use LangChain in the future, you will be an absolute master at it because you built the system from scratch yourself!
