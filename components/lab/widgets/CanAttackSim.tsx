'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArbitrationView } from './can/ArbitrationView';
import { BusStrip, type StripApi, type StripSegment } from './can/BusStrip';
import { CanSim, ID_RPM, previewContest, SLOWDOWN, TICKS_PER_SECOND, type Contest, type ToolMode } from './can/engine';
import { EcuAPanel, EcuBPanel, ToolPanel } from './can/Panels';
import { SnifferLog } from './can/SnifferLog';
import { btn } from './can/ui';

/** Wall-clock time per arbitration bit in the stepper's playback. */
const ARB_STEP_MS = 420;
const ARB_HOLD_MS = 1800;
/** React re-renders at most this often; the bus strip animates every frame regardless. */
const RENDER_MS = 80;

type ArbState = { contest: Contest; preview: boolean; cursor: number; playing: boolean; follow: boolean; acc: number; holdUntil: number };

const MODE_STATUS: Record<ToolMode, string> = {
  sniff: 'Tool mode 1, sniffing. Listening only.',
  dos: 'Tool mode 2, denial of service. Flooding ID 0x001.',
  inject: 'Tool mode 3, injection. Enter an rpm value and send.',
};

function toStrip(sim: CanSim): StripSegment | null {
  const seg = sim.bus ?? sim.lastSeg;
  if (!seg) return null;
  return {
    key: String(seg.start),
    kind: seg.kind,
    txers: seg.kind === 'frame' ? seg.txers : ['A', 'T'],
    id: seg.frame.id,
    data: seg.frame.data,
    bits: seg.frame.bits,
    spoofed: seg.kind === 'frame' && seg.frame.id === ID_RPM && !seg.txers.includes('A'),
  };
}

