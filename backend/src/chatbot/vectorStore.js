const { PostEmbedding } = require("../../models/PostEmbedding");
const { generateEmbedding } = require("./embeddings");

// The post vectors are saved in MongoDB, so the chatbot works on the deployed
// server too (no ChromaDB server needed).

// How similar two vectors are: 1 = same meaning, 0 = unrelated
function cosineSimilarity(a, b) {
  let dot = 0;
  let lengthA = 0;
  let lengthB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    lengthA += a[i] * a[i];
    lengthB += b[i] * b[i];
  }

  return dot / (Math.sqrt(lengthA) * Math.sqrt(lengthB));
}

// Store or update a Reddit post
async function addPost(post) {
  const text = `${post.title}. ${post.content || ""}`;
  const vector = await generateEmbedding(text, "RETRIEVAL_DOCUMENT");

  await PostEmbedding.findOneAndUpdate(
    { postId: post.id },
    { postId: post.id, title: post.title, community: post.community || "", text, vector },
    { upsert: true }
  );
}

// Remove a post from the chatbot
async function removePost(id) {
  await PostEmbedding.deleteOne({ postId: id });
}

// Get all indexed post IDs
async function getIndexedIds() {
  const rows = await PostEmbedding.find({}, { postId: 1 }).lean();
  return rows.map((row) => row.postId.toString());
}

// Search for relevant Reddit posts.
// The result has the same shape ChromaDB used, so retriever.js does not change.
async function searchPosts(question, limit = 6) {
  const questionVector = await generateEmbedding(question, "RETRIEVAL_QUERY");
  const rows = await PostEmbedding.find({}).lean();

  const best = rows
    .map((row) => ({
      row,
      // 0 = same meaning, 2 = opposite meaning
      distance: 2 - 2 * cosineSimilarity(questionVector, row.vector),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);

  return {
    ids: [best.map((item) => item.row.postId.toString())],
    documents: [best.map((item) => item.row.text)],
    metadatas: [best.map((item) => ({ title: item.row.title, community: item.row.community }))],
    distances: [best.map((item) => item.distance)],
  };
}

module.exports = {
  addPost,
  removePost,
  getIndexedIds,
  searchPosts,
};
