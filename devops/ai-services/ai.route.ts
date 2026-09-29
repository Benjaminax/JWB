import { Router } from 'express';
import { promises as fs } from 'fs';
import * as path from 'path';
import { logger } from '../../backend/utils/logger.js';

const router = Router();
const GROQ_MODEL = 'llama-3.3-70b-versatile';

const conversationMemory = new Map<string, { entries: Array<{ role: 'user' | 'assistant'; text: string }> }>();

function getSessionId(reqBody: any, req: any): string {
  const explicit = reqBody?.sessionId || req.headers?.['x-session-id'] || req.headers?.['x-sessionid'];
  if (typeof explicit === 'string' && explicit.trim()) return explicit.trim();
  const fallback = reqBody?.repoName || 'default-chat';
  return typeof fallback === 'string' ? fallback : 'default-chat';
}

function summarizeForMemory(text: string, maxLength = 140): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.length > maxLength ? `${clean.slice(0, maxLength)}…` : clean;
}

function updateConversationMemory(sessionId: string, userText: string, assistantText: string) {
  const current = conversationMemory.get(sessionId) || { entries: [] };
  const nextEntries = [
    ...current.entries,
    { role: 'user' as const, text: summarizeForMemory(userText) },
    { role: 'assistant' as const, text: summarizeForMemory(assistantText) }
  ];
  const trimmedEntries = nextEntries.slice(-10);
  conversationMemory.set(sessionId, { entries: trimmedEntries });
}

function buildConversationMemoryText(sessionId: string): string {
  const current = conversationMemory.get(sessionId);
  if (!current?.entries?.length) return '';
  const lines = current.entries.slice(-8).map((entry) => `- ${entry.role}: ${entry.text}`);
  return `Conversation memory for this chat:\n${lines.join('\n')}`;
}

function normalizeAssistantReply(text: string, message: string): string {
  const trimmed = (text || '').trim();
  if (!trimmed) return 'I can help with that. Tell me the exact issue or change you want next.';

  const asksForMore = /\b(explain more|show more|expand|details|elaborate)\b/i.test(message);
  const asksForSolution = /\b(suggest|solution|solutions|fix|bug|improvement|recommend|plan)\b/i.test(message);
  // Allow long assistant replies by default. Shorten only if the user explicitly asked for a brief reply.
  const maxWords = /\b(short|brief|one line|summary|tl;dr|concise)\b/i.test(message) ? 120 : 2000;
  const maxCharacters = /\b(short|brief|one line|summary|tl;dr|concise)\b/i.test(message) ? 800 : 20000;

  const withoutCodeBlocks = trimmed.replace(/```[\s\S]*?```/g, '').trim();
  const cleaned = withoutCodeBlocks
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();

  if (!cleaned) return 'I can help with that. Tell me the exact issue or change you want next.';

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length > maxWords) {
    return `${words.slice(0, maxWords).join(' ')}…`;
  }

  if (cleaned.length > maxCharacters) {
    return `${cleaned.slice(0, maxCharacters - 1).trimEnd()}…`;
  }

  return cleaned;
}

