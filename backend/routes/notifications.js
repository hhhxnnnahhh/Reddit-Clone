const express = require('express');
const mongoose = require('mongoose');
const { Post } = require('../models/Post');
const { Vote } = require('../models/Vote');
const { Comment } = require('../models/Comment');
const { Message } = require('../models/Message');
const { Notification } = require('../models/Notification');
const { requireAuth } = require('../middleware/requireAuth');

const router = express.Router();

// Every route in this file needs a logged-in user.
router.use(requireAuth);

// A notification is read if the user opened it, or if it is older than "Mark all as read".
function isRead(user, id, date) {
  if (user.readNotificationIds.includes(id)) return true;
  return Boolean(user.notificationsReadAt && date <= user.notificationsReadAt);
}

// GET /api/notifications
// We do not save notifications in their own collection. We build them from the real
// votes and comments in the database: upvotes on my posts, comments on my posts, replies to my comments.
router.get('/', async (req, res, next) => {
  try {
    const me = req.user._id;

    const myPosts = await Post.find({ authorId: me, isRemoved: false }).select('title communityName').lean();
    const myPostIds = myPosts.map((post) => post._id);
    const myCommentIds = await Comment.find({ authorId: me }).distinct('_id');

    const [upvotes, comments, replies, messages, modNotifications] = await Promise.all([
      Vote.find({ postId: { $in: myPostIds }, userId: { $ne: me }, value: 1 })
        .populate('userId', 'username')
        .lean(),
      Comment.find({ postId: { $in: myPostIds }, authorId: { $ne: me }, parentCommentId: null, isDeleted: false, isRemoved: false })
        .populate('authorId', 'username')
        .lean(),
      Comment.find({ parentCommentId: { $in: myCommentIds }, authorId: { $ne: me }, isDeleted: false, isRemoved: false })
        .populate('authorId', 'username')
        .lean(),
      Message.find({ recipientId: me }).select('authorId createdAt')
        .sort({ _id: -1 }).limit(50).populate('authorId', 'username').lean(),
      Notification.find({ recipientId: me }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    // Find a post by id quickly, so each notification can show the post title and community.
    const postsById = {};
    for (const post of myPosts) postsById[post._id.toString()] = post;

    const notifications = [];

    for (const vote of upvotes) {
      const post = postsById[vote.postId.toString()];
      notifications.push({
        id: `upvote-${vote._id}`,
        type: 'upvote',
        text: `u/${vote.userId?.username ?? 'someone'} upvoted your post "${post.title}"`,
        community: `r/${post.communityName}`,
        link: `/post/${vote.postId}`,
        createdAt: vote.updatedAt,
      });
    }

    for (const comment of comments) {
      const post = postsById[comment.postId.toString()];
      notifications.push({
        id: `comment-${comment._id}`,
        type: 'comment',
        text: `u/${comment.authorId?.username ?? 'someone'} commented on your post "${post.title}"`,
        community: `r/${post.communityName}`,
        link: `/post/${comment.postId}`,
        createdAt: comment.createdAt,
      });
    }

    for (const reply of replies) {
      notifications.push({
        id: `reply-${reply._id}`,
        type: 'reply',
        text: `u/${reply.authorId?.username ?? 'someone'} replied to your comment`,
        community: '',
        link: `/post/${reply.postId}`,
        createdAt: reply.createdAt,
      });
    }

    for (const message of messages) {
      const sender = message.authorId?.username;
      if (!sender) continue;
      notifications.push({
        id: `message-${message._id}`,
        type: 'message',
        text: `New message from u/${sender}`,
        community: '',
        link: `/chat?with=${encodeURIComponent(sender)}`,
        createdAt: message.createdAt,
      });
    }

    for (const n of modNotifications) {
      notifications.push({
        id: `mod-${n._id}`,
        dbId: String(n._id),
        type: n.type,
        text: n.message,
        community: n.communityName ? `r/${n.communityName}` : '',
        reportReason: n.reportReason || '',
        link: n.link,
        createdAt: n.createdAt,
        _docRead: Boolean(n.read),
      });
    }

    // Newest first, and only the latest 50.
    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const latest = notifications.slice(0, 50).map((item) => ({
      ...item,
      read: Boolean(item._docRead) || isRead(req.user, item.id, new Date(item.createdAt)),
    }));

    res.json({ notifications: latest });
  } catch (err) {
    next(err);
  }
});

// POST /api/notifications/read-all
router.post('/read-all', async (req, res, next) => {
  try {
    req.user.notificationsReadAt = new Date();
    req.user.readNotificationIds = [];
    await Promise.all([
      req.user.save(),
      Notification.updateMany({ recipientId: req.user._id, read: false }, { $set: { read: true } }),
    ]);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
});

// POST /api/notifications/:id/read
router.post('/:id/read', async (req, res, next) => {
  try {
    const { id } = req.params;
    const dbId = id.slice(4);
    if (id.startsWith('mod-') && mongoose.isObjectIdOrHexString(dbId)) {
      await Notification.updateOne({ _id: dbId, recipientId: req.user._id }, { $set: { read: true } });
    }
    if (!req.user.readNotificationIds.includes(id)) {
      req.user.readNotificationIds.push(id);
      await req.user.save();
    }
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
