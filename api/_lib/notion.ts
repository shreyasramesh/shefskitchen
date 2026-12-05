/** Minimal Notion API client + recipe-page parser for the Notion → YessChef sync. */
import { HttpError } from './server.js';

const NOTION_VERSION = '2022-06-28';

function token(): string {
  const t = process.env.NOTION_TOKEN;
  if (!t) throw new HttpError(500, 'NOTION_TOKEN is not set on the server.');
  return t;
}

export async function notion<T = any>(path: string, body?: unknown, attempt = 0): Promise<T> {
  const r = await fetch(`https://api.notion.com/v1/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Authorization: `Bearer ${token()}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (r.status === 429 && attempt < 4) {
    const wait = Number(r.headers.get('retry-after') || '1') * 1000;
    await new Promise(res => setTimeout(res, wait));
    return notion<T>(path, body, attempt + 1);
  }
  const json = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401) throw new HttpError(500, 'Notion rejected NOTION_TOKEN.');
    throw new HttpError(502, `Notion: ${json?.message || r.status}`);
  }
  return json as T;
}

type Block = { id: string; type: string; has_children?: boolean; [k: string]: any };

export async function listChildren(blockId: string): Promise<Block[]> {
  const out: Block[] = [];
  let cursor: string | undefined;
  do {
    const d = await notion<{ results: Block[]; has_more: boolean; next_cursor?: string }>(
      `blocks/${blockId}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ''}`
    );
    out.push(...d.results);
    cursor = d.has_more ? d.next_cursor : undefined;
  } while (cursor);
  return out;
}

export const plain = (rich: Array<{ plain_text?: string }> = []) => rich.map(r => r.plain_text ?? '').join('').trim();
const links = (rich: Array<{ href?: string | null }> = []) => rich.map(r => r.href).filter(Boolean) as string[];

export interface NotionPageMeta {
  id: string; // dashed
  title: string;
  lastEdited: string;
  parentId: string | null;
}

/** Every page the integration can see, newest edits first. */
export async function searchAllPages(): Promise<NotionPageMeta[]> {
  const out: NotionPageMeta[] = [];
  let cursor: string | undefined;
  do {
    const d = await notion<{ results: any[]; has_more: boolean; next_cursor?: string }>('search', {
      page_size: 100,
      filter: { property: 'object', value: 'page' },
      sort: { direction: 'descending', timestamp: 'last_edited_time' },
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    for (const p of d.results) {
      if (p.archived || p.in_trash) continue;
      const titleProp = Object.values(p.properties || {}).find((v: any) => v.type === 'title') as any;
      out.push({ id: p.id, title: plain(titleProp?.title), lastEdited: p.last_edited_time, parentId: p.parent?.page_id ?? null });
    }
    cursor = d.has_more ? d.next_cursor : undefined;
  } while (cursor);
  return out;
}

/** Section pages under the cookbook root (child pages under the Recipes / Meal Planning / Drinks headings). */
export async function discoverSections(rootId: string): Promise<Array<{ id: string; title: string }>> {
  const RECIPE_HEADINGS = /^(recipes|meal planning|drinks)$/i;
  const SKIP = /wine|app build spec|groceries|whole foods|teardown|standards|plant based/i;
  const sections: Array<{ id: string; title: string }> = [];
  let inRecipes = false;
  for (const b of await listChildren(rootId)) {
    if (b.type.startsWith('heading_')) inRecipes = RECIPE_HEADINGS.test(plain(b[b.type].rich_text));
    else if (b.type === 'child_page' && inRecipes && !SKIP.test(b.child_page.title)) {
      sections.push({ id: b.id, title: b.child_page.title });
    }
  }
  return sections;
}

export interface ParsedNotionRecipe {
  servesText: string | null;
  sourceText: string | null;
  youtubeUrl: string | null;
  ingredientSections: Array<{ name: string | null; items: string[] }>;
  steps: string[];
  /** Everything as plain text, for the AI fallback */
  text: string;
}

/** Turn a recipe page's blocks into ingredients/steps (expects "Ingredients" and "Steps"/"Method" headings). */
export async function parseRecipePage(pageId: string): Promise<ParsedNotionRecipe> {
  const blocks: Array<{ b: Block; depth: number }> = [];
  const walk = async (id: string, depth: number) => {
    for (const b of await listChildren(id)) {
      blocks.push({ b, depth });
      // Toggles / columns / nested lists hold real content one level down
      if (b.has_children && depth < 2 && !['child_page', 'child_database'].includes(b.type)) await walk(b.id, depth + 1);
    }
  };
  await walk(pageId, 0);

  let mode: 'pre' | 'ing' | 'steps' | 'other' = 'pre';
  let servesText: string | null = null;
  let sourceText: string | null = null;
  let youtubeUrl: string | null = null;
  const sections: Array<{ name: string | null; items: string[] }> = [{ name: null, items: [] }];
  const steps: string[] = [];
  const text: string[] = [];

  for (const { b } of blocks) {
    const data = b[b.type] || {};
    const t = plain(data.rich_text);
    const urls = links(data.rich_text);
    const yt = [...urls, t].join(' ').match(/https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)[\w-]{11}[^\s)]*/);
    if (yt && !youtubeUrl) youtubeUrl = yt[0];
    if (b.type === 'video' || b.type === 'embed' || b.type === 'bookmark') {
      const u = data.url || data.external?.url;
      if (u && /youtu/.test(u) && !youtubeUrl) youtubeUrl = u;
      continue;
    }
    if (t) text.push(b.type.startsWith('heading_') ? `\n## ${t}` : t);
    if (b.type === 'divider') {
      if (mode === 'ing' || mode === 'steps') mode = 'other';
      continue;
    }
    // Cookbook metadata lines ("Meal: …", "Fat: …") are never ingredients or steps
    if (/^(meal|fat|shopping|source|accompaniment|cuisine|tags?)\s*:/i.test(t)) {
      if (/^source\s*:/i.test(t) && !sourceText) sourceText = t.replace(/^source:\s*/i, '');
      continue;
    }

    if (b.type.startsWith('heading_')) {
      if (/ingredient/i.test(t)) mode = 'ing';
      else if (/step|method|direction|instruction|process|how to/i.test(t)) mode = 'steps';
      else if (mode === 'ing') sections.push({ name: t.replace(/:$/, ''), items: [] });
      else mode = 'other';
      continue;
    }
    if (!t) continue;
    const isItem = ['bulleted_list_item', 'numbered_list_item', 'to_do'].includes(b.type);
    if (mode === 'pre' || mode === 'other') {
      if (/^serves\b/i.test(t) && !servesText) servesText = t;
      else if (/^source\b/i.test(t) && !sourceText) sourceText = t.replace(/^source:\s*/i, '');
      continue;
    }
    if (mode === 'ing') {
      if (!isItem && /:$/.test(t) && t.length < 40) sections.push({ name: t.replace(/:$/, ''), items: [] });
      else if (isItem || b.type === 'paragraph') sections[sections.length - 1].items.push(t);
    } else if (mode === 'steps') {
      if (isItem || b.type === 'paragraph') steps.push(t);
    }
  }

  return {
    servesText,
    sourceText,
    youtubeUrl,
    ingredientSections: sections.filter(s => s.items.length),
    steps,
    text: text.join('\n'),
  };
}

export const undash = (id: string) => id.replace(/-/g, '');
