import React, { useState } from 'react';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';

export interface DiffLine {
  type: 'added' | 'removed' | 'context';
  content: string;
  lineNum?: number;
}

interface DiffRemediationProps {
  criterionLabel: string;
  justification?: string;
  isDark: boolean;
  diffLines?: DiffLine[];
  language?: string;
}

// Fallback diffs keyed by partial criterion label
const FALLBACK_DIFFS: Record<string, DiffLine[]> = {
  'Data Encryption': [
    { type: 'context',  content: '// data-storage.ts', lineNum: 1 },
    { type: 'removed',  content: 'localStorage.setItem("patient_record", JSON.stringify(data));', lineNum: 2 },
    { type: 'added',    content: 'const encrypted = await crypto.subtle.encrypt(keyAlgo, key, encoded);', lineNum: 2 },
    { type: 'added',    content: 'secureStore.setItem("patient_record", bufferToBase64(encrypted));', lineNum: 3 },
  ],
  'RBAC': [
    { type: 'context',  content: '// middleware/auth.ts', lineNum: 1 },
    { type: 'removed',  content: 'if (!req.user) return res.status(401).json({ error: "Unauthorized" });', lineNum: 5 },
    { type: 'added',    content: 'if (!req.user) return res.status(401).json({ error: "Unauthorized" });', lineNum: 5 },
    { type: 'added',    content: 'if (!req.user.roles.includes(requiredRole)) return res.status(403).json({ error: "Forbidden" });', lineNum: 6 },
  ],
  'FHIR R4': [
    { type: 'context',  content: '// patient-resource.ts', lineNum: 1 },
    { type: 'removed',  content: '{ "type": "Patient", "name": "John Doe", "dob": "1990-01-01" }', lineNum: 3 },
    { type: 'added',    content: '{ "resourceType": "Patient", "id": "example", "name": [{ "use": "official", "family": "Doe", "given": ["John"] }],', lineNum: 3 },
    { type: 'added',    content: '  "birthDate": "1990-01-01", "meta": { "profile": ["http://hl7.org/fhir/StructureDefinition/Patient"] } }', lineNum: 4 },
  ],
  'Audit Logging': [
    { type: 'context',  content: '// audit.ts', lineNum: 1 },
    { type: 'removed',  content: 'console.log(`User ${userId} accessed ${resource}`);', lineNum: 8 },
    { type: 'added',    content: 'auditLog.write({ eventType: "PHI_ACCESS", actor: userId, resource, timestamp: new Date().toISOString(),', lineNum: 8 },
    { type: 'added',    content: '  outcome: "success", networkAccess: req.ip });  // IHE ATNA compliant', lineNum: 9 },
  ],
  'Patient Consent': [
    { type: 'context',  content: '// consent-service.ts', lineNum: 1 },
    { type: 'removed',  content: 'async function shareData(patientId: string, targetSystem: string) {', lineNum: 4 },
    { type: 'added',    content: 'async function shareData(patientId: string, targetSystem: string) {', lineNum: 4 },
    { type: 'added',    content: '  const consent = await Consent.findOne({ patient: patientId, scope: targetSystem });', lineNum: 5 },
    { type: 'added',    content: '  if (!consent?.active) throw new ConsentDeniedError("No active consent for this scope");', lineNum: 6 },
  ],
  'Offline': [
    { type: 'context',  content: '// sync-service.ts', lineNum: 1 },
    { type: 'removed',  content: 'fetch("/api/patient/" + id).then(r => r.json()).then(setPatient);', lineNum: 10 },
    { type: 'added',    content: 'const cached = await cacheDB.get(`patient:${id}`);', lineNum: 10 },
    { type: 'added',    content: 'if (navigator.onLine) { const fresh = await fetch("/api/patient/" + id).then(r => r.json());', lineNum: 11 },
    { type: 'added',    content: '  await cacheDB.put(`patient:${id}`, fresh); setPatient(fresh); } else { setPatient(cached); }', lineNum: 12 },
  ],
  'default': [
    { type: 'context',  content: '// compliance-fix.ts', lineNum: 1 },
    { type: 'removed',  content: '// Non-compliant implementation', lineNum: 2 },
    { type: 'added',    content: '// Compliant implementation — see justification for details', lineNum: 2 },
    { type: 'added',    content: '// Refer to AF-HIT guidelines section for exact requirements', lineNum: 3 },
  ],
};

