
const { addPost, searchPosts } = require("./src/chatbot/vectorStore");

async function main() {
  const samplePost = {
    id: "integration-test-1",
    title: "Tips for improving sleep",
    content:
      "I struggle to maintain a consistent sleep schedule. What has helped others?",
    community: "health",
  };

  // Store the post
  await addPost(samplePost);

  console.log("Post stored successfully!");

  // Search for a similar post
  const results = await searchPosts(
    "How can I fix my sleeping routine?"
  );

  console.log("\nRetrieved posts:");
  console.dir(results, { depth: null });
}

main().catch(console.error);
