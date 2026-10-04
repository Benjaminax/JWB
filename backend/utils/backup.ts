import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import readline from 'readline';
import { fileURLToPath } from 'url';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { pipeline } from 'stream/promises';
import mongoose from 'mongoose';
import { logger } from './logger.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Backup file names produced by this service:
//   backup-<stamp>.archive.gz  -> mongodump --archive --gzip   (needs mongodump/mongorestore installed)
//   backup-<stamp>.ndjson.gz   -> built-in export of ALL collections (no external tools needed)
const BACKUP_NAME = /^backup-[\w.-]+\.(archive|ndjson)\.gz$/;

class BackupService {
  private backupDir: string;
  private retentionDays: number;
  private running = false;
  private timer?: NodeJS.Timeout;

  constructor() {
    this.backupDir = process.env.BACKUP_DIR
      ? path.resolve(process.env.BACKUP_DIR)
      : path.join(__dirname, '../../backups');
    this.retentionDays = parseInt(process.env.BACKUP_RETENTION_DAYS || '7', 10) || 7;
    fs.mkdirSync(this.backupDir, { recursive: true });
  }

  /**
   * mongodump/mongorestore accept the connection string through a config file.
   * Using it keeps credentials out of the process list (argv) and out of any shell.
   */
  private writeToolConfig(uri: string): string {
    const file = path.join(os.tmpdir(), `jwb-mongo-${process.pid}-${Date.now()}.yml`);
    fs.writeFileSync(file, `uri: ${JSON.stringify(uri)}\n`, { mode: 0o600 });
    return file;
  }

  async createBackup(): Promise<string> {
    if (this.running) throw new Error('A backup is already in progress');
    this.running = true;
    try {
      const uri = process.env.MONGODB_URI;
      if (!uri) throw new Error('MONGODB_URI not found in environment variables');

      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      logger.info('Starting database backup...');

      // 1) Preferred: mongodump (consistent, handles indexes, all databases/collections)
      const archivePath = path.join(this.backupDir, `backup-${stamp}.archive.gz`);
      const configPath = this.writeToolConfig(uri);
      try {
        await execFileAsync('mongodump', [`--config=${configPath}`, `--archive=${archivePath}`, '--gzip'], {
          timeout: 10 * 60_000,
        });
        logger.info('Database backup created using mongodump', { file: path.basename(archivePath) });
        return archivePath;
      } catch (err: any) {
        fs.rmSync(archivePath, { force: true });
        logger.warn('mongodump unavailable or failed, using built-in export of all collections', {
          reason: err?.code === 'ENOENT' ? 'mongodump not installed' : err?.message,
        });
      } finally {
        fs.rmSync(configPath, { force: true });
      }

      // 2) Fallback: stream EVERY collection to gzip'd NDJSON (EJSON keeps ObjectId/Date types)
      const ndjsonPath = path.join(this.backupDir, `backup-${stamp}.ndjson.gz`);
      try {
        await this.exportAllCollections(ndjsonPath);
      } catch (err) {
        fs.rmSync(ndjsonPath, { force: true });
        throw err;
      }
      logger.info('Database backup created using built-in export', { file: path.basename(ndjsonPath) });
      return ndjsonPath;
    } catch (error) {
      logger.logError(error, { context: 'Database Backup' });
      throw error;
    } finally {
      this.running = false;
    }
  }

  private async exportAllCollections(filePath: string): Promise<void> {
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database is not connected');
    const { EJSON } = mongoose.mongo.BSON;

    async function* lines() {
      const collections = await db!.listCollections({}, { nameOnly: true }).toArray();
      for (const { name } of collections) {
        if (name.startsWith('system.')) continue;
        const cursor = db!.collection(name).find({});
        for await (const doc of cursor) {
          yield EJSON.stringify({ c: name, d: doc }, { relaxed: false }) + '\n';
        }
      }
    }

    const { Readable } = await import('stream');
    await pipeline(Readable.from(lines()), zlib.createGzip(), fs.createWriteStream(filePath, { mode: 0o600 }));
  }

