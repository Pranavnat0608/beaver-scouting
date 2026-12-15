"use client";

import React, { useEffect, useState } from "react";

/**
 * Tap-twice confirmation instead of window.confirm(), which some embedded browsers
 * and in-app webviews auto-cancel. First tap arms `key`; a second tap within
 * `timeoutMs` runs the action. Use `armed === key` to swap the button label.
 */
export function useTapToConfirm(timeoutMs = 3000) {
  const [armed, setArmed] = useState<string | null>(null);
  useEffect(() => {
    if (armed === null) return;
    const timer = window.setTimeout(() => setArmed(null), timeoutMs);
    return () => window.clearTimeout(timer);
  }, [armed, timeoutMs]);
  const confirm = (key: string, action: () => void) => {
    if (armed === key) {
      setArmed(null);
      action();
    } else {
      setArmed(key);
    }
  };
  return { armed, confirm, disarm: () => setArmed(null) };
}
import { Minus, Plus } from "lucide-react";
import type { Option } from "../../lib/scouting";

export type PillTone = "default" | "red" | "blue" | "good" | "bad";

const ACTIVE_TONES: Record<PillTone, string> = {
  default: "border-white bg-white text-black",
  red: "border-red-500 bg-red-600 text-white",
  blue: "border-blue-500 bg-blue-600 text-white",
  good: "border-emerald-400 bg-emerald-500 text-black",
  bad: "border-red-400 bg-red-500 text-white",
};

const INACTIVE =
  "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-white";

export const fieldLabelClass =
  "block text-xs font-bold uppercase tracking-wider text-zinc-400";

export function FieldLabel({
  children,
  hint,
  htmlFor,
}: {
  children: React.ReactNode;
  hint?: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      {htmlFor ? (
        <label htmlFor={htmlFor} className={fieldLabelClass}>
          {children}
        </label>
      ) : (
        <span className={fieldLabelClass}>{children}</span>
      )}
      {hint && <span className="text-[11px] font-semibold text-zinc-600">{hint}</span>}
    </div>
  );
}

function Pill({
  active,
  tone = "default",
  onClick,
  label,
  sub,
  role,
}: {
  active: boolean;
  tone?: PillTone;
  onClick: () => void;
  label: string;
  sub?: string;
  role: "radio" | "checkbox";
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={active}
      onClick={onClick}
      className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center text-sm font-bold leading-tight transition active:scale-[0.97] ${
        active ? ACTIVE_TONES[tone] : INACTIVE
      }`}
    >
      <span>{label}</span>
      {sub && (
        <span
          className={`mt-0.5 text-[10px] font-semibold ${active ? "opacity-70" : "text-zinc-500"}`}
        >
          {sub}
        </span>
      )}
    </button>
  );
}

const GRID_COLS: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
};

/** Single-choice pills. Tapping the active pill again clears it. */
export function PillGroup<T extends string | number | boolean>({
  label,
  hint,
  options,
  value,
  onChange,
  columns,
  toneFor,
  required,
}: {
  label: string;
  hint?: React.ReactNode;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  columns?: number;
  toneFor?: (value: T) => PillTone;
  required?: boolean;
}) {
  return (
    <div className="space-y-2" role="radiogroup" aria-label={label}>
      <FieldLabel hint={hint}>
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </FieldLabel>
      <div
        className={
          columns ? `grid gap-2 ${GRID_COLS[columns] ?? "grid-cols-2"}` : "flex flex-wrap gap-2 [&>*]:grow [&>*]:basis-28"
        }
      >
        {options.map((option) => (
          <Pill
            key={String(option.value)}
            role="radio"
            active={value === option.value}
            tone={toneFor ? toneFor(option.value) : "default"}
            label={option.label}
            sub={option.sub}
            onClick={() => onChange(value === option.value ? null : option.value)}
          />
        ))}
      </div>
    </div>
  );
}

/** Multi-choice pills. An `exclusive` option (e.g. "None") clears the others and vice versa. */
export function MultiPillGroup<T extends string>({
  label,
  hint,
  options,
  value,
  onChange,
  exclusive,
  toneFor,
}: {
  label: string;
  hint?: React.ReactNode;
  options: Option<T>[];
  value: T[];
  onChange: (value: T[]) => void;
  exclusive?: T;
  toneFor?: (value: T) => PillTone;
}) {
  const toggle = (option: T) => {
    if (value.includes(option)) {
      onChange(value.filter((v) => v !== option));
    } else if (option === exclusive) {
      onChange([option]);
    } else {
      onChange([...value.filter((v) => v !== exclusive), option]);
    }
  };
  return (
    <div className="space-y-2" role="group" aria-label={label}>
      <FieldLabel hint={hint ?? "Select all that apply"}>{label}</FieldLabel>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <Pill
            key={option.value}
            role="checkbox"
            active={value.includes(option.value)}
            tone={toneFor ? toneFor(option.value) : "default"}
            label={option.label}
            sub={option.sub}
            onClick={() => toggle(option.value)}
          />
        ))}
      </div>
    </div>
  );
}

const YES_NO: Option<boolean>[] = [
  { value: true, label: "Yes" },
  { value: false, label: "No" },
];

export function YesNo({
  label,
  hint,
  value,
  onChange,
  required,
}: {
  label: string;
  hint?: React.ReactNode;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
  required?: boolean;
}) {
  return (
    <PillGroup
      label={label}
      hint={hint}
      options={YES_NO}
      value={value}
      onChange={onChange}
      columns={2}
      required={required}
      toneFor={(v) => (v ? "good" : "default")}
    />
  );
}

export function Counter({
  label,
  hint,
  value,
  onChange,
  min = 0,
  max = 99,
}: {
  label: string;
  hint?: React.ReactNode;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="space-y-2">
      <FieldLabel hint={hint}>{label}</FieldLabel>
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="flex min-h-[52px] w-16 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-600 hover:text-white active:scale-[0.97] disabled:opacity-30"
        >
          <Minus className="h-5 w-5" />
        </button>
        <output
          aria-live="polite"
          aria-label={label}
          className="flex min-h-[52px] flex-1 items-center justify-center rounded-xl border border-zinc-800 bg-black text-2xl font-black tabular-nums text-white"
        >
          {value}
        </output>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="flex min-h-[52px] w-16 items-center justify-center rounded-xl border border-white bg-white text-black transition hover:bg-zinc-200 active:scale-[0.97] disabled:opacity-30"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export const inputClass =
  "min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-base text-white outline-none transition placeholder:text-zinc-600 focus:border-zinc-500 focus:ring-2 focus:ring-white/20";

export function NotesField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <FieldLabel htmlFor={id} hint="Optional">
        {label}
      </FieldLabel>
      <textarea
        id={id}
        rows={3}
        value={value}
        maxLength={1500}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} resize-y select-text`}
      />
    </div>
  );
}

export function FormSection({
  step,
  title,
  subtitle,
  children,
}: {
  step: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-zinc-900 bg-zinc-950 p-4 md:p-5">
      <header className="mb-4">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">{step}</p>
        <h2 className="mt-1 text-lg font-black tracking-tight text-white">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>}
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
