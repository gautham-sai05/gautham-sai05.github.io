'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';

/** Copies text and confirms in place. Same name before and after: "Copy …" / "Copied". */
export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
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
        'inline-flex min-h-11 items-center gap-2 rounded-full border border-rule-strong px-4 text-[0.9rem] font-semibold transition-[border-color,color,transform] hover:border-ink active:scale-[0.97]',
        className,
      )}
    >
      <Icon name={done ? 'check' : 'copy'} className={done ? 'text-signal' : ''} />
      <span aria-live="polite">{done ? 'Copied' : label}</span>
    </button>
  );
}
