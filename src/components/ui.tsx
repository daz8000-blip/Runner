/**
 * Shared presentational primitives.
 *
 * Every panel, option tile and swatch in the app used to be a bespoke pile of
 * Tailwind classes, which is why spacing and focus states drifted from screen
 * to screen. These wrap the house style once so the rest of the UI stays thin.
 */

import React from 'react';
import { Lock } from 'lucide-react';

/* ---------------------------------------------------------------- surfaces */

export const Panel: React.FC<{
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}> = ({ children, className = '', padded = true }) => (
  <section
    className={`rounded-2xl border border-neutral-800/80 bg-neutral-900/70 shadow-panel backdrop-blur-sm ${
      padded ? 'p-5 md:p-6' : ''
    } ${className}`}
  >
    {children}
  </section>
);

export const PanelHeader: React.FC<{
  title: string;
  subtitle?: string;
  icon?: React.ElementType;
  actions?: React.ReactNode;
}> = ({ title, subtitle, icon: Icon, actions }) => (
  <div className="flex items-start justify-between gap-4 mb-5">
    <div className="flex items-start gap-3 min-w-0">
      {Icon && (
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
          <Icon className="h-4 w-4" />
        </span>
      )}
      <div className="min-w-0">
        <h2 className="text-sm font-semibold tracking-tight text-neutral-100">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
  </div>
);

export const SectionLabel: React.FC<{
  children: React.ReactNode;
  hint?: string;
  action?: React.ReactNode;
}> = ({ children, hint, action }) => (
  <div className="mb-3 flex items-end justify-between gap-3">
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{children}</div>
      {hint && <div className="mt-0.5 text-[11px] text-neutral-500">{hint}</div>}
    </div>
    {action}
  </div>
);

/* ----------------------------------------------------------------- choices */

interface OptionTileProps {
  label: string;
  desc?: string;
  selected: boolean;
  locked?: boolean;
  lockHint?: string;
  onClick: () => void;
  preview?: React.ReactNode;
}

export const OptionTile: React.FC<OptionTileProps> = ({
  label,
  desc,
  selected,
  locked = false,
  lockHint,
  onClick,
  preview,
}) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    aria-disabled={locked}
    disabled={locked}
    title={locked ? lockHint : desc}
    onClick={onClick}
    className={`group relative flex w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors ${
      locked
        ? 'cursor-not-allowed border-neutral-800/70 bg-neutral-950/40 opacity-50'
        : selected
        ? 'border-amber-500 bg-amber-500/10 text-amber-200 ring-1 ring-amber-500/40'
        : 'cursor-pointer border-neutral-800 bg-neutral-950/50 text-neutral-200 hover:border-neutral-600 hover:bg-neutral-900'
    }`}
  >
    {locked && <Lock className="absolute right-2.5 top-2.5 h-3 w-3 text-amber-400/80" />}
    {preview}
    <span className="text-xs font-semibold leading-tight">{label}</span>
    {desc && <span className="text-[11px] leading-snug text-neutral-400">{locked ? lockHint : desc}</span>}
  </button>
);

export const SwatchButton: React.FC<{
  label: string;
  hex: string;
  selected: boolean;
  onClick: () => void;
}> = ({ label, hex, selected, onClick }) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    aria-label={label}
    title={label}
    onClick={onClick}
    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2 transition-colors ${
      selected
        ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
        : 'border-neutral-800 bg-neutral-950/50 hover:border-neutral-600'
    }`}
  >
    <span
      className="h-5 w-5 shrink-0 rounded-full border border-black/40 shadow-inner"
      style={{ backgroundColor: hex }}
    />
    <span className="truncate text-[11px] text-neutral-300">{label}</span>
  </button>
);

export const Toggle: React.FC<{
  label: string;
  desc?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, desc, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-950/50 p-4">
    <div className="min-w-0">
      <div className="text-xs font-semibold text-neutral-200">{label}</div>
      {desc && <div className="mt-0.5 text-[11px] text-neutral-400">{desc}</div>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors ${
        checked ? 'justify-end bg-amber-500' : 'justify-start bg-neutral-800'
      }`}
    >
      <span className="h-4 w-4 rounded-full bg-neutral-950 shadow-md" />
    </button>
  </div>
);

/* ----------------------------------------------------------------- buttons */

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    icon?: React.ElementType;
  }
> = ({ variant = 'secondary', icon: Icon, children, className = '', ...rest }) => {
  const styles: Record<ButtonVariant, string> = {
    primary:
      'bg-amber-500 text-neutral-950 font-bold hover:bg-amber-400 shadow-lg shadow-amber-500/20 border border-amber-400/40',
    secondary:
      'bg-neutral-900 text-neutral-200 border border-neutral-700/80 hover:border-neutral-500 hover:text-neutral-50',
    ghost: 'bg-transparent text-neutral-400 border border-transparent hover:text-neutral-100 hover:bg-neutral-900',
  };
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
};

/* -------------------------------------------------------------------- misc */

export const Stat: React.FC<{ label: string; value: string; icon?: React.ElementType }> = ({
  label,
  value,
  icon: Icon,
}) => (
  <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 px-3 py-2">
    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
      {Icon && <Icon className="h-3 w-3" />}
      {label}
    </div>
    <div className="mt-0.5 font-mono-runner text-sm text-amber-400">{value}</div>
  </div>
);

export const ProgressBar: React.FC<{ percent: number; className?: string }> = ({ percent, className = '' }) => (
  <div className={`h-1.5 w-full overflow-hidden rounded-full bg-neutral-800 ${className}`}>
    <div
      className="h-full rounded-full bg-amber-500 transition-[width] duration-500"
      style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
    />
  </div>
);
