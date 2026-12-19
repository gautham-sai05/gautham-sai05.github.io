/**
 * Bus simulation for the CAN security bench: ECU A (sender.ino), ECU B
 * (reader.ino) and the tool node (tool.ino) on one 500 kbps bus.
 *
 * Time is counted in bit times (1 tick = 1 bit = 2 us at 500 kbps). The UI
 * plays the bus back slowed down; the sketches' own delays (delay(1000) in
 * sender.ino) are kept in wall-clock time, see TICKS_PER_SECOND.
 *
 * Modelled: SOF hard sync, bitwise arbitration on the 11-bit ID and RTR
 * (wired-AND, lowest ID wins), losers retrying once the bus is idle again
 * (after the 3-bit intermission), bit stuffing and CRC-15 in frame length,
 * and the rare case of two nodes sending the same ID with different data
 * (bit error, error frame, both retry).
 * Not modelled: error counters / bus-off, overload frames, bit timing segments.
 */

import { arbitrationEnd, asciiBytes, encodeFrame, rpmPayload, type Bit, type WireBit } from './frame';

export const BITRATE = 500_000;
/** Bus bits per second of wall-clock time on screen. */
export const TICKS_PER_SECOND = 400;
export const SLOWDOWN = BITRATE / TICKS_PER_SECOND;

export const ID_RPM = 0x12;
export const ID_TOOL = 0x1;

export type NodeId = 'A' | 'B' | 'T';
export type ToolMode = 'sniff' | 'dos' | 'inject';
export type FrameKind = 'rpm' | 'flood' | 'hp' | 'spoof';

export const NODE_NAME: Record<NodeId, string> = { A: 'ECU A', B: 'ECU B', T: 'Tool' };

export type TxFrame = {
  id: number;
  data: number[];
  src: NodeId;
  kind: FrameKind;
  bits: WireBit[];
};

export type LogEntry = {
  seq: number;
  /** Tick at end of frame. */
  t: number;
  kind: FrameKind | 'error';
  id: number;
  data: number[];
  src: NodeId[];
  /** Frame not sent by the node that owns this ID (0x12 belongs to ECU A). */
  spoofed: boolean;
  note?: string;
};

export type ArbColumn = {
  label: string;
  /** Bit each contender drives; null once it has lost and only listens. */
  drive: Partial<Record<NodeId, Bit | null>>;
  bus: Bit;
  /** A contender sent recessive and read dominant here. */
  lost: NodeId[];
};

export type Contest = {
  seq: number;
  t: number;
  contenders: { node: NodeId; id: number }[];
  winner: NodeId;
  columns: ArbColumn[];
  /** Index into columns where the first loser backed off, -1 if none. */
  lostAt: number;
};

type Queued = { frame: TxFrame; gap: number; readyAt: number };

type BusSegment =
  | { kind: 'frame'; frame: TxFrame; txers: NodeId[]; start: number; end: number }
  | { kind: 'error'; ids: number[]; start: number; end: number; frame: TxFrame };

export type SimConfig = {
  /** sender.ino: delay(1000) after each frame. */
  periodA: number;
  /** Tool reload time between flood frames. Shorter than the 3-bit intermission, so a flood frame is always ready. */
  floodReload: number;
  /** Tool reload time before each injected frame (SPI load of a longer frame). */
  injectReload: number;
  logCap: number;
};

export const DEFAULT_CONFIG: SimConfig = {
  periodA: TICKS_PER_SECOND,
  floodReload: 2,
  injectReload: 24,
  logCap: 200,
};

export function makeFrame(id: number, data: number[], src: NodeId, kind: FrameKind): TxFrame {
  return { id, data, src, kind, bits: encodeFrame(id, data) };
}

/**
 * Bit-by-bit arbitration between frames that start on the same SOF.
 * Returns the columns from SOF to RTR, the winner(s), and who lost where.
 */
export function arbitrate(entries: { node: NodeId; frame: TxFrame }[]): {
  columns: ArbColumn[];
  winners: NodeId[];
  lostAt: number;
} {
  const active = new Set(entries.map((e) => e.node));
  const columns: ArbColumn[] = [];
  let lostAt = -1;
  const ref = entries[0].frame.bits;
  const end = Math.max(...entries.map((e) => arbitrationEnd(e.frame.bits)));
  for (let k = 0; k < end; k++) {
    const drive: ArbColumn['drive'] = {};
    let bus: Bit = 1;
    let label = ref[k]?.label ?? '';
    for (const e of entries) {
      if (!active.has(e.node)) {
        drive[e.node] = null;
        continue;
      }
      const b = e.frame.bits[k];
      drive[e.node] = b.bit;
      label = b.label;
      if (b.bit === 0) bus = 0;
    }
    const lost: NodeId[] = [];
    for (const e of entries) {
      if (active.has(e.node) && drive[e.node] === 1 && bus === 0) lost.push(e.node);
    }
    for (const n of lost) active.delete(n);
    if (lost.length && lostAt < 0) lostAt = k;
    columns.push({ label, drive, bus, lost });
  }
  return { columns, winners: entries.filter((e) => active.has(e.node)).map((e) => e.node), lostAt };
}

