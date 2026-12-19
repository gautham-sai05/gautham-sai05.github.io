import { projects } from '@/content/projects';
import { bench } from '@/content/site';

/**
 * The projects index: the five case studies and the bench side projects as
 * one list. Facts come from content/*; this file only adds the filter domains
 * and which specs to print, keyed by slug, so the content files stay as they are.
 */

export const domains = [
  { id: 'automotive', label: 'Automotive' },
  { id: 'embedded', label: 'Embedded' },
  { id: 'wireless', label: 'Wireless and RF' },
  { id: 'ml', label: 'Machine learning' },
  { id: 'pcb', label: 'PCB' },
  { id: 'software', label: 'Software' },
] as const;

export type DomainId = (typeof domains)[number]['id'];

type Extra = { domains: DomainId[]; specs?: string[] };

const extras: Record<string, Extra> = {
  'compatriot-v3': { domains: ['automotive', 'embedded', 'wireless'], specs: ['Challenges', 'Interfaces'] },
  'vanguard-badge': { domains: ['embedded', 'wireless', 'pcb'], specs: ['Flash', 'Radios'] },
  'can-bus-security-toolkit': { domains: ['automotive', 'embedded'], specs: ['Nodes', 'Bitrate'] },
  'rf-fingerprinting': { domains: ['wireless', 'ml'], specs: ['Random Forest', 'RF at 20 dB SNR'] },
  'smart-anti-tremor-glove': { domains: ['embedded'], specs: ['Threshold', 'Latency'] },
  'theyyam-badge': { domains: ['pcb'] },
  budslab: { domains: ['wireless'] },
  peerdrop: { domains: ['embedded', 'wireless'] },
  auralis: { domains: ['software'] },
};

export type Entry = {
  /** Key for the signal preview and the lookup above. */
  key: string;
  n: string;
  group: 'main' | 'bench';
  title: string;
  kind: string;
  year?: string;
  parts: string[];
  more: number;
  line: string;
  specs: { k: string; v: string }[];
  href: string;
  external: boolean;
  domains: DomainId[];
};

const keyOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const MAX_PARTS = 6;

export function buildCatalog(): Entry[] {
  const main: Entry[] = projects.map((p) => {
    const x = extras[p.slug];
    return {
      key: p.slug,
      n: '',
      group: 'main',
      title: p.title,
      kind: p.kind,
      year: p.year,
      parts: p.stack.slice(0, MAX_PARTS),
      more: Math.max(0, p.stack.length - MAX_PARTS),
      line: p.line,
      specs: (x?.specs ?? [])
        .map((k) => p.specs.find((s) => s.k === k))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
        .map(({ k, v }) => ({ k, v })),
      href: `/projects/${p.slug}/`,
      external: false,
      domains: x?.domains ?? [],
    };
  });

  const side: Entry[] = bench
    // Side work that has a public link. SYSRUPT is not his project and never belongs here.
    .filter((b) => b.href && !/sysrupt/i.test(b.name))
    .map((b) => {
      const key = keyOf(b.name);
      return {
        key,
        n: '',
        group: 'bench',
        title: b.name,
        kind: b.role ? `Side project, ${b.role.toLowerCase()}` : 'Side project',
        parts: b.tags.slice(0, MAX_PARTS),
        more: Math.max(0, b.tags.length - MAX_PARTS),
        line: b.line,
        specs: [],
        href: b.href as string,
        external: true,
        domains: extras[key]?.domains ?? [],
      };
    });

  return [...main, ...side].map((e, i) => ({ ...e, n: String(i + 1).padStart(2, '0') }));
}
