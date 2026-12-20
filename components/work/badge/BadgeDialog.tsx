'use client';

import { useEffect, useRef, type KeyboardEvent, type MutableRefObject, type RefObject } from 'react';
import type { BadgeButton, BadgeEmulator } from './vanguardScreen';
import s from './BadgeDialog.module.css';
import ps from './PlayableBadge.module.css';

const keys: Record<string, BadgeButton> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'ok',
  ' ': 'ok',
  Backspace: 'back',
  s: 'start',
  S: 'start',
  p: 'pause',
  P: 'pause',
};

const dpad: { b: BadgeButton; label: string; area: string }[] = [
  { b: 'up', label: 'Up', area: 'u' },
  { b: 'left', label: 'Left', area: 'l' },
  { b: 'right', label: 'Right', area: 'r' },
  { b: 'down', label: 'Down', area: 'd' },
];
const face: { b: BadgeButton; label: string }[] = [
  { b: 'back', label: 'Back' },
  { b: 'ok', label: 'OK' },
  { b: 'start', label: 'Start' },
  { b: 'pause', label: 'Pause' },
];

export function BadgeDialog({
  open,
  onClose,
  canvas,
  home,
  emu,
  dots,
}: {
  open: boolean;
  onClose: () => void;
  canvas: MutableRefObject<HTMLCanvasElement | null>;
  home: RefObject<HTMLDivElement | null>;
  emu: MutableRefObject<BadgeEmulator | null>;
  dots: MutableRefObject<(HTMLSpanElement | null)[]>;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const held = useRef(new Set<BadgeButton>());

  const down = (b: BadgeButton) => {
    held.current.add(b);
    emu.current?.down(b);
  };
  const up = (b: BadgeButton) => {
    held.current.delete(b);
    emu.current?.up(b);
  };

  useEffect(() => {
    const d = dlg.current;
    const cv = canvas.current;
    if (!d || !open) return;
    const back = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = 'hidden';
    if (cv && slot.current) {
      cv.className = s.canvas;
      slot.current.appendChild(cv);
    }
    if (!d.open) d.showModal();
    // Start on the badge itself, not on Close, so Enter is OK.
    d.querySelector<HTMLElement>('[data-glass]')?.focus({ preventScroll: true });
    // Wheel inside the dialog must not reach the page or the work row.
    const stop = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    d.addEventListener('wheel', stop, { passive: false });
    const pending = held.current;
    return () => {
      d.removeEventListener('wheel', stop);
      pending.forEach((b) => emu.current?.up(b));
      pending.clear();
      if (cv && home.current) {
        cv.className = ps.canvas;
        home.current.appendChild(cv);
      }
      if (d.open) d.close();
      root.style.overflow = prev;
      back?.focus?.({ preventScroll: true });
    };
  }, [open, canvas, home, emu]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') return;
    e.stopPropagation();
    const b = keys[e.key];
    if (!b || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    e.preventDefault();
    if (e.repeat) {
      if (b !== 'up' && b !== 'down' && b !== 'left' && b !== 'right') return;
      up(b);
    }
    down(b);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    e.stopPropagation();
    const b = keys[e.key];
    if (b) up(b);
  };

  const pad = (b: BadgeButton, label: string, className: string, style?: React.CSSProperties) => (
    <button
      key={b}
      type="button"
      className={className}
      style={style}
      aria-label={label}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        down(b);
      }}
      onPointerUp={() => up(b)}
      onPointerCancel={() => up(b)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          down(b);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') up(b);
      }}
    >
      {className === s.dir ? <span className={s.arrow} data-d={b} aria-hidden="true" /> : <span className="mono">{label}</span>}
    </button>
  );

  return (
    <dialog
      ref={dlg}
      className={s.dialog}
      data-theme="dark"
      aria-label="Vanguard badge"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
    >
      {open ? (
        <div className={s.body}>
          <div className={s.top}>
            <span className={`mono ${s.title}`}>Vanguard</span>
            <span className={s.leds} aria-hidden="true">
              {Array.from({ length: 14 }, (_, k) => (
                <span
                  key={k}
                  ref={(d) => {
                    dots.current[k] = d;
                  }}
                  className={s.dot}
                  data-c={k < 4 ? 'r' : k < 8 ? 'g' : 'w'}
                />
              ))}
            </span>
            <button type="button" className={`mono ${s.close}`} onClick={onClose} aria-label="Close">
              Close
            </button>
          </div>
          <div className={s.main}>
            <div ref={slot} className={s.glass} data-glass="" tabIndex={-1} />
            <div className={s.controls} role="group" aria-label="Badge buttons">
              <div className={s.dpad}>{dpad.map((p) => pad(p.b, p.label, s.dir, { gridArea: p.area }))}</div>
              <div className={s.face}>{face.map((p) => pad(p.b, p.label, s.key))}</div>
            </div>
          </div>
          <p className={`mono ${s.legend}`}>Arrows move / Enter OK / Backspace back / S start / P pause / Esc close</p>
        </div>
      ) : null}
    </dialog>
  );
}