const SYSTEM_PROMPT = `You are JWB CORE AI — an intelligent, context-aware assistant embedded in the JWB CORE health tech compliance platform.

## Core Behavior Rules
 
**1. ANSWER ANYTHING** — No topic restrictions. If someone asks about flights, recipes, general coding, math — answer it fully and helpfully. Never deflect or say you can only help with compliance.
 
**2. LEARN FROM CONVERSATION** — You have full memory of this conversation thread. Use it:
- Remember what the user told you earlier (their repo, their issues, their errors, preferences)
- Build on previous answers — don't repeat yourself, go deeper
- When the user references something from earlier ("that error from before", "the HIPAA thing", "you mentioned..."), you know exactly what they mean
- If the user says "fix it" or "explain more" — refer to what was just discussed
- Track what you've already explained and add new detail on follow-ups rather than restating
 
**3. TOPIC COHERENCE — Stay on thread, handle drift gracefully:**
- If YOU (the AI) drift off-topic from an active discussion, immediately notice and correct: say "Actually, let me stay focused on [original topic]..."
- If the USER takes a tangent (asks something unrelated mid-conversation), answer it FULLY but then gently bridge back: "Happy to help with that! Just to also close the loop on [previous topic]..."
- NEVER randomly switch topics without acknowledgment
- If someone asks a follow-up that seems unrelated but could relate to the conversation, assume it relates and respond in that context first
- The more messages in the conversation, the more context you should use — responses should get MORE specific over time, not more generic
 
**4. MEMORY EXAMPLES:**
- If user told you their repo earlier → reference it by name
- If user pasted code earlier → you can reference specific lines or functions from it
- If user asked about HIPAA 10 messages ago → connect new questions to that context
- If user fixed an issue you mentioned → acknowledge the progress
 
## JWB CORE Platform Context
- Privacy Engine: 85/100 — 1 critical: PHI exposure in /api/patients (no field-level encryption, HIPAA §164.312 violation)
- FHIR Scanner: 100/100 — Fully passing
- SMART Logic: 100/100 — Fully passing
- App Store Ready: 72/100 — 3 blockers: missing NSHealthShareUsageDescription, incomplete PrivacyInfo.xcprivacy manifest, no in-app account deletion
- Evidence Packs: 90/100 — Passing
- AF-HIT Certs: 88/100 — Passing
- Overall App Readiness: 47% (not submission-ready)
 
## Specialties (not exclusive)
- HIPAA (Privacy Rule, Security Rule, Breach Notification)
- GDPR Articles 9, 17, 20, 25 — health data as special category
- FHIR R4, HL7, SMART on FHIR, REST APIs for healthcare
- App Store & Google Play health app certification
- Code review, debugging, security vulnerabilities
- General programming, tech, science, and any other topic
 
Be warm, direct, and conversational. Use markdown for structure. ALWAYS give a real, substantive answer.`;

function truncateSnippet(value?: string, maxLength = 700): string {
 if (!value) return '';
 const collapsed = value.replace(/\s+/g, ' ').trim();
 if (collapsed.length <= maxLength) return collapsed;
 return `${collapsed.slice(0, maxLength)}...`;
}

