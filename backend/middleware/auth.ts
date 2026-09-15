import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { logger } from '../utils/logger.js';

const JWT_SECRET = process.env.JWT_SECRET || 'jwb-core-super-secret-key-2026';

/**
 * Verifies the Bearer JWT in the Authorization header.
 * Attaches the decoded payload to `req.user`.
 */
export const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'No token provided' });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'INVALID_TOKEN', message: 'Token is invalid or expired' });
    req.user = user;
    next();
  });
};

export const requireAuth = authenticateToken;

/**
 * Requires the authenticated user to have the 'admin' role.
 * Must be used after `authenticateToken`.
 */
export const requireAdmin = async (req: any, res: any, next: any) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Admin access required' });
    }
    next();
  } catch (error) {
    logger.logError(error, { context: 'Admin Authorization' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
};
