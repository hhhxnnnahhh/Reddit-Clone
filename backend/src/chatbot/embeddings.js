
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-embedding-001";

// Generate an embedding using Gemini
async function generateEmbedding(
  text,
  taskType = "RETRIEVAL_DOCUMENT"
) {
  if (!API_KEY) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:embedContent?key=${API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: {
          parts: [{ text }],
        },
        taskType,
        outputDimensionality: 768,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `Gemini embedding error: ${JSON.stringify(data)}`
    );
  }

  return data.embedding.values;
}

module.exports = {
  generateEmbedding,
};
