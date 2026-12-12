const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config({ path: __dirname + "/.env" });

const { Post } = require("./models/Post");
const { addPost } = require("./src/chatbot/vectorStore");

async function indexPosts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const posts = await Post.find({ isRemoved: false });

    console.log(`Found ${posts.length} posts`);

    for (const post of posts) {
      await addPost({
        id: post._id.toString(),
        title: post.title,
        content: post.content,
        community: post.communityName,
      });
    }

    console.log(`Successfully indexed ${posts.length} posts`);
  } catch (error) {
    console.error("Indexing failed:", error);
  } finally {
    await mongoose.disconnect();
  }
}

indexPosts();