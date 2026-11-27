import { webSocketService } from './websocket.js';
import { logger } from './logger.js';
import path from 'path';

export interface Notification {
  id: string;
  userId: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  data?: any;
  read: boolean;
  createdAt: Date;
}

class NotificationService {
  private notifications: Map<string, Notification[]> = new Map();

  createNotification(
    userId: string,
    type: 'info' | 'success' | 'warning' | 'error',
    title: string,
    message: string,
    data?: any
  ): Notification {
    const notification: Notification = {
      id: this.generateId(),
      userId,
      type,
      title,
      message,
      data,
      read: false,
      createdAt: new Date()
    };

    // Store notification
    if (!this.notifications.has(userId)) {
      this.notifications.set(userId, []);
    }
    this.notifications.get(userId)!.push(notification);

    // Send real-time notification via WebSocket (with error handling)
    try {
      if (webSocketService && typeof webSocketService.sendNotification === 'function') {
        webSocketService.sendNotification(userId, notification);
      } else {
        logger.warn(`WebSocket service not available for user ${userId}`);
      }
    } catch (error) {
      logger.warn(`Failed to send WebSocket notification for user ${userId}:`, error);
      // Continue even if WebSocket fails - notification is still stored
    }

    logger.info(`Notification created for user ${userId}: ${title}`);
    return notification;
  }

  getUserNotifications(userId: string): Notification[] {
    try {
      return this.notifications.get(userId) || [];
    } catch (error) {
      logger.error(`Error getting notifications for user ${userId}:`, error);
      return [];
    }
  }

