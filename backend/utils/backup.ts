import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import { promisify } from 'util';
import mongoose from 'mongoose';
import { logger } from './logger.js';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class BackupService {
  private backupDir: string;
  private retentionDays: number;

  constructor() {
    this.backupDir = path.join(__dirname, '../../backups');
    this.retentionDays = parseInt(process.env.BACKUP_RETENTION_DAYS || '7');
    
    // Create backup directory if it doesn't exist
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }

  async createBackup(): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `backup-${timestamp}.json`;
    const backupFilePath = path.join(this.backupDir, backupFileName);

    try {
      logger.info('Starting database backup...');

      // Get MongoDB URI from environment
      const mongoUri = process.env.MONGODB_URI;
      if (!mongoUri) {
        throw new Error('MONGODB_URI not found in environment variables');
      }

      // Use mongodump if available, otherwise fallback to manual export
      const mongodumpCommand = `mongodump --uri="${mongoUri}" --out="${this.backupDir}/dump-${timestamp}"`;
      
      try {
        await execAsync(mongodumpCommand);
        logger.info('Database backup created using mongodump');
        
        // Create a compressed archive
        const archiveCommand = process.platform === 'win32' 
          ? `powershell Compress-Archive -Path "${this.backupDir}/dump-${timestamp}" -DestinationPath "${backupFilePath}.zip" -Force`
          : `tar -czf "${backupFilePath}.tar.gz" -C "${this.backupDir}" "dump-${timestamp}"`;
        
        await execAsync(archiveCommand);
        
        // Clean up the dump directory
        fs.rmSync(path.join(this.backupDir, `dump-${timestamp}`), { recursive: true, force: true });
        
        return `${backupFilePath}.zip`;
      } catch (mongodumpError) {
        // Fallback to manual export if mongodump fails
        logger.warn('mongodump failed, falling back to manual export');
        return await this.manualExport(backupFilePath);
      }

    } catch (error) {
      logger.logError(error, { context: 'Database Backup' });
      throw error;
    }
  }

  private async manualExport(backupFilePath: string): Promise<string> {
    try {
      // Export User collection
      const User = (await import('../models/User.js')).default;
      const users = await User.find({});
      
      // Export Newsletter collection
      const Newsletter = (await import('../models/Newsletter.js')).default;
      const newsletters = await Newsletter.find({});

      const backupData = {
        timestamp: new Date().toISOString(),
        users: users,
        newsletters: newsletters
      };

      fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2));
      logger.info('Database backup created using manual export');
      
      return backupFilePath;
    } catch (error) {
      logger.logError(error, { context: 'Manual Export' });
      throw error;
    }
  }

  async restoreBackup(backupFilePath: string): Promise<void> {
    try {
      logger.info('Starting database restore...');

      if (backupFilePath.endsWith('.zip') || backupFilePath.endsWith('.tar.gz')) {
        // Extract archive
        const extractCommand = process.platform === 'win32'
          ? `powershell Expand-Archive -Path "${backupFilePath}" -DestinationPath "${this.backupDir}" -Force`
          : `tar -xzf "${backupFilePath}" -C "${this.backupDir}"`;
        
        await execAsync(extractCommand);
        
        // Find the dump directory
        const dumpDir = fs.readdirSync(this.backupDir)
          .find(dir => dir.startsWith('dump-'));
        
        if (dumpDir) {
          const mongoUri = process.env.MONGODB_URI;
          if (!mongoUri) {
            throw new Error('MONGODB_URI not found in environment variables');
          }

          const mongorestoreCommand = `mongorestore --uri="${mongoUri}" --drop "${this.backupDir}/${dumpDir}"`;
          await execAsync(mongorestoreCommand);
          
          // Clean up extracted directory
          fs.rmSync(path.join(this.backupDir, dumpDir), { recursive: true, force: true });
        }
      } else {
        // Restore from JSON backup
        const backupData = JSON.parse(fs.readFileSync(backupFilePath, 'utf-8'));
        
        const User = (await import('../models/User.js')).default;
        const Newsletter = (await import('../models/Newsletter.js')).default;

        // Restore users
        if (backupData.users && Array.isArray(backupData.users)) {
          await User.deleteMany({});
          await User.insertMany(backupData.users);
        }

        // Restore newsletters
        if (backupData.newsletters && Array.isArray(backupData.newsletters)) {
          await Newsletter.deleteMany({});
          await Newsletter.insertMany(backupData.newsletters);
        }
      }

      logger.info('Database restore completed successfully');
    } catch (error) {
      logger.logError(error, { context: 'Database Restore' });
      throw error;
    }
  }

  async cleanupOldBackups(): Promise<void> {
    try {
      const files = fs.readdirSync(this.backupDir);
      const now = Date.now();
      const retentionMs = this.retentionDays * 24 * 60 * 60 * 1000;

      for (const file of files) {
        const filePath = path.join(this.backupDir, file);
        const stats = fs.statSync(filePath);
        const fileAge = now - stats.mtimeMs;

        if (fileAge > retentionMs) {
          fs.unlinkSync(filePath);
          logger.info(`Deleted old backup: ${file}`);
        }
      }

      logger.info('Backup cleanup completed');
    } catch (error) {
      logger.logError(error, { context: 'Backup Cleanup' });
    }
  }

  async scheduleBackups(intervalHours: number = 24): Promise<void> {
    const intervalMs = intervalHours * 60 * 60 * 1000;

    logger.info(`Scheduling automatic backups every ${intervalHours} hours`);

    setInterval(async () => {
      try {
        await this.createBackup();
        await this.cleanupOldBackups();
        logger.info('Automatic backup completed');
      } catch (error) {
        logger.logError(error, { context: 'Automatic Backup' });
      }
    }, intervalMs);

    // Run initial backup
    try {
      await this.createBackup();
      logger.info('Initial backup completed');
    } catch (error) {
      logger.logError(error, { context: 'Initial Backup' });
    }
  }

  listBackups(): string[] {
    try {
      const files = fs.readdirSync(this.backupDir);
      return files.filter(file => 
        file.startsWith('backup-') || file.startsWith('dump-')
      ).sort().reverse();
    } catch (error) {
      logger.logError(error, { context: 'List Backups' });
      return [];
    }
  }
}

export const backupService = new BackupService();
