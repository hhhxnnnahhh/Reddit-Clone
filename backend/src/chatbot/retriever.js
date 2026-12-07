
const { searchPosts } = require("./vectorStore");

const MAX_DISTANCE = 0.9;

async function retrievePosts(question, limit = 3) {
  const results = await searchPosts(question, limit);

  const documents = results.documents?.[0] || [];
  const metadatas = results.metadatas?.[0] || [];
  const ids = results.ids?.[0] || [];
  const distances = results.distances?.[0] || [];

  return documents
    .map((content, index) => ({
      id: ids[index],
      content,
      title: metadatas[index]?.title,
      community: metadatas[index]?.community,
      distance: distances[index],
    }))
    .filter((post) => post.distance <= MAX_DISTANCE);
}

module.exports = {
  retrievePosts,
};
