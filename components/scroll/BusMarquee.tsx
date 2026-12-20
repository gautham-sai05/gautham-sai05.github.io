'use client';

import { useEffect, useRef } from 'react';
import { scrollEngine } from './engine';

/**
 * Two strips laid across the page: a candump of real frames from the CAN
 * toolkit and the bench's buses, and a reel of carrier tape feeding the parts
 * used in the builds. They drift on their own, follow the scroll direction and
 * speed up with scroll speed. Static under reduced motion; paused off screen.
 */
const frames: [string, string, string][] = [
  ['can0', '012 [7]', '72 70 6D 3D 38 30 35'],
  ['can0', '001 [8]', 'FF FF FF FF FF FF FF FF'],
  ['uart', '115200 8N1', '47 61 75 74 68 61 6D'],
  ['spi', 'W5500', 'MODE0 MSB first'],
  ['i2c', 'IMU', 'start, addr, ack'],
  ['swd', 'STM32F103', 'IDCODE read'],
  ['ble', 'ESP32-C6', 'adv, connect'],
  ['lora', 'ESP32-S3', 'badge to badge'],
  ['can0', '012 [7]', '72 70 6D 3D 38 31 32'],
];
const parts = ['ESP32-S3', 'STM32F103C8T6', 'W5500', 'MCP2515', 'TJA1050', 'ESP32-C6', 'Arduino Nano', 'UART', 'SPI', 'I2C', 'SWD', 'BLE', 'LoRa'];

function Track({ children, refEl }: { children: React.ReactNode; refEl: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={refEl} className="flex w-max will-change-transform">
      <div className="flex shrink-0">{children}</div>
      <div className="flex shrink-0">{children}</div>
    </div>
  );
}

export function BusMarquee() {
  const root = useRef<HTMLDivElement>(null);
  const a = useRef<HTMLDivElement>(null);
  const b = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const coarse = matchMedia('(pointer: coarse), (max-width: 639px)').matches;
    let xa = 0;
    let xb = 0;
    let wa = a.current!.scrollWidth / 2;
    let wb = b.current!.scrollWidth / 2;
    const ro = new ResizeObserver(() => {
      wa = a.current!.scrollWidth / 2;
      wb = b.current!.scrollWidth / 2;
    });
    ro.observe(a.current!);
    const wrap = (x: number, w: number) => (w ? ((x % w) - w) % w : 0);
    const sub = scrollEngine.subscribe((s) => {
      const boost = coarse ? 0 : Math.min(2.4, Math.abs(s.vel) * 0.9);
      const step = (0.035 + boost) * s.dt * s.dir;
      xa -= step;
      xb += step * 0.75;
      a.current!.style.transform = `translate3d(${wrap(xa, wa).toFixed(1)}px,0,0)`;
      b.current!.style.transform = `translate3d(${wrap(xb, wb).toFixed(1)}px,0,0)`;
    });
    const io = new IntersectionObserver(([e]) => sub.setAwake(e.isIntersecting));
    io.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
      sub.off();
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="sr-marquee relative h-[8.5rem] overflow-clip md:h-[10rem]">
      {/* carrier tape: sprocket holes along one edge, a part in every pocket */}
      <div className="sr-tape absolute inset-x-[-4%] top-[18%] rotate-[1.6deg]">
        <Track refEl={b}>
          {parts.map((p) => (
            <span key={p} className="sr-pocket wide shrink-0 text-[0.9375rem] font-[750] uppercase tracking-[0.06em] md:text-[1.0625rem]">
              {p}
            </span>
          ))}
        </Track>
      </div>
      {/* the bus */}
      <div className="absolute inset-x-[-4%] top-[44%] -rotate-[2deg] border-y border-black/50 bg-[var(--scope-bg)] py-2.5 text-[var(--scope-ink)] shadow-[var(--shadow-2)] md:py-3">
        <Track refEl={a}>
          {frames.map(([bus, id, data], i) => (
            <span key={i} className="mono flex shrink-0 items-baseline gap-2.5 px-5 text-[0.75rem] md:text-[0.9375rem]">
              <span style={{ color: bus === 'can0' ? 'var(--ch-can)' : bus === 'uart' ? 'var(--ch-uart)' : 'var(--ch-clk)' }}>{bus}</span>
              <span className="text-[var(--scope-ink-2)]">{id}</span>
              <span>{data}</span>
              <span className="pl-3 text-[var(--ch-sig)]">/</span>
            </span>
          ))}
        </Track>
      </div>
    </div>
  );
}
