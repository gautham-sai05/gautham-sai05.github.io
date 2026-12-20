import { TransitionLink as Link } from '@/components/fx/transition/TransitionLink';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Magnetic } from './Magnetic';

type Props = {
  href: string;
  children: ReactNode;
  variant?: 'solid' | 'line' | 'quiet';
  magnetic?: boolean;
  external?: boolean;
  download?: boolean;
  className?: string;
  icon?: ReactNode;
};

const base =
  'group/btn relative inline-flex min-h-11 items-center gap-2.5 rounded-full px-5 text-[1.0625rem] font-semibold transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97]';
const variants = {
  solid: 'bg-ink text-bg hover:bg-signal hover:text-signal-ink',
  line: 'border border-rule-strong text-ink hover:border-ink',
  quiet: 'px-2 text-ink-2 hover:text-ink',
};

/** The one button. Internal links use next/link; external ones open in a new tab. */
export function Button({ href, children, variant = 'solid', magnetic, external, download, className, icon }: Props) {
  const cls = cn(base, variants[variant], className);
  const inner = (
    <>
      {icon ? <span aria-hidden="true" className="transition-transform duration-200 group-hover/btn:translate-x-0.5">{icon}</span> : null}
      <span>{children}</span>
    </>
  );
  const el =
    external || download || href.startsWith('mailto:') ? (
      <a
        data-magnetic
        href={href}
        className={cls}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...(download ? { download: '' } : {})}
      >
        {inner}
      </a>
    ) : (
      <Link href={href} className={cls} data-magnetic>
        {inner}
      </Link>
    );
  return magnetic ? <Magnetic>{el}</Magnetic> : el;
}

/** A small label for parts, buses and tools. Not a pill cloud: use a handful at most. */
export function Tag({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'signal' }) {
  return (
    <span
      className={cn(
        'mono inline-flex items-center rounded-[3px] border px-1.5 py-0.5 text-[0.75rem] leading-none',
        tone === 'signal' ? 'border-signal text-signal' : 'border-rule-strong text-ink-2',
      )}
    >
      {children}
    </span>
  );
}
