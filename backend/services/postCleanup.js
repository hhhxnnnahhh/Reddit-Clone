const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { CommentVote } = require('../models/CommentVote');
const { Vote } = require('../models/Vote');
const { Report } = require('../models/Report');
const { Notification } = require('../models/Notification');

// Delete a post and everything that belongs to it
async function deletePostForever(postId) {
  const commentIds = await Comment.find({ postId }).distinct('_id');

  await Promise.all([
    CommentVote.deleteMany({ commentId: { $in: commentIds } }),
    Report.deleteMany({ targetType: 'comment', targetId: { $in: commentIds } }),
    Comment.deleteMany({ postId }),
    Vote.deleteMany({ postId }),
    Report.deleteMany({ targetType: 'post', targetId: postId }),
    Notification.deleteMany({ postId }),
  ]);

  await Post.deleteOne({ _id: postId });
}

module.exports = { deletePostForever };
