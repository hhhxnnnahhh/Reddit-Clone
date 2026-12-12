const express = require('express');
const multer = require('multer');
const { publicUser } = require('../models/User');
const { Vote } = require('../models/Vote');
const { Post } = require('../models/Post');
const { requireAuth } = require('../middleware/requireAuth');

const router = express.Router();

// Every route in this file needs a logged-in user.
router.use(requireAuth);

// Keep the uploaded file in memory (max 1MB), we save it in the database as a data URL.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024 } });

// GET /api/me
router.get('/', (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// PATCH /api/me
router.patch('/', async (req, res) => {
  const body = req.body || {};
  const displayName = String(body.displayName ?? '');
  const bio = String(body.bio ?? '');

  const errors = {};
  if (displayName.length > 30) {
    errors.displayName = 'Display name must be 30 characters or less';
  }
  if (bio.length > 200) {
    errors.bio = 'Bio must be 200 characters or less';
  }
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Could not update profile', errors });
  }

  req.user.displayName = displayName;
  req.user.bio = bio;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

// POST /api/me/interests
router.post('/interests', async (req, res) => {
  const { interests } = req.body || {};
  if (!Array.isArray(interests) || interests.length < 3) {
    return res.status(400).json({ message: 'Pick at least 3 interests' });
  }

  req.user.interests = interests;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

// POST /api/me/avatar (multipart/form-data with a file field called "avatar")
router.post('/avatar', (req, res) => {
  upload.single('avatar')(req, res, async (err) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Image must be 1MB or smaller' });
    }
    if (err || !req.file || !req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({ message: 'Please upload an image file' });
    }

    const base64 = req.file.buffer.toString('base64');
    req.user.avatarUrl = `data:${req.file.mimetype};base64,${base64}`;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  });
});

async function listVotedPosts(req, res, voteValue, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const rawLimit = Number.parseInt(req.query.limit, 10) || 10;
    const limit = Math.min(50, Math.max(1, rawLimit));

    const visiblePostIds = await Post.find({ isRemoved: { $ne: true } }).distinct('_id');
    const voteFilter = {
      userId: req.user._id,
      value: voteValue,
      postId: { $in: visiblePostIds },
    };

    const [votes, totalPosts] = await Promise.all([
      Vote.find(voteFilter)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate({
          path: 'postId',
          populate: [
            { path: 'authorId', select: 'username displayName avatarUrl' },
            { path: 'communityId', select: 'name title avatar' },
          ],
        })
        .lean(),
      Vote.countDocuments(voteFilter),
    ]);

    const userIdStr = req.user._id.toString();
    const posts = votes
      .filter((v) => v.postId)
      .map((v) => {
        const post = v.postId;
        const authorDoc = post.authorId && typeof post.authorId === 'object' ? post.authorId : null;
        const communityDoc = post.communityId && typeof post.communityId === 'object' ? post.communityId : null;
        const communityName = post.communityName ?? communityDoc?.name ?? null;
        return {
          id: post._id.toString(),
          title: post.title,
          content: post.content ?? post.body ?? '',
          authorId: authorDoc?._id?.toString() ?? post.authorId?.toString() ?? null,
          authorName: authorDoc?.username ?? '[deleted]',
          author: authorDoc ? {
            id: authorDoc._id.toString(),
            username: authorDoc.username,
            displayName: authorDoc.displayName,
            avatarUrl: authorDoc.avatarUrl,
          } : null,
          communityId: communityDoc?._id?.toString() ?? post.communityId?.toString() ?? null,
          community: communityName ? `r/${communityName.replace(/^r\//, '')}` : null,
          communityName,
          upvotes: post.upvotes ?? Math.max(0, post.score ?? 0),
          downvotes: post.downvotes ?? Math.max(0, -(post.score ?? 0)),
          commentsCount: post.commentsCount ?? post.commentCount ?? 0,
          saved: Boolean(post.savedBy?.some((id) => id.toString() === userIdStr)),
          hidden: Boolean(post.hiddenBy?.some((id) => id.toString() === userIdStr)),
          userVote: voteValue,
          votedAt: v.updatedAt,
          createdAt: post.createdAt,
          updatedAt: post.updatedAt,
        };
      });

    return res.json({
      posts,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(totalPosts / limit)),
      totalPosts,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/me/upvoted
router.get('/upvoted', (req, res, next) => listVotedPosts(req, res, 1, next));

// GET /api/me/downvoted
router.get('/downvoted', (req, res, next) => listVotedPosts(req, res, -1, next));

module.exports = router;
