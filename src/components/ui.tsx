import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';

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
 * Custom pill dropdown with a floating portal listbox that matches the app's design system.
 * Never clips inside overflow-hidden cards or CSS multi-column layouts, flips automatically
 * near the bottom of the viewport, and supports keyboard navigation and Escape/click-outside.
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
  options: Array<{ value: T; label: string; short?: string; dotColor?: string; icon?: React.ReactNode }>;
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number>(() => Math.max(0, options.findIndex(o => o.value === value)));
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; minWidth: number; flip: boolean } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const current = options.find(o => o.value === value);
  const sm = size === 'sm';

  const computePos = () => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 176);
    const estHeight = Math.min(options.length * 38 + 12, 300);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const flip = spaceBelow < estHeight && rect.top > estHeight;
    const rawLeft = rect.right - menuWidth;
    const left = Math.min(Math.max(rawLeft, 12), window.innerWidth - menuWidth - 12);
    return flip
      ? { bottom: window.innerHeight - rect.top + 6, left, minWidth: menuWidth, flip }
      : { top: rect.bottom + 6, left, minWidth: menuWidth, flip };
  };

  const toggleOpen = () => {
    if (open) {
      setOpen(false);
      return;
    }
    setActiveIdx(Math.max(0, options.findIndex(o => o.value === value)));
    setPos(computePos());
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx(i => (i + 1) % options.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx(i => (i - 1 + options.length) % options.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const opt = options[activeIdx];
        if (opt) {
          onChange(opt.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    const onScrollOrResize = () => setOpen(false);

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, activeIdx, options, onChange]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={toggleOpen}
        className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition-colors outline-none ${
          sm ? 'h-8 pr-2 pl-2.5 text-[11.5px]' : 'h-[38px] pr-3 pl-3.5 text-[13px]'
        } ${className}`}
        style={{
          borderColor: open ? 'var(--ink)' : 'var(--hairline-strong)',
          background: 'var(--surface-raised)',
          color: sm ? 'var(--ink-2)' : 'var(--ink)',
        }}
      >
        {current?.icon ? (
          <span aria-hidden className="inline-flex shrink-0 items-center">
            {current.icon}
          </span>
        ) : current?.dotColor ? (
          <span
            aria-hidden
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: current.dotColor }}
          />
        ) : null}
        <span>{(sm && current?.short) || current?.label}</span>
        <ChevronDown
          className={`${sm ? 'h-3 w-3' : 'h-3.5 w-3.5'} transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          style={{ color: 'var(--ink-3)' }}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.div
                ref={menuRef}
                role="listbox"
                aria-label={label}
                initial={{ opacity: 0, y: pos.flip ? 4 : -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: pos.flip ? 4 : -4, scale: 0.97 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="fixed z-[80] max-h-[300px] overflow-y-auto rounded-2xl border p-1.5 shadow-xl"
                style={{
                  ...(pos.flip ? { bottom: pos.bottom } : { top: pos.top }),
                  left: pos.left,
                  minWidth: pos.minWidth,
                  transformOrigin: pos.flip ? 'bottom right' : 'top right',
                  background: 'var(--surface-raised)',
                  borderColor: 'var(--hairline-strong)',
                }}
              >
                {options.map((opt, idx) => {
                  const selected = opt.value === value;
                  const highlighted = idx === activeIdx;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-0 px-3 py-2 text-left text-[13px] transition-colors"
                      style={{
                        background: selected || highlighted ? 'var(--surface-muted)' : 'transparent',
                        color: selected ? 'var(--ink)' : 'var(--ink-2)',
                        fontWeight: selected ? 650 : 500,
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {opt.icon ? (
                          <span aria-hidden className="inline-flex shrink-0 items-center">
                            {opt.icon}
                          </span>
                        ) : opt.dotColor ? (
                          <span
                            aria-hidden
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ background: opt.dotColor }}
                          />
                        ) : null}
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {selected && (
                        <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ink)' }} />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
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
