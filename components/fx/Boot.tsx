'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { site } from '@/content/site';
import styles from './Boot.module.css';

const FLAG = 'boot:v2';
const RISE_AT = 200;
const STAGGER = 32;
const FLIP_AT = 1060;
const FLIP_MS = 650;
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const SAFETY_MS = 3000;

export const bootInlineScript = `(function(){try{var d=document.documentElement;if(sessionStorage.getItem('${FLAG}')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.setAttribute('data-boot','pending');setTimeout(function(){if(d.getAttribute('data-boot')==='pending')d.setAttribute('data-boot','expired')},3000)}catch(e){}})();`;

export const bootCriticalCss = `html[data-boot=pending] body{visibility:hidden}`;

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const COPIED: ReadonlyArray<string> = [
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'font-stretch',
  'font-variation-settings',
  'font-feature-settings',
  'font-kerning',
  'letter-spacing',
  'line-height',
  'text-transform',
  'word-spacing',
  'overflow-wrap',
];

type Phase = 'off' | 'measure' | 'run';

function heroName(): HTMLElement | null {
  const el = document.querySelector<HTMLElement>('[data-boot-name]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.bottom <= 0 || r.top >= window.innerHeight) return null;
  return el;
}

function markBooted(): void {
  const d = document.documentElement;
  if (d.getAttribute('data-boot') !== null) d.removeAttribute('data-boot');
  d.dataset.booted = '1';
  window.dispatchEvent(new CustomEvent('boot:done'));
}

export default function BootSequence(): ReactElement | null {
  const [phase, setPhase] = useState<Phase>('off');
  const decided = useRef(false);
  const finished = useRef(false);
  const target = useRef<HTMLElement | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const roleRef = useRef<HTMLParagraphElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const anims = useRef<Animation[]>([]);

  const restore = useCallback((): void => {
    const d = document.documentElement;
    d.style.removeProperty('overflow');
    target.current?.style.removeProperty('visibility');
    if (d.getAttribute('data-boot') === 'pending') d.removeAttribute('data-boot');
  }, []);

  const finish = useCallback((): void => {
    if (finished.current) return;
    finished.current = true;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    anims.current.forEach((a) => a.cancel());
    anims.current = [];
    restore();
    setPhase('off');
    markBooted();
  }, [restore]);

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
    d.dataset.bootIntro = '1';
    d.style.overflow = 'hidden';
    target.current = heroName();
    if (target.current) target.current.style.visibility = 'hidden';
    setPhase('measure');
  }, []);

  useIsoLayoutEffect(() => {
    if (phase !== 'measure') return;
    const name = nameRef.current;
    const text = textRef.current;
    const role = roleRef.current;
    if (!name || !text || !role) {
      finish();
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const hero = target.current;
    if (hero) {
      const cs = window.getComputedStyle(hero);
      COPIED.forEach((p) => name.style.setProperty(p, cs.getPropertyValue(p)));
      name.style.width = `${hero.getBoundingClientRect().width}px`;
    } else {
      name.style.fontSize = 'clamp(3.5rem, 10.6vw, 10.75rem)';
      name.style.width = `${vw * 0.92}px`;
    }
    const tw = text.offsetWidth;
    const th = text.offsetHeight;
    const s = Math.min(1, (vw * 0.88) / tw);
    const x = (vw - tw * s) / 2 - text.offsetLeft * s;
    const y = (vh - th * s) / 2 - 18;
    name.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    const rw = role.offsetWidth;
    role.style.transform = `translate(${Math.max(12, (vw - rw) / 2)}px, ${y + th * s + 20}px)`;
    document.documentElement.removeAttribute('data-boot');
    setPhase('run');
  }, [phase, finish]);

  useEffect(() => {
    if (phase !== 'run') return;
    const name = nameRef.current;
    const role = roleRef.current;
    const bg = bgRef.current;
    const overlay = overlayRef.current;
    if (!name || !role || !bg || !overlay) return;

    const flip = (): void => {
      const t = target.current;
      const inner = t?.querySelector<HTMLElement>('span[aria-hidden]');
      const text = textRef.current;
      const hero = t && inner && text && Math.abs(inner.offsetWidth - text.offsetWidth) < 2 ? t : null;
      if (!hero) target.current?.style.removeProperty('visibility');
      const opts: KeyframeAnimationOptions = { duration: FLIP_MS, easing: EASE, fill: 'forwards' };
      const from = name.style.transform;
      if (hero) {
        const r = hero.getBoundingClientRect();
        anims.current.push(
          name.animate([{ transform: from }, { transform: `translate(${r.left}px, ${r.top}px) scale(1)` }], opts),
        );
      } else {
        anims.current.push(name.animate([{ opacity: 1 }, { opacity: 0 }], { ...opts, duration: 420 }));
      }
      anims.current.push(
        role.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }),
        bg.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: FLIP_MS - 80,
          delay: 60,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          fill: 'forwards',
        }),
      );
      overlay.style.pointerEvents = 'none';
      timers.current.push(window.setTimeout(finish, FLIP_MS + 20));
    };

    timers.current.push(window.setTimeout(flip, FLIP_AT));
    timers.current.push(window.setTimeout(finish, SAFETY_MS));

    const skip = (): void => finish();
    const opts: AddEventListenerOptions = { passive: true, capture: true };
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;
    events.forEach((e) => window.addEventListener(e, skip, opts));
    return () => {
      events.forEach((e) => window.removeEventListener(e, skip, opts));
    };
  }, [phase, finish]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      if (decided.current && !finished.current) restore();
    },
    [restore],
  );

  if (phase === 'off') return null;

  const words = site.name.split(' ');
  let n = 0;
  return (
    <div ref={overlayRef} className={styles.overlay} aria-hidden="true">
      <div ref={bgRef} className={styles.bg} />
      <span className={styles.line} />
      <div ref={nameRef} className={phase === 'measure' ? `${styles.name} ${styles.measuring}` : styles.name}>
        <span ref={textRef} className={styles.text}>
          {words.map((w, wi) => (
            <span key={wi} className={styles.word}>
              {[...w].map((ch, li) => {
                const i = n++;
                return (
                  <span
                    key={li}
                    className={styles.letter}
                    style={{ animationDelay: `${RISE_AT + i * STAGGER}ms` } as CSSProperties}
                  >
                    {ch}
                  </span>
                );
              })}
              {wi < words.length - 1 ? <span className={styles.gap} /> : null}
            </span>
          ))}
        </span>
      </div>
      <p ref={roleRef} className={styles.role}>
        {site.role}
      </p>
    </div>
  );
}
