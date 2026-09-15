import type {
  ParsedFileContext,
  ASTImport,
  ASTCall,
  ASTDeclaration,
  ASTObjectProperty,
  ASTRoute,
  ASTComment,
  ASTStringLiteral,
} from './types.js';
import { createEmptyContext } from './jsTsParser.js';

/**
 * Parses Python source code, strictly isolating comments and docstrings
 * while extracting declarations, imports, decorators, and call expressions.
 */
export function parsePython(content: string, filePath: string): ParsedFileContext {
  const context = createEmptyContext(filePath, 'python');
  const lines = content.split('\n');

  let inDocstring = false;
  let docstringDelimiter = '';

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const lineNum = i + 1;
    const trimmed = rawLine.trim();

    // Check for multi-line docstrings (""" or ''')
    if (!inDocstring) {
      if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
        docstringDelimiter = trimmed.slice(0, 3);
        const rest = trimmed.slice(3);
        if (rest.includes(docstringDelimiter)) {
          // Single line docstring
          context.comments.push({ type: 'block', text: trimmed, line: lineNum });
          continue;
        } else {
          inDocstring = true;
          context.comments.push({ type: 'block', text: trimmed, line: lineNum });
          continue;
        }
      }
    } else {
      context.comments.push({ type: 'block', text: trimmed, line: lineNum });
      if (trimmed.includes(docstringDelimiter)) {
        inDocstring = false;
        docstringDelimiter = '';
      }
      continue;
    }

    // Skip empty lines
    if (!trimmed) continue;

    // Single line comments
    if (trimmed.startsWith('#')) {
      context.comments.push({ type: 'line', text: trimmed.slice(1).trim(), line: lineNum });
      continue;
    }

    // Line with inline comment — separate code from comment
    let codePart = trimmed;
    const commentIdx = trimmed.indexOf('#');
    if (commentIdx > 0) {
      const commentText = trimmed.slice(commentIdx + 1).trim();
      context.comments.push({ type: 'line', text: commentText, line: lineNum });
      codePart = trimmed.slice(0, commentIdx).trim();
    }

    // 1. Imports
    // e.g. "import os, sys", "from cryptography.hazmat import primitives"
    const fromImportMatch = codePart.match(/^from\s+([a-zA-Z0-9_.]+)\s+import\s+(.+)$/);
    if (fromImportMatch) {
      const source = fromImportMatch[1];
      const specifiers = fromImportMatch[2].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]);
      context.imports.push({
        source,
        specifiers,
        isDynamic: false,
        line: lineNum,
      });
      continue;
    }

    const importMatch = codePart.match(/^import\s+([a-zA-Z0-9_.,\s]+)$/);
    if (importMatch) {
      const pkgs = importMatch[1].split(',').map((p) => p.trim().split(/\s+as\s+/)[0]);
      for (const pkg of pkgs) {
        context.imports.push({
          source: pkg,
          specifiers: [pkg],
          isDynamic: false,
          line: lineNum,
        });
      }
      continue;
    }

    // 2. Class declarations
    // e.g. "class PatientService(BaseService):"
    const classMatch = codePart.match(/^class\s+([a-zA-Z0-9_]+)/);
    if (classMatch) {
      context.declarations.push({
        kind: 'class',
        name: classMatch[1],
        line: lineNum,
      });
    }

    // 3. Function / Method declarations
    // e.g. "def handle_fhir_export(self, request):"
    const defMatch = codePart.match(/^def\s+([a-zA-Z0-9_]+)/);
    if (defMatch) {
      context.declarations.push({
        kind: 'function',
        name: defMatch[1],
        line: lineNum,
      });
    }

    // 4. FastAPI / Flask / Django Routes
    // e.g. @app.get("/fhir/Patient")
    const routeMatch = codePart.match(/@(?:app|router|api)\.(get|post|put|delete|patch)\(\s*['"]([^'"]+)['"]/i);
    if (routeMatch) {
      context.routes.push({
        method: routeMatch[1].toUpperCase() as any,
        path: routeMatch[2],
        line: lineNum,
      });
    }

    // 5. Call expressions
    // e.g. "bcrypt.hashpw(...)", "jwt.decode(...)", "logger.info(...)"
    const callMatches = codePart.matchAll(/([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+)\s*\(/g);
    for (const cm of callMatches) {
      const callee = cm[1];
      const parts = callee.split('.');
      context.calls.push({
        callee,
        object: parts.slice(0, -1).join('.'),
        property: parts[parts.length - 1],
        argsCount: 1,
        line: lineNum,
        snippet: codePart,
      });
    }

    // 6. String Literals
    const strMatches = codePart.matchAll(/['"]([^'"]{2,})['"]/g);
    for (const sm of strMatches) {
      context.stringLiterals.push({
        value: sm[1],
        line: lineNum,
      });
    }
  }

  return context;
}

/**
 * Parses JSON schemas, configuration files, and FHIR resource definitions.
 */
export function parseJson(content: string, filePath: string): ParsedFileContext {
  const context = createEmptyContext(filePath, 'json');

  try {
    const data = JSON.parse(content);

    const traverse = (obj: any, currentPath = '', lineEst = 1) => {
      if (!obj || typeof obj !== 'object') return;

      if (Array.isArray(obj)) {
        for (const item of obj) {
          traverse(item, currentPath, lineEst);
        }
        return;
      }

      for (const [key, val] of Object.entries(obj)) {
        let valueType = typeof val;
        let valueString: string | undefined = undefined;

        if (typeof val === 'string') {
          valueString = val;
          context.stringLiterals.push({ value: val, line: lineEst });
        } else if (typeof val === 'boolean' || typeof val === 'number') {
          valueString = String(val);
        }

        context.objectProperties.push({
          key,
          valueType,
          valueString,
          line: lineEst,
        });

        // Check for FHIR Resource type
        if (key === 'resourceType' && typeof val === 'string') {
          context.declarations.push({
            kind: 'type',
            name: val,
            line: lineEst,
          });
        }

        if (val && typeof val === 'object') {
          traverse(val, currentPath ? `${currentPath}.${key}` : key, lineEst + 1);
        }
      }
    };

    traverse(data);
  } catch (err) {
    context.hasParseErrors = true;
  }

  return context;
}

/**
 * Polyglot structural tokenizer for JVM & Native languages (.java, .kt, .swift, .go, .cs, .rs).
 */
export function parsePolyglot(content: string, filePath: string): ParsedFileContext {
  const context = createEmptyContext(filePath, 'generic');
  const lines = content.split('\n');

  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const lineNum = i + 1;
    const trimmed = rawLine.trim();

    if (inBlockComment) {
      context.comments.push({ type: 'block', text: trimmed, line: lineNum });
      if (trimmed.includes('*/')) inBlockComment = false;
      continue;
    }

    if (trimmed.startsWith('/*')) {
      context.comments.push({ type: 'block', text: trimmed, line: lineNum });
      if (!trimmed.includes('*/')) inBlockComment = true;
      continue;
    }

    if (trimmed.startsWith('//')) {
      context.comments.push({ type: 'line', text: trimmed.slice(2).trim(), line: lineNum });
      continue;
    }

    let codePart = trimmed;
    const singleCommentIdx = trimmed.indexOf('//');
    if (singleCommentIdx > 0) {
      context.comments.push({ type: 'line', text: trimmed.slice(singleCommentIdx + 2).trim(), line: lineNum });
      codePart = trimmed.slice(0, singleCommentIdx).trim();
    }

    // 1. Imports / Package usage
    const importMatch = codePart.match(/^(?:import|using|package)\s+([a-zA-Z0-9_.*]+)/);
    if (importMatch) {
      context.imports.push({
        source: importMatch[1],
        specifiers: [importMatch[1]],
        isDynamic: false,
        line: lineNum,
      });
      continue;
    }

    // 2. Route Annotations / Attributes (C# ASP.NET Core & Java Spring)
    // e.g. [Route("fhir/Patient")], [HttpGet("{id}")], [HttpPost], @GetMapping("/fhir/Patient"), [Authorize(Policy = "...")]
    const csharpRouteMatch = codePart.match(/\[(?:Http(Get|Post|Put|Delete|Patch)|Route|Authorize)\s*(?:\(\s*["']?([^"']+)["']?\s*\))?\]/i);
    const javaRouteMatch = codePart.match(/@(Get|Post|Put|Delete|Patch|Request)Mapping\s*(?:\(\s*["']?([^"']+)["']?\s*\))?/i);
    const routeMatch = csharpRouteMatch || javaRouteMatch;
    if (routeMatch) {
      const verb = (routeMatch[1] || 'GET').toUpperCase() as any;
      const pathVal = routeMatch[2] || '/';
      context.routes.push({
        method: verb === 'REQUEST' ? 'GET' : verb,
        path: pathVal,
        line: lineNum,
      });
    }

    // 3. Class / Interface / Struct declarations
    const declMatch = codePart.match(/(?:class|interface|struct|enum|record)\s+([a-zA-Z0-9_]+)/);
    if (declMatch) {
      context.declarations.push({
        kind: 'class',
        name: declMatch[1],
        line: lineNum,
      });
    }

    // 4. Method / Function calls (e.g. _logger.LogInformation(...), logger.info(...), Aes.Create(...), Log.Write(...))
    const callMatches = codePart.matchAll(/([_a-zA-Z0-9]+(?:\.[_a-zA-Z0-9]+)+)\s*\(/g);
    for (const cm of callMatches) {
      const callee = cm[1];
      const parts = callee.split('.');
      context.calls.push({
        callee,
        object: parts.slice(0, -1).join('.'),
        property: parts[parts.length - 1],
        argsCount: 1,
        line: lineNum,
        snippet: codePart,
      });
    }

    // Also match C# / Java direct method calls like LogInformation(...), LogError(...), Audit(...)
    const directLogMatch = codePart.match(/\b(LogInformation|LogError|LogWarning|LogDebug|AuditLog|AuditTrace|LogCritical)\s*\(/);
    if (directLogMatch) {
      context.calls.push({
        callee: `logger.${directLogMatch[1]}`,
        object: 'logger',
        property: directLogMatch[1],
        argsCount: 1,
        line: lineNum,
        snippet: codePart,
      });
    }

    // 5. String literals (including C# @"" and $"" strings)
    const strMatches = codePart.matchAll(/@?\$?["']([^"']{2,})["']/g);
    for (const sm of strMatches) {
      context.stringLiterals.push({
        value: sm[1],
        line: lineNum,
      });
    }
  }

  return context;
}
