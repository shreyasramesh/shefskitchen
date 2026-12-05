import React from 'react';
import { Minus, Plus, Shuffle } from 'lucide-react';
import { DayKey, DAYS, PlanSettings } from '../lib/planner';
import { Button, Chip, PageFrame, PageHeader, Panel } from './ui';

interface PlanViewProps {
  settings: PlanSettings;
  onUpdateSettings: (patch: Partial<PlanSettings>) => void;
  onRebuildWeek: () => void;
}

const EQUIPMENT_LIST = ['Stove', 'Oven', 'Air fryer', 'Pressure cooker', 'Blender', 'Slow cooker'];

const TIME_CAPS: Array<{ label: string; val: number | null }> = [
  { label: '30 min', val: 30 },
  { label: '45 min', val: 45 },
  { label: '1 hour', val: 60 },
  { label: 'Any', val: null },
];

export const PlanView: React.FC<PlanViewProps> = ({ settings, onUpdateSettings, onRebuildWeek }) => {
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

  const stepperBtn =
    'grid h-9 w-9 cursor-pointer place-items-center rounded-full border transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <PageFrame>
      <PageHeader
        title="Plan"
        subtitle={`Defaults used every time a week is generated · Inner Richmond SF (${settings.zip})`}
        actions={
          <Button variant="primary" onClick={onRebuildWeek}>
            <Shuffle className="h-4 w-4" />
            Rebuild this week
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Cooking for">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Fewer people"
              disabled={settings.people <= 1}
              onClick={() => onUpdateSettings({ people: Math.max(1, settings.people - 1) })}
              className={stepperBtn}
              style={{ background: 'var(--surface-raised)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-[96px] text-center text-[16px] font-semibold tabular-nums" style={{ color: 'var(--ink)' }}>
              {settings.people} {settings.people === 1 ? 'person' : 'people'}
            </span>
            <button
              type="button"
              aria-label="More people"
              disabled={settings.people >= 8}
              onClick={() => onUpdateSettings({ people: Math.min(8, settings.people + 1) })}
              className={stepperBtn}
              style={{ background: 'var(--surface-raised)', borderColor: 'var(--hairline-strong)', color: 'var(--ink)' }}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </Panel>

        <Panel title="Time cap for dinner">
          <div className="flex flex-wrap gap-2">
            {TIME_CAPS.map(opt => (
              <Chip
                key={opt.label}
                active={settings.maxTimeMinutes === opt.val}
                onClick={() => onUpdateSettings({ maxTimeMinutes: opt.val })}
              >
                {opt.label}
              </Chip>
            ))}
          </div>
        </Panel>

        <Panel
          title="Nights you're cooking"
          description={`${settings.cookingDays.length} dinners planned · Instacart order-by 2:00 PM on cooking days`}
        >
          <div className="flex flex-wrap gap-2">
            {DAYS.map(d => (
              <Chip key={d} active={settings.cookingDays.includes(d)} onClick={() => toggleDay('cookingDays', d)}>
                {d}
              </Chip>
            ))}
          </div>
        </Panel>

        <Panel
          title="Office days"
          description="The night before each office day gets a mild Work Meal — cook once, pack the rest for lunch."
        >
          <div className="flex flex-wrap gap-2">
            {DAYS.map(d => (
              <Chip key={d} active={settings.officeDays.includes(d)} onClick={() => toggleDay('officeDays', d)}>
                {d}
              </Chip>
            ))}
          </div>
        </Panel>

        <Panel title="Weekly grocery budget">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px]" style={{ color: 'var(--ink-3)' }}>
              $40 – $200
            </span>
            <span className="text-[20px] font-semibold tabular-nums" style={{ color: 'var(--ink)' }}>
              ${settings.weeklyBudget}
            </span>
          </div>
          <input
            type="range"
            min={40}
            max={200}
            step={5}
            value={settings.weeklyBudget}
            aria-label="Weekly grocery budget"
            onChange={e => onUpdateSettings({ weeklyBudget: parseInt(e.target.value, 10) })}
            className="w-full accent-[var(--ink)]"
          />
          <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium" style={{ color: 'var(--ink)' }}>
            <input
              type="checkbox"
              checked={settings.cheapestMode}
              onChange={e => onUpdateSettings({ cheapestMode: e.target.checked })}
              className="h-4 w-4 accent-[var(--ink)]"
            />
            Just build the cheapest week
          </label>
        </Panel>

        <Panel title="What you can cook with">
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_LIST.map(eq => (
              <Chip key={eq} active={settings.equipment.includes(eq)} onClick={() => toggleEquip(eq)}>
                {eq}
              </Chip>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="How weeks are built">
        <ul className="m-0 grid gap-2 p-0 text-[13.5px] leading-relaxed sm:grid-cols-2" style={{ color: 'var(--ink-2)', listStyle: 'none' }}>
          <li>
            <b style={{ color: 'var(--ink)' }}>Clean fats only</b> — ghee, olive oil, butter and refined avocado oil. No seed oils.
          </li>
          <li>
            <b style={{ color: 'var(--ink)' }}>Where groceries come from</b> — Trader Joe's / Target in person, Jai Ho &amp; Sprouts via
            Instacart, Whole Foods as a last resort.
          </li>
        </ul>
      </Panel>
    </PageFrame>
  );
};
