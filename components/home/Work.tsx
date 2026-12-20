import { projects } from '@/content/projects';
import { SectionHeader } from '@/components/ui/Section';
import { SectionMotion } from '@/components/scroll/SectionMotion';
import { Stage } from '@/components/work/Stage';
import { WorkRail } from '@/components/work/WorkRail';
import { Bench } from './Bench';

/**
 * Selected work on an instrument band. All five builds use the same Stage. On
 * wide screens the row is pinned and scrolling moves it sideways; on phones,
 * with reduced motion or without JS it is a plain vertical list.
 */
export function Work() {
  const rest = projects.filter((p) => p.slug !== 'compatriot-v3');
  return (
    <section id="work" aria-labelledby="work-title" data-band="instrument" className="band relative">
      <WorkRail
        header={
          <SectionHeader
            id="work"
            n="3"
            title="Selected work"
            note="Four more builds, each taken from schematic to bring-up."
            hint="Scroll to move along the row"
          />
        }
      >
        {rest.map((p, i) => (
          <Stage key={p.slug} p={p} index={i} total={rest.length} />
        ))}
      </WorkRail>
      <div className="shell pb-16 md:pb-24">
        <Bench />
      </div>
      <SectionMotion />
    </section>
  );
}
