const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema({
  communityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['member', 'moderator'], default: 'member' },
  joinedAt: { type: Date, default: Date.now },
  isSubscribed: { type: Boolean, default: true },
  moderatorAppointedAt: { type: Date, default: null },
  favorite: { type: Boolean, default: false },
  isApprovedContributor: { type: Boolean, default: false },
  isBanned: { type: Boolean, default: false },
  banType: { type: String, enum: ['temporary', 'permanent', null], default: null },
  banExpiresAt: { type: Date, default: null },
  banReason: { type: String, default: '' },
  isMuted: { type: Boolean, default: false },
  muteType: { type: String, enum: ['temporary', 'permanent', null], default: null },
  muteExpiresAt: { type: Date, default: null },
  muteReason: { type: String, default: '' },
  userFlair: { type: String, default: '' },
  warningsCount: { type: Number, default: 0 },
});

membershipSchema.index({ communityId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ communityId: 1, isSubscribed: 1 });
membershipSchema.index({ communityId: 1, role: 1 });

const Membership = mongoose.models.Membership || mongoose.model('Membership', membershipSchema);

module.exports = { Membership };
