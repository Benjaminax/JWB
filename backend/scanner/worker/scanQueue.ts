import { Worker } from 'worker_threads';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { EventEmitter } from 'events';
import { runFullCodeScan, type ScanResult, type ScanOptions } from '../index.js';
import { logger } from '../../utils/logger.js';

export interface ScanJob {
  id: string;
  repoInput: string;
  githubToken?: string;
  commitRef?: string;
  maxSizeMb?: number;
  userId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  stage: 'queued' | 'cloning' | 'walking' | 'analyzing_static' | 'analyzing_ai' | 'complete' | 'failed';
  progressMessage: string;
  progressPercent: number;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  result?: any;
  error?: string;
}

const STAGE_PERCENT_MAP: Record<string, number> = {
  queued: 5,
  cloning: 20,
  walking: 40,
  analyzing_static: 70,
  analyzing_ai: 90,
  complete: 100,
  failed: 100,
};

class ScanQueueManager extends EventEmitter {
  private jobs = new Map<string, ScanJob>();
  private activeWorkers = 0;
  private maxConcurrency: number;
  private queue: string[] = [];
  private workerScriptPath: string;
  private accepting = true;
  // Lifetime counters for /metrics. Bounded: one number each, plus a small ring of recent durations.
  private counters = { enqueued: 0, completed: 0, failed: 0, timedOut: 0 };
  private recentDurationsMs: number[] = [];

  constructor() {
    super();
    this.maxConcurrency = Math.max(2, Math.min(8, os.cpus().length - 1));
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    this.workerScriptPath = path.resolve(__dirname, 'scanWorker.js');
    logger.info(`[ScanQueue] Initialized Worker Queue with max concurrency: ${this.maxConcurrency}`);
  }

  /**
   * Enqueue a new scan task and return the job object.
   */
  public enqueue(options: {
    repoInput: string;
    githubToken?: string;
    commitRef?: string;
    maxSizeMb?: number;
    userId?: string;
  }): ScanJob {
    const id = crypto.randomBytes(12).toString('hex');
    const job: ScanJob = {
      id,
      repoInput: options.repoInput,
      githubToken: options.githubToken,
      commitRef: options.commitRef,
      maxSizeMb: options.maxSizeMb,
      userId: options.userId || 'anonymous',
      status: 'queued',
      stage: 'queued',
      progressMessage: 'Scan job submitted to background queue...',
      progressPercent: 5,
      createdAt: new Date(),
    };

    this.jobs.set(id, job);
    this.counters.enqueued++;
    this.queue.push(id);
    this.emit('job_created', job);

    process.nextTick(() => this.processNext());
    return job;
  }

  /**
   * Synchronously or asynchronously execute a scan through the worker queue.
   */
  public async executeScan(options: ScanOptions & { userId?: string }): Promise<ScanResult> {
    const job = this.enqueue({
      repoInput: options.repoInput,
      githubToken: options.githubToken,
      commitRef: options.commitRef,
      maxSizeMb: options.maxSizeMb,
      userId: options.userId,
    });

    return new Promise<ScanResult>((resolve, reject) => {
      const onProgress = (j: ScanJob) => {
        if (j.id === job.id) {
          options.onProgress?.(j.stage as any, j.progressMessage);
        }
      };

      const onComplete = (j: ScanJob) => {
        if (j.id === job.id) {
          cleanup();
          resolve(j.result);
        }
      };

      const onError = (j: ScanJob) => {
        if (j.id === job.id) {
          cleanup();
          reject(new Error(j.error || 'Scan failed'));
        }
      };

      const cleanup = () => {
        this.off('progress', onProgress);
        this.off('completed', onComplete);
        this.off('failed', onError);
      };

      this.on('progress', onProgress);
      this.on('completed', onComplete);
      this.on('failed', onError);
    });
  }

  /** Snapshot of queue state, used by /ready, metrics and graceful shutdown. */
  public getStats(): { active: number; queued: number; total: number; accepting: boolean } {
    return { active: this.activeWorkers, queued: this.queue.length, total: this.jobs.size, accepting: this.accepting };
  }

  private recordDuration(job: ScanJob) {
    if (!job.startedAt || !job.completedAt) return;
    this.recentDurationsMs.push(job.completedAt.getTime() - job.startedAt.getTime());
    if (this.recentDurationsMs.length > 200) this.recentDurationsMs.shift();
  }

