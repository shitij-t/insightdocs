# Inside the Embedding Function (llama.cpp)

The [generate_embedding](file:///Users/esty/Projects/project%20ideas/InsightDocs/engine/src/main.cpp#38-78) function interacts with raw hardware through `llama.cpp`'s C API. Here is exactly what happens when you turn text into vectors.

---

### Step 1: Tokenization
```cpp
const llama_vocab *vocab = llama_model_get_vocab(this->model);
int n_tokens = llama_tokenize(vocab, text.c_str(), text.length(), ...);
```
AI models only understand numbers, not English. [llama_tokenize](file:///Users/esty/Projects/project%20ideas/InsightDocs/engine/llama.cpp/include/llama.h#1108-1124) converts your string into an array of integers (tokens) using the model's vocabulary dictionary. We first get the vocab from the model, then tokenize against it. Our buffer holds up to 512 tokens.

### Step 2: Preparing the Batch
```cpp
llama_batch batch = llama_batch_init(n_tokens, 0, 1);
for (int i = 0; i < n_tokens; i++) {
    batch.token[i]     = tokens_buffer[i];
    batch.pos[i]       = i;
    batch.n_seq_id[i]  = 1;
    batch.seq_id[i][0] = 0;
    batch.logits[i]    = (i == n_tokens - 1) ? 1 : 0;
}
batch.n_tokens = n_tokens;
```
You don't feed tokens one-by-one — you bundle them into a "batch". Each token is tagged with its position, sequence ID, and whether it's the last token (where we want the embedding output from).

### Step 3: Clearing the Memory
```cpp
llama_memory_clear(llama_get_memory(this->ctx), true);
```
We wipe the context's memory clean so the model doesn't mix meanings from previous sentences with the current one. [llama_get_memory](file:///Users/esty/Projects/project%20ideas/InsightDocs/engine/llama.cpp/include/llama.h#545-546) retrieves the memory handle, and [llama_memory_clear](file:///Users/esty/Projects/project%20ideas/InsightDocs/engine/llama.cpp/include/llama.h#698-703) resets it.

### Step 4: The Hardware Execution
```cpp
if (llama_decode(this->ctx, batch) != 0) { ... }
```
This is where the actual AI math happens. The CPU/GPU runs the batch through the model's parameters (the weights inside the `.gguf` file) and calculates the meaning of the sentence.

### Step 5: Extracting the Result
```cpp
const int n_embd = llama_model_n_embd(this->model); // Returns 768 for nomic-embed-text
float *embd_ptr = llama_get_embeddings_seq(this->ctx, 0);
std::vector<float> embedding(embd_ptr, embd_ptr + n_embd);
```
1. [llama_model_n_embd](file:///Users/esty/Projects/project%20ideas/InsightDocs/engine/llama.cpp/include/llama.h#552-553) asks: "How long is your vector?" (Answer: 768 floats for our nomic model).
2. [llama_get_embeddings_seq](file:///Users/esty/Projects/project%20ideas/InsightDocs/engine/llama.cpp/include/llama.h#1009-1014) grabs a raw pointer to those 768 numbers in RAM.
3. We copy them into a safe `std::vector<float>` and return it.
