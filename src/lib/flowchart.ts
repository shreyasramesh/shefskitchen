import type { Recipe, RecipeCell, RecipeKind } from '../types/recipe';

export function recipeKind(r: Recipe): RecipeKind {
  const cols = (r.collections || []).join(' ').toLowerCase();
  if (cols.includes('cocktail') || cols.includes('drink')) return 'drink';
  if (cols.includes('dessert')) return 'dessert';
  return 'food';
}

export function isMergeUnlocked(r: Recipe, doneSet: Set<number>): boolean {
  const pre = r.cells.map((c, i) => ({ c, i })).filter(x => !x.c.shared);
  return pre.length === 0 || pre.every(x => doneSet.has(x.i));
}

export function isCellLocked(r: Recipe, c: RecipeCell, doneSet: Set<number>): boolean {
  return c.shared && !isMergeUnlocked(r, doneSet);
}

export function getNextAvailableCells(r: Recipe, doneSet: Set<number>): Set<number> {
  const nextSet = new Set<number>();
  const tracks = new Set(r.cells.filter(c => !c.shared).map(c => c.track));
  tracks.forEach(t => {
    const first = r.cells.findIndex((c, i) => !c.shared && c.track === t && !doneSet.has(i));
    if (first !== -1) nextSet.add(first);
  });
  if (isMergeUnlocked(r, doneSet)) {
    const firstShared = r.cells.findIndex((c, i) => c.shared && !doneSet.has(i));
    if (firstShared !== -1) nextSet.add(firstShared);
  }
  return nextSet;
}

/**
 * Computes Cooking-for-Engineers cumulative visual row spans [startRow, endRow]
 * for each cell in a recipe so sequential steps in the same track span smoothly
 * from the top of the ingredients they combine down to the bottom of new ones.
 */
export function getCumulativeSpans(r: Recipe): Array<[number, number]> {
  const nlines = r.lines.length;
  const raw: Array<[number, number]> = r.cells.map(c =>
    c.full || !c.span ? [0, Math.max(0, nlines - 1)] : [c.span[0], c.span[1]]
  );

  // Compute cumulative span per cell within its own track without colliding in the same column
  return r.cells.map((c, ci) => {
    if (c.full || c.shared || !c.span) return raw[ci];

    let s0 = raw[ci][0];
    let s1 = raw[ci][1];

    // Extend to cover earlier columns in the same track (cumulative flow)
    r.cells.forEach((other, oi) => {
      if (oi !== ci && !other.shared && other.track === c.track && other.col < c.col && other.span) {
        s0 = Math.min(s0, raw[oi][0]);
        s1 = Math.max(s1, raw[oi][1]);
      }
    });

    // Guard against colliding with another cell sitting in the exact same column
    const collides = r.cells.some((other, oi) => {
      if (oi === ci || other.col !== c.col) return false;
      const [o0, o1] = raw[oi];
      return o0 <= s1 && o1 >= s0;
    });

    return collides ? raw[ci] : [s0, s1];
  });
}

export function isRowDone(r: Recipe, lineIdx: number, doneSet: Set<number>): boolean {
  const spans = getCumulativeSpans(r);
  const cov = r.cells
    .map((c, i) => ({ c, i, span: spans[i] }))
    .filter(({ span }) => lineIdx >= span[0] && lineIdx <= span[1]);
  return cov.length > 0 && cov.every(({ i }) => doneSet.has(i));
}

export function isRowCoveredByDone(r: Recipe, lineIdx: number, doneSet: Set<number>): boolean {
  const spans = getCumulativeSpans(r);
  return r.cells.some(
    (_, i) => doneSet.has(i) && lineIdx >= spans[i][0] && lineIdx <= spans[i][1]
  );
}

export function getPriorCells(r: Recipe, ci: number): number[] {
  const target = r.cells[ci];
  if (!target) return [];
  const out: number[] = [];
  r.cells.forEach((c, idx) => {
    if (idx === ci) return;
    if (target.shared) {
      if (!c.shared || c.col < target.col) out.push(idx);
    } else if (!c.shared && c.track === target.track && c.col < target.col) {
      out.push(idx);
    }
  });
  return out;
}

export function getDownstreamCells(r: Recipe, ci: number): number[] {
  const target = r.cells[ci];
  if (!target) return [];
  const out: number[] = [];
  r.cells.forEach((c, idx) => {
    if (idx === ci) return;
    if (target.shared) {
      if (c.shared && c.col > target.col) out.push(idx);
    } else if (c.shared || (!c.shared && c.track === target.track && c.col > target.col)) {
      out.push(idx);
    }
  });
  return out;
}

