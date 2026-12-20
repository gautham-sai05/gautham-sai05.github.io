'use client';

import { TransitionLink as Link } from '@/components/fx/transition/TransitionLink';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Project } from '@/content/projects';
import { Icon } from '@/components/ui/Icon';
import { RfResults } from '@/components/work/RfResults';
import { PlayableBadge } from '@/components/work/badge/PlayableBadge';
import bs from '@/components/work/badge/PlayableBadge.module.css';
import { cn } from '@/lib/cn';

/**
 * The one way a build is shown: a framed stage that responds to the pointer
 * (tilt and a moving light), one play that is specific to the build, and the
 * same text block under it. All five builds use this.
 */
type Spot = { x: number; y: number; name: string; value: string };

const spots: Record<string, Spot[]> = {
  'compatriot-v3': [
    { x: 48, y: 20, name: 'ESP32-C6', value: '' },
    { x: 43, y: 47, name: 'STM32F103', value: '' },
    { x: 20, y: 27, name: 'Ethernet', value: '' },
  ],
  'smart-anti-tremor-glove': [
    { x: 51, y: 46, name: 'IMU', value: '' },
    { x: 60, y: 72, name: 'Bluetooth', value: '' },
    { x: 35, y: 11, name: 'Vibration motor', value: '' },
  ],
  front: [
    { x: 48, y: 9, name: 'LoRa antenna', value: '' },
  ],
  back: [
    { x: 50, y: 28, name: 'LoRa module', value: '' },
    { x: 74, y: 62, name: 'ESP32-S3', value: '' },
  ],
};

// Fingertip motor positions on the glove render, % of the image.
const motors = [
  [14.8, 45.5],
  [25.2, 16.9],
  [34.9, 10.6],
  [45.8, 10.1],
  [58.1, 13.8],
];

// [pointer wording, touch wording]
const cues: Record<string, [string, string]> = {
  'compatriot-v3': ['Point at the parts', 'Tap the parts'],
  'vanguard-badge': ['Play it, x-ray it, then turn it over', 'Play it, x-ray it, then turn it over'],
  'can-bus-security-toolkit': ['Switch captures', 'Switch captures'],
  'rf-fingerprinting': ['Hover to rerun the test', 'Tap to rerun the test'],
  'smart-anti-tremor-glove': ['Hover to run the motors', 'Tap to run the motors'],
};

export function Stage({ p, index, total }: { p: Project; index: number; total: number }) {
  const tilt = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // A playable badge holds still under the pointer and while it has focus.
    if ((e.target as HTMLElement).closest('[data-vgctl], .vg-screen') || document.activeElement?.closest('[data-vgctl]')) return onLeave();
    const el = tilt.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
      el.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
      el.style.setProperty('--gx', `${x * 100}%`);
      el.style.setProperty('--gy', `${y * 100}%`);
      el.dataset.active = '';
    });
  };
  // Touch has no hover: a tap wakes the stage for a moment instead.
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    const el = tilt.current;
    if (!el) return;
    el.dataset.active = '';
    window.clearTimeout(Number(el.dataset.t ?? 0));
    el.dataset.t = String(window.setTimeout(() => delete el.dataset.active, 1600));
  };
  const onLeave = () => {
    const el = tilt.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--rx', '0deg');
    delete el.dataset.active;
  };

  return (
    <article className="stage-card" aria-labelledby={`st-${p.slug}`}>
      <div className="stage-wrap pass-3d">
        <div ref={tilt} className="stage" onPointerMove={onMove} onPointerDown={onDown} onPointerLeave={onLeave}>
          <Play p={p} />
          <span className="stage-light" aria-hidden="true" />
          <span className="stage-n mono" aria-hidden="true">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>
      </div>
      <div className="stage-text">
        <p className="cue">
          <span className="probe" data-live="" aria-hidden="true" />
          <span className="cue-fine">{cues[p.slug][0]}</span>
          <span className="cue-touch">{cues[p.slug][1]}</span>
        </p>
        <p className="mono mt-3 text-[0.75rem] text-ink-3">
          {p.year}
          {p.role ? <> / {p.role}</> : null}
        </p>
        <h3 id={`st-${p.slug}`} className="h3-title mt-3" data-vt="title">
          <Link href={`/projects/${p.slug}/`} className="transition-colors duration-200 hover:text-signal">
            {p.title}
          </Link>
        </h3>
        <p className="mt-3 max-w-[44ch] text-[1.0625rem] leading-snug text-ink-2">{p.kind}</p>
        <Link
          href={`/projects/${p.slug}/`}
          className="group/more mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-ink transition-colors duration-200 hover:text-signal"
        >
          Build notes
          <span className="sr-only">: {p.title}</span>
          <Icon name="arrow" className="transition-transform duration-200 group-hover/more:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}

function Play({ p }: { p: Project }) {
  switch (p.slug) {
    case 'vanguard-badge':
      return <XrayPlay />;
    case 'can-bus-security-toolkit':
      return <CapturePlay p={p} />;
    case 'rf-fingerprinting':
      return <ResultsPlay />;
    case 'smart-anti-tremor-glove':
      return <GlovePlay p={p} />;
    default:
      return <HotspotPlay p={p} />;
  }
}

function Img({
  src,
  alt,
  w,
  h,
  className,
  style,
}: {
  src: string;
  alt: string;
  w: number;
  h: number;
  className?: string;
  style?: CSSProperties;
}) {
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt={alt}
      width={w}
      height={h}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn('select-none', className)}
      style={style}
    />
  );
}

