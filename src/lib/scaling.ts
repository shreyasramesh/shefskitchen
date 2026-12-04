const FRAC_MAP: Record<number, string> = {
  0.125: '⅛',
  0.25: '¼',
  0.333: '⅓',
  0.5: '½',
  0.667: '⅔',
  0.75: '¾'
};

export function parseBaseServings(servesStr?: string): number {
  if (!servesStr) return 4;
  const m = servesStr.match(/(?:serves|makes)[^0-9]*(\d+)(?:\s*[–-]\s*(\d+))?/i);
  return m ? parseInt(m[2] || m[1], 10) : 4;
}

function parseNumToken(str: string): number | null {
  const s = str.trim();
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return parseInt(mixed[1], 10) + parseInt(mixed[2], 10) / parseInt(mixed[3], 10);
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) return parseInt(frac[1], 10) / parseInt(frac[2], 10);
  const f = parseFloat(s);
  return Number.isNaN(f) ? null : f;
}

export function formatScaledNum(val: number): string {
  if (val >= 20) return String(Math.round(val));
  const whole = Math.floor(val + 0.001);
  const rem = val - whole;
  if (rem < 0.08) return String(whole || 0);
  if (rem > 0.92) return String(whole + 1);
  let bestKey = 0.5;
  let bestDiff = 99;
  for (const k of Object.keys(FRAC_MAP)) {
    const numK = parseFloat(k);
    const d = Math.abs(rem - numK);
    if (d < bestDiff) {
      bestDiff = d;
      bestKey = numK;
    }
  }
  if (bestDiff <= 0.09) {
    return (whole > 0 ? `${whole} ` : '') + FRAC_MAP[bestKey];
  }
  return (Math.round(val * 10) / 10).toString();
}

export interface IngredientPart {
  text: string;
  isQty: boolean;
}

export function scaleIngredientParts(lineText: string, ratio: number): IngredientPart[] {
  const leadRe = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?:\s*([–-])\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?))?(?=\s)/;
  const leadMatch = lineText.match(leadRe);
  if (leadMatch) {
    const [full, a, sep, b] = leadMatch;
    const na = parseNumToken(a);
    if (na != null) {
      const sa = formatScaledNum(na * ratio);
      const qtyStr = b ? `${sa}${sep}${parseNumToken(b) != null ? formatScaledNum(parseNumToken(b)! * ratio) : b}` : sa;
      return [
        { text: qtyStr, isQty: true },
        { text: lineText.slice(full.length), isQty: false }
      ];
    }
  }

  const ofRe = /\b(of\s+)(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(?=\s)/i;
  const ofMatch = lineText.match(ofRe);
  if (ofMatch && ofMatch.index !== undefined) {
    const [full, pre, a] = ofMatch;
    const na = parseNumToken(a);
    if (na != null) {
      const idx = ofMatch.index;
      return [
        { text: lineText.slice(0, idx) + pre, isQty: false },
        { text: formatScaledNum(na * ratio), isQty: true },
        { text: lineText.slice(idx + full.length), isQty: false }
      ];
    }
  }

  return [{ text: lineText, isQty: false }];
}

export function fmtClock(sec: number): string {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}
