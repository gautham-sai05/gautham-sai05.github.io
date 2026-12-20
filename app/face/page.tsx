import type { Metadata } from 'next';
import { TransitionLink as Link } from '@/components/fx/transition/TransitionLink';
import { Icon } from '@/components/ui/Icon';
import { FaceScene } from '@/components/face/FaceScene';
import { site } from '@/content/site';
import s from '@/components/face/Face.module.css';

export const metadata: Metadata = {
  title: { absolute: 'Gautham Sai' },
  robots: { index: false, follow: false },
};

export default function FacePage() {
  return (
    <section data-band="instrument" className={s.scene} aria-label={site.name}>
      <div className={`shell ${s.top}`}>
        <Link href="/" className="group inline-flex min-h-11 items-center gap-2 text-[0.9375rem] text-ink-2 hover:text-ink">
          <Icon name="arrow" className="rotate-180 transition-transform group-hover:-translate-x-1" />
          back
        </Link>
      </div>
      <div className={s.stage}>
        <FaceScene />
      </div>
      <div className={`shell ${s.caption}`}>
        <h1 className="wide text-[clamp(1.5rem,1rem+2vw,2.5rem)] font-[750] leading-none tracking-[-0.01em]">{site.name}</h1>
        <p className="mono text-[0.75rem] text-ink-3">{site.role}</p>
      </div>
    </section>
  );
}
