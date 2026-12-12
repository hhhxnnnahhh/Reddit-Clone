const { Router } = require('express');
const { isObjectIdOrHexString } = require('mongoose');
const { Community } = require('../models/Community');
const { CustomFeed } = require('../models/CustomFeed');
const { requireAuth } = require('../middleware/requireAuth');

const router = Router();
router.use(requireAuth);

function publicFeed({ _id, name, communityIds }) {
  return { id: _id.toString(), name, communityIds: communityIds.map(String) };
}

router.get('/', async (req, res) => {
  const feeds = await CustomFeed.find({ userId: req.user._id }).sort({ name: 1, _id: 1 }).lean();
  return res.json({ feeds: feeds.map(publicFeed) });
});

router.param('feedId', (req, res, next, id) => {
  if (!isObjectIdOrHexString(id)) return res.status(400).json({ message: 'Invalid feed ID.' });
  return next();
});

async function saveFeed(req, res) {
  const { name, communityIds } = req.body ?? {};
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed || trimmed.length > 50) return res.status(400).json({ message: 'Enter a feed name up to 50 characters.' });
  if (!Array.isArray(communityIds) || !communityIds.length || communityIds.length > 50 ||
      communityIds.some((id) => !isObjectIdOrHexString(id))) {
    return res.status(400).json({ message: 'Choose between 1 and 50 communities.' });
  }
  const ids = [...new Set(communityIds.map((id) => id.toLowerCase()))];
  if (await Community.countDocuments({ _id: { $in: ids } }) !== ids.length) {
    return res.status(400).json({ message: 'One or more selected communities are unavailable.' });
  }
  const userId = req.user._id;
  const fields = { name: trimmed, communityIds: ids };
  const feed = req.params.feedId
    ? await CustomFeed.findOneAndUpdate({ _id: req.params.feedId, userId }, { $set: fields }, { returnDocument: 'after' }).lean()
    : await CustomFeed.create({ userId, ...fields });
  if (!feed) return res.status(404).json({ message: 'Feed not found.' });
  return res.status(req.params.feedId ? 200 : 201).json({ feed: publicFeed(feed) });
}

router.post('/', saveFeed);
router.patch('/:feedId', saveFeed);
router.delete('/:feedId', async (req, res) => {
  const { deletedCount } = await CustomFeed.deleteOne({ _id: req.params.feedId, userId: req.user._id });
  if (!deletedCount) return res.status(404).json({ message: 'Feed not found.' });
  return res.sendStatus(204);
});

module.exports = router;