  /** Returns the absolute path only if `name` is a backup this service created. */
  resolveBackupPath(name: string): string | null {
    if (path.basename(name) !== name || !BACKUP_NAME.test(name)) return null;
    const full = path.join(this.backupDir, name);
    return fs.existsSync(full) ? full : null;
  }

  async restoreBackup(backupFilePath: string): Promise<void> {
    const name = path.basename(backupFilePath);
    if (path.dirname(path.resolve(backupFilePath)) !== this.backupDir || !BACKUP_NAME.test(name)) {
      throw new Error('Refusing to restore from a file outside the backup directory');
    }
    try {
      logger.warn('Starting database restore (existing data will be replaced)', { file: name });

      if (name.endsWith('.archive.gz')) {
        const uri = process.env.MONGODB_URI;
        if (!uri) throw new Error('MONGODB_URI not found in environment variables');
        const configPath = this.writeToolConfig(uri);
        try {
          await execFileAsync('mongorestore', [`--config=${configPath}`, `--archive=${backupFilePath}`, '--gzip', '--drop'], {
            timeout: 30 * 60_000,
          });
        } finally {
          fs.rmSync(configPath, { force: true });
        }
      } else {
        await this.importAllCollections(backupFilePath);
      }
      logger.info('Database restore completed successfully');
    } catch (error) {
      logger.logError(error, { context: 'Database Restore' });
      throw error;
    }
  }

  private async importAllCollections(filePath: string): Promise<void> {
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database is not connected');
    const { EJSON } = mongoose.mongo.BSON;

    const rl = readline.createInterface({
      input: fs.createReadStream(filePath).pipe(zlib.createGunzip()),
      crlfDelay: Infinity,
    });

    const BATCH = 500;
    const seen = new Set<string>();
    let currentName = '';
    let batch: any[] = [];

    const flush = async () => {
      if (!currentName || batch.length === 0) return;
      await db.collection(currentName).insertMany(batch, { ordered: false });
      batch = [];
    };

    for await (const line of rl) {
      if (!line.trim()) continue;
      const { c, d } = EJSON.parse(line, { relaxed: false }) as { c: string; d: any };
      if (c !== currentName) {
        await flush();
        currentName = c;
      }
      if (!seen.has(c)) {
        seen.add(c);
        await db.collection(c).deleteMany({}); // replace, do not merge
      }
      batch.push(d);
      if (batch.length >= BATCH) await flush();
    }
    await flush();
  }

  async cleanupOldBackups(): Promise<void> {
    try {
      const files = this.listBackups(); // newest first
      const retentionMs = this.retentionDays * 24 * 60 * 60 * 1000;
      const now = Date.now();

      // Never delete the most recent backup, even if it is old.
      for (const file of files.slice(1)) {
        const filePath = path.join(this.backupDir, file);
        if (now - fs.statSync(filePath).mtimeMs > retentionMs) {
          fs.rmSync(filePath, { force: true });
          logger.info(`Deleted old backup: ${file}`);
        }
      }
    } catch (error) {
      logger.logError(error, { context: 'Backup Cleanup' });
    }
  }

  async scheduleBackups(intervalHours: number = 24): Promise<void> {
    const run = async (label: string) => {
      try {
        await this.createBackup();
        await this.cleanupOldBackups();
        logger.info(`${label} backup completed`);
      } catch (error) {
        logger.logError(error, { context: `${label} Backup` });
      }
    };

    logger.info(`Scheduling automatic backups every ${intervalHours} hours`);
    this.timer = setInterval(() => void run('Automatic'), intervalHours * 60 * 60 * 1000);
    this.timer.unref();
    await run('Initial');
  }

  /** Stop the scheduler (called during graceful shutdown). */
  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  listBackups(): string[] {
    try {
      return fs
        .readdirSync(this.backupDir)
        .filter((f) => BACKUP_NAME.test(f))
        .sort()
        .reverse();
    } catch (error) {
      logger.logError(error, { context: 'List Backups' });
      return [];
    }
  }
}

export const backupService = new BackupService();
