import jwt from 'jsonwebtoken';

function extractBearer(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

export function requireAdmin(req, res, next) {
  const token = extractBearer(req);
  if (!token) return res.status(401).json({ error: 'Admin login required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

export function requireUser(req, res, next) {
  const token = extractBearer(req);
  if (!token) return res.status(401).json({ error: 'Please sign in to continue' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'user') return res.status(403).json({ error: 'User login required' });
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}

export function optionalUser(req, _res, next) {
  const token = extractBearer(req);
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (payload.role === 'user') req.user = payload;
    } catch {
      // Treat invalid/expired token as guest booking
    }
  }
  next();
}
