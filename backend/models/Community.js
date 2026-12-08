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
  topics: [{ type: String }],
  membersCount: { type: Number, default: 0 },
});

communitySchema.pre('save', function () {
  this.url = `/community/${this.name}`;
});

const Community = mongoose.models.Community || mongoose.model('Community', communitySchema);

module.exports = { Community };
