'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { forwardRef, type ComponentProps, type MouseEvent } from 'react';
import { navigate, norm, supported } from './vt';

type Props = ComponentProps<typeof Link>;

/**
 * next/link that opens the destination with a view transition. Mark the
 * card's title / image with data-vt="title" / data-vt="media" to have them
 * morph into the project page's h1 / lead image. Falls back to a plain Link.
 */
export const TransitionLink = forwardRef<HTMLAnchorElement, Props>(function TransitionLink({ onClick, href, ...rest }, ref) {
  const router = useRouter();

  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.currentTarget;
    if (a.target && a.target !== '_self') return;
    if (!supported()) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || norm(url.pathname) === norm(location.pathname)) return;
    e.preventDefault();
    navigate((h) => router.push(h, { scroll: false }), url.pathname + url.search + url.hash, a);
  };

  return <Link ref={ref} href={href} onClick={handle} {...rest} />;
});
