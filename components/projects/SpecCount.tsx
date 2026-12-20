'use client';

import { useEffect, useRef, useState } from 'react';
import type { Spec } from '@/content/projects';
import { cn } from '@/lib/cn';

const DURATION = 700;

/**
 * Parameter / value table whose numeric values count up from zero the first
 * time the table scrolls into view. Server HTML carries the final values, so
 * no-JS and reduced-motion visitors read them as written.
 */
export function SpecCount({ specs, className }: { specs: Spec[]; className?: string }) {
  const ref = useRef<HTMLDListElement>(null);
  // 'idle' until mounted (matches the server), 'armed' while waiting off screen, 'run' once seen.
  const [phase, setPhase] = useState<'idle' | 'armed' | 'run'>('idle');

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;
    setPhase('armed');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setPhase('run');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <dl ref={ref} className={cn('border-t border-rule-strong text-[0.9375rem]', className)}>
      {specs.map((s, i) => (
        <div key={s.k} className="flex items-baseline justify-between gap-4 border-b border-rule py-2">
          <dt className="text-ink-2">{s.k}</dt>
          <dd className="mono tnum text-right text-[0.9375rem] text-ink">
            {typeof s.num === 'number' ? (
              <Count spec={s} phase={phase} delay={i * 70} />
            ) : (
              <span
                className="inline-block transition-opacity duration-500 ease-out"
                style={{ opacity: phase === 'armed' ? 0 : 1, transitionDelay: phase === 'run' ? `${i * 70}ms` : undefined }}
              >
                {s.v}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Count({ spec, phase, delay }: { spec: Spec; phase: 'idle' | 'armed' | 'run'; delay: number }) {
  const { v, num = 0, decimals = 0, prefix = '', suffix = '' } = spec;
  const fmt = (n: number) =>
    prefix + n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  const [text, setText] = useState(v);

  useEffect(() => {
    if (phase === 'armed') {
      setText(fmt(0));
      return;
    }
    if (phase !== 'run') return;
    let raf = 0;
    let t0 = 0;
    const tick = (t: number) => {
      if (!t0) t0 = t + delay;
      const p = Math.max(0, Math.min(1, (t - t0) / DURATION));
      const eased = 1 - Math.pow(1 - p, 3);
      setText(p >= 1 ? v : fmt(num * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return (
    <span className="inline-grid tnum">
      {/* The final value reserves the width so counting never moves the row. */}
      <span className="invisible col-start-1 row-start-1" aria-hidden="true">
        {v}
      </span>
      <span className="col-start-1 row-start-1 text-right" aria-hidden="true">
        {text}
      </span>
      <span className="sr-only">{v}</span>
    </span>
  );
}
