const express = require("express");
const router = express.Router();

const { chat } = require("../controllers/chatbot");

// POST /api/chatbot
router.post("/", chat);

module.exports = router;