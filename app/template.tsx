'use client';

import { useEffect, useRef, type ReactNode } from 'react';

let first = true;

/** Plays a short settle on client-side route changes, not on first load. */
export default function Template({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (first) {
      first = false;
      return;
    }
    ref.current?.classList.add('route-enter');
  }, []);
  return <div ref={ref}>{children}</div>;
}
