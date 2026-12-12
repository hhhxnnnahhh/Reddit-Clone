const express = require('express');
const mongoose = require('mongoose');
const { Report } = require('../models/Report');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { requireAuth } = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);

// POST /api/reports - Submit a report on a post or comment
router.post('/', async (req, res, next) => {
  try {
    const { targetType, targetId, reason, details = '' } = req.body ?? {};
    if (!['post', 'comment'].includes(targetType)) {
      return res.status(400).json({ message: 'targetType must be post or comment.' });
    }
    if (!mongoose.isObjectIdOrHexString(targetId)) {
      return res.status(400).json({ message: 'Invalid targetId.' });
    }
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if (!cleanReason) {
      return res.status(400).json({ message: 'Report reason is required.' });
    }

    let communityId = null;
    if (targetType === 'post') {
      const post = await Post.findById(targetId).select('communityId community').lean();
      if (!post) return res.status(404).json({ message: 'Post not found.' });
      communityId = post.communityId ?? post.community;
      await Post.updateOne({ _id: targetId }, { $set: { reportsIgnored: false } });
    } else {
      const comment = await Comment.findById(targetId).select('postId').lean();
      if (!comment) return res.status(404).json({ message: 'Comment not found.' });
      const post = await Post.findById(comment.postId).select('communityId community').lean();
      if (!post) return res.status(404).json({ message: 'Parent post not found.' });
      communityId = post.communityId ?? post.community;
      await Comment.updateOne({ _id: targetId }, { $set: { reportsIgnored: false } });
    }

    const report = await Report.create({
      communityId,
      targetType,
      targetId,
      reporterId: req.user._id,
      reason: cleanReason.slice(0, 200),
      details: typeof details === 'string' ? details.trim().slice(0, 1000) : '',
      status: 'open',
    });

    res.status(201).json({ report });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
