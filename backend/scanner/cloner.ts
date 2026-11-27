import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { logger } from '../utils/logger.js';

const execFileAsync = promisify(execFile);

export interface ClonerOptions {
  /** GitHub "owner/repo" or full https URL */
  repoInput: string;
  /** GitHub PAT for private repos — optional */
  githubToken?: string;
  /** Optional commit SHA or tag to check out */
  commitRef?: string;
  /** Max clone size in MB before aborting (default 1000) */
  maxSizeMb?: number;
  /** Timeout in ms (default 180000) */
  timeoutMs?: number;
  /** Base directory to clone into */
  baseDir?: string;
}

export interface ClonerResult {
  /** Absolute path to the cloned (or validated local) directory */
  repoPath: string;
  /** true = we cloned it (should be cleaned up later), false = user-provided local path */
  wasCloned: boolean;
  /** Repo owner/name if known */
  repoName: string;
  /** Default branch */
  branch?: string;
  /** Checked-out commit SHA (from git rev-parse HEAD) */
  commitSha?: string;
}

export function getUserScanBaseDir(userId: string): string {
  const userDirectory = crypto.createHash('sha256').update(userId).digest('hex').slice(0, 24);
  return path.join(process.cwd(), 'scans', 'users', userDirectory);
}

export function getGitHubRepoCachePath(owner: string, repoName: string, userId?: string): string {
  const folderName = `repo_${owner}_${repoName}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
  const baseDir = userId ? getUserScanBaseDir(userId) : path.join(process.cwd(), 'scans');
  return path.join(baseDir, folderName);
}

/**
 * Normalise a user-supplied input into either:
 *   - A validated local absolute path
 *   - A GitHub {owner, repoName, cloneUrl}
 *
 * NOTE: The returned cloneUrl is always a clean HTTPS URL — the token is
 * NEVER embedded here. Credentials are injected out-of-band via GIT_ASKPASS
 * (see buildGitEnvWithAuth) to prevent the token appearing in process args
 * or OS audit logs.
 */
export function parseRepoInput(input: string): {
  type: 'local';
  path: string;
} | {
  type: 'github';
  owner: string;
  repoName: string;
  cloneUrl: string;
} {
  if (!input || typeof input !== 'string') {
    throw new Error('Repository input is required and must be a string.');
  }

  const trimmed = input.trim();
  if (trimmed.length === 0 || trimmed.length > 500) {
    throw new Error('Repository input length is invalid (must be 1–500 characters).');
  }

  // Reject inputs with null bytes or control characters
  if (/[\0\r\n\t]/.test(trimmed)) {
    throw new Error('Repository input contains illegal control characters.');
  }

  // Detect local paths: starts with drive letter (Windows), /, ./, ../, dot ".", or existing directory path on disk
  if (
    trimmed === '.' ||
    trimmed === '..' ||
    /^[A-Za-z]:[\\/]/.test(trimmed) ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../') ||
    trimmed.startsWith('.\\') ||
    trimmed.startsWith('..\\')
  ) {
    const resolvedPath = path.resolve(trimmed);
    if (path.basename(resolvedPath).startsWith('-')) {
      throw new Error('Local directory path cannot start with a hyphen (-).');
    }
    return { type: 'local', path: resolvedPath };
  }

  // Check if input resolves directly to an existing local directory on disk
  try {
    const resolvedPath = path.resolve(trimmed);
    if (fsSync.existsSync(resolvedPath) && fsSync.statSync(resolvedPath).isDirectory()) {
      if (path.basename(resolvedPath).startsWith('-')) {
        throw new Error('Local directory path cannot start with a hyphen (-).');
      }
      return { type: 'local', path: resolvedPath };
    }
  } catch {
    // Ignore and proceed to GitHub URL validation
  }

  // Allowlist validation for GitHub repository inputs to prevent CLI flag injection in execFile
  // Valid formats: "owner/repo", "github.com/owner/repo", "https://github.com/owner/repo", "https://github.com/owner/repo.git"
  const GITHUB_INPUT_REGEX = /^(https?:\/\/(www\.)?github\.com\/)?([a-zA-Z0-9][-a-zA-Z0-9_]{0,38})\/([a-zA-Z0-9._-]{1,100})(\.git)?$/i;

  const match = trimmed.match(GITHUB_INPUT_REGEX);
  if (!match) {
    throw new Error(`Invalid GitHub repository input: "${trimmed}". Must match "owner/repo" or a valid GitHub URL (e.g. "https://github.com/owner/repo"). CLI flags or un-sanitized symbols are prohibited.`);
  }

  const owner = match[3];
  const repoName = match[4];

  if (owner.startsWith('-') || repoName.startsWith('-')) {
    throw new Error('GitHub owner and repository name cannot start with a hyphen (-).');
  }

  // Clean URL — token is NEVER embedded here (see buildGitEnvWithAuth)
  const cloneUrl = `https://github.com/${owner}/${repoName}.git`;

  return { type: 'github', owner, repoName, cloneUrl };
}

