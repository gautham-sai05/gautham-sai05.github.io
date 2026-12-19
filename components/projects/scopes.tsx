import type { ReactNode } from 'react';
import { analogPath, digitalPath, encodeCan, encodeUart, mulberry32, type DigitalChannel, type Level } from '@/lib/signals';

/**
 * One small instrument view per project, built from real encodings where the
 * project has a protocol to show (UART 8N1, CAN 2.0A with CRC-15 and stuffing,
 * the BLE advertising access address). Analog shapes are simulated and say so.
 * Pure and deterministic: the server and the client draw the same picture.
 */

/** Width of every trace area, in SVG units (= CSS px in the preview). */
export const W = 360;

export type ScopeRow = {
  id: string;
  name: string;
  color: string;
  h: number;
  body: ReactNode;
  /** Draw twice and scroll left forever; the body must start and end on the same level. */
  scroll?: boolean;
};

export type Scope = {
  title: string;
  rows: ScopeRow[];
  readout: string[];
  /** A single compact channel for the inline strip on touch screens (viewBox W x 28, stretched). */
  strip: { color: string; body: ReactNode };
};

const C = {
  uart: 'var(--ch-uart)',
  can: 'var(--ch-can)',
  pwr: 'var(--ch-pwr)',
  clk: 'var(--ch-clk)',
  sig: 'var(--ch-sig)',
  ink: 'var(--scope-ink)',
  ink2: 'var(--scope-ink-2)',
  grid: 'var(--scope-grid)',
};

const hex = (n: number, w = 2) => n.toString(16).toUpperCase().padStart(w, '0');

const Trace = ({ d, color, width = 1.25, dash }: { d: string; color: string; width?: number; dash?: string }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeDasharray={dash} />
);

const Label = ({ x, y, children, anchor = 'middle', color = C.ink2 }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end'; color?: string }) => (
  <text x={x} y={y} fill={color} fontSize={7.5} textAnchor={anchor} style={{ fontFamily: 'var(--font-mono), ui-monospace, monospace' }}>
    {children}
  </text>
);

/** Pad a digital channel with idle-high bits so it fills the window and loops cleanly. */
function padIdle(ch: DigitalChannel, total: number): Level[] {
  const bits = ch.bits.slice();
  while (bits.length < total) bits.push(1);
  return bits;
}

/** Field labels under a channel, with a short bracket over each span. */
function fieldMarks(ch: DigitalChannel, scale: number, y: number, pick: (label: string) => string | null, color = C.ink2) {
  return ch.annotations
    .filter((a) => !a.minor)
    .map((a, i) => {
      const text = pick(a.label);
      if (text === null) return null;
      const x0 = a.start * scale + 0.8;
      const x1 = a.end * scale - 0.8;
      return (
        <g key={i}>
          <path d={`M${x0} ${y - 9}v2H${x1}v-2`} fill="none" stroke={C.grid} strokeWidth={1} />
          <Label x={(x0 + x1) / 2} y={y} color={color}>
            {text}
          </Label>
        </g>
      );
    });
}

function stuffMarks(ch: DigitalChannel, scale: number, y: number) {
  return ch.annotations
    .filter((a) => a.minor && a.label === 'S')
    .map((a, i) => <circle key={i} cx={(a.start + 0.5) * scale} cy={y} r={1.3} fill={C.sig} />);
}

/** BLE advertising: one short burst on each of channels 37, 38 and 39. */
function advBursts(h: number, x0: number, gap: number) {
  return [37, 38, 39].map((ch, i) => {
    const x = x0 + i * gap;
    return (
      <g key={ch}>
        <rect x={x} y={4} width={22} height={h - 16} rx={1} fill={C.can} opacity={0.85} />
        <Label x={x + 11} y={h - 3}>
          ch {ch}
        </Label>
      </g>
    );
  });
}

/* ---------------------------------------------------------------- per project */

