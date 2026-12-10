const express = require('express');
const mongoose = require('mongoose');
const { Post } = require('../models/Post');
const { User } = require('../models/User');
const { requireAuth } = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const entries = req.user.viewHistory ?? [];
  const ids = entries.map(({ postId }) => postId).filter((id) => mongoose.isObjectIdOrHexString(id));
  const posts = await Post.find({ _id: { $in: ids }, isRemoved: { $ne: true } })
    .select('title communityName').lean();
  const byId = new Map(posts.map((post) => [String(post._id), post]));
  res.json(entries.flatMap(({ postId, viewedAt }) => {
    const post = byId.get(postId);
    if (post) return [{ postId, viewedAt, title: post.title, communityName: post.communityName }];
    return mongoose.isObjectIdOrHexString(postId) ? [] : [{ postId, viewedAt }];
  }));
});

router.post('/', async (req, res) => {
  const { postId } = req.body ?? {};
  if (typeof postId !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(postId)) {
    return res.status(400).json({ message: 'Invalid post ID.' });
  }
  const isDatabasePost = mongoose.isObjectIdOrHexString(postId);
  const storedId = isDatabasePost ? postId.toLowerCase() : postId;
  if (isDatabasePost && !await Post.exists({ _id: postId, isRemoved: { $ne: true } })) {
    return res.status(404).json({ message: 'Post not found.' });
  }

  // Prepend the view and remove earlier views of the same post in a single update.
  await User.updateOne({ _id: req.user._id }, [{
    $set: {
      viewHistory: {
        $slice: [{
          $concatArrays: [
            [{ postId: storedId, viewedAt: '$$NOW' }],
            { $filter: { input: { $ifNull: ['$viewHistory', []] }, cond: { $ne: ['$$this.postId', storedId] } } },
          ],
        }, 100],
      },
    },
  }], { updatePipeline: true });
  res.sendStatus(204);
});

router.delete('/', async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $set: { viewHistory: [] } });
  res.sendStatus(204);
});

module.exports = router;
