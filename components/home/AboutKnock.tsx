'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { knock, openFace } from '@/lib/knock';

/** Three quick clicks on the section heading open a hidden page. Renders nothing. */
export function AboutKnock({ target }: { target: string }) {
  const router = useRouter();
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el) return;
    // Keeps a triple click from selecting the heading text.
    const onDown = (e: MouseEvent) => {
      if (e.detail > 1) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || !knock('about-head')) return;
      openFace((h) => router.push(h, { scroll: false }));
    };
    el.addEventListener('mousedown', onDown);
    el.addEventListener('click', onClick);
    return () => {
      el.removeEventListener('mousedown', onDown);
      el.removeEventListener('click', onClick);
    };
  }, [router, target]);
  return null;
}
