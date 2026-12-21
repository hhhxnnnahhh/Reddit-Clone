const mongoose = require('mongoose');

const communitySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  avatar: { type: String, default: '' },
  banner: { type: String, default: '' },
  url: { type: String },
  createdAt: { type: Date, default: Date.now },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  creatorResigned: { type: Boolean, default: false },
  topics: [{ type: String }],
  membersCount: { type: Number, default: 0 },
  requirePostApproval: { type: Boolean, default: false },
  rules: [
    {
      title: { type: String, required: true, trim: true },
      description: { type: String, default: '', trim: true },
      removalReasonId: { type: String, default: '' },
    },
  ],
  removalReasons: [
    {
      id: { type: String, required: true },
      title: { type: String, required: true, trim: true },
      message: { type: String, required: true, trim: true },
    },
  ],
  postFlairs: [
    {
      id: { type: String, required: true },
      text: { type: String, required: true, trim: true },
      color: { type: String, default: '#ff4500' },
    },
  ],
  userFlairs: [
    {
      id: { type: String, required: true },
      text: { type: String, required: true, trim: true },
      color: { type: String, default: '#2563eb' },
    },
  ],
  safetyFilters: {
    bannedWords: [{ type: String }],
    minAccountAgeDays: { type: Number, default: 0 },
    minKarma: { type: Number, default: 0 },
    action: { type: String, enum: ['flag', 'remove'], default: 'flag' },
  },
});

communitySchema.pre('save', function () {
  this.url = `/community/${this.name}`;
});

const Community = mongoose.models.Community || mongoose.model('Community', communitySchema);

module.exports = { Community };
