import React from 'react';
import { motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';

/**
 * Shared page primitives so every top-level view has the same frame:
 * one page transition, one header style, one chip style, one card surface.
 */

export const PageFrame: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <motion.div
    initial={false} // page entry is the CSS blur-in on the wrapper (App)
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -6 }}
    transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
    className={`space-y-6 pb-24 lg:pb-12 ${className}`}
  >
    {children}
  </motion.div>
);

export const PageHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, subtitle, eyebrow, actions }) => (
  <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div className="min-w-0">
      {eyebrow && (
        <div className="mb-1.5 text-[12px] font-bold tracking-[0.08em] uppercase" style={{ color: 'var(--accent)' }}>
          {eyebrow}
        </div>
      )}
      <h1
        className="font-display m-0 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[36px]"
        style={{ color: 'var(--ink)', textWrap: 'balance' }}
      >
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1.5 mb-0 text-[14px]" style={{ color: 'var(--ink-2)' }}>
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </header>
);

/** Toggle chip used for every selectable option (days, time caps, equipment…) */
export const Chip: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
}> = ({ active, onClick, children, title }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    title={title}
    className="min-h-[36px] cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors active:scale-[0.97]"
    style={{
      background: active ? 'var(--ink)' : 'transparent',
      borderColor: active ? 'var(--ink)' : 'var(--hairline-strong)',
      color: active ? 'var(--bg)' : 'var(--ink-2)',
    }}
  >
    {children}
  </button>
);

/** Primary (filled) and secondary (outlined) buttons */
export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }
> = ({ variant = 'secondary', className = '', style, children, ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-[13px] font-semibold transition-transform active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    style={{
      background: variant === 'primary' ? 'var(--ink)' : 'var(--surface-raised)',
      borderColor: variant === 'primary' ? 'var(--ink)' : 'var(--hairline-strong)',
      color: variant === 'primary' ? 'var(--bg)' : 'var(--ink)',
      ...style,
    }}
  >
    {children}
  </button>
);

/**
 * Pill dropdown. The visible pill is ours; a transparent native <select> sits on top so the
 * OS picker, keyboard and screen-reader behavior stay native but the look is identical everywhere.
 */
export function SelectPill<T extends string>({
  value,
  onChange,
  options,
  label,
  size = 'md',
  className = '',
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string; short?: string }>;
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const current = options.find(o => o.value === value);
  const sm = size === 'sm';
  return (
    <span
      className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${
        sm ? 'h-[30px] pr-2 pl-2.5 text-[12px]' : 'h-[38px] pr-3 pl-3.5 text-[13px]'
      } ${className}`}
      style={{
        borderColor: sm ? 'var(--hairline)' : 'var(--hairline-strong)',
        background: sm ? 'transparent' : 'var(--surface-raised)',
        color: sm ? 'var(--ink-2)' : 'var(--ink)',
      }}
    >
      {(sm && current?.short) || current?.label}
      <ChevronDown className={sm ? 'h-3 w-3' : 'h-3.5 w-3.5'} style={{ color: 'var(--ink-3)' }} />
      <select
        aria-label={label}
        value={value}
        onChange={e => onChange(e.target.value as T)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}

/** Standard card surface */
export const Panel: React.FC<{ children: React.ReactNode; className?: string; title?: React.ReactNode; description?: React.ReactNode }> = ({
  children,
  className = '',
  title,
  description,
}) => (
  <section
    className={`rounded-2xl border p-5 ${className}`}
    style={{ background: 'var(--surface)', borderColor: 'var(--hairline)' }}
  >
    {title && (
      <h2 className="m-0 text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
        {title}
      </h2>
    )}
    {description && (
      <p className="mt-1 mb-0 text-[13px]" style={{ color: 'var(--ink-3)' }}>
        {description}
      </p>
    )}
    {(title || description) ? <div className="mt-3.5">{children}</div> : children}
  </section>
);
