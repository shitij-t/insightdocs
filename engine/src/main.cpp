#include "httplib.h"
#include "json.hpp"
#include "llama.h"
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
#include <mutex>

class LlamaEngine {
private:
  llama_model *model = nullptr;
  llama_context *ctx = nullptr;
  std::mutex mtx;

public:
  LlamaEngine(const std::string &model_path) {
    llama_backend_init();

    // load model
    llama_model_params model_params = llama_model_default_params();
    this->model = llama_model_load_from_file(model_path.c_str(), model_params);

    if (this->model == nullptr) {
      throw std::runtime_error("Failed to load model");
    }

    // load context
    llama_context_params ctx_params = llama_context_default_params();
    ctx_params.embeddings = true;
    this->ctx = llama_init_from_model(this->model, ctx_params);

    if (this->ctx == nullptr) {
      throw std::runtime_error("Failed to create context");
    }

    std::cout << "Model Loaded Sucessfully!\n";
  }

  std::vector<float> generate_embedding(const std::string &text) {
    std::lock_guard<std::mutex> lock(this->mtx);
    
    std::vector<llama_token> tokens_buffer(512);
    const llama_vocab *vocab = llama_model_get_vocab(this->model);
    int n_tokens =
        llama_tokenize(vocab, text.c_str(), text.length(), tokens_buffer.data(),
                       tokens_buffer.size(), true, false);

    if (n_tokens < 0) {
      throw std::runtime_error("Tokenization Failed: text too long");
    }
    tokens_buffer.resize(n_tokens);

    llama_batch batch = llama_batch_init(n_tokens, 0, 1);
    for (int i = 0; i < n_tokens; i++) {
      batch.token[i] = tokens_buffer[i];
      batch.pos[i] = i;
      batch.n_seq_id[i] = 1;
      batch.seq_id[i][0] = 0;
      batch.logits[i] = 1;
    }
    batch.n_tokens = n_tokens;

    llama_memory_clear(llama_get_memory(this->ctx), true);

    if (llama_encode(this->ctx, batch) != 0) {
      llama_batch_free(batch);
      throw std::runtime_error("llama_decode failed");
    }

    const int n_embd = llama_model_n_embd(this->model);
    float *embd_ptr = llama_get_embeddings_seq(this->ctx, 0);
    if (embd_ptr == nullptr) {
      llama_batch_free(batch);
      throw std::runtime_error("Failed to get Embeddings");
    }

    std::vector<float> embedding(embd_ptr, embd_ptr + n_embd);
    llama_batch_free(batch);
    return embedding;
  }

  ~LlamaEngine() {
    std::cout << "Unloading Model and Freeing Memory....\n";
    if (this->ctx) {
      llama_free(this->ctx);
    }
    if (this->model) {
      llama_model_free(this->model);
    }
    llama_backend_free();
  }
};

int main() {
  std::cout << "InsightDocs AI Engine Starting..." << std::endl;
  std::string model_path = "../nomic-embed-text-v1.5.gguf";

  try {
    LlamaEngine engine(model_path);
    std::cout << "Model Loaded Successfully!\n";

    httplib::Server svr;
    svr.Get("/health", [](const httplib::Request &req, httplib::Response &res) {
      res.set_content("{\"status\": \"ok\"}", "application/json");
    });

    svr.Post("/v1/embeddings",
             [&engine](const httplib::Request &req, httplib::Response &res) {
               try {
                 auto body = nlohmann::json::parse(req.body);
                 std::string text = body["input"];
                 std::vector<float> embedding = engine.generate_embedding(text);

                 nlohmann::json response = {{"embedding", embedding}};
                 res.set_content(response.dump(), "application/json");
               } catch (const std::exception &e) {
                 res.status = 500;
                 nlohmann::json err = {{"error", e.what()}};
                 res.set_content(err.dump(), "application/json");
               }
             });

    std::cout << "Starting server on http://localhost:8080..." << std::endl;
    svr.listen("0.0.0.0", 8080);

  } catch (const std::exception &e) {
    std::cerr << "Error: " << e.what() << std::endl;
    return 1;
  }
  return 0;
}
