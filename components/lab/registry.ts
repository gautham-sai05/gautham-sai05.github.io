'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { LabBay } from '@/content/lab';

/**
 * Register a lab widget here. Widgets are client-only and lazy-loaded, so their
 * code (and any canvas / WebGL) is fetched only when /lab is opened.
 *
 *   'can-attack-sim': dynamic(() => import('./widgets/CanAttackSim'), { ssr: false, loading: () => null }),
 *
 * A widget receives no props. It should size itself to its parent (width 100%),
 * read colours from CSS variables (var(--ch-can), var(--scope-bg), etc.) so both
 * themes work, pause when off screen, and respect prefers-reduced-motion.
 */
export const labWidgets: Partial<Record<LabBay['id'], ComponentType>> = {
  // 'can-attack-sim': dynamic(() => import('./widgets/CanAttackSim'), { ssr: false }),
  // 'power-analysis': dynamic(() => import('./widgets/PowerAnalysis'), { ssr: false }),
};

// Keep the import used until the first widget is registered.
void dynamic;
