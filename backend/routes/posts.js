const express = require('express');
const mongoose = require('mongoose');
const { Post } = require('../models/Post');
const { Vote } = require('../models/Vote');
const { requireAuth } = require('../middleware/requireAuth');
const { createReportAndNotify } = require('./reports');
const feedRoutes = require('./postFeed');

const router = express.Router();

// GET /api/posts/:postId and the feed routes live in postFeed.js
router.use(feedRoutes);

// Saves a vote (1, -1 or 0 to remove it) and returns the vote that was there before, or null
async function saveVote(userId, postId, value) {
  if (value === 0) {
    return Vote.findOneAndDelete({ userId, postId });
  }

  // If two first votes arrive together, one of them gets a duplicate error and just tries again
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await Vote.findOneAndUpdate(
        { userId, postId },
        { $set: { value } },
        { upsert: true, new: false }
      );
    } catch (err) {
      if (err.code !== 11000 || attempt === 2) throw err;
    }
  }
}

// POST /api/posts/:postId/vote  (body: { value: 1 | -1 | 0 })
router.post('/:postId/vote', requireAuth, async (req, res, next) => {
  try {
    const { postId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid postId' });
    }

    const value = Number(req.body?.value);
    if (![1, -1, 0].includes(value)) {
      return res.status(400).json({ message: 'Vote value must be 1, -1, or 0' });
    }

    const post = await Post.findOne({ _id: postId, isRemoved: { $ne: true } });
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // The vote is saved in one step that also gives back the old vote,
    // so requests sent at the same moment can never count the same old vote twice
    const previous = await saveVote(req.user._id, post._id, value);
    const prevValue = previous ? previous.value : 0;

    const upvoteDelta = (value === 1 ? 1 : 0) - (prevValue === 1 ? 1 : 0);
    const downvoteDelta = (value === -1 ? 1 : 0) - (prevValue === -1 ? 1 : 0);

    const updatedPost = await Post.findByIdAndUpdate(
      post._id,
      { $inc: { upvotes: upvoteDelta, downvotes: downvoteDelta } },
      { new: true }
    );

    return res.json({
      postId: updatedPost._id.toString(),
      upvotes: updatedPost.upvotes,
      downvotes: updatedPost.downvotes,
      userVote: value,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/posts/:postId/report
router.post('/:postId/report', requireAuth, async (req, res, next) => {
  try {
    const { reason, details = '' } = req.body ?? {};
    const report = await createReportAndNotify({
      targetType: 'post',
      targetId: req.params.postId,
      reporterId: req.user._id,
      reason,
      details,
    });
    res.status(201).json({ report });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
