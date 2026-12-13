const { searchPosts } = require("./vectorStore");

// A post is used only if it is close enough to the question
const MAX_DISTANCE = 1.05;

// ...and not much worse than the best match
const MAX_GAP_FROM_BEST = 0.3;

async function retrievePosts(question, limit = 6) {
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

  if (posts.length === 0) return [];

  const bestDistance = Math.min(...posts.map((post) => post.distance));

  const relevantPosts = posts.filter(
    (post) =>
      post.distance <= MAX_DISTANCE &&
      post.distance <= bestDistance + MAX_GAP_FROM_BEST
  );

  console.log(
    `Chatbot: "${question}" -> ${relevantPosts.length} of ${posts.length} posts used`
  );

  return relevantPosts;
}

module.exports = {
  retrievePosts,
};
