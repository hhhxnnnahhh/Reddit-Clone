const express = require('express');
const mongoose = require('mongoose');
const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { User } = require('../models/User');
const { Report } = require('../models/Report');
const { ModLog } = require('../models/ModLog');
const { requireAuth } = require('../middleware/requireAuth');
const {
  requireModerator,
  isCommunityModerator,
  getOrderedModerators,
  getModeratorRank,
} = require('../middleware/requireModerator');

const router = express.Router({ mergeParams: true });
router.use(requireAuth, requireModerator);

function logAction({ communityId, moderatorId, action, targetType, targetId, targetLabel = '', reason = '', metadata = {} }) {
  return ModLog.create({
    communityId,
    moderatorId,
    action,
    targetType,
    targetId: String(targetId || ''),
    targetLabel,
    reason,
    metadata,
  });
}

// A moderator can only act on posts and comments of their own community
async function belongsToCommunity(targetType, doc, communityId) {
  const postId = targetType === 'post' ? doc._id : doc.postId;
  return Boolean(await Post.exists({ _id: postId, communityId }));
}

function accountAgeDays(createdAt) {
  if (!createdAt) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 86400000));
}

async function buildAuthorMetaMap(communityId, authorIds) {
  const uniqueIds = [...new Set(authorIds.filter(Boolean).map(String))];
  if (!uniqueIds.length) return new Map();
  const [users, memberships] = await Promise.all([
    User.find({ _id: { $in: uniqueIds } }).select('username displayName avatarUrl karma createdAt').lean(),
    Membership.find({ communityId, userId: { $in: uniqueIds } }).select('userId warningsCount isBanned isMuted userFlair isApprovedContributor').lean(),
  ]);
  const memMap = new Map(memberships.map((m) => [String(m.userId), m]));
  const result = new Map();
  for (const u of users) {
    const id = String(u._id);
    const m = memMap.get(id);
    result.set(id, {
      id,
      username: u.username,
      displayName: u.displayName || u.username,
      avatarUrl: u.avatarUrl || null,
      karma: u.karma ?? 0,
      accountAgeDays: accountAgeDays(u.createdAt),
      warningsCount: m?.warningsCount ?? 0,
      isBanned: Boolean(m?.isBanned),
      isMuted: Boolean(m?.isMuted),
      userFlair: m?.userFlair || '',
      isApprovedContributor: Boolean(m?.isApprovedContributor),
    });
  }
  return result;
}

