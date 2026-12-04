import type { RecipeLine } from '../types/recipe';

const FRAC_MAP: Record<number, string> = {
  0.125: '⅛',
  0.25: '¼',
  0.333: '⅓',
  0.5: '½',
  0.667: '⅔',
  0.75: '¾',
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

const NUM_TOKEN = '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)';

/**
 * Scales leading and secondary item quantities inside a raw flowchart/shop ingredient line,
 * skipping parenthetical or dimension numbers like "(400 g)" or "1-inch".
 */
export function scaleIngredientParts(lineText: string, ratio: number): IngredientPart[] {
  const parts: IngredientPart[] = [];
  // Match quantities at start of line, or right after ", ", "+ ", "and ", "of ", ": "
  const qtyRe = new RegExp(
    `(^|(?:,\\s*|\\+\\s*|\\band\\s+|\\bof\\s+|:\\s*))(${NUM_TOKEN})(?:\\s*([–-])\\s*(${NUM_TOKEN}))?(?=\\s|$)`,
    'gi'
  );

  let lastIdx = 0;
  let parenDepth = 0;

  // Precompute parenthesis depth at every character so we never scale inside "(about 400 g)"
  const depthAt: number[] = new Array(lineText.length).fill(0);
  for (let i = 0; i < lineText.length; i++) {
    if (lineText[i] === '(') parenDepth++;
    depthAt[i] = parenDepth;
    if (lineText[i] === ')') parenDepth = Math.max(0, parenDepth - 1);
  }

  let match: RegExpExecArray | null;
  while ((match = qtyRe.exec(lineText)) !== null) {
    const [full, prefix, a, sep, b] = match;
    const numStart = match.index + prefix.length;
    const numEnd = match.index + full.length;
    if (depthAt[numStart] > 0) continue;

    // Skip "400 g" inside "2 × 400 g cans" or "-inch" measurements
    const before = lineText.slice(Math.max(0, numStart - 4), numStart);
    const after = lineText.slice(numEnd, numEnd + 8);
    if (/[×x]\s*$/i.test(before)) continue;
    if (/^\s*-\s*inch/i.test(after)) continue;

    const na = parseNumToken(a);
    if (na == null) continue;

    const sa = formatScaledNum(na * ratio);
    const qtyStr = b
      ? `${sa}${sep}${parseNumToken(b) != null ? formatScaledNum(parseNumToken(b)! * ratio) : b}`
      : sa;

    if (numStart > lastIdx) {
      parts.push({ text: lineText.slice(lastIdx, numStart), isQty: false });
    }
    parts.push({ text: qtyStr, isQty: true });
    lastIdx = numEnd;
  }

  if (lastIdx < lineText.length) {
    parts.push({ text: lineText.slice(lastIdx), isQty: false });
  }

  return parts.length > 0 ? parts : [{ text: lineText, isQty: false }];
}

export interface ParsedIngredientItem {
  /** Scaled measurement + unit ("1 ½ tbsp", "300 g", "1 ½ cans") or qualitative ("to taste", "optional") */
  amount: string;
  /** True when amount is qualitative ("to taste", "optional", "to finish", etc.) rather than measured */
  isQualitative: boolean;
  /** Clean sentence-cased core ingredient name ("Olive oil", "White beans", "Garlic") */
  name: string;
  /** Secondary prep / container / choice note ("diced", "400 g each · cannellini or butter beans, drained") */
  note: string;
  /** Hint string passed to the 3D icon resolver */
  iconHint: string;
}

export interface IngredientSection {
  title: string | null;
  items: ParsedIngredientItem[];
}

const PREP_START_RE =
  /^(?:and\s+)?(?:(?:finely|coarsely|thinly|roughly|freshly|lightly|very|well|ideally|gently)\b|(?:cut|chopped|diced|minced|sliced|grated|peeled|boiled|mashed|toasted|drained|rinsed|washed|dried|crumbled|deseeded|seeded|soaked|halved|pitted|quartered|shredded|warmed|charred|cooked|melted|softened|beaten|whisked|cubed|julienned|blanched|roasted|steamed|thawed|frozen|trimmed|cored|zested|juiced|crushed|ground|bruised|torn|packed|sifted|broken|snapped|slit|pricked|scored|pressed|squeezed|whipped|cooled|chilled)(?:\s*$|\s+(?:and|or|into|in|well|thick|thin|thinly|finely|roughly|coarsely|smooth|for|to|with|together|lightly|gently|on)\b)|at\s+room|room\s+temp|plus\b|or\s+more|or\s+substitute|or\s+any|or\s+to\s+taste|to\s+taste|to\s+garnish|to\s+serve|to\s+finish|to\s+knead|to\s+coat|to\s+dust|to\s+grease|to\s+brush|to\s+fry|to\s+cook|to\s+thin|for\s+|as\s+required|as\s+needed|optional\b|if\s+you|if\s+using|if\s+desired|divided\b|about\b|approx|each\b|total\b|then\s+|with\s+|without\s+|no\s+skin|skin\s+on|skinless|boneless|unsalted|salted|in\s+half|into\s+|all\s+|on\s+the\s+side)/i;

const TRAILING_PREP_WORD_RE =
  /^(.{3,}?)\s+(sliced|grated|minced|chopped|diced|slit|crushed|halved|toasted|peeled|crumbled|shredded)$/i;

const UNIT_PATTERN =
  '(?:tbsp\\.?|tbs\\.?|tablespoons?|tsp\\.?|teaspoons?|cups?|mL|ml|liters?|litres?|L|l|kg|grams?|gms?|gm|g|oz|lbs?|pounds?|inches|inch|cm|pinches|pinch|dashes|dash|handfuls?|bunches|bunch|sprigs?|stalks?|ribs?|cloves?|heads?|thick\\s+slices?|thin\\s+slices?|slices?|pieces?|wedges?|strips?|sheets?|pods?|sticks?|knobs?|drops?|shots?|splashes|splash|packets?|packs?|bags?|jars?|bottles?|blocks?|loaves|loaf|cubes?|scoops?|cans?|tins?|medium|large|small)';

const TRAILING_COUNT_UNIT_RE =
  /^(.+?)\s+(cloves?|stalks?|ribs?|sprigs?|wedges?|slices?|strips?|pods?|sticks?|sheets?|florets?)$/i;

const QUALITATIVE_RE =
  /^(?:to\s+taste|to\s+finish|to\s+garnish|to\s+serve|optional|as\s+needed|as\s+required|for\s+[a-z-]+(?:\s+[a-z-]+)?)$/i;

function splitTopLevel(input: string, separatorChar: string): string[] {
  const out: string[] = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && ch === separatorChar) {
      out.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function splitTopLevelByRegex(input: string, re: RegExp): string[] {
  const out: string[] = [];
  let depth = 0;
  let last = 0;
  const flags = re.flags.includes('g') ? re.flags : re.flags + 'g';
  const gRe = new RegExp(re.source, flags);
  const depthAt: number[] = new Array(input.length).fill(0);
  for (let i = 0; i < input.length; i++) {
    if (input[i] === '(') depth++;
    depthAt[i] = depth;
    if (input[i] === ')') depth = Math.max(0, depth - 1);
  }
  let m: RegExpExecArray | null;
  while ((m = gRe.exec(input)) !== null) {
    if (depthAt[m.index] === 0) {
      out.push(input.slice(last, m.index).trim());
      last = m.index + m[0].length;
    }
  }
  const tail = input.slice(last).trim();
  if (tail) out.push(tail);
  return out.filter(Boolean);
}

function normalizeUnit(raw: string): string {
  const clean = raw.trim().replace(/\.$/, '');
  if (clean === 'L' || /^lit(?:er|re)s?$/i.test(clean)) return 'L';
  const low = clean.toLowerCase();
  if (low === 'l') return 'L';
  if (low === 'ml') return 'ml';
  if (low === 'tbs' || low === 'tablespoon' || low === 'tablespoons') return 'tbsp';
  if (low === 'teaspoon' || low === 'teaspoons') return 'tsp';
  if (low === 'gm' || low === 'gms' || low === 'gram' || low === 'grams') return 'g';
  return low;
}

function sentenceCase(str: string): string {
  const s = str.trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function scaleRange(a: string, sep: string | undefined, b: string | undefined, ratio: number): string {
  const na = parseNumToken(a);
  if (na == null) return a;
  const sa = formatScaledNum(na * ratio);
  if (!b) return sa;
  const nb = parseNumToken(b);
  return `${sa}${sep || '–'}${nb != null ? formatScaledNum(nb * ratio) : b}`;
}

function parseSingleIngredient(raw: string, ratio: number, inheritedNote?: string): ParsedIngredientItem {
  let s = raw
    .trim()
    .replace(/^and\s+/i, '')
    .replace(/^,\s*/, '')
    .trim();

  const notes: string[] = [];
  let amount = '';
  let isQualitative = false;

  // 1. Extract "(optional)" or "if you have one (optional)" cleanly
  if (/\b(?:if\s+you\s+have\s+one\s*)?\(optional\)/i.test(s)) {
    s = s.replace(/\s*\b(?:if\s+you\s+have\s+one\s*)?\(optional\)/gi, '').trim();
    notes.push('optional');
  } else if (/\bif\s+you\s+have\s+one\b/i.test(s)) {
    s = s.replace(/\s*\bif\s+you\s+have\s+one\b/gi, '').trim();
    notes.push('optional');
  }

  // 2. Multiplier cans/packs: "2 × 400 g cans white beans..."
  const multiCanRe = new RegExp(
    `^(${NUM_TOKEN})\\s*[×x]\\s*(\\d+(?:\\.\\d+)?)\\s*(g|gm|ml|oz|lb)\\s+(cans?|tins?|packs?|packets?|jars?)\\b\\s*(?:of\\s+)?`,
    'i'
  );
  const multiCan = s.match(multiCanRe);
  if (multiCan) {
    const [full, countTok, sizeNum, sizeUnit, container] = multiCan;
    const scaledCount = scaleRange(countTok, undefined, undefined, ratio);
    const numVal = parseNumToken(countTok) ?? 1;
    const singular = container.toLowerCase().replace(/s$/, '');
    const containerLabel = numVal * ratio <= 1 ? singular : `${singular}s`;
    amount = `${scaledCount} ${containerLabel}`;
    notes.push(`${sizeNum} ${normalizeUnit(sizeUnit)} each`);
    s = s.slice(full.length).trim();
  }

  // 3. Sized can: "1 can (400 g) black beans..."
  if (!amount) {
    const sizedCanRe = new RegExp(
      `^(${NUM_TOKEN})\\s+(cans?|tins?)\\s*\\(([^)]+)\\)\\s*(?:of\\s+)?`,
      'i'
    );
    const sizedCan = s.match(sizedCanRe);
    if (sizedCan) {
      const [full, countTok, container, sizeSpec] = sizedCan;
      const scaledCount = scaleRange(countTok, undefined, undefined, ratio);
      const numVal = parseNumToken(countTok) ?? 1;
      const singular = container.toLowerCase().replace(/s$/, '');
      amount = `${scaledCount} ${numVal * ratio <= 1 ? singular : `${singular}s`}`;
      notes.push(sizeSpec.trim());
      s = s.slice(full.length).trim();
    }
  }

  // 4. Weight + container: "400 g can chopped tomatoes"
  if (!amount) {
    const weightCanRe = new RegExp(
      `^(${NUM_TOKEN})\\s*(g|gm|gms|ml|oz)\\s+(can|tin|jar|pack|packet|bag|block)\\b\\s*(?:of\\s+)?`,
      'i'
    );
    const weightCan = s.match(weightCanRe);
    if (weightCan) {
      const [full, numTok, unit, container] = weightCan;
      amount = `${scaleRange(numTok, undefined, undefined, ratio)} ${normalizeUnit(unit)}`;
      notes.push(container.toLowerCase());
      s = s.slice(full.length).trim();
    }
  }

  // 5. "juice of 1 lemon" / "zest of 1 lime"
  if (!amount) {
    const juiceOfRe = new RegExp(`^(juice|zest)\\s+of\\s+(${NUM_TOKEN})\\s+(.+)$`, 'i');
    const jMatch = s.match(juiceOfRe);
    if (jMatch) {
      const [, kindWord, numTok, fruit] = jMatch;
      amount = scaleRange(numTok, undefined, undefined, ratio);
      s = `${fruit.trim()} (${kindWord.toLowerCase()})`;
    }
  }

  // 6. Verbal small amounts: "a pinch of salt", "a squeeze of lemon", "a few curry leaves"
  if (!amount) {
    const verbalRe = /^(?:a\s+)?(pinch|dash|splash|handful|squeeze|drizzle|knob)\s+of\s+/i;
    const vMatch = s.match(verbalRe);
    if (vMatch) {
      amount = `1 ${vMatch[1].toLowerCase()}`;
      s = s.slice(vMatch[0].length).trim();
    } else if (/^a\s+few\s+/i.test(s)) {
      amount = 'a few';
      isQualitative = true;
      s = s.replace(/^a\s+few\s+/i, '').trim();
    }
  }

  // 7. Standard leading number (or range) + optional unit
  if (!amount) {
    const leadUnitRe = new RegExp(
      `^(${NUM_TOKEN})(?:\\s*([–-])\\s*(${NUM_TOKEN}))?\\s+(?:(${UNIT_PATTERN})\\b\\s*(?:of\\s+)?)?`,
      'i'
    );
    const m = s.match(leadUnitRe);
    if (m) {
      const [full, a, sep, b, unit] = m;
      const scaled = scaleRange(a, sep, b, ratio);
      amount = unit ? `${scaled} ${normalizeUnit(unit)}` : scaled;
      s = s.slice(full.length).trim();
    }
  }

  // 8. Extract parenthetical details into notes: "(cannellini or butter beans)", "(about 600 g)"
  const parenRe = /\s*\(([^)]+)\)/g;
  let pm: RegExpExecArray | null;
  const cleanedParts: string[] = [];
  let pLast = 0;
  while ((pm = parenRe.exec(s)) !== null) {
    cleanedParts.push(s.slice(pLast, pm.index));
    const inner = pm[1].trim();
    if (inner) notes.push(inner);
    pLast = pm.index + pm[0].length;
  }
  cleanedParts.push(s.slice(pLast));
  s = cleanedParts.join('').replace(/\s{2,}/g, ' ').trim();

  // 9. Split comma prep/instruction tail off core ingredient name
  const commaSegs = splitTopLevel(s, ',');
  let coreName = commaSegs[0] || s;
  if (commaSegs.length > 1) {
    const extra = commaSegs.slice(1).join(', ').trim();
    if (extra) notes.push(extra);
  }

  // 10. Trailing qualifiers inside coreName when unquantified: "lemon juice to finish", "warm water to thin"
  const trailingQualRe =
    /\s+(to\s+taste|to\s+finish|to\s+garnish|to\s+serve|to\s+thin|for\s+[a-z-]+(?:\s+[a-z-]+)?|as\s+needed|as\s+required)$/i;
  const tq = coreName.match(trailingQualRe);
  if (tq) {
    coreName = coreName.slice(0, coreName.length - tq[0].length).trim();
    if (!amount) {
      amount = tq[1].toLowerCase();
      isQualitative = true;
    } else {
      notes.push(tq[1].toLowerCase());
    }
  }

  // 10b. Strip bare trailing prep verb without comma: "garlic cloves sliced" -> "garlic cloves" + note "sliced"
  const trailingPrep = coreName.match(TRAILING_PREP_WORD_RE);
  if (trailingPrep) {
    coreName = trailingPrep[1].trim();
    notes.push(trailingPrep[2].toLowerCase());
  }

  // 11. Move trailing count-unit ("garlic cloves" -> "1 ½ cloves" | "Garlic", "celery stalks" -> "1 ½ stalks" | "Celery")
  // Only when amount is currently a bare number (or size word like "small"), never break "bay leaf" / "curry leaves"
  if (
    amount &&
    !isQualitative &&
    (!/[a-z]/i.test(amount) || /\b(?:small|medium|large)\b/i.test(amount)) &&
    !/\b(?:bay|curry|coriander|mint|basil)\b/i.test(coreName)
  ) {
    const tc = coreName.match(TRAILING_COUNT_UNIT_RE);
    if (tc) {
      coreName = tc[1].trim();
      amount = `${amount} ${tc[2].toLowerCase()}`;
    }
  }

  // 12. If amount is still empty, promote a qualitative note ("optional", "to taste", "to garnish", "for roasting") into amount
  if (!amount) {
    const qIdx = notes.findIndex(n => QUALITATIVE_RE.test(n.trim()));
    if (qIdx !== -1) {
      amount = notes.splice(qIdx, 1)[0].trim().toLowerCase();
      isQualitative = true;
    } else if (/^(?:salt|pepper|black\s+pepper|flaky\s+salt|sea\s+salt|kosher\s+salt|chilli\s+flakes|red\s+pepper\s+flakes)$/i.test(coreName)) {
      amount = 'to taste';
      isQualitative = true;
    } else if (/^water$/i.test(coreName) && notes.length > 0) {
      amount = 'as needed';
      isQualitative = true;
    } else {
      amount = '—';
      isQualitative = true;
    }
  }

  if (inheritedNote) {
    const lowNotes = notes.map(n => n.toLowerCase());
    if (!lowNotes.includes(inheritedNote.toLowerCase())) {
      notes.push(inheritedNote);
    }
  }

  // Deduplicate notes cleanly
  const uniqueNotes: string[] = [];
  const seen = new Set<string>();
  notes.forEach(n => {
    const clean = n.trim().replace(/^[,·–-]\s*/, '').replace(/[.,]$/, '');
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      uniqueNotes.push(clean);
    }
  });

  const cleanName = sentenceCase(coreName.replace(/^[,–-]\s*/, '').replace(/[.,]+$/, ''));

  return {
    amount,
    isQualitative,
    name: cleanName || sentenceCase(raw),
    note: uniqueNotes.join(' · '),
    // Use coreName first for icon matching so parentheticals like "(cannellini or butter beans)" don't override "White beans"
    iconHint: cleanName || raw,
  };
}

/**
 * Splits a raw recipe ingredient line into one or more cleanly separated,
 * scaled ParsedIngredientItems with units attached to amounts and prep notes separated.
 */
export function parseIngredientItems(lineText: string, ratio: number): ParsedIngredientItem[] {
  let working = lineText.trim();
  if (!working) return [];

  // Handle trailing shared prep note after em/en dash: "1 onion, 2 carrots, 2 celery stalks — all diced"
  let sharedNote: string | undefined;
  const dashPrepMatch = working.match(/\s+[—–]\s+(?:all\s+)?([a-z][^—–]+)$/i);
  if (dashPrepMatch) {
    sharedNote = dashPrepMatch[1].trim();
    working = working.slice(0, dashPrepMatch.index).trim();
  }

  // Split by "+" and ";" at top level first
  const primaryChunks = splitTopLevelByRegex(working, /\s*(?:\s\+\s|;)\s*/);
  const rawItems: string[] = [];

  for (const chunk of primaryChunks) {
    // Split by top-level commas, then re-attach prep/qualifier continuations to their owning item
    const commaSegs = splitTopLevel(chunk, ',');
    const merged: string[] = [];

    for (let i = 0; i < commaSegs.length; i++) {
      const seg = commaSegs[i];
      if (!seg) continue;

      // If this is the final segment of a multi-item quantified list and is a pure prep phrase ("finely chopped", "crushed together"),
      // apply it as a shared note across all items in this chunk!
      if (
        i === commaSegs.length - 1 &&
        merged.length >= 2 &&
        !/^\d/.test(seg) &&
        PREP_START_RE.test(seg) &&
        seg.length <= 36
      ) {
        sharedNote = sharedNote ? `${sharedNote}, ${seg}` : seg;
        continue;
      }

      if (merged.length > 0 && !/^\d/.test(seg) && !/^and\s+\d/i.test(seg) && PREP_START_RE.test(seg)) {
        merged[merged.length - 1] = `${merged[merged.length - 1]}, ${seg}`;
      } else {
        merged.push(seg);
      }
    }

    // Further split quantified " and " pairs like "1 green chilli and 1 tsp ginger, finely chopped"
    // or "1 tsp oil and a pinch of salt" or "salt and pepper"
    for (const item of merged) {
      const andQuantRe = /\s+and\s+(?=(?:\d|a\s+(?:pinch|dash|splash|handful|squeeze|few)\b))/i;
      const andSplit = splitTopLevelByRegex(item, andQuantRe);
      if (andSplit.length > 1) {
        // Carry any trailing comma-prep note from the last sub-item back if the first sub-item had none
        const lastCommas = splitTopLevel(andSplit[andSplit.length - 1], ',');
        let pairNote: string | undefined;
        if (lastCommas.length === 2 && PREP_START_RE.test(lastCommas[1])) {
          pairNote = lastCommas[1].trim();
          andSplit[andSplit.length - 1] = lastCommas[0].trim();
        }
        andSplit.forEach(sub => {
          rawItems.push(pairNote ? `${sub}, ${pairNote}` : sub);
        });
      } else if (/^salt\s+and\s+(?:black\s+)?pepper$/i.test(item.trim())) {
        rawItems.push('Salt, to taste');
        rawItems.push('Black pepper, to taste');
      } else {
        rawItems.push(item);
      }
    }
  }

  return rawItems.map(item => parseSingleIngredient(item, ratio, sharedNote));
}

/**
 * Converts a recipe's lines into clean grouped IngredientSections:
 * - Preserves recipe section headers (`line.h`)
 * - Promotes inline sub-section lines ("Tempering: ...", "Dressing: ...", "Toppings: ...")
 *   into their own crisp sub-sections so every ingredient stands on its own row.
 */
export function buildIngredientSections(lines: RecipeLine[], ratio: number): IngredientSection[] {
  const hasExplicitHeaders = lines.some(l => l.h);
  const sections: IngredientSection[] = [];
  const inlineSections: IngredientSection[] = [];
  let current: IngredientSection = { title: null, items: [] };

  const pushCurrent = () => {
    if (current.items.length > 0) sections.push(current);
  };

  for (const line of lines) {
    if (line.h) {
      pushCurrent();
      current = { title: line.t.replace(/:$/, '').trim(), items: [] };
      continue;
    }

    // Detect inline labeled sub-sections like "Tempering: ...", "Dressing: ...", "Toppings: ...", "For the tadka: ..."
    const colonMatch = line.t.match(/^([A-Za-z][A-Za-z\s-]{2,26}):\s+(.+)$/);
    if (colonMatch && !/^\d/.test(colonMatch[1])) {
      const subTitle = colonMatch[1].trim();
      const body = colonMatch[2].trim();
      const subItems = parseIngredientItems(body, ratio);
      if (subItems.length > 0) {
        const taggedItems = /^optional\b/i.test(subTitle)
          ? subItems.map(it =>
              it.amount === '—' ? { ...it, amount: 'optional', isQualitative: true } : it
            )
          : subItems;
        if (hasExplicitHeaders) {
          pushCurrent();
          sections.push({ title: subTitle, items: taggedItems });
          current = { title: null, items: [] };
        } else {
          inlineSections.push({ title: subTitle, items: taggedItems });
        }
        continue;
      }
    }

    const parsed = parseIngredientItems(line.t, ratio);
    current.items.push(...parsed);
  }

  pushCurrent();
  const all = [...sections, ...inlineSections];
  if (all.length > 1 && all[0].title === null) {
    all[0] = { ...all[0], title: 'Main ingredients' };
  }
  return all;
}

export function fmtClock(sec: number): string {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}
