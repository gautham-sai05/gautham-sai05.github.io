'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { BadgeDialog } from './BadgeDialog';
import type { BadgeButton, BadgeEmulator } from './vanguardScreen';
import s from './PlayableBadge.module.css';

/**
 * The Vanguard display runs the badge emulator from the Wired Village site.
 * The joystick, BACK and OK on the photo drive it; its LED states light the
 * SMD LEDs under the display.
 */

// The eight SMD LEDs either side of the display chip, % of cutout.webp.
const ledXY: [number, number][] = [
  [40.3, 78.2], [40.3, 80.2], [40.3, 82.3], [40.3, 84.4],
  [62.8, 78.2], [62.8, 80.2], [62.8, 82.3], [62.8, 84.4],
];
// Emulator LEDs 0-3 and 4-7 map straight on; 8-13 have no part in the photo
// and fold onto the same eight.
const ledSrc = [[0, 8], [1, 9], [2, 10], [3, 11], [4, 12], [5, 13], [6], [7]];

const J = { x: 13.4, y: 77.8 };
const pads: { b: BadgeButton; label: string; ring: [number, number]; style: CSSProperties }[] = [
  // Joystick: four targets around the cap that never overlap.
  { b: 'up', label: 'Up', ring: [J.x, J.y - 4.2], style: { left: `${J.x}%`, top: `${J.y}%`, transform: 'translate(-50%, calc(-100% - 22px))' } },
  { b: 'down', label: 'Down', ring: [J.x, J.y + 4.2], style: { left: `${J.x}%`, top: `${J.y}%`, transform: 'translate(-50%, 22px)' } },
  { b: 'left', label: 'Left', ring: [J.x - 4.2, J.y], style: { left: `${J.x}%`, top: `${J.y}%`, transform: 'translate(-100%, -50%)' } },
  { b: 'right', label: 'Right', ring: [J.x + 4.2, J.y], style: { left: `${J.x}%`, top: `${J.y}%`, transform: 'translate(0, -50%)' } },
  // BACK and OK sit close together; split their targets at the midpoint.
  { b: 'back', label: 'Back', ring: [81.4, 77.6], style: { left: '84.5%', top: '77.6%', transform: 'translate(-100%, -50%)' } },
  { b: 'ok', label: 'OK', ring: [87.6, 82.3], style: { left: '84.5%', top: '82.3%', transform: 'translate(0, -50%)' } },
];

const keys: Record<string, BadgeButton> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'ok',
  ' ': 'ok',
  Escape: 'back',
  Backspace: 'back',
};

export function PlayableBadge({ off, open, onOpen, onClose }: { off: boolean; open: boolean; onOpen: () => void; onClose: () => void }) {
  const screen = useRef<HTMLDivElement>(null);
  // One canvas, one emulator: the canvas element moves into the dialog while it is open.
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const leds = useRef<(HTMLSpanElement | null)[]>([]);
  const emu = useRef<BadgeEmulator | null>(null);
  const [touched, setTouched] = useState(false);
  const [flash, setFlash] = useState<{ b: BadgeButton; n: number } | null>(null);

  useEffect(() => {
    const el = screen.current;
    if (!el) return;
    const cv = document.createElement('canvas');
    cv.width = 320;
    cv.height = 240;
    cv.tabIndex = -1;
    cv.className = s.canvas;
    el.appendChild(cv);
    canvas.current = cv;
    let dead = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('./vanguardScreen').then(({ mount }) => {
        if (dead || !canvas.current) return;
        emu.current = mount(canvas.current, {
          sound: false,
          onLeds: (v) => {
            ledSrc.forEach((src, i) => {
              const d = leds.current[i];
              if (d) d.style.opacity = String(Math.max(...src.map((k) => v[k] ?? 0)));
            });
            v.forEach((x, k) => {
              const d = dots.current[k];
              if (d) d.style.opacity = String(0.15 + 0.85 * x);
            });
          },
        });
      });
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => {
      dead = true;
      io.disconnect();
      emu.current?.destroy();
      emu.current = null;
      cv.remove();
      canvas.current = null;
    };
  }, []);

  const down = (b: BadgeButton) => {
    setTouched(true);
    setFlash((f) => ({ b, n: (f?.n ?? 0) + 1 }));
    emu.current?.down(b);
  };
  const up = (b: BadgeButton) => emu.current?.up(b);

  const onKeyDown = (e: KeyboardEvent) => {
    const b = keys[e.key];
    if (!b || e.ctrlKey || e.metaKey || e.altKey) return;
    // A focused pad already turns Enter/Space into its own press.
    if ((e.target as HTMLElement).tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    e.preventDefault();
    if (e.repeat) {
      if (b === 'ok' || b === 'back') return;
      up(b);
    }
    down(b);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    const b = keys[e.key];
    if (b) up(b);
  };

  return (
    <>
      <div ref={screen} className="vg-screen" aria-hidden="true">
      </div>
      {ledXY.map(([x, y], i) => (
        <span
          key={i}
          ref={(d) => {
            leds.current[i] = d;
          }}
          className={s.led}
          style={{ left: `${x}%`, top: `${y}%` }}
          aria-hidden="true"
        />
      ))}
      <div
        role="application"
        aria-label="Vanguard badge emulator"
        tabIndex={off ? -1 : 0}
        inert={off}
        className={s.app}
        data-vgctl=""
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        style={{ visibility: off ? 'hidden' : undefined }}
      >
        {pads.map((p) => (
          <span
            key={`r${p.b}`}
            className={s.ring}
            data-hint={!touched || undefined}
            data-press={flash?.b === p.b ? flash.n % 2 : undefined}
            style={{ left: `${p.ring[0]}%`, top: `${p.ring[1]}%` }}
            aria-hidden="true"
          />
        ))}
        {pads.map((p) => (
          <button
            key={p.b}
            type="button"
            className={s.pad}
            style={p.style}
            aria-label={p.label}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              down(p.b);
            }}
            onPointerUp={() => up(p.b)}
            onPointerCancel={() => up(p.b)}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                e.preventDefault();
                down(p.b);
              }
            }}
            onKeyUp={(e) => {
              if (e.key === 'Enter' || e.key === ' ') up(p.b);
            }}
          />
        ))}
        <button type="button" className={s.open} aria-label="Play the badge full size" onPointerDown={(e) => e.stopPropagation()} onClick={onOpen} />
      </div>
      <BadgeDialog open={open} onClose={onClose} canvas={canvas} home={screen} emu={emu} dots={dots} />
    </>
  );
}
