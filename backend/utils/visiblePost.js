// Posts everyone is allowed to see:
// not removed, not spam, and not waiting for moderator approval
const visiblePost = {
  isRemoved: { $ne: true },
  status: { $nin: ['pending', 'removed', 'spam'] },
};

module.exports = { visiblePost };
