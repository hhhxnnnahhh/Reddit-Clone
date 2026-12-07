const { generateEmbedding } = require("./src/chatbot/embeddings");

async function main() {
  const vector = await generateEmbedding(
    "How can I improve my sleep schedule?"
  );

  console.log("Dimensions:", vector.length);
  console.log("First 5 values:", vector.slice(0, 5));
}

main().catch(console.error);