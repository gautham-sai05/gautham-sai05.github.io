'use client';

import type { KeyboardEvent } from 'react';
import { NODE_NAME, type ArbColumn, type Contest, type NodeId } from './engine';
import { hex3 } from './frame';
import { btn, focusRing, NODE_COLOR } from './ui';

type Props = {
  contest: Contest;
  preview: boolean;
  /** Number of columns revealed, 0..columns.length. */
  cursor: number;
  playing: boolean;
  follow: boolean;
  timeLabel: string;
  onStep: (d: number) => void;
  onSeek: (k: number) => void;
  onPlay: () => void;
  onReplay: () => void;
  onFollow: (v: boolean) => void;
};

const short = (label: string) => (label.startsWith('ID') ? label.slice(2) : label === 'stuff' ? 'S' : label);

function explain(c: Contest, k: number): string {
  const name = (n: NodeId) => `${NODE_NAME[n]} (0x${hex3(c.contenders.find((x) => x.node === n)!.id)})`;
  const cols = c.columns;
  if (k === 0) return 'Bus idle. Both nodes have a frame ready and start together on the same SOF.';
  const col = cols[k - 1];
  const loser = c.contenders.find((x) => x.node !== c.winner)!.node;
  const winner = c.winner;
  const what = col.label === 'SOF' ? 'SOF' : col.label === 'stuff' ? 'Stuff bit' : col.label;
  if (col.lost.length) {
    return `${what}: ${NODE_NAME[loser]} sends recessive 1, ${NODE_NAME[winner]} sends dominant 0. The bus reads 0 (wired-AND). ${NODE_NAME[loser]} reads back a bit it did not send, stops transmitting and listens. It retries when the bus is idle again.`;
  }
  if (k === cols.length) {
    const ids = c.contenders.map((x) => x.id);
    return `Arbitration ends at RTR. ${name(winner)} owns the bus: lower ID, so its first differing bit is dominant. ${NODE_NAME[loser]} keeps its frame pending (${Math.min(...ids) === Math.max(...ids) ? 'same ID' : `0x${hex3(Math.max(...ids))} > 0x${hex3(Math.min(...ids))}`}).`;
  }
  if (col.label === 'stuff') return 'Stuff bit: after five equal bits each transmitter inserts one of opposite level. Both sent the same five bits, so both stuff here.';
  if (c.lostAt >= 0 && k - 1 > c.lostAt) return `${what}: ${NODE_NAME[winner]} continues alone. ${NODE_NAME[loser]} is a receiver for the rest of this frame.`;
  if (col.label === 'SOF') return 'SOF: both send dominant 0. Every node hard-synchronises on this edge.';
  return `${what}: both send ${col.bus}, bus reads ${col.bus}. No difference yet, both keep transmitting.`;
}

function tracePath(cols: ArbColumn[], node: NodeId | 'bus', upto: number) {
  // Logic level: 1 (recessive) high, 0 (dominant) low. Column width 10.
  let d = '';
  let prev = -1;
  for (let i = 0; i < upto; i++) {
    const v = node === 'bus' ? cols[i].bus : cols[i].drive[node];
    if (v === null || v === undefined) {
      if (prev !== -2 && d) d += ` H${i * 10}`;
      prev = -2;
      continue;
    }
    const y = v === 1 ? 2 : 12;
    if (prev === -1) d += `M${i * 10} ${y}`;
    else if (prev === -2) d += ` M${i * 10} ${y}`;
    else if (y !== prev) d += ` H${i * 10} V${y}`;
    prev = y;
  }
  if (prev >= 0) d += ` H${upto * 10}`;
  return d;
}

