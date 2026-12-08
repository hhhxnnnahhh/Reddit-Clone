const jwt = require('jsonwebtoken');
const { User } = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret';

function makeToken(user) {
  return jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: '7d' });
}

// Runs before protected routes. Reads "Authorization: Bearer <token>" and puts the user on req.user.
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.userId);
    if (!user) {
      return res.status(401).json({ message: 'Not logged in' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not logged in' });
  }
}

module.exports = { requireAuth, makeToken };
