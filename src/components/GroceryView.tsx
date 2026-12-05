import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Plus, ShoppingBasket, Snowflake, Sun, ThermometerSnowflake, Trash2, X } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { AISLES, getStorageTip, GROCERY_STORES, STORE_BY_ID, type CartGroceryItem, type GroceryStore, type StorageTip } from '../lib/ingredients';
import { IngredientStudioIcon } from './IngredientStudioIcon';
import { DishImage } from './DishImage';
import { Button, PageFrame, PageHeader, SelectPill } from './ui';

type StoreFilter = 'all' | GroceryStore;
type GroceryTab = 'shop' | 'store';

/** Crisp brand-inspired store emblem for Trader Joe's, Indian Store, Whole Foods, and Sprouts */
const StoreIcon: React.FC<{ store: GroceryStore; size?: number }> = ({ store, size = 18 }) => {
  if (store === 'trader-joes') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
        <circle cx="12" cy="12" r="11" fill="#C8102E" />
        <circle cx="12" cy="12" r="9.4" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.8" />
        <text
          x="12"
          y="15.3"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10.2"
          fontWeight="800"
          fontFamily="Georgia, 'Times New Roman', serif"
          letterSpacing="-0.5"
        >
          TJ
        </text>
      </svg>
    );
  }
  if (store === 'indian-store') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
        <circle cx="12" cy="12" r="11" fill="#D96B16" />
        {/* Lotus / spice-blossom mark */}
        <path
          d="M12 6.2C10.5 8.6 10.5 11.2 12 13.4C13.5 11.2 13.5 8.6 12 6.2Z"
          fill="#FFFFFF"
        />
        <path
          d="M7.2 9.4C7.5 12.1 9.2 13.9 11.6 14.3C10.4 12.3 9.2 10.6 7.2 9.4Z"
          fill="#FFFFFF"
          fillOpacity="0.9"
        />
        <path
          d="M16.8 9.4C14.8 10.6 13.6 12.3 12.4 14.3C14.8 13.9 16.5 12.1 16.8 9.4Z"
          fill="#FFFFFF"
          fillOpacity="0.9"
        />
        <path
          d="M7.6 15.8C9.2 17 14.8 17 16.4 15.8"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }
  if (store === 'whole-foods') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
        <circle cx="12" cy="12" r="11" fill="#00674B" />
        {/* Leaf accent above W */}
        <path d="M12.2 4.6C13.9 4.6 15.2 5.6 15.2 7C13.5 7.2 12.2 6.2 12.2 4.6Z" fill="#A7F3D0" />
        <path
          d="M5.8 9.4L8.2 16.8L10.6 11.4L12 14.8L13.4 11.4L15.8 16.8L18.2 9.4"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  // sprouts
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      <circle cx="12" cy="12" r="11" fill="#3B7D23" />
      {/* Sprouting twin leaves */}
      <path d="M12 18V11.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 12.2C12 8.8 14.6 6.8 17.6 6.8C17.6 10.2 15.2 12.6 12 12.2Z" fill="#FFFFFF" />
      <path d="M12 13.4C12 10.6 9.6 8.8 6.8 8.8C6.8 11.8 9.1 13.8 12 13.4Z" fill="#D9F99D" />
    </svg>
  );
};

interface GroceryViewProps {
  items: CartGroceryItem[];
  cartRecipes: Recipe[];
  checked: Set<string>;
  inKitchen: (key: string) => boolean;
  onToggleCheck: (key: string) => void;
  onAddManual: (name: string, store?: GroceryStore) => void;
  onRemoveManual: (key: string) => void;
  onMoveStore: (key: string, name: string, store: GroceryStore) => void;
  onRemoveFromCart: (slug: string) => void;
  onOpenRecipe: (slug: string) => void;
  onClearCart: () => void;
  onAddWeekToCart: () => void;
  weekDinnerCount: number;
  recipeDaysBySlug?: Record<string, string[]>;
  substitutions?: Record<string, string>;
  onOpenSubstitutions?: (ingredient: string) => void;
}

