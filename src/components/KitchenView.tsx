import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, BookOpen, Check, ChevronDown, ChevronUp, Flame, Plus, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  AISLES,
  EVERYDAY_BASICS,
  INDIAN_PANTRY_STAPLES,
  type Aisle,
  type CatalogItem,
} from '../lib/ingredients';
import { IngredientStudioIcon } from './IngredientStudioIcon';
import { Button, Chip, PageFrame, PageHeader, SelectPill } from './ui';

const CLEAN_FATS = [
  {
    key: 'butter',
    name: 'Butter',
    icon: 'butter',
    temp: '~150 °C',
    uses: 'Baking, pastry, finishing',
    where: "Trader Joe's or Target",
  },
  {
    key: 'ghee',
    name: 'Ghee',
    icon: 'ghee',
    temp: '~250 °C',
    uses: 'Tadka, sauté, eggs, high-heat Indian cooking',
    where: 'Instacart, Jai Ho Indian Grocery',
  },
  {
    key: 'olive oil',
    name: 'Olive oil',
    icon: 'olive oil',
    temp: '~190 °C',
    uses: 'Focaccia, roasting, Italian & Mediterranean dishes',
    where: "Trader Joe's or Target",
  },
  {
    key: 'avocado oil',
    name: 'Refined avocado oil',
    icon: 'cooking oil',
    temp: 'High heat',
    uses: 'Deep frying, pakoras, pooris (replaces beef tallow)',
    where: 'Instacart, Sprouts or Safeway',
  },
] as const;

const CLEAN_FAT_RULES = [
  { title: 'No seed oils', detail: 'No canola, sunflower, soybean, or generic vegetable oil' },
  { title: 'No margarine or palm oil', detail: 'Nothing hydrogenated' },
  { title: 'Each recipe names its fat', detail: 'Every recipe carries its intended fat' },
  { title: 'Pick the fat by cooking method', detail: 'Frying → avocado oil · tadka → ghee · roasting → olive oil · baking → butter' },
  { title: 'Keep all four stocked', detail: 'Treat the four fats as staples on every grocery list' },
] as const;

interface KitchenViewProps {
  catalog: CatalogItem[];
  inStock: (key: string) => boolean;
  onToggleStock: (key: string) => void;
  onSetMany: (keys: string[], stocked: boolean) => void;
  onAddItem: (name: string, aisle: Aisle) => void;
  substitutions?: Record<string, string>;
  onOpenSubstitutions?: (ingredient: string) => void;
}

const DEFAULT_VISIBLE_PER_AISLE = 18;

