/**
 * Route view transitions (progressive enhancement).
 *
 * Forward: <TransitionLink> wraps router.push in document.startViewTransition.
 * Back/forward buttons: a capture-phase popstate listener re-dispatches the
 * event to Next's own handler inside startViewTransition, so the old page is
 * snapshotted before React swaps it. The transition's update callback resolves
 * when RouteSettle (in app/template.tsx) sees the new pathname commit.
 *
 * Without the API, with reduced motion, or with a modifier key, links and
 * history behave exactly as before.
 */

type Dir = 'fwd' | 'back';
type VT = { finished: Promise<void>; ready: Promise<void> };
type Doc = Document & { startViewTransition?: (cb: () => Promise<void> | void) => VT };

const TITLE = 'vt-title';
const MEDIA = 'vt-media';
const CHROME = 'vt-chrome';
const SCROLL_KEY = 'vt-scroll';

let waiter: (() => void) | null = null;
let active = false;
let replaying = false;
let current = '';
const named: HTMLElement[] = [];

export const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
const isProject = (p: string) => /^\/projects\/[^/]+$/.test(norm(p));

export function supported() {
  if (typeof document === 'undefined') return false;
  if (!(document as Doc).startViewTransition) return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** True while a view transition is driving the route change (template skips route-enter). */
export const transitioning = () => active;

/* ---------------------------------------------------------------- scroll */
function readScroll(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_KEY) || '{}');
  } catch {
    return {};
  }
}
export function saveScroll(path = location.pathname) {
  try {
    const all = readScroll();
    all[norm(path)] = window.scrollY;
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(all));
  } catch {
    /* storage off: no restore */
  }
}
export function restoreScroll(path: string) {
  const y = readScroll()[norm(path)] ?? 0;
  window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
}

/* ------------------------------------------------------------- naming */
function name(el: Element | null | undefined, n: string) {
  if (!(el instanceof HTMLElement)) return;
  el.style.viewTransitionName = n;
  named.push(el);
}
function clearNames() {
  while (named.length) named.pop()!.style.viewTransitionName = '';
}
function nameChrome() {
  name(document.querySelector('header:not(main header)'), CHROME);
}
/** The title / media inside a card or row link. */
function nameCard(a: Element | null) {
  if (!a) return;
  name(a.querySelector('[data-vt="title"]') ?? a.querySelector('.pj-title'), TITLE);
  name(a.querySelector('[data-vt="media"]'), MEDIA);
}
/** The project page's h1 and lead image. */
function nameProjectPage() {
  name(document.querySelector('main article h1'), TITLE);
  name(document.querySelector('main .lead-stage'), MEDIA);
}
function cardFor(path: string) {
  const want = norm(path);
  for (const a of Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href]'))) {
    try {
      if (norm(new URL(a.href).pathname) === want && (a.querySelector('[data-vt]') || a.querySelector('.pj-title'))) return a;
    } catch {
      /* ignore */
    }
  }
  return null;
}
function nameTarget(path: string, dir: Dir, from: string) {
  if (dir === 'fwd' && isProject(path)) nameProjectPage();
  if (dir === 'back' && isProject(from)) nameCard(cardFor(from));
}

/* ------------------------------------------------------------ settling */
function waitForRoute(ms = 1500) {
  return new Promise<void>((resolve) => {
    const t = setTimeout(done, ms);
    function done() {
      clearTimeout(t);
      if (waiter === done) waiter = null;
      resolve();
    }
    waiter = done;
  });
}

/** Called by RouteSettle after the new pathname has committed. */
export function settled(path: string) {
  current = path;
  const w = waiter;
  waiter = null;
  w?.();
}

function run(dir: Dir, from: string, to: string, swap: () => void, after: () => void) {
  const root = document.documentElement;
  nameChrome();
  root.dataset.vt = dir;
  active = true;
  const vt = (document as Doc).startViewTransition!(async () => {
    clearNames();
    swap();
    await waitForRoute();
    after();
    // Next's layout router may adjust scroll a tick after commit; settle again.
    await new Promise((r) => setTimeout(r, 30));
    after();
    nameChrome();
    nameTarget(to, dir, from);
  });
  vt.finished.finally(() => {
    clearNames();
    delete root.dataset.vt;
    active = false;
  });
}

/** Forward navigation from a link. `card` is the clicked anchor. */
export function navigate(push: (href: string) => void, href: string, card: Element | null) {
  const from = location.pathname;
  const to = new URL(href, location.href).pathname;
  saveScroll(from);
  nameCard(card);
  run(
    'fwd',
    from,
    to,
    () => push(href),
    () => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
  );
}

/* ----------------------------------------------------- history buttons */
let installed = false;
export function installHistory() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  current = location.pathname;
  history.scrollRestoration = 'manual';

  // Remember where the reader was on any page before leaving by any link.
  document.addEventListener('click', (e) => {
    if ((e.target as Element | null)?.closest?.('a[href]')) saveScroll(current);
  }, true);
  window.addEventListener('pagehide', () => saveScroll(current));

  window.addEventListener(
    'popstate',
    (e) => {
      if (replaying) return;
      const from = current;
      const to = location.pathname;
      saveScroll(from);
      if (norm(from) === norm(to)) return;
      const restore = () => restoreScroll(to);
      const nextOwned = !!(e.state && (e.state as { __NA?: boolean }).__NA);
      if (!nextOwned || !supported() || !(isProject(from) || isProject(to))) {
        // Plain traverse: Next swaps the route; restore scroll once it lands.
        waitForRoute().then(restore);
        return;
      }
      e.stopImmediatePropagation();
      if (isProject(from)) nameProjectPage();
      const state = e.state;
      run(
        isProject(from) ? 'back' : 'fwd',
        from,
        to,
        () => {
          replaying = true;
          try {
            window.dispatchEvent(new PopStateEvent('popstate', { state }));
          } finally {
            replaying = false;
          }
        },
        restore,
      );
    },
    true,
  );
}

/** Pseudo-element styles for the transition. Injected once by RouteSettle. */
export const vtCss = `
@media (prefers-reduced-motion: no-preference) {
  ::view-transition-group(*) { animation-duration: 360ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
  ::view-transition-old(root) { animation: vt-recede 260ms cubic-bezier(0.4, 0, 1, 1) both; }
  ::view-transition-new(root) { animation: vt-wipe 340ms cubic-bezier(0.22, 1, 0.36, 1) 40ms both; }
  html[data-vt='back']::view-transition-new(root) { animation-name: vt-wipe-back; }
  ::view-transition-old(${TITLE}), ::view-transition-new(${TITLE}) {
    inline-size: auto; block-size: 100%; object-fit: contain; object-position: left top;
    animation-duration: 360ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  }
  ::view-transition-old(${MEDIA}), ::view-transition-new(${MEDIA}) { block-size: 100%; object-fit: cover; }
  ::view-transition-group(${CHROME}) { animation: none; }
  ::view-transition-old(${CHROME}) { display: none; }
  ::view-transition-new(${CHROME}) { animation: none; }
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
@keyframes vt-recede { to { opacity: 0; transform: scale(0.985); } }
@keyframes vt-wipe { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes vt-wipe-back { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
`;
