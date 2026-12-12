const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true, maxlength: 1000 },
  clientId: { type: String, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

messageSchema.index({ authorId: 1, recipientId: 1, _id: -1 });
messageSchema.index({ recipientId: 1, _id: -1 });
messageSchema.index({ authorId: 1, clientId: 1 }, {
  unique: true, partialFilterExpression: { clientId: { $type: 'string' } },
});

const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);

module.exports = { Message };
