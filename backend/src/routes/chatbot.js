const express = require("express");
const router = express.Router();

const { chat } = require("../controllers/chatbot");
const { requireAuth } = require("../../middleware/requireAuth");
const { rateLimit } = require("../../middleware/rateLimit");

// Only logged in users, and only 10 questions per minute each
const askLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: "Too many questions. Please wait a minute.",
  keyFrom: (req) => String(req.user._id),
});

// POST /api/chatbot
router.post("/", requireAuth, askLimit, chat);

module.exports = router;
