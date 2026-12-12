
const express = require('express');
const mongoose = require('mongoose');
const { Comment } = require('../models/Comment');
const { Post } = require('../models/Post');
const { Membership } = require('../models/Membership');
const { requireAuth } = require('../middleware/requireAuth');

const router = express.Router();

// GET /api/comments/post/:postId
router.get('/post/:postId', async (req, res, next) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid postId' });
    }

    const post = await Post.findOne({
      _id: postId,
      isRemoved: { $ne: true },
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.isLocked) {
      return res.status(403).json({ message: 'Comments are locked on this post.' });
    }

    const membership = await Membership.findOne({ communityId: post.communityId ?? post.community, userId: req.user._id }).lean();
    if (membership?.isBanned && (!membership.banExpiresAt || new Date(membership.banExpiresAt) > new Date())) {
      return res.status(403).json({ message: 'You are banned from commenting in this community.' });
    }
    if (membership?.isMuted && (!membership.muteExpiresAt || new Date(membership.muteExpiresAt) > new Date())) {
      return res.status(403).json({ message: 'You are muted in this community.' });
    }

    const comments = await Comment.find({ postId })
      .sort({ createdAt: 1 })
      .populate('authorId', 'username displayName avatarUrl');

    res.json(comments);
  } catch (err) {
    next(err);
  }
});

// POST /api/comments/post/:postId
router.post('/post/:postId', requireAuth, async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { content, parentCommentId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid postId' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment content is required' });
    }

    const post = await Post.findOne({
      _id: postId,
      isRemoved: { $ne: true },
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.isLocked) {
      return res.status(403).json({ message: 'Comments are locked on this post.' });
    }

    const membership = await Membership.findOne({ communityId: post.communityId ?? post.community, userId: req.user._id }).lean();
    if (membership?.isBanned && (!membership.banExpiresAt || new Date(membership.banExpiresAt) > new Date())) {
      return res.status(403).json({ message: 'You are banned from commenting in this community.' });
    }
    if (membership?.isMuted && (!membership.muteExpiresAt || new Date(membership.muteExpiresAt) > new Date())) {
      return res.status(403).json({ message: 'You are muted in this community.' });
    }

    if (parentCommentId) {
      if (!mongoose.Types.ObjectId.isValid(parentCommentId)) {
        return res.status(400).json({ message: 'Invalid parentCommentId' });
      }

      const parentComment = await Comment.findOne({
        _id: parentCommentId,
        postId,
        isDeleted: false,
        isRemoved: false,
      });

      if (!parentComment) {
        return res.status(404).json({ message: 'Parent comment not found' });
      }
    }

    const comment = await Comment.create({
      postId,
      authorId: req.user._id,
      parentCommentId: parentCommentId || null,
      content: content.trim(),
    });

    if (!parentCommentId) {
      await Post.findByIdAndUpdate(postId, {
        $inc: { commentsCount: 1 },
      });
    }

    await comment.populate('authorId', 'username displayName avatarUrl');

    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/comments/:commentId
router.delete('/:commentId', requireAuth, async (req, res, next) => {
  try {
    const { commentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ message: 'Invalid commentId' });
    }

    const comment = await Comment.findById(commentId);

    if (!comment || comment.isDeleted || comment.isRemoved) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Only the comment author can delete it
    if (comment.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Not authorized to delete this comment',
      });
    }

    comment.isDeleted = true;
    comment.content = '[deleted]';

    await comment.save();

    // Update the post's comment count
    await Post.updateOne(
      { _id: comment.postId, commentsCount: { $gt: 0 } },
      { $inc: { commentsCount: -1 } }
    );

    res.json({ message: 'Comment deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/comments/:commentId
router.patch('/:commentId', requireAuth, async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ message: 'Invalid commentId' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment content is required' });
    }

    const comment = await Comment.findById(commentId);

    if (!comment || comment.isDeleted || comment.isRemoved) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Only the comment author can edit it
    if (comment.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Not authorized to edit this comment',
      });
    }

    comment.content = content.trim();
    comment.editedAt = new Date();
    await comment.save();

    await comment.populate('authorId', 'username displayName avatarUrl');

    res.json(comment);
  } catch (err) {
    next(err);
  }
});
module.exports = router;
