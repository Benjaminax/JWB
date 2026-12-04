import fs from 'fs/promises';
import path from 'path';
import { stripCommentsAndStrings } from './utils/sanitizer.js';
import type { ParsedFileContext } from './ast/types.js';
import { getFileAST } from './ast/index.js';

export { getFileAST };

/** Source file extensions to include in analysis */
const INCLUDE_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.py', '.java', '.kt', '.kts',
  '.swift', '.m', '.h', '.hpp', '.c', '.cpp', '.dart',
  '.go', '.rs', '.rb', '.php', '.cs',
  '.json', '.jsonld', '.yaml', '.yml', '.toml', '.xml', '.cql',
  '.md', '.mdx', '.txt',
  '.sh', '.bash', '.zsh',
  '.gradle', '.podspec',
  '.xcprivacy', '.plist',
  '.sql', '.graphql', '.gql',
  '.html', '.css', '.scss', '.sass', '.less',
  '.dockerfile', 'dockerfile',
]);

/** Special filenames (no standard extension or dot-prefixed config files) to include */
const SPECIAL_INCLUDE_FILES = new Set([
  'dockerfile', 'makefile', 'gemfile', 'podfile', 'fastfile', 'appfile', 'procfile',
  '.env', '.env.example', '.env.sample', '.gitignore', '.dockerignore', '.gitlab-ci.yml',
]);

/** Directory names to skip entirely */
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out',
  '.next', '.nuxt', '.svelte-kit', '.vite',
  'vendor', 'bower_components', '__pycache__', '.pytest_cache',
  'target', 'bin', 'obj', '.gradle', 'coverage',
  '.nyc_output', '.cache', 'tmp', 'temp', 'logs',
  '.turbo', '.parcel-cache', 'android/.gradle',
  'ios/Pods', 'ios/build',
]);

/** Filenames to skip (exact match) */
const SKIP_FILES = new Set([
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
  'bun.lockb', 'composer.lock', 'Gemfile.lock',
  'Cargo.lock', 'go.sum', 'poetry.lock',
]);

/** Max bytes to read per file — prevents OOM on huge files */
const MAX_FILE_BYTES = 80_000;

/** Max total files to walk */
const MAX_FILES = 3_000;

export interface WalkedFile {
  /** Absolute path */
  absolutePath: string;
  /** Relative path from repo root */
  relativePath: string;
  /** File extension (lowercase, with dot) */
  ext: string;
  /** Raw file content (truncated if > MAX_FILE_BYTES) */
  content: string;
  /** Sanitized content without comments/strings for clean static pattern scanning */
  sanitizedContent: string;
  /** Size in bytes */
  sizeBytes: number;
  /** Was the content truncated? */
  truncated: boolean;
  /** Parsed AST Context (lazily or eagerly populated) */
  ast?: ParsedFileContext;
}

export interface RestrictedFile {
  relativePath: string;
  reason: 'git_lfs_pointer' | 'oversized_file' | 'binary_file' | 'read_error' | 'github_upload_limit';
  details: string;
  sizeBytes?: number;
}

export interface WalkResult {
  files: WalkedFile[];
  totalFiles: number;
  skippedFiles: number;
  restrictedFiles: RestrictedFile[];
  rootPath: string;
}

function shouldSkipDir(name: string): boolean {
  const lower = name.toLowerCase();
  if (lower === '.github') return false;
  return SKIP_DIRS.has(lower) || name.startsWith('.');
}

function shouldIncludeFile(name: string): boolean {
  if (SKIP_FILES.has(name)) return false;
  const lower = name.toLowerCase();
  if (SPECIAL_INCLUDE_FILES.has(lower)) return true;
  const ext = path.extname(name).toLowerCase();
  if (!ext) return false;
  return INCLUDE_EXTENSIONS.has(ext);
}

/**
 * Walk a directory and return all source files with their contents.
 */
