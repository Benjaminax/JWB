import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { sendEmail, getEmailTemplate } from '../utils/mailer.js';
import { logger } from '../utils/logger.js';
import { accountLockout, userRateLimiter } from '../utils/security.js';
import { authenticateToken } from '../middleware/auth.js';
import { createRedisRateLimitStore } from '../utils/redisRateLimitStore.js';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'jwb-core-super-secret-key-2026';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'jwb-core-refresh-secret-2026';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

// --- OAuth clients ---
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || `${BACKEND_URL}/api/auth/google/callback`;
const oauth2Client = new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || '';
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || '';
const GITHUB_REDIRECT_URI = process.env.GITHUB_REDIRECT_URI || `${BACKEND_URL}/api/auth/github/callback`;

// --- Rate limiters ---
const authLimiter = rateLimit({
  store: createRedisRateLimitStore('rl:auth:'),
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'TOO_MANY_REQUESTS', message: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

// --- Helpers ---
const generateTokens = async (user: any) => {
  const userPayload = { id: user._id.toString(), name: user.name, firstName: user.firstName, lastName: user.lastName, email: user.email, avatarUrl: user.avatarUrl };
  const accessToken = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '7d' });
  const refreshToken = jwt.sign({ id: user._id.toString() }, REFRESH_TOKEN_SECRET, { expiresIn: '30d' });
  user.refreshTokens.push(refreshToken);
  await user.save();
  return { accessToken, refreshToken, userPayload };
};

interface GithubProfile {
  name: string;
  avatarUrl: string;
}

const verifyAndExtractGithubProfile = async (email: string): Promise<GithubProfile | null> => {
  const token = process.env.GITHUB_TOKEN || '';
  const searchHeaders: Record<string, string> = {
    'User-Agent': 'JWB-Core-App',
    'Accept': 'application/vnd.github.v3+json',
  };
  if (token) {
    searchHeaders['Authorization'] = `Bearer ${token}`;
  }

  try {
    // 1. Try public user search first
    const searchUrl = `https://api.github.com/search/users?q=${encodeURIComponent(email)}+in:email`;
    const searchRes = await fetch(searchUrl, { headers: searchHeaders });
    
    if (searchRes.ok) {
      const searchData = await searchRes.json() as any;
      if (searchData && searchData.total_count > 0 && searchData.items && searchData.items.length > 0) {
        const firstUser = searchData.items[0];
        const profileUrl = `https://api.github.com/users/${encodeURIComponent(firstUser.login)}`;
        const profileRes = await fetch(profileUrl, { headers: searchHeaders });
        if (profileRes.ok) {
          const profileData = await profileRes.json() as any;
          return {
            name: profileData.name || profileData.login,
            avatarUrl: profileData.avatar_url || firstUser.avatar_url
          };
        }
        return { name: firstUser.login, avatarUrl: firstUser.avatar_url };
      }
    }

    // 2. Fallback: Search commits for author email
    const commitSearchUrl = `https://api.github.com/search/commits?q=author-email:${encodeURIComponent(email)}&sort=author-date&order=desc`;
    const commitRes = await fetch(commitSearchUrl, { headers: searchHeaders });
    if (commitRes.ok) {
      const commitData = await commitRes.json() as any;
      if (commitData && commitData.items && commitData.items.length > 0) {
        const firstCommit = commitData.items[0];
        if (firstCommit.author && firstCommit.author.login) {
          return {
            name: firstCommit.author.login,
            avatarUrl: firstCommit.author.avatar_url
          };
        }
      }
    }

    return null;
  } catch (error) {
    logger.logError(error, { context: 'verifyAndExtractGithubProfile' });
    return null;
  }
};

const setRefreshTokenCookie = (res: any, token: string) => {
  res.cookie('jwt_refresh', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  });
};

// ─── Routes ────────────────────────────────────────────────────────────────

