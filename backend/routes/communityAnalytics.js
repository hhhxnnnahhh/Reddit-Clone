const express = require('express');
const mongoose = require('mongoose');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { Membership } = require('../models/Membership');
const { Report } = require('../models/Report');
const { User } = require('../models/User');
const { requireAuth } = require('../middleware/requireAuth');
const { requireModerator, findCommunityByName } = require('../middleware/requireModerator');

const router = express.Router({ mergeParams: true });

// GET /api/communities/:name/health - Lightweight live reachability & latency check
router.get('/health', async (req, res, next) => {
  const start = Date.now();
  try {
    const community = await findCommunityByName(req.params.name);
    if (!community) {
      return res.status(404).json({
        ok: false,
        status: 'unreachable',
        message: 'Community not found',
        latencyMs: Date.now() - start,
      });
    }
    const dbConnected = mongoose.connection.readyState === 1;
    const latencyMs = Date.now() - start;
    return res.status(dbConnected ? 200 : 503).json({
      ok: dbConnected,
      status: dbConnected ? 'reachable' : 'degraded',
      community: community.name,
      dbConnected,
      latencyMs,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/communities/:name/analytics?range=7d|30d|all
router.get('/analytics', requireAuth, requireModerator, async (req, res, next) => {
  try {
    const range = ['7d', '30d', 'all'].includes(req.query.range) ? req.query.range : '30d';
    const communityId = req.community._id;
    const now = new Date();
    const daysBack = range === '7d' ? 7 : range === '30d' ? 30 : null;
    const since = daysBack ? new Date(now.getTime() - daysBack * 86400000) : null;

    const allCommunityPosts = await Post.find({ communityId })
      .select('_id status isRemoved upvotes downvotes createdAt')
      .lean();
    const allPostIds = allCommunityPosts.map((p) => p._id);
    const allPostIdStrings = new Set(allPostIds.map((id) => String(id).toLowerCase()));

    const postsInRange = since
      ? allCommunityPosts.filter((p) => new Date(p.createdAt) >= since)
      : allCommunityPosts;

    // Status distribution (all-time or in-range)
    const statusCounts = { active: 0, approved: 0, removed: 0, spam: 0 };
    for (const p of postsInRange) {
      const st = p.status || (p.isRemoved ? 'removed' : 'active');
      if (statusCounts[st] !== undefined) statusCounts[st] += 1;
      else statusCounts.active += 1;
    }

    const commentMatch = { postId: { $in: allPostIds }, isDeleted: { $ne: true } };
    if (since) commentMatch.createdAt = { $gte: since };

    const [commentsInRange, activeMembers, pendingReports, resolvedReports, usersWithHistory] = await Promise.all([
      allPostIds.length ? Comment.find(commentMatch).select('createdAt').lean() : [],
      Membership.countDocuments({ communityId, isSubscribed: { $ne: false }, isBanned: { $ne: true } }),
      Report.countDocuments({ communityId, status: 'open' }),
      Report.find({ communityId, status: { $in: ['resolved', 'ignored'] }, resolvedAt: { $ne: null } })
        .select('createdAt resolvedAt')
        .lean(),
      allPostIds.length ? User.find({ 'viewHistory.0': { $exists: true } }).select('viewHistory').lean() : [],
    ]);

    const totalVotes = postsInRange.reduce(
      (sum, p) => sum + (p.upvotes ?? 0) + (p.downvotes ?? 0),
      0
    );

    // Count page views from User.viewHistory for this community's posts
    const viewsByDay = new Map();
    let totalPageViews = 0;
    for (const u of usersWithHistory) {
      for (const entry of u.viewHistory || []) {
        if (!entry.postId || !allPostIdStrings.has(String(entry.postId).toLowerCase())) continue;
        const viewedAt = entry.viewedAt ? new Date(entry.viewedAt) : null;
        if (since && (!viewedAt || viewedAt < since)) continue;
        totalPageViews += 1;
        if (viewedAt && !Number.isNaN(viewedAt.getTime())) {
          const day = viewedAt.toISOString().slice(0, 10);
          viewsByDay.set(day, (viewsByDay.get(day) || 0) + 1);
        }
      }
    }

    const totalPosts = postsInRange.length;
    const totalComments = commentsInRange.length;
    const interactionRate = totalPosts > 0
      ? Number(((totalComments + totalVotes) / totalPosts).toFixed(2))
      : 0;

    let avgResolutionHours = 0;
    if (resolvedReports.length > 0) {
      const totalMs = resolvedReports.reduce(
        (sum, r) => sum + Math.max(0, new Date(r.resolvedAt) - new Date(r.createdAt)),
        0
      );
      avgResolutionHours = Number((totalMs / resolvedReports.length / 3600000).toFixed(1));
    }

    // Build daily timeline buckets
    const bucketDays = daysBack || 30;
    const timelineMap = new Map();
    for (let i = bucketDays - 1; i >= 0; i -= 1) {
      const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
      timelineMap.set(d, { date: d, posts: 0, comments: 0, views: viewsByDay.get(d) || 0 });
    }

    for (const p of postsInRange) {
      const d = new Date(p.createdAt).toISOString().slice(0, 10);
      if (!timelineMap.has(d) && !daysBack) {
        timelineMap.set(d, { date: d, posts: 0, comments: 0, views: viewsByDay.get(d) || 0 });
      }
      if (timelineMap.has(d)) timelineMap.get(d).posts += 1;
    }

    for (const c of commentsInRange) {
      const d = new Date(c.createdAt).toISOString().slice(0, 10);
      if (!timelineMap.has(d) && !daysBack) {
        timelineMap.set(d, { date: d, posts: 0, comments: 0, views: viewsByDay.get(d) || 0 });
      }
      if (timelineMap.has(d)) timelineMap.get(d).comments += 1;
    }

    const timeline = [...timelineMap.values()].sort((a, b) => a.date.localeCompare(b.date));

    const healthStatus = totalPosts > 0 && interactionRate >= 1
      ? 'Healthy & Interactive'
      : 'Low Activity';

    res.json({
      range,
      healthStatus,
      kpis: {
        totalPosts,
        totalComments,
        totalVotes,
        totalPageViews,
        interactionRate,
        activeMembers,
        pendingReports,
        avgResolutionHours,
        resolvedReportsCount: resolvedReports.length,
      },
      moderationBreakdown: [
        { name: 'Active', value: statusCounts.active, color: '#3b82f6' },
        { name: 'Approved', value: statusCounts.approved, color: '#16a34a' },
        { name: 'Removed', value: statusCounts.removed, color: '#ef4444' },
        { name: 'Spam', value: statusCounts.spam, color: '#f97316' },
      ],
      timeline,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
