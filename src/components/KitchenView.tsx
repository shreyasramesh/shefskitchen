import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { PantryItem } from '../lib/planner';
import { IngredientStudioIcon } from './IngredientStudioIcon';

interface KitchenViewProps {
  pantry: PantryItem[];
  onToggleStock: (id: string) => void;
  onAddPantry: (name: string, category: PantryItem['category']) => void;
}

const CATEGORIES: PantryItem['category'][] = ['Clean Fats', 'Spices & Dals', 'Produce', 'Dairy & Pantry'];

export const KitchenView: React.FC<KitchenViewProps> = ({
  pantry,
  onToggleStock,
  onAddPantry,
}) => {
  const [name, setName] = useState('');
  const [cat, setCat] = useState<PantryItem['category']>('Produce');
  const inStockCount = pantry.filter(p => p.inStock).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddPantry(name.trim(), cat);
    setName('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="space-y-6"
    >
      <div>
        <h1
          className="font-display m-0 mb-1 text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em]"
          style={{ color: 'var(--ink)', textWrap: 'balance' }}
        >
          Kitchen Inventory
        </h1>
        <p className="m-0 text-[13.5px]" style={{ color: 'var(--ink-3)' }}>
          {inStockCount} of {pantry.length} staples on hand · stocked items are automatically deducted from your Grocery list
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="flex flex-wrap items-center gap-2 rounded-2xl border p-3"
        style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Add a pantry or fridge staple…"
          className="min-w-[200px] flex-1 border-0 bg-transparent px-2 py-1.5 text-[16px] outline-none"
          style={{ color: 'var(--ink)' }}
        />
        <select
          value={cat}
          onChange={e => setCat(e.target.value as PantryItem['category'])}
          className="rounded-lg border px-2.5 py-2 text-[12.5px] font-semibold"
          style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
        >
          {CATEGORIES.map(c => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-0 px-4 py-2 text-[13px] font-bold"
          style={{ background: 'var(--ink)', color: 'var(--bg)' }}
        >
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </form>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {CATEGORIES.map(category => {
          const items = pantry.filter(p => p.category === category);
          return (
            <section
              key={category}
              className="rounded-2xl border p-5"
              style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
            >
              <h2 className="font-display m-0 mb-3 text-[18px] font-semibold">{category}</h2>
              <div className="flex flex-wrap gap-2">
                {items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => onToggleStock(item.id)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-transform active:scale-95"
                    style={{
                      background: item.inStock ? 'var(--herb-soft)' : 'transparent',
                      borderColor: item.inStock ? 'var(--herb-border)' : 'var(--hairline-strong)',
                      color: item.inStock ? 'var(--herb-deep)' : 'var(--ink-3)',
                    }}
                  >
                    <IngredientStudioIcon ingredient={item.name} size={22} className={item.inStock ? '' : 'opacity-45'} />
                    <span>
                      {item.inStock ? '✓ ' : ''}
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </motion.div>
  );
};
