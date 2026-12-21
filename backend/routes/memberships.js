const express = require('express');
const mongoose = require('mongoose');
const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { requireAuth } = require('../middleware/requireAuth');
const { communityResults, joinedCommunities } = require('../services/communityService');

const router = express.Router();
router.use(requireAuth);

// A ban or mute counts until it expires (no end date means forever)
function isActive(flag, expiresAt) {
  return Boolean(flag) && (!expiresAt || new Date(expiresAt) > new Date());
}

async function updateMembership(req, res, join) {
  const { communityId } = req.body ?? {};
  if (!mongoose.isObjectIdOrHexString(communityId)) {
    return res.status(400).json({ message: 'Invalid communityId.' });
  }
  if (!await Community.exists({ _id: communityId })) {
    return res.status(404).json({ message: 'Community not found.' });
  }
  const filter = { communityId, userId: req.user._id };
  if (join) {
    await Membership.init();
    try {
      await Membership.updateOne(filter, { $setOnInsert: { role: 'member' } }, { upsert: true });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  } else {
    // Leaving deletes the membership, and the ban or mute with it, so it is blocked while one is active
    const membership = await Membership.findOne(filter).lean();
    if (isActive(membership?.isBanned, membership?.banExpiresAt) || isActive(membership?.isMuted, membership?.muteExpiresAt)) {
      return res.status(403).json({ message: 'You cannot leave this community while you are banned or muted in it.' });
    }
    await Membership.deleteOne(filter);
  }
  const [community] = await communityResults({ _id: communityId }, req.user._id);
  res.status(join ? 201 : 200).json(community);
}

router.post('/join', (req, res) => updateMembership(req, res, true));
router.post('/unjoin', (req, res) => updateMembership(req, res, false));

router.get('/check', async (req, res) => {
  const { communityId } = req.query;
  if (!mongoose.isObjectIdOrHexString(communityId)) {
    return res.status(400).json({ message: 'Invalid communityId.' });
  }
  const membership = await Membership.findOne({ communityId, userId: req.user._id }).lean();
  res.json({ isMember: Boolean(membership), isFavorite: membership?.favorite ?? false });
});

router.get('/joined', async (req, res) => res.json(await joinedCommunities(req.user._id)));

router.post('/favorite/:communityId', async (req, res) => {
  const { communityId } = req.params;
  if (!mongoose.isObjectIdOrHexString(communityId)) {
    return res.status(400).json({ message: 'Invalid communityId.' });
  }
  const membership = await Membership.findOneAndUpdate(
    { communityId, userId: req.user._id },
    [{ $set: { favorite: { $not: [{ $ifNull: ['$favorite', false] }] } } }],
    { updatePipeline: true, returnDocument: 'after' },
  );
  if (!membership) return res.status(404).json({ message: 'Membership not found.' });
  res.json({ favorite: membership.favorite });
});

module.exports = router;