// POST /api/auth/register
router.post('/register', authLimiter, async (req: any, res: any) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'All fields are required' });
    if (password.length < 8)
      return res.status(422).json({ error: 'WEAK_PASSWORD', message: 'Password must be at least 8 characters' });

    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(409).json({ error: 'EMAIL_ALREADY_EXISTS', message: 'An account with this email already exists', field: 'email' });

    const passwordHash = await bcrypt.hash(password, 10);

    // Save pending registration in a short-lived cookie, then redirect to GitHub to get avatar/name
    const pendingPayload = { email, name, password_hash: passwordHash, method: 'email' };
    const pendingToken = jwt.sign(pendingPayload, JWT_SECRET, { expiresIn: '15m' });
    res.cookie('pending_signup', pendingToken, {
      httpOnly: true,
      maxAge: 15 * 60 * 1000,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    return res.status(200).json({ requireGithubAuth: true, redirectUrl: `${BACKEND_URL}/api/auth/github` });
  } catch (error) {
    logger.logError(error, { context: 'Registration' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, async (req: any, res: any) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Email and password are required' });

    if (accountLockout.isLocked(email)) {
      const remainingMinutes = Math.ceil(accountLockout.getRemainingLockTime(email) / 60000);
      return res.status(429).json({ error: 'ACCOUNT_LOCKED', message: `Account locked. Try again in ${remainingMinutes} minutes.` });
    }

    const user = await User.findOne({ email });
    if (!user) {
      accountLockout.recordFailedAttempt(email);
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'The email or password you entered is incorrect.', remainingAttempts: accountLockout.getRemainingAttempts(email) });
    }

    if (!user.password_hash)
      return res.status(401).json({ error: 'OAUTH_ACCOUNT', message: 'This account was created with Google or GitHub. Please sign in using that method.' });

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      accountLockout.recordFailedAttempt(email);
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'The email or password you entered is incorrect.', remainingAttempts: accountLockout.getRemainingAttempts(email) });
    }

    accountLockout.resetAttempts(email);
    const { accessToken, refreshToken, userPayload } = await generateTokens(user);
    setRefreshTokenCookie(res, refreshToken);

    res.status(200).json({ user: { ...userPayload, emailVerified: user.emailVerified }, accessToken, expiresIn: 7 * 24 * 60 * 60 });
  } catch (error) {
    logger.logError(error, { context: 'Login' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/auth/link-password
// Rate-limited. Requires either a valid pending_signup cookie (OAuth flow) OR an authenticated JWT
// so an attacker cannot overwrite an arbitrary account's password just by knowing their email.
router.post('/link-password', authLimiter, async (req: any, res: any) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword)
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Email and new password are required' });
    if (newPassword.length < 8)
      return res.status(422).json({ error: 'WEAK_PASSWORD', message: 'Password must be at least 8 characters' });

    // Require ownership proof: either a valid pending_signup JWT cookie or a valid Bearer token
    const JWT_SECRET_VAL = process.env.JWT_SECRET || 'jwb-core-super-secret-key-2026';
    let ownerEmail: string | null = null;

    // Check pending_signup cookie (OAuth new-user flow)
    const pendingCookie = req.cookies?.pending_signup;
    if (pendingCookie) {
      try {
        const decoded: any = jwt.verify(pendingCookie, JWT_SECRET_VAL);
        ownerEmail = decoded?.email || null;
      } catch (_) { /* invalid/expired pending cookie */ }
    }

    // Check Bearer token (existing authenticated user)
    if (!ownerEmail) {
      const authHeader = req.headers['authorization'];
      const bearerToken = authHeader && authHeader.split(' ')[1];
      if (bearerToken) {
        try {
          const decoded: any = jwt.verify(bearerToken, JWT_SECRET_VAL);
          ownerEmail = decoded?.email || null;
        } catch (_) { /* invalid token */ }
      }
    }

    if (!ownerEmail || ownerEmail.toLowerCase() !== email.toLowerCase()) {
      logger.warn(`[link-password] Unauthorized attempt to set password for ${email} from IP ${req.ip}`);
      return res.status(403).json({ error: 'FORBIDDEN', message: 'You are not authorized to set a password for this account.' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'NOT_FOUND', message: 'No account found with that email address.' });

    user.password_hash = await bcrypt.hash(newPassword, 10);
    await user.save();

    // Clear pending_signup cookie now that it has been used
    res.clearCookie('pending_signup', { httpOnly: true, path: '/' });

    const { accessToken, refreshToken, userPayload } = await generateTokens(user);
    setRefreshTokenCookie(res, refreshToken);

    res.status(200).json({ message: 'Password set successfully. You are now logged in.', user: { ...userPayload, emailVerified: user.emailVerified }, accessToken, expiresIn: 7 * 24 * 60 * 60 });
  } catch (error) {
    logger.logError(error, { context: 'Link Password' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// GET /api/auth/google — initiate Google OAuth
router.get('/google', (req: any, res: any) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return res.status(500).json({ error: 'OAUTH_NOT_CONFIGURED', message: 'Google OAuth is not configured on the server' });
  }
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/userinfo.profile', 'https://www.googleapis.com/auth/userinfo.email'],
  });
  res.redirect(url);
});

// GET /api/auth/google/callback
router.get('/google/callback', async (req: any, res: any) => {
  try {
    const { code } = req.query;
    if (!code) return res.redirect(`${FRONTEND_URL}/#login?error=auth_failed`);

    const { tokens } = await oauth2Client.getToken(code as string);
    oauth2Client.setCredentials(tokens);
    const ticket = await oauth2Client.verifyIdToken({ idToken: tokens.id_token!, audience: GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) throw new Error('No payload or email found in Google response');

    const { sub: googleId, email, name, given_name, family_name } = payload;
    let user = await User.findOne({ email });

    if (user) {
      // Existing user — just log them in, link googleId if missing
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
      const { accessToken, refreshToken } = await generateTokens(user);
      setRefreshTokenCookie(res, refreshToken);
      return res.redirect(`${FRONTEND_URL}/#oauth-callback?token=${accessToken}`);
    }

    // NEW USER: save Google identity in a pending cookie, redirect to GitHub to get avatar/real name
    const pendingPayload = { email, name, given_name, family_name, googleId, method: 'google' };
    const pendingToken = jwt.sign(pendingPayload, JWT_SECRET, { expiresIn: '15m' });
    res.cookie('pending_signup', pendingToken, {
      httpOnly: true,
      maxAge: 15 * 60 * 1000,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    return res.redirect(`${BACKEND_URL}/api/auth/github`);
  } catch (error) {
    logger.logError(error, { context: 'Google OAuth' });
    res.redirect(`${FRONTEND_URL}/#login?error=oauth_error`);
  }
});

// GET /api/auth/github — initiate GitHub OAuth
router.get('/github', (req: any, res: any) => {
  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
    return res.status(500).json({ error: 'OAUTH_NOT_CONFIGURED', message: 'GitHub OAuth is not configured on the server' });
  }
  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: GITHUB_REDIRECT_URI,
    scope: 'read:user user:email',
    prompt: 'consent',
  });
  res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

// GET /api/auth/github/callback
router.get('/github/callback', async (req: any, res: any) => {
  try {
    const { code } = req.query;
    if (!code) return res.redirect(`${FRONTEND_URL}/#login?error=auth_failed`);

    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, code, redirect_uri: GITHUB_REDIRECT_URI }),
    });
    const tokenData: any = await tokenRes.json();
    if (!tokenData.access_token) throw new Error('No access token returned from GitHub');

    const profileRes = await fetch('https://api.github.com/user', { headers: { Authorization: `Bearer ${tokenData.access_token}` } });
    const profile: any = await profileRes.json();

    let email = profile.email;
    if (!email) {
      const emailsRes = await fetch('https://api.github.com/user/emails', { headers: { Authorization: `Bearer ${tokenData.access_token}` } });
      const emails: any[] = (await emailsRes.json()) as any[];
      const primary = emails.find((e: any) => e.primary && e.verified);
      email = primary?.email || null;
    }
    if (!email) return res.redirect(`${FRONTEND_URL}/#login?error=no_email`);

    const githubId = String(profile.id);
    const githubName = profile.name || profile.login || 'GitHub User';
    const avatarUrl = profile.avatar_url;

    // Check if this is completing a pending signup (from Google or email/password)
    const pendingToken = req.cookies?.pending_signup;
    let pendingData: any = null;
    if (pendingToken) {
      try { pendingData = jwt.verify(pendingToken, JWT_SECRET); } catch (_) {}
    }

    let user: any = null;

    if (pendingData) {
      // ── Merge pending identity with GitHub profile ──────────────────────
      res.clearCookie('pending_signup');
      const finalName = (pendingData.given_name && pendingData.family_name)
        ? `${pendingData.given_name} ${pendingData.family_name}`
        : githubName;
      const nameParts = finalName.split(/\s+/);
      const firstName = pendingData.given_name || nameParts[0] || '';
      const lastName  = pendingData.family_name || nameParts.slice(1).join(' ') || '';

      user = await User.create({
        name: finalName,
        firstName,
        lastName,
        email: pendingData.email,
        password_hash: pendingData.password_hash,
        googleId: pendingData.googleId,
        githubId,
        avatarUrl,
        verificationToken: crypto.randomBytes(32).toString('hex'),
      });

      if (pendingData.method === 'email') {
        const verifyUrl = `${BACKEND_URL}/api/auth/verify-email?token=${user.verificationToken}`;
        const emailHtml = getEmailTemplate('Verify your email address',
          `Welcome to JWB Core, ${firstName || githubName}! Please verify your email address to unlock full access.`,
          'Verify Email Address', verifyUrl);
        await sendEmail(user.email, 'Verify your JWB Core account', emailHtml)
          .catch(e => logger.warn('Failed to send verification email: ' + e));
      }
    } else {
      // ── Direct GitHub sign-in / sign-up ─────────────────────────────────
      user = await User.findOne({ email });
      if (!user) {
        const nameParts = githubName.split(/\s+/);
        user = await User.create({
          name: githubName,
          firstName: nameParts[0] || '',
          lastName: nameParts.slice(1).join(' ') || '',
          email,
          githubId,
          avatarUrl,
        });
      } else {
        let updated = false;
        if (!user.githubId)  { user.githubId  = githubId;  updated = true; }
        if (!user.avatarUrl) { user.avatarUrl = avatarUrl; updated = true; }
        if (updated) await user.save();
      }
    }

    const { accessToken, refreshToken } = await generateTokens(user);
    setRefreshTokenCookie(res, refreshToken);
    res.redirect(`${FRONTEND_URL}/#oauth-callback?token=${accessToken}`);
  } catch (error) {
    logger.logError(error, { context: 'GitHub OAuth' });
    res.redirect(`${FRONTEND_URL}/#login?error=oauth_error`);
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req: any, res: any) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'NOT_FOUND', message: 'User not found' });

    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.status(200).json({ id: user._id.toString(), name: user.name, firstName: user.firstName, lastName: user.lastName, email: user.email, avatarUrl: user.avatarUrl, createdAt: user.createdAt, emailVerified: user.emailVerified, role: user.role, theme: user.theme || 'light' });
  } catch (error) {
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// PUT /api/auth/theme
router.put('/theme', authenticateToken, async (req: any, res: any) => {
  const { theme } = req.body;
  if (!theme || !['light', 'dark', 'system'].includes(theme)) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Valid theme is required' });
  }
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'NOT_FOUND', message: 'User not found' });
    user.theme = theme;
    await user.save();
    res.status(200).json({ message: 'Theme updated successfully', theme: user.theme });
  } catch (error) {
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});


