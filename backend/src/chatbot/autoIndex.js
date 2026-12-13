const { Post } = require("../../models/Post");
const { addPost, removePost } = require("./vectorStore");

// Posts the chatbot is allowed to read
const INDEXABLE_QUERY = {
  isRemoved: { $ne: true },
  $or: [{ status: { $exists: false } }, { status: { $in: ["active", "approved"] } }],
};

// Changes to these fields mean the index must be updated
const WATCHED_FIELDS = ["title", "content", "isRemoved", "status", "communityName"];

function canBeIndexed(post) {
  const status = post.status || "active";
  return !post.isRemoved && ["active", "approved"].includes(status) && Boolean(post.title);
}

// Update ChromaDB after one change in the posts collection
async function handleChange(change) {
  try {
    const id = change.documentKey._id.toString();

    if (change.operationType === "delete") {
      await removePost(id);
      return;
    }

    if (change.operationType === "update") {
      const changedFields = Object.keys(change.updateDescription?.updatedFields || {});
      const removedFields = change.updateDescription?.removedFields || [];
      const touched = [...changedFields, ...removedFields].some((field) =>
        WATCHED_FIELDS.includes(field)
      );
      if (!touched) return;
    }

    const post = change.fullDocument;
    if (!post) return;

    if (canBeIndexed(post)) {
      await addPost({
        id,
        title: post.title,
        content: post.content,
        community: post.communityName,
      });
      console.log(`Chatbot index: saved post ${id}`);
    } else {
      await removePost(id);
      console.log(`Chatbot index: removed post ${id}`);
    }
  } catch (error) {
    console.error("Chatbot index failed:", error.message);
  }
}

// Watch the posts collection so the chatbot always knows the newest posts
function startAutoIndex() {
  try {
    const stream = Post.watch(
      [
        { $match: { operationType: { $in: ["insert", "update", "replace", "delete"] } } },
        { $project: { "fullDocument.image": 0, "fullDocument.pollVotes": 0 } },
      ],
      { fullDocument: "updateLookup" }
    );

    stream.on("change", handleChange);
    stream.on("error", (error) => {
      console.error("Chatbot auto-index stopped:", error.message);
    });

    console.log("Chatbot auto-index is watching posts");
  } catch (error) {
    console.error("Chatbot auto-index could not start:", error.message);
  }
}

module.exports = {
  INDEXABLE_QUERY,
  canBeIndexed,
  handleChange,
  startAutoIndex,
};
