import React from 'react';
import { motion } from 'motion/react';
import { Shuffle } from 'lucide-react';
import { DayKey, DAYS, PlanSettings } from '../lib/planner';

interface PlanViewProps {
  settings: PlanSettings;
  onUpdateSettings: (patch: Partial<PlanSettings>) => void;
  onRebuildWeek: () => void;
}

const EQUIPMENT_LIST = ['Stove', 'Oven', 'Air fryer', 'Pressure cooker', 'Blender', 'Slow cooker'];

export const PlanView: React.FC<PlanViewProps> = ({
  settings,
  onUpdateSettings,
  onRebuildWeek,
}) => {
  const toggleDay = (listKey: 'cookingDays' | 'officeDays', day: DayKey) => {
    const cur = settings[listKey];
    const next = cur.includes(day) ? cur.filter(d => d !== day) : [...cur, day];
    onUpdateSettings({ [listKey]: next });
  };

  const toggleEquip = (eq: string) => {
    const cur = settings.equipment;
    const next = cur.includes(eq) ? cur.filter(e => e !== eq) : [...cur, eq];
    onUpdateSettings({ equipment: next });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="mx-auto max-w-[760px] space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="font-display m-0 mb-1 text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em]"
            style={{ color: 'var(--ink)', textWrap: 'balance' }}
          >
            Plan Settings
          </h1>
          <p className="m-0 text-[13.5px]" style={{ color: 'var(--ink-3)' }}>
            Standing defaults for weekly generation, Inner Richmond SF ({settings.zip})
          </p>
        </div>
        <button
          onClick={onRebuildWeek}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-0 px-5 py-2.5 text-[13px] font-bold transition-transform active:scale-[0.97]"
          style={{ background: 'var(--ink)', color: 'var(--bg)' }}
        >
          <Shuffle className="h-4 w-4" />
          <span>Rebuild Week Plan</span>
        </button>
      </div>

      {/* People + Time Cap */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border p-5" style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}>
          <div className="mb-3 text-[13px] font-bold">Cooking for</div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onUpdateSettings({ people: Math.max(1, settings.people - 1) })}
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border text-[16px] font-bold"
              style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
            >
              −
            </button>
            <span className="font-mono-num min-w-[90px] text-center text-[16px] font-bold">
              {settings.people} {settings.people === 1 ? 'person' : 'people'}
            </span>
            <button
              onClick={() => onUpdateSettings({ people: Math.min(8, settings.people + 1) })}
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border text-[16px] font-bold"
              style={{ background: 'var(--surface-muted)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
            >
              +
            </button>
          </div>
        </div>

        <div className="rounded-2xl border p-5" style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}>
          <div className="mb-3 text-[13px] font-bold">Time cap for dinner</div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: '30 min', val: 30 },
              { label: '45 min', val: 45 },
              { label: '1 hour', val: 60 },
              { label: 'Any', val: null },
            ].map(opt => {
              const active = settings.maxTimeMinutes === opt.val;
              return (
                <button
                  key={opt.label}
                  onClick={() => onUpdateSettings({ maxTimeMinutes: opt.val })}
                  className="cursor-pointer rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold"
                  style={{
                    background: active ? 'var(--ink)' : 'transparent',
                    borderColor: active ? 'var(--ink)' : 'var(--hairline-strong)',
                    color: active ? 'var(--bg)' : 'var(--ink-2)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cooking Nights & Office Days */}
      <div className="rounded-2xl border p-5 space-y-5" style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}>
        <div>
          <div className="mb-1 text-[13px] font-bold">Nights you&apos;re cooking</div>
          <p className="m-0 mb-3 text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
            {settings.cookingDays.length} dinners planned · Instacart order-by 2:00 PM on cooking days
          </p>
          <div className="flex flex-wrap gap-2">
            {DAYS.map(d => {
              const on = settings.cookingDays.includes(d);
              return (
                <button
                  key={d}
                  onClick={() => toggleDay('cookingDays', d)}
                  className="cursor-pointer rounded-xl border px-3.5 py-2 text-[13px] font-bold"
                  style={{
                    background: on ? 'var(--herb-solid)' : 'transparent',
                    borderColor: on ? 'var(--herb-solid)' : 'var(--hairline-strong)',
                    color: on ? 'var(--on-herb)' : 'var(--ink-2)',
                  }}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t pt-4" style={{ borderColor: 'var(--hairline)' }}>
          <div className="mb-1 text-[13px] font-bold">Office days (cook once, eat twice)</div>
          <p className="m-0 mb-3 text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
            The evening before each office day automatically gets a mild-aroma Work Meal packed for next-day office lunch.
          </p>
          <div className="flex flex-wrap gap-2">
            {DAYS.map(d => {
              const on = settings.officeDays.includes(d);
              return (
                <button
                  key={d}
                  onClick={() => toggleDay('officeDays', d)}
                  className="cursor-pointer rounded-xl border px-3.5 py-2 text-[13px] font-bold"
                  style={{
                    background: on ? 'var(--accent-solid)' : 'transparent',
                    borderColor: on ? 'var(--accent-solid)' : 'var(--hairline-strong)',
                    color: on ? 'var(--on-accent)' : 'var(--ink-2)',
                  }}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grocery Budget */}
      <div className="rounded-2xl border p-5" style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[13px] font-bold">Weekly grocery budget</span>
          <span className="font-mono-num text-[18px] font-bold" style={{ color: 'var(--herb)' }}>
            ${settings.weeklyBudget}
          </span>
        </div>
        <input
          type="range"
          min={40}
          max={200}
          step={5}
          value={settings.weeklyBudget}
          onChange={e => onUpdateSettings({ weeklyBudget: parseInt(e.target.value, 10) })}
          className="w-full accent-[var(--herb)]"
        />
        <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold">
          <input
            type="checkbox"
            checked={settings.cheapestMode}
            onChange={e => onUpdateSettings({ cheapestMode: e.target.checked })}
            className="h-4 w-4 accent-[var(--herb)]"
          />
          <span>Just build the cheapest week</span>
        </label>
      </div>

      {/* Equipment + Clean Fat System + SF Store Channels */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border p-5" style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}>
          <div className="mb-3 text-[13px] font-bold">What you can cook with</div>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_LIST.map(eq => {
              const on = settings.equipment.includes(eq);
              return (
                <button
                  key={eq}
                  onClick={() => toggleEquip(eq)}
                  className="cursor-pointer rounded-lg border px-3 py-1.5 text-[12px] font-semibold"
                  style={{
                    background: on ? 'var(--bg-subtle)' : 'transparent',
                    borderColor: on ? 'var(--ink)' : 'var(--hairline)',
                    color: on ? 'var(--ink)' : 'var(--ink-3)',
                  }}
                >
                  {eq}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border p-5" style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}>
          <div className="mb-2 text-[13px] font-bold">Clean Fat System (Vegetarian)</div>
          <p className="m-0 text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
            Locked to 4 clean fats only: <b>Ghee</b> (tadka/sauté), <b>Olive oil</b> (roasting/Italian), <b>Butter</b> (baking), and <b>Refined avocado oil</b> (deep frying). Zero seed oils.
          </p>
        </div>
      </div>

      <p className="text-center text-[12px]" style={{ color: 'var(--ink-3)' }}>
        These settings apply to every week · Channels: Trader Joe&apos;s / Target in person · Jai Ho &amp; Sprouts via Instacart · Whole Foods last resort.
      </p>
    </motion.div>
  );
};