function canToolkit(): Scope {
  const data = [...'rpm=805'].map((c) => c.charCodeAt(0));
  const ch = encodeCan(0x12, data, 500000, 0);
  const total = ch.bits.length + 10;
  const bits = padIdle(ch, total);
  const s = W / total;
  const crc = ch.annotations.find((a) => a.label === 'CRC')?.detail.replace('crc ', '') ?? '';
  const dominant = bits.map((b) => (1 - b) as Level);
  const pick = (l: string) => {
    if (l === 'ID') return '0x012';
    if (l === 'DLC') return '7';
    if (l === 'CRC') return 'crc';
    if (l === 'ACK') return 'ack';
    if (/^D\d$/.test(l)) return String.fromCharCode(data[Number(l.slice(1))]);
    return null;
  };
  return {
    title: 'CAN 2.0A, 500 kbps',
    rows: [
      {
        id: 'D1',
        name: 'RX',
        color: C.can,
        h: 48,
        scroll: true,
        body: (
          <>
            <Trace d={digitalPath(bits, s, 0, 8, 28)} color={C.can} />
            {stuffMarks(ch, s, 4)}
            {fieldMarks(ch, s, 43, pick)}
          </>
        ),
      },
      {
        id: 'A0',
        name: 'CANH/L',
        color: C.clk,
        h: 38,
        scroll: true,
        body: (
          <>
            <Trace d={digitalPath(dominant, s, 0, 6, 19)} color={C.clk} />
            <Trace d={digitalPath(bits, s, 0, 19, 32)} color={C.ink2} />
          </>
        ),
      },
    ],
    readout: [`ID 0x012  [7]  ${data.map((b) => hex(b)).join(' ')}`, `"rpm=805"  crc ${crc}`],
    strip: { color: C.can, body: <Trace d={digitalPath(bits, s, 0, 5, 23)} color={C.can} /> },
  };
}

function compatriot(): Scope {
  const uart = encodeUart('CompatrIoT', 115200, 0, 4, 1);
  const uTotal = uart.bits.length + 4;
  const us = W / uTotal;
  const uBits = padIdle(uart, uTotal);
  // A UDS DiagnosticSessionControl request in an ISO-TP single frame. Illustrative.
  const uds = [0x02, 0x10, 0x03, 0x55, 0x55, 0x55, 0x55, 0x55];
  const can = encodeCan(0x7e0, uds, 500000, 0);
  const cTotal = can.bits.length + 8;
  const cs = W / cTotal;
  const cBits = padIdle(can, cTotal);
  return {
    title: 'UART + CAN',
    rows: [
      {
        id: 'D0',
        name: 'UART',
        color: C.uart,
        h: 46,
        scroll: true,
        body: (
          <>
            <Trace d={digitalPath(uBits, us, 0, 8, 28)} color={C.uart} />
            {fieldMarks(uart, us, 42, (l) => l, C.uart)}
          </>
        ),
      },
      {
        id: 'D1',
        name: 'CAN',
        color: C.can,
        h: 46,
        scroll: true,
        body: (
          <>
            <Trace d={digitalPath(cBits, cs, 0, 8, 28)} color={C.can} />
            {stuffMarks(can, cs, 4)}
            {fieldMarks(can, cs, 42, (l) => (l === 'ID' ? '0x7E0' : l === 'D1' ? '10' : l === 'D2' ? '03' : l === 'CRC' ? 'crc' : null))}
          </>
        ),
      },
    ],
    readout: ['UART 115200 8N1  "CompatrIoT"', 'CAN 0x7E0  02 10 03  UDS session control'],
    strip: { color: C.uart, body: <Trace d={digitalPath(uBits, us, 0, 5, 23)} color={C.uart} /> },
  };
}

function vanguard(): Scope {
  const N = 900;
  const lead = 0.04;
  const tail = 0.1;
  const span = 1 - lead - tail;
  const symbols = [0, 0, 0, 0.37]; // three preamble up-chirps, one data symbol (cyclic shift)
  const fmin = 3;
  const fmax = 15;
  const wave: number[] = [];
  const freq: (number | null)[] = [];
  let phase = 0;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    if (t < lead || t > 1 - tail) {
      wave.push(0.5);
      freq.push(null);
      continue;
    }
    const pos = ((t - lead) / span) * symbols.length;
    const sym = Math.min(symbols.length - 1, Math.floor(pos));
    const u = (pos - sym + symbols[sym]) % 1;
    const f = fmin + (fmax - fmin) * u;
    phase += (2 * Math.PI * f * symbols.length) / (N * span);
    wave.push(0.5 + 0.42 * Math.sin(phase));
    freq.push(u);
  }
  let saw = '';
  let prev: number | null = null;
  freq.forEach((u, i) => {
    const x = ((i / (N - 1)) * W).toFixed(1);
    if (u === null) {
      prev = null;
      return;
    }
    const y = (30 - u * 24).toFixed(1);
    saw += prev === null || u < prev ? `M${x} ${y}` : `L${x} ${y}`;
    prev = u;
  });
  return {
    title: 'LoRa chirp + BLE',
    rows: [
      { id: 'A0', name: 'I', color: C.uart, h: 46, scroll: true, body: <Trace d={analogPath(wave, W, 5, 41)} color={C.uart} width={1} /> },
      { id: 'A1', name: 'f(t)', color: C.clk, h: 36, scroll: true, body: <Trace d={saw} color={C.clk} /> },
      { id: 'D0', name: 'BLE', color: C.can, h: 30, body: advBursts(30, 210, 46) },
    ],
    readout: ['LoRa 433 MHz: 3 up-chirps, 1 shifted symbol', 'BLE adv on ch 37, 38, 39'],
    strip: { color: C.uart, body: <Trace d={analogPath(wave, W, 3, 25)} color={C.uart} width={1} /> },
  };
}

