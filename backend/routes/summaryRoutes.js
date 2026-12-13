const express = require('express');
const mongoose = require('mongoose');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { generateSummary } = require('../services/summaryService');
const { requireAuth } = require('../middleware/requireAuth');
const { rateLimit } = require('../middleware/rateLimit');

const router = express.Router();

// Only logged in users, and only 5 summaries per minute each
const summaryLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: 'Too many summaries. Please wait a minute.',
  keyFrom: (req) => String(req.user._id),
});

// POST /api/posts/:postId/summarize
router.post('/:postId/summarize', requireAuth, summaryLimit, async (req, res, next) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid postId' });
    }

    const post = await Post.findOne({
      _id: postId,
      isRemoved: false,
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comments = await Comment.find({
      postId,
      isDeleted: false,
      isRemoved: false,
    }).sort({ createdAt: 1 });

    const summary = await generateSummary(post, comments);

    res.json({ summary });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
