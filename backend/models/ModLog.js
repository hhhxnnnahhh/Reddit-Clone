const mongoose = require('mongoose');

const modLogSchema = new mongoose.Schema(
  {
    communityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true },
    moderatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    action: { type: String, required: true, trim: true },
    targetType: { type: String, enum: ['post', 'comment', 'user', 'community', 'rule'], required: true },
    targetId: { type: String, default: '' },
    targetLabel: { type: String, default: '' },
    reason: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { versionKey: false }
);

modLogSchema.index({ communityId: 1, createdAt: -1 });
modLogSchema.index({ communityId: 1, action: 1, createdAt: -1 });

const ModLog = mongoose.models.ModLog || mongoose.model('ModLog', modLogSchema);

module.exports = { ModLog };
