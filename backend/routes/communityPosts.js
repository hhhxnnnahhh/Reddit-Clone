const express = require('express');
const mongoose = require('mongoose');
const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { Post } = require('../models/Post');
const { Comment } = require('../models/Comment');
const { Vote } = require('../models/Vote');
const { User } = require('../models/User');
const { ModLog } = require('../models/ModLog');
const { Report } = require('../models/Report');
const { requireAuth, optionalAuth } = require('../middleware/requireAuth');
const {
  requireModerator,
  findCommunityByName,
  isCommunityModerator,
  getOrderedModerators,
  getModeratorRank,
} = require('../middleware/requireModerator');

const router = express.Router();

const SORT_OPTIONS = {
  new: { createdAt: -1 },
  top: { upvotes: -1, createdAt: -1 },
  hot: { upvotes: -1, commentsCount: -1, createdAt: -1 },
};

function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 10;
  const limit = Math.min(50, Math.max(1, rawLimit));
  return { page, limit };
}

// GET /api/communities/:name/posts?sort=new|top|hot&page=1&limit=10
router.get('/:name/posts', optionalAuth, async (req, res, next) => {
  try {
    const community = await findCommunityByName(req.params.name);
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const isModerator = req.user
      ? await isCommunityModerator(req.user._id, community)
      : false;

    const sortKey = SORT_OPTIONS[req.query.sort] ? req.query.sort : 'new';
    const { page, limit } = parsePagination(req.query);

    const filter = { communityId: community._id };
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
    if (isModerator && req.query.includeRemoved === 'true') {
      if (statusFilter === 'active') {
        filter.isRemoved = { $ne: true };
        filter.status = { $nin: ['pending', 'removed', 'spam'] };
      } else if (statusFilter === 'pending') {
        filter.status = 'pending';
      } else if (statusFilter === 'removed') {
        filter.$or = [{ status: 'removed' }, { isRemoved: true, status: { $ne: 'spam' } }];
      } else if (statusFilter === 'spam') {
        filter.status = 'spam';
      } else if (statusFilter === 'reported') {
        const reportedIds = await Report.find({
          communityId: community._id,
          targetType: 'post',
          status: 'open',
        }).distinct('targetId');
        filter._id = { $in: reportedIds };
      }
    } else {
      filter.isRemoved = { $ne: true };
      filter.status = { $nin: ['pending', 'removed', 'spam'] };
      if (req.user) {
        filter.hiddenBy = { $ne: req.user._id };
      }
    }

    const sortOrder = sortKey === 'new'
      ? { createdAt: -1, _id: -1 }
      : { isPinned: -1, ...SORT_OPTIONS[sortKey] };

    const [posts, totalPosts] = await Promise.all([
      Post.find(filter)
        .sort(sortOrder)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('authorId', 'username displayName avatarUrl')
        .lean(),
      Post.countDocuments(filter),
    ]);

    let voteMap = new Map();
    let reportCountMap = new Map();
    const postIds = posts.map((p) => p._id);
    if (postIds.length > 0) {
      const [votes, reportCounts] = await Promise.all([
        req.user ? Vote.find({ userId: req.user._id, postId: { $in: postIds } }).lean() : [],
        Report.aggregate([
          { $match: { communityId: community._id, targetType: 'post', targetId: { $in: postIds }, status: 'open' } },
          { $group: { _id: '$targetId', count: { $sum: 1 } } },
        ]),
      ]);
      voteMap = new Map(votes.map((v) => [v.postId.toString(), v.value]));
      reportCountMap = new Map(reportCounts.map((r) => [r._id.toString(), r.count]));
    }

    const formattedPosts = posts.map((post) => {
      const authorDoc = post.authorId && typeof post.authorId === 'object' ? post.authorId : null;
      const authorIdStr = authorDoc?._id?.toString() ?? post.authorId?.toString() ?? post.author?.toString() ?? null;
      const userIdStr = req.user?._id?.toString();
      return {
        id: post._id.toString(),
        title: post.title,
        content: post.content ?? post.body ?? '',
        authorId: authorIdStr,
        authorName: authorDoc?.username ?? '[deleted]',
        author: authorDoc ? {
          id: authorDoc._id.toString(),
          username: authorDoc.username,
          displayName: authorDoc.displayName,
          avatarUrl: authorDoc.avatarUrl,
        } : null,
        communityId: community._id.toString(),
        community: `r/${community.name}`,
        communityName: community.name,
        upvotes: post.upvotes ?? Math.max(0, post.score ?? 0),
        downvotes: post.downvotes ?? Math.max(0, -(post.score ?? 0)),
        commentsCount: post.commentsCount ?? post.commentCount ?? 0,
        userVote: voteMap.get(post._id.toString()) || 0,
        saved: Boolean(userIdStr && post.savedBy?.some((id) => id.toString() === userIdStr)),
        hidden: Boolean(userIdStr && post.hiddenBy?.some((id) => id.toString() === userIdStr)),
        isRemoved: Boolean(post.isRemoved),
        status: post.status || (post.isRemoved ? 'removed' : 'active'),
        isLocked: Boolean(post.isLocked),
        isPinned: Boolean(post.isPinned),
        isNsfw: Boolean(post.isNsfw),
        isSpoiler: Boolean(post.isSpoiler),
        isDistinguished: Boolean(post.isDistinguished),
        flair: post.flair || '',
        edited: Boolean(post.editedAt),
        reportCount: reportCountMap.get(post._id.toString()) || 0,
        removalReason: post.removalReason || '',
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
      };
    });

    const totalPages = Math.max(1, Math.ceil(totalPosts / limit));

    return res.json({
      community: {
        id: community._id.toString(),
        name: community.name,
        title: community.title,
        description: community.description,
        avatar: community.avatar,
        banner: community.banner,
        postFlairs: community.postFlairs || [],
        membersCount: await Membership.countDocuments({ communityId: community._id, isSubscribed: { $ne: false } }),
      },
      posts: formattedPosts,
      sort: sortKey,
      page,
      limit,
      totalPages,
      totalPosts,
      pagination: { page, limit, total: totalPosts, totalPages },
      isModerator,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/communities/:name - Moderator control: update community settings
router.patch('/:name', requireAuth, requireModerator, async (req, res, next) => {
  try {
    const allowedFields = ['title', 'description', 'avatar', 'banner', 'topics'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updated = await Community.findByIdAndUpdate(
      req.community._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    return res.json({ community: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/communities/:name/moderators - List ordered moderators by seniority
router.get('/:name/moderators', async (req, res, next) => {
  try {
    const community = await findCommunityByName(req.params.name);
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const moderators = await getOrderedModerators(community);
    return res.json({ moderators });
  } catch (err) {
    next(err);
  }
});

// POST /api/communities/:name/moderators - Add/promote a moderator (without forcing subscription)
router.post('/:name/moderators', requireAuth, requireModerator, async (req, res, next) => {
  try {
    const { userId, username } = req.body || {};
    let targetUser = null;

    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      targetUser = await User.findById(userId).lean();
    } else if (username) {
      const cleanName = String(username).trim().replace(/^u\//i, '');
      targetUser = await User.findOne({ username: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).lean();
    }

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (await isCommunityModerator(targetUser._id, req.community)) {
      return res.status(409).json({ message: 'User is already a moderator of this community.' });
    }

    const existing = await Membership.findOne({
      communityId: req.community._id,
      userId: targetUser._id,
    }).lean();
    const isActivelyBanned = Boolean(
      existing?.isBanned && (!existing.banExpiresAt || new Date(existing.banExpiresAt) > new Date())
    );
    if (isActivelyBanned) {
      return res.status(400).json({ message: 'Unban this user before adding them as a moderator.' });
    }

    const membership = await Membership.findOneAndUpdate(
      { communityId: req.community._id, userId: targetUser._id },
      {
        $set: { role: 'moderator', moderatorAppointedAt: new Date() },
        $setOnInsert: { isSubscribed: false, joinedAt: new Date() },
      },
      { upsert: true, new: true }
    );

    await ModLog.create({
      communityId: req.community._id,
      moderatorId: req.user._id,
      action: 'add_moderator',
      targetType: 'user',
      targetId: String(targetUser._id),
      targetLabel: `u/${targetUser.username}`,
      reason: 'Added to moderator team',
    });

    return res.status(200).json({
      message: 'Moderator added',
      membership,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/communities/:name/moderators/:userId - Demote a lower-ranked moderator
router.delete(
  '/:name/moderators/:userId',
  requireAuth,
  requireModerator,
  async (req, res, next) => {
    try {
      const { userId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ message: 'Invalid userId' });
      }

      if (String(userId) === String(req.user._id)) {
        return res.status(400).json({ message: 'Use Leave as Moderator to step down.' });
      }

      const [callerRank, targetRank] = await Promise.all([
        getModeratorRank(req.user._id, req.community),
        getModeratorRank(userId, req.community),
      ]);

      if (targetRank === -1) {
        return res.status(404).json({ message: 'Moderator not found' });
      }

      if (callerRank >= targetRank) {
        return res.status(403).json({ message: 'You can only remove moderators ranked below you.' });
      }

      const targetUser = await User.findById(userId).select('username').lean();
      const membership = await Membership.findOneAndUpdate(
        { communityId: req.community._id, userId },
        { $set: { role: 'member', moderatorAppointedAt: null } },
        { new: true }
      );

      if (req.community.createdBy && req.community.createdBy.toString() === userId) {
        await Community.updateOne({ _id: req.community._id }, { $set: { creatorResigned: true } });
      }

      await ModLog.create({
        communityId: req.community._id,
        moderatorId: req.user._id,
        action: 'remove_moderator',
        targetType: 'user',
        targetId: String(userId),
        targetLabel: targetUser ? `u/${targetUser.username}` : String(userId),
        reason: 'Removed from moderator team',
      });

      return res.json({ message: 'Moderator removed', membership });
    } catch (err) {
      next(err);
    }
  }
);

async function handleRemovePost(req, res, next) {
  try {
    const { postId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid postId' });
    }

    const reason = String(req.body?.reason || '').trim();
    const post = await Post.findOneAndUpdate(
      { _id: postId, communityId: req.community._id },
      {
        $set: {
          isRemoved: true,
          status: 'removed',
          removedBy: req.user._id,
          removalReason: reason,
          removedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!post) {
      return res.status(404).json({ message: 'Post not found in this community' });
    }

    await Promise.all([
      Report.updateMany(
        { communityId: req.community._id, targetType: 'post', targetId: post._id, status: 'open' },
        { $set: { status: 'resolved', resolvedBy: req.user._id, resolvedAt: new Date() } }
      ),
      ModLog.create({
        communityId: req.community._id,
        moderatorId: req.user._id,
        action: 'remove_post',
        targetType: 'post',
        targetId: String(post._id),
        targetLabel: post.title,
        reason,
      }),
    ]);

    return res.json({ message: 'Post removed', post });
  } catch (err) {
    next(err);
  }
}

// PATCH / DELETE /api/communities/:name/posts/:postId(/remove)
router.patch(
  '/:name/posts/:postId/remove',
  requireAuth,
  requireModerator,
  handleRemovePost
);
router.delete(
  '/:name/posts/:postId',
  requireAuth,
  requireModerator,
  handleRemovePost
);

// PATCH /api/communities/:name/posts/:postId/restore
router.patch(
  '/:name/posts/:postId/restore',
  requireAuth,
  requireModerator,
  async (req, res, next) => {
    try {
      const { postId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(postId)) {
        return res.status(400).json({ message: 'Invalid postId' });
      }

      const post = await Post.findOneAndUpdate(
        { _id: postId, communityId: req.community._id },
        {
          $set: {
            isRemoved: false,
            status: 'approved',
            removedBy: null,
            removalReason: '',
            removedAt: null,
          },
        },
        { new: true }
      );

      if (!post) {
        return res.status(404).json({ message: 'Post not found in this community' });
      }

      await ModLog.create({
        communityId: req.community._id,
        moderatorId: req.user._id,
        action: 'restore_post',
        targetType: 'post',
        targetId: String(post._id),
        targetLabel: post.title,
      });

      return res.json({ message: 'Post restored', post });
    } catch (err) {
      next(err);
    }
  }
);

async function handleRemoveComment(req, res, next) {
  try {
    const { commentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ message: 'Invalid commentId' });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const post = await Post.findOne({
      _id: comment.postId,
      communityId: req.community._id,
    });
    if (!post) {
      return res
        .status(404)
        .json({ message: 'Comment does not belong to this community' });
    }

    const wasVisible = !comment.isRemoved && !comment.isDeleted;
    comment.isRemoved = true;
    comment.status = 'removed';
    comment.removedBy = req.user._id;
    comment.removalReason = String(req.body?.reason || '').trim();
    comment.removedAt = new Date();
    await comment.save();

    const sideEffects = [
      Report.updateMany(
        { communityId: req.community._id, targetType: 'comment', targetId: comment._id, status: 'open' },
        { $set: { status: 'resolved', resolvedBy: req.user._id, resolvedAt: new Date() } }
      ),
      ModLog.create({
        communityId: req.community._id,
        moderatorId: req.user._id,
        action: 'remove_comment',
        targetType: 'comment',
        targetId: String(comment._id),
        targetLabel: (comment.content || '').slice(0, 60),
        reason: comment.removalReason,
      }),
    ];

    if (wasVisible && !comment.parentCommentId && post.commentsCount > 0) {
      sideEffects.push(
        Post.updateOne(
          { _id: post._id, commentsCount: { $gt: 0 } },
          { $inc: { commentsCount: -1 } }
        )
      );
    }

    await Promise.all(sideEffects);

    return res.json({ message: 'Comment removed', comment });
  } catch (err) {
    next(err);
  }
}

// PATCH / DELETE /api/communities/:name/comments/:commentId(/remove)
router.patch(
  '/:name/comments/:commentId/remove',
  requireAuth,
  requireModerator,
  handleRemoveComment
);
router.delete(
  '/:name/comments/:commentId',
  requireAuth,
  requireModerator,
  handleRemoveComment
);

module.exports = router;
