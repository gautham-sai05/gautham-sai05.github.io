import Link from 'next/link';

export const metadata = { title: 'No ACK' };

/** 404: a CAN frame nobody acknowledged. */
export default function NotFound() {
  return (
    <div className="shell flex min-h-[80vh] flex-col justify-center pb-16 pt-28">
      <p className="mono text-[0.75rem] text-signal">error: ACK slot recessive</p>
      <h1 className="display mt-4 text-[clamp(3.5rem,13vw,11rem)]">404</h1>
      <div className="mt-8 max-w-3xl overflow-hidden rounded-[8px] border border-black/40 bg-[var(--scope-bg)] p-4" aria-hidden="true">
        <svg viewBox="0 0 600 60" className="h-14 w-full" preserveAspectRatio="none">
          <path d="M0 10 H40 V50 H70 V10 H90 V50 H150 V10 H170 V50 H200 V10 H260 V50 H300 V10 H360 V50 H380 V10 H600" fill="none" stroke="var(--ch-can)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <rect x="420" y="2" width="30" height="56" fill="rgba(255,90,78,0.15)" stroke="var(--ch-sig)" strokeDasharray="3 3" />
        </svg>
        <p className="mono mt-2 text-[0.7rem] text-[var(--scope-ink)]">
          frame sent to this address. ACK: <span className="text-[var(--ch-sig)]">nobody</span>
        </p>
      </div>
      <p className="mt-8 max-w-[40ch] text-[1.1rem] text-ink-2">Nothing on the bus answers at this URL.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-bg hover:bg-signal hover:text-signal-ink">
          Back to the homepage
        </Link>
        <Link href="/#work" className="inline-flex min-h-11 items-center rounded-full border border-rule-strong px-5 font-semibold">
          See the work
        </Link>
      </div>
    </div>
  );
}
