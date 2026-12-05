import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Plus, Search, X } from 'lucide-react';
import { AISLES, type Aisle, type CatalogItem } from '../lib/ingredients';
import { IngredientStudioIcon } from './IngredientStudioIcon';
import { Button, Chip, PageFrame, PageHeader, SelectPill } from './ui';

interface KitchenViewProps {
  catalog: CatalogItem[];
  inStock: (key: string) => boolean;
  onToggleStock: (key: string) => void;
  onSetMany: (keys: string[], stocked: boolean) => void;
  onAddItem: (name: string, aisle: Aisle) => void;
  substitutions?: Record<string, string>;
  onOpenSubstitutions?: (ingredient: string) => void;
}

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
  const [name, setName] = useState('');
  const [aisle, setAisle] = useState<Aisle>('Fruit & Veg');

  const stockedCount = catalog.filter(c => inStock(c.key)).length;
  const q = query.trim().toLowerCase();
  const visible = catalog.filter(
    c =>
      (!q || c.name.toLowerCase().includes(q)) &&
      (filter === 'all' || (filter === 'stocked' ? inStock(c.key) : !inStock(c.key)))
  );
  const groups = useMemo(() => {
    const m = new Map<Aisle, CatalogItem[]>();
    for (const c of visible) m.set(c.aisle, [...(m.get(c.aisle) || []), c]);
    // Most-used ingredients first inside each aisle
    return AISLES.filter(a => m.has(a)).map(a => ({ aisle: a, items: m.get(a)!.sort((x, y) => y.uses - x.uses || x.name.localeCompare(y.name)) }));
  }, [visible]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddItem(name.trim(), aisle);
    setName('');
  };

  return (
    <PageFrame>
      <PageHeader
        title="Kitchen"
        subtitle={`${stockedCount} of ${catalog.length} ingredients on hand · every ingredient used across your recipes. Tap to mark what you have — it's hidden from Groceries.`}
      />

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
            placeholder="Find an ingredient…"
            aria-label="Find an ingredient"
            className="w-full border-0 bg-transparent px-2.5 py-1.5 text-[14.5px] outline-none"
            style={{ color: 'var(--ink)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear"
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

      <form
        onSubmit={handleAdd}
        className="flex flex-wrap items-center gap-2 rounded-2xl border p-2 pl-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Add something that isn't listed…"
          aria-label="New ingredient"
          className="min-w-0 flex-1 basis-full border-0 bg-transparent py-1.5 text-[15px] outline-none sm:basis-auto"
          style={{ color: 'var(--ink)' }}
        />
        <SelectPill label="Aisle" value={aisle} onChange={setAisle} options={AISLES.map(a => ({ value: a, label: a }))} className="ml-auto" />
        <Button type="submit" variant="primary" disabled={!name.trim()}>
          <Plus className="h-4 w-4" />
          Add
        </Button>
      </form>

      <div className="space-y-5">
        {groups.map(g => {
          const have = g.items.filter(i => inStock(i.key)).length;
          const allHave = have === g.items.length;
          return (
            <section key={g.aisle} className="rounded-2xl border p-5" style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="m-0 flex items-baseline gap-2 text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
                  {g.aisle}
                  <span className="text-[12.5px] font-medium tabular-nums" style={{ color: 'var(--ink-3)' }}>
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
                {g.items.map(item => {
                  const on = inStock(item.key);
                  const activeSub = substitutions?.[item.key];
                  return (
                    <div
                      key={item.key}
                      className="inline-flex min-h-[38px] items-center rounded-full border transition-transform"
                      style={{
                        background: on ? 'var(--herb-soft)' : 'transparent',
                        borderColor: on ? 'var(--herb-border)' : 'var(--hairline-strong)',
                        color: on ? 'var(--herb-deep)' : 'var(--ink-2)',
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
                        <IngredientStudioIcon ingredient={item.name} size={20} className={on ? '' : 'opacity-50'} />
                        <span>{item.name}</span>
                        {on && <Check className="h-3.5 w-3.5" />}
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
            </section>
          );
        })}
        {groups.length === 0 && (
          <p className="text-center text-[14px]" style={{ color: 'var(--ink-3)' }}>
            No ingredients match.
          </p>
        )}
      </div>
    </PageFrame>
  );
};
