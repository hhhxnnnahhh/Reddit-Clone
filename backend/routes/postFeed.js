const { Router } = require('express');
const { Types, isObjectIdOrHexString } = require('mongoose');
const { Post, postTypes, postFlairs } = require('../models/Post');
const { getKarma } = require('../services/karma');
const { Community } = require('../models/Community');
const { User } = require('../models/User');
const { Vote } = require('../models/Vote');
const { Membership } = require('../models/Membership');
const { Report } = require('../models/Report');
const { ModLog } = require('../models/ModLog');
const { CustomFeed } = require('../models/CustomFeed');
const { optionalAuth, requireAuth } = require('../middleware/requireAuth');
const { findCommunityByName, isCommunityModerator } = require('../middleware/requireModerator');
const { deletePostForever } = require('../services/postCleanup');

const router = Router();
const activePost = { isRemoved: { $ne: true }, status: { $nin: ['pending', 'removed', 'spam'] } };
const preferenceFields = new Map([['saved', 'savedBy'], ['hidden', 'hiddenBy']]);
const timeRanges = new Map([['day', 1], ['week', 7], ['month', 30], ['year', 365]]);
const imageSignatures = {
  'image/png': (bytes) => bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
  'image/jpeg': (bytes) => bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')),
  'image/webp': (bytes) => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
};

function readImage(value) {
  const match = typeof value === 'string' && value.length <= 2796250 &&
    value.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return null;
  const bytes = Buffer.from(match[2], 'base64');
  return bytes.length <= 2 * 1024 * 1024 && imageSignatures[match[1]](bytes)
    ? { image: bytes, imageType: match[1] } : null;
}

function publicPoll(post, userId) {
  if (!post.pollOptions?.length) return null;
  const counts = post.pollOptions.map(() => 0);
  let selected = null;
  for (const vote of post.pollVotes ?? []) {
    if (counts[vote.option] === undefined) continue;
    counts[vote.option] += 1;
    if (userId && vote.userId.toString() === userId.toString()) selected = vote.option;
  }
  return { options: post.pollOptions, counts, selected };
}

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
    type: post.type ?? 'text',
    flair: post.flair ?? '',
    linkUrl: post.linkUrl,
    imageAlt: post.imageAlt,
    poll: publicPoll(post, userId),
    originalPostId: post.originalPostId?.toString(),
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
    isRemoved: Boolean(post.isRemoved),
    removalReason: post.removalReason || '',
    isDistinguished: Boolean(post.isDistinguished),
    isLocked: Boolean(post.isLocked),
    isPinned: Boolean(post.isPinned),
    isNsfw: Boolean(post.isNsfw),
    isSpoiler: Boolean(post.isSpoiler),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

function readPostFields(body, partial = false) {
  const { title, content, communityId, community, flair, type, linkUrl, imageData, imageAlt, pollOptions, originalPostId } = body ?? {};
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
  if (flair !== undefined) {
    if (flair !== '' && !postFlairs.includes(flair)) errors.flair = 'Choose a valid post flair.';
    else fields.flair = flair;
  }
  if (partial) {
    if (type !== undefined || pollOptions !== undefined || originalPostId !== undefined) {
      errors.type = 'The post type, poll choices, and original post cannot be changed.';
    }
  } else {
    fields.type = type ?? 'text';
    if (!postTypes.includes(fields.type)) errors.type = 'Choose a valid post type.';
    if (fields.type === 'poll') {
      const options = Array.isArray(pollOptions) && pollOptions.map((option) => typeof option === 'string' ? option.trim() : '');
      if (!options || options.length < 2 || options.length > 6 || options.some((option) => !option || option.length > 80) ||
          new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
        errors.pollOptions = 'Enter 2 to 6 different poll choices, up to 80 characters each.';
      } else fields.pollOptions = options;
    }
    if (fields.type === 'repost') {
      if (!isObjectIdOrHexString(originalPostId)) errors.originalPostId = 'Choose a valid original post.';
      else fields.originalPostId = originalPostId;
    }
  }
  if (linkUrl !== undefined || fields.type === 'link') {
    try {
      if (typeof linkUrl !== 'string' || linkUrl.length > 2048) throw new Error();
      const url = new URL(linkUrl);
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error();
      fields.linkUrl = url.href;
    } catch {
      errors.linkUrl = 'Enter a valid HTTP or HTTPS link.';
    }
  }
  if (imageData !== undefined || fields.type === 'image') {
    const image = readImage(imageData);
    if (!image) errors.image = 'Choose a JPG, PNG or WebP image up to 2 MB.';
    else Object.assign(fields, image);
  }
  if (imageAlt !== undefined) {
    if (typeof imageAlt !== 'string' || imageAlt.length > 250) errors.imageAlt = 'Use up to 250 characters for the image description.';
    else fields.imageAlt = imageAlt.trim();
  }
  if (linkUrl !== undefined && (imageData !== undefined || imageAlt !== undefined)) {
    errors.type = 'Choose a link or an image.';
  }
  if (!partial && ((linkUrl !== undefined && fields.type !== 'link') ||
      ((imageData !== undefined || imageAlt !== undefined) && fields.type !== 'image'))) {
    errors.type = 'The attachment must match the post type.';
  }
  return { fields, errors };
}