function Dots({ list, active, onPick, onFire, hidden }: { list: Spot[]; active: number; onPick: (i: number) => void; onFire?: (i: number) => void; hidden?: boolean }) {
  return (
    <>
      {list.map((s, i) => (
        <button
          key={s.name}
          type="button"
          className="hot"
          data-on={active === i || undefined}
          data-side={s.x > 62 ? 'r' : s.x < 38 ? 'l' : undefined}
          style={{ left: `${s.x}%`, top: `${s.y}%`, visibility: hidden ? 'hidden' : undefined }}
          onMouseEnter={() => onPick(i)}
          onFocus={() => onPick(i)}
          onClick={() => (onPick(i), onFire?.(i))}
          aria-label={s.name}
        >
          <span className="hot-label" aria-hidden="true">
            {s.name}
          </span>
        </button>
      ))}
    </>
  );
}

function Box({ ratio, children }: { ratio: string; children: ReactNode }) {
  return (
    <div className="stage-fit">
      <div className="relative w-full" style={{ aspectRatio: ratio }}>
        {children}
      </div>
    </div>
  );
}

function HotspotPlay({ p }: { p: Project }) {
  const [on, setOn] = useState(0);
  const [fire, setFire] = useState<{ i: number; n: number } | null>(null);
  const c = p.cover!;
  return (
    <Box ratio={`${c.width} / ${c.height}`}>
      <Img src={c.src} alt={c.alt} w={c.width} h={c.height} className="absolute inset-0 h-full w-full object-contain" />
      {fire ? <Packet key={fire.n} to={spots[p.slug][fire.i]} /> : null}
      <Dots list={spots[p.slug] ?? []} active={on} onPick={setOn} onFire={p.slug === 'compatriot-v3' ? (i) => setFire((f) => ({ i, n: (f?.n ?? 0) + 1 })) : undefined} />
    </Box>
  );
}

/** Click a part: a frame leaves the STM32 and runs to it along the board. */
function Packet({ to }: { to: Spot }) {
  if (typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const from = { x: 43, y: 47 };
  const d = `M${from.x} ${from.y} L${(from.x + to.x) / 2} ${from.y} L${to.x} ${to.y}`;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <path d={d} fill="none" stroke="var(--signal)" strokeWidth="1" strokeDasharray="4 3" opacity="0.8" vectorEffect="non-scaling-stroke" />
      <rect x="-1.4" y="-1" width="2.8" height="2" rx="0.4" fill="var(--signal)">
        <animateMotion dur="0.7s" fill="freeze" calcMode="spline" keyTimes="0;1" keyPoints="0;1" keySplines="0.23 1 0.32 1" path={d} />
      </rect>
    </svg>
  );
}

