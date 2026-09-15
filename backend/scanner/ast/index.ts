import type { ParsedFileContext } from './types.js';
import { parseJsTs, createEmptyContext } from './jsTsParser.js';
import { parsePython, parseJson, parsePolyglot } from './polyglotParser.js';

export * from './types.js';
export { createEmptyContext, parseJsTs } from './jsTsParser.js';
export { parsePython, parseJson, parsePolyglot } from './polyglotParser.js';

const astCache = new WeakMap<object, ParsedFileContext>();

/**
 * Given file content and relative path/extension, parse and return the AST context.
 */
export function parseFileAST(content: string, filePath: string): ParsedFileContext {
  if (!content) return createEmptyContext(filePath);

  const lower = filePath.toLowerCase();

  // JavaScript / TypeScript / JSX / TSX
  if (lower.endsWith('.ts') || lower.endsWith('.tsx') || lower.endsWith('.js') || lower.endsWith('.jsx') || lower.endsWith('.mjs') || lower.endsWith('.cjs')) {
    return parseJsTs(content, filePath);
  }

  // Python
  if (lower.endsWith('.py')) {
    return parsePython(content, filePath);
  }

  // JSON / JSON-LD / FHIR schemas
  if (lower.endsWith('.json') || lower.endsWith('.jsonld')) {
    return parseJson(content, filePath);
  }

  // JVM, Native, Polyglot (.java, .kt, .swift, .go, .cs, .rs, .cpp, .c)
  if (
    lower.endsWith('.java') ||
    lower.endsWith('.kt') ||
    lower.endsWith('.kts') ||
    lower.endsWith('.swift') ||
    lower.endsWith('.go') ||
    lower.endsWith('.cs') ||
    lower.endsWith('.rs') ||
    lower.endsWith('.php') ||
    lower.endsWith('.rb')
  ) {
    return parsePolyglot(content, filePath);
  }

  // Default empty context for unparsed file types
  return createEmptyContext(filePath);
}

/**
 * Get or compute cached AST context for a WalkedFile object.
 */
export function getFileAST(file: { content: string; relativePath: string }): ParsedFileContext {
  if (file && typeof file === 'object') {
    const cached = astCache.get(file as object);
    if (cached) return cached;

    const parsed = parseFileAST(file.content, file.relativePath);
    astCache.set(file as object, parsed);
    return parsed;
  }
  return parseFileAST((file as any).content, (file as any).relativePath);
}