// POST /api/auth/refresh-token
router.post('/refresh-token', async (req: any, res: any) => {
  try {
    const refreshToken = req.cookies.jwt_refresh;
    if (!refreshToken) return res.status(401).json({ error: 'UNAUTHORIZED' });

    const decoded: any = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || !user.refreshTokens?.includes(refreshToken)) return res.status(403).json({ error: 'FORBIDDEN' });

    const userPayload = { id: user._id.toString(), name: user.name, email: user.email };
    const accessToken = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '7d' });
    res.json({ accessToken, expiresIn: 7 * 24 * 60 * 60 });
  } catch (error) {
    res.status(403).json({ error: 'INVALID_TOKEN' });
  }
});

// POST /api/auth/logout
router.post('/logout', async (req: any, res: any) => {
  const refreshToken = req.cookies.jwt_refresh;
  if (refreshToken) {
    await User.updateOne({ refreshTokens: refreshToken }, { $pull: { refreshTokens: refreshToken } });
  }
  res.clearCookie('jwt_refresh');
  res.json({ message: 'Logged out successfully' });
});

// POST /api/auth/forgot-password
router.post('/forgot-password', authLimiter, async (req: any, res: any) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Email required' });

  const user = await User.findOne({ email });
  if (!user) return res.status(200).json({ message: 'If the email exists, a reset link was sent.' });

  const token = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = token;
  user.resetPasswordExpires = new Date(Date.now() + 3600000);
  await user.save();

  const resetUrl = `${FRONTEND_URL}/#reset-password?token=${token}`;
  const emailHtml = getEmailTemplate('Reset your password',
    'We received a request to reset your password. Click the button below to choose a new password. This link is valid for 1 hour.',
    'Reset Password', resetUrl);
  await sendEmail(email, 'Reset your JWB Core password', emailHtml);
  res.status(200).json({ message: 'If the email exists, a reset link was sent.' });
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req: any, res: any) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword || newPassword.length < 8)
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid input' });

  const user = await User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: new Date() } });
  if (!user) return res.status(400).json({ error: 'INVALID_TOKEN', message: 'Token is invalid or expired' });

  user.password_hash = await bcrypt.hash(newPassword, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  const { accessToken, refreshToken, userPayload } = await generateTokens(user);
  setRefreshTokenCookie(res, refreshToken);
  res.json({ message: 'Password reset successful', accessToken, expiresIn: 7 * 24 * 60 * 60, user: { ...userPayload, emailVerified: user.emailVerified } });
});

