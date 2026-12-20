'use client';

import { memo, useLayoutEffect, useRef } from 'react';
import { NODE_NAME, type LogEntry } from './engine';
import { hex2, hex3, printable } from './frame';
import { ERROR_COLOR, focusRing } from './ui';

type Props = {
  entries: readonly LogEntry[];
  /** Seq of the newest entry; the list re-renders only when it changes. */
  head: number;
  perSecond: number;
  compact: boolean;
};

function Row({ e, perSecond, compact }: { e: LogEntry; perSecond: number; compact: boolean }) {
  const ts = (e.t / perSecond).toFixed(3).padStart(7, ' ');
  if (e.kind === 'error') {
    return (
      <li className="whitespace-pre" style={{ color: ERROR_COLOR }}>
        <span className="text-[var(--scope-ink-2)]">{ts}</span>  {hex3(e.id)} error frame: {e.note}
      </li>
    );
  }
  const attack = e.src.includes('T') && !e.src.includes('A');
  const hex = e.data.map(hex2).join(' ').padEnd(20, ' ');
  return (
    <li className="whitespace-pre" style={{ color: e.spoofed ? 'var(--ch-sig)' : undefined }}>
      <span className="hidden text-[var(--scope-ink-2)] sm:inline">{ts}{'  '}</span>
      <span style={{ color: e.spoofed ? undefined : attack ? 'var(--ch-sig)' : 'var(--ch-can)' }}>{hex3(e.id)}</span>
      <span className="hidden text-[var(--scope-ink-2)] sm:inline">{'  '}[{e.data.length}]</span>
      {'  '}
      {hex}
      {'  '}
      <span className={e.spoofed ? undefined : 'text-[var(--scope-ink)]'}>{`'${printable(e.data)}'`.padEnd(9, ' ')}</span>
      {compact || e.spoofed ? null : <span className="text-[var(--scope-ink-2)]">{'  '}{e.src.map((s) => NODE_NAME[s]).join('+')}</span>}
      {e.spoofed ? <span className="ml-2 rounded-[2px] bg-[var(--ch-sig)] px-1 text-[0.6rem] font-semibold text-black">SPOOFED</span> : null}
    </li>
  );
}

/**
 * candump-style view of every frame on the bus, as the tool node sees it.
 * Sticks to the newest line unless the visitor scrolls up.
 */
export const SnifferLog = memo(
  function SnifferLog({ entries, perSecond, compact }: Props) {
    const box = useRef<HTMLDivElement>(null);
    const stuck = useRef(true);

    useLayoutEffect(() => {
      const el = box.current;
      if (el && stuck.current) el.scrollTop = el.scrollHeight;
    });

    return (
      <div
        ref={box}
        tabIndex={0}
        role="log"
        aria-live="off"
        aria-label="Bus log, candump format"
        onScroll={(ev) => {
          const el = ev.currentTarget;
          stuck.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
        className={'mono h-[15rem] overflow-auto overscroll-contain px-3 py-2 text-[0.66rem] leading-[1.15rem] sm:text-[0.7rem] ' + focusRing}
      >
        {entries.length === 0 ? <p className="text-[var(--scope-ink-2)]">waiting for traffic</p> : null}
        <ol>
          {entries.map((e) => (
            <Row key={e.seq} e={e} perSecond={perSecond} compact={compact} />
          ))}
        </ol>
      </div>
    );
  },
  (a, b) => a.head === b.head && a.compact === b.compact,
);
