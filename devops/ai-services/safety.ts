/**
 * Safety helpers for anything that is sent to an external LLM.
 *
 * Repository code is untrusted input: it can contain secrets, patient data, and text that tries to
 * give the model instructions (prompt injection). Everything that leaves the server goes through here.
 */

const REDACTIONS: Array<[RegExp, string]> = [
  // Private key blocks
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[REDACTED_PRIVATE_KEY]'],
  // Well-known token formats
  [/\bAKIA[0-9A-Z]{16}\b/g, '[REDACTED_AWS_KEY]'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}\b/g, '[REDACTED_GITHUB_TOKEN]'],
  [/\bgithub_pat_[A-Za-z0-9_]{40,}\b/g, '[REDACTED_GITHUB_TOKEN]'],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, '[REDACTED_SLACK_TOKEN]'],
  [/\bsk-ant-[A-Za-z0-9_-]{20,}\b/g, '[REDACTED_API_KEY]'],
  [/\bsk-[A-Za-z0-9_-]{20,}\b/g, '[REDACTED_API_KEY]'],
  [/\bgsk_[A-Za-z0-9]{20,}\b/g, '[REDACTED_API_KEY]'],
  [/\bxai-[A-Za-z0-9]{20,}\b/g, '[REDACTED_API_KEY]'],
  [/\bhf_[A-Za-z0-9]{20,}\b/g, '[REDACTED_API_KEY]'],
  [/\bAIza[0-9A-Za-z_-]{30,}\b/g, '[REDACTED_API_KEY]'],
  // JWTs
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_JWT]'],
  // Credentials embedded in URLs: scheme://user:pass@host
  [/\b([a-z][a-z0-9+.-]*:\/\/)[^\s:/@]+:[^\s@/]+@/gi, '$1[REDACTED_CREDENTIALS]@'],
  // Authorization headers
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{16,}/g, '$1 [REDACTED]'],
  // key = "value" style assignments for obviously sensitive names
  [
    /\b((?:[A-Za-z0-9_]*(?:password|passwd|pwd|secret|token|api[_-]?key|apikey|access[_-]?key|private[_-]?key|client[_-]?secret|auth)[A-Za-z0-9_]*)\s*["']?\s*[:=]\s*)(["'`])([^"'`\n]{6,})\2/gi,
    '$1$2[REDACTED]$2',
  ],
  // KEY=value lines (.env style, unquoted)
  [
    /^(\s*[A-Z0-9_]*(?:PASSWORD|SECRET|TOKEN|API_?KEY|PRIVATE_?KEY|CREDENTIAL)[A-Z0-9_]*\s*=\s*)(?!\[REDACTED)\S{6,}$/gm,
    '$1[REDACTED]',
  ],
  // US SSN (appears in sample patient data)
  [/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]'],
];

/** Remove secrets and obvious identifiers from text before it is sent to a third-party model. */
export function redactSecrets(text: string): string {
  if (!text) return '';
  let out = text;
  for (const [pattern, replacement] of REDACTIONS) out = out.replace(pattern, replacement);
  return out;
}

/** Strip control characters (keeps \n and \t) and cap length. */
export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

/**
 * Wrap untrusted content (repo files, scan output) so the model can tell data from instructions.
 * Any attempt to close the wrapper from inside the content is neutralised.
 */
export function fenceUntrusted(label: string, content: string): string {
  const safeLabel = label.replace(/[^a-z0-9_-]/gi, '_');
  const safe = content.replace(/<\/?\s*untrusted[^>]*>/gi, '[tag removed]');
  return `<untrusted_${safeLabel}>\n${safe}\n</untrusted_${safeLabel}>`;
}

/** Cheap token estimate (~4 chars/token). Good enough for budgeting, not for billing. */
export function estimateTokens(text: string): number {
  return Math.ceil((text || '').length / 4);
}

/** Never read or forward these, even from inside an authorised workspace. */
export const SENSITIVE_FILE = /(^|\/)(\.env(\..*)?|\.npmrc|\.pypirc|\.netrc|id_(rsa|dsa|ecdsa|ed25519)(\.pub)?|.*\.(pem|key|p12|pfx|jks|keystore|kdbx)|credentials(\.json)?|secrets?\.(json|ya?ml|toml)|service-account.*\.json)$/i;
