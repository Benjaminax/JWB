import { Request, Response, NextFunction } from 'express';
import { logger } from './logger.js';

// IP Whitelist/Blacklist Middleware
export class IPSecurity {
  private whitelist: Set<string> = new Set();
  private blacklist: Set<string> = new Set();

  constructor() {
    // Load whitelist from environment
    const whitelistEnv = process.env.IP_WHITELIST || '';
    if (whitelistEnv) {
      whitelistEnv.split(',').forEach(ip => this.whitelist.add(ip.trim()));
    }

    // Load blacklist from environment
    const blacklistEnv = process.env.IP_BLACKLIST || '';
    if (blacklistEnv) {
      blacklistEnv.split(',').forEach(ip => this.blacklist.add(ip.trim()));
    }
  }

  middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const ip = this.getClientIP(req);

      // Check blacklist first
      if (this.blacklist.has(ip)) {
        logger.warn(`Blocked request from blacklisted IP: ${ip}`);
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Access denied' });
      }

      // Check whitelist if configured
      if (this.whitelist.size > 0 && !this.whitelist.has(ip)) {
        logger.warn(`Blocked request from non-whitelisted IP: ${ip}`);
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Access denied' });
      }

      next();
    };
  }

  addToWhitelist(ip: string): void {
    this.whitelist.add(ip);
    logger.info(`Added IP to whitelist: ${ip}`);
  }

  addToBlacklist(ip: string): void {
    this.blacklist.add(ip);
    logger.info(`Added IP to blacklist: ${ip}`);
  }

  removeFromWhitelist(ip: string): void {
    this.whitelist.delete(ip);
    logger.info(`Removed IP from whitelist: ${ip}`);
  }

  removeFromBlacklist(ip: string): void {
    this.blacklist.delete(ip);
    logger.info(`Removed IP from blacklist: ${ip}`);
  }

  private getClientIP(req: Request): string {
    // Only trust X-Forwarded-For if explicitly running behind a trusted proxy
    // (set TRUST_PROXY=true in env). Without this, any client can spoof their IP
    // by sending a fake X-Forwarded-For header.
    const trustProxy = process.env.TRUST_PROXY === 'true';
    if (trustProxy) {
      const forwarded = req.headers['x-forwarded-for'];
      if (forwarded) {
        // X-Forwarded-For can be a comma-separated list; leftmost is the originating client
        const firstIp = (Array.isArray(forwarded) ? forwarded[0] : forwarded).split(',')[0].trim();
        if (firstIp) return firstIp;
      }
    }
    return req.socket.remoteAddress || req.ip || 'unknown';
  }
}

// Security Headers Middleware
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS protection
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Referrer policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline'; " +   // unsafe-eval removed
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "connect-src 'self' ws://localhost:3001 wss://localhost:3001 https://api.groq.com; " +
    "frame-ancestors 'none';"
  );
  
  // Permissions Policy
  res.setHeader('Permissions-Policy', 
    'geolocation=(), ' +
    'microphone=(), ' +
    'camera=(), ' +
    'payment=(), ' +
    'usb=()'
  );
  
  // HSTS (HTTP Strict Transport Security)
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  
  next();
};

// Request Validation and Sanitization
export const validateRequest = (req: Request, res: Response, next: NextFunction) => {
  // Allow AI and IDE endpoints to receive raw code/snippets that may contain words like "document." or "window.".
  // These patterns are common in user-submitted code and should not be rejected for the AI chat/eval routes.
  if (req.path && (req.path.startsWith('/api/ai') || req.path.startsWith('/api/ide') || req.path === '/api/github/save-file')) {
    return next();
  }

  // Check for suspicious patterns
  const suspiciousPatterns = [
    /<script[^>]*>/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /eval\s*\(/i,
    /document\./i,
    /window\./i,
    /alert\s*\(/i
  ];

  const checkValue = (value: any): boolean => {
    if (typeof value === 'string') {
      return suspiciousPatterns.some(pattern => pattern.test(value));
    }
    if (typeof value === 'object' && value !== null) {
      return Object.values(value).some(v => checkValue(v));
    }
    return false;
  };

  // Check request body
  if (req.body && checkValue(req.body)) {
    logger.warn('Suspicious request pattern detected', { ip: req.ip, path: req.path });
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'Invalid request content' });
  }

  // Check query parameters
  if (req.query && checkValue(req.query)) {
    logger.warn('Suspicious query pattern detected', { ip: req.ip, path: req.path });
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'Invalid query parameters' });
  }

  next();
};

