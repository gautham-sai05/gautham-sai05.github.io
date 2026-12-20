'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { cn } from '@/lib/cn';

export type Theme = 'light' | 'dark';

const readTheme = (): Theme =>
  typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

/**
 * Applies a theme with a circular wipe from (x, y) using View Transitions when
 * available and motion is allowed; instant otherwise. Persists to localStorage.
 */
export function applyTheme(next: Theme, origin?: { x: number; y: number }, persist = true) {
  const root = document.documentElement;
  const set = () => {
    root.dataset.theme = next;
    if (persist) localStorage.setItem('theme', next);
    window.dispatchEvent(new CustomEvent('theme:change', { detail: next }));
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vt = (document as Document & { startViewTransition?: (cb: () => void) => unknown }).startViewTransition;
  if (!vt || reduce) return set();
  const x = origin?.x ?? window.innerWidth - 40;
  const y = origin?.y ?? 32;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  root.style.setProperty('--wipe-x', `${x}px`);
  root.style.setProperty('--wipe-y', `${y}px`);
  root.style.setProperty('--wipe-r', `${r}px`);
  vt.call(document, () => flushSync(set));
}

/** A tiny slide switch with a status LED. Also listens for `theme:toggle` (command palette). */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>('light');
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setTheme(readTheme());
    const onChange = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    const onToggle = () => {
      const r = btn.current?.getBoundingClientRect();
      applyTheme(readTheme() === 'dark' ? 'light' : 'dark', r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined);
    };
    // Follow the OS until the visitor picks a theme.
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystem = () => {
      if (!localStorage.getItem('theme')) applyTheme(mq.matches ? 'dark' : 'light', undefined, false);
    };
    window.addEventListener('theme:change', onChange);
    window.addEventListener('theme:toggle', onToggle);
    mq.addEventListener('change', onSystem);
    return () => {
      window.removeEventListener('theme:change', onChange);
      window.removeEventListener('theme:toggle', onToggle);
      mq.removeEventListener('change', onSystem);
    };
  }, []);

  const dark = theme === 'dark';
  return (
    <button
      ref={btn}
      data-magnetic
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark theme"
      title={dark ? 'Switch to light' : 'Switch to dark'}
      onClick={(e) => applyTheme(dark ? 'light' : 'dark', { x: e.clientX || 0, y: e.clientY || 0 })}
      className={cn('group relative flex h-11 items-center gap-2 rounded-full px-2', className)}
    >
      <span className="relative block h-[1.375rem] w-10 rounded-full border border-rule-strong bg-bg-3 transition-colors">
        <span
          className={cn(
            'absolute top-[2px] flex h-4 w-4 items-center justify-center rounded-full bg-ink shadow-sm transition-transform duration-300 ease-spring',
            dark ? 'translate-x-[1.2rem]' : 'translate-x-[2px]',
          )}
        >
          <span className={cn('h-1.5 w-1.5 rounded-full transition-colors', dark ? 'bg-signal shadow-[0_0_6px_var(--signal)]' : 'bg-bg')} />
        </span>
      </span>
      <span className="mono hidden w-8 text-left text-[0.75rem] text-ink-2 xl:inline">{dark ? 'dark' : 'light'}</span>
    </button>
  );
}
