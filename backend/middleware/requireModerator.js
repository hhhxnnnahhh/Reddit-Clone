const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findCommunityByName(name) {
  if (!name) return null;
  return Community.findOne({ name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') });
}

async function isCommunityModerator(userId, community) {
  if (!userId || !community) return false;
  if (community.createdBy && community.createdBy.toString() === userId.toString()) {
    return true;
  }
  const membership = await Membership.findOne({
    communityId: community._id,
    userId,
    role: 'moderator',
  }).lean();
  return Boolean(membership);
}

/**
 * Runs after requireAuth. Verifies the current user is a moderator (or creator)
 * of the community specified by req.params.name and attaches req.community.
 */
async function requireModerator(req, res, next) {
  try {
    const community = await findCommunityByName(req.params.name);
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const allowed = await isCommunityModerator(req.user._id, community);
    if (!allowed) {
      return res.status(403).json({ message: 'Moderator access required' });
    }

    req.community = community;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireModerator, findCommunityByName, isCommunityModerator };
