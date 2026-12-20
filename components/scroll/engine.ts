/**
 * One passive scroll listener and one requestAnimationFrame loop for the site.
 * Native scrolling is untouched: the engine only reads scrollY. Subscribers get
 * smoothed velocity and direction; the loop sleeps when nothing needs it.
 */
export type ScrollState = { y: number; vel: number; dir: 1 | -1; dt: number; docH: number };
type Tick = (s: ScrollState) => void;

class Engine {
  private started = false;
  private raf = 0;
  private lastT = 0;
  private lastY = 0;
  private lastScrollAt = 0;
  private subs = new Map<Tick, { awake: boolean }>();
  state: ScrollState = { y: 0, vel: 0, dir: 1, dt: 16, docH: 1 };
  reduced = false;

  start() {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;
    const rm = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => (this.reduced = rm.matches);
    sync();
    rm.addEventListener('change', sync);
    this.state.y = this.lastY = scrollY;
    const measure = () => (this.state.docH = Math.max(1, document.documentElement.scrollHeight - innerHeight));
    measure();
    new ResizeObserver(() => {
      measure();
      this.wake();
    }).observe(document.body);
    addEventListener('scroll', () => {
      this.lastScrollAt = performance.now();
      this.wake();
    }, { passive: true });
    this.wake();
  }

  private wake() {
    if (this.raf || !this.started) return;
    this.lastT = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (t: number) => {
    // Held non-zero while subscribers run, so a setAwake(true) from inside a tick
    // cannot schedule a second callback for the same frame.
    this.raf = -1;
    const s = this.state;
    const dt = Math.min(64, Math.max(1, t - this.lastT));
    this.lastT = t;
    const y = scrollY;
    const dy = y - this.lastY;
    this.lastY = y;
    s.y = y;
    s.dt = dt;
    if (dy) s.dir = dy > 0 ? 1 : -1;
    s.vel += (dy / dt - s.vel) * (1 - Math.pow(0.82, dt / 16.7));
    if (Math.abs(s.vel) < 0.002) s.vel = 0;
    let awake = false;
    this.subs.forEach((o, fn) => {
      fn(s);
      awake ||= o.awake;
    });
    this.raf = t - this.lastScrollAt < 120 || s.vel !== 0 || awake ? requestAnimationFrame(this.frame) : 0;
  };

  /** Runs fn every engine frame. setAwake(true) keeps the loop running. */
  subscribe(fn: Tick) {
    const o = { awake: false };
    this.subs.set(fn, o);
    this.start();
    return {
      setAwake: (a: boolean) => {
        o.awake = a;
        if (a) this.wake();
      },
      off: () => void this.subs.delete(fn),
    };
  }
}

export const scrollEngine = new Engine();
