/**
 * Assembly steps for the CompatrIoT V3 board. Regions are in percent of the
 * board-cutout.webp frame (1091 x 811), deliberately generous so the slice
 * never cuts through a part. s/d are the start and length of the drop-in on
 * scroll progress 0..1.
 */
export type Region = { x: number; y: number; w: number; h: number };
export type Step = { key: string; part: string; line: string; region?: Region; s: number; d: number };

export const BOARD = { src: '/images/compatriot/board-cutout.webp', width: 1091, height: 811 };

export const STEPS: Step[] = [
  {
    key: 'bare',
    part: 'Bare board',
    line: 'The hardware security training platform, before anything is placed.',
    s: 0,
    d: 0.1,
  },
  {
    key: 'esp',
    part: 'ESP32-C6',
    line: 'The RISC-V MCU, carrying BLE and Wi-Fi for wireless research.',
    region: { x: 40.5, y: 9.5, w: 15.5, h: 21.5 },
    s: 0.1,
    d: 0.13,
  },
  {
    key: 'stm',
    part: 'STM32F103',
    line: 'The second MCU, alongside the ESP32-C6, exposing UART, I2C, SPI and SWD.',
    region: { x: 39.5, y: 41.5, w: 8.5, h: 11.5 },
    s: 0.27,
    d: 0.13,
  },
  {
    key: 'eth',
    part: 'W5500 + RJ45',
    line: 'Ethernet, so CAN frames can travel over IP.',
    region: { x: 9, y: 15, w: 22.5, h: 26.5 },
    s: 0.44,
    d: 0.13,
  },
  {
    key: 'can',
    part: 'EEPROM + SPI flash',
    line: 'I²C EEPROM and SPI NOR flash, there to be read out and probed.',
    region: { x: 59.5, y: 53.5, w: 19, h: 14.5 },
    s: 0.61,
    d: 0.13,
  },
  {
    key: 'pwr',
    part: 'Powered',
    line: 'Both MCUs up and talking. The offline CTF runs on the board itself.',
    s: 0.78,
    d: 0.1,
  },
];

/** Step boundaries used by the label switch: step i is active from STEPS[i].s. */
export function stepAt(p: number) {
  let i = 0;
  for (let k = 0; k < STEPS.length; k++) if (p >= STEPS[k].s) i = k;
  return i;
}
