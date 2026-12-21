const express = require('express');
const mongoose = require('mongoose');
const { Report } = require('../models/Report');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { Notification } = require('../models/Notification');
const { requireAuth } = require('../middleware/requireAuth');
const { getOrderedModerators } = require('../middleware/requireModerator');

const router = express.Router();

async function createReportAndNotify({ targetType, targetId, reporterId, reason, details = '' }) {
  if (!['post', 'comment'].includes(targetType)) {
    const err = new Error('targetType must be post or comment.');
    err.statusCode = 400;
    throw err;
  }
  if (!mongoose.isObjectIdOrHexString(targetId)) {
    const err = new Error('Invalid targetId.');
    err.statusCode = 400;
    throw err;
  }
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';
  if (!cleanReason) {
    const err = new Error('Report reason is required.');
    err.statusCode = 400;
    throw err;
  }

  let communityId = null;
  let postId = null;
  let postTitle = 'a post';

  if (targetType === 'post') {
    const post = await Post.findById(targetId).select('communityId community title').lean();
    if (!post) {
      const err = new Error('Post not found.');
      err.statusCode = 404;
      throw err;
    }
    communityId = post.communityId ?? post.community;
    postId = post._id;
    postTitle = post.title || 'a post';
    await Post.updateOne({ _id: targetId }, { $set: { reportsIgnored: false } });
  } else {
    const comment = await Comment.findById(targetId).select('postId content').lean();
    if (!comment) {
      const err = new Error('Comment not found.');
      err.statusCode = 404;
      throw err;
    }
    const post = await Post.findById(comment.postId).select('communityId community title').lean();
    if (!post) {
      const err = new Error('Parent post not found.');
      err.statusCode = 404;
      throw err;
    }
    communityId = post.communityId ?? post.community;
    postId = post._id;
    postTitle = post.title || 'a thread';
    await Comment.updateOne({ _id: targetId }, { $set: { reportsIgnored: false } });
  }

  const existingOpen = await Report.exists({
    targetType,
    targetId,
    reporterId,
    status: 'open',
  });
  if (existingOpen) {
    const err = new Error('You have already reported this item.');
    err.statusCode = 409;
    throw err;
  }

  const report = await Report.create({
    communityId,
    targetType,
    targetId,
    reporterId,
    reason: cleanReason.slice(0, 200),
    details: typeof details === 'string' ? details.trim().slice(0, 1000) : '',
    status: 'open',
  });

  // Notify all active community moderators except the reporter (excludes resigned creators)
  if (communityId) {
    const community = await Community.findById(communityId).select('name createdBy creatorResigned createdAt').lean();

    if (community) {
      const moderators = await getOrderedModerators(community);
      const modIds = new Set(moderators.map((m) => String(m.id)));
      modIds.delete(String(reporterId));

      const snippet = postTitle.length > 60 ? `${postTitle.slice(0, 60)}...` : postTitle;
      const itemLabel = targetType === 'comment' ? `comment on '${snippet}'` : `'${snippet}'`;
      const message = `New report in r/${community.name}: ${itemLabel} flagged for ${cleanReason.slice(0, 80)}`;
      const link = `/r/${encodeURIComponent(community.name)}/mod?tab=reported`;

      const notifications = [...modIds].map((recipientId) => ({
        recipientId,
        type: 'mod_report',
        communityId: community._id,
        communityName: community.name,
        postId,
        reportReason: cleanReason.slice(0, 200),
        message,
        link,
        read: false,
      }));

      if (notifications.length) {
        await Notification.insertMany(notifications);
      }
    }
  }

  return report;
}

router.use(requireAuth);

// POST /api/reports - Submit a report on a post or comment
router.post('/', async (req, res, next) => {
  try {
    const { targetType, targetId, reason, details = '' } = req.body ?? {};
    const report = await createReportAndNotify({
      targetType,
      targetId,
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
module.exports.createReportAndNotify = createReportAndNotify;