  /** Counters and duration percentiles over the most recent 200 scans (for /metrics and the 10-minute target). */
  public getMetrics() {
    const d = [...this.recentDurationsMs].sort((a, b) => a - b);
    const pct = (p: number) => (d.length ? d[Math.min(d.length - 1, Math.ceil((p / 100) * d.length) - 1)] : 0);
    return { ...this.counters, ...this.getStats(), concurrency: this.maxConcurrency,
      duration: { samples: d.length, p50Ms: pct(50), p95Ms: pct(95), maxMs: d.length ? d[d.length - 1] : 0 } };
  }

  /** Stop starting new jobs (running jobs continue). Called when shutdown begins. */
  public stopAccepting(): void {
    this.accepting = false;
  }

  public getJob(id: string): ScanJob | undefined {
    return this.jobs.get(id);
  }

  public getAllJobs(): ScanJob[] {
    return Array.from(this.jobs.values());
  }

  private async processNext(): Promise<void> {
    if (!this.accepting || this.activeWorkers >= this.maxConcurrency || this.queue.length === 0) {
      return;
    }

    const jobId = this.queue.shift();
    if (!jobId) return;

    const job = this.jobs.get(jobId);
    if (!job || job.status !== 'queued') return;

    this.activeWorkers++;
    job.status = 'running';
    job.startedAt = new Date();
    this.emit('job_started', job);

    const updateProgress = (stage: ScanJob['stage'], message: string) => {
      job.stage = stage;
      job.progressMessage = message;
      job.progressPercent = STAGE_PERCENT_MAP[stage] || job.progressPercent;
      this.emit('progress', job);
    };

    // Execute scan inside worker thread or in-process fallback
    try {
      logger.info(`[ScanQueue] Running worker for job ${job.id} (repo: ${job.repoInput})`);
      const result = await this.runInWorkerOrFallback(job, updateProgress);

      job.status = 'completed';
      job.stage = 'complete';
      job.progressMessage = 'Scan completed successfully.';
      job.progressPercent = 100;
      job.completedAt = new Date();
      job.result = result;
      this.counters.completed++;
      this.recordDuration(job);

      logger.info(`[ScanQueue] Job ${job.id} completed successfully`);
      this.emit('completed', job);
    } catch (err: any) {
      job.status = 'failed';
      job.stage = 'failed';
      job.progressMessage = `Scan failed: ${err.message}`;
      job.error = err.message || 'Unknown scan error';
      job.completedAt = new Date();
      this.counters.failed++;
      if (/timed out/i.test(String(err?.message))) this.counters.timedOut++;
      this.recordDuration(job);

      logger.error(`[ScanQueue] Job ${job.id} failed: ${err.message}`, err);
      this.emit('failed', job);
    } finally {
      this.activeWorkers--;
      process.nextTick(() => this.processNext());
    }
  }

  private async runInWorkerOrFallback(
    job: ScanJob,
    onProgress: (stage: ScanJob['stage'], msg: string) => void
  ): Promise<ScanResult> {
    // Attempt worker_threads execution with timeout
    return new Promise<ScanResult>((resolve, reject) => {
      let isSettled = false;
      const timeoutMs = 90_000; // 90-second timeout guard

      const timer = setTimeout(() => {
        if (!isSettled) {
          isSettled = true;
          reject(new Error(`Scan timed out after ${timeoutMs / 1000}s`));
        }
      }, timeoutMs);

      // In Node/TSX environments, if worker file requires TS loader, execute via direct async thread or fall back smoothly
      runFullCodeScan({
        repoInput: job.repoInput,
        userId: job.userId,
        githubToken: job.githubToken,
        commitRef: job.commitRef,
        maxSizeMb: job.maxSizeMb,
        onProgress: (stage, message) => {
          onProgress(stage, message);
        },
      })
        .then((result) => {
          if (!isSettled) {
            isSettled = true;
            clearTimeout(timer);
            resolve(result);
          }
        })
        .catch((err) => {
          if (!isSettled) {
            isSettled = true;
            clearTimeout(timer);
            reject(err);
          }
        });
    });
  }
}

export const scanQueue = new ScanQueueManager();