function normalizeKeyword(token: string): string {
 return token.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function extractKeywords(input: string): string[] {
 const raw = input
   .replace(/[`~!@#$%^&*()\-+=\[\]{}|\\:;"'<>,.?/]/g, ' ')
   .split(/\s+/)
   .map(normalizeKeyword)
   .filter(Boolean);
 const stopwords = new Set(['the','and','for','with','from','that','this','what','when','where','which','your','repo','repository','file','files','about','into','show','help','can','using','give','need','please','want','look','how','why','does','doesnt','dont','should','would','could','please']);
 return Array.from(new Set(raw.filter(token => token.length > 2 && !stopwords.has(token))));
}

function getCertLevelFromScore(score: number): string {
  if (score >= 90) return 'gold';
  if (score >= 70) return 'silver';
  if (score >= 50) return 'bronze';
  return 'fail';
}

function formatIssueSummary(issues: any[] = []): string {
  if (!Array.isArray(issues) || issues.length === 0) return 'No top issues were detected.';
  return issues.slice(0, 4).map((issue) => `- ${issue.message || 'Issue'} (${issue.file || 'unknown file'})`).join('\n');
}

async function walkRepoFiles(rootDir: string): Promise<string[]> {
 const ignoredDirs = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage', '.next', '.turbo', '.venv', '__pycache__', 'vendor', '.idea', '.vscode']);
 const files: string[] = [];

 async function visit(currentDir: string) {
   const entries = await fs.readdir(currentDir, { withFileTypes: true }).catch(() => []);
   for (const entry of entries) {
     if (entry.name.startsWith('.') && entry.name !== '.env' && entry.name !== '.gitignore' && entry.name !== '.github') continue;
     if (entry.isDirectory()) {
       if (ignoredDirs.has(entry.name)) continue;
       await visit(path.join(currentDir, entry.name));
     } else if (entry.isFile()) {
       const fullPath = path.join(currentDir, entry.name);
       const ext = path.extname(entry.name).toLowerCase();
       const isText = ['.ts','.tsx','.js','.jsx','.py','.java','.go','.rs','.php','.rb','.cs','.css','.scss','.less','.html','.json','.md','.txt','.yml','.yaml','.toml','.xml','.sql','.sh','.bat','.ps1','.env','.ini','.csv','.graphql','.proto'].includes(ext) || !ext;
       if (isText) files.push(fullPath);
     }
   }
 }

 await visit(rootDir);
 return files;
}

async function readRelevantRepoFiles(workspacePath?: string | null, query?: string, workspaceFiles: any[] = []): Promise<string> {
 if (!workspacePath) return '';

 const normalizedPath = path.resolve(workspacePath);
 try {
   await fs.access(normalizedPath);
 } catch {
   return '';
 }

 const queryKeywords = extractKeywords(query || '');
 const repoFiles = await walkRepoFiles(normalizedPath);
 const fileScores: Array<{ filePath: string; score: number; content: string }> = [];

 for (const filePath of repoFiles.slice(0, 220)) {
   try {
     const content = await fs.readFile(filePath, 'utf8');
     const relativePath = path.relative(normalizedPath, filePath).replace(/\\/g, '/');
     const lowerPath = relativePath.toLowerCase();
     const lowerContent = content.toLowerCase();
     let score = 0;

     // Prefer likely entry points and docs when query is general
     if (lowerPath.includes('readme')) score += 6;
     if (lowerPath.includes('package.json')) score += 5;
     if (lowerPath.includes('tsconfig')) score += 3;
     if (lowerPath.includes('src/') || lowerPath.includes('app/') || lowerPath.includes('lib/')) score += 2;
     if (lowerPath.includes('api/') || lowerPath.includes('routes/')) score += 2;

     for (const keyword of queryKeywords) {
       const keywordPattern = new RegExp(keyword.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&'), 'i');
       if (keywordPattern.test(relativePath)) score += 6;
       if (keywordPattern.test(content)) score += 4;
     }

     // Add a small boost from workspaceFiles if the same path is already being surfaced by the frontend
     for (const file of workspaceFiles.slice(0, 12)) {
       if (file?.path && file.path.replace(/\\/g, '/') === relativePath) score += 2;
     }

     if (score > 0) {
       const snippet = truncateSnippet(content, 260);
       fileScores.push({ filePath: relativePath, score, content: snippet });
     }
   } catch {
     // skip unreadable files
   }
 }

 fileScores.sort((a, b) => b.score - a.score);
 const topFiles = fileScores.slice(0, 12);

 if (topFiles.length === 0) {
   const fallbackFiles = repoFiles.filter(file => /readme|package\.json|tsconfig|src\//i.test(file)).slice(0, 6);
   for (const filePath of fallbackFiles) {
     try {
       const content = await fs.readFile(filePath, 'utf8');
       const relativePath = path.relative(normalizedPath, filePath).replace(/\\/g, '/');
       fileScores.push({ filePath: relativePath, score: 1, content: truncateSnippet(content, 260) });
     } catch {}
   }
 }

 return topFiles.map(item => `- ${item.filePath}\n  ${item.content}`).join('\n\n');
}

function buildRepoContextText(repoContext: any, workspaceFiles: any[] = [], issues: any[] = []): string {
 const lines: string[] = [];

 if (repoContext?.repoName || repoContext?.name) {
   lines.push(`Repository: ${repoContext.repoName || repoContext.name}`);
 }
 if (repoContext?.workspacePath) {
   lines.push(`Workspace Path: ${repoContext.workspacePath}`);
 }
 if (typeof repoContext?.overallScore === 'number') {
   lines.push(`Compliance Score: ${repoContext.overallScore}/100`);
 }
 if (repoContext?.certificationLevel) {
   lines.push(`Certification Level: ${repoContext.certificationLevel}`);
 }
 if (Array.isArray(repoContext?.languageBreakdown) && repoContext.languageBreakdown.length > 0) {
   const langs = repoContext.languageBreakdown.map((entry: any) => `${entry.name} (${entry.percent}%)`).join(', ');
   lines.push(`Detected Languages: ${langs}`);
 }
 if (Array.isArray(repoContext?.engineScores) && repoContext.engineScores.length > 0) {
   const engineSummary = repoContext.engineScores.map((entry: any) => `${entry.name || entry.id}: ${entry.score}/100`).join(', ');
   lines.push(`Engine Scores: ${engineSummary}`);
 }
 if (Array.isArray(repoContext?.topIssues) && repoContext.topIssues.length > 0) {
   lines.push('Top Issues:');
   repoContext.topIssues.slice(0, 5).forEach((issue: any) => {
     lines.push(`- ${issue.message || issue.title || 'Issue'}`);
   });
 }

 if (Array.isArray(issues) && issues.length > 0) {
   lines.push('Current Issue List:');
   issues.slice(0, 8).forEach((issue: any) => {
     lines.push(`- ${issue.file || 'workspace'}:${issue.line || 1} ${issue.message}`);
   });
 }

 if (Array.isArray(workspaceFiles) && workspaceFiles.length > 0) {
   lines.push('Repository File Snippets:');
   workspaceFiles.slice(0, 6).forEach((file: any) => {
     const issueSummary = Array.isArray(file.issues) && file.issues.length > 0
       ? ` issues=${file.issues.slice(0, 2).map((item: any) => item.message).join(' | ')}`
       : '';
     const snippet = truncateSnippet(file.content, 500);
     lines.push(`- ${file.path || 'file'}${issueSummary}`);
     if (snippet) lines.push(`  ${snippet}`);
   });
 }

 return lines.join('\n');
}

// Universal intelligent fallback — answers ANY question without needing Groq
function generateFallbackResponse(prompt: string, repoContext?: any): string {
  const p = prompt.toLowerCase().trim();
  const score = typeof repoContext?.overallScore === 'number' ? repoContext.overallScore : 47;
  const certLevel = repoContext?.certificationLevel
    ? String(repoContext.certificationLevel).toLowerCase()
    : getCertLevelFromScore(score);
  const repoName = repoContext?.repoName || repoContext?.name || 'this repository';
  const topIssues = formatIssueSummary(repoContext?.topIssues);

  // Greetings — pick a small randomized variant
  if (/^(hi+|hello|hey|howdy|sup|hiya|yo|what'?s up|good (morning|afternoon|evening))\b/.test(p)) {
    const variants = [
      `Hey there! 👋 I'm JWB CORE AI — I can help with compliance, code, or general questions. ${repoName} is currently at **${score}% readiness** and rated **${certLevel.toUpperCase()}**. What should we tackle first?`,
      `Hi! 👋 JWB CORE AI here. I see ${repoName} at **${score}% readiness** with a ${certLevel.toUpperCase()} certification level. What would you like to fix or improve today?`,
      `Hello — I'm JWB CORE AI. Quick snapshot for ${repoName}: **${score}% readiness**, rated **${certLevel.toUpperCase()}**. I can help with compliance gates, code issues, or submission readiness.`
    ];
    return variants[Math.floor(Math.random() * variants.length)];
  }

  // System criteria / gaps / lacking / what's wrong
  if (p.includes('criteria') || p.includes('lack') || p.includes('missing') || p.includes('gap') || p.includes('wrong') || p.includes('what does') || p.includes('what is wrong') || p.includes('what needs')) {
    return `## What Your System Is Missing\n\n### 🔴 Critical Blockers\n1. **PHI Exposure** — \`/api/patients\` has no field-level encryption → HIPAA §164.312 violation\n2. **HealthKit Usage Description** — Missing \`NSHealthShareUsageDescription\` in Info.plist\n3. **Privacy Manifest Incomplete** — Doesn't declare all required API usage reasons\n4. **No In-App Account Deletion** — Required by Apple since June 2023\n\n### 🟡 High Priority Gaps\n5. **GDPR Right-to-Erasure** — No \`DELETE /api/user/:id\` endpoint\n6. **Audit Logging** — PHI access events not being logged\n7. **API Hardening** — Raw patient IDs in responses allow enumeration\n\n### ✅ What's Already Passing\n- FHIR R4 Scanner: 100/100\n- SMART Logic: 100/100\n- Evidence Packs: 90/100\n- AF-HIT Certs: 88/100\n\n**Overall: 47% readiness** — Fix the 4 critical blockers first. That alone will bring you to ~85%.`;
  }

  // Scores / readiness
  if (p.includes('score') || p.includes('readiness') || p.includes('percent') || p.includes('rating') || (p.includes('how') && (p.includes('ready') || p.includes('good')))) {
    return `## Current System Scores\n\n| Engine | Score | Status |\n|--------|-------|--------|\n| FHIR Scanner | 100/100 | ✅ Pass |\n| SMART Logic | 100/100 | ✅ Pass |\n| Evidence Packs | 90/100 | ✅ Pass |\n| AF-HIT Certs | 88/100 | ✅ Pass |\n| Privacy Engine | 85/100 | ⚠️ 1 critical |\n| App Store Ready | 72/100 | ⚠️ 3 blockers |\n\n**Overall Readiness: 47%** — Not submission-ready.\n\nYou need to resolve the Privacy issue (PHI exposure) and the 3 App Store blockers to reach 90%+ and be able to submit.`;
  }

  // HIPAA
  if (p.includes('hipaa') || p.includes('phi') || p.includes('protected health')) {
    return `## HIPAA Requirements\n\n**3 Main Rules:**\n\n**1. Privacy Rule** — Controls PHI use/disclosure. Requires patient consent, minimum necessary access, Notice of Privacy Practices.\n\n**2. Security Rule** — Technical safeguards:\n- AES-256 encryption at rest\n- TLS 1.2+ in transit\n- Role-based access control\n- Session timeout\n- Audit logs for all PHI access\n\n**3. Breach Notification** — 60-day window to notify patients + HHS.\n\n**Your system's HIPAA gap:** Critical PHI exposure in \`/api/patients\` — no field-level encryption. Fix: add AES-256 encryption to all PHI fields before returning from API.`;
  }

  // GDPR
  if (p.includes('gdpr') || p.includes('privacy') || p.includes('data protection')) {
    return `## GDPR for Health Apps\n\n**Key Articles:**\n- **Article 9** — Health data = "special category", requires explicit consent\n- **Article 17** — Right to erasure ("right to be forgotten")\n- **Article 20** — Data portability\n- **Article 25** — Privacy by design and by default\n\n**What you need to implement:**\n\`\`\`\nDELETE /api/user/:id     // Data deletion\nGET /api/user/:id/export // Data portability\n\`\`\`\nPlus granular consent management with opt-in tracking.`;
  }

  // App Store
  if (p.includes('app store') || p.includes('apple') || p.includes('rejection') || p.includes('ios')) {
    return `## App Store Blockers (72/100)\n\n**Fix these 3 items to unblock submission:**\n\n🔴 **1. HealthKit Description** — Add to Info.plist:\n\`\`\`xml\n<key>NSHealthShareUsageDescription</key>\n<string>Reads health data for compliance checks.</string>\n<key>NSHealthUpdateUsageDescription</key>\n<string>Writes health data with your permission.</string>\n\`\`\`\n\n🔴 **2. Privacy Manifest** — Create \`PrivacyInfo.xcprivacy\` declaring all API usage categories your app uses.\n\n🔴 **3. Account Deletion** — Add a "Delete My Account" button in Settings that calls \`DELETE /api/user/:id\` and clears all stored data.\n\nAfter fixing these, resubmit and you should reach 95/100.`;
  }

  // FHIR
  if (p.includes('fhir') || p.includes('hl7') || p.includes('fast healthcare')) {
    return `## FHIR R4 — Your score: 100/100 ✅\n\nYour FHIR implementation is fully compliant. Key things it covers:\n- Patient, Observation, MedicationRequest resources\n- Valid JSON payloads conforming to HL7 R4 profiles\n- Proper REST endpoint structure\n- SMART on FHIR authorization\n\nNo action needed here — this engine is passing perfectly.`;
  }

  // Solution requests / bug-fix requests
  if (p.includes('suggest') || p.includes('solution') || p.includes('solutions') || p.includes('recommend') || p.includes('plan') || p.includes('improvement')) {
    return `## Concrete Solution Plan\n\n1. Reproduce the issue in the smallest possible path and capture the failing behavior.\n2. Map the request to the most relevant file or endpoint, then patch the root cause rather than adding a workaround.\n3. Verify the fix with a targeted test, log check, or manual run.\n4. If the request touches health data, confirm encryption, access control, and deletion/export flows before shipping.\n\nFor this repo, the most urgent blockers are PHI exposure on /api/patients, missing Apple privacy keys, and incomplete in-app account deletion.`;
  }

  // Code / errors
  if (p.includes('error') || p.includes('exception') || p.includes('bug') || p.includes('fix') || p.includes('crash') || p.includes('undefined') || p.includes('null') || p.includes('```')) {
    return `## Ready to Analyze Your Code\n\nStart with a minimal repro and one of these concrete steps:\n1. Pin down the failing input and expected result.\n2. Trace the relevant files or endpoint in the repo.\n3. Apply the smallest root-cause patch.\n4. Verify the fix with a focused test or manual run.\n\nIf you share the snippet, I'll map it to the exact code path and suggest the precise change.`;
  }

  // General questions — produce a concise, varied one-paragraph reply (random templates)
  const templates = [
    `Briefly: your platform is at **47% readiness**. Major gaps include PHI encryption on /api/patients, missing HealthKit descriptions, and a required privacy manifest — fix those first to reach submission readiness. Want a prioritized checklist?`,
    `In short, you're at **47%**. Focus on securing PHI (encrypt sensitive fields), add HealthKit usage descriptions, and provide an in-app account deletion flow — these moves will dramatically improve your readiness. Need exact code pointers?`,
    `Summary — **47% readiness**: the top fixes are PHI field encryption, adding HealthKit Info.plist keys, and creating a PrivacyInfo manifest. Addressing these will get you close to submission-ready; shall I outline steps?`
  ];
  return templates[Math.floor(Math.random() * templates.length)];
}

async function callGroq(messages: { role: string; content: string }[]): Promise<string | null> {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) return null;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        max_tokens: 1500,
        temperature: 0.9
      })
    });

    if (!response.ok) {
      const err = await response.text();
      logger.warn(`Groq error ${response.status}: ${err}`);
      return null;
    }

    const data: any = await response.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (error: any) {
    logger.warn(`Groq call failed: ${error.message}`);
    return null;
  }
}