function rf(): Scope {
  const rnd = mulberry32(11);
  const gauss = () => {
    const u = Math.max(1e-9, rnd());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
  };
  // 16-QAM at 20 dB SNR: Es = 10, sigma per axis = sqrt(10 / (2 * 100)).
  const sigma = Math.sqrt(10 / 200);
  // A device's fingerprint: small I/Q gain imbalance and phase skew.
  const gain = 1.06;
  const skew = (4 * Math.PI) / 180;
  const box = 128;
  const cx = 8 + box / 2;
  const cy = 6 + box / 2;
  const k = box / 9;
  const levels = [-3, -1, 1, 3];
  const groups: ReactNode[][] = [[], [], [], []];
  let n = 0;
  for (const i of levels)
    for (const q of levels)
      for (let r = 0; r < 7; r++) {
        const I = i * gain + gauss() * sigma;
        const Q = q + I * Math.sin(skew) + gauss() * sigma;
        groups[n % 4].push(<circle key={n} cx={(cx + I * k).toFixed(1)} cy={(cy - Q * k).toFixed(1)} r={1.25} fill={C.clk} />);
        n++;
      }

  const spec = (seed: number) => {
    const rr = mulberry32(seed);
    const vals: number[] = [];
    const K = 140;
    for (let i = 0; i < K; i++) {
      const f = -15 + (30 * i) / (K - 1); // MHz
      const band = 1 / (1 + Math.exp((Math.abs(f) - 8.4) * 2.2));
      const dc = 0.22 * Math.exp(-((f / 0.35) ** 2));
      vals.push(0.1 + 0.68 * band - dc * band + (rr() - 0.5) * (0.04 + 0.05 * band));
    }
    return vals;
  };
  const sx = 154;
  const sw = W - sx - 4;
  const specA = analogPath(spec(3), sw, 12, 128);
  const specB = analogPath(spec(4), sw, 12, 128);

  return {
    title: 'I/Q + spectrum, simulated',
    rows: [
      {
        id: 'IQ',
        name: '16-QAM',
        color: C.clk,
        h: 142,
        body: (
          <>
            <rect x={8} y={6} width={box} height={box} fill="none" stroke={C.grid} />
            <path d={`M${cx} 6V${6 + box}M8 ${cy}H${8 + box}`} stroke={C.grid} />
            {groups.map((g, i) => (
              <g key={i} className="pj-flick" style={{ animationDelay: `${i * -300}ms` }}>
                {g}
              </g>
            ))}
            <g transform={`translate(${sx} 0)`}>
              <path d={`M0 128H${sw}M${sw / 2} 12V128`} stroke={C.grid} />
              <g className="pj-flick">
                <Trace d={specA} color={C.can} width={1} />
              </g>
              <g className="pj-flick" style={{ animationDelay: '-600ms' }}>
                <Trace d={specB} color={C.can} width={1} />
              </g>
              <Label x={sw * (6.7 / 30)} y={139}>
                −8.3
              </Label>
              <Label x={sw / 2} y={139}>
                0 MHz
              </Label>
              <Label x={sw * (23.3 / 30)} y={139}>
                +8.3
              </Label>
            </g>
          </>
        ),
      },
    ],
    readout: ['802.11g OFDM, 16-QAM, 20 dB SNR', 'Random Forest 89.04% at 20 dB'],
    strip: { color: C.can, body: <Trace d={analogPath(spec(3), W, 3, 26)} color={C.can} width={1} /> },
  };
}

