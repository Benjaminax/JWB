import { parse } from '@babel/parser';
import type {
  ASTImport,
  ASTCall,
  ASTDeclaration,
  ASTObjectProperty,
  ASTRoute,
  ASTComment,
  ASTStringLiteral,
  ParsedFileContext,
} from './types.js';

export function createEmptyContext(filePath: string, language: ParsedFileContext['language'] = 'generic'): ParsedFileContext {
  const imports: ASTImport[] = [];
  const calls: ASTCall[] = [];
  const declarations: ASTDeclaration[] = [];
  const objectProperties: ASTObjectProperty[] = [];
  const routes: ASTRoute[] = [];
  const comments: ASTComment[] = [];
  const stringLiterals: ASTStringLiteral[] = [];

  const matchesPattern = (target: string, pattern: RegExp | string): boolean => {
    if (typeof pattern === 'string') {
      return target.toLowerCase().includes(pattern.toLowerCase());
    }
    return pattern.test(target);
  };

  return {
    filePath,
    language,
    hasParseErrors: false,
    imports,
    calls,
    declarations,
    objectProperties,
    routes,
    comments,
    stringLiterals,

    hasImport(pkgPattern: RegExp | string) {
      return imports.some((i) => matchesPattern(i.source, pkgPattern) || i.specifiers.some((s) => matchesPattern(s, pkgPattern)));
    },
    hasCall(calleePattern: RegExp | string) {
      return calls.some((c) => matchesPattern(c.callee, calleePattern));
    },
    findCalls(calleePattern: RegExp | string) {
      return calls.filter((c) => matchesPattern(c.callee, calleePattern));
    },
    hasDeclaration(namePattern: RegExp | string, kind?: ASTDeclaration['kind']) {
      return declarations.some((d) => (!kind || d.kind === kind) && matchesPattern(d.name, namePattern));
    },
    findDeclarations(namePattern: RegExp | string, kind?: ASTDeclaration['kind']) {
      return declarations.filter((d) => (!kind || d.kind === kind) && matchesPattern(d.name, namePattern));
    },
    hasObjectProperty(keyPattern: RegExp | string, valuePattern?: RegExp | string) {
      return objectProperties.some((p) => {
        const keyMatch = matchesPattern(p.key, keyPattern);
        if (!keyMatch) return false;
        if (valuePattern === undefined) return true;
        return p.valueString ? matchesPattern(p.valueString, valuePattern) : false;
      });
    },
    findObjectProperties(keyPattern: RegExp | string, valuePattern?: RegExp | string) {
      return objectProperties.filter((p) => {
        const keyMatch = matchesPattern(p.key, keyPattern);
        if (!keyMatch) return false;
        if (valuePattern === undefined) return true;
        return p.valueString ? matchesPattern(p.valueString, valuePattern) : false;
      });
    },
    hasRoute(pathPattern: RegExp | string, method?: string) {
      return routes.some((r) => (!method || r.method.toLowerCase() === method.toLowerCase()) && matchesPattern(r.path, pathPattern));
    },
    findRoutes(pathPattern: RegExp | string, method?: string) {
      return routes.filter((r) => (!method || r.method.toLowerCase() === method.toLowerCase()) && matchesPattern(r.path, pathPattern));
    },
    hasStringLiteral(valuePattern: RegExp | string) {
      return stringLiterals.some((s) => matchesPattern(s.value, valuePattern));
    },
  };
}

/**
 * Parse TypeScript, TSX, JavaScript, or JSX content into an AST-queried context.
 */
