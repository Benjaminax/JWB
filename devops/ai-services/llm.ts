/**
 * Provider-agnostic LLM client.
 *
 * - Providers: Anthropic (Claude), xAI (Grok), OpenAI, Groq, Hugging Face router, or any
 *   OpenAI-compatible endpoint (OpenRouter, Together, Ollama, vLLM...) via LLM_BASE_URL.
 * - Every call has a timeout, retries transient failures with backoff, honours Retry-After,
 *   and fails over to the next provider. A circuit breaker stops hammering a provider that is down.
 * - Streaming fails over only BEFORE the first token, so users never see two answers glued together.
 *
 * Model names are configuration, not code: set *_MODEL env vars to what your account has access to.
 */
import { logger } from '../../backend/utils/logger.js';

export type ChatRole = 'system' | 'user' | 'assistant';
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface LLMOptions {
  temperature?: number;
  maxTokens?: number;
  /** Ask for a JSON object (OpenAI-compatible providers enforce it; Claude is told via the prompt). */
  json?: boolean;
  /** Abort when the client disconnects, so we stop paying for tokens nobody reads. */
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface Completion {
  text: string;
  provider: string;
  model: string;
}

export interface ProviderInfo {
  id: string;
  model: string;
  kind: 'openai' | 'anthropic';
}

interface Provider extends ProviderInfo {
  baseUrl: string;
  apiKey: string;
  extraHeaders?: Record<string, string>;
}

export class LLMUnavailableError extends Error {
  constructor(message: string, public readonly reason: 'disabled' | 'unconfigured' | 'failed' | 'aborted') {
    super(message);
    this.name = 'LLMUnavailableError';
  }
}

class HttpError extends Error {
  constructor(public status: number, message: string, public retryAfterMs?: number) {
    super(message);
  }
}

const env = (name: string): string | undefined => {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
};
const num = (name: string, fallback: number, allowZero = false) => {
  const raw = env(name);
  if (raw === undefined) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && (allowZero ? n >= 0 : n > 0) ? n : fallback;
};

// ── Provider registry ───────────────────────────────────────────────────────

const DEFAULT_ORDER = ['gemini', 'anthropic', 'openai', 'xai', 'custom', 'groq', 'huggingface'];

export function getProviders(): Provider[] {
  const all: Record<string, Provider[]> = {};

  const geminiKey = env('GEMINI_API_KEY');
  if (geminiKey) {
    all.gemini = [{
      id: 'gemini', kind: 'openai', apiKey: geminiKey,
      baseUrl: env('GEMINI_BASE_URL') || 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: env('GEMINI_MODEL') || 'gemini-3.5-flash-lite',
    }];
  }

  const anthropicKey = env('ANTHROPIC_API_KEY');
  if (anthropicKey) {
    all.anthropic = [{
      id: 'anthropic', kind: 'anthropic', apiKey: anthropicKey,
      baseUrl: env('ANTHROPIC_BASE_URL') || 'https://api.anthropic.com',
      model: env('ANTHROPIC_MODEL') || 'claude-sonnet-5-5',
    }];
  }

  const openaiKey = env('OPENAI_API_KEY');
  if (openaiKey) {
    all.openai = [{
      id: 'openai', kind: 'openai', apiKey: openaiKey,
      baseUrl: env('OPENAI_BASE_URL') || 'https://api.openai.com/v1',
      model: env('OPENAI_MODEL') || 'gpt-4o',
    }];
  }

  const xaiKey = env('XAI_API_KEY');
  if (xaiKey) {
    all.xai = [{
      id: 'xai', kind: 'openai', apiKey: xaiKey,
      baseUrl: env('XAI_BASE_URL') || 'https://api.x.ai/v1',
      model: env('XAI_MODEL') || 'grok-4',
    }];
  }

  // Any OpenAI-compatible server. API key optional (e.g. local Ollama).
  const customBase = env('LLM_BASE_URL');
  if (customBase && env('LLM_MODEL')) {
    all.custom = [{
      id: 'custom', kind: 'openai', apiKey: env('LLM_API_KEY') || '',
      baseUrl: customBase.replace(/\/+$/, ''), model: env('LLM_MODEL')!,
    }];
  }

  const groqKey = env('GROQ_API_KEY');
  if (groqKey) {
    const models = [env('GROQ_MODEL') || 'openai/gpt-oss-120b'];
    // Optional comma-separated fallbacks, e.g. GROQ_FALLBACK_MODELS=openai/gpt-oss-20b
    const fallbacks = (env('GROQ_FALLBACK_MODELS') || 'openai/gpt-oss-20b').split(',').map((s) => s.trim()).filter(Boolean);
    for (const m of fallbacks) if (!models.includes(m)) models.push(m);
    all.groq = models.map((model) => ({
      id: 'groq', kind: 'openai' as const, apiKey: groqKey,
      baseUrl: env('GROQ_BASE_URL') || 'https://api.groq.com/openai/v1', model,
    }));
  }

  // Hugging Face is only used when a model is chosen explicitly (the old default, gpt2, is not a chat model).
  const hfKey = env('HUGGINGFACE_API_KEY');
  if (hfKey && env('HUGGINGFACE_MODEL')) {
    all.huggingface = [{
      id: 'huggingface', kind: 'openai', apiKey: hfKey,
      baseUrl: env('HUGGINGFACE_BASE_URL') || 'https://router.huggingface.co/v1',
      model: env('HUGGINGFACE_MODEL')!,
    }];
  }

  const order = (env('AI_PROVIDER_ORDER') || DEFAULT_ORDER.join(',')).split(',').map((s) => s.trim().toLowerCase());
  const seen = new Set<string>();
  const result: Provider[] = [];
  for (const id of [...order, ...DEFAULT_ORDER]) {
    if (seen.has(id)) continue;
    seen.add(id);
    if (all[id]) result.push(...all[id]);
  }
  return result;
}

export function externalLLMsEnabled(): boolean {
  return process.env.ENABLE_EXTERNAL_LLMS !== 'false';
}

// ── Circuit breaker ─────────────────────────────────────────────────────────

const FAILURE_THRESHOLD = 3;
const OPEN_MS = 30_000;
const breakers = new Map<string, { failures: number; openUntil: number }>();
const breakerKey = (p: ProviderInfo) => `${p.id}:${p.model}`;

function breakerOpen(p: ProviderInfo): boolean {
  const b = breakers.get(breakerKey(p));
  return !!b && b.openUntil > Date.now();
}
function recordSuccess(p: ProviderInfo) {
  breakers.delete(breakerKey(p));
}
function recordFailure(p: ProviderInfo) {
  const b = breakers.get(breakerKey(p)) || { failures: 0, openUntil: 0 };
  b.failures += 1;
  if (b.failures >= FAILURE_THRESHOLD) b.openUntil = Date.now() + OPEN_MS;
  breakers.set(breakerKey(p), b);
}
export function resetBreakers() {
  breakers.clear();
}

// ── Message normalisation ───────────────────────────────────────────────────

/**
 * Providers disagree about message rules (Claude needs strict user/assistant alternation and a
 * separate system prompt; others are lenient). Normalise once so every provider gets valid input.
 */
export function normalizeMessages(messages: ChatMessage[]): { system: string; turns: ChatMessage[] } {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content.trim()).filter(Boolean).join('\n\n');
  const turns: ChatMessage[] = [];
  for (const m of messages) {
    if (m.role === 'system') continue;
    const content = (m.content || '').trim();
    if (!content) continue;
    const last = turns[turns.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${content}`;
    else turns.push({ role: m.role, content });
  }
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (turns.length === 0) {
    // e.g. a single system instruction with no user turn
    return { system: '', turns: [{ role: 'user', content: system || 'Hello' }] };
  }
  return { system, turns };
}

// ── HTTP plumbing ───────────────────────────────────────────────────────────

function parseRetryAfter(res: Response): number | undefined {
  const raw = res.headers.get('retry-after');
  if (!raw) return undefined;
  const secs = Number(raw);
  if (Number.isFinite(secs)) return Math.min(secs * 1000, 5000);
  const date = Date.parse(raw);
  return Number.isNaN(date) ? undefined : Math.min(Math.max(date - Date.now(), 0), 5000);
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(new LLMUnavailableError('Request aborted', 'aborted')); }, { once: true });
  });

function buildRequest(p: Provider, messages: ChatMessage[], opts: LLMOptions, stream: boolean) {
  const { system, turns } = normalizeMessages(messages);
  const temperature = opts.temperature ?? 0.3;
  const maxTokens = opts.maxTokens ?? 2048;

  if (p.kind === 'anthropic') {
    const jsonHint = opts.json ? '\n\nRespond with a single valid JSON object and nothing else.' : '';
    return {
      url: `${p.baseUrl}/v1/messages`,
      headers: { 'x-api-key': p.apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' } as Record<string, string>,
      body: {
        model: p.model, max_tokens: maxTokens, temperature, stream,
        ...(system || jsonHint ? { system: system + jsonHint } : {}),
        messages: turns,
      },
    };
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (p.apiKey) headers.Authorization = `Bearer ${p.apiKey}`;
  return {
    url: `${p.baseUrl}/chat/completions`,
    headers,
    body: {
      model: p.model, temperature, max_tokens: maxTokens, stream,
      messages: [...(system ? [{ role: 'system', content: system }] : []), ...turns],
      ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
    },
  };
}

async function post(p: Provider, messages: ChatMessage[], opts: LLMOptions, stream: boolean, connectTimeoutMs: number): Promise<Response> {
  const req = buildRequest(p, messages, opts, stream);
  const timeout = AbortSignal.timeout(connectTimeoutMs);
  const signal = opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout;
  let res: Response;
  try {
    res = await fetch(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(req.body), signal });
  } catch (err: any) {
    if (opts.signal?.aborted) throw new LLMUnavailableError('Request aborted', 'aborted');
    throw new HttpError(0, err?.name === 'TimeoutError' ? 'timeout' : err?.message || 'network error');
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new HttpError(res.status, body.slice(0, 300), parseRetryAfter(res));
  }
  return res;
}

const isTransient = (e: unknown) => e instanceof HttpError && (e.status === 0 || e.status === 408 || e.status === 429 || e.status >= 500);

/** Retry transient failures on one provider. */
async function withRetry<T>(p: Provider, opts: LLMOptions, fn: () => Promise<T>): Promise<T> {
  const attempts = num('AI_MAX_RETRIES', 2, true) + 1;
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (err instanceof LLMUnavailableError || !isTransient(err) || i === attempts - 1) throw err;
      const wait = (err as HttpError).retryAfterMs ?? Math.min(400 * 2 ** i, 3000) + Math.random() * 250;
      logger.warn(`[AI] ${p.id}/${p.model} transient failure, retrying`, { status: (err as HttpError).status, attempt: i + 1, waitMs: Math.round(wait) });
      await sleep(wait, opts.signal);
    }
  }
  throw lastErr;
}

function describe(err: unknown): string {
  return err instanceof HttpError ? `HTTP ${err.status}${err.message ? `: ${err.message}` : ''}` : String((err as Error)?.message || err);
}

function usableProviders(): Provider[] {
  if (!externalLLMsEnabled()) throw new LLMUnavailableError('External LLMs are disabled (ENABLE_EXTERNAL_LLMS=false)', 'disabled');
  const providers = getProviders();
  if (providers.length === 0) throw new LLMUnavailableError('No AI provider is configured', 'unconfigured');
  return providers;
}

// ── Non-streaming completion ────────────────────────────────────────────────

export async function complete(messages: ChatMessage[], opts: LLMOptions = {}): Promise<Completion> {
  const providers = usableProviders();
  const timeoutMs = opts.timeoutMs ?? num('AI_TIMEOUT_MS', 60_000);
  const errors: string[] = [];

  for (const p of providers) {
    if (breakerOpen(p)) { errors.push(`${p.id}/${p.model}: circuit open`); continue; }
    try {
      const text = await withRetry(p, opts, async () => {
        const res = await post(p, messages, opts, false, timeoutMs);
        const data: any = await res.json();
        const out = p.kind === 'anthropic'
          ? (data.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('')
          : data.choices?.[0]?.message?.content;
        if (!out || !String(out).trim()) throw new HttpError(502, 'empty response');
        return String(out);
      });
      recordSuccess(p);
      return { text, provider: p.id, model: p.model };
    } catch (err) {
      if (err instanceof LLMUnavailableError) throw err;
      recordFailure(p);
      errors.push(`${p.id}/${p.model}: ${describe(err)}`);
      logger.warn(`[AI] ${p.id}/${p.model} failed, trying next`, { error: describe(err) });
    }
  }
  throw new LLMUnavailableError(`All AI providers failed (${errors.join('; ')})`, 'failed');
}

// ── Streaming ───────────────────────────────────────────────────────────────

/** Parse an SSE byte stream into `data:` payload strings. Exported for tests. */
export async function* readSSE(body: ReadableStream<Uint8Array>, idleMs: number, signal?: AbortSignal): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      let timer: NodeJS.Timeout | undefined;
      const idle = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new HttpError(0, 'stream stalled')), idleMs); });
      let chunk: { done: boolean; value?: Uint8Array };
      try {
        chunk = await Promise.race([reader.read(), idle]);
      } finally {
        clearTimeout(timer);
      }
      if (signal?.aborted) throw new LLMUnavailableError('Request aborted', 'aborted');
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value as Uint8Array, { stream: true });
      let idx: number;
      while ((idx = buffer.search(/\r?\n\r?\n/)) !== -1) {
        const rawEvent = buffer.slice(0, idx);
        buffer = buffer.slice(idx).replace(/^\r?\n\r?\n/, '');
        const data = rawEvent.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n');
        if (data) yield data;
      }
    }
    const tail = buffer.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n');
    if (tail) yield tail;
  } finally {
    reader.cancel().catch(() => undefined);
  }
}

function extractDelta(p: Provider, data: string): { text?: string; done?: boolean } {
  if (data === '[DONE]') return { done: true };
  let json: any;
  try { json = JSON.parse(data); } catch { return {}; }
  if (p.kind === 'anthropic') {
    if (json.type === 'content_block_delta' && json.delta?.type === 'text_delta') return { text: json.delta.text };
    if (json.type === 'message_stop') return { done: true };
    if (json.type === 'error') throw new HttpError(502, json.error?.message || 'provider stream error');
    return {};
  }
  const text = json.choices?.[0]?.delta?.content;
  return typeof text === 'string' && text ? { text } : {};
}

/**
 * Stream a reply. Calls `onMeta` once, with the provider that is answering, before the first token.
 * Fails over to the next provider only if nothing has been emitted yet.
 */
export async function* streamChat(
  messages: ChatMessage[],
  opts: LLMOptions = {},
  onMeta?: (meta: { provider: string; model: string }) => void,
): AsyncGenerator<string> {
  const providers = usableProviders();
  const connectMs = opts.timeoutMs ?? num('AI_TIMEOUT_MS', 60_000);
  const idleMs = num('AI_STREAM_IDLE_MS', 30_000);
  const errors: string[] = [];

  for (const p of providers) {
    if (breakerOpen(p)) { errors.push(`${p.id}/${p.model}: circuit open`); continue; }
    let emitted = false;
    try {
      const res = await withRetry(p, opts, () => post(p, messages, opts, true, connectMs));
      if (!res.body) throw new HttpError(502, 'no response body');
      let announced = false;
      for await (const data of readSSE(res.body, idleMs, opts.signal)) {
        const { text, done } = extractDelta(p, data);
        if (text) {
          if (!announced) { announced = true; onMeta?.({ provider: p.id, model: p.model }); }
          emitted = true;
          yield text;
        }
        if (done) break;
      }
      if (!emitted) throw new HttpError(502, 'empty stream');
      recordSuccess(p);
      return;
    } catch (err) {
      if (err instanceof LLMUnavailableError) throw err;
      recordFailure(p);
      if (emitted) throw err; // mid-answer failure: let the caller tell the user the answer was cut off
      errors.push(`${p.id}/${p.model}: ${describe(err)}`);
      logger.warn(`[AI] ${p.id}/${p.model} stream failed before first token, trying next`, { error: describe(err) });
    }
  }
  throw new LLMUnavailableError(`All AI providers failed (${errors.join('; ')})`, 'failed');
}

// ── Introspection (never exposes keys) ──────────────────────────────────────

export function getAiStatus() {
  return {
    enabled: externalLLMsEnabled(),
    providers: getProviders().map((p) => ({
      id: p.id, model: p.model, healthy: !breakerOpen(p),
    })),
  };
}