function glove(): Scope {
  // Two seconds of hand acceleration, high-passed, in g. Simulated.
  const N = 640;
  const T = 2;
  const rnd = mulberry32(5);
  const f = 5.5;
  const on = 0.38;
  const off = 1.62;
  const thr = 0.08;
  const range = 0.2;
  const a: number[] = [];
  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * T;
    const env = Math.min(1, Math.max(0, (t - on) / 0.12)) * Math.min(1, Math.max(0, (off - t) / 0.12));
    a.push(0.135 * env * Math.sin(2 * Math.PI * f * (t - on)) + (rnd() - 0.5) * 0.02);
  }
  const first = a.findIndex((v) => Math.abs(v) > thr);
  let last = -1;
  a.forEach((v, i) => {
    if (Math.abs(v) > thr) last = i;
  });
  const top = 4;
  const bottom = 56;
  const y = (g: number) => (top + ((range - g) / (2 * range)) * (bottom - top)).toFixed(1);
  const norm = a.map((v) => (v + range) / (2 * range));
  // Motor PWM: on from the first crossing until the band goes quiet.
  const x0 = (first / (N - 1)) * W + 4;
  const x1 = Math.min(W - 6, (last / (N - 1)) * W + 14);
  let pwm = `M0 24H${x0.toFixed(1)}`;
  for (let x = x0; x < x1; x += 5) pwm += `V8H${Math.min(x + 3, x1).toFixed(1)}V24H${Math.min(x + 5, x1).toFixed(1)}`;
  pwm += `H${W}`;
  return {
    title: 'IMU + motor PWM, simulated',
    rows: [
      {
        id: 'A0',
        name: 'accel',
        color: C.pwr,
        h: 60,
        scroll: true,
        body: (
          <>
            <path d={`M0 ${y(thr)}H${W}M0 ${y(-thr)}H${W}`} stroke={C.sig} strokeDasharray="3 3" strokeWidth={1} />
            <Trace d={analogPath(norm, W, top, bottom)} color={C.pwr} width={1.1} />
          </>
        ),
      },
      { id: 'D0', name: 'PWM', color: C.ink, h: 30, scroll: true, body: <Trace d={pwm} color={C.ink} width={1} /> },
    ],
    readout: ['5.5 Hz tremor, 4–7 Hz band', 'threshold ±0.08 g → PWM'],
    strip: {
      color: C.pwr,
      body: (
        <>
          <path d={`M0 ${(3 + ((range - thr) / (2 * range)) * 22).toFixed(1)}H${W}`} stroke={C.sig} strokeDasharray="3 3" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <Trace d={analogPath(norm, W, 3, 25)} color={C.pwr} width={1} />
        </>
      ),
    },
  };
}

function theyyam(): Scope {
  const N = 300;
  const rnd = mulberry32(9);
  const light: number[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const dark = 1 / (1 + Math.exp(-(t - 0.3) * 40)) - 1 / (1 + Math.exp(-(t - 0.78) * 40));
    light.push(0.82 - 0.66 * dark + (rnd() - 0.5) * 0.03);
  }
  const bits = light.map((v) => (v < 0.45 ? 1 : 0) as Level);
  return {
    title: 'LDR + BC547, simulated',
    rows: [
      { id: 'A0', name: 'LDR', color: C.uart, h: 50, scroll: true, body: <Trace d={analogPath(light, W, 4, 46)} color={C.uart} /> },
      {
        id: 'D0',
        name: 'eyes',
        color: C.sig,
        h: 32,
        scroll: true,
        body: <Trace d={digitalPath(bits, W / N, 0, 6, 26)} color={C.sig} />,
      },
    ],
    readout: ['light falls below the LDR threshold', 'BC547 switches the eye LEDs on'],
    strip: { color: C.uart, body: <Trace d={analogPath(light, W, 3, 25)} color={C.uart} /> },
  };
}

function budslab(): Scope {
  const rnd = mulberry32(21);
  const slots = 48;
  const sw = W / slots;
  const hops = Array.from({ length: slots }, () => Math.floor(rnd() * 79));
  const draw = (h: number, size: number) =>
    hops.map((c, i) => <rect key={i} x={(i * sw + 1).toFixed(1)} y={(4 + (c / 78) * (h - 8 - size)).toFixed(1)} width={(sw - 2).toFixed(1)} height={size} fill={C.can} />);
  return {
    title: 'BR/EDR hopping, illustrative',
    rows: [
      {
        id: 'RF',
        name: 'ch 0–78',
        color: C.can,
        h: 96,
        scroll: true,
        body: (
          <>
            {[0.25, 0.5, 0.75].map((p) => (
              <path key={p} d={`M0 ${(4 + p * 84).toFixed(1)}H${W}`} stroke={C.grid} />
            ))}
            {draw(96, 3)}
          </>
        ),
      },
    ],
    readout: ['79 channels, 1600 hops/s', 'SDP recon, phase 1 of 8'],
    strip: { color: C.can, body: <>{draw(28, 2)}</> },
  };
}

