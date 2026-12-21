const { Community } = require('../models/Community');
const { Membership } = require('../models/Membership');
const { Report } = require('../models/Report');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function communityResults(filter, userId) {
  const communities = await Community.find(filter).sort({ name: 1 }).lean();
  if (!communities.length) return [];
  const ids = communities.map(({ _id }) => _id);
  const [counts, memberships] = await Promise.all([
    Membership.aggregate([
      { $match: { communityId: { $in: ids }, isSubscribed: { $ne: false } } },
      { $group: { _id: '$communityId', count: { $sum: 1 } } },
    ]),
    userId ? Membership.find({ userId, communityId: { $in: ids } }).lean() : [],
  ]);
  const countById = new Map(counts.map(({ _id, count }) => [String(_id), count]));
  const membershipById = new Map(memberships.map((entry) => [String(entry.communityId), entry]));

  const modCommunityIds = userId
    ? communities
        .filter((c) => {
          const m = membershipById.get(String(c._id));
          return (!c.creatorResigned && String(c.createdBy) === String(userId)) || m?.role === 'moderator';
        })
        .map((c) => c._id)
    : [];

  const reportCounts = modCommunityIds.length
    ? await Report.aggregate([
        { $match: { communityId: { $in: modCommunityIds }, status: 'open' } },
        { $group: { _id: '$communityId', count: { $sum: 1 } } },
      ])
    : [];
  const reportCountById = new Map(reportCounts.map(({ _id, count }) => [String(_id), count]));

  return communities.map((community) => {
    const id = String(community._id);
    const membership = membershipById.get(id);
    const membersCount = countById.get(id) ?? 0;
    const joined = Boolean(membership && membership.isSubscribed !== false);
    const isModerator = Boolean(
      userId && (membership?.role === 'moderator' || (!community.creatorResigned && String(community.createdBy) === String(userId)))
    );
    return {
      ...community,
      id,
      membersCount,
      members: membersCount,
      joined,
      favorite: joined ? (membership?.favorite ?? false) : false,
      joinedAt: membership?.joinedAt,
      role: isModerator ? 'moderator' : (joined ? membership?.role : undefined),
      isModerator,
      openReportsCount: isModerator ? (reportCountById.get(id) ?? 0) : 0,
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
  const ids = await Membership.distinct('communityId', { userId, isSubscribed: { $ne: false } });
  const communities = await communityResults({ _id: { $in: ids } }, userId);
  return communities.filter(({ joined }) => joined);
}

module.exports = { communityResults, escapeRegex, joinedCommunities, searchCommunities };
