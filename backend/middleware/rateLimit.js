// Simple in-memory rate limiter.
// Allows "max" requests per "windowMs" for each key (the IP address by default).
function rateLimit({ windowMs, max, message, keyFrom }) {
  const hits = new Map();

  // Forget old entries every minute so the map does not grow forever
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, 60 * 1000).unref();

  return (req, res, next) => {
    const key = keyFrom ? keyFrom(req) : req.ip;
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;

    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ message });
    }

    next();
  };
}

module.exports = { rateLimit };
