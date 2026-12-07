
const { OllamaEmbeddings } = require("@langchain/ollama");

const embeddings = new OllamaEmbeddings({
  model: "embeddinggemma",
  baseUrl: "http://localhost:11434",
});

// Generate an embedding for a single text
async function generateEmbedding(text) {
  return await embeddings.embedQuery(text);
}

module.exports = {
  generateEmbedding,
};
