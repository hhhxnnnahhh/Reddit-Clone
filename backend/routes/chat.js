const { Router } = require('express');
const { isObjectIdOrHexString } = require('mongoose');
const { Message } = require('../models/Message');
const { User } = require('../models/User');
const { requireAuth } = require('../middleware/requireAuth');

const THREAD_PAGE_SIZE = 50;
const router = Router();
router.use(requireAuth);

function publicMessage({ _id, authorId, recipientId, text, createdAt }) {
  return { id: _id.toString(), authorId: authorId.toString(), recipientId: recipientId.toString(), text, createdAt };
}

router.get('/', async (req, res) => {
  const me = req.user._id;
  const [users, lastMessages] = await Promise.all([
    User.find({ _id: { $ne: me } }).select('username').sort({ username: 1 }).lean(),
    Message.aggregate([
      { $match: { $or: [{ authorId: me }, { recipientId: me }] } },
      { $sort: { _id: -1 } },
      { $group: {
        _id: { $cond: [{ $eq: ['$authorId', me] }, '$recipientId', '$authorId'] },
        message: { $first: '$$ROOT' },
      } },
      { $sort: { 'message._id': -1 } },
    ]),
  ]);
  const recipients = users.map(({ _id, username }) => ({ id: _id.toString(), username }));
  const byId = new Map(recipients.map((recipient) => [recipient.id, recipient]));
  const recent = lastMessages.flatMap(({ _id, message }) => {
    const recipient = byId.get(_id.toString());
    return recipient ? [{ recipient, lastMessage: publicMessage(message) }] : [];
  });
  return res.json({ recipients, recent });
});

router.param('recipientId', async (req, res, next, id) => {
  if (!isObjectIdOrHexString(id) || id.toLowerCase() === req.user._id.toString()) {
    return res.status(400).json({ message: 'Choose another registered account.' });
  }
  const recipient = await User.findById(id).select('username').lean();
  if (!recipient) return res.status(404).json({ message: 'Chat recipient not found.' });
  req.chatRecipient = recipient;
  return next();
});

router.get('/:recipientId', async (req, res) => {
  const me = req.user._id;
  const other = req.chatRecipient._id;
  const { before } = req.query;
  if (before !== undefined && !isObjectIdOrHexString(before)) {
    return res.status(400).json({ message: 'Invalid message cursor.' });
  }
  const messages = await Message.find({
    $or: [{ authorId: me, recipientId: other }, { authorId: other, recipientId: me }],
    ...(before && { _id: { $lt: before } }),
  }).sort({ _id: -1 }).limit(THREAD_PAGE_SIZE + 1).lean();
  const hasOlder = messages.length > THREAD_PAGE_SIZE;
  const page = messages.slice(0, THREAD_PAGE_SIZE).reverse();
  return res.json({
    messages: page.map(publicMessage),
    nextBefore: hasOlder ? page[0]._id.toString() : null,
  });
});

router.post('/:recipientId', async (req, res) => {
  const { text, clientId } = req.body ?? {};
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed || trimmed.length > 1000 || typeof clientId !== 'string' || !/^[a-z0-9-]{12,80}$/i.test(clientId)) {
    return res.status(400).json({ message: 'Enter a message up to 1,000 characters.' });
  }
  const authorId = req.user._id;
  const recipientId = req.chatRecipient._id;
  await Message.init();
  try {
    const message = await Message.create({ authorId, recipientId, text: trimmed, clientId });
    return res.status(201).json({ message: publicMessage(message) });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const message = await Message.findOne({ authorId, clientId }).lean();
    if (message?.recipientId.equals(recipientId) && message.text === trimmed) {
      return res.json({ message: publicMessage(message) });
    }
    return res.status(409).json({ message: 'This request already belongs to another message.' });
  }
});

module.exports = router;
