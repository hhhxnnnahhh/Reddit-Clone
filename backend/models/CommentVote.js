const mongoose = require('mongoose');

const commentVoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    commentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Comment',
      required: true,
    },
    value: {
      type: Number,
      enum: [1, -1],
      required: true,
    },
  },
  { timestamps: true }
);

commentVoteSchema.index({ userId: 1, commentId: 1 }, { unique: true });
commentVoteSchema.index({ commentId: 1 });

const CommentVote =
  mongoose.models.CommentVote ||
  mongoose.model('CommentVote', commentVoteSchema);

module.exports = { CommentVote };