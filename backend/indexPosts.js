const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config({ path: __dirname + "/.env" });

const { Post } = require("./models/Post");
const { addPost, removePost, getIndexedIds } = require("./src/chatbot/vectorStore");
const { INDEXABLE_QUERY } = require("./src/chatbot/autoIndex");

async function indexPosts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const posts = await Post.find(INDEXABLE_QUERY);

    console.log(`Found ${posts.length} posts`);

    for (const post of posts) {
      await addPost({
        id: post._id.toString(),
        title: post.title,
        content: post.content,
        community: post.communityName,
      });
    }

    // Remove posts from ChromaDB that are deleted, removed or not approved
    const validIds = new Set(posts.map((post) => post._id.toString()));
    const indexedIds = await getIndexedIds();
    const oldIds = indexedIds.filter((id) => !validIds.has(id));

    for (const id of oldIds) {
      await removePost(id);
    }

    console.log(`Successfully indexed ${posts.length} posts, removed ${oldIds.length} old ones`);
  } catch (error) {
    console.error("Indexing failed:", error);
  } finally {
    await mongoose.disconnect();
  }
}

indexPosts();
