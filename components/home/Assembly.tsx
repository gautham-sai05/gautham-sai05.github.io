'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { Section } from '@/components/ui/Section';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { scrollEngine } from '@/components/scroll/engine';
import { BOARD, STEPS, stepAt } from './assembly/steps';
import s from './Assembly.module.css';

const PARTS = STEPS.filter((st) => st.region);
const LAST = STEPS.length - 1;
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * CompatrIoT V3 assembling itself on scroll. A tall track holds one sticky
 * stage; the shared scroll engine writes --p (0..1) on the stage and
 * data-step when the step changes. Everything else is CSS. Without JS or with
 * reduced motion the track stays short and the board renders complete with
 * the steps as a list.
 */
export function Assembly({ n = '2' }: { n?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = track.current;
    const st = stage.current;
    if (!t || !st) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    t.dataset.run = '';

    let top = 0;
    let span = 1;
    let lastP = -1;
    let lastStep = -1;
    const measure = () => {
      const r = t.getBoundingClientRect();
      top = r.top + scrollY;
      span = Math.max(1, r.height - innerHeight);
    };
    const apply = (y: number) => {
      const p = Math.min(1, Math.max(0, (y - top) / span));
      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;
      st.style.setProperty('--p', p.toFixed(4));
      const k = stepAt(p);
      if (k !== lastStep) {
        lastStep = k;
        st.dataset.step = String(k);
      }
    };
    measure();
    apply(scrollY);
    const ro = new ResizeObserver(() => {
      measure();
      lastP = -1;
      apply(scrollY);
    });
    ro.observe(t);
    ro.observe(document.body);
    const sub = scrollEngine.subscribe((state) => apply(state.y));
    return () => {
      sub.off();
      ro.disconnect();
      delete t.dataset.run;
    };
  }, []);

  return (
    <Section id="board" n={n} title="CompatrIoT V3" band="instrument" note="ESP32-C6 and STM32F103 on one board, with Ethernet and CAN." hint="Scroll to assemble">
      <div ref={track} className={s.track} data-sr-skip="" data-live-watch="">
        <div ref={stage} className={s.stage} data-step={LAST}>
          <div
            className={s.board}
            role="img"
            aria-label="The CompatrIoT V3 board: ESP32-C6 module, STM32F103, W5500 Ethernet with RJ45 jack, CAN, headers and an LCD."
          >
            <img className={s.base} src={BOARD.src} width={BOARD.width} height={BOARD.height} alt="" decoding="async" loading="lazy" />
            {PARTS.map((st) => {
              const r = st.region!;
              const style = {
                '--s': st.s,
                '--d': st.d,
                '--mask': `radial-gradient(ellipse ${(r.w * 0.62).toFixed(2)}% ${(r.h * 0.62).toFixed(2)}% at ${(r.x + r.w / 2).toFixed(2)}% ${(r.y + r.h / 2).toFixed(2)}%, #000 58%, transparent 100%)`,
                '--ox': `${r.x + r.w / 2}%`,
                '--oy': `${r.y + r.h / 2}%`,
              } as CSSProperties;
              return (
                <div key={st.key} className={s.part} style={style}>
                  <img src={BOARD.src} width={BOARD.width} height={BOARD.height} alt="" decoding="async" loading="lazy" />
                  <span className={s.flash} />
                </div>
              );
            })}
            <img className={s.full} src={BOARD.src} width={BOARD.width} height={BOARD.height} alt="" decoding="async" loading="lazy" />
            <svg className={s.trace} viewBox={`0 0 ${BOARD.width} ${BOARD.height}`} preserveAspectRatio="none">
              <path className={s.wire} d="M527 244 V292 L488 322 V352" />
              <path className={s.packet} d="M527 244 V292 L488 322 V352" pathLength={100} />
            </svg>
            <span className={s.led} style={{ left: '53%', top: '46.6%' }} />
            <span className={s.led} style={{ left: '57.6%', top: '49.4%' }} />
          </div>

          <div className={s.side}>
            <div className={s.meter} aria-hidden="true">
              <span className={s.count}>
                {STEPS.map((st, i) => (
                  <span key={st.key} data-i={i}>
                    {pad(i)}
                  </span>
                ))}
                <span className={s.of}>/{pad(LAST)}</span>
              </span>
              <span className={s.rule}>
                <span />
              </span>
            </div>
            <ol className={s.labels}>
              {STEPS.map((st, i) => (
                <li key={st.key} data-i={i}>
                  <p className={s.part_}>
                    <span className={s.idx}>{pad(i)}</span>
                    {st.part}
                  </p>
                  <p className={s.line}>{st.line}</p>
                </li>
              ))}
            </ol>
            <div className="mt-8">
              <Button href="/projects/compatriot-v3/" variant="line" icon={<Icon name="arrow" />}>
                Open the project
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
