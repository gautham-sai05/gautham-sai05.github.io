import { navigate, supported } from '@/components/fx/transition/vt';

const hits = new Map<string, number[]>();

/** True on the third hit of `key` within the window. Resets after firing. */
export function knock(key: string, n = 3, windowMs = 1600) {
  const now = performance.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  if (recent.length >= n) {
    hits.delete(key);
    return true;
  }
  hits.set(key, recent);
  return false;
}

export const FACE_HREF = '/face/';

/** A small status line at the bottom of the screen, removed after `ms`. */
function toast(text: string, ms: number) {
  document.getElementById('knock-toast')?.remove();
  const el = document.createElement('div');
  el.id = 'knock-toast';
  el.setAttribute('role', 'status');
  el.className = 'mono';
  el.textContent = text;
  el.style.cssText =
    'position:fixed;left:50%;bottom:2rem;z-index:90;transform:translate(-50%,12px);opacity:0;' +
    'padding:0.6rem 1rem 0.6rem 1.9rem;border-radius:999px;font-size:0.75rem;letter-spacing:0.04em;white-space:nowrap;' +
    'color:#e8f1f2;background:#0a1a1d;border:1px solid rgba(255,255,255,0.16);box-shadow:0 10px 30px rgba(0,0,0,0.35);' +
    'transition:opacity 180ms ease-out,transform 220ms cubic-bezier(0.2,0.8,0.2,1);pointer-events:none;' +
    'background-image:radial-gradient(circle at 1rem 50%,var(--signal) 0 0.22rem,transparent 0.26rem)';
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%,0)';
  });
  window.setTimeout(() => {
    el.style.opacity = '0';
    window.setTimeout(() => el.remove(), 220);
  }, ms);
}

/** Opens the hidden page, with a view transition where the browser has one. */
export function openFace(push: (href: string) => void, from: Element | null = null) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  toast('developer view enabled', 1900);
  window.setTimeout(
    () => {
      if (supported()) navigate(push, FACE_HREF, from);
      else {
        push(FACE_HREF);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    reduce ? 0 : 700,
  );
}
