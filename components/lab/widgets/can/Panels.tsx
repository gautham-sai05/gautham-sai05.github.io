'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { TICKS_PER_SECOND, type CanSim, type NodeId, type ToolMode } from './engine';
import { rpmPayload } from './frame';
import { btn, focusRing, NODE_COLOR } from './ui';

const s = (ticks: number) => (ticks / TICKS_PER_SECOND).toFixed(1);

function Card({ node, title, sketch, led, ledColor, children }: { node: NodeId; title: string; sketch: string; led: boolean; ledColor: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col rounded-[4px] border border-[var(--scope-grid)]">
      <header className="flex items-center gap-2 border-b border-[var(--scope-grid)] px-3 py-2">
        <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: NODE_COLOR[node] }} aria-hidden="true" />
        <h3 className="text-[0.8rem] font-semibold leading-none text-[var(--scope-ink)]">{title}</h3>
        <span className="mono text-[0.62rem] text-[var(--scope-ink-2)]">{sketch}</span>
        <span className="led ml-auto" data-on={led ? 'true' : 'false'} style={led ? { background: ledColor, boxShadow: `0 0 8px ${ledColor}` } : { background: 'var(--scope-grid)' }} aria-hidden="true" />
      </header>
      <div className="flex flex-1 flex-col gap-2.5 p-3">{children}</div>
    </section>
  );
}

function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.62rem] text-[var(--scope-ink-2)]">{label}</dt>
      <dd className="mono tnum truncate text-[0.82rem]" style={{ color: tone }}>
        {value}
      </dd>
    </div>
  );
}

export function EcuAPanel({ sim, onPot }: { sim: CanSim; onPot: (v: number) => void }) {
  const id = useId();
  const a = sim.a;
  const payload = rpmPayload(sim.pot);
  const pendingFor = a.pending ? sim.t - a.pendingSince : 0;
  const starving = !!a.pending && a.lostPending > 0;
  const status = a.transmitting
    ? 'Transmitting 0x012'
    : a.pending
      ? starving
        ? `Waiting for the bus, lost arbitration ${a.lostPending} times`
        : 'Frame queued, waiting for idle bus'
      : `Idle, next frame in ${s(Math.max(0, a.nextAt - sim.t))} s`;

  return (
    <Card node="A" title="ECU A" sketch="sender.ino" led={a.transmitting || starving} ledColor={starving && !a.transmitting ? 'var(--ch-uart)' : 'var(--ch-can)'}>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={id} className="text-[0.72rem] text-[var(--scope-ink-2)]">
            Potentiometer, analogRead(A0)
          </label>
          <output htmlFor={id} className="mono tnum text-[0.82rem] text-[var(--scope-ink)]">
            {sim.pot}
          </output>
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={1023}
          step={1}
          value={sim.pot}
          onChange={(e) => onPot(Number(e.target.value))}
          aria-valuetext={`${sim.pot}, payload ${payload}`}
          className={'mt-1 h-6 w-full cursor-pointer [accent-color:var(--ch-can)] ' + focusRing}
        />
      </div>
      <div className="mono rounded-[3px] bg-white/[0.04] px-2 py-1.5 text-[0.72rem]">
        <span className="text-[var(--scope-ink-2)]">next payload </span>
        <span className="text-[var(--ch-can)]">0x012 [{payload.length}] {payload}</span>
        {sim.pot >= 1000 ? <span className="block text-[0.62rem] text-[var(--ch-uart)]">cut to 7 chars by char rpm[8], as in sender.ino</span> : null}
      </div>
      <dl className="grid grid-cols-3 gap-2">
        <Stat label="frames sent" value={a.tx} />
        <Stat label="lost arbitration" value={a.lostTotal} tone={a.lostTotal ? 'var(--ch-uart)' : undefined} />
        <Stat label="pending" value={a.pending ? `${s(pendingFor)} s` : '0.0 s'} tone={pendingFor > TICKS_PER_SECOND ? 'var(--ch-uart)' : undefined} />
      </dl>
      <p className="mt-auto text-[0.72rem] leading-snug" style={{ color: starving ? 'var(--ch-uart)' : 'var(--scope-ink-2)' }}>
        {status}
      </p>
    </Card>
  );
}

