
const express = require('express');
const router = express.Router();

const { User } = require('../models/User');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { CommentVote } = require('../models/CommentVote');
const { Community } = require('../models/Community');
const { escapeRegex } = require('../services/communityService');
const { visiblePost } = require('../utils/visiblePost');

function formatUser(user) {
  const createdAt = user.createdAt;

  return {
    id: user._id.toString(),
    username: user.username,
    displayName: user.displayName || user.username,
    avatar: user.avatarUrl || '',
    avatarUrl: user.avatarUrl || '',
    bio: user.bio || '',
    karma: user.karma || 0,
    cakeDay: createdAt
      ? new Date(createdAt).toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        })
      : '',
    createdAt,
  };
}

// GET /api/users/:username
// Get a real public profile from MongoDB.
router.get('/:username', async (req, res) => {
  const user = await User.findOne({
    username: { $regex: `^${escapeRegex(req.params.username)}$`, $options: 'i' },
  }).select('username displayName avatarUrl bio karma createdAt');

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json(formatUser(user));
});

// GET /api/users/:username/posts
// Get posts written by this user.
router.get('/:username/posts', async (req, res) => {
  const user = await User.findOne({
    username: { $regex: `^${escapeRegex(req.params.username)}$`, $options: 'i' },
  }).select('_id');

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const posts = await Post.find({
    $or: [
      { authorId: user._id },
      { author: user._id, authorId: { $exists: false } },
    ],
    ...visiblePost,
  })
    .sort({ createdAt: -1 })
    .populate('authorId', 'username displayName avatarUrl')
    .populate('communityId', 'name avatar')
    .lean();

  const results = posts.map((post) => ({
    id: post._id.toString(),
    title: post.title,
    content: post.content || '',
    authorId: (post.authorId?._id || post.authorId || post.author)?.toString(),
    author: post.authorId
      ? {
          id: post.authorId._id.toString(),
          username: post.authorId.username,
          displayName: post.authorId.displayName,
          avatarUrl: post.authorId.avatarUrl,
        }
      : null,
    communityId: (post.communityId?._id || post.communityId || post.community)?.toString(),
    community: post.communityName
      ? `r/${post.communityName.replace(/^r\//, '')}`
      : post.communityId?.name
        ? `r/${post.communityId.name}`
        : null,
    communityName: post.communityName || post.communityId?.name || '',
    upvotes: post.upvotes || 0,
    downvotes: post.downvotes || 0,
    commentsCount: post.commentsCount || 0,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    fromApi: true,
  }));

  return res.json(results);
});

// GET /api/users/:username/comments
// Get comments written by this user, with their parent post.
router.get('/:username/comments', async (req, res) => {
  const user = await User.findOne({
    username: { $regex: `^${escapeRegex(req.params.username)}$`, $options: 'i' },
  }).select('_id username displayName avatarUrl');

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const comments = await Comment.find({
    authorId: user._id,
    isDeleted: { $ne: true },
    isRemoved: { $ne: true },
  })
    .sort({ createdAt: -1 })
    .populate('postId', 'title communityName communityId')
    .lean();

  const commentIds = comments.map((comment) => comment._id);

  const scores = await CommentVote.aggregate([
    { $match: { commentId: { $in: commentIds } } },
    {
      $group: {
        _id: '$commentId',
        score: { $sum: '$value' },
      },
    },
  ]);

  const scoreById = new Map(
    scores.map((entry) => [entry._id.toString(), entry.score])
  );

  const communityIds = comments
    .map((comment) => comment.postId?.communityId)
    .filter(Boolean);

  const communities = await Community.find({
    _id: { $in: communityIds },
  }).select('name avatar').lean();

  const communityById = new Map(
    communities.map((community) => [community._id.toString(), community])
  );

  return res.json(
    comments.map((comment) => {
      const post = comment.postId;
      const community = post?.communityId
        ? communityById.get(post.communityId.toString())
        : null;

      return {
        _id: comment._id.toString(),
        id: comment._id.toString(),
        content: comment.content,
        body: comment.content,
        author: {
          _id: user._id.toString(),
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
        },
        postId: post?._id?.toString() || null,
        post: post
          ? {
              _id: post._id.toString(),
              title: post.title,
              communityName: post.communityName || community?.name || '',
              community: {
                name: post.communityName || community?.name || '',
                avatar: community?.avatar || '',
              },
            }
          : null,
        score: scoreById.get(comment._id.toString()) || 0,
        createdAt: comment.createdAt,
      };
    })
  );
});

module.exports = router;
