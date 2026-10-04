/**
 * Safe, relevance-ranked access to a user's scanned repository.
 *
 * Security model: the client only ever *names* a workspace. The server decides whether the caller may
 * read it (must live inside that user's own scan directory), refuses secrets/keys, never follows
 * symlinks out of the workspace, and redacts what it returns before it reaches a model.
 */
import { promises as fs } from 'fs';
import * as path from 'path';
import { SENSITIVE_FILE, redactSecrets } from './safety.js';

const IGNORED_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage', '.next', '.turbo', '.venv', 'venv', '__pycache__', 'vendor', '.idea', '.vscode', 'target', 'out']);
const TEXT_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.java', '.kt', '.swift', '.m', '.go', '.rs', '.php', '.rb', '.cs', '.css', '.scss', '.html', '.json', '.md', '.txt', '.yml', '.yaml', '.toml', '.xml', '.plist', '.gradle', '.sql', '.sh', '.ini', '.graphql', '.proto', '.dockerfile']);
const NAMED_TEXT = /^(dockerfile|makefile|readme|license)$/i;

const MAX_FILES = 800;
const MAX_FILE_BYTES = 256 * 1024;

function isInside(root: string, target: string): boolean {
  const rel = path.relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/**
 * Returns the real path of `requested` only if it is a directory inside `allowedRoot`
 * (symlinks resolved on both sides). Anything else returns null.
 */
export async function resolveWorkspace(allowedRoot: string, requested: unknown): Promise<string | null> {
  if (typeof requested !== 'string' || !requested || requested.length > 4096 || requested.includes('\0')) return null;
  try {
    const [root, target] = await Promise.all([fs.realpath(allowedRoot), fs.realpath(path.resolve(requested))]);
    const stat = await fs.stat(target);
    return stat.isDirectory() && isInside(root, target) ? target : null;
  } catch {
    return null;
  }
}

async function walk(root: string): Promise<string[]> {
  const files: string[] = [];
  const queue: string[] = [root];
  while (queue.length && files.length < MAX_FILES) {
    const dir = queue.shift()!;
    const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (files.length >= MAX_FILES) break;
      if (entry.isSymbolicLink()) continue; // never follow links out of the workspace
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) queue.push(full);
      } else if (entry.isFile()) {
        const rel = path.relative(root, full).replace(/\\/g, '/');
        if (SENSITIVE_FILE.test(rel)) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (TEXT_EXT.has(ext) || NAMED_TEXT.test(entry.name)) files.push(full);
      }
    }
  }
  return files;
}

const STOPWORDS = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'when', 'where', 'which', 'your', 'repo', 'repository', 'file', 'files', 'about', 'into', 'show', 'help', 'can', 'using', 'give', 'need', 'please', 'want', 'look', 'how', 'why', 'does', 'should', 'would', 'could', 'fix', 'code', 'make', 'have', 'are', 'you', 'our', 'any', 'all']);

export function extractTerms(query: string): string[] {
  // split camelCase / snake_case so "getPatientRecord" also matches "patient" and "record"
  const spaced = query.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\-./\\]+/g, ' ');
  const terms = spaced.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !STOPWORDS.has(t));
  return Array.from(new Set(terms)).slice(0, 12);
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let idx = haystack.indexOf(needle);
  while (idx !== -1 && count < 50) { count++; idx = haystack.indexOf(needle, idx + needle.length); }
  return count;
}

export interface Snippet {
  path: string;
  startLine: number;
  text: string;
}

function bestWindow(lines: string[], terms: string[], before = 6, after = 22): { start: number; end: number } {
  let bestLine = 0;
  let bestScore = -1;
  for (let i = 0; i < lines.length; i++) {
    const lower = lines[i].toLowerCase();
    let score = 0;
    for (const t of terms) if (lower.includes(t)) score++;
    if (score > bestScore) { bestScore = score; bestLine = i; }
  }
  return { start: Math.max(0, bestLine - before), end: Math.min(lines.length, bestLine + after) };
}

export interface RetrieveOptions {
  maxFiles?: number;
  maxChars?: number;
}

/** Find the files most relevant to `query` and return numbered, redacted excerpts. */
export async function retrieveSnippets(workspace: string, query: string, opts: RetrieveOptions = {}): Promise<Snippet[]> {
  const maxFiles = opts.maxFiles ?? 6;
  let budget = opts.maxChars ?? 9000;
  const terms = extractTerms(query);
  const files = await walk(workspace);
  const scored: Array<{ rel: string; score: number; lines: string[] }> = [];

  for (const file of files) {
    try {
      const stat = await fs.stat(file);
      if (stat.size > MAX_FILE_BYTES || stat.size === 0) continue;
      const content = await fs.readFile(file, 'utf8');
      if (content.includes('\u0000')) continue; // binary
      const rel = path.relative(workspace, file).replace(/\\/g, '/');
      const lowerPath = rel.toLowerCase();
      const lowerContent = content.toLowerCase();

      let score = 0;
      for (const t of terms) {
        if (lowerPath.includes(t)) score += 8;
        const hits = countOccurrences(lowerContent, t);
        if (hits) score += Math.min(hits, 10) + 2;
      }
      // Orientation files only matter when nothing specific matched
      if (/(^|\/)readme(\.md)?$/.test(lowerPath)) score += terms.length ? 1 : 6;
      if (/(^|\/)package\.json$/.test(lowerPath)) score += terms.length ? 1 : 5;
      if (score > 0) scored.push({ rel, score, lines: content.split('\n') });
    } catch {
      /* unreadable: skip */
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const out: Snippet[] = [];
  for (const item of scored.slice(0, maxFiles)) {
    if (budget <= 0) break;
    const { start, end } = bestWindow(item.lines, terms);
    let text = item.lines.slice(start, end).map((l, i) => `${start + i + 1}: ${l}`).join('\n');
    text = redactSecrets(text).slice(0, Math.min(1800, budget));
    budget -= text.length;
    out.push({ path: item.rel, startLine: start + 1, text });
  }
  return out;
}