export function parseJsTs(content: string, filePath: string): ParsedFileContext {
  const isTs = filePath.endsWith('.ts') || filePath.endsWith('.tsx');
  const isJsx = filePath.endsWith('.jsx') || filePath.endsWith('.tsx');
  const context = createEmptyContext(filePath, isTs ? 'typescript' : 'javascript');

  try {
    const ast = parse(content, {
      sourceType: 'module',
      plugins: [
        'typescript',
        'jsx',
        'decorators-legacy',
        'exportDefaultFrom',
      ],
      tokens: true,
      createParenthesizedExpressions: true,
      errorRecovery: true,
    });

    // 1. Comments
    if (ast.comments) {
      for (const comment of ast.comments) {
        context.comments.push({
          type: comment.type === 'CommentBlock' ? 'block' : 'line',
          text: comment.value.trim(),
          line: comment.loc?.start.line ?? 1,
        });
      }
    }

    // Helper function to resolve callee expression to string
    const resolveCallee = (node: any): { callee: string; object?: string; property?: string } => {
      if (!node) return { callee: '' };
      if (node.type === 'Identifier') {
        return { callee: node.name };
      }
      if (node.type === 'MemberExpression') {
        const obj = resolveCallee(node.object).callee;
        const prop = node.property?.name || (node.property?.type === 'StringLiteral' ? node.property.value : '');
        return {
          callee: `${obj}.${prop}`,
          object: obj,
          property: prop,
        };
      }
      if (node.type === 'OptionalMemberExpression') {
        const obj = resolveCallee(node.object).callee;
        const prop = node.property?.name || '';
        return {
          callee: `${obj}?.${prop}`,
          object: obj,
          property: prop,
        };
      }
      if (node.type === 'CallExpression') {
        return { callee: `${resolveCallee(node.callee).callee}()` };
      }
      return { callee: '' };
    };

    // Recursive AST visitor
    const visit = (node: any) => {
      if (!node || typeof node !== 'object') return;

      const line = node.loc?.start.line ?? 1;

      // Imports
      if (node.type === 'ImportDeclaration') {
        const source = node.source?.value || '';
        const specifiers: string[] = [];
        for (const spec of node.specifiers || []) {
          if (spec.local?.name) specifiers.push(spec.local.name);
          if (spec.imported?.name && spec.imported.name !== spec.local?.name) {
            specifiers.push(spec.imported.name);
          }
        }
        context.imports.push({
          source,
          specifiers,
          isDynamic: false,
          line,
        });
      }

      // Dynamic imports or require calls
      if (node.type === 'CallExpression') {
        const { callee, object, property } = resolveCallee(node.callee);
        const argsCount = node.arguments?.length ?? 0;

        if (callee === 'require' && node.arguments?.[0]?.type === 'StringLiteral') {
          context.imports.push({
            source: node.arguments[0].value,
            specifiers: [],
            isDynamic: true,
            line,
          });
        } else if (node.callee?.type === 'Import' && node.arguments?.[0]?.type === 'StringLiteral') {
          context.imports.push({
            source: node.arguments[0].value,
            specifiers: [],
            isDynamic: true,
            line,
          });
        }

        // Express / routing method calls (app.get, router.post, etc.)
        const routeVerbs = ['get', 'post', 'put', 'delete', 'patch', 'all', 'use'];
        if (property && routeVerbs.includes(property.toLowerCase()) && node.arguments?.[0]?.type === 'StringLiteral') {
          context.routes.push({
            method: property.toUpperCase() as any,
            path: node.arguments[0].value,
            line,
          });
        }

        const snippet = content.slice(node.start ?? 0, Math.min(content.length, (node.start ?? 0) + 120)).trim();
        context.calls.push({
          callee,
          object,
          property,
          argsCount,
          line,
          snippet,
        });
      }

      // New Expressions (e.g. new PouchDB(...), new Client(...))
      if (node.type === 'NewExpression') {
        const { callee } = resolveCallee(node.callee);
        const snippet = content.slice(node.start ?? 0, Math.min(content.length, (node.start ?? 0) + 120)).trim();
        context.calls.push({
          callee: `new ${callee}`,
          argsCount: node.arguments?.length ?? 0,
          line,
          snippet,
        });
      }

      // Class Declarations
      if (node.type === 'ClassDeclaration' && node.id?.name) {
        context.declarations.push({
          kind: 'class',
          name: node.id.name,
          line,
        });
      }

      // TypeScript Interface Declarations
      if (node.type === 'TSInterfaceDeclaration' && node.id?.name) {
        context.declarations.push({
          kind: 'interface',
          name: node.id.name,
          line,
        });
      }

      // TypeScript Property Signature in Interfaces (e.g. enableWhen?: ...)
      if (node.type === 'TSPropertySignature') {
        const key = node.key?.name || (node.key?.type === 'StringLiteral' ? node.key.value : '');
        if (key) {
          context.objectProperties.push({
            key,
            valueType: 'type-signature',
            line,
          });
        }
      }

      // TypeScript Type Alias Declarations
      if (node.type === 'TSTypeAliasDeclaration' && node.id?.name) {
        context.declarations.push({
          kind: 'type',
          name: node.id.name,
          line,
        });
      }

      // Enum Declarations
      if (node.type === 'TSEnumDeclaration' && node.id?.name) {
        context.declarations.push({
          kind: 'enum',
          name: node.id.name,
          line,
        });
      }

      // Function Declarations
      if (node.type === 'FunctionDeclaration' && node.id?.name) {
        context.declarations.push({
          kind: 'function',
          name: node.id.name,
          line,
        });
      }

      // Variable Declarations
      if (node.type === 'VariableDeclaration') {
        for (const decl of node.declarations || []) {
          if (decl.id?.type === 'Identifier') {
            context.declarations.push({
              kind: 'variable',
              name: decl.id.name,
              line: decl.loc?.start.line ?? line,
            });
          }
        }
      }

      // Object Properties (e.g., { resourceType: 'Patient', ssl: true })
      if (node.type === 'ObjectProperty') {
        const key = node.key?.name || (node.key?.type === 'StringLiteral' ? node.key.value : '');
        let valueType = node.value?.type || 'unknown';
        let valueString: string | undefined = undefined;

        if (node.value?.type === 'StringLiteral') {
          valueString = node.value.value;
          valueType = 'string';
        } else if (node.value?.type === 'BooleanLiteral') {
          valueString = String(node.value.value);
          valueType = 'boolean';
        } else if (node.value?.type === 'NumericLiteral') {
          valueString = String(node.value.value);
          valueType = 'number';
        } else if (node.value?.type === 'Identifier') {
          valueString = node.value.name;
          valueType = 'identifier';
        }

        if (key) {
          context.objectProperties.push({
            key,
            valueType,
            valueString,
            line,
          });
        }
      }

      // String Literals
      if (node.type === 'StringLiteral' && typeof node.value === 'string' && node.value.trim().length > 1) {
        context.stringLiterals.push({
          value: node.value,
          line,
        });
      }

      // JSX Elements & attributes
      if (node.type === 'JSXOpeningElement') {
        const tagName = node.name?.name || (node.name?.type === 'JSXMemberExpression' ? `${node.name.object?.name}.${node.name.property?.name}` : '');
        if (tagName) {
          context.calls.push({
            callee: `<${tagName}>`,
            argsCount: node.attributes?.length ?? 0,
            line,
            snippet: `<${tagName} ...>`,
          });
        }
        for (const attr of node.attributes || []) {
          if (attr.type === 'JSXAttribute' && attr.name?.name) {
            context.objectProperties.push({
              key: attr.name.name,
              valueType: attr.value?.type || 'unknown',
              valueString: attr.value?.type === 'StringLiteral' ? attr.value.value : undefined,
              line: attr.loc?.start.line ?? line,
            });
          }
        }
      }

      // Traverse children
      for (const key of Object.keys(node)) {
        if (key === 'loc' || key === 'comments' || key === 'tokens') continue;
        const val = node[key];
        if (Array.isArray(val)) {
          for (const item of val) visit(item);
        } else if (val && typeof val === 'object') {
          visit(val);
        }
      }
    };

    visit(ast.program);
  } catch (err) {
    context.hasParseErrors = true;
  }

  return context;
}
