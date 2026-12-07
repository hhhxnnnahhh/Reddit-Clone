
const { ChromaClient } = require("chromadb");
const { generateEmbedding } = require("./embeddings");

const client = new ChromaClient({
  host: "localhost",
  port: 8000,
  ssl: false,
});

const COLLECTION_NAME = "reddit_posts";

// Get the existing collection or create it if it doesn't exist
async function getCollection() {
  return await client.getOrCreateCollection({
    name: COLLECTION_NAME,
  });
}

// Store a Reddit post in ChromaDB
async function addPost(post) {
  const collection = await getCollection();

  const textToEmbed = `${post.title}. ${post.content}`;
  const embedding = await generateEmbedding(textToEmbed);

  await collection.upsert({
    ids: [String(post.id)],
    documents: [textToEmbed],
    embeddings: [embedding],
    metadatas: [
      {
        title: post.title,
        community: post.community,
      },
    ],
  });
}

// Search for relevant Reddit posts
async function searchPosts(question, limit = 3) {
  const collection = await getCollection();

  const queryEmbedding = await generateEmbedding(question);

  return await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: limit,
  });
}

module.exports = {
  getCollection,
  addPost,
  searchPosts,
};
