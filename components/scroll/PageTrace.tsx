'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { scrollEngine } from './engine';
import s from './PageTrace.module.css';

/* A vertical wave, drawn once. Amplitude and frequency come from transforms. */
const LAMBDA = 48;
const LEN = 3600;
const WAVE = (() => {
  let d = `M12 0Q28 ${LAMBDA / 4} 12 ${LAMBDA / 2}`;
  for (let y = LAMBDA; y <= LEN; y += LAMBDA / 2) d += `T12 ${y}`;
  return d;
})();

/** Handed from the receiver to the trace when Contact comes into view. */
type Delivery = { to: Element; claimed: boolean; done: () => void };
const DELIVER = 'trace:deliver';

/**
 * One signal line down the page margin (wide screens only). It wakes up with
 * scroll speed and springs back flat when scrolling stops. A packet rides it
 * at the reading position, pulses at each section and is handed to the UART
 * receiver in Contact.
 */
export function PageTrace() {
  const pathname = usePathname();
  const base = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const wave = useRef<SVGSVGElement>(null);
  const packet = useRef<HTMLSpanElement>(null);
  const tail = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const tag = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = matchMedia('(min-width: 1280px) and (prefers-reduced-motion: no-preference)');
    let on = mq.matches;
    let vh = innerHeight;
    let marks: { at: number; label: string; id: string }[] = [];
    const measure = () => {
      vh = innerHeight;
      marks = [];
      document.querySelectorAll<HTMLElement>('main section[id]').forEach((sec) => {
        const head = sec.querySelector<HTMLElement>('[data-sr-head]');
        const n = head?.querySelector('p')?.textContent?.trim();
        const t = sec.querySelector('[data-sr-title]')?.textContent?.trim();
        if (!head || !n || !t) return;
        marks.push({ at: head.getBoundingClientRect().top + scrollY, label: `${n} ${t}`, id: sec.id });
      });
    };
    measure();

    let amp = 0;
    let ampV = 0;
    let cur = -2;
    let flying = false;
    let delivered = false;
    let flip = false;

    const tick = (st: typeof scrollEngine.state) => {
      if (!on) return sub.setAwake(false);
      const dt = Math.min(0.064, st.dt / 1000);
      const target = Math.min(1, Math.abs(st.vel) / 2.5);
      ampV += (180 * (target - amp) - 16 * ampV) * dt;
      amp += ampV * dt;
      const settled = target === 0 && Math.abs(amp) < 0.004 && Math.abs(ampV) < 0.01;
      if (settled) amp = ampV = 0;
      const a = Math.min(1, Math.abs(amp));
      const p = Math.min(1, Math.max(0, st.y / st.docH));
      const y = p * vh;
      const sy = 1 - 0.45 * a;
      const ph = (st.y * 0.6) % (LAMBDA * sy);

      if (fill.current) fill.current.style.transform = `scaleY(${p})`;
      if (base.current) base.current.style.opacity = String(1 - 0.7 * a);
      if (wave.current) {
        wave.current.style.transform = `translate3d(0,${-ph}px,0) scale(${amp},${sy})`;
        wave.current.style.opacity = String(Math.min(1, a * 1.6));
      }

      const at = st.y + y;
      let idx = -1;
      for (let i = 0; i < marks.length; i++) if (marks[i].at <= at + 1) idx = i;
      if (idx !== cur) {
        if (cur !== -2 && idx >= 0 && ring.current && tag.current) {
          flip = !flip;
          ring.current.dataset.k = flip ? 'a' : 'b';
          tag.current.textContent = marks[idx].label;
          tag.current.style.transform = `translate3d(14px,${Math.max(4, Math.min(vh - 28, y - 10))}px,0)`;
          tag.current.dataset.k = flip ? 'a' : 'b';
        }
        cur = idx;
      }

      const pk = packet.current;
      if (pk && !flying) {
        pk.style.transform = `translate3d(0,${y}px,0)`;
        pk.style.opacity = delivered && marks[cur]?.id === 'contact' ? '0' : '1';
        if (tail.current) tail.current.style.transform = `scaleY(${st.dir * (0.2 + 1.1 * a)})`;
      }
      sub.setAwake(!settled);
    };
    const sub = scrollEngine.subscribe(tick);
    const kick = () => {
      sub.setAwake(true);
      sub.setAwake(false);
    };
    kick();

    const onMq = () => ((on = mq.matches), kick());
    mq.addEventListener('change', onMq);
    const ro = new ResizeObserver(() => (measure(), kick()));
    ro.observe(document.body);

    const onDeliver = (e: Event) => {
      const d = (e as CustomEvent<Delivery>).detail;
      const pk = packet.current;
      if (!on || !pk || flying || delivered) return;
      d.claimed = true;
      flying = true;
      const from = pk.getBoundingClientRect();
      const to = d.to.getBoundingClientRect();
      const dx = to.left + to.width / 2 - from.left;
      const dy = to.top + to.height / 2 - from.top;
      const b = pk.style.transform;
      if (tail.current) tail.current.style.transform = 'scaleY(0)';
      const anim = pk.animate(
        [
          { transform: `${b} translate(0,0) scale(1)`, opacity: 1 },
          { transform: `${b} translate(${dx * 0.3}px,${dy * 0.75}px) scale(1.3)`, opacity: 1, offset: 0.55 },
          { transform: `${b} translate(${dx}px,${dy}px) scale(1.5)`, opacity: 1, offset: 0.9 },
          { transform: `${b} translate(${dx}px,${dy}px) scale(0.4)`, opacity: 0 },
        ],
        { duration: 760, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
      );
      const land = () => {
        flying = false;
        delivered = true;
        pk.style.opacity = '0';
        d.done();
        kick();
      };
      anim.onfinish = land;
      anim.oncancel = land;
    };
    addEventListener(DELIVER, onDeliver);

    return () => {
      sub.off();
      ro.disconnect();
      mq.removeEventListener('change', onMq);
      removeEventListener(DELIVER, onDeliver);
    };
  }, [pathname]);

  return (
    <div className={s.trace} aria-hidden="true">
      <span ref={base} className={s.base} />
      <span ref={fill} className={s.fill} />
      <svg ref={wave} className={s.wave} width="24" height={LEN} viewBox={`0 0 24 ${LEN}`}>
        <path d={WAVE} vectorEffect="non-scaling-stroke" />
      </svg>
      <span ref={packet} className={s.packet}>
        <span ref={tail} className={s.tail} />
        <span ref={ring} className={s.ring} />
        <span className={s.dot} />
      </span>
      <span ref={tag} className={`${s.tag} mono`} />
    </div>
  );
}

