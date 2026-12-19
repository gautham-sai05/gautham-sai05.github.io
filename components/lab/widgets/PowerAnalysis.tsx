'use client';

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { parseKeyHex, toHex } from './sca/aes';
import { Bench, MAX_TRACES, OVERLAY, type CellState } from './sca/bench';
import { drawBars, drawScope, drawTime, prepare, readPalette, type Palette } from './sca/draw';
import { KeyReadout } from './sca/KeyReadout';
import { Rng, randomSeed } from './sca/rng';
import { LEAK_GAIN, SAMPLES, STRUCTURE } from './sca/simulator';

/**
 * Correlation power analysis against a simulated AES-128 target, in the
 * browser. Captures feed running sums; the 256 key guesses per byte are
 * re-correlated a byte or two per frame, so the page never stalls.
 */

const DEFAULT_KEY = '2B7E151628AED2A6ABF7158809CF4F3C';
const DEFAULT_SIGMA = 2;
const hx = (v: number) => v.toString(16).toUpperCase().padStart(2, '0');

const STRUCT_LO = Math.min(...STRUCTURE);
const STRUCT_HI = Math.max(...STRUCTURE);

type Detail = { byte: number; n: number; best: number; second: number; bestRho: number; secondRho: number; peak: number; locked: boolean };
type Snapshot = { n: number; cells: CellState[]; detail: Detail | null; locked: number; verified: boolean };

const emptyCells = (): CellState[] => Array.from({ length: 16 }, () => ({ best: -1, rho: 0, conf: 0, locked: false, n: 0 }));
const EMPTY: Snapshot = { n: 0, cells: emptyCells(), detail: null, locked: 0, verified: false };

const btn =
  'mono inline-flex min-h-8 items-center justify-center gap-1.5 rounded border border-white/15 px-2.5 text-[0.7rem] transition-[background-color,color,border-color,transform] hover:bg-white/10 active:scale-95 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-[var(--ch-pwr)]';