/**
 * Read the checked-out HEAD commit SHA (returns undefined if not a git repo).
 */
async function readHeadSha(repoPath: string): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: repoPath, timeout: 5000 });
    const sha = stdout.trim();
    return /^[0-9a-f]{7,40}$/i.test(sha) ? sha : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Check that git is available on the system PATH.
 */
async function checkGitAvailable(): Promise<void> {
  try {
    await execFileAsync('git', ['--version']);
  } catch {
    throw new Error('git is not installed or not found on PATH. Please install git and restart the server.');
  }
}

/**
 * Build a safe git credential environment using GIT_ASKPASS.
 *
 * The GitHub token is written to a small, mode-0700 executable shell script
 * in the OS temp directory. Git calls the script when it needs a password;
 * the script simply echoes the token. This keeps the token entirely out of
 * the process argument list (visible in /proc/<pid>/cmdline on Linux) and
 * system audit logs.
 *
 * Returns { env, cleanup } where:
 *   env     — environment overrides to pass to execFileAsync
 *   cleanup — call after clone (success or failure) to delete the temp script
 */
async function buildGitEnvWithAuth(token: string): Promise<{
  env: NodeJS.ProcessEnv;
  cleanup: () => Promise<void>;
}> {
  const isWindows = process.platform === 'win32';
  const ext = isWindows ? '.bat' : '.sh';

  // Windows .bat: echo the token directly.
  // POSIX sh: single-quote the token so it is not shell-expanded.
  const scriptContent = isWindows
    ? `@echo off\necho ${token}\n`
    : `#!/bin/sh\necho '${token}'\n`;

  const tmpFile = path.join(
    os.tmpdir(),
    `git-askpass-${crypto.randomBytes(8).toString('hex')}${ext}`,
  );

  await fs.writeFile(tmpFile, scriptContent, { mode: 0o700 });

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_ASKPASS: tmpFile,          // git calls this script for credentials
    GIT_TERMINAL_PROMPT: '0',     // never block waiting for interactive input
    GIT_CONFIG_NOSYSTEM: '1',     // ignore system-level credential helpers
  };

  const cleanup = async (): Promise<void> => {
    await fs.unlink(tmpFile).catch(() => { /* already removed — fine */ });
  };

  return { env, cleanup };
}

const SKIP_SIZE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out',
  '.next', '.nuxt', '.svelte-kit', '.vite',
  'vendor', 'bower_components', '__pycache__', '.pytest_cache',
  'target', 'bin', 'obj', '.gradle', 'coverage',
  '.nyc_output', '.cache', 'tmp', 'temp', 'logs',
]);

/**
 * Get the size of a directory in MB.
 */