export class CanSim {
  readonly cfg: SimConfig;
  t = 0;
  /** Incremented whenever something visible changes (frame start/end, settings). */
  version = 0;
  bus: BusSegment | null = null;
  /** Last finished segment, kept for display after it ends. */
  lastSeg: BusSegment | null = null;
  idleUntil = 0;
  load = 0;

  pot = 805;

  a = {
    pending: null as TxFrame | null,
    pendingSince: 0,
    nextAt: 0,
    tx: 0,
    lostTotal: 0,
    lostPending: 0,
    lastPayload: '',
    transmitting: false,
  };

  b = {
    value: null as string | null,
    at: -1,
    fromNode: 'A' as NodeId,
    rx: 0,
    lastRxAt: -1,
    lines: [] as { seq: number; text: string; spoofed: boolean }[],
  };

  tool = {
    mode: 'sniff' as ToolMode,
    queue: [] as Queued[],
    sent: 0,
    flooded: 0,
    injected: 0,
    seen: 0,
    repeat: false,
    injectValue: 1500,
  };

  log: LogEntry[] = [];
  lastContest: Contest | null = null;
  contests = 0;
  errors = 0;
  private seq = 0;

  constructor(cfg: Partial<SimConfig> = {}) {
    this.cfg = { ...DEFAULT_CONFIG, ...cfg };
  }

  setPot(v: number) {
    this.pot = Math.max(0, Math.min(1023, Math.round(v)));
    this.version++;
  }

  setMode(m: ToolMode) {
    if (m === this.tool.mode) return;
    this.tool.mode = m;
    // Drop frames not yet on the wire. A frame being transmitted finishes.
    const onWire = this.bus?.kind === 'frame' && this.bus.txers.includes('T') ? this.bus.frame : null;
    this.tool.queue = this.tool.queue.filter((q) => q.frame === onWire);
    this.version++;
  }

  setRepeat(on: boolean) {
    this.tool.repeat = on;
    this.version++;
  }

  /** tool.ino mode 3: a high-priority frame on 0x1, then rpm=<k> on 0x12. */
  inject(value: number) {
    if (this.tool.mode !== 'inject') return false;
    this.tool.injectValue = value;
    this.queuePair();
    this.version++;
    return true;
  }

  private queuePair() {
    const k = this.tool.injectValue;
    this.enqueue(makeFrame(ID_TOOL, [0x20], 'T', 'hp'), this.tool.queue.length ? this.cfg.injectReload : 0);
    this.enqueue(makeFrame(ID_RPM, asciiBytes(rpmPayload(k)), 'T', 'spoof'), this.cfg.injectReload);
  }

  private enqueue(frame: TxFrame, gap: number) {
    const q: Queued = { frame, gap, readyAt: Infinity };
    if (this.tool.queue.length === 0) q.readyAt = this.t + gap;
    this.tool.queue.push(q);
  }

  /** Advance n bit times. */
  step(n: number) {
    for (let i = 0; i < n; i++) this.tick();
  }

  tick() {
    const t = this.t;

    if (this.bus && t >= this.bus.end) this.finish(this.bus);

    // ECU A: analogRead, snprintf, CAN.beginPacket(0x12) ... endPacket (blocks until sent).
    if (!this.a.pending && t >= this.a.nextAt) {
      this.a.pending = makeFrame(ID_RPM, asciiBytes(rpmPayload(this.pot)), 'A', 'rpm');
      this.a.pendingSince = t;
      this.a.lostPending = 0;
      this.version++;
    }

    if (this.tool.mode === 'dos' && this.tool.queue.length === 0) {
      this.enqueue(makeFrame(ID_TOOL, [0x20], 'T', 'flood'), 0);
    }

    if (!this.bus && t >= this.idleUntil) this.startOfFrame();

    this.load += ((this.bus ? 1 : 0) - this.load) / TICKS_PER_SECOND;
    this.t = t + 1;
  }

  private startOfFrame() {
    const t = this.t;
    const entries: { node: NodeId; frame: TxFrame }[] = [];
    if (this.a.pending) entries.push({ node: 'A', frame: this.a.pending });
    const head = this.tool.queue[0];
    if (head && head.readyAt <= t) entries.push({ node: 'T', frame: head.frame });
    if (entries.length === 0) return;

    if (entries.length === 1) {
      const e = entries[0];
      this.begin(e.frame, [e.node]);
      return;
    }

    const { columns, winners, lostAt } = arbitrate(entries);
    const losers = entries.filter((e) => !winners.includes(e.node)).map((e) => e.node);
    this.contests++;
    this.lastContest = {
      seq: this.seq++,
      t,
      contenders: entries.map((e) => ({ node: e.node, id: e.frame.id })),
      winner: winners[0],
      columns,
      lostAt,
    };
    if (losers.includes('A')) {
      this.a.lostTotal++;
      this.a.lostPending++;
    }

    if (winners.length === 1) {
      const w = entries.find((e) => e.node === winners[0])!;
      this.begin(w.frame, [w.node]);
      return;
    }

    // Same ID from two nodes: arbitration cannot separate them.
    const [x, y] = entries.filter((e) => winners.includes(e.node));
    const k = x.frame.bits.findIndex((b, i) => b.bit !== y.frame.bits[i]?.bit);
    if (k < 0 && x.frame.bits.length === y.frame.bits.length) {
      // Identical frames merge into one on the wire.
      this.begin(x.frame, winners);
      return;
    }
    // Bit error at the first differing bit, then a 6-bit error flag, up to 6 echoed, 8-bit delimiter.
    const end = t + k + 1 + 6 + 6 + 8;
    this.bus = { kind: 'error', ids: [x.frame.id], start: t, end, frame: x.frame };
    this.a.transmitting = false;
    this.version++;
  }

