'use client';

import { useEffect, useRef } from 'react';
import { armSection } from './reveal';

/** Rendered inside a Section: arms its header, rows, cards and panels once mounted. */
export function SectionMotion() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const s = ref.current?.closest('section');
    if (s) armSection(s);
  }, []);
  return <span ref={ref} hidden />;
}