async function getDirSizeMb(dirPath: string): Promise<number> {
  let total = 0;
  const entries = await fs.readdir(dirPath, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (entry.isDirectory() && SKIP_SIZE_DIRS.has(entry.name)) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      total += await getDirSizeMb(full);
    } else {
      const stat = await fs.stat(full).catch(() => null);
      if (stat) total += stat.size;
    }
  }
  return total / (1024 * 1024);
}

/**
 * Clone a repo or validate a local path.
 * Returns the directory where source files live.
 */
export async function cloneOrResolve(opts: ClonerOptions): Promise<ClonerResult> {
  const {
    repoInput,
    githubToken,
    commitRef,
    maxSizeMb = 1000,
    timeoutMs = 180_000,
    baseDir,
  } = opts;

  if (commitRef !== undefined) {
    const trimmedRef = commitRef.trim();
    if (!trimmedRef || trimmedRef.length > 200 || trimmedRef.startsWith('-') || !/^[a-zA-Z0-9._\/-]+$/.test(trimmedRef)) {
      throw new Error('Invalid commit/tag reference.');
    }
  }
  const normalizedCommitRef = commitRef?.trim() || undefined;

  const parsed = parseRepoInput(repoInput);

  // ── Local path ─────────────────────────────────────────────────────────────
  if (parsed.type === 'local') {
    try {
      const stat = await fs.stat(parsed.path);
      if (!stat.isDirectory()) {
        throw new Error(`Local path exists but is not a directory: ${parsed.path}`);
      }
    } catch (err: any) {
      if (err.code === 'ENOENT') {
        throw new Error(`Local path does not exist: ${parsed.path}`);
      }
      throw err;
    }
    const sizeMb = await getDirSizeMb(parsed.path);
    if (sizeMb > maxSizeMb) {
      throw new Error(`Directory is ${Math.round(sizeMb)}MB which exceeds the ${maxSizeMb}MB limit.`);
    }
    const commitSha = await readHeadSha(parsed.path);
    logger.info(`[Cloner] Using local path: ${parsed.path} (${Math.round(sizeMb)}MB)`);
    return {
      repoPath: parsed.path,
      wasCloned: false,
      repoName: path.basename(parsed.path),
      commitSha,
    };
  }

  // ── GitHub clone ──────────────────────────────────────────────────────────
  await checkGitAvailable();

  // Build secure git auth environment if a token was provided.
  // The token goes into a temp GIT_ASKPASS script — never into the URL.
  let gitEnv: NodeJS.ProcessEnv | undefined;
  let cleanupAuth: (() => Promise<void>) | undefined;
  if (githubToken) {
    const auth = await buildGitEnvWithAuth(githubToken);
    gitEnv = auth.env;
    cleanupAuth = auth.cleanup;
    logger.info('[Cloner] GIT_ASKPASS credential script written to temp file');
  }

  const targetDir = baseDir
    ? path.join(baseDir, `repo_${parsed.owner}_${parsed.repoName}`.replace(/[^a-zA-Z0-9_.-]/g, '_'))
    : getGitHubRepoCachePath(parsed.owner, parsed.repoName);

  try {
    // Check if directory and .git exist
    const exists = await fs.stat(targetDir).then(s => s.isDirectory()).catch(() => false);
    const hasGit = exists && await fs.stat(path.join(targetDir, '.git')).then(s => s.isDirectory()).catch(() => false);

    if (exists && hasGit) {
      if (normalizedCommitRef) {
        logger.info(`[Cloner] Repository cache hit: ${targetDir}. Checking out requested ref ${normalizedCommitRef} without resetting to origin/HEAD.`);
        try {
          await execFileAsync('git', ['fetch', '--depth', '1', 'origin', normalizedCommitRef], { cwd: targetDir, timeout: timeoutMs, env: gitEnv });
          await execFileAsync('git', ['checkout', '--force', 'FETCH_HEAD'], { cwd: targetDir, timeout: timeoutMs, env: gitEnv });
        } catch {
          // Fallback: fetch full or try direct checkout if already present
          await execFileAsync('git', ['fetch', 'origin', normalizedCommitRef], { cwd: targetDir, timeout: timeoutMs, env: gitEnv }).catch(() => {});
          await execFileAsync('git', ['checkout', '--force', normalizedCommitRef], { cwd: targetDir, timeout: timeoutMs, env: gitEnv });
        }
      } else {
        logger.info(`[Cloner] Repository cache hit: ${targetDir}. Running git fetch and reset for fast update.`);
        try {
          await execFileAsync('git', ['fetch', '--depth', '1'], { cwd: targetDir, timeout: timeoutMs, env: gitEnv });
          await execFileAsync('git', ['reset', '--hard', 'origin/HEAD'], { cwd: targetDir, timeout: timeoutMs, env: gitEnv });
          logger.info('[Cloner] Fast update via git fetch + reset successful');
        } catch (updateErr: unknown) {
          const updateErrMsg = updateErr instanceof Error ? updateErr.message : String(updateErr);
          logger.warn(`[Cloner] Fast update failed: ${updateErrMsg}. Attempting pull.`);
          try {
            await execFileAsync('git', ['pull', '--depth', '1'], { cwd: targetDir, timeout: timeoutMs, env: gitEnv });
            logger.info('[Cloner] Git pull fallback successful');
          } catch (pullErr: unknown) {
            const pullErrMsg = pullErr instanceof Error ? pullErr.message : String(pullErr);
            logger.warn(`[Cloner] Cache update failed completely: ${pullErrMsg}. Cleaning and re-cloning...`);
            await fs.rm(targetDir, { recursive: true, force: true }).catch(() => {});
            await fs.mkdir(targetDir, { recursive: true });
            await performClone(parsed.cloneUrl, targetDir, timeoutMs, gitEnv);
          }
        }
      }
    } else {
      // Fresh clone
      if (exists) {
        await fs.rm(targetDir, { recursive: true, force: true }).catch(() => {});
      }
      await fs.mkdir(targetDir, { recursive: true });
      logger.info(`[Cloner] Fresh clone of ${parsed.owner}/${parsed.repoName} → ${targetDir}`);
      await performClone(parsed.cloneUrl, targetDir, timeoutMs, gitEnv);
      if (normalizedCommitRef) {
        await execFileAsync('git', ['fetch', '--depth', '1', 'origin', normalizedCommitRef], { cwd: targetDir, timeout: timeoutMs, env: gitEnv });
        await execFileAsync('git', ['checkout', '--force', 'FETCH_HEAD'], { cwd: targetDir, timeout: timeoutMs, env: gitEnv });
      }
    }
  } finally {
    // Always delete the temp credential script — even if clone threw
    if (cleanupAuth) {
      await cleanupAuth();
      logger.info('[Cloner] GIT_ASKPASS credential script deleted');
    }
  }

  // Size guard — after clone
  const sizeMb = await getDirSizeMb(targetDir);
  if (sizeMb > maxSizeMb) {
    await fs.rm(targetDir, { recursive: true, force: true }).catch(() => {});
    throw new Error(`Repository is ${Math.round(sizeMb)}MB which exceeds the ${maxSizeMb}MB limit.`);
  }

  const commitSha = await readHeadSha(targetDir);
  logger.info(`[Cloner] Clone/update complete: ${Math.round(sizeMb)}MB${commitSha ? ` (HEAD ${commitSha.slice(0, 7)})` : ''}`);

  return {
    repoPath: targetDir,
    wasCloned: true,
    repoName: `${parsed.owner}/${parsed.repoName}`,
    commitSha,
  };
}