router.get('/', optionalAuth, async (req, res) => {
  const { sort = 'new', list = 'feed', communityId, flair, period = 'all', topic, customFeedId } = req.query;
  const page = pageNumber(req.query.page, 1, 10000);
  const limit = pageNumber(req.query.limit, 10, 50);
  if (!['new', 'top', 'hot'].includes(sort) || !['feed', 'saved', 'hidden'].includes(list) ||
      (flair !== undefined && !postFlairs.includes(flair)) || (period !== 'all' && !timeRanges.has(period)) ||
      (topic !== undefined && topic !== 'News') ||
      (customFeedId !== undefined && (!isObjectIdOrHexString(customFeedId) || communityId || topic || list !== 'feed')) ||
      !page || !limit || (communityId !== undefined && !isObjectIdOrHexString(communityId))) {
    return res.status(400).json({ message: 'Invalid sort, list, community ID, or pagination.' });
  }
  if ((list !== 'feed' || customFeedId) && !req.user) {
    return res.status(401).json({ message: 'Not logged in' });
  }

  const filter = { ...activePost };
  if (flair) filter.flair = flair;
  if (sort === 'top' && period !== 'all') {
    filter.createdAt = { $gte: new Date(Date.now() - timeRanges.get(period) * 86400000) };
  }
  if (communityId) {
    const id = new Types.ObjectId(communityId);
    filter.$or = [{ communityId: id }, { communityId: { $exists: false }, community: id }];
  }
  if (customFeedId) {
    const feed = await CustomFeed.findOne({ _id: customFeedId, userId: req.user._id }).select('communityIds').lean();
    if (!feed) return res.status(404).json({ message: 'Feed not found.' });
    const ids = feed.communityIds;
    filter.$or = [{ communityId: { $in: ids } }, { communityId: { $exists: false }, community: { $in: ids } }];
  }
  if (topic) {
    const ids = (await Community.find({ topics: topic }).select('_id').lean()).map(({ _id }) => _id);
    filter.$and = [{ $or: [{ communityId: { $in: ids } }, { communityId: { $exists: false }, community: { $in: ids } }] }];
  }
  if (req.user) {
    if (list === 'feed') filter.hiddenBy = { $ne: req.user._id };
    else filter[preferenceFields.get(list)] = req.user._id;
  }
  const newest = { createdAt: -1, _id: -1 };
  const pipeline = [{ $match: filter }, { $project: { image: 0, imageType: 0 } }];
  if (sort !== 'new') {
    pipeline.push({ $addFields: { feedUpvotes: { $ifNull: ['$upvotes', { $max: ['$score', 0] }] } } });
  }
  if (sort === 'hot') {
    pipeline.push({ $addFields: {
      hotScore: { $divide: [
        '$feedUpvotes',
        { $pow: [{ $add: [2, { $divide: [{ $max: [0, { $subtract: ['$$NOW', { $ifNull: ['$createdAt', new Date(0)] }] }] }, 3600000] }] }, 1.5] },
      ] },
    } });
  }
  const sortFields = sort === 'hot' ? { hotScore: -1, ...newest }
    : sort === 'top' ? { feedUpvotes: -1, ...newest } : newest;
  pipeline.push({ $sort: sortFields });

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
  if (fields.originalPostId && !(await Post.exists({ _id: fields.originalPostId, ...activePost, type: { $ne: 'repost' } }))) {
    return res.status(404).json({ message: 'Original post not found or already a repost' });
  }

  const membership = await Membership.findOne({ communityId: selected._id, userId: req.user._id }).lean();
  if (membership?.isBanned && (!membership.banExpiresAt || new Date(membership.banExpiresAt) > new Date())) {
    return res.status(403).json({ message: membership.banReason ? `Banned from r/${selected.name}: ${membership.banReason}` : `You are banned from r/${selected.name}.` });
  }
  if (membership?.isMuted && (membership.muteType === 'permanent' || !membership.muteExpiresAt || new Date(membership.muteExpiresAt) > new Date())) {
    return res.status(403).json({ message: `You are muted in r/${selected.name}.` });
  }

  // Automated Keyword & Safety Filters
  const filters = selected.safetyFilters || {};
  const textToCheck = `${fields.title} ${fields.content || ''}`.toLowerCase();
  const hitWord = (filters.bannedWords || []).find((w) => w && textToCheck.includes(String(w).toLowerCase()));
  const userAgeDays = Math.floor((Date.now() - new Date(req.user.createdAt).getTime()) / 86400000);
  const belowAge = (filters.minAccountAgeDays || 0) > 0 && userAgeDays < filters.minAccountAgeDays;
  // The stored User.karma number is never updated, so the karma is counted from the real votes
  const karma = (filters.minKarma || 0) > 0 ? await getKarma(req.user._id) : 0;
  const belowKarma = (filters.minKarma || 0) > 0 && karma < filters.minKarma;

  let filterReason = '';
  if (hitWord) filterReason = `Matched banned keyword: "${hitWord}"`;
  else if (belowAge) filterReason = `Account age (${userAgeDays}d) below minimum (${filters.minAccountAgeDays}d)`;
  else if (belowKarma) filterReason = `Account karma (${karma}) below minimum (${filters.minKarma})`;

  const autoRemove = Boolean(filterReason && filters.action === 'remove');
  const autoFlag = Boolean(filterReason && filters.action !== 'remove');
  const isMod = await isCommunityModerator(req.user._id, selected);
  const needsApproval = !isMod && Boolean(selected.requirePostApproval) && !autoRemove;

  const post = await Post.create({
    ...fields,
    authorId: req.user._id,
    communityId: selected._id,
    communityName: selected.name,
    ...(autoRemove ? { status: 'removed', isRemoved: true, removalReason: filterReason, removedAt: new Date() } : {}),
    ...(!autoRemove && needsApproval ? { status: 'pending' } : {}),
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

router.get('/:postId/image', async (req, res) => {
  const post = await Post.findOne({ _id: req.params.postId, ...activePost, type: 'image' }).select('+image +imageType');
  if (!post?.image) return res.status(404).json({ message: 'Image not found' });
  return res.type(post.imageType).send(post.image);
});

router.post('/:postId/poll', requireAuth, async (req, res) => {
  const { option } = req.body ?? {};
  if (!Number.isInteger(option) || option < 0 || option > 5) {
    return res.status(400).json({ message: 'Choose a valid poll option.' });
  }
  const filter = { _id: req.params.postId, ...activePost, type: 'poll' };
  const post = await Post.findOneAndUpdate({
    ...filter, [`pollOptions.${option}`]: { $exists: true }, 'pollVotes.userId': { $ne: req.user._id },
  }, { $push: { pollVotes: { userId: req.user._id, option } } }, { returnDocument: 'after' }).select('+pollVotes').lean();
  if (post) return res.json({ poll: publicPoll(post, req.user._id) });
  const existing = await Post.findOne(filter).select('+pollVotes').lean();
  if (!existing) return res.status(404).json({ message: 'Poll not found.' });
  if (!existing.pollOptions?.[option]) return res.status(400).json({ message: 'Choose a valid poll option.' });
  const poll = publicPoll(existing, req.user._id);
  if (poll.selected === option) return res.json({ poll });
  return res.status(409).json({ message: 'You have already voted in this poll.' });
});

router.get('/:postId', optionalAuth, async (req, res) => {
  const post = await Post.findById(req.params.postId).select('+pollVotes').lean();
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const isRestricted = Boolean(post.isRemoved || ['pending', 'removed', 'spam'].includes(post.status));
  if (isRestricted) {
    const postAuthorId = String(post.authorId ?? post.author ?? '');
    const isAuthor = req.user && String(req.user._id) === postAuthorId;
    let isMod = false;
    if (req.user && !isAuthor) {
      const comm = await Community.findById(post.communityId ?? post.community).lean();
      if (comm) isMod = await isCommunityModerator(req.user._id, comm);
    }
    if (!isAuthor && !isMod) {
      return res.status(404).json({ message: 'Post not found' });
    }
  }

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
  const owned = await Post.findOne({ ...filter, ...owner }).select('communityId community').lean();
  if (owned) {
    const commId = owned.communityId ?? owned.community;
    const membership = commId ? await Membership.findOne({ communityId: commId, userId: req.user._id }).lean() : null;
    if (membership?.isBanned && (!membership.banExpiresAt || new Date(membership.banExpiresAt) > new Date())) {
      return res.status(403).json({ message: 'You are banned from editing posts in this community.' });
    }
  }
  const attachmentType = fields.linkUrl ? 'link' : fields.image || fields.imageAlt !== undefined ? 'image' : null;
  const post = await Post.findOneAndUpdate({
    ...filter, ...owner, ...(attachmentType && { type: attachmentType }),
  }, { $set: fields }, { returnDocument: 'after', runValidators: true }).select('+pollVotes').lean();
  if (post) {
    const community = post.communityName ? null : await Community.findById(post.communityId ?? post.community).select('name').lean();
    return res.json({ post: publicPost(post, req.user, community, req.user._id) });
  }
  if (attachmentType && await Post.exists({ ...filter, ...owner })) {
    return res.status(400).json({ message: 'The attachment must match the post type.' });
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

// The author deletes the post for good, with its comments, votes and reports
router.delete('/:postId', requireAuth, async (req, res) => {
  const { postId } = req.params;
  if (!isObjectIdOrHexString(postId)) return res.status(404).json({ message: 'Post not found' });

  const post = await Post.findOne({ _id: postId, isRemoved: { $ne: true } }).select('authorId author').lean();
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const authorId = post.authorId ?? post.author;
  if (String(authorId) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Only the author can change this post' });
  }

  await deletePostForever(post._id);
  return res.json({ message: 'Post deleted' });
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
