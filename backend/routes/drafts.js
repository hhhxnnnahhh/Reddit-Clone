
const express = require('express');
const router = express.Router();

const { Draft } = require('../models/drafts');
const { requireAuth } = require('../middleware/requireAuth');

// Convert MongoDB document to the format expected by the frontend.
function formatDraft(draft) {
  return {
    id: draft._id.toString(),
    title: draft.title,
    content: draft.content,
    community: draft.community,
    updatedAt: draft.updatedAt.toISOString(),
    flair: draft.flair || '',
    type: draft.type || 'text',
    linkUrl: draft.linkUrl || '',
    imageData: draft.imageData || '',
    imageAlt: draft.imageAlt || '',
    pollOptions: draft.pollOptions || [],
  };
}

// GET /api/drafts
// Retrieve drafts belonging to the logged-in user.
router.get('/', requireAuth, async (req, res) => {
  try {
    const drafts = await Draft.find({ userId: req.user._id })
      .sort({ updatedAt: -1 });

    res.json(drafts.map(formatDraft));
  } catch (err) {
    res.status(500).json({ message: 'Could not load drafts' });
  }
});

// POST /api/drafts
// Create a draft for the logged-in user.
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      title,
      content,
      community,
      flair,
      type,
      linkUrl,
      imageData,
      imageAlt,
      pollOptions,
    } = req.body;

    const draft = await Draft.create({
      userId: req.user._id,
      title: title || '',
      content: content || '',
      community: community || '',
      flair: flair || '',
      type: type || 'text',
      linkUrl: linkUrl || '',
      imageData: imageData || '',
      imageAlt: imageAlt || '',
      pollOptions: Array.isArray(pollOptions) ? pollOptions : undefined,
    });

    res.status(201).json(formatDraft(draft));
  } catch (err) {
    res.status(500).json({ message: 'Could not create draft' });
  }
});

// PUT /api/drafts/:draftId
// Update a draft only if it belongs to the logged-in user.
router.put('/:draftId', requireAuth, async (req, res) => {
  try {
    const {
      title,
      content,
      community,
      flair,
      type,
      linkUrl,
      imageData,
      imageAlt,
      pollOptions,
    } = req.body;

    const draft = await Draft.findOne({
      _id: req.params.draftId,
      userId: req.user._id,
    });

    if (!draft) {
      return res.status(404).json({ message: 'Draft not found' });
    }

    if (title !== undefined) draft.title = title;
    if (content !== undefined) draft.content = content;
    if (community !== undefined) draft.community = community;
    if (flair !== undefined) draft.flair = flair;
    if (type !== undefined) draft.type = type;
    if (linkUrl !== undefined) draft.linkUrl = linkUrl;
    if (imageData !== undefined) draft.imageData = imageData;
    if (imageAlt !== undefined) draft.imageAlt = imageAlt;
    if (pollOptions !== undefined) {
      draft.pollOptions = Array.isArray(pollOptions) ? pollOptions : undefined;
    }

    await draft.save();

    res.json(formatDraft(draft));
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid draft ID' });
    }

    res.status(500).json({ message: 'Could not update draft' });
  }
});

// DELETE /api/drafts/:draftId
// Delete a draft only if it belongs to the logged-in user.
router.delete('/:draftId', requireAuth, async (req, res) => {
  try {
    const draft = await Draft.findOneAndDelete({
      _id: req.params.draftId,
      userId: req.user._id,
    });

    if (!draft) {
      return res.status(404).json({ message: 'Draft not found' });
    }

    res.json({ message: 'Draft deleted successfully' });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid draft ID' });
    }

    res.status(500).json({ message: 'Could not delete draft' });
  }
});

module.exports = router;
