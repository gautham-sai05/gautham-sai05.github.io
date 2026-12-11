import { Section } from '@/components/ui/Section';
import { Pinout } from './Pinout';

export function Skills() {
  return (
    <Section id="skills" n="6" title="Skills" note="Forty pins. Each one is a protocol, part, tool or practice I use." hint="Probe the pins. One is not connected.">
      <Pinout />
    </Section>
  );
}
