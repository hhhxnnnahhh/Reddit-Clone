const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema({
  communityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['member', 'moderator'], default: 'member' },
  joinedAt: { type: Date, default: Date.now },
  favorite: { type: Boolean, default: false },
});

membershipSchema.index({ communityId: 1, userId: 1 }, { unique: true });

const Membership = mongoose.models.Membership || mongoose.model('Membership', membershipSchema);

module.exports = { Membership };
