'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Project } from '@/content/projects';
import { Icon } from '@/components/ui/Icon';
import { RfResults } from '@/components/work/RfResults';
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
    { x: 51, y: 64, name: 'Display', value: '' },
    { x: 13, y: 78, name: 'Joystick', value: '' },
  ],
  back: [
    { x: 50, y: 25, name: 'LoRa module', value: '' },
    { x: 72, y: 58, name: 'ESP32-S3', value: '' },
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
  'vanguard-badge': ['Point at it to x-ray, then turn it over', 'Tap the parts, then turn it over'],
  'can-bus-security-toolkit': ['Switch captures', 'Switch captures'],
  'rf-fingerprinting': ['Hover to rerun the test', 'Tap to rerun the test'],
  'smart-anti-tremor-glove': ['Hover to run the motors', 'Tap to run the motors'],
};

export function Stage({ p, index, total }: { p: Project; index: number; total: number }) {
  const tilt = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
        <h3 id={`st-${p.slug}`} className="h3-title mt-3">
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
  const pick = ['signal', 'sniffer', 'dos'];
  const all = [p.cover!, ...(p.gallery ?? [])];
  const shots = pick.map((k) => all.find((g) => g.src.includes(`/${k}.`))!).filter(Boolean);
  const names = ['Bus', 'Sniffer', 'DoS'];
  const [i, setI] = useState(0);
  return (
    <div className="stage-fit flex-col gap-4">
      <div className="term relative aspect-[16/10] w-full">
        <span className="term-bar mono" aria-hidden="true">
          <span>{['logic analyser', 'serial: sniffer', 'serial: dos'][i]}</span>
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

const screens = ['home-screen', 'main-menu', 'radio-chat', 'peerdrop', 'game-menu', 'music-player'];

/** The badge's display, alive: cycles the real UI captures with a short boot wipe. */
function BadgeScreen({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!seen || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % screens.length), 2400);
    return () => window.clearInterval(id);
  }, [seen, paused]);
  return (
    <div ref={ref} className="vg-screen" aria-hidden="true">
      {seen ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={`/images/vanguard-badge/ui/${screens[i]}.webp`} alt="" width={720} height={541} decoding="async" className="vg-boot" />
      ) : null}
    </div>
  );
}

function XrayPlay() {
  const face = useRef<HTMLDivElement>(null);
  const [back, setBack] = useState(false);
  const [lens, setLens] = useState(false);
  const [on, setOn] = useState(1);
  const [wob, setWob] = useState(0);

  const move = (e: React.PointerEvent) => {
    const f = face.current;
    if (!f || back) return;
    const r = f.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    f.style.setProperty('--lx', `${x}%`);
    f.style.setProperty('--ly', `${y}%`);
    f.style.setProperty('--xx', `${(x - 0.9) / 0.974}%`);
    f.style.setProperty('--xy', `${(y - 19.9) / 0.795}%`);
    if (!lens) setLens(true);
  };

  return (
    <div className="stage-fit flex-col gap-3">
      <div className="xr-persp w-[min(100%,26rem)]" onPointerMove={move} onPointerLeave={() => setLens(false)}>
        <div className="xr-card" data-back={back || undefined}>
          <div
            ref={face}
            className="xr-face"
            data-lens={lens || undefined}
            data-wob={wob ? (wob % 2 ? 'a' : 'b') : undefined}
            onPointerDown={() => setWob((w) => w + 1)}
          >
            <Img
              src="/images/vanguard-badge/cutout.webp"
              alt="Vanguard badge, front: black PCB shaped like a fighter craft, with a colour display, a spring antenna, a red joystick and buttons"
              w={1155}
              h={1144}
              className="absolute inset-0 h-full w-full object-contain"
            />
            <BadgeScreen paused={lens} />
            <div className="xr-copper" aria-hidden="true">
              <Img src="/images/vanguard-badge/xray-bcu.webp" alt="" w={1400} h={1340} className="h-full w-full" />
            </div>
            <span className="xr-tag mono" aria-hidden="true">
              x-ray: back copper
            </span>
            <Dots list={spots.front} active={back ? -1 : on} onPick={setOn} hidden={back} />
          </div>
          <div className="xr-face xr-back">
            <Img
              src="/images/vanguard-badge/back-cutout.webp"
              alt="Vanguard badge, back: the LoRa module under the antenna, a cylindrical battery cell down the middle and the ESP32-S3 module on the right"
              w={900}
              h={1051}
              className="absolute inset-0 h-full w-full object-contain"
            />
            <Dots list={spots.back} active={back ? on % 2 : -1} onPick={setOn} hidden={!back} />
          </div>
        </div>
      </div>
      <button type="button" className="btn-line" onClick={() => setBack((b) => !b)}>
        <span className="xr-ic" aria-hidden="true" />
        {back ? 'Show the front' : 'Turn it over'}
      </button>
    </div>
  );
}