  markAsRead(userId: string, notificationId: string): boolean {
    try {
      const notifications = this.notifications.get(userId);
      if (!notifications) return false;

      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = true;
        return true;
      }
      return false;
    } catch (error) {
      logger.error(`Error marking notification as read for user ${userId}:`, error);
      return false;
    }
  }

  markAllAsRead(userId: string): void {
    try {
      const notifications = this.notifications.get(userId);
      if (notifications) {
        notifications.forEach(n => n.read = true);
      }
    } catch (error) {
      logger.error(`Error marking all notifications as read for user ${userId}:`, error);
    }
  }

  deleteNotification(userId: string, notificationId: string): boolean {
    try {
      const notifications = this.notifications.get(userId);
      if (!notifications) return false;

      const index = notifications.findIndex(n => n.id === notificationId);
      if (index > -1) {
        notifications.splice(index, 1);
        return true;
      }
      return false;
    } catch (error) {
      logger.error(`Error deleting notification for user ${userId}:`, error);
      return false;
    }
  }

  clearOldNotifications(userId: string, daysToKeep: number = 30): void {
    const notifications = this.notifications.get(userId);
    if (!notifications) return;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const filtered = notifications.filter(n => n.createdAt > cutoffDate);
    this.notifications.set(userId, filtered);
  }

  // Notification templates
  notifyWelcome(userId: string, userName: string): void {
    this.createNotification(
      userId,
      'success',
      'Welcome to JWB CORE!',
      `Hi ${userName}, welcome to the JWB CORE platform. Get started by exploring our compliance features.`
    );
  }

  notifyEmailVerification(userId: string): void {
    this.createNotification(
      userId,
      'info',
      'Email Verification Required',
      'Please verify your email address to unlock full access to your account.'
    );
  }

  notifyPasswordReset(userId: string): void {
    this.createNotification(
      userId,
      'warning',
      'Password Reset',
      'Your password has been reset. If you didn\'t request this change, please contact support immediately.'
    );
  }

  notifyNewsletterSubscription(userId: string, email: string): void {
    this.createNotification(
      userId,
      'success',
      'Newsletter Subscription',
      `You have successfully subscribed to the JWB CORE newsletter with ${email}`
    );
  }

  notifyBackupCompleted(userId: string, backupPath: string): void {
    this.createNotification(
      userId,
      'success',
      'Backup Completed',
      `Database backup has been completed successfully. Location: ${backupPath}`
    );
  }

  notifyBackupFailed(userId: string, error: string): void {
    this.createNotification(
      userId,
      'error',
      'Backup Failed',
      `Database backup failed: ${error}`
    );
  }

  notifySystemUpdate(userId: string, version: string): void {
    this.createNotification(
      userId,
      'info',
      'System Update',
      `JWB CORE has been updated to version ${version}. Check out the new features!`
    );
  }

  notifySecurityAlert(userId: string, alert: string): void {
    this.createNotification(
      userId,
      'error',
      'Security Alert',
      alert
    );
  }

  /**
   * Automatically dispatch all scan findings, static engine errors, App Store gaps,
   * and GitHub restriction warnings directly to the user's Inbox.
   */
  dispatchScanIssuesToInbox(userId: string, scanResult: any): void {
    const repoName = scanResult.repoName || 'Repository';
    const overallScore = typeof scanResult.overallScore === 'number' ? scanResult.overallScore : 0;
    const fileIssues: Array<{ path: string; line: number; message: string; severity: 'error' | 'warning'; engine: string }> = scanResult.fileIssues || [];
    const restrictedFiles: Array<{ relativePath: string; reason: string; details: string }> = scanResult.restrictedFiles || [];
    const appStoreGaps = scanResult.appStoreReadiness?.gapAnalysis?.blocking || [];

    // 1. Overall Scan Summary Notification (aligned with 90/70/50 readiness band thresholds)
    const scoreStatus =
      overallScore >= 90 ? 'Gold Readiness Band' :
      overallScore >= 70 ? 'Silver Readiness Band' :
      overallScore >= 50 ? 'Bronze Readiness Band' :
      'Below Readiness Threshold';
    const summaryType = overallScore >= 70 ? 'success' : overallScore >= 50 ? 'warning' : 'error';
    
    this.createNotification(
      userId,
      summaryType,
      `Scan Completed: ${repoName}`,
      `Repository scored ${overallScore}/100 (${scoreStatus}). ${scanResult.totalIssues || fileIssues.length} total findings surfaced.`,
      { repoName, overallScore, totalIssues: scanResult.totalIssues || fileIssues.length }
    );

    // 2. Dispatch individual inbox items for Blocking / Error level issues (high priority)
    const errorIssues = fileIssues.filter(i => i.severity === 'error');
    const processedErrors = new Set<string>();

    for (const issue of errorIssues.slice(0, 15)) { // Cap individual items to prevent spamming inbox
      const key = `${issue.engine}:${issue.path}:${issue.message}`;
      if (processedErrors.has(key)) continue;
      processedErrors.add(key);

      this.createNotification(
        userId,
        'error',
        `Compliance Violation [${issue.engine}]: ${path.basename(issue.path)}`,
        `File: ${issue.path}${issue.line ? ` (Line ${issue.line})` : ''}\nIssue: ${issue.message}`,
        { repoName, path: issue.path, line: issue.line, engine: issue.engine, severity: 'error' }
      );
    }

    // 3. Dispatch individual inbox items for App Store Blocking Gaps
    for (const gap of appStoreGaps.slice(0, 5)) {
      this.createNotification(
        userId,
        'error',
        `App Store Blocking Requirement: ${gap.checkName || gap.checkId}`,
        `Platform: ${gap.platform || 'iOS/Android'}\nPolicy: ${gap.policy}\nRemediation: ${gap.remediation}`,
        { repoName, gapId: gap.checkId, platform: gap.platform, severity: 'error' }
      );
    }

    // 4. Group GitHub Restriction & File Warning Summaries
    const warningIssues = fileIssues.filter(i => i.severity === 'warning');
    if (warningIssues.length > 0 || restrictedFiles.length > 0) {
      const lfsCount = restrictedFiles.filter(r => r.reason === 'git_lfs_pointer').length;
      const oversizedCount = restrictedFiles.filter(r => r.reason === 'oversized_file').length;
      
      let warningText = `${warningIssues.length} file warnings detected during analysis.`;
      if (restrictedFiles.length > 0) {
        warningText += ` ${restrictedFiles.length} files were skipped due to GitHub/scanner limits (${lfsCount} LFS pointers, ${oversizedCount} oversized files).`;
      }

      this.createNotification(
        userId,
        'warning',
        `Scan Advisories & File Restrictions: ${repoName}`,
        warningText,
        { repoName, warningCount: warningIssues.length, restrictedCount: restrictedFiles.length }
      );
    }
  }

  private generateId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Broadcast notifications to all connected users
  broadcastSystemNotification(
    type: 'info' | 'success' | 'warning' | 'error',
    title: string,
    message: string
  ): void {
    try {
      if (webSocketService && typeof webSocketService.broadcast === 'function') {
        const notification = {
          type: 'system_notification',
          data: {
            type,
            title,
            message,
            timestamp: new Date().toISOString()
          }
        };
        webSocketService.broadcast(notification);
        logger.info(`System notification broadcast: ${title}`);
      } else {
        logger.warn(`WebSocket service not available for system broadcast`);
      }
    } catch (error) {
      logger.warn(`Failed to broadcast system notification:`, error);
    }
  }
}

export const notificationService = new NotificationService();