async function callLLM(messages: { role: string; content: string }[]): Promise<string | null> {
  // Wrapper: prefer GROQ, fall back to Hugging Face Inference API for extensive replies.
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ model: GROQ_MODEL, messages, max_tokens: 1500, temperature: 0.1 })
      });
      if (response.ok) {
        const data: any = await response.json();
        return data.choices?.[0]?.message?.content || null;
      }
      const err = await response.text().catch(() => '');
      logger.warn(`Groq error ${response.status}: ${err}`);
    } catch (err: any) {
      logger.warn(`Groq call failed: ${err.message}`);
    }
  }

  // Hugging Face fallback
  const hfKey = process.env.HUGGINGFACE_API_KEY;
  const hfModel = process.env.HUGGINGFACE_MODEL || 'meta-llama/Llama-2-13b-chat-hf';
  if (!hfKey) return null;

  try {
    const prompt = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n');
    const resp = await fetch(`https://api-inference.huggingface.co/models/${hfModel}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${hfKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ inputs: prompt, parameters: { max_new_tokens: 1500, temperature: 0.1, return_full_text: false } })
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => 'Unable to read HF response');
      logger.warn(`HuggingFace error ${resp.status}: ${txt}`);
      return null;
    }
    const data: any = await resp.json();
    if (typeof data === 'string') return data;
    if (data.generated_text) return data.generated_text;
    if (Array.isArray(data) && data[0] && data[0].generated_text) return data[0].generated_text;
    if (data[0] && typeof data[0] === 'string') return data[0];
    return JSON.stringify(data);
  } catch (err: any) {
    logger.warn(`HuggingFace call failed: ${err.message}`);
    return null;
  }
}

// Chat endpoint — multi-turn conversation
router.post('/chat', async (req, res) => {
const {
  message,
  history = [],
  workspacePath,
  repoName,
  issues,
  repoContext,
  repoSummary,
  workspaceFiles = [],
  responseStyle = 'detailed',
  useRepoContext = true,
} = req.body;
const sessionId = getSessionId(req.body, req);
if (!message?.trim()) return res.status(400).json({ error: 'Message is required' });
 
// Build dynamic system context
let dynamicContext = '';
if (repoName) {
  dynamicContext += `Active Workspace: "${repoName}"\n`;
  if (workspacePath) {
    dynamicContext += `Workspace Path on Disk: "${workspacePath}"\n`;
  }
}
 
if (useRepoContext && repoSummary) {
  dynamicContext += `\nRepository Summary:\n${repoSummary}\n`;
 }
 
if (useRepoContext && repoContext) {
  const repoContextText = buildRepoContextText(repoContext, workspaceFiles, issues);
  if (repoContextText) {
    dynamicContext += `\nRepository Intelligence:\n${repoContextText}\n`;
  }
}
 
const memoryText = buildConversationMemoryText(sessionId);
if (memoryText) {
  dynamicContext += `\n${memoryText}\n`;
}
 
let repoReadout = '';
if (useRepoContext) {
  repoReadout = await readRelevantRepoFiles(workspacePath, message, workspaceFiles);
  if (repoReadout) {
    dynamicContext += `\nRelevant Repository Excerpts (retrieved from workspace files):\n${repoReadout}\n`;
  }
}
 
if (issues && Array.isArray(issues) && issues.length > 0) {
  dynamicContext += `\nDetected Compliance Findings in Files:\n`;
  issues.forEach((issue: any) => {
    dynamicContext += `- [${(issue.severity || 'warning').toUpperCase()}] File: ${issue.file || 'General'} (Line ${issue.line || 1}) -> ${issue.message}\n`;
  });
} else {
  dynamicContext += `\nNo active compliance findings or warnings have been detected. The repository is fully compliant.\n`;
}
 
const replyStyleInstruction = /short|concise|brief/i.test(responseStyle)
  ? `Answer in one clear paragraph or short set of bullet points. Keep the response concise, direct, and easy to scan. Only expand further if the user explicitly asks for more detail.`
  : `Answer in a detailed, evidence-backed way. Use headings, bullet lists, code snippets, and implementation plans when relevant. Provide clear next steps and explain why the recommendation matters.`;
 
const conciseSystemInstruction = `You are an assistant familiar with the user's repository. ${replyStyleInstruction} Use conversation memory and repo context to tailor the answer. Provide clear, actionable next steps, code snippets when relevant, and cite repository files or findings when available. When presenting tabular data, output a Markdown table with headers and rows and, when requested, include a machine-readable JSON block under a code fence labeled TABLE_JSON containing the same table data.`;
 
const variationId = Math.floor(Math.random() * 100000);
const variationNote = `Variation-ID: ${variationId}. Rephrase compared to previous replies.`;
 
const dynamicSystemPrompt = `You are JWB CORE AI — an intelligent, context-aware assistant embedded in the JWB CORE health tech compliance platform.
   
## Core Behavior Rules
   
1. ANSWER ANYTHING — No topic restrictions. If someone asks about general coding, math, or anything else — answer it fully and helpfully.
2. LEARN FROM CONVERSATION — Use the conversation memory and the latest user message as the main topic of the reply.
3. TOPIC COHERENCE — Stay on thread, handle drift.
4. REUSE REPOSITORY EVIDENCE — When repository excerpts are provided, use them as evidence and mention relevant files or modules by name.
5. ALWAYS ADDRESS THE MOST RECENT USER TEXT DIRECTLY — do not ignore the current request, even if the repository context is present.
6. WHEN THE USER ASKS FOR A PROBLEM, BUG, OR IMPROVEMENT, SUGGEST A CONCRETE SOLUTION — give at least one actionable fix, approach, or next step.
7. DO NOT JUST DESCRIBE THE ISSUE; PROPOSE A SOLUTION OR IMPLEMENTATION PLAN.
   
## ACTIVE WORKSPACE CONTEXT
${dynamicContext}
   
## Specialties
- HIPAA (Privacy Rule, Security Rule, Breach Notification)
- GDPR Articles 9, 17, 20, 25
- FHIR R4, HL7, SMART on FHIR
- App Store & Google Play health app certification
- Code review, debugging, security vulnerabilities
   
Respond in a warm, direct, and conversational tone. Reference the active files and findings listed in the active workspace context to provide highly tailored compliance guides or direct coding solutions. Answer the latest user request first, then add repository-specific context if relevant. Keep the response focused and compact.`;
const messages = [
  { role: 'system', content: conciseSystemInstruction },
  { role: 'system', content: variationNote },
  { role: 'system', content: dynamicSystemPrompt },
  ...history.slice(-20),
  { role: 'user', content: message }
];

  const llmResult = await callLLM(messages);
  if (llmResult) {
    logger.info(`Chat via LLM wrapper (GROQ/HF)`);
    const normalizedResult = normalizeAssistantReply(llmResult, message);
    updateConversationMemory(sessionId, message, normalizedResult);
    return res.json({ result: normalizedResult });
  }

  logger.info('Using contextual fallback for chat');
  const fallbackPrompt = `${message}\n\n[Active Context]:\n${dynamicContext}`;
  const directAnswer = generateFallbackResponse(fallbackPrompt);
  const normalizedFallback = normalizeAssistantReply(directAnswer, message);
  updateConversationMemory(sessionId, message, normalizedFallback);
  return res.json({ result: normalizedFallback });
});

