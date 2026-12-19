'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { domains, type DomainId, type Entry } from './catalog';
import { scopeFor } from './scopes';
import { ScopeStrip, ScopeView } from './ScopeView';

type Filter = DomainId | 'all';

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const GROUPS = [
  { id: 'main', title: 'Case studies', note: 'Write-ups on this site' },
  { id: 'bench', title: 'Side projects', note: 'Repos on GitHub' },
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The projects index. Rows are plain links in server-rendered HTML; with JS,
 * hovering or focusing a row brings up a small instrument that follows the
 * pointer, the domain filters reflow the list (FLIP, transform only), and the
 * arrow keys walk the rows.
 */
export function ProjectIndex({ entries }: { entries: Entry[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [active, setActive] = useState<string | null>(null);
  const [on, setOn] = useState(false);

  const visible = useMemo(() => entries.filter((e) => filter === 'all' || e.domains.includes(filter)), [entries, filter]);
  const counts = useMemo(() => {
    const c = Object.fromEntries(domains.map((d) => [d.id, 0])) as Record<DomainId, number>;
    entries.forEach((e) => e.domains.forEach((d) => (c[d] += 1)));
    return c;
  }, [entries]);

  /* ------------------------------------------------------------ FLIP reflow */
  const nodes = useRef(new Map<string, HTMLElement>());
  const before = useRef<Map<string, number> | null>(null);
  const reg = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) nodes.current.set(key, el);
      else nodes.current.delete(key);
    },
    [],
  );

  const choose = (f: Filter) => {
    if (f === filter) return;
    const snap = new Map<string, number>();
    nodes.current.forEach((el, k) => snap.set(k, el.getBoundingClientRect().top));
    before.current = snap;
    hide();
    setFilter(f);
  };

  useLayoutEffect(() => {
    const snap = before.current;
    if (!snap) return;
    before.current = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let enter = 0;
    nodes.current.forEach((el, k) => {
      const top = el.getBoundingClientRect().top;
      const was = snap.get(k);
      if (was === undefined) {
        el.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 14px, 0)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 380, delay: 90 + enter++ * 35, easing: EASE, fill: 'backwards' },
        );
      } else if (Math.abs(was - top) > 0.5) {
        el.animate([{ transform: `translate3d(0, ${was - top}px, 0)` }, { transform: 'none' }], { duration: 460, easing: EASE });
      }
    });
  }, [filter]);

  /* ------------------------------------------------------- probe preview */
  const panel = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const m = useRef({ x: 0, y: 0, tx: 0, ty: 0, rx: 0, ry: 0, rz: 0, placed: false, raf: 0, last: 0, w: 420, h: 220, px: -1, py: -1, mode: 'pointer' as 'pointer' | 'focus', row: null as HTMLElement | null });
  const env = useRef({ hover: false, reduced: false });

  useEffect(() => {
    const hq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const rq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => (env.current = { hover: hq.matches, reduced: rq.matches });
    sync();
    hq.addEventListener('change', sync);
    rq.addEventListener('change', sync);
    return () => {
      hq.removeEventListener('change', sync);
      rq.removeEventListener('change', sync);
      cancelAnimationFrame(m.current.raf);
    };
  }, []);

  const paint = () => {
    const s = m.current;
    const el = panel.current;
    if (!el) return;
    el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) perspective(900px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) rotate(${s.rz.toFixed(2)}deg)`;
  };

  const tick = (now: number) => {
    const s = m.current;
    const dt = Math.min(48, now - (s.last || now - 16.7)) / 16.7;
    s.last = now;
    const k = 1 - Math.pow(1 - 0.16, dt);
    const nx = s.x + (s.tx - s.x) * k;
    const ny = s.y + (s.ty - s.y) * k;
    const vx = (nx - s.x) / Math.max(dt, 0.001);
    const vy = (ny - s.y) / Math.max(dt, 0.001);
    s.x = nx;
    s.y = ny;
    const r = 1 - Math.pow(1 - 0.2, dt);
    s.ry += (clamp(vx * 0.45, -10, 10) - s.ry) * r;
    s.rx += (clamp(-vy * 0.35, -7, 7) - s.rx) * r;
    s.rz += (clamp(vx * 0.08, -2.5, 2.5) - s.rz) * r;
    paint();
    const settled = Math.abs(s.tx - s.x) < 0.2 && Math.abs(s.ty - s.y) < 0.2 && Math.abs(s.ry) < 0.05 && Math.abs(s.rx) < 0.05;
    s.raf = settled ? 0 : requestAnimationFrame(tick);
  };

  const run = () => {
    const s = m.current;
    if (env.current.reduced) {
      s.x = s.tx;
      s.y = s.ty;
      s.rx = s.ry = s.rz = 0;
      paint();
      return;
    }
    if (!s.raf) {
      s.last = 0;
      s.raf = requestAnimationFrame(tick);
    }
  };

  /** Where the panel should sit: beside the pointer, or under the focused row. */
  const aim = () => {
    const s = m.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 26;
    if (s.mode === 'pointer' && !env.current.reduced) {
      let x = s.px + gap;
      if (x + s.w > vw - 12) x = s.px - gap - s.w;
      let y = s.py + 18;
      if (y + s.h > vh - 12) y = s.py - 18 - s.h;
      s.tx = clamp(x, 12, vw - s.w - 12);
      s.ty = clamp(y, 12, vh - s.h - 12);
    } else if (s.row) {
      const r = s.row.getBoundingClientRect();
      let y = r.bottom + 10;
      if (y + s.h > vh - 12) y = r.top - 10 - s.h;
      s.tx = clamp(r.right - s.w - 8, 12, vw - s.w - 12);
      s.ty = clamp(y, 12, vh - s.h - 12);
    }
    if (!s.placed) {
      s.x = s.tx;
      s.y = s.ty;
      s.placed = true;
      paint();
    }
  };

  const show = (row: HTMLElement) => {
    const key = row.dataset.key ?? null;
    m.current.row = row;
    setActive(key);
    setOn(true);
    aim();
    run();
  };

  function hide() {
    setOn(false);
    m.current.placed = false;
    m.current.row = null;
    cancelAnimationFrame(m.current.raf);
    m.current.raf = 0;
  }

  // The panel's size changes with the scope it shows; measure after it renders.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || !active) return;
    m.current.w = el.offsetWidth;
    m.current.h = el.offsetHeight;
    if (on) {
      aim();
      run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const rowAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y);
    const row = el?.closest<HTMLElement>('[data-row]');
    return row && listRef.current?.contains(row) ? row : null;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !env.current.hover) return;
    const s = m.current;
    s.px = e.clientX;
    s.py = e.clientY;
    s.mode = 'pointer';
    const row = (e.target as Element).closest<HTMLElement>('[data-row]');
    if (!row) return hide();
    if (row !== s.row || !on) show(row);
    else {
      aim();
      run();
    }
  };

  // Rows slide under a still pointer when the page scrolls; keep the probe honest.
  useEffect(() => {
    if (!on) return;
    const onScroll = () => {
      const s = m.current;
      if (s.mode === 'pointer') {
        const row = rowAt(s.px, s.py);
        if (!row) return hide();
        if (row !== s.row) show(row);
      } else {
        aim();
        run();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  const onFocus = (e: React.FocusEvent) => {
    const t = e.target as HTMLElement;
    const row = t.closest<HTMLElement>('[data-row]');
    if (!row || !env.current.hover || !t.matches(':focus-visible')) return;
    m.current.mode = 'focus';
    m.current.placed = false;
    show(row);
  };

  const onBlur = (e: React.FocusEvent) => {
    if (m.current.mode === 'focus' && !listRef.current?.contains(e.relatedTarget as Node)) hide();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const links = Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>('[data-row]') ?? []);
    if (!links.length) return;
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next =
      e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : e.key === 'ArrowDown' ? Math.min(links.length - 1, i + 1) : Math.max(0, i < 0 ? 0 : i - 1);
    e.preventDefault();
    links[next].focus();
    links[next].scrollIntoView({ block: 'nearest', behavior: env.current.reduced ? 'auto' : 'smooth' });
  };

  const activeEntry = entries.find((e) => e.key === active);
  const label = filter === 'all' ? 'all domains' : domains.find((d) => d.id === filter)?.label.toLowerCase();

  return (
    <>
      <style>{css}</style>

      {/* Filters need JS; without it the page is a plain list of links. */}
      <div className="pj-js mt-12 flex flex-col gap-4 border-y border-rule py-4 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Filter by domain" className="-mx-1 flex flex-wrap gap-1.5">
          {[{ id: 'all' as const, label: 'All' }, ...domains].map((d) => {
            const pressed = filter === d.id;
            const n = d.id === 'all' ? entries.length : counts[d.id];
            if (!n) return null;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={pressed}
                onClick={() => choose(d.id)}
                className={cn(
                  'group/f flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-[0.9rem] font-[560] transition-[background-color,border-color,color] duration-150 active:scale-[0.97]',
                  pressed ? 'border-ink bg-ink text-bg' : 'border-rule-strong text-ink hover:border-ink',
                )}
              >
                {d.label}
                <span className={cn('mono tnum text-[0.68rem]', pressed ? 'text-bg' : 'text-ink-3')}>{n}</span>
              </button>
            );
          })}
        </div>
        <p className="mono tnum shrink-0 text-[0.75rem] text-ink-2" aria-live="polite">
          {String(visible.length).padStart(2, '0')} of {String(entries.length).padStart(2, '0')} · {label}
        </p>
      </div>

      <div ref={listRef} onPointerMove={onPointerMove} onPointerLeave={hide} onFocus={onFocus} onBlur={onBlur} onKeyDown={onKeyDown} className="relative">
        {GROUPS.map((g) => {
          const rows = visible.filter((e) => e.group === g.id);
          if (!rows.length) return null;
          return (
            <section key={g.id} aria-labelledby={`pj-${g.id}`} className="mt-12 first:mt-10">
              <div ref={reg(`h-${g.id}`)} className="flex items-baseline justify-between gap-4 border-b border-rule-strong pb-3">
                <h2 id={`pj-${g.id}`} className="wide text-[1.05rem] font-[720]">
                  {g.title}
                </h2>
                <p className="mono text-[0.7rem] text-ink-3">{g.note}</p>
              </div>
              <ol>
                {rows.map((e) => (
                  <Row key={e.key} e={e} reg={reg(e.key)} lit={on && active === e.key} />
                ))}
              </ol>
            </section>
          );
        })}
        {visible.length === 0 ? <p className="py-10 text-ink-2">Nothing in this domain yet.</p> : null}
      </div>

      {/* The probe. Decorative: the row link already says everything. */}
      <div ref={panel} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-40 w-max will-change-transform" style={{ transform: 'translate3d(-9999px,0,0)' }}>
        <div data-on={on} className="pj-panel rounded-[12px]">
          {activeEntry ? (
            <div key={activeEntry.key} className="pj-swap">
              <ScopeView scope={scopeFor(activeEntry.key, activeEntry.title)} n={activeEntry.n} />
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

function Row({ e, reg, lit }: { e: Entry; reg: (el: HTMLElement | null) => void; lit: boolean }) {
  const scope = scopeFor(e.key, e.title);
  const ext = e.external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  return (
    <li ref={reg} className="border-b border-rule">
      <a
        href={e.href}
        {...ext}
        data-row=""
        data-key={e.key}
        data-lit={lit}
        className="pj-row group relative grid grid-cols-[2.25rem_minmax(0,1fr)_auto] gap-x-3 py-6 outline-none sm:grid-cols-[3.5rem_minmax(0,1fr)_auto] sm:gap-x-5 md:py-8"
      >
        <span className="mono tnum pt-[0.35em] text-[0.78rem] text-ink-3 transition-colors group-hover:text-signal group-data-[lit=true]:text-signal">{e.n}</span>

        <span className="min-w-0">
          <span className="pj-title wide block text-[clamp(1.55rem,4.2vw,3.4rem)] font-[760] leading-[0.95] tracking-[-0.025em]">{e.title}</span>

          <span className="mt-4 grid gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <span className="block">
              <span className="block text-[0.95rem] font-[620] text-ink">{e.kind}</span>
              <span className="mono mt-2 flex flex-wrap gap-x-2.5 gap-y-1 text-[0.7rem] text-ink-2">
                {e.parts.map((p) => (
                  <span key={p}>{p}</span>
                ))}
                {e.more ? <span className="text-ink-3">+{e.more}</span> : null}
              </span>
            </span>
            <span className="block">
              <span className="block max-w-[56ch] text-[0.98rem] leading-snug text-ink-2">{e.line}</span>
              {e.specs.length ? (
                <span className="mono mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.7rem]">
                  {e.specs.map((s) => (
                    <span key={s.k}>
                      <span className="text-ink-3">{s.k} </span>
                      <span className="text-ink">{s.v}</span>
                    </span>
                  ))}
                </span>
              ) : null}
            </span>
          </span>

          <span className="pj-strip">
            <ScopeStrip scope={scope} />
          </span>
        </span>

        <span className="mono flex flex-col items-end gap-2 pt-[0.35em] text-right text-[0.75rem] text-ink-2">
          <span className="tnum">{e.year ?? 'repo'}</span>
          <span className="pj-arrow text-ink-3 transition-[transform,color] duration-200 group-hover:text-signal group-data-[lit=true]:text-signal">
            <Icon name={e.external ? 'out' : 'arrow'} />
          </span>
          {e.external ? <span className="sr-only">(opens GitHub in a new tab)</span> : null}
        </span>
      </a>
    </li>
  );
}

const css = `
html:not(.js) .pj-js { display: none; }
.pj-strip { display: none; }
@media (hover: none), (pointer: coarse) { .pj-strip { display: block; } }
.pj-row::before {
  content: ''; position: absolute; left: 0; top: -1px; height: 2px; width: 100%;
  background: var(--signal); transform: scaleX(0); transform-origin: left;
  transition: transform 360ms ${EASE};
}
.pj-row:hover::before, .pj-row[data-lit='true']::before, .pj-row:focus-visible::before { transform: scaleX(1); }
.pj-row:focus-visible { outline: 2px solid var(--signal); outline-offset: 4px; }
.pj-title { transition: color 160ms ease, transform 360ms ${EASE}; }
.pj-row:hover .pj-title, .pj-row[data-lit='true'] .pj-title, .pj-row:focus-visible .pj-title { color: var(--signal); }
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .pj-row:hover .pj-title, .pj-row[data-lit='true'] .pj-title { transform: translate3d(0.35rem, 0, 0); }
  .pj-row:hover .pj-arrow, .pj-row[data-lit='true'] .pj-arrow { transform: translate3d(3px, 0, 0); }
}
.pj-panel {
  opacity: 0; transform: scale(0.94); transform-origin: 0 0;
  box-shadow: 0 2px 6px rgba(0,0,0,0.25), 0 28px 60px -18px rgba(0,0,0,0.55);
  transition: opacity 160ms ease, transform 260ms ${EASE};
}
.pj-panel[data-on='true'] { opacity: 1; transform: none; }
.pj-panel[data-on='false'] .pj-scroll, .pj-panel[data-on='false'] .pj-flick { animation-play-state: paused; }
@media (prefers-reduced-motion: no-preference) {
  .pj-scroll { animation: pj-scroll 6s linear infinite; }
  .pj-flick { animation: pj-flick 1.1s ease-in-out infinite alternate; }
  .pj-swap { animation: pj-swap 180ms ease both; }
}
@keyframes pj-scroll { to { transform: translate3d(-360px, 0, 0); } }
@keyframes pj-flick { from { opacity: 0.35; } }
@keyframes pj-swap { from { opacity: 0; } }
`;