function GlovePlay({ p }: { p: Project }) {
  const [on, setOn] = useState(0);
  const c = p.cover!;
  return (
    <Box ratio={`${c.width} / ${c.height}`}>
      <Img src={c.src} alt={c.alt} w={c.width} h={c.height} className="absolute inset-0 h-full w-full object-contain" />
      {motors.map(([x, y], i) => (
        <span key={i} className="motor" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 70}ms` }} aria-hidden="true" />
      ))}
      <Dots list={spots[p.slug]} active={on} onPick={setOn} />
    </Box>
  );
}

function ResultsPlay() {
  const [run, setRun] = useState(0);
  return (
    <div className="stage-fit" onMouseEnter={() => setRun((r) => r + 1)} onClick={() => setRun((r) => r + 1)}>
      <div className="relative w-full max-w-[30rem]">
        <RfResults replay={run} />
      </div>
    </div>
  );
}

function CapturePlay({ p }: { p: Project }) {
  const pick = ['circuit', 'signal', 'sniffer', 'dos'];
  const all = [p.cover!, ...(p.gallery ?? [])];
  const shots = pick.map((k) => all.find((g) => g.src.includes(`/${k}.`))!).filter(Boolean);
  const names = ['Circuit', 'Bus', 'Sniffer', 'DoS'];
  const [i, setI] = useState(0);
  return (
    <div className="stage-fit flex-col gap-4">
      <div className="term relative aspect-[16/10] w-full">
        <span className="term-bar mono" aria-hidden="true">
          <span>{['wiring', 'logic analyser', 'serial: sniffer', 'serial: dos'][i]}</span>
        </span>
        <div className="relative flex-1">
          {shots.map((s, k) => (
            <Img
              key={s.src}
              src={s.src}
              alt={s.alt}
              w={s.width}
              h={s.height}
              className="capture-shot absolute inset-0 h-full w-full object-contain"
              style={{ opacity: k === i ? 1 : 0, filter: k === i ? 'none' : 'blur(2px)' }}
            />
          ))}
        </div>
      </div>
      <div className="seg" role="group" aria-label="Capture">
        {shots.map((s, k) => (
          <button key={s.src} type="button" aria-pressed={k === i} onClick={() => setI(k)}>
            {names[k]}
          </button>
        ))}
      </div>
    </div>
  );
}

function XrayPlay() {
  const [back, setBack] = useState(false);
  const [xray, setXray] = useState(false);
  const [play, setPlay] = useState(false);
  const [on, setOn] = useState(0);
  const [wob, setWob] = useState(0);
  const [full, setFull] = useState(false);
  const copper = useRef<HTMLDivElement>(null);
  const box = useRef<DOMRect | null>(null);
  const raf = useRef(0);
  const hold = useRef(0);
  const lensOn = xray && !back;

  // X-ray lens: the rect is read once per enter/press, each move only writes two vars.
  const measure = () => {
    box.current = copper.current?.getBoundingClientRect() ?? null;
  };
  const aim = (e: React.PointerEvent) => {
    const el = copper.current;
    if (!lensOn || !el) return;
    if (!box.current) measure();
    const r = box.current!;
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    window.clearTimeout(hold.current);
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty('--mx', `${x}px`);
      el.style.setProperty('--my', `${y}px`);
      el.dataset.lens = '';
    });
  };
  const drop = (e: React.PointerEvent) => {
    const el = copper.current;
    box.current = null;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    window.clearTimeout(hold.current);
    if (e.pointerType === 'mouse') delete el.dataset.lens;
    else hold.current = window.setTimeout(() => delete el.dataset.lens, 1500);
  };
  useEffect(() => {
    const el = copper.current;
    if (!lensOn && el) delete el.dataset.lens;
    return () => {
      cancelAnimationFrame(raf.current);
      window.clearTimeout(hold.current);
    };
  }, [lensOn]);

  return (
    <div className="stage-fit flex-col gap-3">
      <div
        className="xr-persp w-[min(100%,26rem)]"
        style={{ touchAction: lensOn ? 'none' : undefined }}
        onPointerEnter={lensOn ? measure : undefined}
        onPointerDown={lensOn ? (e) => (measure(), aim(e)) : undefined}
        onPointerMove={lensOn ? aim : undefined}
        onPointerLeave={lensOn ? drop : undefined}
        onPointerUp={lensOn ? (e) => e.pointerType !== 'mouse' && drop(e) : undefined}
        onPointerCancel={lensOn ? drop : undefined}
      >
        <div className="xr-card" data-back={back || undefined}>
          <div className="xr-face" data-wob={wob ? (wob % 2 ? 'a' : 'b') : undefined} onPointerDown={() => !lensOn && setWob((w) => w + 1)}>
            <Img
              src="/images/vanguard-badge/cutout.webp"
              alt="Vanguard badge, front: black PCB shaped like a fighter craft, with a colour display, a spring antenna, a red joystick and buttons"
              w={1155}
              h={1144}
              className="absolute inset-0 h-full w-full object-contain"
            />
            <PlayableBadge off={back || xray} open={play} onOpen={() => setPlay(true)} onClose={() => setPlay(false)} />
            <div ref={copper} className={cn('xr-copper', bs.copper)} data-on={lensOn || undefined} data-full={(lensOn && full) || undefined} aria-hidden="true">
              <Img src="/images/vanguard-badge/xray-bcu.webp" alt="" w={1400} h={1340} className="h-full w-full" />
            </div>
            <Dots list={spots.front} active={back ? -1 : on} onPick={setOn} hidden={back} />
          </div>
          <div className="xr-face xr-back">
            <Img
              src="/images/vanguard-badge/back-cutout.webp"
              alt="Vanguard badge, back: the LoRa module under the antenna, a cylindrical battery cell down the middle and the ESP32-S3 module on the right"
              w={916}
              h={1045}
              className="absolute inset-0 h-full w-full object-contain"
            />
            <Dots list={spots.back} active={back ? on % 2 : -1} onPick={setOn} hidden={!back} />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" className="btn-line" onClick={() => setBack((b) => !b)}>
          <span className="xr-ic" aria-hidden="true" />
          {back ? 'Show the front' : 'Turn it over'}
        </button>
        <button type="button" className="btn-line" onClick={() => (setBack(false), setXray(false), setPlay(true))}>
          Play
        </button>
        <button type="button" className={cn('mono', bs.xrayBtn)} aria-pressed={xray}
          disabled={back}
          onClick={() => setXray((x) => !x)}
          onFocus={(e) => setFull(e.currentTarget.matches(':focus-visible') || matchMedia('(prefers-reduced-motion: reduce)').matches)}
          onBlur={() => setFull(false)}
        >
          x-ray
        </button>
      </div>
    </div>
  );
}
