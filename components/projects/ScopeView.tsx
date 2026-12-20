import { W, type Scope } from './scopes';

const gridX = Array.from({ length: 9 }, (_, i) => (i + 1) * (W / 10));

/** The floating probe view: a small dark instrument with labelled channels. */
export function ScopeView({ scope, n }: { scope: Scope; n: string }) {
  return (
    <div className="rounded-[10px] border border-black/40 bg-[var(--scope-bezel)] p-1.5 text-[var(--scope-ink)]">
      <div className="mono flex items-center gap-2 px-1.5 pb-1.5 pt-0.5 text-[0.75rem]">
        <span className="led" data-on="true" style={{ background: 'var(--ch-sig)' }} aria-hidden="true" />
        <span className="text-white">{scope.title}</span>
        <span className="ml-auto text-[var(--scope-ink-2)]">probe {n}</span>
      </div>
      <div className="overflow-hidden rounded-[6px] bg-[var(--scope-bg)]">
        {scope.rows.map((row, i) => (
          <div key={row.id + i} className="grid grid-cols-[3rem_auto] border-[var(--scope-grid)] [&+&]:border-t">
            <div className="flex flex-col justify-center gap-0.5 border-r border-[var(--scope-grid)] px-1.5">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 shrink-0 rounded-[1px]" style={{ background: row.color }} />
                <span className="mono text-[0.75rem] text-white">{row.id}</span>
              </span>
              <span className="mono truncate text-[0.75rem] leading-tight text-[var(--scope-ink-2)]">{row.name}</span>
            </div>
            <svg width={W} height={row.h} viewBox={`0 0 ${W} ${row.h}`} className="block overflow-hidden" aria-hidden="true">
              <path d={gridX.map((x) => `M${x} 0V${row.h}`).join('')} stroke="var(--scope-grid)" strokeWidth={1} />
              {row.scroll ? (
                <g className="pj-scroll">
                  <g>{row.body}</g>
                  <g transform={`translate(${W} 0)`}>{row.body}</g>
                </g>
              ) : (
                row.body
              )}
            </svg>
          </div>
        ))}
        <div className="mono flex flex-wrap gap-x-3 gap-y-0.5 border-t border-[var(--scope-grid)] px-2 py-1.5 text-[0.75rem] leading-snug">
          {scope.readout.map((r, i) => (
            <span key={i} className={i === 0 ? 'text-[var(--scope-ink)]' : 'text-[var(--scope-ink-2)]'}>
              {r}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The inline strip for screens without hover: one channel, stretched to the row. */
export function ScopeStrip({ scope }: { scope: Scope }) {
  return (
    <span className="mt-4 block overflow-hidden rounded-[6px] border border-black/30 bg-[var(--scope-bg)] px-2 py-1" aria-hidden="true">
      <span className="mono flex items-center justify-between text-[0.75rem] text-[var(--scope-ink-2)]">
        <span className="shrink-0 whitespace-nowrap">{scope.title}</span>
        <span className="truncate pl-3">{scope.readout[0]}</span>
      </span>
      <svg viewBox={`0 0 ${W} 28`} preserveAspectRatio="none" className="mt-0.5 block h-7 w-full">
        {scope.strip.body}
      </svg>
    </span>
  );
}
