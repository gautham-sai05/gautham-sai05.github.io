'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/** FNV-1a, so every missing path faults at its own address. */
function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const hex = (n: number) => `0x${(n >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;

function dump(path: string) {
  const h = hash(path);
  const pc = 0x08000000 | (h & 0x000ffffe);
  return [
    ['R0', hex(0x20000000 | ((h >>> 3) & 0x1fffc))],
    ['R1', hex(path.length)],
    ['R2', hex(0x40021000)],
    ['R3', hex(h ^ 0xdeadbeef)],
    ['R12', hex(0x00000000)],
    ['LR', hex((pc - 0x1a4) | 1)],
    ['PC', hex(pc)],
    ['xPSR', hex(0x21000000)],
    ['CFSR', hex(0x00008200)],
    ['HFSR', hex(0x40000000)],
    ['BFAR', hex(0x60000000 | (h & 0x0ffffffc))],
  ] as const;
}

/** 404 as a Cortex-M HardFault, read off the debugger. */
export function HardFault() {
  const router = useRouter();
  const [path, setPath] = useState('/');
  const [rebooting, setRebooting] = useState(false);

  useEffect(() => {
    const raw = window.location.pathname;
    try {
      setPath(decodeURI(raw));
    } catch {
      setPath(raw);
    }
  }, []);

  const reset = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return router.push('/');
    setRebooting(true);
    setTimeout(() => router.push('/'), 420);
  };

  return (
    <div
      className="mt-8 max-w-3xl rounded-[8px] border border-black/40 bg-[var(--scope-bg)] p-5 text-[var(--scope-ink)] transition-opacity duration-200 sm:p-6"
      style={{ opacity: rebooting ? 0.15 : 1 }}
    >
      <p className="mono text-[0.9375rem] text-[var(--ch-sig)]">
        <span className="led mr-2 inline-block h-2 w-2 rounded-full bg-[var(--ch-sig)] align-middle" aria-hidden="true" />
        HardFault_Handler
      </p>
      <p className="mono mt-1 break-all text-[0.75rem] text-[var(--scope-ink-2)]">
        precise bus fault fetching <span className="text-[var(--ch-uart)]">{path}</span>
      </p>
      <dl className="mono mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-[0.9375rem] sm:grid-cols-3">
        {dump(path).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-[var(--scope-ink-2)]">{k}</dt>
            <dd className={k === 'PC' || k === 'BFAR' ? 'text-[var(--ch-pwr)]' : undefined}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-[1.0625rem]">This page was not found. The core stopped here.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href="/"
          onClick={reset}
          className="mono inline-flex min-h-11 items-center rounded-full bg-[var(--ch-sig)] px-5 text-[0.9375rem] font-semibold text-[#160606] hover:opacity-90"
        >
          {rebooting ? 'Rebooting…' : 'Reset'}
        </Link>
        <Link
          href="/projects/"
          className="mono inline-flex min-h-11 items-center rounded-full border border-[var(--scope-ink-2)] px-5 text-[0.9375rem] font-semibold text-[var(--scope-ink)] hover:border-[var(--scope-ink)]"
        >
          See the projects
        </Link>
      </div>
    </div>
  );
}