export function isReopenBlocked(r: Recipe, ci: number, doneSet: Set<number>): boolean {
  if (!doneSet.has(ci)) return false;
  return getDownstreamCells(r, ci).some(di => doneSet.has(di));
}

export function getBlockingDownstreamLabel(r: Recipe, ci: number, doneSet: Set<number>): string | null {
  const blockers = getDownstreamCells(r, ci)
    .filter(di => doneSet.has(di))
    .sort((a, b) => r.cells[b].col - r.cells[a].col);
  return blockers.length > 0 ? r.cells[blockers[0]].label : null;
}

export function sanitizeDoneIndices(r: Recipe, done: number[]): number[] {
  const set = new Set<number>();
  done.forEach(i => {
    if (i >= 0 && i < r.cells.length) {
      set.add(i);
      getPriorCells(r, i).forEach(pi => set.add(pi));
    }
  });
  return [...set];
}

export function getOverlappingPriorCells(r: Recipe, ci: number): number[] {
  return getPriorCells(r, ci);
}

export function isGroupDone(r: Recipe, headerLineIdx: number, doneSet: Set<number>): boolean {
  if (!r.lines[headerLineIdx]?.h) return false;
  const gIdx = (r.groups || []).findIndex(g => g.from === headerLineIdx);
  if (gIdx !== -1) {
    const trackCells = r.cells
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => !c.shared && c.track === gIdx);
    if (trackCells.length > 0) {
      return trackCells.every(({ i }) => doneSet.has(i));
    }
  }
  // Fallback: check first non-header row after this header
  const nextRow = headerLineIdx + 1;
  if (nextRow < r.lines.length && !r.lines[nextRow].h) {
    return isRowCoveredByDone(r, nextRow, doneSet);
  }
  return false;
}

export interface CookAssignment {
  /** Which chef (1 or 2) owns each track index (0, 1, 2...) */
  trackOwner: Record<number, 1 | 2>;
  /** Which cell index each chef is currently standing / running on */
  chefCell: { 1: number | null; 2: number | null };
  /** Short live status text showing where each chef is right now */
  chefTask: { 1: string | null; 2: string | null };
}

export function assignCooks(r: Recipe, cooks: 1 | 2, doneSet: Set<number>): CookAssignment {
  const trackOwner: Record<number, 1 | 2> = {};
  const uniqueTracks = [...new Set(r.cells.filter(c => !c.shared).map(c => c.track))].sort((a, b) => a - b);

  uniqueTracks.forEach((t, idx) => {
    trackOwner[t] = cooks === 2 && idx % 2 === 1 ? 2 : 1;
  });

  const unlocked = isMergeUnlocked(r, doneSet);
  const lastIdx = r.cells.length > 0 ? r.cells.length - 1 : null;
  const allDone = r.cells.length > 0 && doneSet.size === r.cells.length;

  // All done -> chefs celebrate together on the final cell
  if (allDone) {
    return {
      trackOwner,
      chefCell: { 1: lastIdx, 2: cooks === 2 ? lastIdx : null },
      chefTask: { 1: 'Done!', 2: cooks === 2 ? 'Done!' : null },
    };
  }

  // Helper: first unfinished shared cell (when merge is unlocked)
  const firstSharedIdx = unlocked
    ? r.cells.findIndex((c, i) => c.shared && !doneSet.has(i))
    : -1;

  if (cooks === 1) {
    const firstPre = r.cells.findIndex((c, i) => !c.shared && !doneSet.has(i));
    const idx = firstPre !== -1 ? firstPre : firstSharedIdx !== -1 ? firstSharedIdx : lastIdx;
    return {
      trackOwner,
      chefCell: { 1: idx, 2: null },
      chefTask: { 1: idx !== null && r.cells[idx] ? r.cells[idx].label : null, 2: null },
    };
  }

  // 2 Cooks mode:
  // If recipe has parallel tracks, each chef owns their tracks and runs along them independently
  if (uniqueTracks.length >= 2) {
    const c1Own = r.cells.findIndex((c, i) => !c.shared && trackOwner[c.track] === 1 && !doneSet.has(i));
    const c2Own = r.cells.findIndex((c, i) => !c.shared && trackOwner[c.track] === 2 && !doneSet.has(i));

    let cell1: number | null = c1Own !== -1 ? c1Own : null;
    let cell2: number | null = c2Own !== -1 ? c2Own : null;

    // If merge unlocked, both chefs sprint together onto the active shared merge step
    if (firstSharedIdx !== -1) {
      cell1 = firstSharedIdx;
      cell2 = firstSharedIdx;
    } else {
      // If one chef finished their track early while the other is still working, they run to help!
      if (cell1 === null && cell2 !== null) {
        const nextFor2 = r.cells.findIndex((c, i) => !c.shared && !doneSet.has(i) && i !== cell2);
        cell1 = nextFor2 !== -1 ? nextFor2 : cell2;
      }
      if (cell2 === null && cell1 !== null) {
        const nextFor1 = r.cells.findIndex((c, i) => !c.shared && !doneSet.has(i) && i !== cell1);
        cell2 = nextFor1 !== -1 ? nextFor1 : cell1;
      }
    }

    return {
      trackOwner,
      chefCell: { 1: cell1, 2: cell2 },
      chefTask: {
        1: cell1 !== null && r.cells[cell1] ? r.cells[cell1].label : null,
        2: cell2 !== null && r.cells[cell2] ? r.cells[cell2].label : null,
      },
    };
  }

  // Single-track recipe with 2 cooks: Chef 1 works active step, Chef 2 stages next step (or joins on final step)
  const remaining = r.cells
    .map((c, i) => ({ c, i }))
    .filter(({ c, i }) => !doneSet.has(i) && (!c.shared || unlocked));
  const cell1 = remaining[0]?.i ?? lastIdx;
  const cell2 = remaining[1]?.i ?? cell1;

  return {
    trackOwner,
    chefCell: { 1: cell1, 2: cell2 },
    chefTask: {
      1: cell1 !== null && r.cells[cell1] ? r.cells[cell1].label : null,
      2: cell2 !== null && r.cells[cell2] ? r.cells[cell2].label : null,
    },
  };
}