// GET /api/auth/verify-email
router.get('/verify-email', async (req: any, res: any) => {
  const { token } = req.query;
  const user = await User.findOne({ verificationToken: token });
  if (!user) return res.status(400).send('Invalid verification token');

  user.emailVerified = true;
  user.verificationToken = undefined;
  await user.save();

  const { accessToken, refreshToken } = await generateTokens(user);
  setRefreshTokenCookie(res, refreshToken);
  res.redirect(`${FRONTEND_URL}/#oauth-callback?token=${accessToken}`);
});

// POST /api/auth/resend-verification
router.post('/resend-verification', authenticateToken, async (req: any, res: any) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'NOT_FOUND', message: 'User not found' });
    if (user.emailVerified) return res.status(400).json({ error: 'ALREADY_VERIFIED', message: 'Email is already verified' });

    if (!user.verificationToken) {
      user.verificationToken = crypto.randomBytes(32).toString('hex');
      await user.save();
    }

    const verifyUrl = `${BACKEND_URL}/api/auth/verify-email?token=${user.verificationToken}`;
    const emailHtml = getEmailTemplate('Verify your email address',
      `Welcome to JWB Core, ${user.name}! Please verify your email address to unlock full access.`,
      'Verify Email Address', verifyUrl);
    await sendEmail(user.email, 'Verify your JWB Core account', emailHtml);
    res.status(200).json({ message: 'Verification email sent successfully' });
  } catch (error) {
    logger.logError(error, { context: 'Resend Verification' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticateToken, userRateLimiter.middleware(), async (req: any, res: any) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Name required' });

  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ error: 'NOT_FOUND' });

  user.name = name;
  await user.save();
  res.json({ message: 'Profile updated', user: { id: user._id, name: user.name, email: user.email } });
});

// DELETE /api/auth/account
router.delete('/account', authenticateToken, async (req: any, res: any) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Account not found.' });
    }

    // Hard-delete the user document from the database
    await User.findByIdAndDelete(req.user.id);

    // Clear the httpOnly refresh token cookie so the browser session is immediately invalidated
    res.clearCookie('jwt_refresh', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });

    return res.json({ message: 'Account deleted successfully.' });
  } catch (err: any) {
    logger.error(`[Auth] Account deletion failed for user ${req.user?.id}: ${err.message}`);
    return res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to delete account. Please try again.' });
  }
});

export default router;