export const GroceryView: React.FC<GroceryViewProps> = ({
  items,
  cartRecipes,
  checked,
  inKitchen,
  onToggleCheck,
  onAddManual,
  onRemoveManual,
  onMoveStore,
  onRemoveFromCart,
  onOpenRecipe,
  onClearCart,
  onAddWeekToCart,
  weekDinnerCount,
  recipeDaysBySlug,
  substitutions,
  onOpenSubstitutions,
}) => {
  const [newName, setNewName] = useState('');
  const [hideKitchen, setHideKitchen] = useState(true);
  const [activeStore, setActiveStore] = useState<StoreFilter>('all');
  const [activeTab, setActiveTab] = useState<GroceryTab>('shop');

  const kitchenCount = items.filter(i => inKitchen(i.key) && !i.manual).length;
  const visible = useMemo(
    () => (hideKitchen ? items.filter(i => i.manual || !inKitchen(i.key)) : items),
    [items, hideKitchen, inKitchen]
  );

  const storageItems = useMemo(() => {
    const out: Array<{ item: CartGroceryItem; tip: StorageTip; nights: string[] }> = [];
    for (const item of visible) {
      const tip = getStorageTip(item.key);
      if (!tip) continue;
      const nights = [...new Set(item.uses.flatMap(u => recipeDaysBySlug?.[u.slug] || []))];
      out.push({ item, tip, nights });
    }
    const order: Record<StorageTip['zone'], number> = { Freeze: 0, Fridge: 1, Counter: 2 };
    return out.sort((a, b) => order[a.tip.zone] - order[b.tip.zone] || a.item.name.localeCompare(b.item.name));
  }, [visible, recipeDaysBySlug]);

  const storeCounts = useMemo(() => {
    const counts: Record<GroceryStore, number> = {
      'trader-joes': 0,
      'indian-store': 0,
      'whole-foods': 0,
      sprouts: 0,
    };
    for (const i of visible) counts[i.store] += 1;
    return counts;
  }, [visible]);

  const filtered = useMemo(
    () => (activeStore === 'all' ? visible : visible.filter(i => i.store === activeStore)),
    [visible, activeStore]
  );

  const boughtCount = filtered.filter(i => checked.has(i.key)).length;

  const byAisle = useMemo(() => {
    const groups = new Map<string, CartGroceryItem[]>();
    for (const i of filtered) groups.set(i.aisle, [...(groups.get(i.aisle) || []), i]);
    return AISLES.filter(a => groups.has(a)).map(a => ({ aisle: a, items: groups.get(a)! }));
  }, [filtered]);

  const submitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddManual(trimmed, activeStore === 'all' ? undefined : activeStore);
    setNewName('');
  };

  const empty = cartRecipes.length === 0 && items.length === 0;

  return (
    <PageFrame>
      <PageHeader
        title="Groceries"
        subtitle={
          empty ? (
            'Your cart is empty'
          ) : (
            <>
              {boughtCount} of {filtered.length} checked
              {activeStore !== 'all' && <> at {STORE_BY_ID[activeStore].label}</>}
              {' · '}from {cartRecipes.length} {cartRecipes.length === 1 ? 'recipe' : 'recipes'}
              {kitchenCount > 0 && <> · {kitchenCount} already in your Kitchen</>}
            </>
          )
        }
        actions={
          !empty && (
            <>
              <label className="flex min-h-[38px] cursor-pointer items-center gap-2 text-[13px] font-semibold" style={{ color: 'var(--ink-2)' }}>
                <input
                  type="checkbox"
                  checked={hideKitchen}
                  onChange={e => setHideKitchen(e.target.checked)}
                  className="h-4 w-4 accent-[var(--ink)]"
                />
                <span>Hide what&apos;s already in the Kitchen</span>
              </label>
              <Button onClick={onClearCart}>
                <Trash2 className="h-4 w-4" />
                Clear cart
              </Button>
            </>
          )
        }
      />

      {empty ? (
        <div className="rounded-2xl border p-10 text-center" style={{ borderColor: 'var(--hairline)', background: 'var(--surface)' }}>
          <ShoppingBasket className="mx-auto h-8 w-8" style={{ color: 'var(--ink-3)' }} />
          <h2 className="mt-3 mb-1 text-[17px] font-semibold" style={{ color: 'var(--ink)' }}>
            Nothing to shop for yet
          </h2>
          <p className="m-0 mx-auto max-w-[420px] text-[14px]" style={{ color: 'var(--ink-2)' }}>
            Open any recipe and tap <b>Add to cart</b>. Add as many as you like — their ingredients are combined into one list here.
          </p>
          {weekDinnerCount > 0 && (
            <div className="mt-5">
              <Button variant="primary" onClick={onAddWeekToCart}>
                <Plus className="h-4 w-4" />
                Add this week&apos;s {weekDinnerCount} dinners
              </Button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Recipes in the cart */}
          <div className="flex flex-wrap gap-2">
            {cartRecipes.map(r => (
              <div
                key={r.slug}
                className="flex items-center gap-2 rounded-full border py-1 pr-1 pl-1"
                style={{ borderColor: 'var(--hairline-strong)', background: 'var(--surface-raised)' }}
              >
                <button
                  type="button"
                  onClick={() => onOpenRecipe(r.slug)}
                  className="flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[13px] font-semibold"
                  style={{ color: 'var(--ink)' }}
                >
                  <span className="relative block h-7 w-7 overflow-hidden rounded-full">
                    <DishImage recipe={r} />
                  </span>
                  {r.title}
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${r.title} from cart`}
                  onClick={() => onRemoveFromCart(r.slug)}
                  className="grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                  style={{ color: 'var(--ink-3)' }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Segmented Control: Shopping list | Storing it (n) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Grocery mode"
              className="inline-flex rounded-full border p-1"
              style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline)' }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'shop'}
                onClick={() => setActiveTab('shop')}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3.5 text-[13px] font-semibold transition-colors"
                style={{
                  background: activeTab === 'shop' ? 'var(--surface-raised)' : 'transparent',
                  color: activeTab === 'shop' ? 'var(--ink)' : 'var(--ink-2)',
                  boxShadow: activeTab === 'shop' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                <ShoppingBasket className="h-3.5 w-3.5" />
                <span>Shopping list</span>
                <span className="font-mono-num text-[11.5px]" style={{ color: 'var(--ink-3)' }}>
                  ({visible.length})
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'store'}
                onClick={() => setActiveTab('store')}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3.5 text-[13px] font-semibold transition-colors"
                style={{
                  background: activeTab === 'store' ? 'var(--surface-raised)' : 'transparent',
                  color: activeTab === 'store' ? 'var(--ink)' : 'var(--ink-2)',
                  boxShadow: activeTab === 'store' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                <Snowflake className="h-3.5 w-3.5" />
                <span>Storing it</span>
                <span
                  className="font-mono-num rounded-full px-1.5 py-px text-[11px] font-bold"
                  style={{
                    background: storageItems.length > 0 ? 'var(--accent-soft)' : 'var(--surface)',
                    color: storageItems.length > 0 ? 'var(--accent)' : 'var(--ink-3)',
                  }}
                >
                  {storageItems.length}
                </span>
              </button>
            </div>
          </div>

          {activeTab === 'store' ? (
            storageItems.length === 0 ? (
              <div
                className="rounded-2xl border p-10 text-center text-[14px]"
                style={{ borderColor: 'var(--hairline)', background: 'var(--surface)', color: 'var(--ink-2)' }}
              >
                No special storage or freeze tips needed for the items in your current list.
              </div>
            ) : (
              <div className="space-y-4">
                {(['Freeze', 'Fridge', 'Counter'] as const).map(zone => {
                  const zoneItems = storageItems.filter(x => x.tip.zone === zone);
                  if (zoneItems.length === 0) return null;
                  const ZoneIcon = zone === 'Freeze' ? Snowflake : zone === 'Fridge' ? ThermometerSnowflake : Sun;
                  return (
                    <section
                      key={zone}
                      className="overflow-hidden rounded-2xl border"
                      style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
                    >
                      <h2
                        className="m-0 flex items-center gap-2 border-b px-5 py-3.5 text-[15px] font-semibold"
                        style={{ color: 'var(--ink)', borderColor: 'var(--hairline)' }}
                      >
                        <ZoneIcon
                          className="h-4 w-4"
                          style={{ color: zone === 'Freeze' ? '#C2592B' : zone === 'Fridge' ? 'var(--herb-deep)' : 'var(--ink-2)' }}
                        />
                        <span>{zone === 'Freeze' ? 'Freeze extras' : zone === 'Fridge' ? 'Fridge care' : 'Countertop'}</span>
                        <span className="font-mono-num text-[12.5px] font-medium" style={{ color: 'var(--ink-3)' }}>
                          {zoneItems.length}
                        </span>
                      </h2>
                      <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
                        {zoneItems.map(({ item, tip, nights }) => (
                          <div key={item.key} className="flex items-start gap-3 px-4 py-3.5 sm:px-5" style={{ borderColor: 'var(--hairline)' }}>
                            <IngredientStudioIcon ingredient={item.name} size={34} className="mt-0.5 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[14.5px] font-bold" style={{ color: 'var(--ink)' }}>
                                  {item.name}
                                </span>
                                <span
                                  className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                                  style={{
                                    background: zone === 'Freeze' ? 'rgba(194, 89, 43, 0.12)' : 'var(--surface-muted)',
                                    color: zone === 'Freeze' ? '#C2592B' : 'var(--ink-2)',
                                  }}
                                >
                                  {tip.headline}
                                </span>
                                {nights.length > 0 && (
                                  <span className="font-mono-num text-[11.5px] font-semibold" style={{ color: 'var(--ink-3)' }}>
                                    For {nights.join(' · ')}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 mb-0 text-[13px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                                {tip.detail}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            )
          ) : (
            <>
          {/* Store Tabs: All, Trader Joe's, Indian Store, Whole Foods, Sprouts */}
          <div
            role="tablist"
            aria-label="Filter grocery list by store"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeStore === 'all'}
              onClick={() => setActiveStore('all')}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors"
              style={{
                background: activeStore === 'all' ? 'var(--ink)' : 'var(--surface)',
                borderColor: activeStore === 'all' ? 'var(--ink)' : 'var(--hairline-strong)',
                color: activeStore === 'all' ? 'var(--bg)' : 'var(--ink-2)',
              }}
            >
              <span>All</span>
              <span
                className="font-mono-num rounded-full px-1.5 py-px text-[11px] font-bold"
                style={{
                  background: activeStore === 'all' ? 'rgba(255,255,255,0.18)' : 'var(--surface-muted)',
                  color: activeStore === 'all' ? 'var(--bg)' : 'var(--ink-3)',
                }}
              >
                {visible.length}
              </span>
            </button>

            {GROCERY_STORES.map(store => {
              const selected = activeStore === store.id;
              const count = storeCounts[store.id];
              return (
                <button
                  key={store.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveStore(store.id)}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors"
                  style={{
                    background: selected ? 'var(--ink)' : 'var(--surface)',
                    borderColor: selected ? 'var(--ink)' : 'var(--hairline-strong)',
                    color: selected ? 'var(--bg)' : 'var(--ink-2)',
                  }}
                >
                  <StoreIcon store={store.id} size={18} />
                  <span>{store.label}</span>
                  <span
                    className="font-mono-num rounded-full px-1.5 py-px text-[11px] font-bold"
                    style={{
                      background: selected ? 'rgba(255,255,255,0.18)' : 'var(--surface-muted)',
                      color: selected ? 'var(--bg)' : 'var(--ink-3)',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {filtered.length > 0 && (
            <div
              className="h-1.5 w-full overflow-hidden rounded-full"
              style={{ background: 'var(--surface-muted)' }}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={filtered.length}
              aria-valuenow={boughtCount}
              aria-label="Groceries checked"
            >
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{ width: `${(boughtCount / filtered.length) * 100}%`, background: 'var(--herb-solid)' }}
              />
            </div>
          )}

          <form
            onSubmit={submitAdd}
            className="flex items-center gap-2 rounded-2xl border p-2 pl-4"
            style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
          >
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder={
                activeStore === 'all'
                  ? 'Add something else (e.g. Pistachio croissant)…'
                  : `Add an item to ${STORE_BY_ID[activeStore].label}…`
              }
              aria-label="New grocery item"
              className="min-w-0 flex-1 border-0 bg-transparent py-1.5 text-[15px] outline-none"
              style={{ color: 'var(--ink)' }}
            />
            <Button type="submit" variant="primary" disabled={!newName.trim()}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>

          {/* Combined list, grouped by aisle */}
          <div className="columns-1 gap-5 xl:columns-2">
            {byAisle.map(group => {
              const done = group.items.filter(i => checked.has(i.key)).length;
              return (
                <section
                  key={group.aisle}
                  className="mb-5 break-inside-avoid overflow-hidden rounded-2xl border"
                  style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
                >
                  <h2
                    className="m-0 flex items-baseline gap-2 border-b px-5 py-3.5 text-[15px] font-semibold"
                    style={{ color: 'var(--ink)', borderColor: 'var(--hairline)' }}
                  >
                    {group.aisle}
                    <span className="text-[12.5px] font-medium tabular-nums" style={{ color: 'var(--ink-3)' }}>
                      {done}/{group.items.length}
                    </span>
                  </h2>
                  <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
                    {group.items.map(item => {
                      const isChecked = checked.has(item.key);
                      const stocked = inKitchen(item.key);
                      const activeSub = substitutions?.[item.key];
                      return (
                        <div key={item.key} className="flex min-h-[56px] items-center gap-2.5 px-4 py-2.5 sm:gap-3 sm:px-5" style={{ borderColor: 'var(--hairline)' }}>
                          <button
                            type="button"
                            onClick={() => onToggleCheck(item.key)}
                            aria-pressed={isChecked}
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left"
                          >
                            <span
                              className="grid h-5 w-5 shrink-0 place-items-center rounded-md border-[1.8px]"
                              style={{
                                background: isChecked ? 'var(--herb-solid)' : 'transparent',
                                borderColor: isChecked ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                                color: 'var(--on-herb)',
                              }}
                            >
                              {isChecked && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <IngredientStudioIcon ingredient={item.name} size={32} className={isChecked ? 'opacity-45' : ''} />
                            <div className="min-w-0">
                              <div
                                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[14.5px] font-medium"
                                style={{ color: isChecked ? 'var(--ink-3)' : 'var(--ink)', textDecoration: isChecked ? 'line-through' : 'none' }}
                              >
                                <span>{item.name}</span>
                                {item.totalQty && (
                                  <span
                                    className="font-mono-num rounded-full px-2 py-0.5 text-[11.5px] font-bold no-underline"
                                    style={{
                                      background: 'var(--surface-muted)',
                                      color: isChecked ? 'var(--ink-3)' : 'var(--ink)',
                                      textDecoration: 'none',
                                    }}
                                  >
                                    {item.totalQty}
                                  </span>
                                )}
                                {stocked && !item.manual && (
                                  <span className="rounded-full px-1.5 py-px text-[11px] font-semibold" style={{ background: 'var(--herb-soft)', color: 'var(--herb-deep)' }}>
                                    In Kitchen
                                  </span>
                                )}
                              </div>
                              {activeSub && (
                                <div className="text-[12px] font-semibold" style={{ color: 'var(--herb-deep)' }}>
                                  → Replace with {activeSub}
                                </div>
                              )}
                              {item.uses.length > 0 && (() => {
                                const nights = [...new Set(item.uses.flatMap(u => recipeDaysBySlug?.[u.slug] || []))];
                                return (
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                                    {nights.length > 0 && (
                                      <span
                                        className="font-mono-num inline-flex items-center rounded-md px-1.5 py-px text-[10.5px] font-bold uppercase"
                                        style={{ background: 'var(--surface-muted)', color: '#C2592B' }}
                                      >
                                        {nights.join(' · ')}
                                      </span>
                                    )}
                                    <span className="truncate">
                                      {item.uses.map(u => (u.amount ? `${u.amount} · ${u.recipe}` : u.recipe)).join('  ·  ')}
                                    </span>
                                  </div>
                                );
                              })()}
                              {item.manual && item.uses.length === 0 && (
                                <div className="text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
                                  Added by you
                                </div>
                              )}
                            </div>
                          </button>
                          {/* Move item between stores */}
                          <SelectPill
                            size="sm"
                            label={`Move ${item.name} to another store`}
                            value={item.store}
                            onChange={store => onMoveStore(item.key, item.name, store)}
                            options={GROCERY_STORES.map(s => ({
                              value: s.id,
                              label: s.label,
                              icon: <StoreIcon store={s.id} size={16} />,
                            }))}
                          />

                          {onOpenSubstitutions && (
                            <button
                              type="button"
                              onClick={() => onOpenSubstitutions(item.name)}
                              title={`See 3 replacement options for ${item.name}`}
                              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-semibold transition-transform active:scale-95"
                              style={{
                                background: activeSub ? 'var(--herb-soft)' : 'var(--surface-raised)',
                                borderColor: activeSub ? 'var(--herb-border)' : 'var(--hairline-strong)',
                                color: activeSub ? 'var(--herb-deep)' : 'var(--ink-2)',
                              }}
                            >
                              <ArrowLeftRight className="h-3 w-3" />
                              <span>{activeSub ? 'Swapped' : 'Sub'}</span>
                            </button>
                          )}
                          {item.manual && (
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => onRemoveManual(item.key)}
                              className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent"
                              style={{ color: 'var(--ink-3)' }}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <div className="rounded-2xl border p-10 text-center text-[14px]" style={{ borderColor: 'var(--hairline)', color: 'var(--ink-3)' }}>
              Everything you need is already in your Kitchen.
            </div>
          ) : filtered.length === 0 && activeStore !== 'all' ? (
            <div className="rounded-2xl border p-10 text-center text-[14px]" style={{ borderColor: 'var(--hairline)', background: 'var(--surface)', color: 'var(--ink-2)' }}>
              No items in <b>{STORE_BY_ID[activeStore].label}</b> right now. Items are prioritized for Trader Joe&apos;s and Indian Store first — use the store selector on any item in{' '}
              <button
                type="button"
                onClick={() => setActiveStore('all')}
                className="cursor-pointer border-0 bg-transparent p-0 font-semibold underline"
                style={{ color: 'var(--ink)' }}
              >
                All
              </button>{' '}
              to move it here.
            </div>
          ) : null}
            </>
          )}
        </>
      )}
    </PageFrame>
  );
};
