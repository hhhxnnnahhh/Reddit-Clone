const { Post } = require('../models/Post');
const { Membership } = require('../models/Membership');

// Saved on the post so we know which posts were hidden because of a ban
const BAN_REASON = 'Author banned from community';

// When a moderator bans someone, their posts in that community disappear for everyone
async function hidePostsOfBannedUser(communityId, userId, moderatorId) {
  await Post.updateMany(
    { communityId, authorId: userId, isRemoved: { $ne: true }, status: { $in: ['active', 'approved'] } },
    {
      $set: {
        isRemoved: true,
        status: 'removed',
        removedBy: moderatorId,
        removalReason: BAN_REASON,
        removedAt: new Date(),
      },
    }
  );
}

// When the ban ends, only the posts hidden by the ban come back
async function restorePostsOfUnbannedUser(communityId, userId) {
  await Post.updateMany(
    { communityId, authorId: userId, removalReason: BAN_REASON },
    {
      $set: {
        isRemoved: false,
        status: 'active',
        removedBy: null,
        removalReason: '',
        removedAt: null,
      },
    }
  );
}

// Temporary bans end by themselves, so check for finished bans now and then
async function endExpiredBans() {
  const finishedBans = await Membership.find({
    isBanned: true,
    banType: 'temporary',
    banExpiresAt: { $lte: new Date() },
  });

  for (const membership of finishedBans) {
    membership.isBanned = false;
    membership.banType = null;
    membership.banExpiresAt = null;
    membership.banReason = '';
    await membership.save();

    await restorePostsOfUnbannedUser(membership.communityId, membership.userId);
  }
}

function startBanCheck() {
  const run = () => endExpiredBans().catch((err) => console.error('Ban check failed:', err.message));

  run();
  setInterval(run, 5 * 60 * 1000).unref();
}

module.exports = {
  hidePostsOfBannedUser,
  restorePostsOfUnbannedUser,
  endExpiredBans,
  startBanCheck,
};