export interface EmptyMaskCell {
  row: number;
  col: number;
  borderTop: boolean;
  transparent?: boolean;
}

export function computeEmptyWhiteMasks(r: Recipe, doneSet: Set<number>, ncols: number): EmptyMaskCell[] {
  const nlines = r.lines.length;
  const spans = getCumulativeSpans(r);
  const occupied = Array.from({ length: nlines }, () => Array(ncols).fill(false));
  const maxDoneColForRow = Array(nlines).fill(-1);
  const preCellsForRow: number[][] = Array.from({ length: nlines }, () => []);

  let firstSharedCol = ncols;
  r.cells.forEach(c => {
    if (c.shared && c.col < firstSharedCol) firstSharedCol = c.col;
  });

  // Track which (row, col) begins a new ingredient-group pass-through (Cooking for Engineers style)
  const groupStartForCol = Array.from({ length: nlines }, () => Array(ncols).fill(false));
  r.cells.forEach((c, ci) => {
    const [rStart, rEnd] = spans[ci];
    for (let row = rStart; row <= rEnd; row++) {
      if (row >= 0 && row < nlines && c.col < ncols) {
        occupied[row][c.col] = true;
        if (!c.shared) preCellsForRow[row].push(ci);
        if (doneSet.has(ci) && c.col > maxDoneColForRow[row]) {
          maxDoneColForRow[row] = c.col;
        }
      }
    }
    // Original non-cumulative start row of this step draws a clean horizontal pass-through divider to its left
    if (c.span && c.span[0] > 0 && !c.full) {
      const origStart = c.span[0];
      for (let col = 0; col < c.col; col++) {
        if (origStart < nlines) groupStartForCol[origStart][col] = true;
      }
    }
  });

  const masks: EmptyMaskCell[] = [];
  for (let row = 0; row < nlines; row++) {
    const isHeader = r.lines[row].h;
    const headerComplete = isHeader && isGroupDone(r, row, doneSet);
    const rowTrackComplete =
      !isHeader &&
      preCellsForRow[row].length > 0 &&
      preCellsForRow[row].every(ci => doneSet.has(ci));

    let fillUpTo = maxDoneColForRow[row];
    if (headerComplete || rowTrackComplete) {
      fillUpTo = Math.max(fillUpTo, firstSharedCol);
    }

    for (let col = 0; col < ncols; col++) {
      if (occupied[row][col]) continue;
      const isDoneBridge = fillUpTo > 0 && col < fillUpTo;
      const borderTop =
        row > 0 &&
        (groupStartForCol[row][col] || isHeader || (row > 0 && occupied[row - 1][col]));
      if (!isDoneBridge) {
        masks.push({ row, col, borderTop });
      } else if (borderTop) {
        masks.push({ row, col, borderTop: true, transparent: true });
      }
    }
  }
  return masks;
}