export async function walkRepo(rootPath: string, onProgress?: (msg: string) => void): Promise<WalkResult> {
  const files: WalkedFile[] = [];
  const restrictedFiles: RestrictedFile[] = [];
  let skippedFiles = 0;
  let totalSeen = 0;

  async function walk(dirPath: string): Promise<void> {
    if (files.length >= MAX_FILES) return;

    const entries = await fs.readdir(dirPath, { withFileTypes: true }).catch(() => null);
    if (!entries) return;
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    for (const entry of entries) {
      if (files.length >= MAX_FILES) break;

      const fullPath = path.join(dirPath, entry.name);
      const relPath = path.relative(rootPath, fullPath).replace(/\\/g, '/');

      if (entry.isDirectory()) {
        if (!shouldSkipDir(entry.name)) {
          await walk(fullPath);
        }
        continue;
      }

      if (!entry.isFile()) continue;
      totalSeen++;

      if (!shouldIncludeFile(entry.name)) {
        skippedFiles++;
        continue;
      }

      try {
        const stat = await fs.stat(fullPath);
        const sizeBytes = stat.size;

        // Skip empty files and very large binary-like files
        if (sizeBytes === 0) {
          skippedFiles++;
          continue;
        }

        if (sizeBytes > 5_000_000) {
          skippedFiles++;
          restrictedFiles.push({
            relativePath: relPath,
            reason: 'oversized_file',
            details: `File size (${(sizeBytes / 1_024 / 1_024).toFixed(2)} MB) exceeds GitHub/scanner limit of 5MB.`,
            sizeBytes,
          });
          continue;
        }

        // Check if file is accessible
        if (!stat.isFile()) {
          skippedFiles++;
          continue;
        }

        const buffer = await fs.readFile(fullPath);

        // Check for Git LFS pointer files
        const contentPreview = buffer.slice(0, 128).toString('utf-8');
        if (contentPreview.includes('version https://git-lfs.github.com')) {
          // This is a Git LFS pointer file - the actual content is stored elsewhere
          skippedFiles++;
          restrictedFiles.push({
            relativePath: relPath,
            reason: 'git_lfs_pointer',
            details: 'Git LFS pointer file detected. Actual media/large asset was not uploaded directly or pulled by git-lfs.',
            sizeBytes,
          });
          continue;
        }

        // Quick binary check — if there are too many null bytes, skip
        const sample = buffer.slice(0, 1024);
        let nullCount = 0;
        for (const byte of sample) {
          if (byte === 0) nullCount++;
        }
        if (nullCount > 20) {
          skippedFiles++;
          restrictedFiles.push({
            relativePath: relPath,
            reason: 'binary_file',
            details: 'Binary payload detected. Static text scan skipped.',
            sizeBytes,
          });
          continue;
        }

        let content = buffer.toString('utf-8');
        const truncated = Buffer.byteLength(content, 'utf-8') > MAX_FILE_BYTES;
        if (truncated) {
          content = content.slice(0, MAX_FILE_BYTES) + '\n... [truncated]';
        }

        files.push({
          absolutePath: fullPath,
          relativePath: relPath,
          ext: path.extname(entry.name).toLowerCase(),
          content,
          sanitizedContent: stripCommentsAndStrings(content, path.extname(entry.name).toLowerCase()),
          sizeBytes,
          truncated,
        });

        if (files.length % 100 === 0) {
          onProgress?.(`Walking files... ${files.length} collected`);
        }
      } catch (err: any) {
        skippedFiles++;
        restrictedFiles.push({
          relativePath: relPath,
          reason: 'read_error',
          details: `Could not read file: ${err?.message || 'Permission or I/O error'}`,
        });
      }
    }
  }

  onProgress?.('Starting file walk...');
  await walk(rootPath);
  onProgress?.(`File walk complete: ${files.length} files collected (${restrictedFiles.length} restricted/skipped artifacts tracked)`);

  return {
    files,
    totalFiles: files.length,
    skippedFiles,
    restrictedFiles,
    rootPath,
  };
}
