import { site } from '@/content/site';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Tilt } from '@/components/ui/Tilt';
import { HeroCapture, DecodedName } from '@/components/hero/HeroCapture';
import { ParallaxTraces } from '@/components/hero/ParallaxTraces';

export function Hero() {
  return (
    <section aria-label="Introduction" className="relative overflow-hidden pb-14 pt-24 md:pb-20 md:pt-28">
      <ParallaxTraces />
      <div className="shell relative">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.92rem] text-ink-2">
          <span className="flex items-center gap-2">
            <span className="led" data-on="true" data-blink="true" aria-hidden="true" />
            Hardware Team Lead, Team bi0s
          </span>
          <span className="hidden text-rule-strong sm:inline" aria-hidden="true">/</span>
          <span>Co-founder, The Wired Village</span>
        </p>

        <DecodedName className="display mt-3 text-[clamp(3.5rem,10.6vw,10.75rem)] text-ink" />

        <div className="mt-6 grid gap-6 md:mt-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-end">
          <p className="wide max-w-[24ch] text-[clamp(1.3rem,2.3vw,1.9rem)] font-[560] leading-[1.15] tracking-[-0.01em]">
            {site.oneLiner}
          </p>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <Button href="/#work" magnetic icon={<Icon name="arrow" />}>
              See the work
            </Button>
            <Button href={site.resume} variant="line" download icon={<Icon name="down" />}>
              Résumé
            </Button>
            <Button href={`mailto:${site.email}`} variant="quiet" icon={<Icon name="mail" />}>
              Email
            </Button>
          </div>
        </div>

        <div className="mt-10 md:mt-12">
          <Tilt max={2.2} glare={false}>
            <HeroCapture />
          </Tilt>
          <p className="mt-3 max-w-[70ch] text-[0.78rem] leading-snug text-ink-3">
            Generated in your browser from real encodings: UART 8N1, and a CAN 2.0A frame from my CAN toolkit (ID 0x12, rpm=805,
            correct CRC and stuff bits). The power trace is a simulated AES-128 run.
          </p>
        </div>
      </div>
    </section>
  );
}
