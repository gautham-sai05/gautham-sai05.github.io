/**
 * Real protocol encodings for the hero capture. Pure functions, deterministic,
 * shared by the server render (static SVG) and the client (cursor readout).
 */

export type Level = 0 | 1;

export type Annotation = {
  start: number; // in bit-times of the channel
  end: number;
  label: string;
  detail: string;
  /** For UART: index of the character in the decoded string. */
  charIndex?: number;
  /** Marks a CAN stuff bit or similar. */
  minor?: boolean;
};

export type DigitalChannel = {
  bits: Level[];
  annotations: Annotation[];
  /** Seconds per bit. */
  bitTime: number;
  /** Start offset in seconds within the shared window. */
  offset: number;
};

const hex = (n: number, w = 2) => '0x' + n.toString(16).toUpperCase().padStart(w, '0');

/** UART 8N1, LSB first, idle high, `gap` idle bits between bytes. */
export function encodeUart(text: string, baud: number, offset: number, lead = 4, gap = 1): DigitalChannel {
  const bits: Level[] = [];
  const annotations: Annotation[] = [];
  for (let i = 0; i < lead; i++) bits.push(1);
  [...text].forEach((ch, charIndex) => {
    const code = ch.charCodeAt(0);
    const start = bits.length;
    bits.push(0); // start bit
    for (let b = 0; b < 8; b++) bits.push(((code >> b) & 1) as Level);
    bits.push(1); // stop bit
    annotations.push({
      start,
      end: bits.length,
      label: ch === ' ' ? 'SP' : ch,
      detail: `${hex(code)} '${ch}'`,
      charIndex,
    });
    for (let g = 0; g < gap; g++) bits.push(1);
  });
  for (let i = 0; i < 3; i++) bits.push(1);
  return { bits, annotations, bitTime: 1 / baud, offset };
}

/** CRC-15/CAN over a bit sequence. */
export function crc15(bits: Level[]): number {
  let crc = 0;
  for (const bit of bits) {
    const next = bit ^ ((crc >> 14) & 1);
    crc = (crc << 1) & 0x7fff;
    if (next) crc ^= 0x4599;
  }
  return crc;
}

const toBits = (value: number, width: number): Level[] =>
  Array.from({ length: width }, (_, i) => ((value >> (width - 1 - i)) & 1) as Level);

/**
 * A CAN 2.0A data frame with real CRC and bit stuffing. Dominant = 0.
 * Returns logic levels as seen on the controller's RX pin.
 */
export function encodeCan(id: number, data: number[], bitrate: number, offset: number, lead = 3): DigitalChannel {
  type Field = { name: string; bits: Level[]; detail: string };
  const fields: Field[] = [
    { name: 'SOF', bits: [0], detail: 'start of frame' },
    { name: 'ID', bits: toBits(id, 11), detail: `identifier ${hex(id, 3)}` },
    { name: 'RTR', bits: [0], detail: 'data frame' },
    { name: 'IDE', bits: [0], detail: 'standard 11-bit ID' },
    { name: 'r0', bits: [0], detail: 'reserved' },
    { name: 'DLC', bits: toBits(data.length, 4), detail: `length ${data.length}` },
    ...data.map((byte, i) => ({
      name: `D${i}`,
      bits: toBits(byte, 8),
      detail: `data[${i}] ${hex(byte)} '${String.fromCharCode(byte)}'`,
    })),
  ];
  const crcInput = fields.flatMap((f) => f.bits);
  const crc = crc15(crcInput);
  fields.push({ name: 'CRC', bits: toBits(crc, 15), detail: `crc ${hex(crc, 4)}` });

  const bits: Level[] = [];
  const annotations: Annotation[] = [];
  for (let i = 0; i < lead; i++) bits.push(1);

  // Stuffing applies from SOF through CRC.
  let run = 0;
  let last: Level | null = null;
  for (const f of fields) {
    const start = bits.length;
    for (const b of f.bits) {
      bits.push(b);
      run = b === last ? run + 1 : 1;
      last = b;
      if (run === 5) {
        const s = (1 - b) as Level;
        annotations.push({ start: bits.length, end: bits.length + 1, label: 'S', detail: 'stuff bit', minor: true });
        bits.push(s);
        last = s;
        run = 1;
      }
    }
    annotations.push({ start, end: bits.length, label: f.name, detail: f.detail });
  }
  const tail: [string, Level[], string][] = [
    ['DEL', [1], 'CRC delimiter'],
    ['ACK', [0], 'acknowledged by ECU B'],
    ['DEL', [1], 'ACK delimiter'],
    ['EOF', [1, 1, 1, 1, 1, 1, 1], 'end of frame'],
  ];
  for (const [name, b, detail] of tail) {
    const start = bits.length;
    bits.push(...b);
    annotations.push({ start, end: bits.length, label: name, detail, minor: name === 'DEL' });
  }
  for (let i = 0; i < 3; i++) bits.push(1);
  return { bits, annotations, bitTime: 1 / bitrate, offset };
}

