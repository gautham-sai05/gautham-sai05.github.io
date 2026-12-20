'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import styles from './Boot.module.css';

const FLAG = 'boot:v1';
const TOTAL_MS = 1400;

export const bootInlineScript = `(function(){try{var d=document.documentElement;if(sessionStorage.getItem('${FLAG}')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.setAttribute('data-boot','pending');setTimeout(function(){if(d.getAttribute('data-boot')==='pending')d.setAttribute('data-boot','expired')},3000)}catch(e){}})();`;

export const bootCriticalCss = `html[data-boot=pending] body{visibility:hidden}`;

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const RAILS: ReadonlyArray<{ name: string; value: string; delay: number }> = [
  { name: '5V0', value: '5.02', delay: 0 },
  { name: '3V3', value: '3.31', delay: 90 },
  { name: '1V8', value: '1.80', delay: 180 },
];

const LOG: ReadonlyArray<{ at: number; text: string; status: string }> = [
  { at: 380, text: 'pwr   rails 5V0 3V3 1V8 in range', status: 'ok' },
  { at: 560, text: 'clk   pll lock 160 MHz', status: 'ok' },
  { at: 740, text: 'flash crc32 0x9e3f41c7', status: 'ok' },
  { at: 900, text: 'boot  jump app @ 0x08004000', status: '' },
];

function markBooted(): void {
  const d = document.documentElement;
  d.removeAttribute('data-boot');
  d.dataset.booted = '1';
  window.dispatchEvent(new CustomEvent('boot:done'));
}

function wavePath(): string {
  const period = 12;
  const cycles = 60;
  let p = 'M0 12';
  for (let i = 0; i < cycles; i++) {
    const x = i * period;
    p += ` L${x} 2 L${x + period / 2} 2 L${x + period / 2} 12 L${x + period} 12`;
  }
  return p;
}

const WAVE = wavePath();

export default function BootSequence(): ReactElement | null {
  const [state, setState] = useState<'off' | 'on' | 'done'>('off');
  const decided = useRef(false);
  const finished = useRef(false);

  const finish = useCallback((): void => {
    if (finished.current) return;
    finished.current = true;
    document.documentElement.style.removeProperty('overflow');
    setState('done');
    markBooted();
  }, []);

  useIsoLayoutEffect(() => {
    if (decided.current) return;
    decided.current = true;
    const d = document.documentElement;
    let show = d.getAttribute('data-boot') === 'pending';
    try {
      if (sessionStorage.getItem(FLAG)) show = false;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) show = false;
      sessionStorage.setItem(FLAG, '1');
    } catch {
      show = false;
    }
    if (!show) {
      finished.current = true;
      markBooted();
      return;
    }
    d.style.overflow = 'hidden';
    setState('on');
  }, []);

  useIsoLayoutEffect(() => {
    if (state !== 'on') return;
    document.documentElement.removeAttribute('data-boot');
    const timer = window.setTimeout(finish, TOTAL_MS);
    const skip = (): void => finish();
    const opts: AddEventListenerOptions = { passive: true, capture: true };
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;
    events.forEach((e) => window.addEventListener(e, skip, opts));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, skip, opts));
    };
  }, [state, finish]);

  useEffect(() => {
    if (state !== 'done') return;
    const t = window.setTimeout(() => setState('off'), 60);
    return () => window.clearTimeout(t);
  }, [state]);

  useEffect(
    () => () => {
      if (!finished.current && decided.current) {
        document.documentElement.style.removeProperty('overflow');
        document.documentElement.removeAttribute('data-boot');
      }
    },
    [],
  );

  if (state === 'off') return null;

  return (
    <div
      className={state === 'done' ? `${styles.overlay} ${styles.done}` : styles.overlay}
      aria-hidden="true"
    >
      <div className={styles.panel}>
        <div className={styles.rails}>
          {RAILS.map((r) => (
            <div className={styles.rail} key={r.name}>
              <span>{r.name}</span>
              <span className={styles.railTrack}>
                <span
                  className={styles.railBar}
                  style={{ animationDelay: `${r.delay}ms` } as CSSProperties}
                />
              </span>
              <span
                className={styles.railVal}
                style={{ animationDelay: `${r.delay + 380}ms` } as CSSProperties}
              >
                {r.value}
              </span>
            </div>
          ))}
        </div>
        <div className={styles.clock}>
          <span>CLK</span>
          <span className={styles.clockWin}>
            <svg
              className={styles.clockWave}
              viewBox="0 0 720 14"
              preserveAspectRatio="none"
              focusable="false"
            >
              <path
                d={WAVE}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </span>
        </div>
        <ul className={styles.log}>
          {LOG.map((l) => (
            <li
              className={styles.line}
              key={l.text}
              style={{ animationDelay: `${l.at}ms` } as CSSProperties}
            >
              {l.text}
              {l.status ? <span className={styles.ok}> [{l.status}]</span> : null}
            </li>
          ))}
        </ul>
      </div>
      <span className={styles.sweep} />
    </div>
  );
}
