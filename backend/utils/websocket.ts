import { WebSocketServer, WebSocket } from 'ws';
import { logger } from './logger.js';

interface WebSocketClient extends WebSocket {
  userId?: string;
}

class WebSocketService {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, WebSocketClient[]> = new Map();

  initialize(server: any): void {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocketClient, req) => {
      const userId = this.extractUserId(req);
      
      if (userId) {
        ws.userId = userId;
        
        // Add client to user's client list
        if (!this.clients.has(userId)) {
          this.clients.set(userId, []);
        }
        this.clients.get(userId)!.push(ws);
        
        logger.info(`WebSocket client connected for user: ${userId}`);
        
        // Send welcome message
        this.sendToUser(userId, {
          type: 'connected',
          message: 'WebSocket connection established',
          timestamp: new Date().toISOString()
        });
      }

      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleMessage(ws, data);
        } catch (error) {
          logger.error('WebSocket message error:', error);
        }
      });

      ws.on('close', () => {
        if (userId) {
          this.removeClient(userId, ws);
          logger.info(`WebSocket client disconnected for user: ${userId}`);
        }
      });

      ws.on('error', (error) => {
        logger.error('WebSocket error:', error);
      });
    });

    logger.info('WebSocket server initialized');
  }

  private extractUserId(req: any): string | null {
    try {
      const token = req.headers['sec-websocket-protocol'] as string;
      if (token) {
        // In a real implementation, verify the JWT token
        // For now, we'll use a simple approach
        return token; // This should be the user ID from verified token
      }
      return null;
    } catch (error) {
      logger.error('Error extracting user ID:', error);
      return null;
    }
  }

  private handleMessage(ws: WebSocketClient, data: any): void {
    const { type, payload } = data;

    switch (type) {
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
        break;
      case 'subscribe':
        // Handle subscription to specific channels
        this.handleSubscribe(ws, payload);
        break;
      default:
        logger.warn('Unknown WebSocket message type:', type);
    }
  }

  private handleSubscribe(ws: WebSocketClient, payload: any): void {
    const { channels } = payload;
    // Implement channel subscription logic
    logger.info(`Client subscribed to channels:`, channels);
    ws.send(JSON.stringify({
      type: 'subscribed',
      channels,
      timestamp: new Date().toISOString()
    }));
  }

  private removeClient(userId: string, ws: WebSocketClient): void {
    const userClients = this.clients.get(userId);
    if (userClients) {
      const index = userClients.indexOf(ws);
      if (index > -1) {
        userClients.splice(index, 1);
      }
      
      if (userClients.length === 0) {
        this.clients.delete(userId);
      }
    }
  }

  sendToUser(userId: string, data: any): void {
    const userClients = this.clients.get(userId);
    if (userClients) {
      const message = JSON.stringify(data);
      userClients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    }
  }

  broadcast(data: any): void {
    if (!this.wss) return;
    
    const message = JSON.stringify(data);
    this.wss.clients.forEach((client: WebSocketClient) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  sendNotification(userId: string, notification: any): void {
    this.sendToUser(userId, {
      type: 'notification',
      data: notification,
      timestamp: new Date().toISOString()
    });
  }

  sendNewsletterUpdate(subscriberCount: number): void {
    this.broadcast({
      type: 'newsletter_update',
      data: { subscriberCount },
      timestamp: new Date().toISOString()
    });
  }

  sendUserUpdate(userId: string, userData: any): void {
    this.sendToUser(userId, {
      type: 'user_update',
      data: userData,
      timestamp: new Date().toISOString()
    });
  }

  /** Close all sockets and the WebSocket server (used during graceful shutdown). */
  close(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.wss) return resolve();
      for (const client of this.wss.clients) {
        client.close(1001, 'Server shutting down');
      }
      this.wss.close(() => resolve());
      this.clients.clear();
    });
  }

  getConnectedUsers(): string[] {
    return Array.from(this.clients.keys());
  }

  getUserConnectionCount(userId: string): number {
    return this.clients.get(userId)?.length || 0;
  }
}

export const webSocketService = new WebSocketService();