/** Small seeded PRNG so server and client draw the same noise. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A simulated power trace of AES-128 on a small MCU: an initial key add, then
 * ten rounds (the last without MixColumns). Values 0..1, higher = more current.
 * Illustrative, not a recording.
 */
export function powerTrace(samples: number, seed = 7): { values: number[]; rounds: { start: number; end: number; label: string }[] } {
  const rnd = mulberry32(seed);
  const values: number[] = [];
  const rounds: { start: number; end: number; label: string }[] = [];
  const lead = Math.round(samples * 0.04);
  const keyAdd = Math.round(samples * 0.05);
  const roundLen = Math.floor((samples - lead * 2 - keyAdd) / 9.7);
  const segments: { label: string; len: number; mix: boolean }[] = [{ label: 'AddRoundKey', len: keyAdd, mix: false }];
  for (let r = 1; r <= 10; r++) segments.push({ label: `Round ${r}`, len: r === 10 ? Math.round(roundLen * 0.7) : roundLen, mix: r !== 10 });

  for (let i = 0; i < lead; i++) values.push(0.18 + rnd() * 0.04);
  for (const seg of segments) {
    const start = values.length;
    for (let i = 0; i < seg.len; i++) {
      const p = i / seg.len;
      const clock = (i % 4 === 0 ? 0.12 : 0) + (i % 2 === 0 ? 0.04 : 0);
      // SubBytes burst, ShiftRows dip, MixColumns hump, AddRoundKey spikes.
      let shape = 0.3;
      if (p < 0.38) shape += 0.22 + 0.12 * Math.sin(p * 60);
      else if (p < 0.48) shape += 0.05;
      else if (seg.mix && p < 0.82) shape += 0.3 * Math.sin(((p - 0.48) / 0.34) * Math.PI);
      else shape += 0.14 + (i % 3 === 0 ? 0.12 : 0);
      values.push(Math.min(1, shape + clock + (rnd() - 0.5) * 0.07));
    }
    rounds.push({ start, end: values.length, label: seg.label });
  }
  while (values.length < samples) values.push(0.18 + rnd() * 0.04);
  return { values: values.slice(0, samples), rounds };
}

/** SVG path for a digital channel, x in bit units, y 0 (high) .. 1 (low) mapped to [top, bottom]. */
export function digitalPath(bits: Level[], scaleX: number, x0: number, top: number, bottom: number): string {
  const end = x0 + bits.length * scaleX;
  let out = '';
  let prev: Level | null = null;
  bits.forEach((b, i) => {
    const x = (x0 + i * scaleX).toFixed(2);
    const y = b ? top : bottom;
    if (prev === null) out += `M${x} ${y}`;
    else if (prev !== b) out += `H${x}V${y}`;
    prev = b;
  });
  out += `H${end.toFixed(2)}`;
  return out;
}

export function analogPath(values: number[], width: number, top: number, bottom: number): string {
  const step = width / (values.length - 1);
  return values
    .map((v, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)} ${(bottom - v * (bottom - top)).toFixed(1)}`)
    .join('');
}

/* ------------------------------------------------------------------ the capture */

export const HERO_TEXT = 'GAUTHAM SAI';
export const UART_BAUD = 460800;
export const CAN_BITRATE = 500000;
/** Total window, seconds. */
export const WINDOW = 290e-6;

const rpm = [...'rpm=805'].map((c) => c.charCodeAt(0));

export const capture = {
  uart: encodeUart(HERO_TEXT, UART_BAUD, 0),
  can: encodeCan(0x12, rpm, CAN_BITRATE, 26e-6),
  power: powerTrace(720),
};

/** Fraction 0..1 of the window where a channel bit index starts. */
export const bitToFrac = (ch: DigitalChannel, bit: number) => (ch.offset + bit * ch.bitTime) / WINDOW;
export const fracToBit = (ch: DigitalChannel, frac: number) => (frac * WINDOW - ch.offset) / ch.bitTime;
