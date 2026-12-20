import { TransitionLink as Link } from '@/components/fx/transition/TransitionLink';
import { site } from '@/content/site';

export function Footer() {
  return (
    <footer data-band="instrument" className="border-t border-rule">
      <div className="shell flex flex-col gap-6 py-10 text-[0.9375rem] text-ink-2 md:flex-row md:items-center">
        <p className="flex items-center gap-2">
          <span className="led" data-on="true" aria-hidden="true" />
          {site.name}, {site.location}
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 md:ml-auto">
          <li>
            <a className="ulink" href={`mailto:${site.email}`}>
              Email
            </a>
          </li>
          <li>
            <a className="ulink" href={site.links.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a className="ulink" href={site.links.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a className="ulink" href={site.links.wiredVillage} target="_blank" rel="noopener noreferrer">
              The Wired Village
            </a>
          </li>
          <li>
            <Link className="ulink" href="/lab/">
              Lab
            </Link>
          </li>
          <li>
            <a className="ulink" href={site.links.source} target="_blank" rel="noopener noreferrer">
              Site source
            </a>
          </li>
        </ul>
        <p className="mono text-[0.75rem] text-ink-3">Rev 2026.12</p>
      </div>
    </footer>
  );
}
