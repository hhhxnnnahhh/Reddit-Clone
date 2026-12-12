const { Router } = require('express');
const { Types, isObjectIdOrHexString } = require('mongoose');
const { Post } = require('../models/Post');
const { Community } = require('../models/Community');
const { User } = require('../models/User');
const { Vote } = require('../models/Vote');
const { Membership } = require('../models/Membership');
const { Report } = require('../models/Report');
const { ModLog } = require('../models/ModLog');
const { optionalAuth, requireAuth } = require('../middleware/requireAuth');
const { findCommunityByName } = require('../middleware/requireModerator');

const router = Router();
const activePost = { isRemoved: { $ne: true } };
const preferenceFields = new Map([['saved', 'savedBy'], ['hidden', 'hiddenBy']]);

function pageNumber(value, fallback, maximum) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || Number(value) > maximum) return null;
  return Number(value);
}

function publicPost(post, author, community, userId, userVote = 0) {
  const authorId = post.authorId ?? post.author;
  const communityId = post.communityId ?? post.community;
  const communityName = post.communityName ?? community?.name;
  const upvotes = post.upvotes ?? Math.max(0, post.score ?? 0);
  const downvotes = post.downvotes ?? Math.max(0, -(post.score ?? 0));
  const hasPreference = (entries) => Boolean(userId && entries?.some((id) => id.toString() === userId.toString()));
  return {
    id: post._id.toString(),
    title: post.title,
    content: post.content ?? post.body ?? '',
    authorId: authorId?.toString() ?? null,
    authorName: author?.username ?? '[deleted]',
    author: author ? {
      id: author._id.toString(),
      username: author.username,
      displayName: author.displayName,
      avatarUrl: author.avatarUrl,
    } : null,
    communityId: communityId?.toString() ?? null,
    community: communityName ? `r/${communityName.replace(/^r\//, '')}` : null,
    communityName: communityName ?? null,
    upvotes,
    downvotes,
    commentsCount: post.commentsCount ?? post.commentCount ?? 0,
    userVote,
    saved: hasPreference(post.savedBy),
    hidden: hasPreference(post.hiddenBy),
    status: post.status || (post.isRemoved ? 'removed' : 'active'),
    isLocked: Boolean(post.isLocked),
    isPinned: Boolean(post.isPinned),
    isNsfw: Boolean(post.isNsfw),
    isSpoiler: Boolean(post.isSpoiler),
    flair: post.flair || '',
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

function readPostFields(body, partial = false) {
  const { title, content, communityId, community } = body ?? {};
  const fields = {};
  const errors = {};

  if (!partial || title !== undefined) {
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 300) {
      errors.title = 'Enter a title from 1 to 300 characters.';
    } else {
      fields.title = title.trim();
    }
  }
  if (content !== undefined) {
    if (typeof content !== 'string' || content.length > 10000) {
      errors.content = 'Enter text up to 10000 characters.';
    } else {
      fields.content = content;
    }
  }
  if (partial && (communityId !== undefined || community !== undefined)) {
    errors.community = 'A post cannot move to another community.';
  }
  return { fields, errors };
}

router.get('/', optionalAuth, async (req, res) => {
  const { sort = 'new', list = 'feed', communityId } = req.query;
  const page = pageNumber(req.query.page, 1, 10000);
  const limit = pageNumber(req.query.limit, 10, 50);
  if (!['new', 'top'].includes(sort) || !['feed', 'saved', 'hidden'].includes(list) ||
      !page || !limit || (communityId !== undefined && !isObjectIdOrHexString(communityId))) {
    return res.status(400).json({ message: 'Invalid sort, list, community ID, or pagination.' });
  }
  if (list !== 'feed' && !req.user) {
    return res.status(401).json({ message: 'Not logged in' });
  }

  const filter = { ...activePost };
  if (communityId) {
    const id = new Types.ObjectId(communityId);
    filter.$or = [{ communityId: id }, { communityId: { $exists: false }, community: id }];
  }
  if (req.user) {
    if (list === 'feed') filter.hiddenBy = { $ne: req.user._id };
    else filter[preferenceFields.get(list)] = req.user._id;
  }
  const newest = { createdAt: -1, _id: -1 };
  const pipeline = [{ $match: filter }];
  if (sort === 'top') {
    pipeline.push({ $addFields: { feedUpvotes: { $ifNull: ['$upvotes', { $max: ['$score', 0] }] } } });
  }
  pipeline.push({ $sort: sort === 'top' ? { feedUpvotes: -1, ...newest } : newest });

  const [result] = await Post.aggregate([
    ...pipeline,
    { $facet: {
      posts: [{ $skip: (page - 1) * limit }, { $limit: limit }],
      totals: [{ $count: 'count' }],
    } },
  ]);
  const posts = result?.posts ?? [];
  const [authors, communities, votes] = await Promise.all([
    User.find({ _id: { $in: posts.map(({ authorId, author }) => authorId ?? author).filter(Boolean) } })
      .select('username displayName').lean(),
    Community.find({ _id: { $in: posts.filter((post) => !post.communityName).map(({ communityId, community }) => communityId ?? community).filter(Boolean) } })
      .select('name').lean(),
    req.user && posts.length
      ? Vote.find({ userId: req.user._id, postId: { $in: posts.map(({ _id }) => _id) } }).lean()
      : [],
  ]);

  const authorById = new Map(authors.map((author) => [author._id.toString(), author]));
  const communityById = new Map(communities.map((community) => [community._id.toString(), community]));
  const voteById = new Map(votes.map((vote) => [vote.postId.toString(), vote.value]));
  const total = result?.totals[0]?.count ?? 0;
  return res.json({
    posts: posts.map((post) => publicPost(
      post,
      authorById.get((post.authorId ?? post.author)?.toString()),
      communityById.get((post.communityId ?? post.community)?.toString()),
      req.user?._id,
      voteById.get(post._id.toString()),
    )),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

router.post('/', requireAuth, async (req, res) => {
  const { fields, errors } = readPostFields(req.body);
  const { communityId, community } = req.body ?? {};
  if (communityId !== undefined && !isObjectIdOrHexString(communityId)) {
    errors.community = 'Choose a valid community.';
  } else if (!communityId && (typeof community !== 'string' || !community.trim() || community.length > 100)) {
    errors.community = 'Choose a community.';
  }
  if (Object.keys(errors).length) return res.status(400).json({ message: 'Invalid post.', errors });

  const selected = communityId
    ? await Community.findById(communityId)
    : await findCommunityByName(community.trim().replace(/^r\//i, ''));
  if (!selected) return res.status(404).json({ message: 'Community not found' });

  const membership = await Membership.findOne({ communityId: selected._id, userId: req.user._id }).lean();
  if (membership?.isBanned && (!membership.banExpiresAt || new Date(membership.banExpiresAt) > new Date())) {
    return res.status(403).json({ message: membership.banReason ? `Banned from r/${selected.name}: ${membership.banReason}` : `You are banned from r/${selected.name}.` });
  }
  if (membership?.isMuted && (!membership.muteExpiresAt || new Date(membership.muteExpiresAt) > new Date())) {
    return res.status(403).json({ message: `You are muted in r/${selected.name}.` });
  }

  // Automated Keyword & Safety Filters
  const filters = selected.safetyFilters || {};
  const textToCheck = `${fields.title} ${fields.content || ''}`.toLowerCase();
  const hitWord = (filters.bannedWords || []).find((w) => w && textToCheck.includes(String(w).toLowerCase()));
  const userAgeDays = Math.floor((Date.now() - new Date(req.user.createdAt).getTime()) / 86400000);
  const belowAge = (filters.minAccountAgeDays || 0) > 0 && userAgeDays < filters.minAccountAgeDays;
  const belowKarma = (filters.minKarma || 0) > 0 && (req.user.karma || 0) < filters.minKarma;

  let filterReason = '';
  if (hitWord) filterReason = `Matched banned keyword: "${hitWord}"`;
  else if (belowAge) filterReason = `Account age (${userAgeDays}d) below minimum (${filters.minAccountAgeDays}d)`;
  else if (belowKarma) filterReason = `Account karma (${req.user.karma || 0}) below minimum (${filters.minKarma})`;

  const autoRemove = Boolean(filterReason && filters.action === 'remove');
  const autoFlag = Boolean(filterReason && filters.action !== 'remove');

  const post = await Post.create({
    ...fields,
    authorId: req.user._id,
    communityId: selected._id,
    communityName: selected.name,
    ...(autoRemove ? { status: 'removed', isRemoved: true, removalReason: filterReason, removedAt: new Date() } : {}),
    ...(autoFlag ? { autoFlagged: true, autoFlagReason: filterReason } : {}),
  });

  if (autoFlag) {
    await Report.create({
      communityId: selected._id,
      targetType: 'post',
      targetId: post._id,
      reporterId: req.user._id,
      reason: 'AutoMod Safety Filter',
      details: filterReason,
      status: 'open',
    });
  }
  if (filterReason) {
    await ModLog.create({
      communityId: selected._id,
      moderatorId: null,
      action: autoRemove ? 'auto_remove' : 'auto_flag',
      targetType: 'post',
      targetId: String(post._id),
      targetLabel: post.title,
      reason: filterReason,
    });
  }

  return res.status(201).json({ post: publicPost(post, req.user) });
});

router.get('/communities', async (req, res) => {
  const communities = await Community.find().select('name title').sort({ name: 1 }).lean();
  return res.json({ communities: communities.map(({ _id, name, title }) => ({ id: _id.toString(), name, title })) });
});

router.param('postId', (req, res, next, id) => {
  if (!isObjectIdOrHexString(id)) return res.status(400).json({ message: 'Invalid post ID' });
  return next();
});

router.get('/:postId', optionalAuth, async (req, res) => {
  const post = await Post.findOne({ _id: req.params.postId, ...activePost }).lean();
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const actor = req.user ? { userId: req.user._id, postId: post._id } : null;
  const [author, community, vote] = await Promise.all([
    User.findById(post.authorId ?? post.author).select('username displayName avatarUrl').lean(),
    post.communityName ? null : Community.findById(post.communityId ?? post.community).select('name').lean(),
    actor ? Vote.findOne(actor).lean() : null,
  ]);
  return res.json({ post: publicPost(post, author, community, req.user?._id, vote?.value) });
});

async function updateOwnedPost(req, res, fields) {
  const filter = { _id: req.params.postId, ...activePost };
  const owner = { $or: [{ authorId: req.user._id }, { authorId: { $exists: false }, author: req.user._id }] };
  const post = await Post.findOneAndUpdate({ ...filter, ...owner }, { $set: fields }, { new: true, runValidators: true }).lean();
  if (post) {
    const community = post.communityName ? null : await Community.findById(post.communityId ?? post.community).select('name').lean();
    return res.json({ post: publicPost(post, req.user, community, req.user._id) });
  }
  if (await Post.exists(filter)) return res.status(403).json({ message: 'Only the author can change this post' });
  return res.status(404).json({ message: 'Post not found' });
}

router.patch('/:postId', requireAuth, async (req, res) => {
  const { fields, errors } = readPostFields(req.body, true);
  if (Object.keys(errors).length || !Object.keys(fields).length) {
    return res.status(400).json({ message: 'Provide a valid title or content to edit.', errors });
  }
  return updateOwnedPost(req, res, { ...fields, editedAt: new Date() });
});

router.delete('/:postId', requireAuth, async (req, res) => {
  return updateOwnedPost(req, res, {
    isRemoved: true,
    removedBy: req.user._id,
    removedAt: new Date(),
    removalReason: 'Deleted by author',
  });
});

router.route('/:postId/preferences/:kind')
  .put(requireAuth, async (req, res) => {
    const { postId, kind } = req.params;
    const field = preferenceFields.get(kind);
    if (!field) return res.status(400).json({ message: 'Choose saved or hidden.' });
    const result = await Post.updateOne({ _id: postId, ...activePost }, { $addToSet: { [field]: req.user._id } });
    if (!result.matchedCount) return res.status(404).json({ message: 'Post not found' });
    return res.json({ postId, [kind]: true });
  })
  .delete(requireAuth, async (req, res) => {
    const { postId, kind } = req.params;
    const field = preferenceFields.get(kind);
    if (!field) return res.status(400).json({ message: 'Choose saved or hidden.' });
    await Post.updateOne({ _id: postId }, { $pull: { [field]: req.user._id } });
    return res.json({ postId, [kind]: false });
  });

module.exports = router;
