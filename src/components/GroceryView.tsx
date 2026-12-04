import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ExternalLink, Plus } from 'lucide-react';
import { GroceryItem, StoreChannel } from '../lib/planner';
import { IngredientStudioIcon } from './IngredientStudioIcon';

interface GroceryViewProps {
  items: GroceryItem[];
  onToggleCheck: (id: string) => void;
  onAddManual: (name: string, channel: StoreChannel) => void;
  onChangeChannel: (id: string, channel: StoreChannel) => void;
}

const CHANNELS: Array<{
  id: StoreChannel;
  title: string;
  subtitle: string;
  linkLabel?: string;
  href?: string;
}> = [
  {
    id: 'tj-target',
    title: "Trader Joe's & Target",
    subtitle: 'In person · Inner Richmond SF · produce, dairy, butter, olive oil',
  },
  {
    id: 'jai-ho',
    title: 'Jai Ho Indian Grocery',
    subtitle: 'Instacart · 1462 Fillmore St, SF · order by 2 PM before cooking',
    linkLabel: 'Open Instacart',
    href: 'https://www.instacart.com/store/s?k=jai+ho+indian+grocery',
  },
  {
    id: 'sprouts-safeway',
    title: 'Sprouts / Safeway',
    subtitle: 'Instacart · refined avocado oil & specialty items',
    linkLabel: 'Open Instacart',
    href: 'https://www.instacart.com/store/sprouts/storefront',
  },
  {
    id: 'whole-foods',
    title: 'Whole Foods (Last Resort)',
    subtitle: 'In person only · special items not stocked elsewhere',
    linkLabel: 'DoorDash / WF',
    href: 'https://www.doordash.com/convenience/',
  },
];

export const GroceryView: React.FC<GroceryViewProps> = ({
  items,
  onToggleCheck,
  onAddManual,
  onChangeChannel,
}) => {
  const [newName, setNewName] = useState('');
  const [newChannel, setNewChannel] = useState<StoreChannel>('tj-target');
  const [hidePantry, setHidePantry] = useState(true);

  const visible = hidePantry ? items.filter(i => !i.inPantry || i.manual) : items;
  const skippedCount = items.filter(i => i.inPantry && !i.manual).length;
  const boughtCount = visible.filter(i => i.checked).length;

  const submitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddManual(trimmed, newChannel);
    setNewName('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="font-display m-0 mb-1 text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em]"
            style={{ color: 'var(--ink)', textWrap: 'balance' }}
          >
            Weekly Groceries
          </h1>
          <p className="m-0 text-[13.5px]" style={{ color: 'var(--ink-3)' }}>
            {boughtCount} of {visible.length} items checked · {skippedCount} staples skipped via Kitchen inventory
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold" style={{ color: 'var(--ink-2)' }}>
          <input
            type="checkbox"
            checked={hidePantry}
            onChange={e => setHidePantry(e.target.checked)}
            className="h-4 w-4 accent-[var(--herb)]"
          />
          <span>Hide items in Kitchen</span>
        </label>
      </div>

      {/* Add Manual Item (e.g. Pistachio croissant) */}
      <form
        onSubmit={submitAdd}
        className="flex flex-wrap items-center gap-2 rounded-2xl border p-3"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <input
          type="text"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          placeholder="Add ad-hoc item (e.g. Pistachio croissant, Bell peppers x4)…"
          className="min-w-[200px] flex-1 border-0 bg-transparent px-2 py-1.5 text-[16px] outline-none"
          style={{ color: 'var(--ink)' }}
        />
        <select
          value={newChannel}
          onChange={e => setNewChannel(e.target.value as StoreChannel)}
          className="rounded-lg border px-2.5 py-2 text-[12.5px] font-semibold"
          style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
        >
          <option value="tj-target">TJ&apos;s / Target</option>
          <option value="jai-ho">Jai Ho (Instacart)</option>
          <option value="sprouts-safeway">Sprouts / Safeway</option>
          <option value="whole-foods">Whole Foods</option>
        </select>
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-0 px-4 py-2 text-[13px] font-bold transition-transform active:scale-95"
          style={{ background: 'var(--ink)', color: 'var(--bg)' }}
        >
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </form>

      {/* Channel-Split Store Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {CHANNELS.map(ch => {
          const list = visible.filter(i => i.channel === ch.id);
          if (ch.id === 'whole-foods' && list.length === 0) return null;
          return (
            <section
              key={ch.id}
              className="overflow-hidden rounded-2xl border"
              style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
            >
              <div
                className="flex items-start justify-between gap-3 border-b px-5 py-4"
                style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline)' }}
              >
                <div>
                  <h2 className="font-display m-0 text-[18px] font-semibold">{ch.title}</h2>
                  <p className="m-0 mt-0.5 text-[12px]" style={{ color: 'var(--ink-3)' }}>
                    {ch.subtitle}
                  </p>
                </div>
                {ch.href && (
                  <a
                    href={ch.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-bold no-underline"
                    style={{ background: 'var(--surface)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
                  >
                    <span>{ch.linkLabel}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {list.length === 0 ? (
                <div className="p-5 text-[13px]" style={{ color: 'var(--ink-3)' }}>
                  Nothing needed from this store this week.
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
                  {list.map(item => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-5 py-3"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <button
                        onClick={() => onToggleCheck(item.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left"
                      >
                        <span
                          className="grid h-5 w-5 shrink-0 place-items-center rounded-md border-[1.8px] text-[11px] font-bold"
                          style={{
                            background: item.checked ? 'var(--herb-solid)' : 'transparent',
                            borderColor: item.checked ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                            color: 'var(--on-herb)',
                          }}
                        >
                          {item.checked ? '✓' : ''}
                        </span>
                        <IngredientStudioIcon
                          ingredient={item.name}
                          size={34}
                          className={item.checked ? 'opacity-45' : ''}
                        />
                        <div className="min-w-0">
                          <div
                            className="text-[14px] font-medium"
                            style={{
                              color: item.checked ? 'var(--ink-3)' : 'var(--ink)',
                              textDecoration: item.checked ? 'line-through' : 'none',
                            }}
                          >
                            {item.name}
                            {item.count > 1 && (
                              <span className="font-mono-num ml-1.5 text-[11.5px] font-bold" style={{ color: 'var(--accent)' }}>
                                ×{item.count}
                              </span>
                            )}
                          </div>
                          {item.recipes.length > 0 && (
                            <div className="truncate text-[11.5px]" style={{ color: 'var(--ink-3)' }}>
                              {item.recipes.join(', ')}
                            </div>
                          )}
                        </div>
                      </button>

                      <select
                        aria-label={`Change store for ${item.name}`}
                        value={item.channel}
                        onChange={e => onChangeChannel(item.id, e.target.value as StoreChannel)}
                        className="rounded-md border bg-transparent px-1.5 py-1 text-[11px] font-semibold"
                        style={{ borderColor: 'var(--hairline)', color: 'var(--ink-3)' }}
                      >
                        <option value="tj-target">TJ&apos;s</option>
                        <option value="jai-ho">Jai Ho</option>
                        <option value="sprouts-safeway">Sprouts</option>
                        <option value="whole-foods">WF</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </motion.div>
  );
};
