const express = require('express');
const mongoose = require('mongoose');
const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { requireAuth } = require('../middleware/requireAuth');
const { communityResults, joinedCommunities } = require('../services/communityService');

const router = express.Router();
router.use(requireAuth);

function hasIndependentState(m) {
  if (!m) return false;
  return Boolean(
    m.role === 'moderator' ||
    m.isBanned ||
    m.isMuted ||
    m.isApprovedContributor ||
    m.userFlair ||
    (m.warningsCount || 0) > 0
  );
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
      await Membership.updateOne(
        filter,
        {
          $set: { isSubscribed: true },
          $setOnInsert: { role: 'member', joinedAt: new Date() },
        },
        { upsert: true }
      );
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  } else {
    // Only unsubscribe: preserve moderator role, bans, mutes, approved status, flairs, and warnings
    const membership = await Membership.findOne(filter).lean();
    if (membership) {
      if (hasIndependentState(membership)) {
        await Membership.updateOne(filter, { $set: { isSubscribed: false, favorite: false } });
      } else {
        await Membership.deleteOne(filter);
      }
    }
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
  const isMember = Boolean(membership && membership.isSubscribed !== false);
  res.json({ isMember, isFavorite: isMember ? (membership?.favorite ?? false) : false });
});

router.get('/joined', async (req, res) => res.json(await joinedCommunities(req.user._id)));

router.post('/favorite/:communityId', async (req, res) => {
  const { communityId } = req.params;
  if (!mongoose.isObjectIdOrHexString(communityId)) {
    return res.status(400).json({ message: 'Invalid communityId.' });
  }
  const membership = await Membership.findOneAndUpdate(
    { communityId, userId: req.user._id, isSubscribed: { $ne: false } },
    [{ $set: { favorite: { $not: [{ $ifNull: ['$favorite', false] }] } } }],
    { updatePipeline: true, returnDocument: 'after' },
  );
  if (!membership) return res.status(404).json({ message: 'Membership not found.' });
  res.json({ favorite: membership.favorite });
});

module.exports = router;
