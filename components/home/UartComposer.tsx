'use client';

import { useEffect, useRef, useState } from 'react';
import { site } from '@/content/site';

/**
 * Type a message and watch it go out as UART 8N1 frames: start bit, eight
 * data bits LSB first, stop bit. "Send" hands the text to the mail client.
 */
const CELL = 44; // px per character frame on screen
const MAX = 120;

function frameBits(ch: string) {
  const code = ch.charCodeAt(0) & 0xff;
  const bits: number[] = [0];
  for (let b = 0; b < 8; b++) bits.push((code >> b) & 1);
  bits.push(1, 1); // stop + one idle
  return bits;
}

function framePath(bits: number[]) {
  // x in bit units 0..11, y: 1 = high (top), 0 = low (bottom)
  let d = 'M0 1';
  let prev = 1;
  bits.forEach((b, i) => {
    if (b !== prev) d += `H${i}V${b ? 1 : 9}`;
    prev = b;
  });
  return d + 'H11';
}

const hex = (ch: string) => '0x' + (ch.charCodeAt(0) & 0xff).toString(16).toUpperCase().padStart(2, '0');

export function UartComposer() {
  const [text, setText] = useState('');
  const [fit, setFit] = useState(16);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setFit(Math.max(5, Math.floor(e.contentRect.width / CELL))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const shown = text || 'hello';
  const chars = [...shown];
  const first = Math.max(0, chars.length - fit);
  const visible = chars.slice(first);
  const mail = `mailto:${site.email}${text ? `?body=${encodeURIComponent(text)}` : ''}`;

  return (
    <div className="uart">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/10 px-4 py-2.5 md:px-5">
        <span className="led" data-on="true" data-blink="true" style={{ background: 'var(--ch-uart)' }} aria-hidden="true" />
        <span className="mono text-[0.75rem] text-white">TX</span>
        <span className="mono text-[0.75rem] text-[var(--scope-ink-2)]">UART 8N1, LSB first</span>
        <span className="mono ml-auto text-[0.75rem] text-[var(--scope-ink-2)] tnum">
          {chars.length} {chars.length === 1 ? 'byte' : 'bytes'}
        </span>
      </div>

      <div ref={wrap} className="uart-scope" aria-hidden="true">
        <div className="uart-idle" />
        <div className="uart-row">
          {visible.map((ch, i) => {
            const k = first + i;
            return (
              <div key={`${k}-${ch}`} className="uart-cell" style={{ width: CELL }}>
                <span className="uart-char mono">{ch === ' ' ? 'SP' : ch}</span>
                <svg viewBox="0 0 11 10" preserveAspectRatio="none" className="uart-wave">
                  <path d={framePath(frameBits(ch))} vectorEffect="non-scaling-stroke" />
                </svg>
                <span className="uart-hex mono">{hex(ch)}</span>
              </div>
            );
          })}
        </div>
      </div>

      <form
        className="flex flex-col gap-3 border-t border-white/10 p-3 sm:flex-row sm:items-center md:p-4"
        onSubmit={(e) => {
          e.preventDefault();
          window.location.href = mail;
        }}
      >
        <label className="flex min-h-11 flex-1 items-center gap-3 rounded-[6px] border border-white/15 bg-black/30 px-3 focus-within:border-[var(--ch-uart)]">
          <span className="mono text-[0.8rem] text-[var(--ch-uart)]" aria-hidden="true">
            tx&gt;
          </span>
          <span className="sr-only">Message</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX))}
            placeholder="Type a message"
            autoComplete="off"
            spellCheck={false}
            className="mono w-full min-w-0 bg-transparent py-2 text-[0.9rem] text-white placeholder:text-[var(--scope-ink-2)] focus:outline-none"
          />
        </label>
        <button type="submit" className="td-btn justify-center">
          Send as email
        </button>
      </form>
    </div>
  );
}
