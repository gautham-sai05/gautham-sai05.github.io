'use client';

import { useEffect, useRef } from 'react';

/**
 * A small UART-style readout pinned bottom-left on wide screens: scroll
 * position as a hex address, the time in Kerala, and the theme. Updated by
 * writing textContent directly, so scrolling never re-renders React.
 */
export function StatusBar() {
  const addr = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const theme = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (addr.current) addr.current.textContent = '0x' + Math.round(window.scrollY).toString(16).toUpperCase().padStart(5, '0');
      });
    };
    const tick = () => clock.current && (clock.current.textContent = fmt.format(new Date()));
    const onTheme = () => theme.current && (theme.current.textContent = document.documentElement.dataset.theme ?? 'light');
    if (!(window as unknown as { __hello?: boolean }).__hello) {
      (window as unknown as { __hello?: boolean }).__hello = true;
      console.info('%cReading the source? The flag is behind a pin marked NC, in Skills.', 'font: 12px monospace; color: #c4122f');
    }
    onScroll();
    tick();
    onTheme();
    const t = setInterval(tick, 15000);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('theme:change', onTheme);
    return () => {
      clearInterval(t);
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('theme:change', onTheme);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="mono pointer-events-none fixed bottom-4 left-4 z-30 hidden items-center gap-3 rounded-full border border-rule bg-[color-mix(in_srgb,var(--bg-2)_92%,transparent)] px-3 py-1.5 text-[0.75rem] text-ink-3 shadow-[var(--shadow-1)] min-[1880px]:flex"
    >
      <span className="led !h-1.5 !w-1.5" data-on="true" data-blink="true" />
      <span>
        addr <span ref={addr} className="tnum text-ink-2">0x00000</span>
      </span>
      <span>
        IST <span ref={clock} className="tnum text-ink-2">--:--</span>
      </span>
      <span>
        <span ref={theme} className="text-ink-2">light</span>
      </span>
    </div>
  );
}