export const KitchenView: React.FC<KitchenViewProps> = ({
  catalog,
  inStock,
  onToggleStock,
  onSetMany,
  onAddItem,
  substitutions,
  onOpenSubstitutions,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'stocked' | 'missing'>('all');
  const [selectedAisle, setSelectedAisle] = useState<Aisle | 'All'>('All');
  const [expandedAisles, setExpandedAisles] = useState<Record<string, boolean>>({});
  const [standardsOpen, setStandardsOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [aisle, setAisle] = useState<Aisle>('Fruit & Veg');

  const catalogKeys = useMemo(() => new Set(catalog.map(c => c.key)), [catalog]);
  const stockedCount = catalog.filter(c => inStock(c.key)).length;
  const pct = catalog.length ? Math.round((stockedCount / catalog.length) * 100) : 0;

  const indianKeys = useMemo(() => INDIAN_PANTRY_STAPLES.filter(k => catalogKeys.has(k)), [catalogKeys]);
  const basicKeys = useMemo(() => EVERYDAY_BASICS.filter(k => catalogKeys.has(k)), [catalogKeys]);
  const indianStocked = indianKeys.filter(k => inStock(k)).length;
  const basicsStocked = basicKeys.filter(k => inStock(k)).length;

  const aisleStats = useMemo(() => {
    const stats = new Map<Aisle, { total: number; have: number }>();
    for (const c of catalog) {
      const cur = stats.get(c.aisle) || { total: 0, have: 0 };
      cur.total += 1;
      if (inStock(c.key)) cur.have += 1;
      stats.set(c.aisle, cur);
    }
    return AISLES.filter(a => stats.has(a)).map(a => ({ aisle: a, ...stats.get(a)! }));
  }, [catalog, inStock]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      catalog.filter(
        c =>
          (selectedAisle === 'All' || c.aisle === selectedAisle) &&
          (!q || c.name.toLowerCase().includes(q)) &&
          (filter === 'all' || (filter === 'stocked' ? inStock(c.key) : !inStock(c.key)))
      ),
    [catalog, selectedAisle, q, filter, inStock]
  );

  const groups = useMemo(() => {
    const m = new Map<Aisle, CatalogItem[]>();
    for (const c of visible) m.set(c.aisle, [...(m.get(c.aisle) || []), c]);
    return AISLES.filter(a => m.has(a)).map(a => ({
      aisle: a,
      items: m.get(a)!.sort((x, y) => y.uses - x.uses || x.name.localeCompare(y.name)),
    }));
  }, [visible]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddItem(name.trim(), aisle);
    setName('');
    setAddOpen(false);
  };

  return (
    <PageFrame>
      <PageHeader
        title="Kitchen"
        subtitle={`${stockedCount} of ${catalog.length} ingredients on hand · tap what you have to hide it from Groceries.`}
        actions={
          <Button variant={addOpen ? 'secondary' : 'primary'} onClick={() => setAddOpen(o => !o)}>
            <Plus className="h-4 w-4" />
            Add item
          </Button>
        }
      />

      {/* Quick-Stock & Pantry Progress Bar */}
      <div
        className="space-y-3 rounded-2xl border p-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
            <span>Pantry stocked</span>
            <span className="font-mono-num text-[12.5px]" style={{ color: 'var(--herb-deep)' }}>
              {stockedCount}/{catalog.length} ({pct}%)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSetMany(indianKeys, indianStocked < indianKeys.length)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-transform active:scale-95"
              style={{
                background: indianStocked === indianKeys.length ? 'var(--herb-soft)' : 'var(--surface-raised)',
                borderColor: indianStocked === indianKeys.length ? 'var(--herb-border)' : 'var(--hairline-strong)',
                color: indianStocked === indianKeys.length ? 'var(--herb-deep)' : 'var(--ink-2)',
              }}
            >
              <Sparkles className="h-3 w-3" />
              Indian staples ({indianStocked}/{indianKeys.length})
            </button>
            <button
              type="button"
              onClick={() => onSetMany(basicKeys, basicsStocked < basicKeys.length)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-transform active:scale-95"
              style={{
                background: basicsStocked === basicKeys.length ? 'var(--herb-soft)' : 'var(--surface-raised)',
                borderColor: basicsStocked === basicKeys.length ? 'var(--herb-border)' : 'var(--hairline-strong)',
                color: basicsStocked === basicKeys.length ? 'var(--herb-deep)' : 'var(--ink-2)',
              }}
            >
              <Sparkles className="h-3 w-3" />
              Everyday basics ({basicsStocked}/{basicKeys.length})
            </button>
          </div>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--surface-muted)' }}>
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ width: `${pct}%`, background: 'var(--herb-solid)' }}
          />
        </div>
      </div>

      {/* Kitchen Standards — Clean Fat System Reference Card */}
      {(() => {
        const fatsStocked = CLEAN_FATS.filter(f => inStock(f.key)).length;
        return (
          <section
            className="overflow-hidden rounded-2xl border"
            style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
          >
            <button
              type="button"
              onClick={() => setStandardsOpen(o => !o)}
              aria-expanded={standardsOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-4 py-3.5 text-left sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border"
                  style={{ background: 'var(--herb-soft)', borderColor: 'var(--herb-border)', color: 'var(--herb-deep)' }}
                >
                  <ShieldCheck className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-[14.5px] font-bold" style={{ color: 'var(--ink)' }}>
                      Kitchen Standards — Clean Fat System
                    </span>
                    <span
                      className="font-mono-num rounded-full px-2 py-0.5 text-[11px] font-bold"
                      style={{
                        background: fatsStocked === CLEAN_FATS.length ? 'var(--herb-soft)' : 'var(--surface-muted)',
                        color: fatsStocked === CLEAN_FATS.length ? 'var(--herb-deep)' : 'var(--ink-2)',
                      }}
                    >
                      {fatsStocked}/{CLEAN_FATS.length} fats stocked
                    </span>
                  </div>
                  <div className="truncate text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                    Butter · Ghee · Olive oil · Refined avocado oil — zero seed oils
                  </div>
                </div>
              </div>
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-semibold"
                style={{ borderColor: 'var(--hairline-strong)', color: 'var(--ink-2)' }}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{standardsOpen ? 'Hide guide' : 'Reference'}</span>
                {standardsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </span>
            </button>

            {standardsOpen && (
              <div className="space-y-4 border-t px-4 py-4 sm:px-5" style={{ borderColor: 'var(--hairline)' }}>
                {/* The Four Fats */}
                <div>
                  <div className="mb-2.5 text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--accent)' }}>
                    The four fats
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {CLEAN_FATS.map(fat => {
                      const have = inStock(fat.key);
                      return (
                        <div
                          key={fat.key}
                          className="flex items-start gap-3 rounded-xl border p-3"
                          style={{
                            background: have ? 'var(--herb-soft)' : 'var(--surface-raised)',
                            borderColor: have ? 'var(--herb-border)' : 'var(--hairline)',
                          }}
                        >
                          <div
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border"
                            style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
                          >
                            <IngredientStudioIcon ingredient={fat.icon} size={28} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13.5px] font-bold" style={{ color: 'var(--ink)' }}>
                                {fat.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => onToggleStock(fat.key)}
                                aria-pressed={have}
                                className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 text-[11px] font-semibold transition-transform active:scale-95"
                                style={{
                                  background: have ? 'var(--herb-solid)' : 'var(--surface)',
                                  borderColor: have ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                                  color: have ? 'var(--on-herb)' : 'var(--ink-2)',
                                }}
                              >
                                {have && <Check className="h-3 w-3" />}
                                {have ? 'Stocked' : 'Out'}
                              </button>
                            </div>
                            <div className="mt-0.5 text-[12px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                              {fat.uses}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]" style={{ color: 'var(--ink-3)' }}>
                              <span className="font-mono-num inline-flex items-center gap-0.5 font-semibold">
                                <Flame className="h-3 w-3" />
                                {fat.temp}
                              </span>
                              <span>·</span>
                              <span>{fat.where}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rules */}
                <div>
                  <div className="mb-2 text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: 'var(--accent)' }}>
                    Rules
                  </div>
                  <ul className="m-0 grid list-none grid-cols-1 gap-1.5 p-0 sm:grid-cols-2">
                    {CLEAN_FAT_RULES.map(rule => (
                      <li
                        key={rule.title}
                        className="rounded-xl px-3 py-2 text-[12.5px] leading-snug"
                        style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}
                      >
                        <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                          {rule.title}:
                        </span>{' '}
                        {rule.detail}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Source */}
                <p className="m-0 text-[11.5px] leading-relaxed" style={{ color: 'var(--ink-3)' }}>
                  Adapted from the Bree&apos;osh bakery kitchen standard, Santa Barbara (Nov 27, 2026) — vegetarian kitchen: beef tallow replaced with refined avocado oil.
                </p>
              </div>
            )}
          </section>
        );
      })()}

      {/* Collapsible Add Custom Ingredient Form */}
      {addOpen && (
        <form
          onSubmit={handleAdd}
          className="flex flex-wrap items-center gap-2 rounded-2xl border p-2.5 pl-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--hairline-strong)' }}
        >
          <input
            type="text"
            autoFocus
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Add an ingredient (e.g. Matcha powder, Paneer)…"
            aria-label="New ingredient"
            className="min-w-0 flex-1 basis-full border-0 bg-transparent py-1.5 text-[15px] outline-none sm:basis-auto"
            style={{ color: 'var(--ink)' }}
          />
          <SelectPill label="Aisle" value={aisle} onChange={setAisle} options={AISLES.map(a => ({ value: a, label: a }))} className="ml-auto" />
          <Button type="submit" variant="primary" disabled={!name.trim()}>
            <Plus className="h-4 w-4" />
            Save
          </Button>
        </form>
      )}

      {/* Search + Stock Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="relative flex min-h-[40px] min-w-[220px] flex-1 items-center rounded-full border px-3.5"
          style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface-raised)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--ink-3)' }} />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search ingredients…"
            aria-label="Search ingredients"
            className="w-full border-0 bg-transparent px-2.5 py-1.5 text-[14.5px] outline-none"
            style={{ color: 'var(--ink)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
              style={{ color: 'var(--ink-3)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {(['all', 'stocked', 'missing'] as const).map(f => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : f === 'stocked' ? 'On hand' : 'Not on hand'}
          </Chip>
        ))}
      </div>

      {/* Horizontal Aisle Jump / Filter Pills */}
      <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filter by aisle">
        <button
          type="button"
          role="tab"
          aria-selected={selectedAisle === 'All'}
          onClick={() => setSelectedAisle('All')}
          className="shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
          style={{
            background: selectedAisle === 'All' ? 'var(--ink)' : 'var(--surface-raised)',
            borderColor: selectedAisle === 'All' ? 'var(--ink)' : 'var(--hairline-strong)',
            color: selectedAisle === 'All' ? 'var(--bg)' : 'var(--ink-2)',
          }}
        >
          All aisles
        </button>
        {aisleStats.map(st => {
          const active = selectedAisle === st.aisle;
          return (
            <button
              key={st.aisle}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedAisle(active ? 'All' : st.aisle)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
              style={{
                background: active ? 'var(--ink)' : 'var(--surface-raised)',
                borderColor: active ? 'var(--ink)' : 'var(--hairline-strong)',
                color: active ? 'var(--bg)' : 'var(--ink-2)',
              }}
            >
              <span>{st.aisle}</span>
              <span
                className="font-mono-num text-[11px]"
                style={{ opacity: active ? 0.78 : 0.6 }}
              >
                {st.have}/{st.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* Aisle Cards */}
      <div className="space-y-4">
        {groups.map(g => {
          const have = g.items.filter(i => inStock(i.key)).length;
          const allHave = have === g.items.length;
          const showAll = Boolean(q) || selectedAisle !== 'All' || Boolean(expandedAisles[g.aisle]);
          const shownItems = showAll ? g.items : g.items.slice(0, DEFAULT_VISIBLE_PER_AISLE);
          const hiddenCount = g.items.length - shownItems.length;

          return (
            <section
              key={g.aisle}
              className="rounded-2xl border p-4 sm:p-5"
              style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
            >
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="m-0 flex items-baseline gap-2 text-[15.5px] font-bold" style={{ color: 'var(--ink)' }}>
                  {g.aisle}
                  <span className="font-mono-num text-[12.5px] font-medium" style={{ color: 'var(--ink-3)' }}>
                    {have}/{g.items.length}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => onSetMany(g.items.map(i => i.key), !allHave)}
                  className="cursor-pointer border-0 bg-transparent p-0 text-[12.5px] font-semibold underline"
                  style={{ color: 'var(--ink-2)' }}
                >
                  {allHave ? 'Mark all as out' : 'Mark all on hand'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {shownItems.map(item => {
                  const on = inStock(item.key);
                  const activeSub = substitutions?.[item.key];
                  return (
                    <div
                      key={item.key}
                      className="inline-flex min-h-[38px] items-center rounded-full border transition-colors"
                      style={{
                        background: on ? 'var(--herb-soft)' : 'var(--surface-raised)',
                        borderColor: on ? 'var(--herb-border)' : 'var(--hairline-strong)',
                        color: on ? 'var(--herb-deep)' : 'var(--ink)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleStock(item.key)}
                        aria-pressed={on}
                        title={`Used in ${item.uses} ${item.uses === 1 ? 'recipe' : 'recipes'}`}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 border-0 bg-transparent py-1.5 pr-2 pl-3 text-[13px] font-semibold active:scale-95"
                        style={{ color: 'inherit' }}
                      >
                        <IngredientStudioIcon ingredient={item.name} size={20} className={on ? '' : 'opacity-65'} />
                        <span>{item.name}</span>
                        {on ? (
                          <Check className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          item.uses >= 3 && (
                            <span className="font-mono-num text-[11px] font-medium" style={{ color: 'var(--ink-3)' }}>
                              {item.uses}
                            </span>
                          )
                        )}
                      </button>
                      {onOpenSubstitutions && (
                        <button
                          type="button"
                          onClick={() => onOpenSubstitutions(item.name)}
                          aria-label={`Substitutions for ${item.name}`}
                          title={activeSub ? `Replaced with ${activeSub}` : `See 3 substitutions for ${item.name}`}
                          className="mr-1 grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 transition-colors hover:bg-black/5 active:scale-90"
                          style={{
                            background: activeSub ? 'var(--herb-solid)' : 'transparent',
                            color: activeSub ? 'var(--on-herb)' : 'var(--ink-3)',
                          }}
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {(hiddenCount > 0 || (expandedAisles[g.aisle] && g.items.length > DEFAULT_VISIBLE_PER_AISLE && !q && selectedAisle === 'All')) && (
                <button
                  type="button"
                  onClick={() =>
                    setExpandedAisles(prev => ({ ...prev, [g.aisle]: !prev[g.aisle] }))
                  }
                  className="mt-3 inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-[12px] font-semibold"
                  style={{
                    background: 'var(--surface-muted)',
                    borderColor: 'var(--hairline)',
                    color: 'var(--ink-2)',
                  }}
                >
                  {hiddenCount > 0 ? (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      Show {hiddenCount} more in {g.aisle}
                    </>
                  ) : (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      Show fewer
                    </>
                  )}
                </button>
              )}
            </section>
          );
        })}
        {groups.length === 0 && (
          <p className="py-8 text-center text-[14px]" style={{ color: 'var(--ink-3)' }}>
            No ingredients match.
          </p>
        )}
      </div>
    </PageFrame>
  );
};
