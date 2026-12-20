'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { RouteSettle } from '@/components/fx/transition/RouteSettle';
import { transitioning } from '@/components/fx/transition/vt';

let first = true;

/** Plays a short settle on client-side route changes, not on first load or when a view transition ran. */
export default function Template({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (first) {
      first = false;
      return;
    }
    if (transitioning()) return;
    ref.current?.classList.add('route-enter');
  }, []);
  return (
    <div ref={ref}>
      <RouteSettle />
      {children}
    </div>
  );
}
