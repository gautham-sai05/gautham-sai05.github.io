'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HERO_TEXT,
  WINDOW,
  analogPath,
  bitToFrac,
  capture,
  digitalPath,
  fracToBit,
  powerTrace,
  type Annotation,
  type DigitalChannel,
} from '@/lib/signals';
import { cn } from '@/lib/cn';

/**
 * The signature moment: a logic-analyser capture whose UART channel decodes,
 * byte by byte, into the name in the headline. Move across it (or drag, or use
 * the arrow keys) to probe; click to drop a marker and read Δt.
 *
 * Everything here is SSR'd as static SVG + HTML, so without JS it still shows
 * a complete capture. The load "sweep" is pure CSS and disabled under
 * prefers-reduced-motion.
 */

const SWEEP_MS = 1700;
const VB = 1000; // viewBox width = the whole window

const pct = (f: number) => `${(f * 100).toFixed(3)}%`;

function annotationAt(ch: DigitalChannel, frac: number): Annotation | undefined {
  const bit = fracToBit(ch, frac);
  return (
    ch.annotations.find((a) => a.minor && bit >= a.start && bit < a.end) ??
    ch.annotations.find((a) => !a.minor && bit >= a.start && bit < a.end)
  );
}

function uartBitName(ch: DigitalChannel, frac: number, a?: Annotation) {
  if (!a) return 'idle';
  const i = Math.floor(fracToBit(ch, frac) - a.start);
  if (i === 0) return 'start';
  if (i === 9) return 'stop';
  return `bit ${i - 1}`;
}

