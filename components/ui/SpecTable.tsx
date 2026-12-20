import type { Spec } from '@/content/projects';
import { cn } from '@/lib/cn';
import { Counter } from './Counter';

/** Electrical-characteristics style table: parameter on the left, value on the right. */
export function SpecTable({ specs, className, dense }: { specs: Spec[]; className?: string; dense?: boolean }) {
  return (
    <dl className={cn('border-t border-rule-strong text-[0.9375rem]', className)}>
      {specs.map((s) => (
        <div key={s.k} className={cn('flex items-baseline justify-between gap-4 border-b border-rule', dense ? 'py-1.5' : 'py-2')}>
          <dt className="text-ink-2">{s.k}</dt>
          <dd className="mono tnum text-right text-[0.9375rem] text-ink">
            {typeof s.num === 'number' ? (
              <Counter to={s.num} decimals={s.decimals} prefix={s.prefix} suffix={s.suffix} fallback={s.v} />
            ) : (
              s.v
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
