const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    parentCommentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
    content: { type: String, required: true, trim: true },
    isDeleted: { type: Boolean, default: false },
    isRemoved: { type: Boolean, default: false },
    isDistinguished: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'removed', 'spam', 'approved'], default: 'active' },
    reportsIgnored: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
    removedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    removalReason: { type: String, default: '' },
    removedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

commentSchema.index({ postId: 1, createdAt: 1 });

const Comment = mongoose.models.Comment || mongoose.model('Comment', commentSchema);

module.exports = { Comment };
