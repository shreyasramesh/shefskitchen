#!/usr/bin/env node
/**
 * YessChef house-style dish photos (see .agents/skills/yesschef-dish-photos/SKILL.md).
 * Generates with Gemini (Nano Banana Pro), then has Gemini verify each image shows the right
 * vegetarian dish with no text before saving. Up to 3 attempts per dish.
 *
 *   node scripts/generate-dish-photos.mjs paneer-tikka dal-tadka      # recipes in recipes/recipes.json
 *   node scripts/generate-dish-photos.mjs                             # remaining flagged photos in dish-photo-audit.json
 *   node scripts/generate-dish-photos.mjs --title "Mango Lassi" --collection "Cocktails & Drinks" \
 *        --ingredients "mango, yogurt, cardamom, saffron" --slug mango-lassi   # any dish, no recipe needed
 *   ... --note "avoid X"   extra guidance   ... --dry-run   print prompts only
 *
 * Reads GEMINI_API_KEY from .env.local (preferred) or the environment. Writes
 * public/assets/recipes/<slug>.jpg, 1024px JPEG (old files stay in git history). Needs macOS `sips`.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { buildDishPhotoPrompt, DISH_IMAGE_MODEL, DISH_CHECK_MODEL, DISH_CHECK_SCHEMA, dishCheckQuestion } from '../shared/dishPhotoStyle.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/assets/recipes');
// Style + models live in shared/dishPhotoStyle.js (also used by the in-app generator)
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || DISH_IMAGE_MODEL;
const CHECK_MODEL = DISH_CHECK_MODEL;

function loadKey() {
  // .env.local wins over the shell, so a stale exported key can't shadow the project's key
  for (const f of ['.env.local', '.env']) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) continue;
    const m = fs.readFileSync(p, 'utf8').match(/^GEMINI_API_KEY\s*=\s*["']?([^"'\n]+)["']?/m);
    if (m) return m[1].trim();
  }
  return process.env.GEMINI_API_KEY || null;
}

const COCKTAILS = {
  'spicy-mango-margarita': { title: 'Spicy Mango Margarita', collections: ['Cocktails & Drinks'], lines: ['tequila', 'fresh mango purée', 'lime juice', 'sliced jalapeño', 'chilli-salt rim'] },
  'cardamom-espresso-martini': { title: 'Cardamom Espresso Martini', collections: ['Cocktails & Drinks'], lines: ['vodka', 'fresh espresso', 'coffee liqueur', 'cardamom'] },
  'masala-chai-old-fashioned': { title: 'Masala Chai Old Fashioned', collections: ['Cocktails & Drinks'], lines: ['bourbon', 'masala chai syrup', 'bitters', 'orange peel', 'large clear ice cube'] },
};

function recipeIndex() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'recipes/recipes.json'), 'utf8'));
  const map = Object.fromEntries(data.recipes.map(r => [r.slug, { title: r.title, collections: r.collections, lines: r.lines.filter(l => !l.h).map(l => l.t), steps: r.steps }]));
  return { ...map, ...COCKTAILS };
}

const buildPrompt = (_slug, r, note) => buildDishPhotoPrompt(r, note);

async function gemini(model, key, body) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body),
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json.error?.message || `HTTP ${r.status}`);
  return json;
}

async function generateImage(key, prompt) {
  const json = await gemini(IMAGE_MODEL, key, {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
  });
  const part = json.candidates?.[0]?.content?.parts?.find(p => p.inlineData || p.inline_data);
  const data = part?.inlineData?.data || part?.inline_data?.data;
  if (!data) throw new Error('No image returned (possibly blocked by safety filters).');
  return Buffer.from(data, 'base64');
}

async function verifyImage(key, png, title) {
  const json = await gemini(CHECK_MODEL, key, {
    contents: [{
      parts: [
        { inline_data: { mime_type: 'image/png', data: png.toString('base64') } },
        { text: dishCheckQuestion(title) },
      ],
    }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: DISH_CHECK_SCHEMA,
    },
  });
  return JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
}

function saveJpeg(png, dest) {
  const tmp = path.join(os.tmpdir(), `dish-${Date.now()}.png`);
  fs.writeFileSync(tmp, png);
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', '-Z', '1024', tmp, '--out', dest], { stdio: 'ignore' });
  fs.unlinkSync(tmp);
}

async function main() {
  const argv = process.argv.slice(2);
  const flags = {};
  const slugs = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') flags.dry = true;
    else if (a.startsWith('--')) flags[a.slice(2)] = argv[++i];
    else slugs.push(a);
  }
  const dry = !!flags.dry;
  const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/dish-photo-audit.json'), 'utf8'));
  const notes = { ...audit.improve, ...audit.replace };
  // Dishes with a Your Food Lab video already use its thumbnail (src/data/yflVideos.ts) — skip them
  const yfl = new Set(
    [...fs.readFileSync(path.join(ROOT, 'src/data/yflVideos.ts'), 'utf8').matchAll(/^  '([\w-]+)':/gm)].map(m => m[1])
  );
  const recipes = recipeIndex();
  let targets = slugs.length ? slugs : Object.keys(notes).filter(s => !yfl.has(s));
  // Ad-hoc dish (e.g. a new or imported recipe that isn't in recipes.json yet)
  if (flags.title) {
    const slug = flags.slug || flags.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    recipes[slug] = {
      title: flags.title,
      collections: flags.collection ? [flags.collection] : [],
      lines: (flags.ingredients || '').split(',').map(x => x.trim()).filter(Boolean),
      steps: flags.finish ? [flags.finish] : [],
    };
    targets = [slug];
  }
  if (flags.note) for (const t of targets) notes[t] = flags.note;

  const key = loadKey();
  if (!key && !dry) {
    console.error('GEMINI_API_KEY not found. Put it in .env.local (see .env.example).');
    process.exit(1);
  }

  const report = [];
  for (const slug of targets) {
    const r = recipes[slug];
    if (!r) {
      console.warn(`- ${slug}: unknown slug, skipped`);
      continue;
    }
    const prompt = buildPrompt(slug, r, notes[slug]);
    if (dry) {
      console.log(`\n# ${slug}\n${prompt}`);
      continue;
    }
    let ok = false;
    let last = '';
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        const png = await generateImage(key, attempt === 1 ? prompt : `${prompt} Make it unmistakably ${r.title}.`);
        const check = await verifyImage(key, png, r.title);
        last = check.reason;
        if (check.showsDish && !check.hasMeatOrFish && !check.hasText) {
          saveJpeg(png, path.join(OUT, `${slug}.jpg`));
          ok = true;
          console.log(`✓ ${slug} (attempt ${attempt})`);
        } else {
          console.log(`  ${slug} attempt ${attempt} rejected: ${check.reason}`);
        }
      } catch (e) {
        last = e.message;
        console.log(`  ${slug} attempt ${attempt} failed: ${e.message}`);
        if (/API key|permission|quota/i.test(e.message)) {
          console.error('Stopping: API key/quota problem.');
          process.exit(1);
        }
      }
    }
    report.push({ slug, ok, note: last });
    if (!ok) console.log(`✗ ${slug}: kept original (${last})`);
  }
  if (!dry) {
    fs.writeFileSync(path.join(ROOT, 'scripts/dish-photo-report.json'), JSON.stringify(report, null, 2));
    console.log(`\nDone: ${report.filter(r => r.ok).length}/${report.length} replaced. Report: scripts/dish-photo-report.json`);
  }
}

main();
