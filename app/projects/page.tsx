import type { Metadata } from 'next';
import Link from 'next/link';
import { projects } from '@/content/projects';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Five hardware and security builds by Gautham Sai.',
  alternates: { canonical: '/projects/' },
};

export default function ProjectsIndex() {
  return (
    <div className="shell pb-24 pt-28">
      <h1 className="display text-[clamp(2.6rem,7vw,6rem)]">Projects</h1>
      <ol className="mt-10 border-t border-rule-strong">
        {projects.map((p) => (
          <li key={p.slug} className="border-b border-rule">
            <Link href={`/projects/${p.slug}/`} className="group grid gap-1 py-5 md:grid-cols-[1fr_1.3fr] md:gap-8">
              <span className="wide text-[1.5rem] font-[750] leading-tight transition-colors group-hover:text-signal">{p.title}</span>
              <span className="text-ink-2">{p.line}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
