'use client';

import { createElement, useEffect, useRef, type ElementType, type ReactNode, type CSSProperties } from 'react';

/**
 * Reveals its child when it enters the viewport. Content is visible without JS
 * and under prefers-reduced-motion (the hidden state only applies to html.js
 * with motion allowed, see globals.css).
 */
let observer: IntersectionObserver | null = null;
function getObserver() {
  if (observer || typeof window === 'undefined') return observer;
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          (e.target as HTMLElement).dataset.shown = 'true';
          observer?.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  return observer;
}

type Props = {
  as?: ElementType;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  [key: string]: unknown;
};

export function Reveal({ as = 'div', delay = 0, className, style, children, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    const io = getObserver();
    if (!el || !io) return;
    io.observe(el);
    return () => io.unobserve(el);
  }, []);
  return createElement(
    as,
    {
      ref,
      'data-reveal': '',
      className,
      style: { ...style, ['--reveal-delay' as string]: `${delay}ms` },
      ...rest,
    },
    children,
  );
}

/** Fires a callback once when the element is on screen. Shared helper for counters and figures. */
export function useInView<T extends HTMLElement>(cb: () => void, margin = '0px') {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          cb();
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

/** Toggles a boolean while the element is on screen. Use it to pause off-screen animation. */
export function useOnScreen<T extends HTMLElement>(onChange: (visible: boolean) => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => onChange(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}
