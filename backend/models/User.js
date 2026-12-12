const mongoose = require('mongoose');

// The saved ad draft from the Advertise page. _id: false because it is part of the user, not its own document.
const adDraftSchema = new mongoose.Schema(
  {
    headline: { type: String, default: '' },
    copy: { type: String, default: '' },
    destination: { type: String, default: '' },
  },
  { _id: false }
);

// Same fields as src/models/User.js, plus interests, so both files describe one "users" collection.
const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true, trim: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  displayName: { type: String, default: '' },
  bio: { type: String, default: '' },
  avatarUrl: { type: String, default: null },
  interests: { type: [String], default: [] },
  viewHistory: [{ _id: false, postId: String, viewedAt: Date }],
  karma: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  // Notifications older than this date count as read ("Mark all as read").
  notificationsReadAt: { type: Date, default: null },
  // Notifications the user opened one by one.
  readNotificationIds: { type: [String], default: [] },
  adDraft: { type: adDraftSchema, default: null },
});

// The user object the frontend expects (see docs/api-contract.md). Never send passwordHash.
function publicUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    interests: user.interests,
  };
}

const User = mongoose.models.User || mongoose.model('User', userSchema);

module.exports = { User, publicUser };
