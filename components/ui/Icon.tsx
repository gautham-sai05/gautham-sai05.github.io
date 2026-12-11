/** Hand-drawn 16px stroke icons. Decorative: always aria-hidden. */
const paths = {
  arrow: 'M3 8h10M9 4l4 4-4 4',
  out: 'M6 3h7v7M13 3 4 12',
  down: 'M8 2v9M4 7l4 4 4-4M3 14h10',
  copy: 'M5 5h8v8H5zM3 11V3h8',
  check: 'M3 8.5 6.5 12 13 4',
  mail: 'M2 4h12v8H2zM2 4l6 5 6-5',
  search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM11 11l3 3',
  sun: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3',
  moon: 'M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z',
  github:
    'M8 1.5a6.5 6.5 0 0 0-2 12.7c.3 0 .4-.2.4-.4v-1.3c-1.8.4-2.2-.8-2.2-.8-.3-.8-.7-1-.7-1-.6-.4 0-.4 0-.4.7 0 1 .7 1 .7.6 1 1.6.7 2 .5 0-.4.2-.7.4-.9-1.4-.2-3-.7-3-3.2 0-.7.3-1.3.7-1.7-.1-.2-.3-.9.1-1.8 0 0 .5-.2 1.8.7a6 6 0 0 1 3.2 0c1.2-.9 1.8-.7 1.8-.7.3.9.1 1.6.1 1.8.4.4.7 1 .7 1.7 0 2.5-1.5 3-3 3.2.3.2.5.6.5 1.2v1.8c0 .2.1.4.4.4A6.5 6.5 0 0 0 8 1.5z',
  linkedin: 'M3 6h2v7H3zM4 2.5a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2zM7 6h2v1c.4-.7 1.2-1.2 2.2-1.2 1.6 0 2.3 1 2.3 2.8V13h-2V9c0-.9-.3-1.5-1.1-1.5S9 8.1 9 9v4H7z',
  menu: 'M2 5h12M2 11h12',
  close: 'M3 3l10 10M13 3 3 13',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  const filled = name === 'github' || name === 'linkedin';
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
