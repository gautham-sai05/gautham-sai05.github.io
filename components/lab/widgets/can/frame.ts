/**
 * CAN 2.0A (standard, 11-bit identifier) data frame encoding.
 * Pure functions: no DOM, no React.
 *
 * Bit values are logic levels on the bus: 0 = dominant, 1 = recessive.
 */

export type Bit = 0 | 1;

export type WireBit = {
  bit: Bit;
  /** Field label, e.g. SOF, ID10, RTR, DLC3, D0.7, CRC14, stuff, ACK, EOF. */
  label: string;
};

/** CRC-15/CAN, polynomial 0x4599, computed over SOF through the data field. */
export function crc15(bits: readonly Bit[]): number {
  let crc = 0;
  for (const b of bits) {
    const next = b ^ ((crc >> 14) & 1);
    crc = (crc << 1) & 0x7fff;
    if (next) crc ^= 0x4599;
  }
  return crc;
}

function pushBits(out: WireBit[], value: number, width: number, label: (i: number) => string) {
  for (let i = width - 1; i >= 0; i--) out.push({ bit: ((value >> i) & 1) as Bit, label: label(i) });
}

/**
 * Build the bits of a standard data frame as they appear on the wire,
 * including stuff bits (after five equal bits, SOF to end of CRC), the CRC
 * delimiter, an ACK slot driven dominant by a receiver, the ACK delimiter and EOF.
 */
export function encodeFrame(id: number, data: readonly number[]): WireBit[] {
  if (id < 0 || id > 0x7ff) throw new RangeError('standard ID must be 0..0x7FF');
  if (data.length > 8) throw new RangeError('DLC must be 0..8');

  const raw: WireBit[] = [{ bit: 0, label: 'SOF' }];
  pushBits(raw, id, 11, (i) => `ID${i}`);
  raw.push({ bit: 0, label: 'RTR' }, { bit: 0, label: 'IDE' }, { bit: 0, label: 'r0' });
  pushBits(raw, data.length, 4, (i) => `DLC${i}`);
  data.forEach((byte, n) => pushBits(raw, byte & 0xff, 8, (i) => `D${n}.${i}`));
  const crc = crc15(raw.map((b) => b.bit));
  pushBits(raw, crc, 15, (i) => `CRC${i}`);

  // Bit stuffing over SOF..CRC.
  const out: WireBit[] = [];
  let run = 0;
  let last: Bit | -1 = -1;
  for (const b of raw) {
    out.push(b);
    if (b.bit === last) run++;
    else {
      run = 1;
      last = b.bit;
    }
    if (run === 5) {
      const s = (1 - b.bit) as Bit;
      out.push({ bit: s, label: 'stuff' });
      last = s;
      run = 1;
    }
  }

  out.push({ bit: 1, label: 'CRCdel' }, { bit: 0, label: 'ACK' }, { bit: 1, label: 'ACKdel' });
  for (let i = 0; i < 7; i++) out.push({ bit: 1, label: 'EOF' });
  return out;
}

/** Index just past the RTR bit: the end of the arbitration field. */
export function arbitrationEnd(bits: readonly WireBit[]): number {
  return bits.findIndex((b) => b.label === 'RTR') + 1;
}

/** Bytes of a C string, as CAN.write(char) would send them. */
export const asciiBytes = (s: string) => [...s].map((c) => c.charCodeAt(0) & 0xff);

export const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');
export const hex3 = (n: number) => n.toString(16).toUpperCase().padStart(3, '0');
export const printable = (bytes: readonly number[]) =>
  bytes.map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.')).join('');

/**
 * sender.ino and tool.ino build the payload with
 *   char rpm[8]; snprintf(rpm, sizeof(rpm), "rpm=%d", r);
 * so at most 7 characters reach the bus.
 */
export function rpmPayload(value: number): string {
  return `rpm=${Math.trunc(value)}`.slice(0, 7);
}
