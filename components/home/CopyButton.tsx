'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';

/** Copies text and confirms in place. Same name before and after: "Copy …" / "Copied". */
export function CopyButton({ text, label, className, dark }: { text: string; label: string; className?: string; dark?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          /* clipboard blocked: the text is visible on the page anyway */
        }
      }}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[0.9375rem] font-semibold transition-[border-color,color,transform] active:scale-[0.97]',
        dark ? 'border-[var(--ch-uart)] bg-[var(--ch-uart)] text-[#0b1013] hover:bg-white hover:border-white' : 'border-rule-strong hover:border-ink',
        className,
      )}
    >
      <Icon name={done ? 'check' : 'copy'} className={done && !dark ? 'text-signal' : ''} />
      <span aria-live="polite">{done ? 'Copied' : label}</span>
    </button>
  );
}
