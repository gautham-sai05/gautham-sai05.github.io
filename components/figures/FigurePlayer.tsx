'use client';

import { useRef, type ReactNode } from 'react';
import { useOnScreen } from '@/components/ui/Reveal';

/** Pauses CSS animation inside it while off screen, to save the main thread and battery. */
export function FigurePlayer({ children, className }: { children: ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement | null>(null);
  const ref = useOnScreen<HTMLDivElement>((v) => {
    if (el.current) el.current.dataset.play = String(v);
  });
  return (
    <div
      ref={(n) => {
        el.current = n;
        (ref as React.MutableRefObject<HTMLDivElement | null>).current = n;
      }}
      data-play="true"
      className={className}
    >
      {children}
    </div>
  );
}