function peerdrop(): Scope {
  // BLE 1M advertising packet start: preamble, access address 0x8E89BED6, header (ADV_IND). LSB first.
  const bytes = [0xaa, 0xd6, 0xbe, 0x89, 0x8e, 0x00];
  const lead = 6;
  const bits: Level[] = Array(lead).fill(1);
  for (const b of bytes) for (let i = 0; i < 8; i++) bits.push(((b >> i) & 1) as Level);
  while (bits.length < lead + 48 + 8) bits.push(1);
  const s = W / bits.length;
  const span = (from: number, to: number, text: string) => {
    const x0 = (lead + from) * s + 0.8;
    const x1 = (lead + to) * s - 0.8;
    return (
      <g key={text}>
        <path d={`M${x0} 33v2H${x1}v-2`} fill="none" stroke={C.grid} />
        <Label x={(x0 + x1) / 2} y={44}>
          {text}
        </Label>
      </g>
    );
  };
  return {
    title: 'BLE 1M advertising',
    rows: [
      {
        id: 'D0',
        name: 'GFSK',
        color: C.can,
        h: 48,
        body: (
          <>
            <Trace d={digitalPath(bits, s, 0, 6, 26)} color={C.can} />
            {span(0, 8, 'preamble')}
            {span(8, 40, 'access address 0x8E89BED6')}
            {span(40, 48, 'hdr')}
          </>
        ),
      },
      { id: 'D1', name: 'adv', color: C.can, h: 30, body: advBursts(30, 60, 100) },
    ],
    readout: ['BLE 1M, access address 0x8E89BED6', 'adv on ch 37, 38, 39'],
    strip: { color: C.can, body: <Trace d={digitalPath(bits, s, 0, 5, 23)} color={C.can} /> },
  };
}

function auralis(): Scope {
  const N = 600;
  const ch = (seed: number, pan: number) => {
    const rnd = mulberry32(seed);
    const v: number[] = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const beat = 0.35 + 0.65 * Math.exp(-((t * 6) % 1) * 3.2);
      const x = Math.sin(t * 2 * Math.PI * 44) * 0.55 + Math.sin(t * 2 * Math.PI * 71 + pan) * 0.3 + (rnd() - 0.5) * 0.35;
      v.push(0.5 + 0.44 * beat * x * (i === 0 || i === N - 1 ? 0 : 1));
    }
    return v;
  };
  const L = ch(2, 0);
  const R = ch(3, 1.1);
  return {
    title: 'PCM stereo, illustrative',
    rows: [
      { id: 'L', name: 'left', color: C.clk, h: 42, scroll: true, body: <Trace d={analogPath(L, W, 4, 38)} color={C.clk} width={0.9} /> },
      { id: 'R', name: 'right', color: C.can, h: 42, scroll: true, body: <Trace d={analogPath(R, W, 4, 38)} color={C.can} width={0.9} /> },
    ],
    readout: ['MPRIS  PlaybackStatus: Playing'],
    strip: { color: C.clk, body: <Trace d={analogPath(L, W, 3, 25)} color={C.clk} width={0.9} /> },
  };
}

/** Anything without its own view: its name, sent over UART. */
function fallback(name: string): Scope {
  const uart = encodeUart(name.slice(0, 12), 115200, 0, 4, 1);
  const total = uart.bits.length + 4;
  const s = W / total;
  const bits = padIdle(uart, total);
  return {
    title: 'UART 115200 8N1',
    rows: [
      {
        id: 'D0',
        name: 'UART',
        color: C.uart,
        h: 46,
        scroll: true,
        body: (
          <>
            <Trace d={digitalPath(bits, s, 0, 8, 28)} color={C.uart} />
            {fieldMarks(uart, s, 42, (l) => l, C.uart)}
          </>
        ),
      },
    ],
    readout: [`"${name.slice(0, 12)}"`],
    strip: { color: C.uart, body: <Trace d={digitalPath(bits, s, 0, 5, 23)} color={C.uart} /> },
  };
}

const builders: Record<string, () => Scope> = {
  'can-bus-security-toolkit': canToolkit,
  'compatriot-v3': compatriot,
  'vanguard-badge': vanguard,
  'rf-fingerprinting': rf,
  'smart-anti-tremor-glove': glove,
  'theyyam-badge': theyyam,
  budslab,
  peerdrop,
  auralis,
};

const cache = new Map<string, Scope>();

export function scopeFor(key: string, title: string): Scope {
  let s = cache.get(key);
  if (!s) {
    s = (builders[key] ?? (() => fallback(title)))();
    cache.set(key, s);
  }
  return s;
}
