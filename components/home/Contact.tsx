import { site } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { CopyButton } from './CopyButton';
import { UartComposer } from './UartComposer';
import { TraceReceiver } from '@/components/scroll/PageTrace';

const links = [
  { href: site.links.github, label: 'GitHub', icon: 'github' as const, sub: 'gautham-sai05' },
  { href: site.links.linkedin, label: 'LinkedIn', icon: 'linkedin' as const },
  { href: site.links.wiredVillage, label: 'The Wired Village', icon: 'out' as const },
];

/** The ending, on an instrument band: the address, the links, and a line you can transmit on. */
export function Contact() {
  const [user, domain] = site.email.split('@');
  return (
    <Section
      id="contact"
      n="8"
      title="Contact"
      band="instrument"
      note="Roles, talks, collaborations, CTF hardware. Email is quickest."
      hint="Type a message: it goes out as UART"
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-14">
        <div>
          <a href={`mailto:${site.email}`} className="contact-mail group block transition-colors duration-200 hover:text-signal">
            <span className="whitespace-nowrap">{user}</span>
            <wbr />
            <span className="whitespace-nowrap text-ink-3 transition-colors duration-200 group-hover:text-signal">@{domain}</span>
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
          <ul className="mt-8 border-t border-rule text-[1.0625rem]">
            {links.map((l) => (
              <li key={l.label} className="border-b border-rule">
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="row-link">
                  <Icon name={l.icon} /> {l.label}
                  {l.sub ? <span className="ml-auto mono text-[0.75rem] text-ink-3">{l.sub}</span> : null}
                </a>
              </li>
            ))}
            <li className="flex min-h-11 items-center gap-3 border-b border-rule py-2">
              <span className="mono text-[0.75rem] text-ink-3">discord</span> {site.discord}
            </li>
          </ul>
        </div>
        <TraceReceiver>
          <UartComposer />
        </TraceReceiver>
      </div>
    </Section>
  );
}
