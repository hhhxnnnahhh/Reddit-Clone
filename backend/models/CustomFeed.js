const mongoose = require('mongoose');

const customFeedSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 50 },
  communityIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true }],
}, { timestamps: true });

const CustomFeed = mongoose.models.CustomFeed || mongoose.model('CustomFeed', customFeedSchema);

module.exports = { CustomFeed };
