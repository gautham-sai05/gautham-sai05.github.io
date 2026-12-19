'use client';

import type { CellState } from './bench';

const hx = (v: number) => v.toString(16).toUpperCase().padStart(2, '0');

type Props = {
  cells: CellState[];
  selected: number;
  onSelect: (byte: number) => void;
  truth: Uint8Array | null;
  verified: boolean;
};

/** Sixteen cells, one per key byte: best guess, a confidence bar, and a locked state. */
export function KeyReadout({ cells, selected, onSelect, truth, verified }: Props) {
  return (
    <div className="grid grid-cols-8 gap-1 sm:grid-cols-[repeat(16,minmax(0,1fr))]" role="group" aria-label="Recovered key bytes. Select one to inspect.">
      {cells.map((c, i) => {
        const has = c.best >= 0;
        const match = truth && has ? truth[i] === c.best : null;
        const label = [
          `Byte ${i}`,
          has ? `best guess 0x${hx(c.best)}` : 'no guess yet',
          has ? (c.locked ? 'locked' : `confidence ${Math.round(c.conf * 100)} percent`) : '',
          truth ? `true byte 0x${hx(truth[i])}${match === null ? '' : match ? ', matches' : ', differs'}` : '',
        ]
          .filter(Boolean)
          .join(', ');
        const on = selected === i;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelect(i)}
            aria-pressed={on}
            aria-label={label}
            data-locked={c.locked}
            className={[
              'relative flex min-h-[2.9rem] min-w-0 flex-col items-center justify-start rounded-[3px] border px-0.5 pb-1 pt-0.5 transition-[background-color,border-color,color] duration-300',
              'focus-visible:outline-[var(--ch-pwr)]',
              on ? 'border-[var(--scope-ink)] bg-white/[0.07]' : c.locked ? 'border-[color-mix(in_srgb,var(--ch-pwr)_70%,transparent)]' : 'border-white/10 hover:border-white/30',
              verified ? 'bg-[color-mix(in_srgb,var(--ch-pwr)_16%,transparent)]' : '',
            ].join(' ')}
            style={{ transitionDelay: verified ? `${i * 35}ms` : '0ms' }}
          >
            <span className="mono tnum text-[0.58rem] leading-[1.1] text-[var(--scope-ink-2)]" aria-hidden="true">
              {i.toString().padStart(2, '0')}
            </span>
            <span
              className="mono tnum text-[0.92rem] font-semibold leading-[1.25]"
              style={{ color: c.locked ? 'var(--ch-pwr)' : has ? 'var(--scope-ink)' : 'var(--scope-ink-2)', opacity: has && !c.locked ? 0.55 + 0.45 * c.conf : 1 }}
              aria-hidden="true"
            >
              {has ? hx(c.best) : '··'}
            </span>
            <span className="mt-0.5 block h-[3px] w-[80%] overflow-hidden rounded-full bg-white/10" aria-hidden="true">
              <span
                className="block h-full rounded-full"
                style={{ width: `${Math.round((c.locked ? 1 : c.conf) * 100)}%`, background: c.locked ? 'var(--ch-pwr)' : 'var(--scope-ink-2)' }}
              />
            </span>
            {truth ? (
              <span
                className="mono tnum mt-0.5 text-[0.6rem] leading-none"
                style={{ color: match === false ? 'var(--ch-sig)' : 'var(--scope-ink-2)' }}
                aria-hidden="true"
              >
                {match === false ? '≠' : '='}
                {hx(truth[i])}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