export default function PowerAnalysis() {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const fontRef = useRef<HTMLSpanElement>(null);
  const scopeRef = useRef<HTMLCanvasElement>(null);
  const barsRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef<HTMLCanvasElement>(null);

  const benchRef = useRef<Bench | null>(null);
  const bench = () => (benchRef.current ??= new Bench(parseKeyHex(DEFAULT_KEY)!));

  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const [selected, setSelected] = useState(0);
  const [sigma, setSigma] = useState(DEFAULT_SIGMA);
  const [running, setRunning] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [status, setStatus] = useState('Ready. No traces captured.');
  const [editing, setEditing] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [keyError, setKeyError] = useState('');
  const [keyVersion, setKeyVersion] = useState(0);
  const revealedRef = useRef(false);

  // Loop state lives in refs; React state is only for readouts, published at a capped rate.
  const loop = useRef({
    raf: 0,
    onScreen: false,
    running: false,
    sigma: DEFAULT_SIGMA,
    selected: 0,
    reduced: false,
    pending: 0,
    sweepStart: -1,
    lastStep: 0,
    lastPublish: 0,
    lastAnnounce: 0,
    unpublished: false,
    announceWhenIdle: false,
    verifiedAnnounced: false,
    scopeDirty: true,
    plotsDirty: true,
    palette: null as Palette | null,
  });

  const publish = useCallback(() => {
    const b = bench();
    const L = loop.current;
    const r = b.results[L.selected];
    setSnap({
      n: b.n,
      cells: b.cells(),
      detail: r
        ? { byte: r.byte, n: r.n, best: r.best, second: r.second, bestRho: r.bestRho, secondRho: r.secondRho, peak: r.peakAt[r.best], locked: b.locked[r.byte] >= 0 }
        : null,
      locked: b.lockedCount(),
      verified: b.verified,
    });
    L.unpublished = false;
    L.lastPublish = performance.now();
  }, []);

  const describeByte = useCallback((byte: number) => {
    const b = bench();
    const r = b.results[byte];
    if (!r || b.n < 3) return `Byte ${byte}: ${b.n} trace${b.n === 1 ? '' : 's'}, at least 3 needed.`;
    return `Byte ${byte}: best guess 0x${hx(r.best)} after ${r.n} traces${b.locked[byte] >= 0 ? ', locked' : ''}.`;
  }, []);

  const draw = useCallback(() => {
    const L = loop.current;
    const b = bench();
    if (!L.palette && rootRef.current) L.palette = readPalette(rootRef.current, fontRef.current);
    const p = L.palette;
    if (!p) return;
    if (L.scopeDirty) {
      const s = prepare(scopeRef.current);
      if (s) {
        const r = b.results[L.selected];
        const show = r && r.n >= 3 && (b.locked[L.selected] >= 0 || r.bestRho > 4 / Math.sqrt(r.n));
        const sweep = L.reduced || L.sweepStart < 0 ? 1 : Math.min(1, (performance.now() - L.sweepStart) / 240);
        const spread = 3 * L.sigma + 0.6;
        drawScope(s, p, {
          traces: b.history,
          samples: SAMPLES,
          yLo: STRUCT_LO - spread,
          yHi: STRUCT_HI + 8 * LEAK_GAIN + spread,
          sweep,
          marker: show && r ? { at: r.peakAt[r.best], label: `byte ${L.selected} leak, s=${r.peakAt[r.best]}` } : null,
        });
      }
      L.scopeDirty = false;
    }
    if (L.plotsDirty) {
      const r = b.results[L.selected];
      const bars = prepare(barsRef.current);
      if (bars) drawBars(bars, p, { result: r, truth: revealedRef.current ? b.target.key[L.selected] : null });
      const time = prepare(timeRef.current);
      if (time) drawTime(time, p, r, SAMPLES);
      L.plotsDirty = false;
    }
  }, []);

  const tick = useCallback(
    (now: number) => {
      const L = loop.current;
      L.raf = 0;
      const b = bench();
      let captured = false;

      if (L.pending > 0) {
        b.capture(L.pending, L.sigma);
        L.pending = 0;
        captured = true;
        if (!L.reduced && !L.running) L.sweepStart = now;
      }
      if (L.running) {
        if (L.reduced) {
          // Discrete steps, no continuous motion.
          if (now - L.lastStep >= 700) {
            b.capture(Math.max(10, Math.round(b.n * 0.5)), L.sigma);
            L.lastStep = now;
            captured = true;
          }
        } else {
          b.capture(Math.min(120, Math.max(1, Math.round(b.n * 0.02))), L.sigma);
          captured = true;
        }
      }
      if (captured) {
        L.scopeDirty = true;
        L.unpublished = true;
      }

      const evals = b.step(L.selected, L.running ? 2 : 4);
      if (evals > 0) {
        L.plotsDirty = true;
        L.scopeDirty = true;
        L.unpublished = true;
      }
      const sweeping = !L.reduced && L.sweepStart >= 0 && now - L.sweepStart < 240;
      if (sweeping) L.scopeDirty = true;
      else if (L.sweepStart >= 0 && !L.running) {
        L.sweepStart = -1;
        L.scopeDirty = true;
      }

      draw();

      const fresh = b.allFresh();
      if (!L.verifiedAnnounced && b.lockedCount() === 16 && b.tryVerify()) {
        L.verifiedAnnounced = true;
        if (L.running) {
          L.running = false;
          setRunning(false);
        }
        setStatus(`Key recovered after ${b.n} traces. All 16 bytes locked, and the recovered key encrypts the first plaintext to the ciphertext the target returned.`);
        L.lastAnnounce = now;
        L.announceWhenIdle = false;
      }
      if (L.running && b.n >= MAX_TRACES) {
        L.running = false;
        setRunning(false);
        setStatus(`Stopped at the ${MAX_TRACES} trace limit. ${b.lockedCount()} of 16 bytes locked.`);
        L.announceWhenIdle = false;
      }
      if (L.running && now - L.lastAnnounce > 3000) {
        setStatus(`Capturing. ${b.n} traces, ${b.lockedCount()} of 16 bytes locked.`);
        L.lastAnnounce = now;
      }

      const busy = L.running || L.pending > 0 || sweeping || !fresh;
      if (L.unpublished && (!busy || now - L.lastPublish > 100)) publish();
      if (!busy && L.announceWhenIdle) {
        L.announceWhenIdle = false;
        setStatus(describeByte(L.selected));
      }
      if (busy && L.onScreen && !document.hidden) L.raf = requestAnimationFrame(tick);
    },
    [draw, publish, describeByte],
  );

  const kick = useCallback(() => {
    const L = loop.current;
    if (L.raf || !L.onScreen || document.hidden) return;
    L.raf = requestAnimationFrame(tick);
  }, [tick]);

  const redraw = useCallback(() => {
    const L = loop.current;
    L.scopeDirty = true;
    L.plotsDirty = true;
    if (L.raf) return;
    draw();
  }, [draw]);

  // Visibility, motion preference, theme and size.
  useEffect(() => {
    const L = loop.current;
    const root = rootRef.current;
    if (!root) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    L.reduced = mq.matches;
    const onMq = () => (L.reduced = mq.matches);
    mq.addEventListener('change', onMq);

    const io = new IntersectionObserver(
      ([e]) => {
        L.onScreen = e.isIntersecting;
        if (L.onScreen) {
          redraw();
          kick();
        } else if (L.raf) {
          cancelAnimationFrame(L.raf);
          L.raf = 0;
        }
      },
      { rootMargin: '80px 0px' },
    );
    io.observe(root);

    const onVis = () => {
      if (document.hidden) {
        if (L.raf) cancelAnimationFrame(L.raf);
        L.raf = 0;
      } else kick();
    };
    document.addEventListener('visibilitychange', onVis);

    const retheme = () => {
      L.palette = null;
      redraw();
    };
    const mo = new MutationObserver(retheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
    document.fonts?.ready.then(retheme).catch(() => {});

    const ro = new ResizeObserver(() => redraw());
    for (const c of [scopeRef.current, barsRef.current, timeRef.current]) if (c) ro.observe(c);

    return () => {
      mq.removeEventListener('change', onMq);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      if (L.raf) cancelAnimationFrame(L.raf);
      L.raf = 0;
    };
  }, [kick, redraw]);

  // Actions
  const capture = (count: number) => {
    const L = loop.current;
    if (bench().n >= MAX_TRACES) {
      setStatus(`Trace limit of ${MAX_TRACES} reached. Reset to start again.`);
      return;
    }
    L.pending += count;
    L.announceWhenIdle = true;
    kick();
  };

  const toggleRun = () => {
    const L = loop.current;
    const next = !L.running;
    L.running = next;
    setRunning(next);
    if (next) {
      L.lastStep = 0;
      L.lastAnnounce = performance.now();
      L.announceWhenIdle = false;
      setStatus(bench().verified ? 'Capturing more traces. The key is already recovered.' : 'Capturing until all 16 bytes lock and the key checks out.');
      kick();
    } else {
      const b = bench();
      setStatus(`Stopped at ${b.n} traces. ${b.lockedCount()} of 16 bytes locked.`);
      L.announceWhenIdle = false;
    }
  };

  const reset = useCallback(
    (key?: Uint8Array) => {
      const L = loop.current;
      L.running = false;
      L.pending = 0;
      L.sweepStart = -1;
      L.verifiedAnnounced = false;
      L.announceWhenIdle = false;
      setRunning(false);
      bench().reset(key);
      publish();
      redraw();
    },
    [publish, redraw],
  );

  const select = (byte: number) => {
    const L = loop.current;
    L.selected = byte;
    setSelected(byte);
    L.plotsDirty = true;
    L.scopeDirty = true;
    const b = bench();
    if (b.stale(byte)) {
      L.announceWhenIdle = true;
      kick();
    } else {
      publish();
      redraw();
      setStatus(describeByte(byte));
    }
  };

  const onSigma = (v: number) => {
    loop.current.sigma = v;
    setSigma(v);
    loop.current.scopeDirty = true;
    if (!loop.current.raf) draw();
  };

  const setReveal = (v: boolean) => {
    revealedRef.current = v;
    setRevealed(v);
    loop.current.plotsDirty = true;
    if (!loop.current.raf) draw();
    if (v) {
      const b = bench();
      const rec = b.recoveredKey();
      const matches = b.results.reduce((a, r, i) => a + (r && r.best === b.target.key[i] ? 1 : 0), 0);
      setStatus(b.n < 3 ? `True key shown. No guesses yet.` : `True key shown. ${matches} of 16 best guesses match. Recovered ${toHex(rec, ' ')}.`);
    }
  };

  const applyKey = (e: FormEvent) => {
    e.preventDefault();
    const k = parseKeyHex(keyDraft);
    if (!k) {
      setKeyError('Enter 32 hex digits (16 bytes).');
      return;
    }
    setKeyError('');
    setEditing(false);
    setKeyVersion((v) => v + 1);
    reset(k);
    setStatus('New key set on the target. Traces cleared.');
  };

  const randomiseKey = () => {
    const k = new Rng(randomSeed()).bytes(16);
    setKeyVersion((v) => v + 1);
    reset(k);
    setRevealed(false);
    revealedRef.current = false;
    setStatus('Target re-keyed with a random key. Traces cleared.');
  };

  const n = snap.n;
  const d = snap.detail && snap.detail.byte === selected ? snap.detail : null;
  const snr = (2 * LEAK_GAIN * LEAK_GAIN) / (sigma * sigma);
  const trueKey = benchRef.current?.target.key ?? parseKeyHex(DEFAULT_KEY)!;
  void keyVersion;

  const scopeLabel = n
    ? `Oscilloscope: last ${Math.min(n, OVERLAY)} of ${n} simulated power traces overlaid.${d && d.locked ? ` Byte ${selected} leaks at sample ${d.peak}.` : ''}`
    : 'Oscilloscope: no traces captured yet.';
  const barsLabel = d && n >= 3
    ? `Correlation by key guess for byte ${selected} after ${d.n} traces: best guess 0x${hx(d.best)} with peak correlation ${d.bestRho.toFixed(3)}, runner-up 0x${hx(d.second)} at ${d.secondRho.toFixed(3)}.${d.locked ? ' Locked.' : ''}`
    : `Correlation by key guess for byte ${selected}: needs at least 3 traces.`;
  const timeLabel = d && n >= 3
    ? `Correlation over time for guess 0x${hx(d.best)} on byte ${selected}: peak at sample ${d.peak}, against the envelope of all other guesses.`
    : `Correlation over time for byte ${selected}: needs at least 3 traces.`;

  return (
    <div ref={rootRef} className="flex min-h-[22rem] w-full min-w-0 flex-col text-[var(--scope-ink)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 px-3 py-2 sm:px-4">
        <span className="flex items-center gap-2">
          <span
            className="led"
            data-on="true"
            data-blink={running ? 'true' : undefined}
            style={{ background: snap.verified ? 'var(--ch-pwr)' : running ? 'var(--ch-sig)' : 'var(--scope-ink-2)', boxShadow: 'none' }}
            aria-hidden="true"
          />
          <span ref={fontRef} className="mono text-[0.7rem]">
            cpa / aes-128
          </span>
        </span>
        <span className="mono tnum text-[0.7rem] text-[var(--scope-ink-2)]">
          traces <span className="text-white">{n.toString().padStart(5, ' ')}</span>
        </span>
        <span className="mono tnum text-[0.7rem] text-[var(--scope-ink-2)]">
          locked <span className={snap.locked === 16 ? 'text-[var(--ch-pwr)]' : 'text-white'}>{snap.locked}/16</span>
        </span>
        <div className="flex w-full flex-wrap items-center gap-1.5 sm:ml-auto sm:w-auto">
          <span className="mono mr-0.5 text-[0.65rem] text-[var(--scope-ink-2)]">capture</span>
          <button type="button" className={btn} onClick={() => capture(1)} disabled={running} aria-label="Capture 1 trace">
            ×1
          </button>
          <button type="button" className={btn} onClick={() => capture(10)} disabled={running} aria-label="Capture 10 traces">
            ×10
          </button>
          <button
            type="button"
            onClick={toggleRun}
            aria-pressed={running}
            className={`${btn} min-w-[4.25rem] border-[var(--ch-pwr)] text-[var(--ch-pwr)] hover:bg-[var(--ch-pwr)] hover:text-black ${running ? 'bg-[var(--ch-pwr)] text-black' : ''}`}
          >
            <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
              {running ? <path d="M1 1h3v8H1zM6 1h3v8H6z" fill="currentColor" /> : <path d="M2 1l7 4-7 4z" fill="currentColor" />}
            </svg>
            {running ? 'stop' : 'run'}
          </button>
          <button type="button" className={`${btn} ml-auto sm:ml-1.5`} onClick={() => { reset(); setStatus('Reset. No traces captured.'); }}>
            reset
          </button>
        </div>
      </div>

      {/* Scope */}
      <div className="border-b border-white/10 px-3 pb-2 pt-2 sm:px-4">
        <div className="mono flex items-baseline gap-3 text-[0.65rem] text-[var(--scope-ink-2)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[var(--ch-pwr)]" aria-hidden="true" />
            <span className="text-white">A0</span> shunt
          </span>
          <span className="truncate">{n ? `last ${Math.min(n, OVERLAY)} of ${n} overlaid` : 'no capture'}</span>
          <span className="ml-auto hidden sm:inline">{SAMPLES} samples / encryption</span>
        </div>
        <canvas ref={scopeRef} role="img" aria-label={scopeLabel} className="mt-1 block h-[8.5rem] w-full sm:h-[10.5rem]" />
      </div>

      {/* Correlation plots */}
      <div className="grid border-b border-white/10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 px-3 pb-2 pt-2 sm:px-4 md:border-r md:border-white/10">
          <div className="mono flex items-baseline gap-2 text-[0.65rem] text-[var(--scope-ink-2)]">
            <span className="text-white">max |ρ| per key guess</span>
            <span>byte {selected}</span>
            <span className="ml-auto">guess 00–FF</span>
          </div>
          <canvas ref={barsRef} role="img" aria-label={barsLabel} className="mt-1 block h-[9rem] w-full sm:h-[10rem]" />
        </div>
        <div className="min-w-0 border-t border-white/10 px-3 pb-2 pt-2 sm:px-4 md:border-t-0">
          <div className="mono flex items-baseline gap-2 text-[0.65rem] text-[var(--scope-ink-2)]">
            <span className="text-white">ρ over time</span>
            <span>{d && n >= 3 ? `guess 0x${hx(d.best)}` : `byte ${selected}`}</span>
            <span className="ml-auto flex items-center gap-1">
              <span className="inline-block h-2 w-3 rounded-[1px] bg-[color-mix(in_srgb,var(--scope-ink-2)_45%,transparent)]" aria-hidden="true" />
              others
            </span>
          </div>
          <canvas ref={timeRef} role="img" aria-label={timeLabel} className="mt-1 block h-[9rem] w-full sm:h-[10rem]" />
        </div>
      </div>

      {/* Byte detail + key readout */}
      <div className="space-y-2 border-b border-white/10 px-3 py-3 sm:px-4">
        <div className="mono tnum flex min-h-[1.1rem] flex-wrap gap-x-4 gap-y-0.5 text-[0.68rem]">
          <span className="text-[var(--scope-ink-2)]">
            byte <span className="text-white">{selected.toString().padStart(2, '0')}</span>
          </span>
          {d && n >= 3 ? (
            <>
              <span className="text-[var(--scope-ink-2)]">
                best <span className="text-[var(--ch-pwr)]">0x{hx(d.best)}</span> |ρ| <span className="text-white">{d.bestRho.toFixed(3)}</span>
              </span>
              <span className="text-[var(--scope-ink-2)]">
                next 0x{hx(d.second)} <span className="text-white">{d.secondRho.toFixed(3)}</span>
              </span>
              <span className="text-[var(--scope-ink-2)]">
                lead <span className="text-white">{(d.bestRho / Math.max(1e-6, d.secondRho)).toFixed(2)}×</span>
              </span>
              <span className={d.locked ? 'text-[var(--ch-pwr)]' : 'text-[var(--scope-ink-2)]'}>{d.locked ? 'locked' : 'not yet clear'}</span>
            </>
          ) : (
            <span className="text-[var(--scope-ink-2)]">capture at least 3 traces</span>
          )}
        </div>
        <KeyReadout cells={snap.cells} selected={selected} onSelect={select} truth={revealed ? trueKey : null} verified={snap.verified} />
        {snap.verified ? (
          <p className="mono flex flex-wrap items-center gap-x-2 text-[0.7rem] text-[var(--ch-pwr)]">
            <span className="led" data-on="true" style={{ background: 'var(--ch-pwr)', boxShadow: 'none' }} aria-hidden="true" />
            key recovered: {toHex(bench().recoveredKey(), ' ')}
            <span className="text-[var(--scope-ink-2)]">checked against a known plaintext/ciphertext pair</span>
          </p>
        ) : null}
      </div>

      {/* Controls */}
      <div className="grid gap-x-6 gap-y-3 border-b border-white/10 px-3 py-3 sm:px-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor={`${uid}-noise`} className="mono text-[0.7rem] text-white">
              noise σ
            </label>
            <span className="mono tnum text-[0.68rem] text-[var(--scope-ink-2)]">
              <span className="text-white">{sigma.toFixed(2)}</span>{' '}
              per-bit leak 1.00, SNR {snr >= 10 ? snr.toFixed(0) : snr.toFixed(snr >= 1 ? 1 : 3)}
            </span>
          </div>
          <input
            id={`${uid}-noise`}
            type="range"
            min={0.25}
            max={12}
            step={0.25}
            value={sigma}
            onChange={(e) => onSigma(Number(e.target.value))}
            aria-valuetext={`sigma ${sigma.toFixed(2)}, signal to noise ratio ${snr.toFixed(2)}`}
            aria-describedby={`${uid}-noise-hint`}
            className="mt-1 h-6 w-full cursor-pointer accent-[var(--ch-pwr)] focus-visible:outline-[var(--ch-pwr)]"
          />
          <p id={`${uid}-noise-hint`} className="text-[0.72rem] leading-snug text-[var(--scope-ink-2)]">
            Applies to new captures. More noise, more traces: reset to compare.
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mono mr-1 text-[0.7rem] text-white">target key</span>
            <button type="button" className={btn} onClick={() => setReveal(!revealed)} aria-pressed={revealed}>
              {revealed ? 'hide' : 'reveal'}
            </button>
            <button type="button" className={btn} onClick={randomiseKey}>
              randomise
            </button>
            <button
              type="button"
              className={btn}
              aria-expanded={editing}
              aria-controls={`${uid}-keyform`}
              onClick={() => {
                setEditing((v) => !v);
                setKeyError('');
                setKeyDraft('');
              }}
            >
              set key
            </button>
          </div>
          <p className="mono tnum mt-1.5 break-all text-[0.7rem] leading-snug text-[var(--scope-ink-2)]" aria-live="off">
            {revealed ? <span className="text-[var(--ch-uart)]">{toHex(trueKey, ' ')}</span> : 'hidden from the attack'}
          </p>
          {editing ? (
            <form id={`${uid}-keyform`} onSubmit={applyKey} className="mt-2 flex flex-wrap items-start gap-1.5">
              <label htmlFor={`${uid}-key`} className="sr-only">
                AES-128 key, 32 hex digits
              </label>
              <input
                id={`${uid}-key`}
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="32 hex digits"
                spellCheck={false}
                autoComplete="off"
                maxLength={64}
                aria-invalid={keyError ? true : undefined}
                aria-describedby={keyError ? `${uid}-keyerr` : undefined}
                className="mono min-h-8 min-w-0 flex-1 basis-[16rem] rounded border border-white/20 bg-black/40 px-2 text-[0.72rem] text-white placeholder:text-[var(--scope-ink-2)] focus-visible:outline-[var(--ch-pwr)]"
              />
              <button type="submit" className={btn}>
                apply
              </button>
              {keyError ? (
                <p id={`${uid}-keyerr`} className="w-full text-[0.72rem] text-[var(--ch-sig)]">
                  {keyError}
                </p>
              ) : null}
            </form>
          ) : null}
        </div>
      </div>

      {/* Status */}
      <div className="flex flex-col gap-1 px-3 py-2.5 sm:px-4">
        <p className="mono text-[0.7rem] leading-snug text-white" role="status" aria-live="polite">
          {status}
        </p>
        <p className="text-[0.72rem] leading-snug text-[var(--scope-ink-2)]">
          Simulated target. Leakage model: Hamming weight of the first-round S-box output, plus noise.
        </p>
      </div>
    </div>
  );
}
