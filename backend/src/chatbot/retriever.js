
const { searchPosts } = require("./vectorStore");

const MAX_DISTANCE = 0.9;

async function retrievePosts(question, limit = 3) {
  const results = await searchPosts(question, limit);

  const documents = results.documents?.[0] || [];
  const metadatas = results.metadatas?.[0] || [];
  const ids = results.ids?.[0] || [];
  const distances = results.distances?.[0] || [];

  const posts = documents.map((content, index) => ({
    id: ids[index],
    content,
    title: metadatas[index]?.title,
    community: metadatas[index]?.community,
    distance: distances[index],
  }));

  console.log("\n--- RETRIEVAL DEBUG ---");
  console.log("Question:", question);
  console.log("Retrieved posts:", posts);
  console.log("Max distance:", MAX_DISTANCE);

  const filteredPosts = posts.filter(
    (post) => post.distance <= MAX_DISTANCE
  );

  console.log("Posts after filtering:", filteredPosts.length);
  console.log("----------------------\n");

  return filteredPosts;
}

module.exports = {
  retrievePosts,
};
