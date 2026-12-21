'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Layers, Moon, Palette, Sun } from 'lucide-react';
import {
  applyDocumentPreferences,
  getUiPrefs,
  PREFS_CHANGED_EVENT,
  saveUiPrefs,
  THEME_OPTIONS,
  type MenderTheme,
} from '@/lib/consent';

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<MenderTheme>('alabaster');
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function sync() {
      const prefs = getUiPrefs();
      setTheme(prefs.theme);
      applyDocumentPreferences(prefs);
    }
    sync();
    window.addEventListener(PREFS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(PREFS_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function selectTheme(nextTheme: MenderTheme) {
    const current = getUiPrefs();
    saveUiPrefs({ ...current, theme: nextTheme });
    setTheme(nextTheme);
    setOpen(false);
  }

  const activeOption = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];
  const Icon =
    theme === 'midnight' ? Moon : theme === 'blueprint' ? Layers : Sun;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Switch color theme"
        className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#DBD6D0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#171317] shadow-xs transition hover:bg-[#EFECE9]"
      >
        <Icon className="h-3.5 w-3.5 text-[#2244FF]" />
        {!compact && <span className="hidden sm:inline">{activeOption.label.split(' ')[0]}</span>}
        <span className="flex items-center gap-0.5">
          {activeOption.swatches.map((hex) => (
            <span
              key={hex}
              className="h-2.5 w-2.5 rounded-full border border-black/15"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="animate-scale-in absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-[#DBD6D0] bg-white p-2 shadow-xl"
        >
          <div className="flex items-center gap-2 border-b border-[#DBD6D0] px-2.5 pb-2 pt-1">
            <Palette className="h-3.5 w-3.5 text-[#2244FF]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#473F47]">
              Appearance Theme
            </span>
          </div>

          <div className="mt-1.5 space-y-1">
            {THEME_OPTIONS.map((opt) => {
              const selected = opt.id === theme;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => selectTheme(opt.id)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left transition ₹${
                    selected
                      ? 'border border-[#2244FF]/35 bg-[#ECEFFF]'
                      : 'border border-transparent hover:bg-[#EFECE9]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#171317]">{opt.label}</p>
                    <p className="truncate text-[10px] text-[#625A62]">{opt.tagline}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <div className="flex -space-x-1">
                      {opt.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-3.5 w-3.5 rounded-full border border-white shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {selected && <Check className="h-3.5 w-3.5 text-[#2244FF]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
