import { Hero } from '@/components/home/Hero';
import { About } from '@/components/home/About';
import { Assembly } from '@/components/home/Assembly';
import { Work } from '@/components/home/Work';
import { Talks } from '@/components/home/Talks';
import { Experience } from '@/components/home/Experience';
import { Skills } from '@/components/home/Skills';
import { Recognition } from '@/components/home/Recognition';
import { Contact } from '@/components/home/Contact';

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Assembly n="2" />
      <Work />
      <Talks />
      <Experience />
      <Skills />
      <Recognition />
      <Contact />
    </>
  );
}
