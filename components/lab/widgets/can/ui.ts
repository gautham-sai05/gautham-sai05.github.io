import type { NodeId } from './engine';

/** Focus ring that stays visible on the dark instrument screen in both themes. */
export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--scope-ink)]';

export const btn =
  'mono inline-flex min-h-8 items-center justify-center gap-1.5 rounded border border-white/15 px-2.5 text-[0.7rem] transition-[background-color,border-color,color,transform] duration-150 hover:bg-white/10 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ' +
  focusRing;

export const NODE_COLOR: Record<NodeId, string> = {
  A: 'var(--ch-can)',
  B: 'var(--ch-clk)',
  T: 'var(--ch-sig)',
};

export const ERROR_COLOR = 'var(--ch-uart)';

export const secs = (ticks: number, perSecond: number) => (ticks / perSecond).toFixed(1);
