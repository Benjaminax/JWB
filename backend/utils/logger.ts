import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  DEBUG = 'DEBUG',
}

const ORDER: Record<LogLevel, number> = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40 };
const SENSITIVE_KEY = /pass(word)?|secret|token|authorization|cookie|api[-_]?key|credential/i;

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  meta?: unknown;
}

/** Make meta safe to print: serialise Errors, drop circular refs, redact secrets. */
function sanitize(value: unknown, seen = new WeakSet<object>(), depth = 0): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value as object)) return '[Circular]';
  if (depth > 6) return '[Truncated]';
  seen.add(value as object);
  if (Array.isArray(value)) return value.map((v) => sanitize(v, seen, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = SENSITIVE_KEY.test(k) ? '[REDACTED]' : sanitize(v, seen, depth + 1);
  }
  return out;
}

class Logger {
  private fileStream?: fs.WriteStream;
  private minLevel: number;
  private json: boolean;

  constructor() {
    const isProd = process.env.NODE_ENV === 'production';
    const configured = (process.env.LOG_LEVEL || (process.env.NODE_ENV === 'development' ? 'debug' : 'info')).toUpperCase();
    this.minLevel = ORDER[configured as LogLevel] ?? ORDER.INFO;
    this.json = process.env.LOG_FORMAT ? process.env.LOG_FORMAT === 'json' : isProd;

    // File logging is opt-in. In containers, log to stdout and let the platform collect it.
    if (process.env.LOG_TO_FILE === 'true') {
      const dir = process.env.LOG_DIR || path.join(__dirname, '../../logs');
      try {
        fs.mkdirSync(dir, { recursive: true });
        this.fileStream = fs.createWriteStream(path.join(dir, 'app.log'), { flags: 'a' });
        this.fileStream.on('error', (err) => {
          console.error('Log file stream error, disabling file logging:', err.message);
          this.fileStream = undefined;
        });
      } catch (err) {
        console.error('Failed to initialise log file:', err);
      }
    }
  }

  private format(entry: LogEntry): string {
    if (this.json) {
      return JSON.stringify({
        time: entry.timestamp,
        level: entry.level.toLowerCase(),
        msg: entry.message,
        ...(entry.meta !== undefined ? { meta: entry.meta } : {}),
      });
    }
    const metaStr = entry.meta !== undefined ? ` | ${JSON.stringify(entry.meta)}` : '';
    return `[${entry.timestamp}] [${entry.level}] ${entry.message}${metaStr}`;
  }

  private write(level: LogLevel, message: string, meta?: unknown) {
    if (ORDER[level] < this.minLevel) return;
    const line = this.format({
      timestamp: new Date().toISOString(),
      level,
      message,
      meta: meta === undefined ? undefined : sanitize(meta),
    });
    (level === LogLevel.ERROR ? process.stderr : process.stdout).write(line + '\n');
    this.fileStream?.write(line + '\n'); // async, does not block the event loop
  }

  info(message: string, meta?: any) { this.write(LogLevel.INFO, message, meta); }
  warn(message: string, meta?: any) { this.write(LogLevel.WARN, message, meta); }
  error(message: string, meta?: any) { this.write(LogLevel.ERROR, message, meta); }
  debug(message: string, meta?: any) { this.write(LogLevel.DEBUG, message, meta); }

  logRequest(req: any, res: any, duration: number) {
    this.info('API Request', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get?.('user-agent'),
    });
  }

  logError(error: any, context?: any) {
    this.error(error?.message || 'Unknown error', { stack: error?.stack, ...context });
  }
}

export const logger = new Logger();
