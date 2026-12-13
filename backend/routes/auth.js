const express = require('express');
const bcrypt = require('bcryptjs');
const { User, publicUser } = require('../models/User');
const { makeToken } = require('../middleware/requireAuth');
const { rateLimit } = require('../middleware/rateLimit');

const router = express.Router();

// 10 tries per email every 15 minutes, so passwords cannot be guessed endlessly
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Try again in 15 minutes.',
  keyFrom: (req) => `${req.ip}|${String(req.body?.email || '').toLowerCase()}`,
});

const registerLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many sign-ups from this network. Try again later.',
});

// Same rules as frontend/src/features/auth/validators.js, checked again here
// because anyone can send a request without using our form.
function validateRegister({ email, username, password }) {
  const errors = {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address';
  }
  if (!username || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    errors.username = 'Use 3-20 letters, numbers or underscores';
  }
  if (!password || password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }
  return errors;
}

// POST /api/auth/register
router.post('/register', registerLimit, async (req, res) => {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const username = String(body.username || '').trim();
  const password = String(body.password || '');

  const errors = validateRegister({ email, username, password });
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Could not create account', errors });
  }

  if (await User.findOne({ email })) {
    errors.email = 'This email is already registered';
  }
  if (await User.findOne({ username })) {
    errors.username = 'This username is taken';
  }
  if (Object.keys(errors).length > 0) {
    return res.status(409).json({ message: 'Could not create account', errors });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, username, passwordHash, displayName: username });

  res.status(201).json({ token: makeToken(user), user: publicUser(user) });
});

// POST /api/auth/login
router.post('/login', loginLimit, async (req, res) => {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const user = await User.findOne({ email });
  const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));

  if (!passwordMatches) {
    return res.status(401).json({ message: 'Incorrect email or password' });
  }

  res.json({ token: makeToken(user), user: publicUser(user) });
});

module.exports = router;
