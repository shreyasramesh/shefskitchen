/** Shared helpers for /api functions (files under api/_lib are not exposed as routes). */

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function handle(fn: (request: Request) => Promise<unknown>) {
  return async (request: Request): Promise<Response> => {
    try {
      const result = await fn(request);
      return result instanceof Response ? result : Response.json(result);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      const message = e instanceof Error ? e.message : 'Something went wrong.';
      if (status >= 500) console.error(e);
      return Response.json({ error: message }, { status });
    }
  };
}

/**
 * Anything that writes data or spends Gemini credits needs the app passcode
 * (YESSCHEF_PASSCODE env var), sent by the app as the `x-yesschef-passcode` header.
 */
export function requirePasscode(request: Request) {
  const expected = process.env.YESSCHEF_PASSCODE;
  if (!expected) return; // not configured (local tinkering) — allow
  const got = request.headers.get('x-yesschef-passcode') || '';
  if (got !== expected) throw new HttpError(401, 'Passcode required.');
}

export function geminiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new HttpError(500, 'GEMINI_API_KEY is not set on the server.');
  return key;
}

type GeminiResponse = {
  error?: { message?: string };
  candidates?: Array<{ content?: { parts?: Array<{ text?: string; inlineData?: { data: string; mimeType: string }; inline_data?: { data: string; mime_type: string } }> } }>;
};

export async function gemini(model: string, body: unknown): Promise<GeminiResponse> {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey() },
    body: JSON.stringify(body),
  });
  const json = (await r.json().catch(() => ({}))) as GeminiResponse;
  if (!r.ok) {
    const msg = json.error?.message || `Gemini request failed (${r.status}).`;
    if (/api key not valid|API_KEY_INVALID|permission/i.test(msg)) {
      throw new HttpError(500, 'The server\u2019s GEMINI_API_KEY was rejected by Google.');
    }
    if (r.status === 429) throw new HttpError(429, 'Gemini rate limit reached \u2014 wait a minute and try again.');
    throw new HttpError(r.status === 400 ? 422 : 502, msg);
  }
  return json;
}

export function geminiText(json: GeminiResponse): string {
  return json.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '';
}

export function geminiImage(json: GeminiResponse): { data: string; mimeType: string } | null {
  for (const p of json.candidates?.[0]?.content?.parts ?? []) {
    if (p.inlineData) return { data: p.inlineData.data, mimeType: p.inlineData.mimeType };
    if (p.inline_data) return { data: p.inline_data.data, mimeType: p.inline_data.mime_type };
  }
  return null;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
