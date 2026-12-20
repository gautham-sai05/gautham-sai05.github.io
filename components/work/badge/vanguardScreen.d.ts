export type BadgeButton = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'start' | 'pause';

export interface BadgeEmulator {
  press(b: BadgeButton): void;
  down(b: BadgeButton): void;
  up(b: BadgeButton): void;
  setSound(on: boolean): void;
  destroy(): void;
}

export interface MountOptions {
  onLeds?: (leds: number[]) => void;
  sound?: boolean;
  reducedMotion?: boolean;
  attractAfter?: number;
  onSound?: (on: boolean) => void;
}

export function mount(canvas: HTMLCanvasElement, opts?: MountOptions): BadgeEmulator;

declare const VanguardScreen: { mount: typeof mount; tracks: { t: string; bpm: number; n: number[] }[] };
export default VanguardScreen;
