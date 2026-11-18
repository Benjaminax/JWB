import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { logger } from '../utils/logger.js';

const FALLBACK_INSECURE_TOKENS = new Set([
  'jwb-core-super-secret-key-2026',
  'jwb-core-refresh-secret-2026',
  'dev-only-csrf-secret-do-not-use-in-prod',
]);

const JWT_SECRET = process.env.JWT_SECRET;

const requireJwtSecret = () => {
  if (!JWT_SECRET || FALLBACK_INSECURE_TOKENS.has(JWT_SECRET.trim())) {
    throw new Error('JWT_SECRET must be set to a strong unique value in the environment before the API starts.');
  }
  return JWT_SECRET;
};

/**
 * Verifies the Bearer JWT in the Authorization header.
 * Attaches the decoded payload to `req.user`.
 */
export const authenticateToken = (req: any, res: any, next: any) => {
  try {
    const secret = requireJwtSecret();
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'No token provided' });

    jwt.verify(token, secret, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: 'INVALID_TOKEN', message: 'Token is invalid or expired' });
      req.user = user;
      next();
    });
  } catch (error) {
    logger.logError(error, { context: 'JWT Authentication' });
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Authentication is not configured correctly' });
  }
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

/**
 * Requires the authenticated user to have 'admin' or 'assessor' role.
 * Must be used after `authenticateToken`.
 */
export const requireAssessorOrAdmin = async (req: any, res: any, next: any) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || (user.role !== 'admin' && user.role !== 'assessor')) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Assessor or Admin access required' });
    }
    next();
  } catch (error) {
    logger.logError(error, { context: 'Assessor Authorization' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
};

