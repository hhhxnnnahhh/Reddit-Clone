const express = require('express');
const mongoose = require('mongoose');
const { Post } = require('../models/Post');
const { User } = require('../models/User');
const { visiblePost } = require('../utils/visiblePost');
const { requireAuth } = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const entries = req.user.viewHistory ?? [];
  const ids = entries.map(({ postId }) => postId).filter((id) => mongoose.isObjectIdOrHexString(id));
  const posts = await Post.find({ _id: { $in: ids }, ...visiblePost })
    .select('title communityName').lean();
  const byId = new Map(posts.map((post) => [String(post._id), post]));
  res.json(entries.flatMap(({ postId, viewedAt }) => {
    if (!mongoose.isObjectIdOrHexString(postId)) return [];
    const id = postId.toLowerCase();
    const post = byId.get(id);
    if (post) return [{ postId: id, viewedAt, title: post.title, communityName: post.communityName }];
    return [];
  }));
});

router.post('/', async (req, res) => {
  const { postId } = req.body ?? {};
  if (typeof postId !== 'string' || !mongoose.isObjectIdOrHexString(postId)) {
    return res.status(400).json({ message: 'Invalid post ID.' });
  }
  const storedId = postId.toLowerCase();
  if (!await Post.exists({ _id: postId, ...visiblePost })) {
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
