
const mongoose = require('mongoose');

const draftSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: '',
      trim: true,
    },
    content: {
      type: String,
      default: '',
    },
    community: {
      type: String,
      default: '',
      trim: true,
    },
    flair: {
      type: String,
      default: '',
      trim: true,
    },
    type: {
      type: String,
      enum: ['text', 'link', 'image', 'poll'],
      default: 'text',
    },
    linkUrl: {
      type: String,
      default: '',
    },
    imageData: {
      type: String,
      default: '',
    },
    imageAlt: {
      type: String,
      default: '',
    },
    pollOptions: {
      type: [String],
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

const Draft =
  mongoose.models.Draft || mongoose.model('Draft', draftSchema);

module.exports = { Draft };