const MODES: { id: ToolMode; n: number; label: string }[] = [
  { id: 'sniff', n: 1, label: 'Sniff' },
  { id: 'dos', n: 2, label: 'DoS' },
  { id: 'inject', n: 3, label: 'Inject' },
];

export function ToolPanel({
  sim,
  onMode,
  onInject,
  onRepeat,
}: {
  sim: CanSim;
  onMode: (m: ToolMode) => void;
  onInject: (v: number) => void;
  onRepeat: (v: boolean) => void;
}) {
  const tool = sim.tool;
  const inputId = useId();
  const errId = useId();
  const [text, setText] = useState(String(tool.injectValue));
  const [err, setErr] = useState('');
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const transmitting = sim.bus?.kind === 'frame' && sim.bus.txers.includes('T');

  const onKey = (e: KeyboardEvent, i: number) => {
    let j = i;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % MODES.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + MODES.length - 1) % MODES.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = MODES.length - 1;
    else return;
    e.preventDefault();
    onMode(MODES[j].id);
    refs.current[j]?.focus();
  };

  const send = () => {
    const t = text.trim();
    // tool.ino reads it with Serial.parseInt() into an int (16-bit on the Nano).
    if (!/^-?\d+$/.test(t) || Number(t) < -32768 || Number(t) > 32767) {
      setErr('Enter a whole number, -32768 to 32767.');
      return;
    }
    setErr('');
    onInject(Number(t));
  };

  const queued = tool.queue.length;

  return (
    <Card node="T" title="Tool node" sketch="tool.ino" led={transmitting || tool.mode !== 'inject'} ledColor={tool.mode === 'sniff' ? 'var(--ch-can)' : 'var(--ch-sig)'}>
      <div role="radiogroup" aria-label="Tool mode" className="grid grid-cols-3 gap-1 rounded-[4px] bg-white/[0.04] p-1">
        {MODES.map((m, i) => {
          const on = tool.mode === m.id;
          return (
            <button
              key={m.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onMode(m.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={
                'mono flex min-h-8 items-center justify-center gap-1.5 rounded-[3px] text-[0.7rem] transition-colors duration-150 ' +
                (on ? 'bg-[var(--scope-ink)] text-[var(--scope-bg)]' : 'text-[var(--scope-ink)] hover:bg-white/10') +
                ' ' +
                focusRing
              }
            >
              <span className={on ? 'opacity-60' : 'text-[var(--scope-ink-2)]'}>{m.n}</span>
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="flex min-h-[7.25rem] flex-col gap-2 text-[0.74rem] leading-snug">
        {tool.mode === 'sniff' ? (
          <>
            <p className="mono text-[var(--scope-ink-2)]">Sniffing....</p>
            <p>Listening only. Every frame on the bus goes to the log below.</p>
            <dl className="mt-auto grid grid-cols-2 gap-2">
              <Stat label="frames seen" value={tool.seen} />
              <Stat label="sent" value={tool.sent} />
            </dl>
          </>
        ) : tool.mode === 'dos' ? (
          <>
            <p className="mono text-[var(--ch-sig)]">Denial of Service in process....</p>
            <p>Sends ID 0x001 [1] 20 back to back. 0x001 wins every arbitration against 0x012.</p>
            <dl className="mt-auto grid grid-cols-2 gap-2">
              <Stat label="flood frames" value={tool.flooded} tone="var(--ch-sig)" />
              <Stat label="bus load" value={`${Math.round(sim.load * 100)}%`} />
            </dl>
          </>
        ) : (
          <>
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <label htmlFor={inputId} className="text-[0.68rem] text-[var(--scope-ink-2)]">
                  RPM value to inject
                </label>
                <input
                  id={inputId}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') send();
                  }}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? errId : undefined}
                  className={
                    'mono tnum mt-0.5 block h-8 w-full rounded-[3px] border border-white/15 bg-black/30 px-2 text-[0.8rem] text-[var(--scope-ink)] ' + focusRing
                  }
                />
              </div>
              <button type="button" onClick={send} className={btn + ' h-8 border-[var(--ch-sig)] text-[var(--ch-sig)] hover:bg-[var(--ch-sig)] hover:text-black'}>
                send
              </button>
            </div>
            {err ? (
              <p id={errId} className="text-[0.68rem] text-[var(--ch-uart)]">
                {err}
              </p>
            ) : (
              <p className="mono text-[0.66rem] text-[var(--scope-ink-2)]">
                sends 0x001 [1] 20, then 0x012 {rpmPayload(Number(text) || 0)}
              </p>
            )}
            <label className="flex min-h-7 cursor-pointer items-center gap-2 text-[0.7rem]">
              <input type="checkbox" checked={tool.repeat} onChange={(e) => onRepeat(e.target.checked)} className={'h-3.5 w-3.5 [accent-color:var(--ch-sig)] ' + focusRing} />
              Repeat, as the loop in tool.ino does
            </label>
            <dl className="mt-auto grid grid-cols-2 gap-2">
              <Stat label="injected" value={tool.injected} tone={tool.injected ? 'var(--ch-sig)' : undefined} />
              <Stat label="queued" value={queued} />
            </dl>
          </>
        )}
      </div>
    </Card>
  );
}

export function EcuBPanel({ sim, rxFlash }: { sim: CanSim; rxFlash: boolean }) {
  const b = sim.b;
  const age = b.at < 0 ? -1 : sim.t - b.at;
  const stale = age > TICKS_PER_SECOND * 2;
  const spoof = b.fromNode === 'T' && b.value !== null;
  const lines = b.lines.slice(-6);

  return (
    <Card node="B" title="ECU B" sketch="reader.ino" led={rxFlash} ledColor="var(--ch-clk)">
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[0.68rem] text-[var(--scope-ink-2)]">last 0x012 payload</p>
          <p className="mono tnum text-[1.35rem] leading-tight" style={{ color: spoof ? 'var(--ch-sig)' : 'var(--scope-ink)' }}>
            {b.value ?? '----'}
          </p>
        </div>
        <p className="mono tnum shrink-0 pb-1 text-right text-[0.68rem]" style={{ color: stale ? 'var(--ch-uart)' : 'var(--scope-ink-2)' }}>
          {age < 0 ? 'no data' : stale ? `stale, ${s(age)} s` : `${s(age)} s ago`}
        </p>
      </div>
      <p className="text-[0.68rem] leading-snug" style={{ color: spoof ? 'var(--ch-sig)' : 'var(--scope-ink-2)' }}>
        {b.value === null ? 'Nothing on 0x012 yet.' : spoof ? 'Sent by the tool node. ECU B has no way to tell.' : 'Sent by ECU A.'}
      </p>
      <div className="mono flex h-[6.6rem] flex-col justify-end overflow-hidden rounded-[3px] bg-black/30 px-2 py-1.5 text-[0.64rem] leading-[1.05rem]" aria-label="ECU B serial output">
        {lines.length === 0 ? <p className="text-[var(--scope-ink-2)]">CAN Receiver</p> : null}
        {lines.map((l) => (
          <p key={l.seq} className="break-words" style={{ color: l.spoofed ? 'var(--ch-sig)' : undefined }}>
            {l.text || ' '}
          </p>
        ))}
      </div>
      <p className="mono mt-auto text-[0.66rem] text-[var(--scope-ink-2)]">frames received {b.rx}</p>
    </Card>
  );
}
