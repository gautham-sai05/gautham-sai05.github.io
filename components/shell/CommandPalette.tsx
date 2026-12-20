'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sections, site } from '@/content/site';
import { projects } from '@/content/projects';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import { canLightsOff } from '@/components/fun/LightsOff';

type Item = {
  id: string;
  group: 'Go to' | 'Projects' | 'Do' | 'Shell';
  label: string;
  hint?: string;
  keywords?: string;
  run: () => string | void;
};

/**
 * Ctrl/⌘+K or "/" opens it. Also the mobile menu. Built on <dialog> so focus
 * trapping, Escape and the backdrop come from the platform.
 */
export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [out, setOut] = useState<string | null>(null);

  const close = useCallback(() => dialog.current?.close(), []);

  const go = useCallback(
    (hash: string) => {
      close();
      if (pathname === '/') {
        document.getElementById(hash)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        history.replaceState(null, '', `#${hash}`);
      } else router.push(`/#${hash}`);
    },
    [close, pathname, router],
  );

  const items: Item[] = useMemo(
    () => [
      ...sections.map((s) => ({ id: `s-${s.id}`, group: 'Go to' as const, label: s.label, run: () => go(s.id) })),
      { id: 'p-lab', group: 'Go to', label: 'Lab', hint: 'interactive demos', run: () => { close(); router.push('/lab/'); } },
      ...projects.map((p) => ({
        id: `p-${p.slug}`,
        group: 'Projects' as const,
        label: p.title,
        hint: p.kind,
        keywords: p.stack.join(' '),
        run: () => { close(); router.push(`/projects/${p.slug}/`); },
      })),
      {
        id: 'd-email',
        group: 'Do',
        label: 'Copy email address',
        hint: site.email,
        run: () => {
          navigator.clipboard?.writeText(site.email);
          return `Copied ${site.email}`;
        },
      },
      { id: 'd-resume', group: 'Do', label: 'Download résumé', hint: 'PDF', keywords: 'resume cv', run: () => { close(); window.open(site.resume, '_blank'); } },
      { id: 'd-theme', group: 'Do', label: 'Toggle dark / light', keywords: 'theme mode', run: () => { close(); window.dispatchEvent(new CustomEvent('theme:toggle')); } },
      {
        id: 'd-lights',
        group: 'Do',
        label: 'Lights off / on',
        hint: 'esc to restore',
        keywords: 'dark torch spotlight lamp',
        run: () => {
          if (!document.documentElement.dataset.lights && !canLightsOff()) return 'Lights off needs a mouse, and motion turned on.';
          close();
          window.dispatchEvent(new CustomEvent('lights:toggle'));
        },
      },
      {
        id: 'd-rerun',
        group: 'Do',
        label: 'Run the capture again',
        keywords: 'hero replay logic analyser',
        run: () => {
          if (pathname !== '/') return 'The capture lives on the homepage.';
          close();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          window.dispatchEvent(new CustomEvent('capture:rerun'));
        },
      },
      { id: 'd-gh', group: 'Do', label: 'Open GitHub', hint: 'gautham-sai05', run: () => { close(); window.open(site.links.github, '_blank', 'noopener'); } },
      { id: 'd-li', group: 'Do', label: 'Open LinkedIn', run: () => { close(); window.open(site.links.linkedin, '_blank', 'noopener'); } },
      { id: 'sh-whoami', group: 'Shell', label: 'whoami', run: () => 'gautham. Hardware Team Lead at Team bi0s. Builds boards, then breaks them.' },
      { id: 'sh-uname', group: 'Shell', label: 'uname -a', run: () => 'EndeavourOS + Hyprland. Windows exists too, as a secondary.' },
      { id: 'sh-candump', group: 'Shell', label: 'candump can0', run: () => "can0  012  [7]  72 70 6D 3D 38 30 35   'rpm=805'" },
      { id: 'sh-flag', group: 'Shell', label: 'cat flag.txt', run: () => 'cat: flag.txt: Permission denied. The flag is on the chip in Skills. Probe the pin nobody connected.' },
      { id: 'sh-sudo', group: 'Shell', label: 'sudo rm -rf /', run: () => 'gautham is not in the sudoers file. This incident will be reported.' },
    ],
    [close, go, pathname, router],
  );

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items;
    return items.filter((i) => `${i.label} ${i.hint ?? ''} ${i.keywords ?? ''} ${i.group}`.toLowerCase().includes(t));
  }, [items, q]);

  useEffect(() => setSel(0), [q]);

  const open = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    setQ('');
    setOut(null);
    d.showModal();
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName);
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (dialog.current?.open) close();
        else open();
      } else if (e.key === '/' && !typing && !dialog.current?.open) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('palette:open', open);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('palette:open', open);
    };
  }, [close, open]);

  const runItem = (item: Item) => {
    const r = item.run();
    if (typeof r === 'string') setOut(`$ ${item.group === 'Shell' ? item.label : item.label.toLowerCase()}\n${r}`);
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((s) => Math.min(filtered.length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = filtered[sel];
      if (item) runItem(item);
      else if (q.trim()) setOut(`$ ${q.trim()}\n${q.trim().split(' ')[0]}: command not found. Try whoami.`);
    }
  };

  useEffect(() => {
    document.getElementById(`cmd-${filtered[sel]?.id}`)?.scrollIntoView({ block: 'nearest' });
  }, [sel, filtered]);

  let lastGroup = '';
  return (
    <dialog
      ref={dialog}
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
      className="palette m-0 mx-auto mt-[10vh] w-[min(40rem,calc(100vw-1.5rem))] max-w-none rounded-[10px] border border-rule-strong bg-bg-2 p-0 text-ink shadow-[var(--shadow-2)] backdrop:bg-[rgba(10,14,16,0.45)]"
    >
      <div className="flex items-center gap-3 border-b border-rule px-4">
        <Icon name="search" className="text-ink-3" />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onInputKey}
          role="combobox"
          aria-expanded="true"
          aria-controls="cmd-list"
          aria-activedescendant={filtered[sel] ? `cmd-${filtered[sel].id}` : undefined}
          aria-label="Search sections, projects and commands"
          placeholder="Jump to a section, a project, or type whoami"
          className="h-14 w-full bg-transparent text-[1.0625rem] outline-none placeholder:text-ink-3"
        />
        <button type="button" onClick={close} className="flex min-h-11 min-w-11 items-center justify-center text-ink-3 hover:text-ink" aria-label="Close">
          <Icon name="close" />
        </button>
      </div>

      {out ? (
        <pre className="mono m-3 whitespace-pre-wrap rounded-[6px] bg-[var(--scope-bg)] p-3 text-[0.75rem] leading-relaxed text-[var(--scope-ink)]" aria-live="polite">
          {out}
        </pre>
      ) : null}

      <ul id="cmd-list" role="listbox" aria-label="Results" className="max-h-[min(60vh,26rem)] overflow-y-auto overscroll-contain p-2">
        {filtered.length === 0 ? (
          <li className="px-3 py-6 text-center text-[0.9375rem] text-ink-3">Nothing matches. Press Enter to run it as a command anyway.</li>
        ) : null}
        {filtered.map((item, i) => {
          const header = item.group !== lastGroup ? item.group : null;
          lastGroup = item.group;
          return (
            <li key={item.id} role="presentation">
              {header ? <p className="px-3 pb-1 pt-3 text-[0.75rem] font-semibold text-ink-3">{header}</p> : null}
              <div
                id={`cmd-${item.id}`}
                role="option"
                aria-selected={i === sel}
                onMouseMove={() => setSel(i)}
                onClick={() => runItem(item)}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-3 rounded-[6px] px-3 text-[1.0625rem]',
                  i === sel ? 'bg-ink text-bg' : 'text-ink',
                )}
              >
                <span className={cn(item.group === 'Shell' && 'mono text-[0.9375rem]')}>{item.label}</span>
                {item.hint ? <span className={cn('ml-auto truncate text-[0.9375rem]', i === sel ? 'text-bg/70' : 'text-ink-3')}>{item.hint}</span> : null}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-4 border-t border-rule px-4 py-2.5 text-[0.75rem] text-ink-3">
        <span>
          <kbd className="mono">↑↓</kbd> move
        </span>
        <span>
          <kbd className="mono">↵</kbd> run
        </span>
        <span>
          <kbd className="mono">esc</kbd> close
        </span>
      </div>
    </dialog>
  );
}
