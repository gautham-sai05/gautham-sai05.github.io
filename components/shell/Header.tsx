'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { site } from '@/content/site';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { ThemeToggle } from './ThemeToggle';

const nav = [
  { href: '/#work', id: 'work', label: 'Work' },
  { href: '/#talks', id: 'talks', label: 'Talks' },
  { href: '/#about', id: 'about', label: 'About' },
  { href: '/#contact', id: 'contact', label: 'Contact' },
  { href: '/lab/', id: 'lab', label: 'Lab' },
];

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string>('');
  const [mac, setMac] = useState(true);

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-spy: the LED follows the section you are reading.
  useEffect(() => {
    if (pathname !== '/') {
      setActive(pathname.startsWith('/lab') ? 'lab' : '');
      return;
    }
    const ids = nav.map((n) => n.id).filter((id) => id !== 'lab');
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  const openPalette = () => window.dispatchEvent(new CustomEvent('palette:open'));

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-300',
        scrolled ? 'border-b border-rule bg-[color-mix(in_srgb,var(--bg)_94%,transparent)]' : 'border-b border-transparent',
      )}
    >
      <div className="shell flex h-16 items-center gap-3">
        <Link href="/" className="group mr-auto flex min-h-11 items-center gap-2.5" aria-label="Gautham Sai, home">
          <Chip />
          <span className="wide text-[0.98rem] font-[750] tracking-[-0.01em]">{site.name}</span>
        </Link>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {nav.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.href}
                  aria-current={active === n.id ? 'true' : undefined}
                  className="relative flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.92rem] text-ink-2 transition-colors hover:text-ink aria-[current=true]:text-ink"
                >
                  <span className="led !h-1.5 !w-1.5" data-on={active === n.id} aria-hidden="true" />
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          onClick={openPalette}
          className="hidden min-h-11 items-center gap-2 rounded-full border border-rule px-3 text-[0.85rem] text-ink-2 transition-colors hover:border-rule-strong hover:text-ink md:flex"
          aria-label="Open command palette"
        >
          <Icon name="search" size={14} />
          <kbd className="mono rounded border border-rule bg-bg-3 px-1.5 py-0.5 text-[0.65rem]">{mac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <ThemeToggle />
        <button
          type="button"
          onClick={openPalette}
          className="flex min-h-11 items-center gap-2 rounded-full border border-rule-strong px-4 text-[0.9rem] font-semibold md:hidden"
        >
          <Icon name="menu" size={14} />
          Menu
        </button>
      </div>
    </header>
  );
}

/** The wordmark glyph: a tiny QFP package with a pin-1 dot. */
function Chip() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" className="shrink-0">
      <g stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round">
        {[8, 13, 18].map((p) => (
          <g key={p}>
            <path d={`M${p} 1.5v3M${p} 21.5v3M1.5 ${p}h3M21.5 ${p}h3`} />
          </g>
        ))}
      </g>
      <rect x="5" y="5" width="16" height="16" rx="2" fill="var(--ink)" />
      <circle cx="9" cy="9" r="1.6" fill="var(--signal)" className="transition-transform duration-300 group-hover:scale-125" style={{ transformOrigin: '9px 9px' }} />
    </svg>
  );
}