function getDiffForCriterion(label: string): DiffLine[] {
  for (const [key, diff] of Object.entries(FALLBACK_DIFFS)) {
    if (key !== 'default' && label.toLowerCase().includes(key.toLowerCase())) {
      return diff;
    }
  }
  return FALLBACK_DIFFS['default'];
}

export function DiffRemediation({ criterionLabel, justification, isDark, diffLines, language = 'typescript' }: DiffRemediationProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const lines = diffLines ?? getDiffForCriterion(criterionLabel);

  const addedCode = lines.filter(l => l.type === 'added').map(l => l.content).join('\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(addedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const bg = isDark ? '#0d0d0d' : '#fafafa';
  const headerBg = isDark ? '#111111' : '#f0f0f0';
  const border = isDark ? '#1f1f1f' : '#e0e0e0';
  const textMuted = isDark ? '#6b7280' : '#9e9e9e';
  const textMain = isDark ? '#e6e6e6' : '#212121';

  const lineColors = {
    added:   { bg: isDark ? 'rgba(16,185,129,0.12)'  : 'rgba(16,185,129,0.08)',  prefix: '#10b981', text: isDark ? '#6ee7b7' : '#065f46' },
    removed: { bg: isDark ? 'rgba(239,68,68,0.12)'   : 'rgba(239,68,68,0.08)',   prefix: '#ef4444', text: isDark ? '#fca5a5' : '#7f1d1d' },
    context: { bg: 'transparent', prefix: textMuted,  text: textMain },
  };

  return (
    <div
      className="rounded-lg overflow-hidden mt-2"
      style={{ border: `1px solid ${border}` }}
    >
      {/* Header toggle */}
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center justify-between w-full px-3 py-2 text-left transition-colors"
        style={{ background: headerBg, color: textMuted }}
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono" style={{ color: '#10b981' }}>diff</span>
          <span className="text-xs" style={{ color: textMuted }}>
            View recommended fix — {language}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {open && (
            <button
              onClick={(e) => { e.stopPropagation(); handleCopy(); }}
              className="flex items-center gap-1 text-xs px-2 py-0.5 rounded transition-colors"
              style={{ background: isDark ? '#1f1f1f' : '#e5e5e5', color: textMuted }}
            >
              {copied ? <Check size={11} /> : <Copy size={11} />}
              {copied ? 'Copied' : 'Copy recommended fix'}
            </button>
          )}
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      {/* Diff body */}
      {open && (
        <div style={{ background: bg }}>
          {/* Justification */}
          {justification && (
            <div
              className="px-4 py-2 text-xs border-b"
              style={{ borderColor: border, color: textMuted, fontStyle: 'italic' }}
            >
              {justification}
            </div>
          )}

          {/* Diff lines */}
          <div
            style={{
              fontFamily: "'SF Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace",
              fontSize: '11.5px',
              lineHeight: '1.7',
              overflowX: 'auto',
            }}
          >
            {lines.map((line, i) => {
              const style = lineColors[line.type];
              const prefix = line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ' ';
              return (
                <div
                  key={i}
                  className="flex"
                  style={{ background: style.bg }}
                >
                  {/* Line number */}
                  <span
                    className="select-none px-3 py-0.5 text-right"
                    style={{ color: textMuted, minWidth: '40px', borderRight: `1px solid ${border}` }}
                  >
                    {line.lineNum ?? i + 1}
                  </span>
                  {/* Prefix */}
                  <span
                    className="px-2 py-0.5 select-none"
                    style={{ color: style.prefix, minWidth: '24px' }}
                  >
                    {prefix}
                  </span>
                  {/* Content */}
                  <span className="py-0.5 pr-4 whitespace-pre" style={{ color: style.text }}>
                    {line.content}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