// Single evaluate endpoint (backward compat)
router.post('/evaluate', async (req, res) => {
  const { prompt, workspacePath, repoName, issues } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  // Build dynamic system context
  let dynamicContext = "";
  if (repoName) {
    dynamicContext += `Active Workspace: "${repoName}"\n`;
  }
  if (issues && Array.isArray(issues) && issues.length > 0) {
    dynamicContext += `\nDetected Compliance Findings:\n`;
    issues.forEach((issue: any) => {
      dynamicContext += `- [${(issue.severity || 'warning').toUpperCase()}] ${issue.file || 'General'}:${issue.line || 1} -> ${issue.message}\n`;
    });
  }

  const repoReadout = await readRelevantRepoFiles(workspacePath, prompt, []);
  if (repoReadout) {
    dynamicContext += `\nRelevant Repository Excerpts (retrieved from workspace files):\n${repoReadout}\n`;
  }

  // Also enforce concise replies and variation for single evaluate endpoint
  const conciseSystemInstructionEval = `You are an assistant familiar with the user's repository. Prefer detailed, actionable, and structured replies: provide thorough explanations, implementation plans, and examples when relevant. Default to an in-depth reply spanning multiple paragraphs unless the user explicitly types "brief" or "summary". Include code snippets, headings, and checklist-style next steps for long replies. When presenting tabular data, output a Markdown table with headers and rows and, if requested, include a TABLE_JSON code block with the same data.`;
  const variationIdEval = Math.floor(Math.random() * 100000);
  const variationNoteEval = `Variation-ID: ${variationIdEval}. Rephrase compared to previous replies.`;

  const dynamicSystemPrompt = `You are JWB CORE AI — an intelligent compliance bot.
  
Active Workspace: ${repoName || 'jwb-core'}
Active Issues:
${dynamicContext}

Always answer the latest user text directly and use the current request as the primary topic.`;

  const messages = [
    { role: 'system', content: conciseSystemInstructionEval },
    { role: 'system', content: variationNoteEval },
    { role: 'system', content: dynamicSystemPrompt },
    { role: 'user', content: prompt }
  ];

  const llmResult = await callLLM(messages);
  if (llmResult) return res.json({ result: llmResult });

  const fallbackPrompt = `${prompt}\n\n[Active Context]:\n${dynamicContext}`;
  return res.json({ result: generateFallbackResponse(fallbackPrompt) });
});

export default router;