  private begin(frame: TxFrame, txers: NodeId[]) {
    this.bus = { kind: 'frame', frame, txers, start: this.t, end: this.t + frame.bits.length };
    this.a.transmitting = txers.includes('A');
    this.version++;
  }

  private finish(seg: BusSegment) {
    const t = this.t;
    this.bus = null;
    this.lastSeg = seg;
    this.idleUntil = t + 3; // intermission
    this.a.transmitting = false;
    this.version++;

    if (seg.kind === 'error') {
      this.errors++;
      this.pushLog({
        seq: this.seq++,
        t,
        kind: 'error',
        id: seg.ids[0],
        data: [],
        src: ['A', 'T'],
        spoofed: false,
        note: 'same ID, different data: bit error, error frame, both retry',
      });
      const head = this.tool.queue[0];
      if (head) head.readyAt = t + this.cfg.injectReload;
      return;
    }

    const f = seg.frame;
    const spoofed = f.id === ID_RPM && !seg.txers.includes('A');
    this.pushLog({ seq: this.seq++, t, kind: f.kind, id: f.id, data: f.data, src: seg.txers, spoofed });

    // ECU B (reader.ino) prints every frame it receives.
    const B = this.b;
    B.rx++;
    B.lastRxAt = t;
    const chars = String.fromCharCode(...f.data);
    B.lines.push({ seq: this.seq++, text: `Received packet with id 0x${f.id.toString(16).toUpperCase()} and length ${f.data.length}`, spoofed });
    B.lines.push({ seq: this.seq++, text: chars, spoofed });
    if (B.lines.length > 16) B.lines.splice(0, B.lines.length - 16);
    if (f.id === ID_RPM) {
      B.value = chars;
      B.at = t;
      B.fromNode = seg.txers.includes('A') ? 'A' : 'T';
    }

    if (this.tool.mode === 'sniff') this.tool.seen++;

    if (seg.txers.includes('A')) {
      this.a.pending = null;
      this.a.tx++;
      this.a.lastPayload = chars;
      this.a.lostPending = 0;
      this.a.nextAt = t + this.cfg.periodA;
    }

    if (seg.txers.includes('T')) {
      this.tool.queue.shift();
      this.tool.sent++;
      if (f.kind === 'flood') this.tool.flooded++;
      if (f.kind === 'spoof') this.tool.injected++;
      const next = this.tool.queue[0];
      if (next) next.readyAt = t + next.gap;
      else if (this.tool.mode === 'dos') this.enqueue(makeFrame(ID_TOOL, [0x20], 'T', 'flood'), this.cfg.floodReload);
      else if (this.tool.mode === 'inject' && this.tool.repeat && f.kind === 'spoof') {
        this.enqueue(makeFrame(ID_TOOL, [0x20], 'T', 'hp'), this.cfg.injectReload);
        this.enqueue(makeFrame(ID_RPM, asciiBytes(rpmPayload(this.tool.injectValue)), 'T', 'spoof'), this.cfg.injectReload);
      }
    }
  }

  private pushLog(e: LogEntry) {
    this.log.push(e);
    if (this.log.length > this.cfg.logCap) this.log.splice(0, this.log.length - this.cfg.logCap);
  }

  /** Bits sent so far of the segment on the bus, 0..1. */
  progress(fracTick = 0) {
    const s = this.bus;
    if (!s) return 0;
    return Math.min(1, Math.max(0, (this.t + fracTick - s.start) / (s.end - s.start)));
  }
}

/** A contest to show before any has happened on the bus: 0x012 against 0x001. */
export function previewContest(): Contest {
  const entries = [
    { node: 'A' as NodeId, frame: makeFrame(ID_RPM, asciiBytes('rpm=805'), 'A', 'rpm') },
    { node: 'T' as NodeId, frame: makeFrame(ID_TOOL, [0x20], 'T', 'flood') },
  ];
  const { columns, winners, lostAt } = arbitrate(entries);
  return { seq: -1, t: 0, contenders: entries.map((e) => ({ node: e.node, id: e.frame.id })), winner: winners[0], columns, lostAt };
}
