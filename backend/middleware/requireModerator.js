const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { User } = require('../models/User');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findCommunityByName(name) {
  if (!name) return null;
  return Community.findOne({ name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') });
}

async function isCommunityModerator(userId, community) {
  if (!userId || !community) return false;
  const membership = await Membership.findOne({
    communityId: community._id,
    userId,
    role: 'moderator',
  }).lean();
  if (membership) return true;
  if (
    !community.creatorResigned &&
    community.createdBy &&
    community.createdBy.toString() === userId.toString()
  ) {
    return true;
  }
  return false;
}

/**
 * Returns the community's active moderators ordered by seniority (rank 0 = Top Moderator).
 * Respects creatorResigned so a resigned creator is excluded until re-appointed.
 */
async function getOrderedModerators(community) {
  if (!community) return [];

  const memberships = await Membership.find({
    communityId: community._id,
    role: 'moderator',
  })
    .populate('userId', 'username displayName avatarUrl')
    .lean();

  const entries = memberships
    .filter((m) => m.userId)
    .map((m) => {
      const id = m.userId._id.toString();
      const isCreator = Boolean(community.createdBy && id === community.createdBy.toString());
      const appointedAt = m.moderatorAppointedAt || m.joinedAt || community.createdAt || new Date(0);
      return {
        id,
        username: m.userId.username,
        displayName: m.userId.displayName || m.userId.username,
        avatarUrl: m.userId.avatarUrl || null,
        role: isCreator && !community.creatorResigned ? 'creator' : 'moderator',
        isCreator,
        isSubscribed: m.isSubscribed !== false,
        appointedAt: new Date(appointedAt).toISOString(),
        _sortTime: new Date(appointedAt).getTime(),
        _isOriginalCreator: isCreator && !community.creatorResigned && !m.moderatorAppointedAt,
      };
    });

  // Fallback for legacy communities where the active creator has no Membership document
  if (
    !community.creatorResigned &&
    community.createdBy &&
    !entries.some((m) => m.id === community.createdBy.toString())
  ) {
    const creator = await User.findById(
      community.createdBy,
      'username displayName avatarUrl'
    ).lean();
    if (creator) {
      const appointedAt = community.createdAt || new Date(0);
      entries.push({
        id: creator._id.toString(),
        username: creator.username,
        displayName: creator.displayName || creator.username,
        avatarUrl: creator.avatarUrl || null,
        role: 'creator',
        isCreator: true,
        isSubscribed: false,
        appointedAt: new Date(appointedAt).toISOString(),
        _sortTime: new Date(appointedAt).getTime(),
        _isOriginalCreator: true,
      });
    }
  }

  entries.sort((a, b) => {
    if (a._isOriginalCreator !== b._isOriginalCreator) {
      return a._isOriginalCreator ? -1 : 1;
    }
    if (a._sortTime !== b._sortTime) {
      return a._sortTime - b._sortTime;
    }
    return a.id.localeCompare(b.id);
  });

  return entries.map(({ _sortTime, _isOriginalCreator, ...mod }, index) => ({
    ...mod,
    rank: index,
    isTopMod: index === 0,
  }));
}

async function getModeratorRank(userId, community) {
  if (!userId || !community) return -1;
  const mods = await getOrderedModerators(community);
  const found = mods.find((m) => m.id === userId.toString());
  return found ? found.rank : -1;
}

/**
 * Runs after requireAuth. Verifies the current user is an active moderator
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

module.exports = {
  requireModerator,
  findCommunityByName,
  isCommunityModerator,
  getOrderedModerators,
  getModeratorRank,
};
