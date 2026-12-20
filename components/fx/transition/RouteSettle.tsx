'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { installHistory, settled, vtCss } from './vt';

/** Tells pending view transitions the new route has committed; installs history handling. */
export function RouteSettle() {
  const pathname = usePathname();
  useEffect(() => {
    installHistory();
  }, []);
  useEffect(() => {
    settled(pathname);
  }, [pathname]);
  return <style>{vtCss}</style>;
}
