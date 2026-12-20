'use client';

import { useRef, type ReactNode } from 'react';

/**
 * A conference badge on a lanyard. It swings away from the pointer and settles
 * with a spring; a click gives it a push. Transform only.
 */
export function SwingBadge({ children, index }: { children: ReactNode; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const set = (deg: number, fast: boolean) => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = fast ? 'transform 120ms ease-out' : 'transform 900ms cubic-bezier(0.34, 1.8, 0.5, 1)';
    el.style.transform = `rotate(${deg}deg)`;
  };

  return (
    <div className="relative h-full pt-14">
      {/* lanyard */}
      <svg aria-hidden="true" className="absolute left-1/2 top-0 h-16 w-24 -translate-x-1/2 overflow-visible" viewBox="0 0 96 64">
        <path d="M18 0 L44 58 M78 0 L52 58" stroke="var(--rule-strong)" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="40" y="52" width="16" height="12" rx="2" fill="var(--ink-3)" />
      </svg>
      <div
        ref={ref}
        className="h-full origin-[50%_-3rem]"
        style={{ transform: `rotate(${index % 2 ? 1.2 : -1}deg)` }}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || reduce()) return;
          const r = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          set(-x * 7, true);
        }}
        onPointerLeave={() => !reduce() && set(0, false)}
        onClick={() => {
          if (reduce()) return;
          set(index % 2 ? 9 : -9, true);
          setTimeout(() => set(0, false), 130);
        }}
      >
        {children}
      </div>
    </div>
  );
}
