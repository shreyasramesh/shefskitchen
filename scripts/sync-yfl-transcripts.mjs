#!/usr/bin/env node
/**
 * Syncs all Your Food Lab (Chef Sanjyot Keer) recipes in recipes/recipes.json from their
 * actual YouTube video transcripts + written descriptions, updating ingredients, directions,
 * flowchart cells, timestamps, tips, and regenerating recipes/cards/<slug>.svg.
 *
 * Usage:
 *   node scripts/sync-yfl-transcripts.mjs                # all 75 YFL recipes (resumable via cache)
 *   node scripts/sync-yfl-transcripts.mjs --only=aloo-gobi,dal-tadka
 *   node scripts/sync-yfl-transcripts.mjs --refresh      # ignore cached extractions
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE_DIR = path.join(ROOT, 'scripts', '.yfl-cache');
const RECIPES_PATH = path.join(ROOT, 'recipes', 'recipes.json');
const CARDS_DIR = path.join(ROOT, 'recipes', 'cards');
const YFL_TS_PATH = path.join(ROOT, 'src', 'data', 'yflVideos.ts');

fs.mkdirSync(CACHE_DIR, { recursive: true });

// Load GEMINI_API_KEY preferring .env.local over shell
function loadGeminiKey() {
  for (const f of ['.env.local', '.env']) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^\s*GEMINI_API_KEY\s*=\s*["']?([^"'\n]*)["']?\s*$/);
      if (m && m[1].trim()) return m[1].trim();
    }
  }
  return process.env.GEMINI_API_KEY || '';
}

const GEMINI_KEY = loadGeminiKey();
if (!GEMINI_KEY) {
  console.error('Missing GEMINI_API_KEY in .env.local');
  process.exit(1);
}
const MODEL = 'gemini-flash-latest';

// Parse args
const args = process.argv.slice(2);
const onlyArg = args.find(a => a.startsWith('--only='));
const onlySlugs = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',').map(s => s.trim()).filter(Boolean)) : null;
const forceRefresh = args.includes('--refresh');

// Parse src/data/yflVideos.ts
function loadYflVideos() {
  const txt = fs.readFileSync(YFL_TS_PATH, 'utf8');
  const out = [];
  const re = /'([^']+)':\s*\{\s*videoId:\s*'([^']+)',\s*title:\s*'((?:\\'|[^'])*)'/g;
  let m;
  while ((m = re.exec(txt)) !== null) {
    out.push({ slug: m[1], videoId: m[2], title: m[3].replace(/\\'/g, "'") });
  }
  return out;
}

function fmtSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function parseJson3Transcript(raw) {
  try {
    const data = JSON.parse(raw);
    const lines = [];
    let lastBucket = -999;
    let buf = [];
    const flush = (sec) => {
      const text = buf.join(' ').replace(/\s+/g, ' ').trim();
      if (text) lines.push(`[${fmtSec(sec)}] ${text}`);
      buf = [];
    };
    for (const ev of data.events || []) {
      if (!ev.segs) continue;
      const t = ev.segs.map(s => s.utf8 || '').join('').replace(/\n/g, ' ').trim();
      if (!t || t === '[Music]') continue;
      const sec = Math.floor((ev.tStartMs || 0) / 1000);
      if (sec - lastBucket >= 15 && buf.length) {
        flush(lastBucket);
        lastBucket = sec;
      }
      if (lastBucket < 0) lastBucket = sec;
      buf.push(t);
    }
    if (buf.length) flush(Math.max(0, lastBucket));
    return lines.join('\n');
  } catch {
    return '';
  }
}

function parseVttTranscript(vtt) {
  const lines = [];
  const blocks = vtt.split(/\n\n+/);
  let lastSec = -999;
  let lastText = '';
  for (const b of blocks) {
    const m = b.match(/(\d{2}):(\d{2}):(\d{2})\.\d+\s*-->/);
    if (!m) continue;
    const sec = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    const text = b
      .split('\n')
      .slice(1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text || text === lastText) continue;
    lastText = text;
    if (sec - lastSec >= 10) {
      lines.push(`[${fmtSec(sec)}] ${text}`);
      lastSec = sec;
    } else if (lines.length) {
      lines[lines.length - 1] += ' ' + text;
    }
  }
  return lines.join('\n');
}

async function fetchVideoData(video) {
  const cacheFile = path.join(CACHE_DIR, `${video.slug}.meta.json`);
  if (!forceRefresh && fs.existsSync(cacheFile)) {
    return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  }

  const url = `https://www.youtube.com/watch?v=${video.videoId}`;
  const { stdout } = await execFileAsync('yt-dlp', ['--dump-json', '--skip-download', '--no-warnings', url], {
    maxBuffer: 25 * 1024 * 1024,
    timeout: 45000,
  });
  const info = JSON.parse(stdout);
  const description = String(info.description || '');

  // Pick best English subtitle track
  const subMaps = [info.subtitles || {}, info.automatic_captions || {}];
  const langOrder = ['en', 'en-GB', 'en-IN', 'en-US', 'en-orig'];
  let transcript = '';

  outer: for (const map of subMaps) {
    for (const lang of langOrder) {
      const tracks = map[lang];
      if (!Array.isArray(tracks) || !tracks.length) continue;
      const json3 = tracks.find(t => t.ext === 'json3' && t.url);
      const vtt = tracks.find(t => t.ext === 'vtt' && t.url);
      const chosen = json3 || vtt;
      if (!chosen) continue;
      try {
        const res = await fetch(chosen.url);
        if (!res.ok) continue;
        const body = await res.text();
        transcript = chosen.ext === 'json3' ? parseJson3Transcript(body) : parseVttTranscript(body);
        if (transcript.length > 100) break outer;
      } catch {
        // try next
      }
    }
  }

  const result = {
    slug: video.slug,
    videoId: video.videoId,
    title: info.title || video.title,
    duration: info.duration || 0,
    description,
    transcript,
  };
  fs.writeFileSync(cacheFile, JSON.stringify(result, null, 2));
  return result;
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    serves: { type: 'STRING', description: 'e.g. "Serves 3–4 · Prep 10 min · Cook 25 min"' },
    groups: {
      type: 'ARRAY',
      description: 'Ingredient groups in cooking order (1–3 groups). Use null name for a single ungrouped list.',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING', nullable: true },
          ingredients: {
            type: 'ARRAY',
            items: { type: 'STRING' },
            description: 'Clean English ingredient lines with exact quantities from the video/description (no Hindi script, e.g. "1 medium cauliflower (500 g), cut into florets").',
          },
        },
        required: ['ingredients'],
      },
    },
    steps: {
      type: 'ARRAY',
      description: '4 to 6 clear, exact sequential cooking steps from Chef Sanjyot Keer\'s video.',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING', description: 'Short 2–4 word lowercase action label for the flowchart cell (e.g. "blanch & prep", "temper spices", "sauté & simmer", "finish & garnish").' },
          text: { type: 'STRING', description: 'Exact detailed cooking direction for this stage, including heat levels, exact times, and doneness cues from the video.' },
          startSeconds: { type: 'INTEGER', nullable: true, description: 'Timestamp in seconds where this step begins in the transcript, if known.' },
          timerMinutes: { type: 'INTEGER', nullable: true, description: 'Active cook/simmer/rest timer in minutes for this step, if any.' },
          ingredientIndices: {
            type: 'ARRAY',
            items: { type: 'INTEGER' },
            description: '0-based flat indices of the ingredients (counting only ingredient items, NOT group headers) used in this step.',
          },
        },
        required: ['label', 'text', 'ingredientIndices'],
      },
    },
    notes: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: '1 to 3 concise Chef Sanjyot Keer cooking tips from the video (no ads/promos).',
    },
  },
  required: ['serves', 'groups', 'steps', 'notes'],
};

async function extractWithGemini(recipeTitle, meta, attempt = 1) {
  const cacheFile = path.join(CACHE_DIR, `${meta.slug}.extracted.json`);
  if (!forceRefresh && fs.existsSync(cacheFile)) {
    return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  }

  const prompt = [
    `You are a meticulous recipe editor updating our recipe "${recipeTitle}" to match Chef Sanjyot Keer's exact Your Food Lab YouTube video.`,
    '',
    'Use BOTH the written recipe in the video description AND the video transcript below.',
    'Rules:',
    '- Extract the EXACT ingredients and measurements from Chef Sanjyot Keer\'s recipe. Write in clean English only (strip Hindi script like "| फूलगोभी" and remove ALL brand promos, Amazon/Curaa links, and sponsor mentions).',
    '- If the video makes two dishes (e.g., "Idli Sambar" when our recipe is "Idli", or "Paneer Ghee Roast + Sponge Dosa" when our recipe is "Paneer Ghee Roast"), focus strictly on our target dish: "' + recipeTitle + '".',
    '- Organize into 1–3 logical ingredient groups (e.g. "Prep", "Curry Base", "Tadka" — or a single group with name: null if simple). Keep ingredient count clean (typically 8–20 lines).',
    '- Write 4 to 5 (max 6) rich, exact sequential steps covering Chef Sanjyot Keer\'s real method, heat levels, and doneness cues. Each step gets a short 2–4 word lowercase `label` for the interactive flowchart card.',
    '- Include accurate `startSeconds` from the `[M:SS]` transcript timestamps and `timerMinutes` when a step cooks/simmers/rests for a specific duration.',
    '- For `ingredientIndices`, list the 0-based flat ingredient indices (excluding group headers) used in that step.',
    '- Include 1–3 practical Chef Sanjyot Keer tips in `notes`.',
    '',
    `Video title: ${meta.title}`,
    '',
    '--- VIDEO DESCRIPTION ---',
    meta.description.slice(0, 12000),
    '',
    '--- VIDEO TRANSCRIPT ---',
    (meta.transcript || '(No transcript available — use the written recipe in the description.)').slice(0, 18000),
  ].join('\n');

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(GEMINI_KEY)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.15,
        },
      }),
    }
  );

  if (!res.ok) {
    const txt = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      await new Promise(r => setTimeout(r, attempt * 2500));
      return extractWithGemini(recipeTitle, meta, attempt + 1);
    }
    throw new Error(`Gemini ${res.status}: ${txt.slice(0, 200)}`);
  }

  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty Gemini response');
  const parsed = JSON.parse(text);
  fs.writeFileSync(cacheFile, JSON.stringify(parsed, null, 2));
  return parsed;
}

function buildUpdatedRecipe(existing, extracted) {
  const lines = [];
  const groups = [];
  const flatToLineIdx = [];

  const rawGroups = Array.isArray(extracted.groups) && extracted.groups.length
    ? extracted.groups
    : [{ name: null, ingredients: [] }];

  const multiGroup = rawGroups.length > 1;
  for (const g of rawGroups) {
    const ings = (g.ingredients || []).map(s => String(s).trim()).filter(Boolean);
    if (!ings.length) continue;
    const from = lines.length;
    const gName = multiGroup && g.name ? String(g.name).replace(/:$/, '').trim() : null;
    if (gName) {
      lines.push({ t: gName, h: true });
    }
    for (const ing of ings) {
      flatToLineIdx.push(lines.length);
      lines.push({ t: ing, h: false });
    }
    groups.push({ name: gName, from, to: lines.length - 1 });
  }

  if (!lines.length) return existing;

  const rawSteps = (extracted.steps || []).filter(s => s && s.text && String(s.text).trim()).slice(0, 6);
  if (!rawSteps.length) return existing;

  const lastLineIdx = lines.length - 1;
  let prevSpan = [0, lastLineIdx];

  const cells = rawSteps.map((s, idx) => {
    const isLast = idx === rawSteps.length - 1;
    const mapped = (s.ingredientIndices || [])
      .map(fi => flatToLineIdx[fi])
      .filter(li => typeof li === 'number' && li >= 0 && li <= lastLineIdx);
    const span = mapped.length ? [Math.min(...mapped), Math.max(...mapped)] : prevSpan;
    prevSpan = span;
    const label = String(s.label || 'cook').toLowerCase().trim().slice(0, 28);
    const timer = typeof s.timerMinutes === 'number' && s.timerMinutes > 0 && s.timerMinutes <= 240 ? Math.round(s.timerMinutes) : null;
    return {
      label,
      col: idx,
      span: isLast ? null : span,
      full: isLast,
      track: isLast ? -1 : 0,
      shared: isLast,
      merge: false,
      timer,
      step: idx,
    };
  });

  const steps = rawSteps.map(s => String(s.text).trim());
  const stepTimes = rawSteps.map(s => (typeof s.startSeconds === 'number' && s.startSeconds >= 0 ? Math.round(s.startSeconds) : null));
  const notes = (extracted.notes || []).map(s => String(s).trim()).filter(Boolean).slice(0, 3);

  return {
    ...existing,
    serves: String(extracted.serves || existing.serves || '').trim(),
    lines,
    groups: groups.length ? groups : [{ name: null, from: 0, to: lastLineIdx }],
    tracks: 1,
    cells,
    steps,
    stepTimes,
    notes: notes.length ? notes : existing.notes,
  };
}

// Generate matching green-bordered SVG card for recipes/cards/<slug>.svg
function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function wrapText(text, maxChars) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}
function renderCardSvg(recipe) {
  const ncols = Math.max(1, recipe.cells.reduce((m, c) => Math.max(m, c.col + 1), 0));
  const margin = 18;
  const ingColW = 430;
  const stepColW = Math.max(130, Math.min(220, Math.round(454 / ncols)));
  const cardW = ingColW + ncols * stepColW;
  const totalW = cardW + margin * 2;
  const font = 'Liberation Sans, Noto Sans Devanagari, Arial, sans-serif';

  const titleH = 54;
  const servesH = 51;
  const headerBottom = margin + titleH + servesH;

  const rowTops = [];
  const rowHeights = [];
  const rowWrapped = [];
  let y = headerBottom;

  for (const line of recipe.lines) {
    rowTops.push(y);
    const wrapped = wrapText(line.t, line.h ? 30 : 34);
    rowWrapped.push(wrapped);
    const h = line.h ? 40 : Math.max(46, wrapped.length * 30 + 18);
    rowHeights.push(h);
    y += h;
  }

  const gridBottom = y;
  const totalH = gridBottom + margin;

  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">`);
  out.push(`<rect x="0" y="0" width="${totalW}" height="${totalH}" fill="white"/>`);
  out.push(`<rect x="${margin}" y="${margin}" width="${cardW}" height="${gridBottom - margin}" fill="none" stroke="#2e7d32" stroke-width="4"/>`);

  const titleBottom = margin + titleH;
  out.push(`<line x1="${margin}" y1="${titleBottom}" x2="${margin + cardW}" y2="${titleBottom}" stroke="#2e7d32" stroke-width="3"/>`);
  out.push(`<text x="${margin + 14}" y="${margin + 37}" font-family="${font}" font-size="27" font-weight="bold" fill="#2e7d32">${escapeXml(recipe.title)}</text>`);

  out.push(`<line x1="${margin}" y1="${headerBottom}" x2="${margin + cardW}" y2="${headerBottom}" stroke="#2e7d32" stroke-width="3"/>`);
  out.push(`<text x="${totalW / 2}" y="${titleBottom + 36}" text-anchor="middle" font-family="${font}" font-size="23" font-weight="bold" fill="black">${escapeXml(recipe.serves || `${recipe.cells.length} steps`)}</text>`);

  const ingRight = margin + ingColW;
  out.push(`<line x1="${ingRight}" y1="${headerBottom}" x2="${ingRight}" y2="${gridBottom}" stroke="#2e7d32" stroke-width="3"/>`);

  recipe.lines.forEach((line, i) => {
    const top = rowTops[i];
    const h = rowHeights[i];
    const wrapped = rowWrapped[i];
    if (line.h) {
      out.push(`<rect x="${margin + 2}" y="${top}" width="${ingColW - 4}" height="${h}" fill="#f1f8e9"/>`);
      out.push(`<text x="${margin + 12}" y="${top + 27}" font-family="${font}" font-size="21" font-weight="bold" fill="#2e7d32">${escapeXml(line.t)}</text>`);
    } else {
      wrapped.forEach((txt, li) => {
        out.push(`<text x="${margin + 12}" y="${top + 31 + li * 30}" font-family="${font}" font-size="23" fill="black">${escapeXml(txt)}</text>`);
      });
    }
    if (i < recipe.lines.length - 1) {
      out.push(`<line x1="${margin}" y1="${top + h}" x2="${ingRight}" y2="${top + h}" stroke="#2e7d32" stroke-width="1.6"/>`);
    }
  });

  // Cumulative spans (matching flowchart.ts)
  const lastRow = recipe.lines.length - 1;
  let runningMax = -1;
  recipe.cells.forEach(c => {
    let s0 = 0;
    let s1 = lastRow;
    if (!c.full && Array.isArray(c.span)) {
      s0 = Math.max(0, Math.min(c.span[0], lastRow));
      s1 = Math.max(s0, Math.min(c.span[1], lastRow));
      if (runningMax >= 0) s0 = Math.min(s0, runningMax);
      runningMax = Math.max(runningMax, s1);
    }
    const x1 = ingRight + c.col * stepColW;
    const y1 = rowTops[s0] ?? headerBottom;
    const y2 = (rowTops[s1] ?? headerBottom) + (rowHeights[s1] ?? 46);
    out.push(`<rect x="${x1}" y="${y1}" width="${stepColW}" height="${y2 - y1}" fill="white" stroke="#2e7d32" stroke-width="1.6"/>`);
    const labelWithTimer = c.timer ? `${c.label} (${c.timer} min)` : c.label;
    const maxChars = Math.max(10, Math.floor((stepColW - 20) / 11));
    const wrapped = wrapText(labelWithTimer, maxChars);
    const lineH = 26;
    const startY = y1 + (y2 - y1 - wrapped.length * lineH) / 2 + 20;
    const cx = x1 + stepColW / 2;
    wrapped.forEach((ln, li) => {
      out.push(`<text x="${cx}" y="${startY + li * lineH}" text-anchor="middle" font-family="${font}" font-size="20" fill="black">${escapeXml(ln)}</text>`);
    });
  });

  out.push('</svg>');
  return out.join('\n');
}

async function runPool(items, concurrency, fn) {
  let next = 0;
  const results = [];
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++;
      results[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  const yflAll = loadYflVideos();
  const targets = onlySlugs ? yflAll.filter(v => onlySlugs.has(v.slug)) : yflAll;
  const raw = JSON.parse(fs.readFileSync(RECIPES_PATH, 'utf8'));
  const isArray = Array.isArray(raw);
  const recipes = isArray ? raw : raw.recipes;
  const bySlug = new Map(recipes.map(r => [r.slug, r]));

  console.log(`Syncing ${targets.length} Your Food Lab recipes...`);
  let updated = 0;
  const failed = [];

  await runPool(targets, 6, async (video, idx) => {
    const existing = bySlug.get(video.slug);
    if (!existing) return;
    try {
      const meta = await fetchVideoData(video);
      const extracted = await extractWithGemini(existing.title, meta);
      const nextRecipe = buildUpdatedRecipe(existing, extracted);
      bySlug.set(video.slug, nextRecipe);
      fs.writeFileSync(path.join(CARDS_DIR, `${video.slug}.svg`), renderCardSvg(nextRecipe));
      updated += 1;
      console.log(`[${idx + 1}/${targets.length}] ✓ ${video.slug} (${nextRecipe.lines.filter(l => !l.h).length} ings, ${nextRecipe.steps.length} steps, transcript=${meta.transcript ? 'yes' : 'desc-only'})`);
    } catch (err) {
      failed.push({ slug: video.slug, error: err instanceof Error ? err.message : String(err) });
      console.error(`[${idx + 1}/${targets.length}] ✗ ${video.slug}: ${err instanceof Error ? err.message : err}`);
    }
  });

  const nextRecipes = recipes.map(r => bySlug.get(r.slug) || r);
  const payload = isArray ? nextRecipes : { ...raw, recipes: nextRecipes };
  fs.writeFileSync(RECIPES_PATH, JSON.stringify(payload, null, 2) + '\n');

  console.log(`\nDone: ${updated}/${targets.length} updated, ${failed.length} failed.`);
  if (failed.length) {
    console.log('Failed:', failed);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