export default function CanAttackSim() {
  const simRef = useRef<CanSim | null>(null);
  if (!simRef.current) simRef.current = new CanSim();
  const sim = simRef.current;

  const rootRef = useRef<HTMLDivElement>(null);
  const stripApi = useRef<StripApi>(null);
  const [, setRender] = useState(0);
  const bump = useCallback(() => setRender((r) => (r + 1) % 1e9), []);
  const [width, setWidth] = useState(1000);
  const [reduced, setReduced] = useState(false);
  const [status, setStatus] = useState('');
  const [onScreen, setOnScreen] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const arb = useRef<ArbState>({ contest: previewContest(), preview: true, cursor: 0, playing: true, follow: true, acc: 0, holdUntil: 0 });

  // Container width drives the layout, so the widget fits whatever column it is mounted in.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => setReduced(mq.matches);
    onMq();
    mq.addEventListener('change', onMq);
    const onVis = () => setTabVisible(!document.hidden);
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener('change', onMq);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Reduced motion: show the arbitration fully, no autoplay.
  useEffect(() => {
    if (reduced && arb.current.preview) {
      arb.current.playing = false;
      arb.current.cursor = arb.current.contest.columns.length;
      bump();
    }
  }, [reduced, bump]);

  const running = onScreen && tabVisible;

  // The one animation loop: advance the bus, drive the strip, step the arbitration view.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    let lastRender = 0;
    let lastVersion = -1;
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const s = simRef.current!;
      acc += (dt * TICKS_PER_SECOND) / 1000;
      const n = Math.floor(acc);
      acc -= n;
      s.step(n);
      stripApi.current?.setProgress(s.progress(acc), !!s.bus);

      let dirty = false;
      const A = arb.current;
      const newer = s.lastContest && s.lastContest.seq !== A.contest.seq ? s.lastContest : null;
      const load = (c: Contest) => {
        A.contest = c;
        A.preview = false;
        A.cursor = reduced ? c.columns.length : 0;
        A.acc = 0;
        dirty = true;
      };
      if (A.follow && newer) {
        // The first live contest replaces the example at once. Under reduced motion
        // newer contests replace the shown one fully revealed, without playback.
        if (A.preview || (reduced && !A.playing)) load(newer);
      }
      if (A.playing) {
        A.acc += dt;
        while (A.acc >= ARB_STEP_MS) {
          A.acc -= ARB_STEP_MS;
          if (A.cursor < A.contest.columns.length) {
            A.cursor++;
            if (A.cursor === A.contest.columns.length) A.holdUntil = now + ARB_HOLD_MS;
            dirty = true;
          } else if (A.follow && s.lastContest && s.lastContest.seq !== A.contest.seq && now >= A.holdUntil) {
            load(s.lastContest);
            A.cursor = 0;
          }
        }
      }

      if ((dirty || s.version !== lastVersion) && now - lastRender > RENDER_MS) {
        lastVersion = s.version;
        lastRender = now;
        bump();
      } else if (now - lastRender > 250) {
        lastRender = now;
        bump();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, reduced, bump]);

  const onMode = (m: ToolMode) => {
    if (m === sim.tool.mode) return;
    sim.setMode(m);
    setStatus(MODE_STATUS[m]);
    bump();
  };
  const onInject = (v: number) => {
    if (sim.inject(v)) setStatus(`Queued 0x001 then 0x012 rpm=${v}.`);
    bump();
  };
  const onRepeat = (v: boolean) => {
    sim.setRepeat(v);
    if (v && sim.tool.queue.length === 0) sim.inject(sim.tool.injectValue);
    setStatus(v ? 'Injection repeats until stopped.' : 'Injection repeat off.');
    bump();
  };
  const onPot = (v: number) => {
    sim.setPot(v);
    bump();
  };
  const reset = () => {
    simRef.current = new CanSim();
    arb.current = { contest: previewContest(), preview: true, cursor: 0, playing: !reduced, follow: true, acc: 0, holdUntil: 0 };
    if (reduced) arb.current.cursor = arb.current.contest.columns.length;
    setStatus('Bus reset. Tool back in sniff mode.');
    bump();
  };

  const A = arb.current;
  const nCols = A.contest.columns.length;
  const arbStep = (d: number) => {
    A.playing = false;
    A.cursor = Math.max(0, Math.min(nCols, A.cursor + d));
    bump();
  };

  const wide = width >= 720;
  const split = width >= 860;
  const strip = toStrip(sim);
  const rxFlash = sim.b.lastRxAt >= 0 && sim.t - sim.b.lastRxAt < 40;
  const head = sim.log.length ? sim.log[sim.log.length - 1].seq : -1;
  const aStarved = !!sim.a.pending && sim.a.lostPending > 0;

  return (
    <div ref={rootRef} className="w-full text-[var(--scope-ink)] [color-scheme:dark]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--scope-grid)] px-3 py-2 text-[0.7rem] sm:px-4">
        <span className="flex items-center gap-2">
          <span className="led" data-on={running ? 'true' : 'false'} style={running ? { background: 'var(--ch-can)', boxShadow: '0 0 8px var(--ch-can)' } : undefined} aria-hidden="true" />
          <span className="mono">can0 500 kbps</span>
        </span>
        <span className="mono text-[var(--scope-ink-2)]">slowed down {SLOWDOWN.toLocaleString('en-US')}x</span>
        <span className="mono tnum hidden text-[var(--scope-ink-2)] sm:inline">load {Math.round(sim.load * 100).toString().padStart(2, ' ')}%</span>
        <span className="mono tnum hidden text-[var(--scope-ink-2)] sm:inline">t {(sim.t / TICKS_PER_SECOND).toFixed(1)} s</span>
        <button type="button" onClick={reset} className={btn + ' ml-auto'}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M5 1.5a3.5 3.5 0 1 1-3.3 2.3" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M0.6 1.6h3v3z" fill="currentColor" />
          </svg>
          reset
        </button>
      </div>

      <div className="space-y-3 p-3 sm:p-4">
        <BusStrip seg={strip} apiRef={stripApi} reduced={reduced} />

        <div className={wide ? 'grid grid-cols-3 gap-3' : 'grid grid-cols-1 gap-3'}>
          <EcuAPanel sim={sim} onPot={onPot} />
          <ToolPanel sim={sim} onMode={onMode} onInject={onInject} onRepeat={onRepeat} />
          <EcuBPanel sim={sim} rxFlash={rxFlash} />
        </div>

        <p className="mono min-h-[1.2rem] text-[0.7rem]" style={{ color: aStarved ? 'var(--ch-uart)' : 'var(--scope-ink-2)' }}>
          {aStarved
            ? `ECU A lost arbitration ${sim.a.lostTotal} times. Its 0x012 frame has waited ${((sim.t - sim.a.pendingSince) / TICKS_PER_SECOND).toFixed(1)} s.`
            : sim.a.lostTotal
              ? `ECU A lost arbitration ${sim.a.lostTotal} times so far. Bus free, ECU A sending normally.`
              : 'ECU A has not lost arbitration yet.'}
        </p>

        <div className={split ? 'grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-3' : 'grid grid-cols-1 gap-3'}>
          <section aria-label="Bus log" className="min-w-0 rounded-[4px] border border-[var(--scope-grid)]">
            <header className="flex items-center gap-2 border-b border-[var(--scope-grid)] px-3 py-1.5">
              <span className="mono shrink-0 whitespace-nowrap text-[0.7rem]">candump can0</span>
              <span className="mono hidden text-[0.62rem] text-[var(--scope-ink-2)] xl:inline">tool node view, last {sim.cfg.logCap} frames</span>
              <span className="mono ml-auto flex items-center gap-1.5 text-[0.62rem] text-[var(--scope-ink-2)]">
                <span className="rounded-[2px] bg-[var(--ch-sig)] px-1 font-semibold text-black">SPOOFED</span> = 0x012 not from ECU A
              </span>
            </header>
            <SnifferLog entries={sim.log} head={head} perSecond={TICKS_PER_SECOND} compact={!wide} />
          </section>
          <section aria-label="Arbitration view" className="min-w-0 rounded-[4px] border border-[var(--scope-grid)]">
            <ArbitrationView
              contest={A.contest}
              preview={A.preview}
              cursor={A.cursor}
              playing={A.playing}
              follow={A.follow}
              timeLabel={`contest at t ${(A.contest.t / TICKS_PER_SECOND).toFixed(2)} s, ${sim.contests} so far`}
              onStep={arbStep}
              onSeek={(k) => {
                A.playing = false;
                A.cursor = k;
                bump();
              }}
              onPlay={() => {
                A.playing = !A.playing;
                if (A.playing && A.cursor >= nCols) A.cursor = 0;
                A.acc = 0;
                bump();
              }}
              onReplay={() => {
                A.cursor = 0;
                A.acc = 0;
                A.playing = true;
                bump();
              }}
              onFollow={(v) => {
                A.follow = v;
                bump();
              }}
            />
          </section>
        </div>

        <p className="text-[0.7rem] leading-snug text-[var(--scope-ink-2)]">
          Simulation of the bench setup: three Arduino Nano boards with MCP2515 + TJA1050 modules on one bus at 500 kbps, running sender.ino, reader.ino and
          tool.ino. Bits are slowed down {SLOWDOWN.toLocaleString('en-US')}x so they can be seen; the sketches&apos; delays run in real time.
        </p>
        <p role="status" aria-live="polite" className="sr-only">
          {status}
        </p>
      </div>
    </div>
  );
}