/**
 * Perform a shallow clone, gracefully ignoring Windows checkout warnings/failures.
 * @param gitEnv Optional environment overrides (e.g. GIT_ASKPASS for auth).
 */
async function performClone(
  cloneUrl: string,
  targetDir: string,
  timeoutMs: number,
  gitEnv?: NodeJS.ProcessEnv,
): Promise<void> {
  const execOpts = { timeout: timeoutMs, ...(gitEnv ? { env: gitEnv } : {}) };

  try {
    // Try blobless clone first
    await execFileAsync('git', [
      'clone',
      '--depth', '1',
      '--single-branch',
      '--filter=blob:none',
      cloneUrl,
      targetDir,
    ], execOpts);
    logger.info('[Cloner] Blobless clone successful');
  } catch (bloblessErr: unknown) {
    const errObj = bloblessErr as { stderr?: string; message?: string };
    const errText = errObj.stderr || errObj.message || String(bloblessErr);
    const isCheckoutErr = /checkout failed|restore|invalid argument|cannot create/i.test(errText);
    if (isCheckoutErr) {
      logger.warn(`[Cloner] Blobless clone had checkout issues but was cloned successfully: ${errText}`);
      return;
    }

    logger.warn(`[Cloner] Blobless clone failed: ${errText}. Falling back to regular shallow clone.`);
    await fs.rm(targetDir, { recursive: true, force: true }).catch(() => {});
    await fs.mkdir(targetDir, { recursive: true });

    try {
      await execFileAsync('git', [
        'clone',
        '--depth', '1',
        '--single-branch',
        cloneUrl,
        targetDir,
      ], execOpts);
      logger.info('[Cloner] Regular shallow clone successful');
    } catch (regularErr: unknown) {
      const regErrObj = regularErr as { stderr?: string; message?: string };
      const regErrText = regErrObj.stderr || regErrObj.message || String(regularErr);
      const isRegularCheckoutErr = /checkout failed|restore|invalid argument|cannot create/i.test(regErrText);
      if (isRegularCheckoutErr) {
        logger.warn(`[Cloner] Regular shallow clone had checkout issues but was cloned successfully: ${regErrText}`);
        return;
      }
      // Scrub any credential leakage from error messages before logging/throwing
      const msg = regErrText.replace(/https?:\/\/[^@]+@/g, 'https://***@');
      throw new Error(`git clone failed: ${msg}`);
    }
  }
}