/* ---------- Receiver: the end of the trace, wrapped around the UART demo ---------- */

const RX = 'rx< link up';
const BYTE_MS = 70;
const BIT_MS = 34;

const code = (ch: string) => ch.charCodeAt(0) & 0xff;
const hex = (ch: string) => '0x' + code(ch).toString(16).toUpperCase().padStart(2, '0');
/** 8N1: start, eight data bits LSB first, stop. */
const frame = (ch: string) => [0, ...Array.from({ length: 8 }, (_, b) => (code(ch) >> b) & 1), 1];
function framePath(bits: number[]) {
  let d = 'M0 1';
  let prev = 1;
  bits.forEach((b, i) => {
    if (b !== prev) d += `H${i}V${b ? 1 : 9}`;
    prev = b;
  });
  return d + 'H11';
}

/**
 * Receives the page trace's packet, prints one RX line byte by byte, then
 * marks the input ready. While typing, a probe walks the newest TX frame bit
 * by bit. Runs once per page view.
 */
export function TraceReceiver({ children }: { children: ReactNode }) {
  const [n, setN] = useState(RX.length);
  const [ready, setReady] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const led = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    let started = false;
    setN(0);
    const type = (i: number) => {
      setN(i);
      if (i < RX.length) timer = window.setTimeout(() => type(i + 1), BYTE_MS);
      else setReady(true);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || started) return;
        started = true;
        io.disconnect();
        const d: Delivery = { to: led.current ?? el, claimed: false, done: () => type(1) };
        dispatchEvent(new CustomEvent(DELIVER, { detail: d }));
        if (!d.claimed) type(1);
      },
      { threshold: 0.35 },
    );
    io.observe(el);

    // TX: walk the newest frame of the scope, one bit per step.
    let rem = 16;
    const remRead = () => (rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    remRead();
    const onInput = (e: Event) => {
      const t = e.target as HTMLInputElement;
      const ie = e as InputEvent;
      const pr = probe.current;
      const dt = dot.current;
      const scope = el.querySelector('.uart-scope');
      if (t.tagName !== 'INPUT' || !pr || !dt || !scope || ie.inputType?.startsWith('delete')) return;
      const ch = [...t.value.slice(0, 120)].pop();
      if (!ch) return;
      const w = el.getBoundingClientRect();
      const r = scope.getBoundingClientRect();
      const top = 2.4 * rem;
      const h = 3.6 * rem;
      pr.style.transform = `translate3d(${r.right - w.left - 44}px,${r.top - w.top + top}px,0)`;
      const pos = (i: number, b: number) => `translate(${(i + 0.5) * 4}px,${b ? 0.1 * h : 0.9 * h}px)`;
      const bits = [...frame(ch), 1];
      const k: Keyframe[] = [];
      bits.forEach((b, i) => {
        const o0 = i / bits.length;
        const o1 = (i + 1) / bits.length - 0.001;
        k.push({ transform: pos(i, b), opacity: 1, offset: o0 }, { transform: pos(i + 0.9, b), opacity: 1, offset: o1 });
      });
      k[0].opacity = 0;
      k.push({ transform: pos(bits.length - 0.5, 1), opacity: 0, offset: 1 });
      dt.getAnimations().forEach((a) => a.cancel());
      dt.animate(k, { duration: bits.length * BIT_MS, easing: 'linear' });
    };
    el.addEventListener('input', onInput);
    addEventListener('resize', remRead);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      el.removeEventListener('input', onInput);
      removeEventListener('resize', remRead);
    };
  }, []);

  const last = n > 0 ? RX[n - 1] : '';
  return (
    <div ref={wrap} className={s.rx} data-ready={ready || undefined}>
      <div className={s.rxBar}>
        <span ref={led} className="led" data-on={n > 0 ? 'true' : undefined} style={n > 0 ? { background: 'var(--ch-uart)' } : undefined} aria-hidden="true" />
        <span className="mono text-[0.75rem] text-ink">RX</span>
        <span className={`${s.rxLine} mono`}>
          <span className="sr-only">{RX}</span>
          <span aria-hidden="true">{RX.slice(0, n)}</span>
          {n < RX.length && n > 0 ? <span className={s.caret} aria-hidden="true" /> : null}
        </span>
        <span className={`${s.rxByte} mono tnum`} aria-hidden="true">
          {last ? (
            <>
              <svg key={n} viewBox="0 0 11 10" preserveAspectRatio="none" className={s.rxWave}>
                <path d={framePath([...frame(last), 1])} pathLength={1} vectorEffect="non-scaling-stroke" />
              </svg>
              {hex(last)}
            </>
          ) : null}
        </span>
      </div>
      {children}
      <span ref={probe} className={s.probe} aria-hidden="true">
        <span ref={dot} className={s.probeDot} />
      </span>
    </div>
  );
}