export function HeroCapture() {
  const [run, setRun] = useState(0); // bump to re-arm the sweep
  const [cursor, setCursor] = useState<number | null>(null);
  const [marker, setMarker] = useState<number | null>(null);
  const [seed, setSeed] = useState(7);
  const areaRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const { uart, can } = capture;
  const power = useMemo(() => (seed === 7 ? capture.power : powerTrace(720, seed)), [seed]);

  const paths = useMemo(
    () => ({
      uart: digitalPath(uart.bits, (uart.bitTime / WINDOW) * VB, (uart.offset / WINDOW) * VB, 6, 34),
      can: digitalPath(can.bits, (can.bitTime / WINDOW) * VB, (can.offset / WINDOW) * VB, 6, 34),
      power: analogPath(power.values, VB, 4, 46),
    }),
    [uart, can, power],
  );

  // Letter index under the cursor, shared with the headline.
  const uartA = cursor === null ? undefined : annotationAt(uart, cursor);
  const canA = cursor === null ? undefined : annotationAt(can, cursor);
  const sample = cursor === null ? -1 : Math.min(power.values.length - 1, Math.floor(cursor * power.values.length));
  const round = sample < 0 ? undefined : power.rounds.find((r) => sample >= r.start && sample < r.end);
  const activeChar = uartA?.charIndex;

  useEffect(() => {
    // Tell the headline which letter is under the probe.
    window.dispatchEvent(new CustomEvent('capture:char', { detail: activeChar ?? -1 }));
  }, [activeChar]);

  // The command palette can re-run the capture.
  useEffect(() => {
    const rerun = () => {
      setRun((r) => r + 1);
      setSeed((s) => s + 1);
      window.dispatchEvent(new CustomEvent('capture:rerun-name'));
    };
    window.addEventListener('capture:rerun', rerun);
    return () => window.removeEventListener('capture:rerun', rerun);
  }, []);

  // Idle: the trigger re-arms every 14 s while the capture is on screen and nobody is probing it.
  const probing = useRef(false);
  probing.current = cursor !== null || marker !== null;
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = areaRef.current;
    if (!el) return;
    let seen = false;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    io.observe(el);
    const t = setInterval(() => {
      if (seen && !probing.current && document.visibilityState === 'visible') {
        setRun((r) => r + 1);
        setSeed((s) => s + 1);
      }
    }, 14000);
    return () => {
      io.disconnect();
      clearInterval(t);
    };
  }, []);

  const fracFromEvent = useCallback((clientX: number) => {
    const r = areaRef.current?.getBoundingClientRect();
    if (!r) return null;
    return Math.min(0.9999, Math.max(0, (clientX - r.left) / r.width));
  }, []);

  const onMove = (e: React.PointerEvent) => {
    const f = fracFromEvent(e.clientX);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => setCursor(f));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setCursor((c) => {
        const base = c ?? 0;
        return Math.min(0.9999, Math.max(0, base + (e.key === 'ArrowRight' ? step : -step)));
      });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setMarker(cursor);
    } else if (e.key === 'Escape') {
      setMarker(null);
      setCursor(null);
    }
  };

  const us = (f: number) => (f * WINDOW * 1e6).toFixed(1);
  const rerun = () => {
    setRun((r) => r + 1);
    setSeed((s) => s + 1);
    window.dispatchEvent(new CustomEvent('capture:rerun-name'));
  };

  const rows = [
    { id: 'D0', name: 'UART TX', meta: '460.8 kBd 8N1', color: 'var(--ch-uart)' },
    { id: 'D1', name: 'CAN RX', meta: '500 kbps', color: 'var(--ch-can)' },
    { id: 'A0', name: 'Shunt', meta: 'AES-128, simulated', color: 'var(--ch-pwr)' },
  ];

  return (
    <div className="relative">
      <div
        className="relative overflow-hidden rounded-[10px] border border-black/40 bg-[var(--scope-bezel)] p-1.5 text-[var(--scope-ink)] shadow-[var(--shadow-2)] sm:p-2"
        style={{ ['--sweep' as string]: `${SWEEP_MS}ms` }}
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 pb-2 pt-1 text-[0.75rem] sm:px-3">
          <span className="flex items-center gap-2">
            <span className="led" data-on="true" style={{ background: 'var(--ch-sig)' }} aria-hidden="true" />
            <span className="mono">capture</span>
          </span>
          <span className="mono hidden text-[var(--scope-ink-2)] sm:inline">trigger: D0 falling</span>
          <span className="mono hidden text-[var(--scope-ink-2)] md:inline">window {Math.round(WINDOW * 1e6)} µs</span>
          <span className="ml-auto flex items-center gap-1.5">
            {marker !== null ? (
              <button
                type="button"
                onClick={() => setMarker(null)}
                className="mono min-h-8 rounded px-2 text-[var(--scope-ink-2)] transition-colors hover:bg-white/5 hover:text-white"
              >
                clear marker
              </button>
            ) : null}
            <button
              type="button"
              onClick={rerun}
              className="mono flex min-h-8 items-center gap-1.5 rounded border border-white/15 px-2.5 transition-[background-color,transform] hover:bg-white/10 active:scale-95"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M2 1l7 4-7 4z" fill="currentColor" />
              </svg>
              run again
            </button>
          </span>
        </div>

        {/* Screen */}
        <div
          className="relative rounded-[6px] bg-[var(--scope-bg)]"
          role="group"
          aria-roledescription="logic analyser"
          aria-label="Logic analyser capture. UART decodes to GAUTHAM SAI; a CAN frame with ID 0x12 carries rpm=805. Arrow keys move the probe, Enter drops a marker."
          tabIndex={0}
          onKeyDown={onKey}
        >
          <div className="grid grid-cols-[3.1rem_minmax(0,1fr)] sm:grid-cols-[8.5rem_minmax(0,1fr)]">
            {/* Channel labels */}
            <div className="border-r border-[var(--scope-grid)]">
              {rows.map((r, i) => (
                <div
                  key={r.id}
                  className={cn('flex flex-col justify-center gap-0.5 px-2 sm:px-3', i === 2 ? 'h-[5.25rem] sm:h-[6rem]' : 'h-[4.25rem] sm:h-[4.75rem]', i > 0 && 'border-t border-[var(--scope-grid)]')}
                >
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: r.color }} aria-hidden="true" />
                    <span className="mono text-[0.75rem] text-white">{r.id}</span>
                    <span className="hidden text-[0.75rem] font-semibold sm:inline">{r.name}</span>
                  </span>
                  <span className="mono hidden text-[0.75rem] leading-tight text-[var(--scope-ink-2)] sm:block">{r.meta}</span>
                </div>
              ))}
            </div>

            {/* Trace area */}
            <div
              ref={areaRef}
              className="relative cursor-crosshair touch-pan-y select-none"
              onPointerMove={onMove}
              onPointerDown={(e) => {
                const f = fracFromEvent(e.clientX);
                setCursor(f);
                if (e.pointerType === 'mouse') setMarker(f);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') setCursor(null);
              }}
              style={{
                backgroundImage:
                  'linear-gradient(to right, var(--scope-grid) 1px, transparent 1px)',
                backgroundSize: '10% 100%',
              }}
            >

              {/* D0 UART */}
              <Row height="h-[4.25rem] sm:h-[4.75rem]" sweepKey={run} delay={0}>
                <Decodes ch={uart} color="var(--ch-uart)" active={uartA} kind="uart" />
                <svg viewBox={`0 0 ${VB} 40`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-1 h-[55%] w-full" aria-hidden="true">
                  <path d={paths.uart} fill="none" stroke="var(--ch-uart)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                </svg>
              </Row>

              {/* D1 CAN */}
              <Row height="h-[4.25rem] sm:h-[4.75rem]" sweepKey={run} delay={60} bordered>
                <Decodes ch={can} color="var(--ch-can)" active={canA} kind="can" />
                <svg viewBox={`0 0 ${VB} 40`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-1 h-[55%] w-full" aria-hidden="true">
                  <path d={paths.can} fill="none" stroke="var(--ch-can)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                </svg>
              </Row>

              {/* A0 power */}
              <Row height="h-[5.25rem] sm:h-[6rem]" sweepKey={run} delay={120} bordered>
                <div className="absolute inset-x-0 top-1 h-4" aria-hidden="true">
                  {power.rounds.map((r, i) => {
                    const on = round?.label === r.label;
                    return (
                      <span
                        key={r.label}
                        className={cn(
                          'mono absolute top-0 hidden truncate border-l px-1 text-[0.75rem] leading-4 transition-colors md:block',
                          on ? 'border-[var(--ch-pwr)] text-white' : 'border-white/10 text-[var(--scope-ink-2)]',
                        )}
                        style={{ left: pct(r.start / power.values.length), width: pct((r.end - r.start) / power.values.length) }}
                      >
                        {i === 0 ? 'ARK' : `R${i}`}
                      </span>
                    );
                  })}
                </div>
                <svg viewBox={`0 0 ${VB} 50`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-1 h-[72%] w-full" aria-hidden="true">
                  <path d={paths.power} fill="none" stroke="var(--ch-pwr)" strokeWidth="1.1" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                </svg>
              </Row>

              {/* Marker A */}
              {marker !== null ? (
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px border-l border-dashed border-[var(--ch-clk)]" style={{ left: pct(marker) }}>
                  <span className="mono absolute -top-0 left-1 rounded-sm bg-[var(--ch-clk)] px-1 text-[0.75rem] font-bold text-black">A</span>
                </div>
              ) : null}

              {/* Cursor */}
              {cursor !== null ? (
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-[var(--ch-sig)]" style={{ left: pct(cursor) }}>
                  <span className="absolute -left-[3px] top-0 h-[7px] w-[7px] rotate-45 bg-[var(--ch-sig)]" />
                </div>
              ) : null}
            </div>
          </div>

          {/* Time ruler */}
          <div className="grid grid-cols-[3.1rem_minmax(0,1fr)] border-t border-[var(--scope-grid)] sm:grid-cols-[8.5rem_minmax(0,1fr)]" aria-hidden="true">
            <span className="mono px-2 py-1 text-[0.75rem] text-[var(--scope-ink-2)] sm:px-3">µs</span>
            <div className="relative h-5">
              {[0, 50, 100, 150, 200, 250].map((t) => (
                <span key={t} className="mono absolute top-1 -translate-x-1/2 text-[0.75rem] text-[var(--scope-ink-2)] first:translate-x-1" style={{ left: pct((t * 1e-6) / WINDOW) }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Readout */}
        <div className="mono grid min-h-[3.25rem] grid-cols-2 gap-x-4 gap-y-0.5 px-2 pb-1 pt-2 text-[0.75rem] leading-relaxed sm:grid-cols-4 sm:px-3" aria-live="polite">
          {cursor === null ? (
            <span className="col-span-2 text-[var(--scope-ink-2)] sm:col-span-4">
              <span className="pointer-fine:inline hidden">Move across the capture to probe it. Click to drop marker A.</span>
              <span className="pointer-fine:hidden">Drag across the capture to probe it.</span>
            </span>
          ) : (
            <>
              <span>
                <span className="text-[var(--scope-ink-2)]">t </span>
                <span className="tnum text-white">{us(cursor)} µs</span>
                {marker !== null ? (
                  <span className="text-[var(--ch-clk)]"> Δ{(Number(us(cursor)) - Number(us(marker))).toFixed(1)}</span>
                ) : null}
              </span>
              <span className="truncate">
                <span style={{ color: 'var(--ch-uart)' }}>D0 </span>
                {uartA ? `${uartA.detail} ${uartBitName(uart, cursor, uartA)}` : 'idle'}
              </span>
              <span className="truncate">
                <span style={{ color: 'var(--ch-can)' }}>D1 </span>
                {canA ? `${canA.label} ${canA.detail}` : 'bus idle'}
              </span>
              <span className="truncate">
                <span style={{ color: 'var(--ch-pwr)' }}>A0 </span>
                {round ? round.label : 'idle'}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** One channel row with the CSS capture sweep (a cover that slides off to the right). */
function Row({
  children,
  height,
  sweepKey,
  delay,
  bordered,
}: {
  children: React.ReactNode;
  height: string;
  sweepKey: number;
  delay: number;
  bordered?: boolean;
}) {
  return (
    <div className={cn('relative overflow-hidden', height, bordered && 'border-t border-[var(--scope-grid)]')}>
      {children}
      <div
        key={sweepKey}
        aria-hidden="true"
        className="capture-cover pointer-events-none absolute inset-0 origin-right bg-[var(--scope-bg)]"
        style={{ animationDelay: `${delay}ms` }}
      />
    </div>
  );
}

/** Decoder annotation boxes above a digital trace. */
function Decodes({ ch, color, active, kind }: { ch: DigitalChannel; color: string; active?: Annotation; kind: 'uart' | 'can' }) {
  return (
    <div className="absolute inset-x-0 top-1.5 h-[1.15rem]" aria-hidden="true">
      {ch.annotations.map((a, i) => {
        const left = bitToFrac(ch, a.start);
        const width = bitToFrac(ch, a.end) - left;
        const on = active === a;
        if (a.minor && kind === 'can' && a.label === 'S') {
          return (
            <span
              key={i}
              className="absolute top-[0.95rem] h-1 rounded-full"
              style={{ left: pct(left), width: pct(width), background: on ? '#fff' : 'rgba(255,255,255,0.35)' }}
            />
          );
        }
        if (a.minor) return null;
        return (
          <span
            key={i}
            className={cn(
              'mono absolute top-0 flex h-full items-center justify-center overflow-hidden whitespace-nowrap rounded-[3px] text-[0.75rem] font-semibold transition-[background-color,color] duration-150',
              kind === 'can' && width < 0.012 && 'text-transparent',
              kind === 'can' && width < 0.05 && 'max-sm:text-transparent',
            )}
            style={{
              left: `calc(${pct(left)} + 1px)`,
              width: `calc(${pct(width)} - 2px)`,
              background: on ? color : `color-mix(in srgb, ${color} 22%, transparent)`,
              color: on ? '#000' : undefined,
            }}
          >
            {kind === 'uart' ? a.label : a.label}
          </span>
        );
      })}
    </div>
  );
}

/**
 * The headline. Each letter is a decoded UART byte: it "arrives" when the
 * sweep passes its stop bit, and lights up when the probe is on its byte.
 */
const GLYPHS = '0123456789ABCDEF01';

export function DecodedName({ className }: { className?: string }) {
  const [active, setActive] = useState(-1);
  const [run, setRun] = useState(0);
  // ms since the current decode started; Infinity = fully decoded (also the server render).
  const [elapsed, setElapsed] = useState(Infinity);
  const [glitch, setGlitch] = useState(0);
  const pokes = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    const onChar = (e: Event) => setActive((e as CustomEvent<number>).detail);
    const onRerun = () => setRun((r) => r + 1);
    window.addEventListener('capture:char', onChar);
    window.addEventListener('capture:rerun-name', onRerun);
    return () => {
      window.removeEventListener('capture:char', onChar);
      window.removeEventListener('capture:rerun-name', onRerun);
    };
  }, []);

  // Scramble: each letter shows hex glyphs until the UART frame carrying it has been sent.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The boot intro has just shown the name landing here; do not scramble it again.
    if (run === 0 && document.documentElement.dataset.bootIntro) return;
    const start = performance.now();
    busy.current = true;
    let id = 0;
    const tick = () => {
      const t = performance.now() - start;
      if (t > SWEEP_MS + 200) {
        setElapsed(Infinity);
        busy.current = false;
        return;
      }
      setElapsed(t);
      id = window.setTimeout(tick, 55);
    };
    tick();
    return () => window.clearTimeout(id);
  }, [run]);

  const redecode = () => {
    if (!busy.current) setRun((r) => r + 1);
  };
  const poke = () => {
    pokes.current += 1;
    if (pokes.current % 3 === 0) redecode();
    else setGlitch((g) => g + 1);
  };

  const { uart } = capture;
  const words = HERO_TEXT.split(' ');
  let idx = 0;
  return (
    <h1 data-boot-name="" className={className} onPointerEnter={(e) => e.pointerType === 'mouse' && redecode()} onClick={poke} data-glitch={glitch % 2 ? 'a' : glitch ? 'b' : undefined}>
      <span className="sr-only">Gautham Sai</span>
      <span aria-hidden="true" key={run} className="inline-block">
        {words.map((w, wi) => {
          const letters = [...w].map((ch, li) => {
            const i = idx++;
            const a = uart.annotations[i];
            const t = bitToFrac(uart, a.end) * SWEEP_MS;
            const ready = elapsed >= t;
            const shown = ch === ch.toUpperCase() && li > 0 ? ch.toLowerCase() : ch;
            return (
              <span
                key={li}
                data-active={active === i}
                className="decoded-letter relative inline-block transition-colors duration-150 data-[active=true]:text-signal"
                style={{ animationDelay: `${Math.round(t)}ms` }}
              >
                <span style={{ visibility: ready ? undefined : 'hidden' }}>{shown}</span>
                {ready ? null : (
                  <span className="absolute inset-0 text-center text-ink-3">{GLYPHS[(i * 7 + Math.floor(elapsed / 55)) % GLYPHS.length]}</span>
                )}
              </span>
            );
          });
          if (wi < words.length - 1) idx++; // the space byte
          return (
            <span key={wi} className="inline-block whitespace-nowrap">
              {letters}
              {wi < words.length - 1 ? <span className="inline-block w-[0.28em]" /> : null}
            </span>
          );
        })}
      </span>
    </h1>
  );
}
