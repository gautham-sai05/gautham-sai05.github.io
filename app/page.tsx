import { Hero } from '@/components/home/Hero';
import { About } from '@/components/home/About';
import { Work, WorkMore } from '@/components/home/Work';
import { Teardown } from '@/components/home/Teardown';
import { Talks } from '@/components/home/Talks';
import { Experience } from '@/components/home/Experience';
import { Publication } from '@/components/home/Publication';
import { Skills } from '@/components/home/Skills';
import { Recognition } from '@/components/home/Recognition';
import { Contact } from '@/components/home/Contact';
import { BusMarquee } from '@/components/scroll/BusMarquee';

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Work />
      <Teardown />
      <WorkMore />
      <BusMarquee />
      <Talks />
      <Experience />
      <Publication />
      <Skills />
      <Recognition />
      <Contact />
    </>
  );
}