// GET /api/communities/:name/mod/queue?tab=reported|removed|edited|unmoderated|pending
router.get('/queue', async (req, res, next) => {
  try {
    const tab = ['reported', 'removed', 'edited', 'unmoderated', 'pending'].includes(req.query.tab)
      ? req.query.tab
      : 'reported';
    const communityId = req.community._id;

    let posts = [];
    let comments = [];
    const reportsByTarget = new Map();

    const communityPostIds = await Post.find({ communityId }).distinct('_id');

    if (tab === 'reported') {
      // Reporter identity is kept private and never populated or returned to moderators
      const openReports = await Report.find({ communityId, status: 'open' })
        .sort({ createdAt: -1 })
        .select('targetType targetId reason details createdAt')
        .lean();

      const postIds = [];
      const commentIds = [];
      for (const r of openReports) {
        const key = `${r.targetType}:${r.targetId}`;
        if (!reportsByTarget.has(key)) reportsByTarget.set(key, []);
        reportsByTarget.get(key).push({
          id: String(r._id),
          reason: r.reason,
          details: r.details,
          createdAt: r.createdAt,
        });
        if (r.targetType === 'post') postIds.push(r.targetId);
        else commentIds.push(r.targetId);
      }

      [posts, comments] = await Promise.all([
        postIds.length ? Post.find({ _id: { $in: postIds }, reportsIgnored: { $ne: true } }).lean() : [],
        commentIds.length ? Comment.find({ _id: { $in: commentIds }, reportsIgnored: { $ne: true } }).lean() : [],
      ]);
    } else if (tab === 'removed') {
      [posts, comments] = await Promise.all([
        Post.find({ communityId, $or: [{ isRemoved: true }, { status: { $in: ['removed', 'spam'] } }] })
          .sort({ removedAt: -1, updatedAt: -1 })
          .limit(50)
          .lean(),
        Comment.find({ postId: { $in: communityPostIds }, $or: [{ isRemoved: true }, { status: { $in: ['removed', 'spam'] } }] })
          .sort({ removedAt: -1, updatedAt: -1 })
          .limit(50)
          .lean(),
      ]);
    } else if (tab === 'edited') {
      [posts, comments] = await Promise.all([
        Post.find({ communityId, editedAt: { $ne: null } })
          .sort({ editedAt: -1 })
          .limit(50)
          .lean(),
        Comment.find({ postId: { $in: communityPostIds }, editedAt: { $ne: null } })
          .sort({ editedAt: -1 })
          .limit(50)
          .lean(),
      ]);
    } else {
      // unmoderated / pending: pending or active posts/comments not yet approved or removed
      const postStatusFilter = tab === 'pending'
        ? { status: 'pending' }
        : { $or: [{ status: 'pending' }, { status: 'active' }, { status: { $exists: false } }] };
      [posts, comments] = await Promise.all([
        Post.find({
          communityId,
          isRemoved: { $ne: true },
          ...postStatusFilter,
        })
          .sort({ createdAt: -1 })
          .limit(50)
          .lean(),
        tab === 'pending'
          ? []
          : Comment.find({
              postId: { $in: communityPostIds },
              isRemoved: { $ne: true },
              isDeleted: { $ne: true },
              $or: [{ status: 'active' }, { status: { $exists: false } }],
            })
              .sort({ createdAt: -1 })
              .limit(50)
              .lean(),
      ]);
    }

    // Fetch parent posts for comments so moderator has thread context
    const commentPostIds = [...new Set(comments.map((c) => String(c.postId)))];
    const parentPosts = commentPostIds.length
      ? await Post.find({ _id: { $in: commentPostIds } }).select('title authorId createdAt').lean()
      : [];
    const parentPostMap = new Map(parentPosts.map((p) => [String(p._id), { id: String(p._id), title: p.title }]));

    const authorIds = [
      ...posts.map((p) => p.authorId ?? p.author),
      ...comments.map((c) => c.authorId),
    ];
    const authorMap = await buildAuthorMetaMap(communityId, authorIds);

    const queueItems = [
      ...posts.map((p) => {
        const id = String(p._id);
        const reports = reportsByTarget.get(`post:${id}`) || [];
        return {
          targetType: 'post',
          targetId: id,
          status: p.status || (p.isRemoved ? 'removed' : 'active'),
          title: p.title,
          content: p.content ?? p.body ?? '',
          createdAt: p.createdAt,
          editedAt: p.editedAt || null,
          removalReason: p.removalReason || '',
          isLocked: Boolean(p.isLocked),
          isPinned: Boolean(p.isPinned),
          isNsfw: Boolean(p.isNsfw),
          isSpoiler: Boolean(p.isSpoiler),
          flair: p.flair || '',
          autoFlagged: Boolean(p.autoFlagged),
          autoFlagReason: p.autoFlagReason || '',
          reportCount: reports.length,
          reports,
          author: authorMap.get(String(p.authorId ?? p.author)) || { username: '[deleted]', accountAgeDays: 0, karma: 0, warningsCount: 0 },
        };
      }),
      ...comments.map((c) => {
        const id = String(c._id);
        const reports = reportsByTarget.get(`comment:${id}`) || [];
        return {
          targetType: 'comment',
          targetId: id,
          status: c.status || (c.isRemoved ? 'removed' : 'active'),
          content: c.content,
          createdAt: c.createdAt,
          editedAt: c.editedAt || null,
          removalReason: c.removalReason || '',
          parentPost: parentPostMap.get(String(c.postId)) || null,
          reportCount: reports.length,
          reports,
          author: authorMap.get(String(c.authorId)) || { username: '[deleted]', accountAgeDays: 0, karma: 0, warningsCount: 0 },
        };
      }),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const [openReportsCount, pendingPostsCount] = await Promise.all([
      Report.countDocuments({ communityId, status: 'open' }),
      Post.countDocuments({ communityId, isRemoved: { $ne: true }, status: 'pending' }),
    ]);

    res.json({
      tab,
      items: queueItems,
      counts: {
        reported: openReportsCount,
        pending: pendingPostsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/communities/:name/mod/queue/action
router.post('/queue/action', async (req, res, next) => {
  try {
    const { items = [], action, reason = '', removalReasonId = '' } = req.body ?? {};
    const allowed = ['approve', 'remove', 'spam', 'lock', 'unlock', 'ignore_reports'];
    if (!allowed.includes(action)) {
      return res.status(400).json({ message: 'Invalid moderation action.' });
    }
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: 'Select at least one item.' });
    }

    let resolvedReason = typeof reason === 'string' ? reason.trim() : '';
    if (!resolvedReason && removalReasonId && Array.isArray(req.community.removalReasons)) {
      const tpl = req.community.removalReasons.find((r) => r.id === removalReasonId);
      if (tpl) resolvedReason = `${tpl.title}: ${tpl.message}`;
    }

    const communityId = req.community._id;
    let processed = 0;

    for (const entry of items) {
      const { targetType, targetId } = entry || {};
      if (!['post', 'comment'].includes(targetType) || !mongoose.isObjectIdOrHexString(targetId)) {
        continue;
      }
      const Model = targetType === 'post' ? Post : Comment;
      const doc = await Model.findById(targetId);
      if (!doc || !(await belongsToCommunity(targetType, doc, communityId))) continue;

      const label = targetType === 'post' ? doc.title : doc.content?.slice(0, 60);
      const authorId = doc.authorId ?? doc.author;

      if (action === 'approve') {
        const wasHiddenComment = targetType === 'comment' && doc.isRemoved && !doc.isDeleted;
        doc.status = 'approved';
        doc.isRemoved = false;
        doc.removedBy = null;
        doc.removalReason = '';
        doc.removedAt = null;
        doc.autoFlagged = false;
        await doc.save();
        if (wasHiddenComment && !doc.parentCommentId) {
          await Post.updateOne({ _id: doc.postId }, { $inc: { commentsCount: 1 } });
        }
        await Report.updateMany(
          { communityId, targetType, targetId, status: 'open' },
          { $set: { status: 'resolved', resolvedBy: req.user._id, resolvedAt: new Date() } }
        );
      } else if (action === 'remove' || action === 'spam') {
        const wasVisibleComment = targetType === 'comment' && !doc.isRemoved && !doc.isDeleted;
        doc.status = action === 'spam' ? 'spam' : 'removed';
        doc.isRemoved = true;
        doc.removedBy = req.user._id;
        doc.removalReason = resolvedReason || (action === 'spam' ? 'Marked as spam' : 'Removed by moderator');
        doc.removedAt = new Date();
        await doc.save();
        if (wasVisibleComment && !doc.parentCommentId) {
          await Post.updateOne(
            { _id: doc.postId, commentsCount: { $gt: 0 } },
            { $inc: { commentsCount: -1 } }
          );
        }
        await Report.updateMany(
          { communityId, targetType, targetId, status: 'open' },
          { $set: { status: 'resolved', resolvedBy: req.user._id, resolvedAt: new Date() } }
        );
        if (authorId) {
          await Membership.updateOne(
            { communityId, userId: authorId },
            { $inc: { warningsCount: 1 }, $setOnInsert: { role: 'member', isSubscribed: false } },
            { upsert: true }
          );
        }
        if (targetType === 'post' && resolvedReason) {
          await Comment.create({
            postId: doc._id,
            authorId: req.user._id,
            content: `[Moderator Removal Notice] ${resolvedReason}`,
            status: 'approved',
          });
        }
      } else if (action === 'lock' || action === 'unlock') {
        if (targetType === 'post') {
          doc.isLocked = action === 'lock';
          await doc.save();
        }
      } else if (action === 'ignore_reports') {
        doc.reportsIgnored = true;
        await doc.save();
        await Report.updateMany(
          { communityId, targetType, targetId, status: 'open' },
          { $set: { status: 'ignored', resolvedBy: req.user._id, resolvedAt: new Date() } }
        );
      }

      await logAction({
        communityId,
        moderatorId: req.user._id,
        action: `${action}_${targetType}`,
        targetType,
        targetId,
        targetLabel: label,
        reason: resolvedReason,
      });
      processed += 1;
    }

    res.json({ processed, action });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/communities/:name/mod/posts/:postId/controls
router.patch('/posts/:postId/controls', async (req, res, next) => {
  try {
    const { postId } = req.params;
    if (!mongoose.isObjectIdOrHexString(postId)) {
      return res.status(400).json({ message: 'Invalid postId.' });
    }
    const post = await Post.findOne({ _id: postId, communityId: req.community._id });
    if (!post) return res.status(404).json({ message: 'Post not found in this community.' });

    const changes = [];
    for (const field of ['isPinned', 'isNsfw', 'isSpoiler', 'isLocked']) {
      if (typeof req.body?.[field] === 'boolean' && post[field] !== req.body[field]) {
        post[field] = req.body[field];
        changes.push(`${field}=${req.body[field]}`);
      }
    }
    if (typeof req.body?.isDistinguished === 'boolean') {
      const postAuthorId = String(post.authorId ?? post.author ?? '');
      if (postAuthorId !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only distinguish your own posts.' });
      }
      if (post.isDistinguished !== req.body.isDistinguished) {
        post.isDistinguished = req.body.isDistinguished;
        changes.push(`isDistinguished=${req.body.isDistinguished}`);
      }
    }
    if (typeof req.body?.flair === 'string' && post.flair !== req.body.flair.trim()) {
      post.flair = req.body.flair.trim().slice(0, 50);
      changes.push(`flair=${post.flair || 'none'}`);
    }

    await post.save();
    if (changes.length) {
      await logAction({
        communityId: req.community._id,
        moderatorId: req.user._id,
        action: 'update_post_controls',
        targetType: 'post',
        targetId: post._id,
        targetLabel: post.title,
        reason: changes.join(', '),
      });
    }
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/communities/:name/mod/comments/:commentId/distinguish
router.patch('/comments/:commentId/distinguish', async (req, res, next) => {
  try {
    const { commentId } = req.params;
    if (!mongoose.isObjectIdOrHexString(commentId)) {
      return res.status(400).json({ message: 'Invalid commentId.' });
    }
    const comment = await Comment.findById(commentId);
    if (!comment || !(await belongsToCommunity('comment', comment, req.community._id))) {
      return res.status(404).json({ message: 'Comment not found in this community.' });
    }
    if (String(comment.authorId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only distinguish your own comments.' });
    }

    const nextValue = typeof req.body?.isDistinguished === 'boolean'
      ? req.body.isDistinguished
      : !comment.isDistinguished;
    comment.isDistinguished = nextValue;
    await comment.save();

    await logAction({
      communityId: req.community._id,
      moderatorId: req.user._id,
      action: nextValue ? 'distinguish_comment' : 'undistinguish_comment',
      targetType: 'comment',
      targetId: comment._id,
      targetLabel: (comment.content || '').slice(0, 60),
    });

    res.json({ comment });
  } catch (err) {
    next(err);
  }
});

// GET /api/communities/:name/mod/users?q=...
// Returns all community members plus any non-member authors who posted or commented in this community.
router.get('/users', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const communityId = req.community._id;

    const [memberships, orderedMods, communityPosts] = await Promise.all([
      Membership.find({ communityId })
        .populate('userId', 'username displayName avatarUrl karma createdAt')
        .lean(),
      getOrderedModerators(req.community),
      Post.find({ communityId }).select('_id authorId author').lean(),
    ]);

    const communityPostIds = communityPosts.map((p) => p._id);
    const commentAuthorIds = communityPostIds.length
      ? await Comment.find({ postId: { $in: communityPostIds } }).distinct('authorId')
      : [];

    const modRankById = new Map(orderedMods.map((m) => [m.id, m.rank]));
    const myRank = modRankById.has(String(req.user._id)) ? modRankById.get(String(req.user._id)) : -1;
    const seenUserIds = new Set();

    const members = memberships
      .filter((m) => m.userId)
      .map((m) => {
        const uid = String(m.userId._id);
        seenUserIds.add(uid);
        const modRank = modRankById.has(uid) ? modRankById.get(uid) : -1;
        return {
          userId: uid,
          username: m.userId.username,
          displayName: m.userId.displayName || m.userId.username,
          avatarUrl: m.userId.avatarUrl || null,
          karma: m.userId.karma ?? 0,
          accountAgeDays: accountAgeDays(m.userId.createdAt),
          role: modRank >= 0 ? 'moderator' : m.role,
          isModerator: modRank >= 0,
          modRank,
          isSelf: uid === String(req.user._id),
          isSubscribed: m.isSubscribed !== false,
          isApprovedContributor: Boolean(m.isApprovedContributor),
          isBanned: Boolean(m.isBanned),
          banType: m.banType || null,
          banExpiresAt: m.banExpiresAt || null,
          banReason: m.banReason || '',
          isMuted: Boolean(m.isMuted),
          muteType: m.muteType || null,
          muteExpiresAt: m.muteExpiresAt || null,
          muteReason: m.muteReason || '',
          userFlair: m.userFlair || '',
          warningsCount: m.warningsCount ?? 0,
        };
      });

    // Include non-member users who posted or commented in this community
    const extraAuthorIds = [
      ...new Set(
        [
          ...communityPosts.map((p) => p.authorId ?? p.author),
          ...commentAuthorIds,
        ]
          .filter(Boolean)
          .map(String)
          .filter((id) => mongoose.isObjectIdOrHexString(id) && !seenUserIds.has(id))
      ),
    ];

    if (extraAuthorIds.length > 0) {
      const extraUsers = await User.find({ _id: { $in: extraAuthorIds } })
        .select('username displayName avatarUrl karma createdAt')
        .lean();
      for (const u of extraUsers) {
        const uid = String(u._id);
        const modRank = modRankById.has(uid) ? modRankById.get(uid) : -1;
        members.push({
          userId: uid,
          username: u.username,
          displayName: u.displayName || u.username,
          avatarUrl: u.avatarUrl || null,
          karma: u.karma ?? 0,
          accountAgeDays: accountAgeDays(u.createdAt),
          role: modRank >= 0 ? 'moderator' : 'member',
          isModerator: modRank >= 0,
          modRank,
          isSelf: uid === String(req.user._id),
          isSubscribed: false,
          isApprovedContributor: false,
          isBanned: false,
          banType: null,
          banExpiresAt: null,
          banReason: '',
          isMuted: false,
          muteType: null,
          muteExpiresAt: null,
          muteReason: '',
          userFlair: '',
          warningsCount: 0,
        });
      }
    }

    let searchResults = [];
    if (q) {
      const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const users = await User.find({ $or: [{ username: pattern }, { displayName: pattern }] })
        .select('username displayName avatarUrl karma createdAt')
        .limit(10)
        .lean();
      searchResults = users.map((u) => {
        const uid = String(u._id);
        const modRank = modRankById.has(uid) ? modRankById.get(uid) : -1;
        return {
          userId: uid,
          username: u.username,
          displayName: u.displayName || u.username,
          karma: u.karma ?? 0,
          accountAgeDays: accountAgeDays(u.createdAt),
          isModerator: modRank >= 0,
          modRank,
          isSelf: uid === String(req.user._id),
        };
      });
    }

    res.json({ members, searchResults, moderators: orderedMods, myRank });
  } catch (err) {
    next(err);
  }
});

// POST /api/communities/:name/mod/leave - Resign as moderator (preserves subscription; allows last mod / creator to leave)
router.post('/leave', async (req, res, next) => {
  try {
    const communityId = req.community._id;
    const userId = req.user._id;

    const existing = await Membership.findOne({ communityId, userId }).lean();
    if (existing) {
      const stillHasOtherState = Boolean(
        existing.isSubscribed !== false ||
        existing.isBanned ||
        existing.isMuted ||
        existing.isApprovedContributor ||
        existing.userFlair ||
        (existing.warningsCount || 0) > 0
      );
      if (stillHasOtherState) {
        await Membership.updateOne(
          { communityId, userId },
          { $set: { role: 'member', moderatorAppointedAt: null } }
        );
      } else {
        await Membership.deleteOne({ communityId, userId });
      }
    }

    let updatedCommunity = req.community;
    if (req.community.createdBy && req.community.createdBy.toString() === userId.toString()) {
      updatedCommunity = await Community.findByIdAndUpdate(
        communityId,
        { $set: { creatorResigned: true } },
        { new: true }
      ).lean();
    }

    await logAction({
      communityId,
      moderatorId: userId,
      action: 'leave_moderator',
      targetType: 'user',
      targetId: userId,
      targetLabel: `u/${req.user.username}`,
      reason: 'Moderator resigned',
    });

    const remaining = await getOrderedModerators(updatedCommunity);
    res.json({
      message: 'You have left the moderator team.',
      remainingModerators: remaining.length,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/communities/:name/mod/users/:userId/action
router.post('/users/:userId/action', async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.isObjectIdOrHexString(userId)) {
      return res.status(400).json({ message: 'Invalid userId.' });
    }
    const targetUser = await User.findById(userId).select('username').lean();
    if (!targetUser) return res.status(404).json({ message: 'User not found.' });

    const { action, reason = '', days = 7, flair = '' } = req.body ?? {};
    const allowed = [
      'ban_temp',
      'ban_perm',
      'unban',
      'mute',
      'unmute',
      'approve_contributor',
      'remove_contributor',
      'set_flair',
    ];
    if (!allowed.includes(action)) {
      return res.status(400).json({ message: 'Invalid user moderation action.' });
    }

    // Protect moderators from self-ban/self-mute and from being banned/muted while active moderators
    if (['ban_temp', 'ban_perm', 'mute'].includes(action)) {
      if (String(userId) === String(req.user._id)) {
        return res.status(400).json({ message: 'Moderators cannot ban or mute themselves.' });
      }
      if (await isCommunityModerator(userId, req.community)) {
        return res.status(403).json({
          message: 'Cannot ban or mute an active moderator. Remove them as moderator first.',
        });
      }
    }

    // Active moderators already have full posting permissions and cannot approve/unapprove themselves
    if (['approve_contributor', 'remove_contributor'].includes(action)) {
      if (String(userId) === String(req.user._id)) {
        return res.status(400).json({ message: 'Moderators cannot approve or unapprove themselves.' });
      }
      if (await isCommunityModerator(userId, req.community)) {
        return res.status(400).json({
          message: 'Active moderators already have full posting permissions.',
        });
      }
    }

    const update = {};
    if (action === 'ban_temp') {
      const banDays = Math.max(1, Math.min(365, Number(days) || 7));
      update.isBanned = true;
      update.banType = 'temporary';
      update.banExpiresAt = new Date(Date.now() + banDays * 86400000);
      update.banReason = String(reason || '').trim();
    } else if (action === 'ban_perm') {
      update.isBanned = true;
      update.banType = 'permanent';
      update.banExpiresAt = null;
      update.banReason = String(reason || '').trim();
    } else if (action === 'unban') {
      update.isBanned = false;
      update.banType = null;
      update.banExpiresAt = null;
      update.banReason = '';
    } else if (action === 'mute') {
      if (days === 'permanent' || days === null) {
        update.isMuted = true;
        update.muteType = 'permanent';
        update.muteExpiresAt = null;
        update.muteReason = String(reason || '').trim();
      } else {
        const muteDays = Math.max(1, Math.min(365, Number(days) || 3));
        update.isMuted = true;
        update.muteType = 'temporary';
        update.muteExpiresAt = new Date(Date.now() + muteDays * 86400000);
        update.muteReason = String(reason || '').trim();
      }
    } else if (action === 'unmute') {
      update.isMuted = false;
      update.muteType = null;
      update.muteExpiresAt = null;
      update.muteReason = '';
    } else if (action === 'approve_contributor') {
      update.isApprovedContributor = true;
    } else if (action === 'remove_contributor') {
      update.isApprovedContributor = false;
    } else if (action === 'set_flair') {
      update.userFlair = String(flair || '').trim().slice(0, 50);
    }

    const membership = await Membership.findOneAndUpdate(
      { communityId: req.community._id, userId },
      { $set: update, $setOnInsert: { role: 'member', isSubscribed: false } },
      { upsert: true, new: true }
    );

    await logAction({
      communityId: req.community._id,
      moderatorId: req.user._id,
      action,
      targetType: 'user',
      targetId: userId,
      targetLabel: `u/${targetUser.username}`,
      reason: String(reason || flair || '').trim(),
    });

    res.json({ membership });
  } catch (err) {
    next(err);
  }
});

// GET & PATCH /api/communities/:name/mod/settings
router.get('/settings', (req, res) => {
  res.json({
    requirePostApproval: Boolean(req.community.requirePostApproval),
    rules: req.community.rules || [],
    removalReasons: req.community.removalReasons || [],
    postFlairs: req.community.postFlairs || [],
    userFlairs: req.community.userFlairs || [],
    safetyFilters: req.community.safetyFilters || {
      bannedWords: [],
      minAccountAgeDays: 0,
      minKarma: 0,
      action: 'flag',
    },
  });
});

router.patch('/settings', async (req, res, next) => {
  try {
    const updates = {};
    const changed = [];
    for (const key of ['requirePostApproval', 'rules', 'removalReasons', 'postFlairs', 'userFlairs', 'safetyFilters']) {
      if (req.body?.[key] !== undefined) {
        updates[key] = req.body[key];
        changed.push(key);
      }
    }
    const updated = await Community.findByIdAndUpdate(
      req.community._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (changed.length) {
      await logAction({
        communityId: req.community._id,
        moderatorId: req.user._id,
        action: `update_${changed.join('_')}`,
        targetType: 'community',
        targetId: req.community._id,
        targetLabel: `r/${req.community.name}`,
        reason: `Updated ${changed.join(', ')}`,
      });
    }

    res.json({
      requirePostApproval: Boolean(updated.requirePostApproval),
      rules: updated.rules || [],
      removalReasons: updated.removalReasons || [],
      postFlairs: updated.postFlairs || [],
      userFlairs: updated.userFlairs || [],
      safetyFilters: updated.safetyFilters || { bannedWords: [], minAccountAgeDays: 0, minKarma: 0, action: 'flag' },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/communities/:name/mod/logs
router.get('/logs', async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const filter = { communityId: req.community._id };
    if (req.query.action) filter.action = String(req.query.action);

    const [logs, total] = await Promise.all([
      ModLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('moderatorId', 'username')
        .lean(),
      ModLog.countDocuments(filter),
    ]);

    res.json({
      logs: logs.map((l) => ({
        id: String(l._id),
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        targetLabel: l.targetLabel,
        reason: l.reason,
        moderator: l.moderatorId?.username || 'AutoMod',
        createdAt: l.createdAt,
      })),
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      total,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
