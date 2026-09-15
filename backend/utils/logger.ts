import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Log levels
export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  DEBUG = 'DEBUG'
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  meta?: any;
}

class Logger {
  private logFile: string;
  private logDir: string;

  constructor() {
    this.logDir = path.join(__dirname, '../../logs');
    this.logFile = path.join(this.logDir, 'app.log');
    
    // Create logs directory if it doesn't exist
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private formatLog(entry: LogEntry): string {
    const metaStr = entry.meta ? ` | ${JSON.stringify(entry.meta)}` : '';
    return `[${entry.timestamp}] [${entry.level}] ${entry.message}${metaStr}`;
  }

  private writeLog(entry: LogEntry) {
    const logLine = this.formatLog(entry);
    
    // Console output
    console.log(logLine);
    
    // File output
    try {
      fs.appendFileSync(this.logFile, logLine + '\n');
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  info(message: string, meta?: any) {
    this.writeLog({
      timestamp: new Date().toISOString(),
      level: LogLevel.INFO,
      message,
      meta
    });
  }

  warn(message: string, meta?: any) {
    this.writeLog({
      timestamp: new Date().toISOString(),
      level: LogLevel.WARN,
      message,
      meta
    });
  }

  error(message: string, meta?: any) {
    this.writeLog({
      timestamp: new Date().toISOString(),
      level: LogLevel.ERROR,
      message,
      meta
    });
  }

  debug(message: string, meta?: any) {
    if (process.env.NODE_ENV === 'development') {
      this.writeLog({
        timestamp: new Date().toISOString(),
        level: LogLevel.DEBUG,
        message,
        meta
      });
    }
  }

  // Log API requests
  logRequest(req: any, res: any, duration: number) {
    this.info('API Request', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  }

  // Log errors with context
  logError(error: any, context?: any) {
    this.error(error.message || 'Unknown error', {
      stack: error.stack,
      ...context
    });
  }
}

export const logger = new Logger();
