'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import s from './recognition.module.css';

const SCREWS: { pos: string; a: number }[] = [
  { pos: 'left-[9px] top-[9px]', a: 32 },
  { pos: 'right-[9px] top-[9px]', a: -58 },
  { pos: 'left-[9px] bottom-[9px]', a: 74 },
  { pos: 'right-[9px] bottom-[9px]', a: 12 },
];

const fine = () =>
  window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * An engraved plate screwed to the board. It tilts toward a fine pointer with
 * a highlight that follows it; a light streak crosses it once when it comes
 * into view, and again on a tap. Transform and opacity only.
 */
export function Plate({
  children,
  className,
  max = 6,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  delay?: number;
}) {
  const plate = useRef<HTMLDivElement>(null);
  const sheen = useRef<HTMLSpanElement>(null);
  const streak = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);

  const sweep = (d = 0) => {
    const el = streak.current;
    if (!el || still()) return;
    el.dataset.sweep = 'false';
    el.style.setProperty('--d', `${d}ms`);
    void el.offsetWidth; // restart the animation
    el.dataset.sweep = 'true';
  };

  useEffect(() => {
    const el = plate.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          sweep(delay);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -20% 0px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !fine()) return;
    const el = plate.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.dataset.active = 'true';
      el.style.transform = `rotateX(${(-y * 2 * max * 0.7).toFixed(2)}deg) rotateY(${(x * 2 * max).toFixed(2)}deg)`;
      if (sheen.current) sheen.current.style.transform = `translate3d(${(x * 95).toFixed(1)}%, ${(y * 95).toFixed(1)}%, 0)`;
    });
  };

  const onLeave = () => {
    const el = plate.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.dataset.active = 'false';
    el.style.transform = '';
  };

  return (
    <div className={cn(s.plateWrap, className)} onPointerMove={onMove} onPointerLeave={onLeave} onPointerDown={(e) => e.pointerType === 'touch' && sweep()}>
      <div ref={plate} className={s.plate} data-active="false">
        <span ref={sheen} className={s.sheen} aria-hidden="true" />
        <span ref={streak} className={s.streak} aria-hidden="true" />
        {SCREWS.map((sc) => (
          <span key={sc.pos} className={cn(s.screw, sc.pos)} style={{ ['--a' as string]: `${sc.a}deg` }} aria-hidden="true" />
        ))}
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}
