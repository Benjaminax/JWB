import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import Newsletter from '../models/Newsletter.js';
import User from '../models/User.js';
import { sendEmail, getEmailTemplate } from '../utils/mailer.js';
import { logger } from '../utils/logger.js';
import { authenticateToken } from '../middleware/auth.js';
import { userRateLimiter } from '../utils/security.js';
import { createRedisRateLimitStore } from '../utils/redisRateLimitStore.js';

const router = Router();

const newsletterLimiter = rateLimit({
  store: createRedisRateLimitStore('rl:newsletter:'),
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'TOO_MANY_REQUESTS', message: 'Too many newsletter requests from this IP, please try again after 1 hour' },
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  store: createRedisRateLimitStore('rl:newsletter_api:'),
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'TOO_MANY_REQUESTS', message: 'Too many API requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Routes ────────────────────────────────────────────────────────────────

// POST /api/newsletter/subscribe
router.post('/subscribe', newsletterLimiter, async (req: any, res: any) => {
  try {
    const { email, name } = req.body;
    if (!email) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Email is required' });

    let subscription = await Newsletter.findOne({ email });
    if (subscription) {
      if (subscription.subscribed)
        return res.status(400).json({ error: 'ALREADY_SUBSCRIBED', message: 'This email is already subscribed to the newsletter' });
      subscription.subscribed = true;
      subscription.subscribedAt = new Date();
      subscription.unsubscribedAt = undefined;
      await subscription.save();
    } else {
      subscription = await Newsletter.create({ email, name: name || 'Subscriber', subscribed: true, subscribedAt: new Date() });
    }

    const emailHtml = getEmailTemplate('Welcome to the JWB CORE Newsletter',
      `Thanks for subscribing! You'll receive updates about new compliance features, standard updates, and platform releases.`,
      'Visit JWB CORE', 'http://localhost:5173');
    await sendEmail(email, 'Welcome to JWB CORE Newsletter', emailHtml);
    res.status(200).json({ message: 'Successfully subscribed to newsletter' });
  } catch (error) {
    logger.logError(error, { context: 'Newsletter Subscription' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/newsletter/unsubscribe
router.post('/unsubscribe', newsletterLimiter, async (req: any, res: any) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Email is required' });

    const subscription = await Newsletter.findOne({ email });
    if (!subscription) return res.status(404).json({ error: 'NOT_FOUND', message: 'Email not found' });

    subscription.subscribed = false;
    subscription.unsubscribedAt = new Date();
    await subscription.save();
    res.status(200).json({ message: 'Successfully unsubscribed from newsletter' });
  } catch (error) {
    logger.logError(error, { context: 'Newsletter Unsubscription' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// PUT /api/newsletter/subscription — authenticated user toggles their subscription
router.put('/subscription', authenticateToken, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { subscribed } = req.body;
    if (typeof subscribed !== 'boolean')
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'subscribed must be a boolean' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'NOT_FOUND', message: 'User not found' });

    let subscription = await Newsletter.findOne({ email: user.email });
    if (subscribed) {
      if (subscription) {
        subscription.subscribed = true;
        subscription.subscribedAt = new Date();
        subscription.unsubscribedAt = undefined;
        await subscription.save();
      } else {
        subscription = await Newsletter.create({ email: user.email, name: user.name, subscribed: true, subscribedAt: new Date() });
      }
    } else if (subscription) {
      subscription.subscribed = false;
      subscription.unsubscribedAt = new Date();
      await subscription.save();
    }

    res.status(200).json({ message: `Newsletter ${subscribed ? 'enabled' : 'disabled'}`, subscribed });
  } catch (error) {
    logger.logError(error, { context: 'Newsletter Subscription Update' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// GET /api/newsletter/subscribers-count
router.get('/subscribers-count', async (req: any, res: any) => {
  try {
    const count = await Newsletter.countDocuments({ subscribed: true });
    res.status(200).json({ count });
  } catch (error) {
    logger.logError(error, { context: 'Get Subscribers Count' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// GET /api/newsletter/export/csv
router.get('/export/csv', authenticateToken, async (req: any, res: any) => {
  try {
    const subscribers = await Newsletter.find({ subscribed: true }).sort({ subscribedAt: -1 });
    const csvHeader = 'Email,Name,Subscribed At,Created At\n';
    const csvRows = subscribers.map(sub =>
      `${sub.email},${sub.name || ''},${sub.subscribedAt?.toISOString() || ''},${sub.createdAt.toISOString()}`
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=newsletter-subscribers.csv');
    res.send(csvHeader + csvRows);
  } catch (error) {
    logger.logError(error, { context: 'Export Newsletter CSV' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// GET /api/newsletter/export/json
router.get('/export/json', authenticateToken, async (req: any, res: any) => {
  try {
    const subscribers = await Newsletter.find({ subscribed: true }).sort({ subscribedAt: -1 });
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=newsletter-subscribers.json');
    res.json(subscribers);
  } catch (error) {
    logger.logError(error, { context: 'Export Newsletter JSON' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/newsletter/import/csv
router.post('/import/csv', authenticateToken, apiLimiter, async (req: any, res: any) => {
  try {
    const { csvData } = req.body;
    if (!csvData) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'CSV data is required' });

    const lines = csvData.split('\n');
    let successCount = 0, failureCount = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      if (values.length < 2) continue;
      const email = values[0].trim();
      const name = values[1]?.trim() || 'Subscriber';
      if (!email) continue;
      try {
        await Newsletter.findOneAndUpdate({ email }, { email, name, subscribed: true, subscribedAt: new Date(), createdAt: new Date() }, { upsert: true, new: true });
        successCount++;
      } catch {
        failureCount++;
        errors.push(`Failed to import ${email}`);
      }
    }

    res.status(200).json({ message: 'CSV import completed', successCount, failureCount, errors });
  } catch (error) {
    logger.logError(error, { context: 'Import Newsletter CSV' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/newsletter/send
router.post('/send', apiLimiter, async (req: any, res: any) => {
  try {
    const { subject, content } = req.body;
    if (!subject || !content) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Subject and content are required' });

    const subscribers = await Newsletter.find({ subscribed: true });
    if (subscribers.length === 0) return res.status(400).json({ error: 'NO_SUBSCRIBERS', message: 'No newsletter subscribers found' });

    const emailHtml = getEmailTemplate(subject, content, 'View in Browser', 'http://localhost:5173');
    let successCount = 0, failureCount = 0;

    for (const subscriber of subscribers) {
      try {
        await sendEmail(subscriber.email, subject, emailHtml);
        successCount++;
      } catch (error) {
        console.error(`Failed to send newsletter to ${subscriber.email}:`, error);
        failureCount++;
      }
    }

    res.status(200).json({ message: 'Newsletter sent', totalSubscribers: subscribers.length, successCount, failureCount });
  } catch (error) {
    logger.logError(error, { context: 'Send Newsletter' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

export default router;
