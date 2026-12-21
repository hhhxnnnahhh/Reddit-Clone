const express = require('express');
const multer = require('multer');
const { publicUser } = require('../models/User');
const { Vote } = require('../models/Vote');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { CommentVote } = require('../models/CommentVote');
const { Membership } = require('../models/Membership');
const { visiblePost } = require('../utils/visiblePost');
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

// GET /api/me/stats
// Karma and the numbers the trophies need, all counted from the database.
router.get('/stats', async (req, res, next) => {
  try {
    const me = req.user._id;
    const [myPosts, myCommentIds, joinedCount, savedCount] = await Promise.all([
      Post.find({ authorId: me, isRemoved: false }).select('upvotes downvotes').lean(),
      Comment.find({ authorId: me, isDeleted: false, isRemoved: false }).distinct('_id'),
      Membership.countDocuments({ userId: me, isSubscribed: { $ne: false } }),
      Post.countDocuments({ savedBy: me, isRemoved: false }),
    ]);
    const commentCount = myCommentIds.length;

    // Post karma = upvotes minus downvotes on all my posts.
    let postKarma = 0;
    let bestPostScore = 0;
    for (const post of myPosts) {
      postKarma += post.upvotes - post.downvotes;
      bestPostScore = Math.max(bestPostScore, post.upvotes);
    }
    // Comment karma = all votes (+1 / -1) on my comments, except my own votes.
    const commentVotes = await CommentVote.find({ commentId: { $in: myCommentIds }, userId: { $ne: me } }).select('value').lean();
    let commentKarma = 0;
    for (const vote of commentVotes) commentKarma += vote.value;

    res.json({
      stats: {
        postKarma,
        commentKarma,
        karma: postKarma + commentKarma,
        postCount: myPosts.length,
        commentCount,
        joinedCount,
        savedCount,
        bestPostScore,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/me/ad-draft
router.get('/ad-draft', (req, res) => {
  res.json({ adDraft: req.user.adDraft || null });
});

// PUT /api/me/ad-draft
router.put('/ad-draft', async (req, res, next) => {
  try {
    const body = req.body || {};
    const headline = String(body.headline ?? '').trim();
    const copy = String(body.copy ?? '').trim();
    const destination = String(body.destination ?? '').trim();

    const errors = {};
    if (!headline || headline.length > 100) {
      errors.headline = 'Headline must be 1 to 100 characters';
    }
    if (!copy || copy.length > 500) {
      errors.copy = 'Ad text must be 1 to 500 characters';
    }
    if (!/^https?:\/\/\S+\.\S+/.test(destination)) {
      errors.destination = 'Use a link that starts with http:// or https://';
    }
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Could not save ad draft', errors });
    }

    req.user.adDraft = { headline, copy, destination };
    await req.user.save();
    res.json({ adDraft: req.user.adDraft });
  } catch (err) {
    next(err);
  }
});

async function listVotedPosts(req, res, voteValue, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const rawLimit = Number.parseInt(req.query.limit, 10) || 10;
    const limit = Math.min(50, Math.max(1, rawLimit));

    const visiblePostIds = await Post.find(visiblePost).distinct('_id');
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
