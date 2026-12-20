'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * The real Theyyam badge render, with its actual behaviour: the forehead "third
 * eye" is an LDR. Cover it (hover or press) and the room goes dark: two white
 * eyes and two red ear LEDs come on. In the dark theme the room is already dark.
 */
const leds = [
  { x: 41.1, y: 49.7, c: '#fff6dc', size: 15 },
  { x: 57.8, y: 49.7, c: '#fff6dc', size: 15 },
  { x: 18.3, y: 54.1, c: '#ff3b2a', size: 17 },
  { x: 80.6, y: 54.1, c: '#ff3b2a', size: 17 },
];

export function TheyyamBadge() {
  const [covered, setCovered] = useState(false);
  const [darkRoom, setDarkRoom] = useState(false);

  useEffect(() => {
    const read = () => setDarkRoom(document.documentElement.dataset.theme === 'dark');
    read();
    window.addEventListener('theme:change', read);
    return () => window.removeEventListener('theme:change', read);
  }, []);

  const lit = covered || darkRoom;

  return (
    <div className="relative">
      <div className="relative mx-auto aspect-square w-full max-w-[26rem]">
        {/* the room */}
        <div
          aria-hidden="true"
          className={cn('absolute inset-[6%] rounded-full transition-opacity duration-500', lit ? 'opacity-100' : 'opacity-0')}
          style={{ background: 'radial-gradient(closest-side, rgba(255,200,160,0.28), transparent)' }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/bench/theyyam-front.webp"
          alt="Render of the Theyyam badge: a red PCB shaped like a Theyyam face, with an LDR on the forehead, two white LED eyes and two red LED ear ornaments"
          width={900}
          height={900}
          loading="lazy"
          decoding="async"
          className={cn('relative h-full w-full select-none drop-shadow-[0_18px_30px_rgba(0,0,0,0.28)] transition-[filter] duration-500', lit && 'brightness-[0.55] saturate-[0.9]')}
          draggable={false}
        />
        {leds.map((l, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={cn('pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen transition-opacity duration-300', lit ? 'opacity-100' : 'opacity-0')}
            style={{
              left: `${l.x}%`,
              top: `${l.y}%`,
              width: `${l.size}%`,
              height: `${l.size}%`,
              background: `radial-gradient(circle, ${l.c} 0%, ${l.c} 22%, transparent 70%)`,
              transitionDelay: lit ? `${80 + i * 40}ms` : '0ms',
            }}
          />
        ))}
        {/* the LDR: a real button */}
        <button
          type="button"
          aria-pressed={covered}
          aria-label="Cover the light sensor on the forehead"
          onPointerEnter={(e) => e.pointerType === 'mouse' && setCovered(true)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setCovered(false)}
          onClick={() => setCovered((c) => !c)}
          className="absolute left-[49.4%] top-[37.8%] h-[14%] w-[14%] -translate-x-1/2 -translate-y-1/2 rounded-full ring-signal transition-[box-shadow] hover:ring-2 focus-visible:ring-2"
        >
          <span className="sr-only">LDR</span>
        </button>
      </div>
      <p className="mt-3 text-center text-[0.9375rem] text-ink-2" aria-live="polite">
        {lit
          ? darkRoom && !covered
            ? 'Dark room: the BC547 is on and all four LEDs light. Switch to light to turn them off.'
            : 'LDR covered: over a megohm, the BC547 turns on, four LEDs at about 9 mA each.'
          : 'Cover the forehead eye (the LDR) to switch the room off.'}
      </p>
    </div>
  );
}
