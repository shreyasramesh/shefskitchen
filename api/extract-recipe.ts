/**
 * POST /api/extract-recipe   { url: string, collections?: string[] }   (needs the app passcode)
 *
 * Turns a YouTube video (Shorts or long-form) into a YessChef recipe draft. Gemini watches the actual
 * video (frames + audio) via its native YouTube URL support, so we get on-screen quantities, the
 * spoken process and a timestamp for each step — without downloading the video ourselves.
 */
import { gemini, geminiText, handle, HttpError, requirePasscode } from './_lib/server.js';
import { COMMON_RULES, draftSchema, normalizeDraft, type RecipeDraftResponse } from './_lib/recipeDraft.js';

export const maxDuration = 300;

const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';

/** Accepts watch, youtu.be, shorts, live, embed and m. URLs (or a bare 11-char id). */
export function parseYouTubeId(input: string): { id: string; isShort: boolean } | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return { id: s, isShort: false };
  let u: URL;
  try {
    u = new URL(s.startsWith('http') ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  if (host === 'youtu.be') {
    const id = u.pathname.slice(1, 12);
    return /^[\w-]{11}$/.test(id) ? { id, isShort: false } : null;
  }
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null;
  const v = u.searchParams.get('v');
  if (v && /^[\w-]{11}$/.test(v)) return { id: v, isShort: false };
  const m = u.pathname.match(/^\/(shorts|live|embed|v)\/([\w-]{11})/);
  return m ? { id: m[2], isShort: m[1] === 'shorts' } : null;
}

async function fetchOEmbed(videoId: string) {
  try {
    const r = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`
    );
    if (!r.ok) return null;
    return (await r.json()) as { title?: string; author_name?: string };
  } catch {
    return null;
  }
}

export async function extractRecipe(url: string, collections: string[] = []): Promise<RecipeDraftResponse> {
  const parsed = parseYouTubeId(url);
  if (!parsed) throw new HttpError(400, "That doesn't look like a YouTube link.");
  const { id, isShort } = parsed;
  const canonicalUrl = `https://www.youtube.com/watch?v=${id}`;

  const meta = await fetchOEmbed(id);
  if (!meta) throw new HttpError(404, "Couldn't open that video — it may be private, age-restricted or removed.");

  const prompt = [
    'You are a meticulous recipe editor. Watch this entire cooking video — use BOTH what is shown on screen',
    '(on-screen text, quantities, ingredients being added, doneness cues) and what is said — and write it up as a clean recipe.',
    '',
    'Rules:',
    COMMON_RULES(collections),
    '- Use quantities shown or said; if none, estimate sensibly. Use metric or US units as the video does.',
    '- Give each step the timestamp where it starts. Translate non-English speech into English.',
    '- If the video is not a recipe, set isRecipe=false and leave lists empty.',
  ].join('\n');

  const json = await gemini(MODEL, {
    contents: [
      {
        parts: [
          { file_data: { file_uri: canonicalUrl, mime_type: 'video/*' } },
          { text: `Video title: ${meta.title ?? ''}\nChannel: ${meta.author_name ?? ''}\n\n${prompt}` },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: draftSchema({ video: true, photo: false }),
      temperature: 0.2,
      // Low resolution keeps long-form videos (up to a few hours) within the context window and fast.
      mediaResolution: isShort ? 'MEDIA_RESOLUTION_MEDIUM' : 'MEDIA_RESOLUTION_LOW',
    },
  });

  let data: Partial<RecipeDraftResponse>;
  try {
    data = JSON.parse(geminiText(json));
  } catch {
    throw new HttpError(502, 'The model returned an unreadable response. Try again.');
  }

  return normalizeDraft(
    data,
    {
      origin: 'video',
      videoId: id,
      sourceUrl: canonicalUrl,
      videoTitle: meta.title ?? '',
      channel: meta.author_name ?? '',
      thumbnail: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
      isShort,
    },
    collections,
    meta.title
  );
}

export const POST = handle(async request => {
  requirePasscode(request);
  const { url, collections } = (await request.json()) as { url?: string; collections?: string[] };
  if (!url) throw new HttpError(400, 'Missing "url".');
  return extractRecipe(url, Array.isArray(collections) ? collections.slice(0, 40) : []);
});
