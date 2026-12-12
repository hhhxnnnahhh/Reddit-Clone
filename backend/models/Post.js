const mongoose = require('mongoose');

const postTypes = ['text', 'link', 'image', 'poll', 'repost'];
const postFlairs = ['Discussion', 'Question', 'Showcase', 'Help', 'News'];

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    content: { type: String, default: '' },
    type: { type: String, enum: postTypes, default: 'text' },
    flair: { type: String, enum: [...postFlairs, ''], default: '' },
    linkUrl: String,
    image: { type: Buffer, select: false },
    imageType: { type: String, select: false },
    imageAlt: String,
    pollOptions: { type: [String], default: undefined },
    pollVotes: { type: [{ _id: false, userId: mongoose.Schema.Types.ObjectId, option: Number }], default: undefined, select: false },
    originalPostId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    communityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true },
    communityName: { type: String, required: true, trim: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' },
    savedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    hiddenBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    isRemoved: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'active', 'approved', 'removed', 'spam'], default: 'active' },
    isLocked: { type: Boolean, default: false },
    isPinned: { type: Boolean, default: false },
    isNsfw: { type: Boolean, default: false },
    isSpoiler: { type: Boolean, default: false },
    flair: { type: String, default: '', trim: true },
    editedAt: { type: Date, default: null },
    reportsIgnored: { type: Boolean, default: false },
    autoFlagged: { type: Boolean, default: false },
    autoFlagReason: { type: String, default: '' },
    removedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    removalReason: { type: String, default: '' },
    removedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

postSchema.index({ communityId: 1, isRemoved: 1, createdAt: -1 });
postSchema.index({ communityId: 1, isRemoved: 1, upvotes: -1 });
postSchema.index({ communityName: 1, isRemoved: 1, createdAt: -1 });
postSchema.index({ isRemoved: 1, createdAt: -1, _id: -1 });

const Post = mongoose.models.Post || mongoose.model('Post', postSchema);

module.exports = { Post, postTypes, postFlairs };
