/**
 * Client for the JWB CORE AI endpoints.
 *
 * - Sends the logged-in user's token (the AI routes require login).
 * - Streams the reply (Server-Sent Events) so text appears as it is generated.
 * - Falls back to the non-streaming endpoint if streaming is unavailable.
 * - Works with VITE_API_URL set either as "http://host" or "http://host/api".
 */

export class AiClientError extends Error {
  status?: number;
  /** True when some of the answer had already been received. */
  partial: boolean;
  constructor(message: string, opts: { status?: number; partial?: boolean } = {}) {
    super(message);
    this.name = 'AiClientError';
    this.status = opts.status;
    this.partial = !!opts.partial;
  }
}

export function apiBase(): string {
  const raw = ((import.meta as any).env?.VITE_API_URL || '').replace(/\/+$/, '');
  if (!raw) return '/api';
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

const getToken = (): string | null => {
  try { return localStorage.getItem('jwb_access_token'); } catch { return null; }
};

export function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function refreshAccessToken(): Promise<boolean> {
  try {
    const res = await fetch(`${apiBase()}/auth/refresh-token`, { method: 'POST', credentials: 'include' });
    if (!res.ok) return false;
    const { accessToken } = await res.json();
    if (!accessToken) return false;
    localStorage.setItem('jwb_access_token', accessToken);
    return true;
  } catch {
    return false;
  }
}

async function post(path: string, payload: unknown, signal?: AbortSignal, allowRefresh = true): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
    throw new AiClientError('Could not reach the server. Check your connection and try again.');
  }
  // 401 = no token, 403 = expired/invalid token: refresh once, then retry.
  if ((res.status === 401 || res.status === 403) && allowRefresh && (await refreshAccessToken())) {
    return post(path, payload, signal, false);
  }
  return res;
}

async function toError(res: Response): Promise<AiClientError> {
  const data: any = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    return new AiClientError('Please sign in again to use the AI assistant.', { status: res.status });
  }
  return new AiClientError(data?.message || 'The AI assistant could not answer right now.', { status: res.status });
}

/** One-shot request (no streaming). */
export async function askAi(payload: unknown, signal?: AbortSignal): Promise<string> {
  const res = await post('/ai/chat', payload, signal);
  if (!res.ok) throw await toError(res);
  const data: any = await res.json().catch(() => ({}));
  if (!data?.result) throw new AiClientError('The AI assistant returned an empty answer.');
  return String(data.result);
}

export interface StreamHandlers {
  /** Called with the full text so far each time new text arrives. */
  onText: (textSoFar: string) => void;
  onMeta?: (meta: { provider: string; model: string }) => void;
  signal?: AbortSignal;
}

/** Streamed request. Resolves with the complete answer. */
export async function askAiStream(payload: unknown, handlers: StreamHandlers): Promise<string> {
  const res = await post('/ai/chat/stream', payload, handlers.signal);
  // Older servers without the streaming route: use the normal endpoint.
  if (res.status === 404 || res.status === 405) {
    const text = await askAi(payload, handlers.signal);
    handlers.onText(text);
    return text;
  }
  if (!res.ok) throw await toError(res);
  if (!res.body) {
    const text = await askAi(payload, handlers.signal);
    handlers.onText(text);
    return text;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';

  const handleEvent = (raw: string) => {
    let event = 'message';
    const dataLines: string[] = [];
    for (const line of raw.split(/\r?\n/)) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
    }
    if (!dataLines.length) return;
    let data: any;
    try { data = JSON.parse(dataLines.join('\n')); } catch { return; }
    if (event === 'delta' && typeof data.text === 'string') {
      text += data.text;
      handlers.onText(text);
    } else if (event === 'meta') {
      handlers.onMeta?.(data);
    } else if (event === 'error') {
      throw new AiClientError(data?.message || 'The response was interrupted.', { partial: text.length > 0 });
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.search(/\r?\n\r?\n/)) !== -1) {
        const rawEvent = buffer.slice(0, idx);
        buffer = buffer.slice(idx).replace(/^\r?\n\r?\n/, '');
        handleEvent(rawEvent);
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
    if (err instanceof AiClientError) throw err;
    throw new AiClientError('The connection dropped before the answer finished.', { partial: text.length > 0 });
  }
  if (!text.trim()) throw new AiClientError('The AI assistant returned an empty answer.');
  return text;
}
