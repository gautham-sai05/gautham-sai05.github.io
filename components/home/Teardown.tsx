'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@/components/ui/Icon';

/**
 * Vanguard, pinned. Scrolling turns the real badge over: front photo, then the
 * back. On the front, the pointer is an x-ray lens that shows the back copper
 * layer (B.Cu, exported from the KiCad board file) through the board.
 * Without JS or with reduced motion there is no pin: the front shows with its
 * callouts, and a button turns the badge over.
 */

type Spot = { id: string; face: 'front' | 'back'; x: number; y: number; name: string; value: string };

// Positions are % of the face box, measured on the photos.
const spots: Spot[] = [
  { id: 'ant', face: 'front', x: 48, y: 9, name: 'Radio', value: 'LoRa 433 MHz' },
  { id: 'tft', face: 'front', x: 51, y: 64, name: 'Display', value: '320×240 TFT, ST7789' },
  { id: 'joy', face: 'front', x: 13, y: 78, name: 'Joystick', value: 'Navigate' },
  { id: 'btn', face: 'front', x: 85, y: 77, name: 'Buttons', value: '5 buttons' },
  { id: 'lora', face: 'back', x: 50, y: 28, name: 'LoRa module', value: 'LLCC68' },
  { id: 'esp', face: 'back', x: 73, y: 63, name: 'MCU', value: 'ESP32-S3-WROOM-1, 16 MB flash' },
];

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function Teardown() {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const [back, setBack] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState<string>('tft');
  const [lens, setLens] = useState(false);
  const hovering = useRef(false);

  // Pin only when motion is welcome and the scene has room.
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPinned(!mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Scroll drives the turn. Writes CSS variables only; React re-renders when the face changes.
  useEffect(() => {
    const el = root.current;
    const c = card.current;
    if (!el || !c || !pinned) return;
    let raf = 0;
    let on = false;
    let lastBack = false;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const range = r.height - innerHeight;
      const p = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
      const turn = ease((p - 0.42) / 0.3);
      // Before the turn, an x-ray scan sweeps the board unless the pointer is driving the lens.
      const f = face.current;
      if (f && !hovering.current) {
        const sp = (p - 0.04) / 0.34;
        const scanning = sp > 0 && sp < 1;
        f.toggleAttribute('data-lens', scanning);
        if (scanning) {
          const x = 12 + sp * 76;
          const y = 62 + Math.sin(sp * Math.PI * 2) * 18;
          f.style.setProperty('--lx', `${x}%`);
          f.style.setProperty('--ly', `${y}%`);
          f.style.setProperty('--xx', `${(x - 0.9) / 0.974}%`);
          f.style.setProperty('--xy', `${(y - 19.9) / 0.795}%`);
        }
      }
      c.style.setProperty('--turn', `${turn * 180}deg`);
      el.style.setProperty('--p', p.toFixed(3));
      const isBack = turn > 0.5;
      if (isBack !== lastBack) {
        lastBack = isBack;
        setBack(isBack);
        setActive(isBack ? 'esp' : 'tft');
      }
    };
    const onScroll = () => {
      if (on && !raf) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) onScroll();
    });
    io.observe(el);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    tick();
    return () => {
      io.disconnect();
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pinned]);

  // Pointer: tilt the card, move the lens.
  const onMove = (e: React.PointerEvent) => {
    const c = card.current;
    const f = face.current;
    if (!c || !f) return;
    const r = c.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    c.style.setProperty('--rx', `${(0.5 - ny) * 10}deg`);
    c.style.setProperty('--ry', `${(nx - 0.5) * 14}deg`);
    f.style.setProperty('--lx', `${nx * 100}%`);
    f.style.setProperty('--ly', `${ny * 100}%`);
    f.style.setProperty('--xx', `${(nx * 100 - 0.9) / 0.974}%`);
    f.style.setProperty('--xy', `${(ny * 100 - 19.9) / 0.795}%`);
    if (e.pointerType === 'mouse') {
      hovering.current = true;
      setLens(true);
    }
  };
  const onLeave = () => {
    card.current?.style.setProperty('--rx', '0deg');
    card.current?.style.setProperty('--ry', '0deg');
    hovering.current = false;
    setLens(false);
  };

  const flip = () => {
    const el = root.current;
    if (pinned && el) {
      // Jump the scroll to the other side of the turn.
      const r = el.getBoundingClientRect();
      const range = r.height - innerHeight;
      const top = scrollY + r.top + range * (back ? 0.2 : 0.8);
      scrollTo({ top, behavior: 'smooth' });
      return;
    }
    card.current?.style.setProperty('--turn', back ? '0deg' : '180deg');
    setBack(!back);
    setActive(back ? 'tft' : 'esp');
  };

  const shown = spots.filter((s) => s.face === (back ? 'back' : 'front'));
  const cur = spots.find((s) => s.id === active) ?? shown[0];

  return (
    <section
      ref={root}
      id="vanguard"
      aria-labelledby="vanguard-title"
      className="td relative bg-[var(--scope-bg)] text-[var(--scope-ink)]"
      data-pinned={pinned || undefined}
    >
      <div className="td-stage">
        <div className="td-grid shell">
          <div className="td-copy">
            <p className="mono text-[0.75rem] text-[var(--ch-uart)]">2026 / INCTF hardware badge</p>
            <h2 id="vanguard-title" className="display mt-3 text-[clamp(2.8rem,6.4vw,6.25rem)] text-white [overflow-wrap:normal]">
              Vanguard
            </h2>
            <p className="mt-4 max-w-[34ch] text-[clamp(1.05rem,1.4vw,1.25rem)] leading-snug text-[var(--scope-ink)]">
              The CTF badge I led for INCTF 2026. I did the PCB, the bring-up and the CTF firmware.
            </p>

            <ol className="td-spots mt-8" aria-label={back ? 'Parts on the back' : 'Parts on the front'}>
              {shown.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="td-row"
                    aria-pressed={cur?.id === s.id}
                    onClick={() => setActive(s.id)}
                    onMouseEnter={() => setActive(s.id)}
                    onFocus={() => setActive(s.id)}
                  >
                    <span className="mono text-[0.75rem] text-[var(--scope-ink-2)]">{s.name}</span>
                    <span className="text-[0.98rem] text-white">{s.value}</span>
                  </button>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={flip} className="td-btn">
                <span className="td-btn-ic" aria-hidden="true" />
                {back ? 'Show the front' : 'Turn it over'}
              </button>
              <Link href="/projects/vanguard-badge/" className="group/more inline-flex min-h-11 items-center gap-2 px-2 font-semibold text-white hover:text-[var(--ch-uart)]">
                Build notes
                <Icon name="arrow" className="transition-transform duration-200 group-hover/more:translate-x-1" />
              </Link>
            </div>
          </div>

          <div className="td-view">
            <div className="td-persp" onPointerMove={onMove} onPointerLeave={onLeave}>
              <div ref={card} className="td-card">
                {/* front */}
                <div ref={face} className="td-face" data-lens={lens ? '' : undefined}>
                  <img
                    src="/images/vanguard-badge/cutout.webp"
                    alt="Vanguard badge, front: black PCB shaped like a fighter craft, with a colour display, a spring antenna, a red joystick and buttons"
                    width={1155}
                    height={1144}
                    className="absolute inset-0 h-full w-full select-none object-contain"
                    draggable={false}
                    decoding="async"
                  />
                  <div className="td-xray" aria-hidden="true">
                    <img src="/images/vanguard-badge/xray-bcu.webp" alt="" draggable={false} decoding="async" loading="lazy" />
                  </div>
                  <span className="td-lens-tag mono" aria-hidden="true">x-ray / B.Cu</span>
                  {spots
                    .filter((s) => s.face === 'front')
                    .map((s) => (
                      <Dot key={s.id} s={s} on={!back && cur?.id === s.id} hidden={back} onPick={setActive} />
                    ))}
                </div>
                {/* back */}
                <div className="td-face td-back">
                  <img
                    src="/images/vanguard-badge/back-photo.webp"
                    alt="Vanguard badge, back: the LoRa module under the antenna, a cylindrical battery cell down the middle and the ESP32-S3 module on the right"
                    width={900}
                    height={1150}
                    className="td-back-img select-none"
                    draggable={false}
                    decoding="async"
                    loading="lazy"
                  />
                  {spots
                    .filter((s) => s.face === 'back')
                    .map((s) => (
                      <Dot key={s.id} s={s} on={back && cur?.id === s.id} hidden={!back} onPick={setActive} />
                    ))}
                </div>
              </div>
            </div>
            <p className="td-hint mono" aria-hidden="true">
              <span className="pointer-fine:inline hidden">{back ? 'Scroll back up to turn it again' : 'Move over the board: x-ray. Scroll: turn it over.'}</span>
              <span className="pointer-fine:hidden">{back ? 'The back' : 'Scroll to turn it over'}</span>
            </p>
          </div>
        </div>
        <div className="td-rail" aria-hidden="true">
          <span style={{ transform: 'scaleX(var(--p, 0))' } as CSSProperties} />
        </div>
      </div>
    </section>
  );
}

function Dot({ s, on, hidden, onPick }: { s: Spot; on: boolean; hidden: boolean; onPick: (id: string) => void }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      className="td-dot"
      data-on={on || undefined}
      data-side={s.x > 62 ? 'r' : s.x < 38 ? 'l' : undefined}
      style={{ left: `${s.x}%`, top: `${s.y}%`, visibility: hidden ? 'hidden' : undefined }}
      onMouseEnter={() => onPick(s.id)}
      onClick={() => onPick(s.id)}
    >
      <span className="td-dot-label">
        <b>{s.name}</b> {s.value}
      </span>
    </button>
  );
}
