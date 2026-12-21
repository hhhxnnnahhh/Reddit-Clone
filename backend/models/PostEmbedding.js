const mongoose = require("mongoose");

// One row per post: the text the chatbot reads and its meaning as numbers (vector)
const postEmbeddingSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true, unique: true },
    title: { type: String, required: true },
    community: { type: String, default: "" },
    text: { type: String, required: true },
    vector: { type: [Number], required: true },
  },
  { timestamps: true }
);

const PostEmbedding = mongoose.model("PostEmbedding", postEmbeddingSchema);

module.exports = { PostEmbedding };
