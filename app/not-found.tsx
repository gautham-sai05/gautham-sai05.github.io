import { HardFault } from '@/components/fun/HardFault';

export const metadata = { title: 'No ACK' };

/** 404: the core faulted fetching an address nothing lives at. */
export default function NotFound() {
  return (
    <div className="shell flex min-h-[80vh] flex-col justify-center pb-16 pt-28">
      <p className="mono text-[0.75rem] text-signal">error: 404</p>
      <h1 className="display mt-4 text-[clamp(3rem,10vw,8rem)]">HardFault</h1>
      <HardFault />
    </div>
  );
}
