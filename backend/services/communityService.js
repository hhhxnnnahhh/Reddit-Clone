const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function communityResults(filter, userId) {
  const communities = await Community.find(filter).sort({ name: 1 }).lean();
  if (!communities.length) return [];
  const ids = communities.map(({ _id }) => _id);
  const [counts, memberships] = await Promise.all([
    Membership.aggregate([
      { $match: { communityId: { $in: ids } } },
      { $group: { _id: '$communityId', count: { $sum: 1 } } },
    ]),
    userId ? Membership.find({ userId, communityId: { $in: ids } }).lean() : [],
  ]);
  const countById = new Map(counts.map(({ _id, count }) => [String(_id), count]));
  const membershipById = new Map(memberships.map((entry) => [String(entry.communityId), entry]));

  return communities.map((community) => {
    const id = String(community._id);
    const membership = membershipById.get(id);
    const membersCount = countById.get(id) ?? 0;
    return {
      ...community,
      id,
      membersCount,
      members: membersCount,
      joined: Boolean(membership),
      favorite: membership?.favorite ?? false,
      joinedAt: membership?.joinedAt,
      role: membership?.role,
      isModerator: Boolean(userId && (String(community.createdBy) === String(userId) || membership?.role === 'moderator')),
    };
  });
}

async function searchCommunities(query, userId) {
  const term = query.trim().replace(/^r\//i, '');
  if (!term) return [];
  const pattern = new RegExp(escapeRegex(term), 'i');
  return communityResults({ $or: [{ name: pattern }, { title: pattern }, { description: pattern }] }, userId);
}

async function joinedCommunities(userId) {
  const ids = await Membership.distinct('communityId', { userId });
  const communities = await communityResults({ _id: { $in: ids } }, userId);
  return communities.filter(({ joined }) => joined);
}

module.exports = { communityResults, escapeRegex, joinedCommunities, searchCommunities };
