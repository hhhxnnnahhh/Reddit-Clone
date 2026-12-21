const { Post } = require('../models/Post');
const { Membership } = require('../models/Membership');

// Saved on the post so legacy ban-hidden posts can still be restored when needed
const BAN_REASON = 'Author banned from community';

// Legacy helper preserved for compatibility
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

// Legacy helper preserved for compatibility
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

// Expire finished temporary bans and temporary mutes without deleting/restoring past posts (Reddit parity)
async function endExpiredBans() {
  const now = new Date();
  await Promise.all([
    Membership.updateMany(
      {
        isBanned: true,
        banType: 'temporary',
        banExpiresAt: { $lte: now },
      },
      {
        $set: {
          isBanned: false,
          banType: null,
          banExpiresAt: null,
          banReason: '',
        },
      }
    ),
    Membership.updateMany(
      {
        isMuted: true,
        muteType: { $ne: 'permanent' },
        muteExpiresAt: { $lte: now },
      },
      {
        $set: {
          isMuted: false,
          muteType: null,
          muteExpiresAt: null,
          muteReason: '',
        },
      }
    ),
  ]);
}

function startBanCheck() {
  const run = () => endExpiredBans().catch((err) => console.error('Ban/mute expiry check failed:', err.message));

  run();
  setInterval(run, 5 * 60 * 1000).unref();
}

module.exports = {
  hidePostsOfBannedUser,
  restorePostsOfUnbannedUser,
  endExpiredBans,
  startBanCheck,
};
