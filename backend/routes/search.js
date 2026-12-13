
const express = require('express');
const router = express.Router();

const { optionalAuth } = require('../middleware/requireAuth');
const { escapeRegex, searchCommunities } = require('../services/communityService');
const { visiblePost } = require('../utils/visiblePost');
const { User } = require('../models/User');
const { Post } = require('../models/Post');

// Search real MongoDB users.
router.get('/users', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (!query) {
    return res.json([]);
  }

  const users = await User.find({
    $or: [
      { username: { $regex: escapeRegex(query), $options: 'i' } },
      { displayName: { $regex: escapeRegex(query), $options: 'i' } },
    ],
  })
    .select('username displayName avatarUrl bio karma createdAt')
    .sort({ username: 1 })
    .limit(20)
    .lean();

  return res.json(
    users.map((user) => ({
      id: user._id.toString(),
      username: user.username,
      displayName: user.displayName || user.username,
      avatar: user.avatarUrl || '',
      avatarUrl: user.avatarUrl || '',
      bio: user.bio || '',
      karma: user.karma || 0,
      createdAt: user.createdAt,
    }))
  );
});

// Search communities (already MongoDB-backed).
router.get('/communities', optionalAuth, async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q : '';
  return res.json(await searchCommunities(query, req.user?._id));
});

// General search: users, communities and posts.
router.get('/', optionalAuth, async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (!query) {
    return res.json({
      users: [],
      communities: [],
      posts: [],
    });
  }

  const [users, communities, posts] = await Promise.all([
    User.find({
      $or: [
        { username: { $regex: escapeRegex(query), $options: 'i' } },
        { displayName: { $regex: escapeRegex(query), $options: 'i' } },
      ],
    })
      .select('username displayName avatarUrl bio karma')
      .limit(20)
      .lean(),

    searchCommunities(query, req.user?._id),

    Post.find({
      ...visiblePost,
      $or: [
        { title: { $regex: escapeRegex(query), $options: 'i' } },
        { content: { $regex: escapeRegex(query), $options: 'i' } },
        { communityName: { $regex: escapeRegex(query), $options: 'i' } },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('authorId', 'username displayName avatarUrl')
      .lean(),
  ]);

  return res.json({
    users: users.map((user) => ({
      id: user._id.toString(),
      username: user.username,
      displayName: user.displayName || user.username,
      avatar: user.avatarUrl || '',
      avatarUrl: user.avatarUrl || '',
      bio: user.bio || '',
      karma: user.karma || 0,
    })),

    communities,

    posts: posts.map((post) => ({
      id: post._id.toString(),
      title: post.title,
      content: post.content || '',
      authorId: post.authorId?._id?.toString() || null,
      authorName: post.authorId?.username || '[deleted]',
      community: `r/${post.communityName || ''}`,
      upvotes: post.upvotes || 0,
      commentsCount: post.commentsCount || 0,
      createdAt: post.createdAt,
    })),
  });
});

module.exports = router;
