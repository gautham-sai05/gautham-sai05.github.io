'use client';

import type { ReactNode } from 'react';

let first = true;

/** Plays a short settle on client-side route changes, not on first load. */
export default function Template({ children }: { children: ReactNode }) {
  const cls = first ? '' : 'route-enter';
  first = false;
  return <div className={cls}>{children}</div>;
}
