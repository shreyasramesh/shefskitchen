import type { Recipe } from '../types/recipe';
import { getCumulativeSpans } from './flowchart';

export interface LoadedCardImage {
  /** 'original' when loaded from /recipes/cards/<slug>.svg; 'generated' for cloud/new recipes */
  source: 'original' | 'generated';
  svgText: string;
  /** Object URL for PNG (preferred for mobile preview/open/save) or SVG fallback */
  previewUrl: string;
  pngBlob: Blob | null;
  width: number;
  height: number;
  cleanup: () => void;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

/**
 * Generates a Cooking-for-Engineers-style SVG recipe card matching the 134 original cards
 * for recipes that don't have a static /recipes/cards/<slug>.svg (e.g., cloud-added or Notion-synced).
 */
export function buildFallbackCardSvg(recipe: Recipe): string {
  const ncols = Math.max(1, recipe.cells.reduce((m, c) => Math.max(m, c.col + 1), 0));
  const spans = getCumulativeSpans(recipe);

  const margin = 18;
  const ingColW = 430;
  const stepColW = Math.max(130, Math.min(220, Math.round(454 / ncols)));
  const cardW = ingColW + ncols * stepColW;
  const totalW = cardW + margin * 2;
  const font = 'Liberation Sans, Noto Sans Devanagari, Arial, sans-serif';

  const titleH = 54;
  const servesH = 51;
  const headerBottom = margin + titleH + servesH;

  // Measure each ingredient row
  const rowTops: number[] = [];
  const rowHeights: number[] = [];
  const rowWrapped: string[][] = [];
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

  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">`);
  out.push(`<rect x="0" y="0" width="${totalW}" height="${totalH}" fill="white"/>`);
  out.push(`<rect x="${margin}" y="${margin}" width="${cardW}" height="${gridBottom - margin}" fill="none" stroke="#2e7d32" stroke-width="4"/>`);

  // Title bar
  const titleBottom = margin + titleH;
  out.push(`<line x1="${margin}" y1="${titleBottom}" x2="${margin + cardW}" y2="${titleBottom}" stroke="#2e7d32" stroke-width="3"/>`);
  out.push(`<text x="${margin + 14}" y="${margin + 37}" font-family="${font}" font-size="27" font-weight="bold" fill="#2e7d32">${escapeXml(recipe.title)}</text>`);

  // Serves bar
  out.push(`<line x1="${margin}" y1="${headerBottom}" x2="${margin + cardW}" y2="${headerBottom}" stroke="#2e7d32" stroke-width="3"/>`);
  const servesText = recipe.serves || `${recipe.cells.length} steps`;
  out.push(`<text x="${totalW / 2}" y="${titleBottom + 36}" text-anchor="middle" font-family="${font}" font-size="23" font-weight="bold" fill="black">${escapeXml(servesText)}</text>`);

  // Ingredient / steps vertical divider
  const ingRight = margin + ingColW;
  out.push(`<line x1="${ingRight}" y1="${headerBottom}" x2="${ingRight}" y2="${gridBottom}" stroke="#2e7d32" stroke-width="3"/>`);

  // Ingredient rows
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

  // Action cells
  recipe.cells.forEach((c, ci) => {
    const [spanStart, spanEnd] = spans[ci];
    const x1 = ingRight + c.col * stepColW;
    const x2 = x1 + stepColW;
    const y1 = rowTops[spanStart] ?? headerBottom;
    const y2 = (rowTops[spanEnd] ?? headerBottom) + (rowHeights[spanEnd] ?? 46);

    // Cell border lines
    out.push(`<rect x="${x1}" y="${y1}" width="${stepColW}" height="${y2 - y1}" fill="white" stroke="#2e7d32" stroke-width="1.6"/>`);

    const labelWithTimer = c.timer ? `${c.label} (${c.timer} min)` : c.label;
    const maxChars = Math.max(10, Math.floor((stepColW - 20) / 11));
    const lines = wrapText(labelWithTimer, maxChars);
    const lineH = 26;
    const blockH = lines.length * lineH;
    const startY = y1 + (y2 - y1 - blockH) / 2 + 20;
    const cx = (x1 + x2) / 2;

    lines.forEach((ln, li) => {
      out.push(`<text x="${cx}" y="${startY + li * lineH}" text-anchor="middle" font-family="${font}" font-size="20" fill="black">${escapeXml(ln)}</text>`);
    });
  });

  out.push('</svg>');
  return out.join('\n');
}

function parseSvgDimensions(svgText: string): { width: number; height: number } {
  const vb = svgText.match(/viewBox\s*=\s*["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
  if (vb) {
    return { width: Math.round(Number(vb[1])) || 920, height: Math.round(Number(vb[2])) || 785 };
  }
  const w = svgText.match(/\bwidth\s*=\s*["']([\d.]+)/i);
  const h = svgText.match(/\bheight\s*=\s*["']([\d.]+)/i);
  return { width: Math.round(Number(w?.[1])) || 920, height: Math.round(Number(h?.[1])) || 785 };
}

/**
 * Renders an SVG string to a crisp 2x PNG Blob on an offscreen canvas with a white background.
 */
export async function svgToPngBlob(svgText: string): Promise<{ blob: Blob; width: number; height: number }> {
  const { width, height } = parseSvgDimensions(svgText);
  const maxDim = 2400;
  const scale = Math.min(2, maxDim / Math.max(width, height, 1));
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load SVG into image'));
      el.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, 0, 0, outW, outH);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Canvas PNG export failed'))), 'image/png', 1);
    });
    return { blob, width, height };
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export async function loadRecipeCardImage(recipe: Recipe): Promise<LoadedCardImage> {
  let source: 'original' | 'generated' = 'generated';
  let svgText = '';

  try {
    const res = await fetch(`/recipes/cards/${encodeURIComponent(recipe.slug)}.svg`);
    if (res.ok) {
      const text = await res.text();
      if (text.trimStart().startsWith('<svg')) {
        svgText = text;
        source = 'original';
      }
    }
  } catch {
    // Fall back to generated card
  }

  if (!svgText) {
    svgText = buildFallbackCardSvg(recipe);
    source = 'generated';
  }

  const dims = parseSvgDimensions(svgText);
  try {
    const { blob } = await svgToPngBlob(svgText);
    const previewUrl = URL.createObjectURL(blob);
    return {
      source,
      svgText,
      previewUrl,
      pngBlob: blob,
      width: dims.width,
      height: dims.height,
      cleanup: () => URL.revokeObjectURL(previewUrl),
    };
  } catch {
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const previewUrl = URL.createObjectURL(svgBlob);
    return {
      source,
      svgText,
      previewUrl,
      pngBlob: null,
      width: dims.width,
      height: dims.height,
      cleanup: () => URL.revokeObjectURL(previewUrl),
    };
  }
}

export function downloadCardImage(card: LoadedCardImage, slug: string): void {
  const ext = card.pngBlob ? 'png' : 'svg';
  const a = document.createElement('a');
  a.href = card.previewUrl;
  a.download = `${slug}-recipe-card.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function canShareCardImage(card: LoadedCardImage | null): boolean {
  if (!card?.pngBlob || typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const file = new File([card.pngBlob], 'recipe-card.png', { type: 'image/png' });
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function shareCardImage(card: LoadedCardImage, recipe: Recipe): Promise<boolean> {
  if (!card.pngBlob || typeof navigator.share !== 'function') return false;
  const file = new File([card.pngBlob], `${recipe.slug}-recipe-card.png`, { type: 'image/png' });
  try {
    await navigator.share({
      title: `${recipe.title} — Recipe Card`,
      files: [file],
    });
    return true;
  } catch {
    return false;
  }
}
