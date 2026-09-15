import webpush from 'web-push';
import { logger } from './logger.js';

interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

class PushNotificationService {
  private subscriptions: Map<string, PushSubscription[]> = new Map();

  constructor() {
    this.initializeVAPID();
  }

  private initializeVAPID(): void {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:admin@jwbcore.com';

    if (publicKey && privateKey) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      logger.info('VAPID keys configured for push notifications');
    } else {
      logger.warn('VAPID keys not configured. Push notifications will not work.');
    }
  }

  subscribe(userId: string, subscription: PushSubscription): void {
    if (!this.subscriptions.has(userId)) {
      this.subscriptions.set(userId, []);
    }
    
    const userSubscriptions = this.subscriptions.get(userId)!;
    
    // Check if subscription already exists
    const exists = userSubscriptions.some(
      sub => sub.endpoint === subscription.endpoint
    );
    
    if (!exists) {
      userSubscriptions.push(subscription);
      logger.info(`Push subscription added for user: ${userId}`);
    }
  }

  unsubscribe(userId: string, endpoint: string): void {
    const userSubscriptions = this.subscriptions.get(userId);
    if (userSubscriptions) {
      const index = userSubscriptions.findIndex(sub => sub.endpoint === endpoint);
      if (index > -1) {
        userSubscriptions.splice(index, 1);
        logger.info(`Push subscription removed for user: ${userId}`);
      }
      
      if (userSubscriptions.length === 0) {
        this.subscriptions.delete(userId);
      }
    }
  }

  async sendPushNotification(
    userId: string,
    notification: {
      title: string;
      body: string;
      icon?: string;
      badge?: string;
      data?: any;
    }
  ): Promise<void> {
    const userSubscriptions = this.subscriptions.get(userId);
    if (!userSubscriptions || userSubscriptions.length === 0) {
      logger.warn(`No push subscriptions found for user: ${userId}`);
      return;
    }

    const payload = JSON.stringify({
      notification: {
        title: notification.title,
        body: notification.body,
        icon: notification.icon || '/logo.svg',
        badge: notification.badge || '/logo.svg',
        data: notification.data || {},
        timestamp: new Date().toISOString()
      }
    });

    const results = await Promise.allSettled(
      userSubscriptions.map(async (subscription) => {
        try {
          await webpush.sendNotification(subscription, payload);
          return { success: true, endpoint: subscription.endpoint };
        } catch (error) {
          logger.error(`Push notification failed for ${subscription.endpoint}:`, error);
          return { success: false, endpoint: subscription.endpoint, error };
        }
      })
    );

    // Remove failed subscriptions
    const failedSubscriptions = results
      .filter((result) => result.status === 'fulfilled' && !result.value.success)
      .map((result) => (result as PromiseFulfilledResult<{ success: boolean; endpoint: string }>).value.endpoint);

    failedSubscriptions.forEach(endpoint => {
      this.unsubscribe(userId, endpoint);
    });

    const successCount = results.filter(r => r.status === 'fulfilled' && (r as PromiseFulfilledResult<{ success: boolean }>).value.success).length;
    logger.info(`Push notification sent to ${successCount}/${userSubscriptions.length} subscriptions for user: ${userId}`);
  }

  async sendBroadcastNotification(notification: {
    title: string;
    body: string;
    icon?: string;
    badge?: string;
    data?: any;
  }): Promise<void> {
    const allSubscriptions = Array.from(this.subscriptions.values()).flat();
    
    if (allSubscriptions.length === 0) {
      logger.warn('No push subscriptions found for broadcast');
      return;
    }

    const payload = JSON.stringify({
      notification: {
        title: notification.title,
        body: notification.body,
        icon: notification.icon || '/logo.svg',
        badge: notification.badge || '/logo.svg',
        data: notification.data || {},
        timestamp: new Date().toISOString()
      }
    });

    const results = await Promise.allSettled(
      allSubscriptions.map(async (subscription) => {
        try {
          await webpush.sendNotification(subscription, payload);
          return { success: true, endpoint: subscription.endpoint };
        } catch (error) {
          logger.error(`Broadcast push notification failed for ${subscription.endpoint}:`, error);
          return { success: false, endpoint: subscription.endpoint, error };
        }
      })
    );

    const successCount = results.filter(r => r.status === 'fulfilled' && (r as PromiseFulfilledResult<{ success: boolean }>).value.success).length;
    logger.info(`Broadcast push notification sent to ${successCount}/${allSubscriptions.length} subscriptions`);
  }

  getUserSubscriptions(userId: string): PushSubscription[] {
    return this.subscriptions.get(userId) || [];
  }

  removeUserSubscriptions(userId: string): void {
    this.subscriptions.delete(userId);
    logger.info(`All push subscriptions removed for user: ${userId}`);
  }

  // Helper methods for common notifications
  async notifyWelcome(userId: string, userName: string): Promise<void> {
    await this.sendPushNotification(userId, {
      title: 'Welcome to JWB CORE!',
      body: `Hi ${userName}, welcome to the JWB CORE platform. Get started by exploring our compliance features.`,
      data: { type: 'welcome' }
    });
  }

  async notifyEmailVerification(userId: string): Promise<void> {
    await this.sendPushNotification(userId, {
      title: 'Email Verification Required',
      body: 'Please verify your email address to unlock full access to your account.',
      data: { type: 'email_verification' }
    });
  }

  async notifyNewsletterUpdate(userId: string, subject: string): Promise<void> {
    await this.sendPushNotification(userId, {
      title: 'New Newsletter Available',
      body: subject,
      data: { type: 'newsletter' }
    });
  }

  async notifySystemUpdate(userId: string, version: string): Promise<void> {
    await this.sendPushNotification(userId, {
      title: 'System Update Available',
      body: `JWB CORE has been updated to version ${version}. Check out the new features!`,
      data: { type: 'system_update', version }
    });
  }
}

export const pushNotificationService = new PushNotificationService();
