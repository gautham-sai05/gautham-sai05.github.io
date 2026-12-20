'use client';

import type { LabBay } from '@/content/lab';
import { labWidgets } from './registry';

/**
 * Mount point for one lab widget. Renders the registered widget inside the
 * instrument frame, or a placeholder that says what is coming.
 */
export function LabMount({ bay }: { bay: LabBay }) {
  const Widget = labWidgets[bay.id];
  return (
    <div
      id={`mount-${bay.id}`}
      data-lab-mount={bay.id}
      className="relative min-h-[22rem] overflow-hidden rounded-[6px] bg-[var(--scope-bg)] text-[var(--scope-ink)]"
    >
      {Widget ? <Widget /> : <Placeholder bay={bay} />}
    </div>
  );
}

function Placeholder({ bay }: { bay: LabBay }) {
  const color = bay.channel === 'can' ? 'var(--ch-can)' : 'var(--ch-pwr)';
  return (
    <div
      className="flex h-full min-h-[22rem] flex-col justify-between p-5 sm:p-7"
      style={{ backgroundImage: 'linear-gradient(to right, var(--scope-grid) 1px, transparent 1px), linear-gradient(var(--scope-grid) 1px, transparent 1px)', backgroundSize: '10% 25%' }}
    >
      <div className="flex items-center gap-2">
        <span className="led" data-on="true" data-blink="true" style={{ background: color }} aria-hidden="true" />
        <span className="mono text-[0.75rem]">mount: {bay.id}</span>
        <span className="mono ml-auto text-[0.75rem] text-[var(--scope-ink-2)]">no widget yet</span>
      </div>
      <svg viewBox="0 0 600 80" preserveAspectRatio="none" className="h-20 w-full" aria-hidden="true">
        <path
          d={bay.channel === 'can' ? 'M0 20 H60 V60 H90 V20 H110 V60 H170 V20 H190 V60 H200 V20 H260 V60 H300 V20 H600' : 'M0 60 L40 58 L60 30 L70 52 L90 24 L110 50 L130 28 L150 55 L190 57 L210 34 L220 50 L240 22 L260 49 L280 30 L300 55 L340 58 L360 33 L380 52 L400 26 L420 50 L440 31 L460 56 L600 58'}
          fill="none"
          stroke={color}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          opacity="0.7"
        />
      </svg>
      <div>
        <p className="text-[0.9375rem] text-[var(--scope-ink-2)]">Being wired up. It will let you:</p>
        <ul className="mt-2 space-y-1 text-[0.9375rem]">
          {bay.plan.map((p) => (
            <li key={p} className="flex gap-2">
              <span className="mono" style={{ color }} aria-hidden="true">›</span>
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
