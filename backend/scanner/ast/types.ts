/**
 * Common AST types for multi-language static code analysis.
 */

export interface ASTImport {
  source: string;
  specifiers: string[];
  isDynamic: boolean;
  line: number;
}

export interface ASTCall {
  callee: string;
  object?: string;
  property?: string;
  argsCount: number;
  line: number;
  snippet: string;
}

export interface ASTDeclaration {
  kind: 'class' | 'interface' | 'type' | 'function' | 'variable' | 'enum';
  name: string;
  line: number;
  isExported?: boolean;
}

export interface ASTObjectProperty {
  key: string;
  valueType: string;
  valueString?: string;
  line: number;
}

export interface ASTRoute {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'ALL' | 'USE';
  path: string;
  line: number;
}

export interface ASTComment {
  type: 'line' | 'block';
  text: string;
  line: number;
}

export interface ASTStringLiteral {
  value: string;
  line: number;
}

export interface ParsedFileContext {
  filePath: string;
  language: 'typescript' | 'javascript' | 'python' | 'json' | 'generic';
  hasParseErrors: boolean;
  imports: ASTImport[];
  calls: ASTCall[];
  declarations: ASTDeclaration[];
  objectProperties: ASTObjectProperty[];
  routes: ASTRoute[];
  comments: ASTComment[];
  stringLiterals: ASTStringLiteral[];

  // Helper query methods
  hasImport(pkgPattern: RegExp | string): boolean;
  hasCall(calleePattern: RegExp | string): boolean;
  findCalls(calleePattern: RegExp | string): ASTCall[];
  hasDeclaration(namePattern: RegExp | string, kind?: ASTDeclaration['kind']): boolean;
  findDeclarations(namePattern: RegExp | string, kind?: ASTDeclaration['kind']): ASTDeclaration[];
  hasObjectProperty(keyPattern: RegExp | string, valuePattern?: RegExp | string): boolean;
  findObjectProperties(keyPattern: RegExp | string, valuePattern?: RegExp | string): ASTObjectProperty[];
  hasRoute(pathPattern: RegExp | string, method?: string): boolean;
  findRoutes(pathPattern: RegExp | string, method?: string): ASTRoute[];
  hasStringLiteral(valuePattern: RegExp | string): boolean;
}
