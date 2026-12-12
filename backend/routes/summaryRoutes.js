const express = require('express');
const mongoose = require('mongoose');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { generateSummary } = require('../services/summaryService');

const router = express.Router();

// POST /api/posts/:postId/summarize
router.post('/:postId/summarize', async (req, res, next) => {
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
