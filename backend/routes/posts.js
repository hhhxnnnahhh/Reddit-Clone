const express = require('express');
const mongoose = require('mongoose');
const { Post } = require('../models/Post');
const { Vote } = require('../models/Vote');
const { requireAuth, optionalAuth } = require('../middleware/requireAuth');
const { createReportAndNotify } = require('./reports');
const feedRoutes = require('./postFeed');

const router = express.Router();

router.use(feedRoutes);

router.get('/:postId', optionalAuth, async (req, res) => {
  const { postId } = req.params;
  if (!mongoose.isObjectIdOrHexString(postId)) {
    return res.status(404).json({ message: 'Post not found.' });
  }
  const post = await Post.findOne({ _id: postId, isRemoved: { $ne: true } })
    .select('title content communityName authorId createdAt upvotes downvotes')
    .populate('authorId', 'username')
    .lean();
  if (!post) return res.status(404).json({ message: 'Post not found.' });
  const userVote = req.user
    ? await Vote.findOne({ userId: req.user._id, postId: post._id }).lean()
    : null;
  res.json({
    ...post,
    userVote: userVote?.value ?? 0,
  });
});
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

    const existing = await Vote.findOne({ userId: req.user._id, postId: post._id });
    const prevValue = existing ? existing.value : 0;

    if (prevValue !== value) {
      let upvoteDelta = 0;
      let downvoteDelta = 0;

      if (prevValue === 1) upvoteDelta -= 1;
      if (prevValue === -1) downvoteDelta -= 1;
      if (value === 1) upvoteDelta += 1;
      if (value === -1) downvoteDelta += 1;

      if (value === 0 && existing) {
        await Vote.deleteOne({ _id: existing._id });
      } else if (value !== 0) {
        await Vote.findOneAndUpdate(
          { userId: req.user._id, postId: post._id },
          { $set: { value } },
          { upsert: true, new: true }
        );
      }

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
    }

    return res.json({
      postId: post._id.toString(),
      upvotes: post.upvotes,
      downvotes: post.downvotes,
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
