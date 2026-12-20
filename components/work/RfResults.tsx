'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Results of the RF fingerprinting study, drawn as an instrument readout:
 * a scale from 80 to 100 %, one trace per model, values from content/projects.ts.
 */
const rows = [
  { name: 'Random Forest', v: 99.89, lead: true },
  { name: '1D CNN', v: 89.71 },
  { name: 'Random Forest, 20 dB SNR', v: 89.04 },
];
const MIN = 80;
const ticks = [80, 85, 90, 95, 100];

export function RfResults({ replay = 0 }: { replay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOn(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!replay) return;
    setOn(false);
    const t = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    return () => cancelAnimationFrame(t);
  }, [replay]);

  return (
    <div ref={ref} className="rf" data-on={on || undefined}>
      <p className="mono rf-head">
        <span>Accuracy, 30 same-model devices</span>
        <span className="text-ink-3">~30,000 samples</span>
      </p>
      <div className="rf-plot">
        {ticks.map((t) => (
          <span key={t} className="rf-tick" style={{ left: `${((t - MIN) / (100 - MIN)) * 100}%` }} aria-hidden="true" />
        ))}
        <ul className="relative grid gap-5">
          {rows.map((r, i) => (
            <li key={r.name} className="grid gap-2">
              <span className="flex items-baseline justify-between gap-4">
                <span className="text-[1.0625rem] text-ink-2">{r.name}</span>
                <span className="mono rf-val" data-lead={r.lead || undefined}>
                  {r.v.toFixed(2)}%
                </span>
              </span>
              <span className="rf-track" aria-hidden="true">
                <span
                  className="rf-bar"
                  data-lead={r.lead || undefined}
                  style={{ ['--w' as string]: `${((r.v - MIN) / (100 - MIN)) * 100}%`, transitionDelay: `${i * 90}ms` }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mono rf-axis" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </p>
    </div>
  );
}
