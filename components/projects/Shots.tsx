'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GalleryImage } from '@/content/projects';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';

type Ctx = { images: GalleryImage[]; open: (i: number, from: HTMLElement) => void };
const ShotsCtx = createContext<Ctx | null>(null);

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const TILT = 5;

/** Holds every image on the page so the viewer can step through all of them. */
export function ShotsProvider({ images, children }: { images: GalleryImage[]; children: ReactNode }) {
  const [index, setIndex] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const open = useCallback((i: number, from: HTMLElement) => {
    opener.current = from;
    setIndex(i);
  }, []);

  const close = useCallback(() => {
    setIndex(null);
    const el = opener.current;
    opener.current = null;
    requestAnimationFrame(() => el?.focus({ preventScroll: true }));
  }, []);

  return (
    <ShotsCtx.Provider value={{ images, open }}>
      {children}
      {index !== null ? <Viewer images={images} index={index} setIndex={setIndex} close={close} /> : null}
    </ShotsCtx.Provider>
  );
}

/**
 * One image plate. Tilts toward a fine pointer; click or Enter opens it large.
 * Without JS it is a plain image.
 */
export function Shot({ index, eager, className }: { index: number; eager?: boolean; className?: string }) {
  const ctx = useContext(ShotsCtx);
  const img = ctx?.images[index];
  const inner = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  if (!ctx || !img) return null;

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = inner.current;
    if (!el) return;
    const { clientX, clientY } = e;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const r = el.getBoundingClientRect();
      const x = (clientX - r.left) / r.width - 0.5;
      const y = (clientY - r.top) / r.height - 0.5;
      el.style.transition = 'transform 120ms ease-out';
      el.style.transform = `perspective(1000px) rotateX(${(-y * 2 * TILT).toFixed(2)}deg) rotateY(${(x * 2 * TILT).toFixed(2)}deg) scale(1.01)`;
    });
  };
  const onLeave = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    const el = inner.current;
    if (!el) return;
    el.style.transition = `transform 600ms ${EASE}`;
    el.style.transform = '';
  };

  return (
    <button
      type="button"
      aria-label={`View larger: ${img.alt}`}
      onClick={(e) => ctx.open(index, e.currentTarget)}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn('group block w-full min-w-0 cursor-zoom-in rounded-[6px] text-left outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--signal)]', className)}
    >
      <span ref={inner} className="block will-change-transform">
        <span
          className={cn(
            'relative block overflow-hidden rounded-[6px] border border-rule bg-bg-2 shadow-[var(--shadow-1)] transition-[border-color] duration-200 group-hover:border-rule-strong',
            img.onWhite && 'on-white bg-white',
            img.plate === 'dark' && 'border-black/40 bg-[#050607]',
            img.kind === 'render' && 'dotgrid',
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.src}
            alt={img.alt}
            width={img.width}
            height={img.height}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className={cn('h-auto w-full', img.kind === 'render' && 'p-4')}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border border-rule-strong bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] text-ink opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            <Icon name="search" size={14} />
          </span>
        </span>
      </span>
    </button>
  );
}

function Viewer({
  images,
  index,
  setIndex,
  close,
}: {
  images: GalleryImage[];
  index: number;
  setIndex: (i: number) => void;
  close: () => void;
}) {
  const img = images[index];
  const many = images.length > 1;
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const step = useCallback((d: number) => setIndex((index + d + images.length) % images.length), [index, images.length, setIndex]);

  // Lock the page behind and keep its width steady while the scrollbar is gone.
  useEffect(() => {
    const { style } = document.body;
    const prev = { overflow: style.overflow, paddingRight: style.paddingRight };
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    style.overflow = 'hidden';
    if (gutter > 0) style.paddingRight = `${gutter}px`;
    closeBtn.current?.focus({ preventScroll: true });
    const raf = requestAnimationFrame(() => setShown(true));
    return () => {
      cancelAnimationFrame(raf);
      style.overflow = prev.overflow;
      style.paddingRight = prev.paddingRight;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (many && e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (many && e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key === 'Tab') {
        const f = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button') ?? []);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [close, many, step]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || !many) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  };

  const ctrl =
    'grid h-11 w-11 place-items-center rounded-full border border-rule-strong bg-[color-mix(in_srgb,var(--bg-2)_90%,transparent)] text-ink transition-[border-color,color,transform] duration-150 hover:border-signal hover:text-signal active:scale-[0.96] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--signal)]';

  return createPortal(
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={img.alt}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] p-4 backdrop-blur-[2px] transition-opacity duration-200 sm:p-10"
      style={{ opacity: shown ? 1 : 0, touchAction: 'pan-y' }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={img.src}
        src={img.src}
        alt={img.alt}
        width={img.width}
        height={img.height}
        className={cn(
          'pj-lb-img max-h-[calc(100dvh-7rem)] w-auto max-w-full rounded-[6px] border border-rule object-contain shadow-[var(--shadow-1)]',
          img.onWhite && 'bg-white',
          img.plate === 'dark' && 'bg-[#050607]',
          img.kind === 'render' && 'bg-bg-2 p-4',
        )}
        style={{ transform: shown ? 'none' : 'scale(0.97)', transition: `transform 260ms ${EASE}` }}
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-center justify-center gap-3 sm:bottom-6">
        {many ? (
          <button type="button" aria-label="Previous image" onClick={() => step(-1)} className={cn(ctrl, 'pointer-events-auto')}>
            <Icon name="arrow" className="rotate-180" />
          </button>
        ) : null}
        {many ? (
          <span className="mono tnum min-w-[4.5rem] text-center text-[0.75rem] text-ink-2" aria-live="polite">
            {String(index + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
          </span>
        ) : null}
        {many ? (
          <button type="button" aria-label="Next image" onClick={() => step(1)} className={cn(ctrl, 'pointer-events-auto')}>
            <Icon name="arrow" />
          </button>
        ) : null}
      </div>

      <button ref={closeBtn} type="button" aria-label="Close" onClick={close} className={cn(ctrl, 'absolute right-4 top-4 sm:right-6 sm:top-6')}>
        <Icon name="close" />
      </button>

      <style>{`@media (prefers-reduced-motion: no-preference){.pj-lb-img{animation:pj-lb-in 220ms ${EASE} both}}@keyframes pj-lb-in{from{opacity:0}}`}</style>
    </div>,
    document.body,
  );
}