export function ArbitrationView({ contest, preview, cursor, playing, follow, timeLabel, onStep, onSeek, onPlay, onReplay, onFollow }: Props) {
  const cols = contest.columns;
  const n = cols.length;
  const rows: { key: NodeId | 'bus'; label: string; sub: string; color: string }[] = [
    ...contest.contenders
      .slice()
      .sort((a, b) => (a.node === 'A' ? -1 : b.node === 'A' ? 1 : 0))
      .map((c) => ({ key: c.node, label: NODE_NAME[c.node], sub: `0x${hex3(c.id)}`, color: NODE_COLOR[c.node] })),
    { key: 'bus', label: 'Bus', sub: 'wired-AND', color: 'var(--scope-ink)' },
  ];

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') onStep(1);
    else if (e.key === 'ArrowLeft') onStep(-1);
    else if (e.key === 'Home') onSeek(0);
    else if (e.key === 'End') onSeek(n);
    else return;
    e.preventDefault();
  };

  const gridCols = { gridTemplateColumns: `4.6rem repeat(${n}, minmax(0, 1fr))` };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 pt-2">
        <span className="mono text-[0.7rem] text-[var(--scope-ink)]">arbitration, bit by bit</span>
        <span className="mono text-[0.62rem] text-[var(--scope-ink-2)]">{preview ? 'example, no contest on the bus yet' : timeLabel}</span>
      </div>

      <div
        role="group"
        aria-roledescription="bit stepper"
        aria-label={`Arbitration of ${rows
          .filter((r) => r.key !== 'bus')
          .map((r) => `${r.label} ${r.sub}`)
          .join(' against ')}. Bit ${cursor} of ${n}. Left and right arrow keys step.`}
        tabIndex={0}
        onKeyDown={onKey}
        className={'mx-2 mt-2 rounded-[3px] px-1 py-1 ' + focusRing}
      >
        {/* Column headers */}
        <div className="mono grid items-end text-center text-[0.56rem] text-[var(--scope-ink-2)] sm:text-[0.6rem]" style={gridCols}>
          <span className="text-left">bit</span>
          {cols.map((c, i) => (
            <span
              key={i}
              className={'truncate py-0.5 ' + (i === contest.lostAt && cursor > i ? 'font-semibold text-[var(--ch-sig)]' : '')}
              title={c.label}
            >
              {short(c.label)}
            </span>
          ))}
        </div>

        {rows.map((r) => (
          <div key={r.key} className={'relative grid items-center ' + (r.key === 'bus' ? 'mt-1 border-t border-[var(--scope-grid)] pt-1' : '')} style={gridCols}>
            <span className="flex min-w-0 flex-col pr-1 leading-tight">
              <span className="truncate text-[0.68rem] font-semibold" style={{ color: r.color }}>
                {r.label}
              </span>
              <span className="mono text-[0.58rem] text-[var(--scope-ink-2)]">{r.sub}</span>
            </span>
            {cols.map((c, i) => {
              const v = r.key === 'bus' ? c.bus : c.drive[r.key];
              const shown = i < cursor;
              const hit = i === contest.lostAt && shown;
              const isLoser = r.key !== 'bus' && c.lost.includes(r.key);
              return (
                <span
                  key={i}
                  className={
                    'mono relative flex h-7 items-start justify-center pt-0.5 text-[0.62rem] tnum ' +
                    (hit ? 'bg-[color-mix(in_srgb,var(--ch-sig)_16%,transparent)] ' : '') +
                    (i === cursor - 1 ? 'outline outline-1 -outline-offset-1 outline-white/25 ' : '')
                  }
                >
                  {shown ? (
                    v === null || v === undefined ? (
                      <span className="text-[var(--scope-ink-2)]" title="listening">
                        ·
                      </span>
                    ) : (
                      <span style={{ color: isLoser ? 'var(--ch-sig)' : v === 0 ? 'var(--scope-ink)' : 'var(--scope-ink-2)' }}>{v}</span>
                    )
                  ) : null}
                </span>
              );
            })}
            <svg
              viewBox={`0 0 ${n * 10} 14`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 h-3"
              style={{ width: `calc(100% - 4.6rem)` }}
            >
              <path d={tracePath(cols, r.key, cursor)} fill="none" stroke={r.color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" opacity={r.key === 'bus' ? 1 : 0.85} />
            </svg>
          </div>
        ))}
        <p className="mono mt-1 text-[0.58rem] text-[var(--scope-ink-2)]">0 dominant, 1 recessive, S stuff bit, · listening</p>
      </div>

      <p className="min-h-[4.6rem] px-3 pt-1 text-[0.78rem] leading-snug text-[var(--scope-ink)]">{explain(contest, cursor)}</p>

      <div className="mt-auto flex flex-wrap items-center gap-1.5 px-3 pb-3 pt-2">
        <button type="button" className={btn} onClick={() => onStep(-1)} disabled={cursor === 0} aria-label="Previous bit">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M7 1L2 5l5 4z" fill="currentColor" />
          </svg>
        </button>
        <button type="button" className={btn + ' min-w-[4.6rem]'} onClick={onPlay} aria-pressed={playing}>
          {playing ? (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M2 1h2v8H2zM6 1h2v8H6z" fill="currentColor" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M2 1l7 4-7 4z" fill="currentColor" />
            </svg>
          )}
          {playing ? 'pause' : 'play'}
        </button>
        <button type="button" className={btn} onClick={() => onStep(1)} disabled={cursor >= n} aria-label="Next bit">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M3 1l5 4-5 4z" fill="currentColor" />
          </svg>
        </button>
        <button type="button" className={btn} onClick={onReplay}>
          replay
        </button>
        <label className="mono ml-auto flex min-h-8 cursor-pointer items-center gap-1.5 text-[0.66rem] text-[var(--scope-ink-2)]">
          <input
            type="checkbox"
            checked={follow}
            onChange={(e) => onFollow(e.target.checked)}
            className={'h-3.5 w-3.5 [accent-color:var(--ch-can)] ' + focusRing}
          />
          load newest contest
        </label>
      </div>
    </div>
  );
}