// Account Lockout System
interface FailedAttempt {
  count: number;
  lastAttempt: Date;
  lockUntil?: Date;
}

export class AccountLockout {
  private failedAttempts: Map<string, FailedAttempt> = new Map();
  private maxAttempts: number = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5');
  private lockoutDuration: number = parseInt(process.env.LOCKOUT_DURATION || '15') * 60 * 1000; // 15 minutes default

  recordFailedAttempt(identifier: string): boolean {
    const now = new Date();
    const attempt = this.failedAttempts.get(identifier);

    if (!attempt) {
      this.failedAttempts.set(identifier, { count: 1, lastAttempt: now });
      return false;
    }

    // Check if lockout has expired
    if (attempt.lockUntil && now < attempt.lockUntil) {
      return true; // Still locked
    }

    // Reset if lockout expired
    if (attempt.lockUntil && now >= attempt.lockUntil) {
      attempt.count = 0;
      attempt.lockUntil = undefined;
    }

    attempt.count++;
    attempt.lastAttempt = now;

    // Lock account if max attempts reached
    if (attempt.count >= this.maxAttempts) {
      attempt.lockUntil = new Date(now.getTime() + this.lockoutDuration);
      logger.warn(`Account locked for ${identifier} after ${attempt.count} failed attempts`);
    }

    this.failedAttempts.set(identifier, attempt);
    return attempt.lockUntil !== undefined && now < attempt.lockUntil;
  }

  resetAttempts(identifier: string): void {
    this.failedAttempts.delete(identifier);
    logger.info(`Reset failed attempts for ${identifier}`);
  }

  isLocked(identifier: string): boolean {
    const attempt = this.failedAttempts.get(identifier);
    if (!attempt || !attempt.lockUntil) return false;

    const now = new Date();
    if (now >= attempt.lockUntil) {
      this.failedAttempts.delete(identifier);
      return false;
    }

    return true;
  }

  getRemainingLockTime(identifier: string): number {
    const attempt = this.failedAttempts.get(identifier);
    if (!attempt || !attempt.lockUntil) return 0;

    const now = new Date();
    const remaining = attempt.lockUntil.getTime() - now.getTime();
    return Math.max(0, remaining);
  }

  getRemainingAttempts(identifier: string): number {
    const attempt = this.failedAttempts.get(identifier);
    if (!attempt) return this.maxAttempts;
    return Math.max(0, this.maxAttempts - attempt.count);
  }
}

export const accountLockout = new AccountLockout();

// Session Security Enhancements
export const sessionSecurity = (req: Request, res: Response, next: NextFunction) => {
  // Validate session
  const token = req.cookies?.jwt_refresh;
  if (token) {
    // Add additional session validation logic here
    // For now, just log the token presence
    logger.debug('Session token present');
  }

  next();
};

// Rate Limiting Per User
export class UserRateLimiter {
  private userRequests: Map<string, { count: number; resetTime: Date }> = new Map();
  private maxRequests: number = parseInt(process.env.USER_RATE_LIMIT || '100');
  private windowMs: number = parseInt(process.env.USER_RATE_WINDOW || '15') * 60 * 1000;

  middleware() {
    return (req: any, res: any, next: any) => {
      const userId = req.user?.id || req.ip;
      const now = new Date();
      const userRequest = this.userRequests.get(userId);

      if (!userRequest || now > userRequest.resetTime) {
        this.userRequests.set(userId, { count: 1, resetTime: new Date(now.getTime() + this.windowMs) });
        return next();
      }

      if (userRequest.count >= this.maxRequests) {
        logger.warn(`Rate limit exceeded for user: ${userId}`);
        return res.status(429).json({ 
          error: 'TOO_MANY_REQUESTS', 
          message: 'Rate limit exceeded. Please try again later.' 
        });
      }

      userRequest.count++;
      this.userRequests.set(userId, userRequest);
      next();
    };
  }

  resetUser(userId: string): void {
    this.userRequests.delete(userId);
  }
}

export const userRateLimiter = new UserRateLimiter();