/**
 * Remove a cloned directory from disk.
 */
export async function cleanup(repoPath: string, force: boolean = false): Promise<void> {
  if (!force && process.env.SCAN_CLEANUP === 'false') {
    return;
  }
  try {
    await fs.rm(repoPath, { recursive: true, force: true });
    logger.info(`[Cloner] Cleaned up: ${repoPath}`);
  } catch (err) {
    logger.warn(`[Cloner] Cleanup failed for ${repoPath}: ${err}`);
  }
}

/**
 * Recursively remove all downloaded repositories in the scans directory.
 * Ensures zero local scan storage when exiting or disconnecting.
 */
export async function clearAllClonedScans(baseDir?: string): Promise<void> {
  const scansDir = baseDir || path.join(process.cwd(), 'scans');
  try {
    const entries = await fs.readdir(scansDir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const fullPath = path.join(scansDir, entry.name);
      await fs.rm(fullPath, { recursive: true, force: true }).catch((err) => {
        logger.warn(`[Cloner] Failed to delete ${fullPath}: ${err.message || err}`);
      });
    }
    logger.info(`[Cloner] Successfully cleared all local scans from: ${scansDir}`);
  } catch (err: any) {
    logger.warn(`[Cloner] Error clearing scans directory: ${err.message || err}`);
  }
}

export async function clearUserClonedScans(userId: string): Promise<void> {
  const userScanDirectory = getUserScanBaseDir(userId);
  try {
    await fs.rm(userScanDirectory, { recursive: true, force: true });
    logger.info(`[Cloner] Cleared local scans for user ${userId}`);
  } catch (err: any) {
    logger.warn(`[Cloner] Failed to clear user scans: ${err.message || err}`);
  }
}


