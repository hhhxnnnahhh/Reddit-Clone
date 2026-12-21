const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { CommentVote } = require('../models/CommentVote');

// Karma = votes on the user's posts + votes on their comments (not their own votes).
// This is the same number the profile page shows.
async function getKarma(userId) {
  const [posts, commentIds] = await Promise.all([
    Post.find({ authorId: userId, isRemoved: false }).select('upvotes downvotes').lean(),
    Comment.find({ authorId: userId, isDeleted: false, isRemoved: false }).distinct('_id'),
  ]);

  let karma = 0;
  for (const post of posts) karma += post.upvotes - post.downvotes;

  const votes = await CommentVote.find({ commentId: { $in: commentIds }, userId: { $ne: userId } }).select('value').lean();
  for (const vote of votes) karma += vote.value;

  return karma;
}

module.exports = { getKarma };
