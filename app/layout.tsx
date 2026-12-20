import type { Metadata, Viewport } from 'next';
import { Archivo, Martian_Mono } from 'next/font/google';
import './globals.css';
import { site } from '@/content/site';
import { Header } from '@/components/shell/Header';
import { Footer } from '@/components/shell/Footer';
import { CommandPalette } from '@/components/shell/CommandPalette';
import { StatusBar } from '@/components/shell/StatusBar';
import { ScrollProgress } from '@/components/scroll/ScrollProgress';
import { LightsOff } from '@/components/fun/LightsOff';
import { BandLife } from '@/components/scroll/BandLife';
import { PageTrace } from '@/components/scroll/PageTrace';
import { MagneticLayer } from '@/components/fx/Magnetic';
import BootSequence, { bootInlineScript, bootCriticalCss } from '@/components/fx/Boot';

const sans = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = Martian_Mono({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: '%s | Gautham Sai' },
  description: site.description,
  alternates: { canonical: '/' },
  authors: [{ name: site.name, url: site.url }],
  openGraph: {
    type: 'profile',
    url: site.url,
    siteName: site.name,
    title: site.title,
    description: site.description,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Gautham Sai: a logic analyser capture decoding his name' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: site.title,
    description: site.description,
    images: ['/og.png'],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e9f3f5' },
    { media: '(prefers-color-scheme: dark)', color: '#0a1a1d' },
  ],
};

// Runs before paint: picks the saved theme or the OS one, so there is no flash.
const themeScript = `(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.dataset.theme=t}catch(e){d.dataset.theme='light'}})();`;

const personLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  url: site.url,
  email: `mailto:${site.email}`,
  jobTitle: 'Hardware Team Lead',
  worksFor: { '@type': 'Organization', name: 'Team bi0s', url: site.links.bi0s },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Amrita Vishwa Vidyapeetham, Amritapuri' },
  address: { '@type': 'PostalAddress', addressRegion: 'Kerala', addressCountry: 'IN' },
  knowsAbout: ['Hardware security', 'Embedded systems', 'PCB design', 'Side-channel analysis', 'Automotive security', 'CAN bus'],
  sameAs: [site.links.github, site.links.linkedin],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <style dangerouslySetInnerHTML={{ __html: bootCriticalCss }} />
        <script dangerouslySetInnerHTML={{ __html: bootInlineScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }} />
      </head>
      <body>
        <BootSequence />
        <a
          href="#main"
          className="fixed left-3 top-3 z-50 -translate-y-24 rounded-full bg-ink px-4 py-2.5 text-[0.9375rem] font-semibold text-bg transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
        <CommandPalette />
        <StatusBar />
        <ScrollProgress />
        <LightsOff />
        <BandLife />
        <PageTrace />
        <MagneticLayer />
      </body>
    </html>
  );
}
