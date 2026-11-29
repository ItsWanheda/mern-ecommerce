"use client";

import { useEffect, useRef, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider.jsx";

const OPTIONS = [
  { value: "system", label: "سیستم", Icon: Monitor },
  { value: "light", label: "روشن", Icon: Sun },
  { value: "dark", label: "تیره", Icon: Moon },
];

export default function ThemeSwitcher({ variant = "compact" }) {
  const { preference, resolvedTheme, setThemePreference } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const ActiveIcon = preference === "system" ? Monitor : resolvedTheme === "dark" ? Moon : Sun;

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsidePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  if (variant === "mobile") {
    return (
      <div role="group" aria-label="ظاهر فروشگاه" className="grid grid-cols-3 gap-2">
        {OPTIONS.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={preference === value}
            onClick={() => setThemePreference(value)}
            className={"inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)] " +
              (preference === value
                ? "border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                : "border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-muted)] hover:bg-[var(--ui-hover)]")}
          >
            <Icon size={15} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label="تنظیم ظاهر فروشگاه"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="storefront-theme-options"
        onClick={() => setOpen((current) => !current)}
        title="ظاهر فروشگاه"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] transition hover:border-[var(--ui-accent)] hover:bg-[var(--ui-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-focus)]"
      >
        <ActiveIcon size={18} aria-hidden="true" />
      </button>
      {open && (
        <div
          id="storefront-theme-options"
          role="group"
          aria-label="انتخاب ظاهر فروشگاه"
          className="absolute left-0 top-[calc(100%+0.65rem)] z-[80] w-40 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1.5 shadow-xl"
        >
          {OPTIONS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={preference === value}
              onClick={() => {
                setThemePreference(value);
                setOpen(false);
              }}
              className={"flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-right text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ui-focus)] " +
                (preference === value
                  ? "bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                  : "text-[var(--ui-text)] hover:bg-[var(--ui-hover)]")}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
              {preference === value && <span className="mr-auto text-xs" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
