import type { MetadataRoute } from 'next';
import { projects } from '@/content/projects';

export const dynamic = 'force-static';

const base = 'https://gautham-sai05.github.io';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${base}/`, priority: 1 },
    { url: `${base}/lab/` },
    { url: `${base}/projects/` },
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}/` })),
  ];
}
