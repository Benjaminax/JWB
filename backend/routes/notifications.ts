import { Router } from 'express';
import { notificationService } from '../utils/notifications.js';
import { pushNotificationService } from '../utils/push.js';
import { logger } from '../utils/logger.js';
import { authenticateToken } from '../middleware/auth.js';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'jwb-core-super-secret-key-2026';

/** Attaches req.user if a valid Bearer token is present, but never blocks. */
const optionalAuth = (req: any, _res: any, next: any) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) req.user = jwt.verify(token, JWT_SECRET);
  } catch { /* continue as anonymous */ }
  next();
};

const router = Router();

// ─── In-App Notifications ──────────────────────────────────────────────────

// GET /api/notifications
router.get('/', optionalAuth, async (req: any, res: any) => {
  try {
    const rawUser = req.user;
    const userId = (rawUser && typeof rawUser === 'object' && (rawUser.id || rawUser.userId))
      ? String(rawUser.id || rawUser.userId)
      : 'anonymous';

    const notifications = notificationService.getUserNotifications(userId);
    return res.status(200).json({ notifications: Array.isArray(notifications) ? notifications : [] });
  } catch (error: any) {
    logger.warn(`[Notifications GET] Error fetching notifications: ${error?.message || error}`);
    return res.status(200).json({ notifications: [] });
  }
});

// PUT /api/notifications/read-all — must come before /:id/read to avoid route conflict
router.put('/read-all', optionalAuth, async (req: any, res: any) => {
  try {
    const userId = req.user?.id;
    if (userId) notificationService.markAllAsRead(userId);
    res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    logger.error('Error in PUT /api/notifications/read-all:', error);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', optionalAuth, async (req: any, res: any) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(200).json({ message: 'OK' });
    const success = notificationService.markAsRead(userId, req.params.id);
    if (success) {
      res.status(200).json({ message: 'Notification marked as read' });
    } else {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Notification not found' });
    }
  } catch (error) {
    logger.error('Error in PUT /api/notifications/:id/read:', error);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// DELETE /api/notifications/:id
router.delete('/:id', authenticateToken, async (req: any, res: any) => {
  try {
    const success = notificationService.deleteNotification(req.user.id, req.params.id);
    if (success) {
      res.status(200).json({ message: 'Notification deleted' });
    } else {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Notification not found' });
    }
  } catch (error) {
    logger.error('Error in DELETE /api/notifications/:id:', error);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// ─── Push Notifications ────────────────────────────────────────────────────

// POST /api/push/subscribe
router.post('/push/subscribe', authenticateToken, async (req: any, res: any) => {
  try {
    const { subscription } = req.body;
    if (!subscription || !subscription.endpoint)
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid subscription' });
    pushNotificationService.subscribe(req.user.id, subscription);
    res.status(200).json({ message: 'Push subscription successful' });
  } catch (error) {
    logger.error('Error in POST /api/push/subscribe:', error);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/push/unsubscribe
router.post('/push/unsubscribe', authenticateToken, async (req: any, res: any) => {
  try {
    const { endpoint } = req.body;
    if (!endpoint) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Endpoint is required' });
    pushNotificationService.unsubscribe(req.user.id, endpoint);
    res.status(200).json({ message: 'Push unsubscription successful' });
  } catch (error) {
    logger.error('Error in POST /api/push/unsubscribe:', error);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// GET /api/push/subscriptions
router.get('/push/subscriptions', authenticateToken, async (req: any, res: any) => {
  try {
    const subscriptions = pushNotificationService.getUserSubscriptions(req.user.id);
    res.status(200).json({ subscriptions });
  } catch (error) {
    logger.error('Error in GET /api/push/subscriptions:', error);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/push/test
router.post('/push/test', authenticateToken, async (req: any, res: any) => {
  try {
    await pushNotificationService.sendPushNotification(req.user.id, {
      title: 'Test Notification',
      body: 'This is a test push notification from JWB CORE',
      data: { type: 'test' },
    });
    res.status(200).json({ message: 'Test push notification sent' });
  } catch (error) {
    logger.error('Error in POST /api/push/test:', error);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to send test notification' });
  }
});

export default router;
