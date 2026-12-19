/**
 * Reveal choreography. An element is hidden only after JS has armed it and
 * will reveal it: elements already on screen (or above it) are never armed,
 * and nothing is armed under prefers-reduced-motion. State lives in data-sr:
 * armed -> in -> done. CSS in globals.css (scroll system block) does the rest.
 *
 * Kinds: text (fade up), rise (figures: lift and settle from a slight rotateX),
 * head (section header: rule draws, title wipes), rows (table rows tick in),
 * lift (cards), panel (dark instrument panels slide out of their slot).
 */
export type RevealKind = 'auto' | 'text' | 'rise' | 'head' | 'rows' | 'lift' | 'panel';

let io: IntersectionObserver | null = null;

function observer() {
  if (io) return io;
  io = new IntersectionObserver(
    (entries) => {
      const hits = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
      hits.forEach((e, k) => {
        const el = e.target as HTMLElement;
        io!.unobserve(el);
        // Things that arrive together go one after another, capped so nothing waits long.
        el.style.setProperty('--sr-d', `${Math.min(k, 5) * 70}ms`);
        el.dataset.sr = 'in';
        window.setTimeout(() => (el.dataset.sr = 'done'), 1500);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
  );
  return io;
}

function stampRows(el: HTMLElement) {
  const rows = el.querySelectorAll<HTMLElement>('dl > div, ul > li, ol > li');
  let i = 0;
  rows.forEach((r) => {
    if (r.closest('svg, [data-sr-skip]')) return;
    r.dataset.srRow = '';
    r.style.setProperty('--i', String(Math.min(i++, 10)));
  });
  el.querySelectorAll<HTMLElement>('h2, h3').forEach((h) => (h.dataset.srWipe = ''));
}

export function arm(el: HTMLElement, kind: RevealKind = 'auto', delay = 0): () => void {
  if (typeof window === 'undefined') return () => {};
  if (el.dataset.sr === 'armed') {
    // Re-mounted (dev strict mode, fast refresh): keep watching it.
    observer().observe(el);
    return () => io?.unobserve(el);
  }
  if (el.dataset.sr) return () => {};
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const r = el.getBoundingClientRect();
  if (r.top < innerHeight * 0.92) return () => {}; // on screen or already passed: leave it visible
  if (kind === 'auto') kind = el.querySelector('figure, img') ? 'rise' : 'text';
  if (kind === 'text' || kind === 'rows' || kind === 'lift') stampRows(el);
  el.dataset.srKind = kind;
  if (delay) el.style.setProperty('--sr-delay', `${delay}ms`);
  el.dataset.sr = 'armed';
  observer().observe(el);
  return () => io?.unobserve(el);
}

/** Arms what a Section contains that has no motion of its own. */
export function armSection(section: HTMLElement) {
  const head = section.querySelector<HTMLElement>('[data-sr-head]');
  if (head) arm(head, 'head');
  const stage = section.querySelector<HTMLElement>('[data-sr-stage]');
  if (!stage) return;
  const free = (n: Element) => !n.closest('[data-sr], [data-sr-skip], svg') && !n.querySelector('[data-rv], [data-sr]');
  stage.querySelectorAll<HTMLElement>(':scope > ul > li, :scope > ol > li, :scope > article').forEach((n, i) => {
    if (!free(n)) return;
    arm(n, 'lift', Math.min(i, 4) * 60);
  });
  stage.querySelectorAll<HTMLElement>('dl').forEach((d) => {
    if (free(d)) arm(d, 'rows');
  });
}
