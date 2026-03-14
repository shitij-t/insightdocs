# Understanding RAG: Embeddings, Chunks, and Vectors

When building an AI application like InsightDocs, you are building a **RAG** system (Retrieval-Augmented Generation). 

The problem RAG solves is that AI models (like ChatGPT) don't have infinite memory. If you upload a 500-page PDF, you cannot just paste the entire PDF into the AI's prompt at once because it's too big. 

Instead, we have to search the PDF for the *most relevant parts*, pull those parts out, and only give those specific sections to the AI to read. Here is how that works and what the jargon means:

## 1. Chunks
Because we can't feed a whole book to the AI, we chop the book up into smaller paragraphs. These paragraphs are called **chunks**.
*   **Example**: "In 1776, the Declaration of Independence was signed." -> This is one chunk.
*   In our database ([schema.sql](file:///Users/esty/Projects/project%20ideas/InsightDocs/schema.sql)), the `text_content` column in the `chunks` table stores these actual paragraphs of text.

## 2. Embeddings (Vectors)
How does a computer know which "chunk" is most relevant to a user's question? Computers don't understand English; they understand math. 
An **embedding** is a way of translating a chunk of text into a massive array of numbers that represent the *meaning* of that text. This array of numbers is also called a **vector**.

*   **Example chunk**: "The puppy played in the yard."
*   **Example embedding (vector)**: `[0.12, -0.45, 0.88, 0.02, ...]`

In our system, we are using an embedding model that creates vectors with **384 numbers** in them. That is why our database table has this line: `embedding vector(384)`. Every single chunk of text gets its own unique array of 384 numbers.

## 3. Vector Search (Why we need `pgvector`)
If I ask the question, "Where did the young dog go?", the system will:
1. Turn my question into an embedding (a 384-number vector).
2. Compare my question's numbers against all the numbers in the database.
3. It uses trigonometry (Cosine Similarity) to find the vectors that are mathematically "closest" to my question's vector.
4. It finds that the vector for "The puppy played in the yard" is mathematically very close to "Where did the young dog go?" because the *meanings* are similar, even though the words are completely different.

Regular Postgres databases can't do this kind of math. That is why we are installing the `pgvector` extension! It gives Postgres the superpower to compare arrays of numbers at lightning speed.

## Summary of the Full Process
1. **Upload**: You upload `history_book.pdf`.
2. **Chunking**: Python chops the PDF into 1,000 small paragraphs (chunks).
3. **Embedding**: Python sends each chunk to the AI to get its 384-number vector (embedding).
4. **Storage**: Both the text of the chunk AND its vector are saved to Postgres.
5. **Question**: You ask, "Who signed the declaration?"
6. **Search**: Postgres uses `pgvector` to find the chunk whose vector most closely matches your question's vector.
7. **Answer**: Python takes that one chunk, hands it to the LLM (C++ engine), and says, "Read this paragraph and answer the user's question."
