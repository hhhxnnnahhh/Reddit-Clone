
const express = require('express');
const mongoose = require('mongoose');
const { Comment } = require('../models/Comment');
const { Post } = require('../models/Post');
const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { requireAuth, optionalAuth } = require('../middleware/requireAuth');
const { isCommunityModerator } = require('../middleware/requireModerator');
const { CommentVote } = require('../models/CommentVote');

const router = express.Router();

// GET /api/comments/post/:postId
router.get('/post/:postId', optionalAuth, async (req, res, next) => {
  try {
    const { postId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid postId' });
    }

    const post = await Post.findById(postId).lean();

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const community = req.user
      ? await Community.findById(post.communityId ?? post.community).lean()
      : null;
    const isMod = req.user && community
      ? await isCommunityModerator(req.user._id, community)
      : false;
    const isAuthor = req.user && String(post.authorId ?? post.author ?? '') === String(req.user._id);
    if ((post.isRemoved || ['pending', 'removed', 'spam'].includes(post.status)) && !isAuthor && !isMod) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comments = await Comment.find({ postId })
      .sort({ createdAt: 1 })
      .populate('authorId', 'username displayName avatarUrl')
      .lean();

    const commentIds = comments.map((comment) => comment._id);

    const [voteScores, userVotes] = await Promise.all([
      CommentVote.aggregate([
        { $match: { commentId: { $in: commentIds } } },
        {
          $group: {
            _id: '$commentId',
            score: { $sum: '$value' },
          },
        },
      ]),
      req.user
        ? CommentVote.find({
          commentId: { $in: commentIds },
          userId: req.user._id,
        }).lean()
        : [],
    ]);

    const scoreMap = new Map(
      voteScores.map((vote) => [vote._id.toString(), vote.score])
    );

    const userVoteMap = new Map(
      userVotes.map((vote) => [vote.commentId.toString(), vote.value])
    );

    res.json(
      comments.map((comment) => {
        if (comment.isRemoved && !isMod) {
          return {
            ...comment,
            authorId: null,
            isDistinguished: false,
            content: '[removed by moderator]',
            score: scoreMap.get(comment._id.toString()) || 0,
            userVote: userVoteMap.get(comment._id.toString()) || 0,
          };
        }
        return {
          ...comment,
          isDistinguished: Boolean(comment.isDistinguished),
          score: scoreMap.get(comment._id.toString()) || 0,
          userVote: userVoteMap.get(comment._id.toString()) || 0,
        };
      })
    );
  } catch (err) {
    next(err);
  }
});

// POST /api/comments/:commentId/vote
router.post('/:commentId/vote', requireAuth, async (req, res, next) => {
  try {
    const { commentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ message: 'Invalid commentId' });
    }

    const value = Number(req.body?.value);

    if (![1, -1, 0].includes(value)) {
      return res.status(400).json({
        message: 'Vote value must be 1, -1, or 0',
      });
    }

    const comment = await Comment.findOne({
      _id: commentId,
      isDeleted: false,
      isRemoved: false,
    });

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const existing = await CommentVote.findOne({
      userId: req.user._id,
      commentId: comment._id,
    });

    if (value === 0) {
      if (existing) {
        await CommentVote.deleteOne({ _id: existing._id });
      }
    } else {
      await CommentVote.findOneAndUpdate(
        { userId: req.user._id, commentId: comment._id },
        { $set: { value } },
        { upsert: true, new: true }
      );
    }

    const votes = await CommentVote.find({
      commentId: comment._id,
    }).lean();

    const score = votes.reduce((total, vote) => total + vote.value, 0);

    res.json({
      commentId: comment._id.toString(),
      score,
      userVote: value,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/comments/post/:postId
router.post('/post/:postId', requireAuth, async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { content, parentCommentId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid postId' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment content is required' });
    }

    const post = await Post.findOne({
      _id: postId,
      isRemoved: { $ne: true },
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.isLocked) {
      const comm = await Community.findById(post.communityId ?? post.community).lean();
      const isMod = comm ? await isCommunityModerator(req.user._id, comm) : false;
      if (!isMod) {
        return res.status(403).json({ message: 'Comments are locked on this post.' });
      }
    }

    const membership = await Membership.findOne({ communityId: post.communityId ?? post.community, userId: req.user._id }).lean();
    if (membership?.isBanned && (!membership.banExpiresAt || new Date(membership.banExpiresAt) > new Date())) {
      return res.status(403).json({ message: 'You are banned from commenting in this community.' });
    }
    if (membership?.isMuted && (membership.muteType === 'permanent' || !membership.muteExpiresAt || new Date(membership.muteExpiresAt) > new Date())) {
      return res.status(403).json({ message: 'You are muted in this community.' });
    }

    if (parentCommentId) {
      if (!mongoose.Types.ObjectId.isValid(parentCommentId)) {
        return res.status(400).json({ message: 'Invalid parentCommentId' });
      }

      const parentComment = await Comment.findOne({
        _id: parentCommentId,
        postId,
        isDeleted: false,
        isRemoved: false,
      });

      if (!parentComment) {
        return res.status(404).json({ message: 'Parent comment not found' });
      }
    }

    const comment = await Comment.create({
      postId,
      authorId: req.user._id,
      parentCommentId: parentCommentId || null,
      content: content.trim(),
    });

    if (!parentCommentId) {
      await Post.findByIdAndUpdate(postId, {
        $inc: { commentsCount: 1 },
      });
    }

    await comment.populate('authorId', 'username displayName avatarUrl');

    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/comments/:commentId
router.delete('/:commentId', requireAuth, async (req, res, next) => {
  try {
    const { commentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ message: 'Invalid commentId' });
    }

    const comment = await Comment.findById(commentId);

    if (!comment || comment.isDeleted || comment.isRemoved) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Only the comment author can delete it
    if (comment.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Not authorized to delete this comment',
      });
    }

    comment.isDeleted = true;
    comment.content = '[deleted]';

    await comment.save();

    // Update the post's comment count
    // Only top-level comments affect the post's comment count
    if (!comment.parentCommentId) {
      await Post.updateOne(
        { _id: comment.postId, commentsCount: { $gt: 0 } },
        { $inc: { commentsCount: -1 } }
      );
    }

    res.json({ message: 'Comment deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/comments/:commentId
router.patch('/:commentId', requireAuth, async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ message: 'Invalid commentId' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment content is required' });
    }

    const comment = await Comment.findById(commentId);

    if (!comment || comment.isDeleted || comment.isRemoved) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Only the comment author can edit it
    if (comment.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Not authorized to edit this comment',
      });
    }

    const parentPost = await Post.findById(comment.postId).select('communityId community').lean();
    if (parentPost) {
      const commId = parentPost.communityId ?? parentPost.community;
      const membership = commId ? await Membership.findOne({ communityId: commId, userId: req.user._id }).lean() : null;
      if (membership?.isBanned && (!membership.banExpiresAt || new Date(membership.banExpiresAt) > new Date())) {
        return res.status(403).json({ message: 'You are banned from editing comments in this community.' });
      }
    }

    comment.content = content.trim();
    comment.editedAt = new Date();
    await comment.save();

    await comment.populate('authorId', 'username displayName avatarUrl');

    res.json(comment);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
