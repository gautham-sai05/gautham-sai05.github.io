'use client';

import { createElement, useEffect, useRef, type ElementType, type ReactNode, type CSSProperties } from 'react';
import { arm } from '@/components/scroll/reveal';

/**
 * Reveals its child when it enters the viewport, with a motion chosen from its
 * content (figures rise and settle, text fades up, its table rows tick in one
 * after another, its headings wipe in). Content is visible without JS and under
 * prefers-reduced-motion: only JS arms the hidden state (components/scroll/reveal.ts).
 */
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
    if (!el) return;
    return arm(el, 'auto', delay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createElement(as, { ref, 'data-rv': '', className, style, ...rest }, children);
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
