import { site } from '@/content/site';
import { Icon } from '@/components/ui/Icon';
import { CopyButton } from './CopyButton';
import { UartComposer } from './UartComposer';

const links = [
  { href: site.links.github, label: 'GitHub', icon: 'github' as const },
  { href: site.links.linkedin, label: 'LinkedIn', icon: 'linkedin' as const },
  { href: site.links.wiredVillage, label: 'The Wired Village', icon: 'out' as const },
];

/** The ending: a dark bench, the address at full size, and a line you can transmit on. */
export function Contact() {
  const [user, domain] = site.email.split('@');
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative overflow-hidden bg-[var(--scope-bg)] text-[var(--scope-ink)]">
      <div className="shell relative pb-16 pt-24 md:pb-20 md:pt-32">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <p className="mono text-xs text-[var(--ch-sig)]" aria-hidden="true">
            8
          </p>
          <h2 id="contact-title" className="wide text-[1.15rem] font-[650] text-white">
            Contact
          </h2>
          <p className="text-[0.95rem] text-[var(--scope-ink-2)]">Roles, talks, collaborations, CTF hardware. Email is quickest.</p>
        </div>

        <a href={`mailto:${site.email}`} className="contact-mail display group mt-8 block text-white transition-colors hover:text-[var(--ch-uart)]">
          <span className="block">{user}</span>
          <span className="block text-[var(--scope-ink-2)] transition-colors group-hover:text-[var(--ch-uart)]">@{domain}</span>
        </a>

        <div className="mt-8 flex flex-wrap items-center gap-x-2 gap-y-3">
          <CopyButton text={site.email} label="Copy address" dark />
          <a
            href={site.resume}
            download=""
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-5 font-semibold text-white transition-colors hover:border-white"
          >
            <Icon name="down" /> Résumé PDF
          </a>
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 px-3 text-[0.95rem] text-[var(--scope-ink)] transition-colors hover:text-white"
            >
              <Icon name={l.icon} /> {l.label}
            </a>
          ))}
          <span className="inline-flex min-h-11 items-center gap-2 px-3 text-[0.95rem]">
            <span className="mono text-[0.75rem] text-[var(--scope-ink-2)]">discord</span> {site.discord}
          </span>
        </div>

        <div className="mt-14 md:mt-20">
          <UartComposer />
        </div>
      </div>
    </section>
  );
}
