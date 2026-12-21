const express = require('express');
const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { requireAuth, optionalAuth } = require('../middleware/requireAuth');
const { communityResults, escapeRegex, joinedCommunities } = require('../services/communityService');

const router = express.Router();

async function list(req, res) {
  const { topic } = req.query;
  const filter = typeof topic === 'string' && topic !== 'All' ? { topics: topic } : {};
  res.json(await communityResults(filter, req.user?._id));
}

async function listJoined(req, res) {
  res.json(await joinedCommunities(req.user._id));
}

router.get('/', optionalAuth, list);
router.get('/filter', optionalAuth, list);
router.get('/joined', requireAuth, listJoined);
router.get('/with-favorites', requireAuth, listJoined);

router.get('/:name', optionalAuth, async (req, res) => {
  const name = new RegExp(`^${escapeRegex(req.params.name)}$`, 'i');
  const [community] = await communityResults({ name }, req.user?._id);
  if (!community) return res.status(404).json({ message: 'Community not found.' });
  res.json(community);
});

router.post('/', requireAuth, async (req, res) => {
  const { name, description, avatar, banner, title, topics = [] } = req.body ?? {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!/^[A-Za-z0-9_]{3,21}$/.test(cleanName)) {
    return res.status(400).json({ message: 'Use 3 to 21 letters, numbers, or underscores for the community name.' });
  }
  if (typeof description !== 'string' || !description.trim()) {
    return res.status(400).json({ message: 'Enter a community description.' });
  }
  if (!Array.isArray(topics) || topics.length > 3 || topics.some((topic) => typeof topic !== 'string')) {
    return res.status(400).json({ message: 'Choose up to three topics.' });
  }
  if ([title, avatar, banner].some((value) => value != null && typeof value !== 'string')) {
    return res.status(400).json({ message: 'Invalid title or image.' });
  }
  await Promise.all([Community.init(), Membership.init()]);
  const duplicate = { message: 'That community name is already taken.' };
  if (await Community.exists({ name: new RegExp(`^${cleanName}$`, 'i') })) {
    return res.status(409).json(duplicate);
  }

  let community;
  try {
    community = await Community.create({
      name: cleanName.toLowerCase(),
      title: title?.trim() || cleanName,
      description: description.trim(),
      avatar: avatar || '',
      banner: banner || '',
      topics: [...new Set(topics)],
      createdBy: req.user._id,
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json(duplicate);
    throw err;
  }
  try {
    await Membership.create({
      communityId: community._id,
      userId: req.user._id,
      role: 'moderator',
      isSubscribed: true,
      moderatorAppointedAt: new Date(),
    });
  } catch (err) {
    await Community.deleteOne({ _id: community._id });
    throw err;
  }
  const [result] = await communityResults({ _id: community._id }, req.user._id);
  res.status(201).json(result);
});

module.exports = router;
