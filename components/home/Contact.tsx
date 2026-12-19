import { site } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { CopyButton } from './CopyButton';
import { BusMonitor } from './BusMonitor';
import { PartsTray } from './parts/PartsTray';

export function Contact() {
  return (
    <Section id="contact" n="8" title="Contact" note="Roles, talks, collaborations, CTF hardware. Email is quickest.">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end">
        <div>
          <a
            href={`mailto:${site.email}`}
            className="wide group block text-[clamp(1.2rem,5.4vw,2.6rem)] font-[800] leading-[1.05] tracking-[-0.03em] transition-colors hover:text-signal lg:text-[clamp(1.6rem,2.7vw,2.6rem)]"
          >
            <span className="whitespace-nowrap">{site.email.split('@')[0]}</span>
            <wbr />
            <span className="whitespace-nowrap">@{site.email.split('@')[1]}</span>
          </a>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button href={`mailto:${site.email}`} magnetic icon={<Icon name="mail" />}>
              Write an email
            </Button>
            <CopyButton text={site.email} label="Copy address" />
            <Button href={site.resume} variant="line" download icon={<Icon name="down" />}>
              Résumé PDF
            </Button>
          </div>
          <ul className="mt-8 grid max-w-xl grid-cols-1 border-t border-rule-strong text-[0.95rem] sm:grid-cols-2 sm:gap-x-8">
            <li className="border-b border-rule">
              <a href={site.links.github} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 py-2 hover:text-signal">
                <Icon name="github" /> GitHub <span className="ml-auto text-[0.8rem] text-ink-3">gautham-sai05</span>
              </a>
            </li>
            <li className="border-b border-rule">
              <a href={site.links.linkedin} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 py-2 hover:text-signal">
                <Icon name="linkedin" /> LinkedIn
              </a>
            </li>
            <li className="border-b border-rule">
              <a href={site.links.wiredVillage} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 py-2 hover:text-signal">
                <Icon name="out" /> The Wired Village
              </a>
            </li>
            <li className="flex min-h-11 items-center gap-3 border-b border-rule py-2">
              <span className="mono text-[0.7rem] text-ink-3">discord</span> {site.discord}
            </li>
          </ul>
        </div>
        <BusMonitor />
      </div>
      <PartsTray />
    </Section>
  );
}
