'use client';

import { useRef, useState } from 'react';
import { useInView } from './Reveal';

/**
 * Counts up to a value once, when it scrolls into view. The final text is what
 * renders on the server, so no-JS and reduced-motion visitors see the number.
 */
export function Counter({
  to,
  decimals = 0,
  prefix = '',
  suffix = '',
  fallback,
  duration = 1100,
}: {
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  fallback: string;
  duration?: number;
}) {
  const [text, setText] = useState(fallback);
  const started = useRef(false);
  const fmt = (n: number) =>
    prefix + n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;

  const ref = useInView<HTMLSpanElement>(() => {
    if (started.current) return;
    started.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setText(p >= 1 ? fallback : fmt(to * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  return (
    <span ref={ref} className="inline-block tnum">
      {/* Width is reserved by the final value so counting never shifts layout. */}
      <span className="invisible block h-0 overflow-hidden" aria-hidden="true">
        {fallback}
      </span>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{fallback}</span>
    </span>
  );
}
