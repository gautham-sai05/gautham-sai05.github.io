/**
 * Lab bays: interactive demos mounted on /lab. Each bay has a stable id; the
 * widget for an id is registered in components/lab/registry.ts. Until a widget
 * is registered, the bay renders a designed placeholder with this copy.
 */
export type LabBay = {
  id: 'can-attack-sim' | 'power-analysis';
  title: string;
  /** One line: what you can do in it. */
  line: string;
  /** Which real project or talk it comes from. */
  from: { label: string; href: string };
  /** What the finished widget should let a visitor do. Shown on the placeholder. */
  plan: string[];
  channel: 'can' | 'pwr';
};

export const labBays: LabBay[] = [
  {
    id: 'can-attack-sim',
    title: 'CAN bus attack simulator',
    line: 'Three ECUs on a 500 kbps bus. Sniff it, inject a frame, then flood ID 0x1 and watch arbitration starve ECU A.',
    from: { label: 'CAN Bus Security Toolkit', href: '/projects/can-bus-security-toolkit/' },
    plan: ['Live bus with ECU A sending rpm on 0x12', 'Sniff, inject and DoS modes, as on the tool node', 'Bit-level arbitration view'],
    channel: 'can',
  },
  {
    id: 'power-analysis',
    title: 'Power analysis, AES-128',
    line: 'Collect power traces from a simulated AES-128 run and recover a key byte with correlation power analysis.',
    from: { label: 'IndiaFOSS 2026 talk', href: 'https://fossunited.org/c/indiafoss/2026/cfp/erphckugi7' },
    plan: ['Capture traces with random plaintexts', 'Hamming-weight model on the first S-box output', 'Correlation per key guess until the right one stands out'],
    channel: 'pwr',
  },
];
