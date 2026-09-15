/**
 * Line-preserving sanitizer for static code analysis.
 * Strips single-line and multi-line comments and string contents
 * while keeping original line breaks intact so line numbers match source files.
 */

export function stripCommentsAndStrings(content: string, ext: string): string {
  if (!content) return '';

  const extension = ext.toLowerCase();

  // For Python: strip # comments and triple-quoted docstrings ("""...""" or '''...''')
  if (extension === '.py') {
    // Replace triple-quoted strings/docstrings with newlines matching original line counts
    let cleaned = content.replace(/("""[\s\S]*?"""|'''[\s\S]*?''')/g, (match) => {
      const newlines = match.match(/\n/g) || [];
      return newlines.join('');
    });
    // Replace # single-line comments with spaces (preserving newline)
    cleaned = cleaned.replace(/#.*$/gm, (match) => ' '.repeat(match.length));
    return cleaned;
  }

  // For HTML / XML / SVG / Plist
  if (['.html', '.xml', '.svg', '.plist', '.xcprivacy'].includes(extension)) {
    return content.replace(/<!--[\s\S]*?-->/g, (match) => {
      const newlines = match.match(/\n/g) || [];
      return newlines.join('');
    });
  }

  // For C-style comment languages (.ts, .js, .tsx, .jsx, .java, .kt, .swift, .go, .cs, .dart, .rs, .cpp, .c, .h, .hpp, .php, .rb)
  // 1. Multi-line comments /* ... */ -> replace characters except newlines with spaces
  let cleaned = content.replace(/\/\*[\s\S]*?\*\//g, (match) => {
    return match.replace(/[^\n]/g, ' ');
  });

  // 2. Single-line comments // ... -> replace characters with spaces
  cleaned = cleaned.replace(/\/\/[^\n]*/g, (match) => {
    return ' '.repeat(match.length);
  });

  // 3. For Ruby (.rb), strip # comments
  if (extension === '.rb') {
    cleaned = cleaned.replace(/#[^\n]*/g, (match) => ' '.repeat(match.length));
  }

  return cleaned;
}
