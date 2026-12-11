/**
 * Project case studies. The homepage shows `line` + `specs`; /projects/[slug]
 * renders everything. Only `slug`, `title`, `line`, `specs`, `did` and `figure`
 * are required. Add `links`, `gallery` and `sections` as real material appears.
 */
import type { ExternalLink } from './site';

export type Spec = {
  k: string;
  v: string;
  /** If set, the value counts up to this number when scrolled into view. */
  num?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
};

export type GalleryImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  /** 'real' = from his repos. 'illustration' = generated for this site. */
  kind: 'real' | 'illustration';
  credit?: string;
};

export type ProjectSection = {
  heading: string;
  body?: string;
  points?: string[];
};

/** Which purpose-made SVG illustration to draw (components/figures). */
export type FigureId = 'compatriot' | 'vanguard' | 'can' | 'rf' | 'glove';

export type Project = {
  slug: string;
  title: string;
  /** What kind of thing it is, two to four words. */
  kind: string;
  year: string;
  /** One sentence. Used on cards, metadata and the palette. */
  line: string;
  /** His part in it, stated as the resume states it. Omit when the resume does not say. */
  role?: string;
  specs: Spec[];
  /** What he did: short lines, from the resume. */
  did: string[];
  stack: string[];
  figure: FigureId;
  /** Hex channel colour (see --ch-* tokens) used as the project accent in figures. */
  channel: 'uart' | 'can' | 'pwr' | 'clk' | 'sig';
  links?: ExternalLink[];
  gallery?: GalleryImage[];
  sections?: ProjectSection[];
};

export const projects: Project[] = [
  {
    slug: 'compatriot-v3',
    title: 'CompatrIoT V3',
    kind: 'Hardware security training platform',
    year: '2026',
    line: 'ESP32-C6 and an STM32F103 on one board, with a W5500 so CAN frames can travel over Ethernet. 18 offline CTF challenges.',
    role: 'Developed with Team bi0s',
    specs: [
      { k: 'MCUs', v: 'ESP32-C6 (RISC-V) + STM32F103C8T6' },
      { k: 'Network', v: 'W5500 Ethernet, CAN over IP' },
      { k: 'Interfaces', v: '9', num: 9 },
      { k: 'Challenges', v: '18', num: 18 },
      { k: 'Domains', v: '3', num: 3 },
    ],
    did: [
      'Built the dual-MCU platform: ESP32-C6 alongside an STM32F103C8T6, with W5500 Ethernet carrying CAN over IP.',
      'Integrated CAN, UDS, ISO-TP, UART, I2C, SPI, SWD, BLE and Wi-Fi for embedded, automotive and wireless research.',
      'Built the offline CTF: 18 challenges in 3 domains, each runs standalone, with documentation.',
    ],
    stack: ['ESP32-C6', 'STM32F103', 'W5500', 'CAN', 'UDS', 'ISO-TP', 'UART', 'I2C', 'SPI', 'SWD', 'BLE', 'Wi-Fi'],
    figure: 'compatriot',
    channel: 'can',
    links: [
      { label: 'CompatrIoT on GitHub (traboda)', href: 'https://github.com/traboda/CompatrIoT' },
      { label: 'The Wired Village', href: 'https://thewiredvillage.com' },
    ],
    sections: [
      {
        heading: 'Where it has been',
        points: [
          'Black Hat India 2026, Arsenal.',
          'Selected for Black Hat Asia 2027 Arsenal as “CompatrIoT: A Multi-Domain Cyber-Physical Security Range”.',
        ],
      },
    ],
  },
  {
    slug: 'vanguard-badge',
    title: 'Vanguard',
    kind: 'INCTF 2026 hardware badge',
    year: '2026',
    line: 'The hardware CTF badge for INCTF 2026: ESP32-S3, LoRa and BLE on a custom PCB.',
    role: 'Led hardware and embedded development',
    specs: [
      { k: 'Module', v: 'ESP32-S3-WROOM-1' },
      { k: 'Flash', v: '16 MB', num: 16, suffix: ' MB' },
      { k: 'Radios', v: 'LoRa, BLE' },
      { k: 'Event', v: 'INCTF 2026' },
    ],
    did: [
      'Led the hardware: custom PCB, component integration, testing, deployment.',
      'Designed the ESP32-S3-WROOM-1 platform with 16 MB flash, LoRa and BLE, running several apps and modes.',
      'Wrote the INCTF 2026 hardware CTF firmware, and the provisioning, flashing and monitoring workflow.',
      'The platform was also adapted for use in SYSRUPT V2.',
    ],
    stack: ['ESP32-S3', 'LoRa', 'BLE', 'PCB design', 'Firmware', 'Provisioning'],
    figure: 'vanguard',
    channel: 'uart',
  },
  {
    slug: 'can-bus-security-toolkit',
    title: 'CAN Bus Security Toolkit',
    kind: 'Automotive security testbed',
    year: '2026',
    line: 'Three Arduino Nanos on a 500 kbps CAN bus. One of them misbehaves on purpose: it sniffs, injects and floods.',
    specs: [
      { k: 'Nodes', v: '3', num: 3 },
      { k: 'Bitrate', v: '500 kbps', num: 500, suffix: ' kbps' },
      { k: 'Controller', v: 'MCP2515 + TJA1050' },
      { k: 'Attacks', v: 'Sniff, inject, DoS' },
    ],
    did: [
      'Built a three-node CAN bus from Arduino Nanos and MCP2515/TJA1050 modules to stand in for ECUs.',
      'ECU A sends rpm=<value> on ID 0x12 from a potentiometer; ECU B receives it.',
      'A tool node sniffs, injects, and floods ID 0x1 to win arbitration and starve real ECUs.',
    ],
    stack: ['Arduino Nano', 'MCP2515', 'TJA1050', 'C++', 'CAN 2.0A'],
    figure: 'can',
    channel: 'can',
    links: [{ label: 'Source on GitHub', href: 'https://github.com/gautham-sai05/CAN-Bus-Communication-Security-Toolkit' }],
    gallery: [
      { src: '/images/can/circuit.webp', alt: 'Wiring diagram: two Arduino Nanos each wired over SPI to an MCP2515 CAN module, the modules joined by CANH and CANL', width: 1021, height: 389, caption: 'Wiring, two of the three nodes.', kind: 'real' },
      { src: '/images/can/signal.webp', alt: 'Logic analyser capture of SPI traffic with decoded bytes', width: 796, height: 384, caption: 'SPI between Nano and MCP2515, decoded.', kind: 'real' },
      { src: '/images/can/sniffer.webp', alt: 'Serial monitor output of the sniffer mode listing received CAN packets', width: 501, height: 308, caption: 'Sniffing mode.', kind: 'real' },
      { src: '/images/can/dos.webp', alt: 'Serial monitor output showing denial of service in process', width: 357, height: 179, caption: 'DoS mode.', kind: 'real' },
      { src: '/images/can/menu.webp', alt: 'Serial menu of the tool node offering sniffing, denial of service and injection', width: 518, height: 173, caption: 'Tool node menu.', kind: 'real' },
    ],
  },
  {
    slug: 'rf-fingerprinting',
    title: 'RF Fingerprinting',
    kind: 'IoT device authentication',
    year: '2025',
    line: 'Telling 30 same-model IoT devices apart from their Wi-Fi signal alone. No hardware needed, just a public dataset.',
    specs: [
      { k: 'Devices', v: '30', num: 30 },
      { k: 'Samples', v: '~30,000', num: 30000, prefix: '~' },
      { k: 'Random Forest', v: '99.89%', num: 99.89, decimals: 2, suffix: '%' },
      { k: '1D CNN', v: '89.71%', num: 89.71, decimals: 2, suffix: '%' },
      { k: 'RF at 20 dB SNR', v: '89.04%', num: 89.04, decimals: 2, suffix: '%' },
    ],
    did: [
      'Hardware-free framework on the public RFFI Wi-Fi 802.11g dataset: 30 same-model devices.',
      'Compared Random Forest and a 1D CNN on seven pre-extracted RF features, stratified 80/20 split.',
      'Stress-tested with additive Gaussian noise from 0 to 20 dB SNR, no retraining.',
    ],
    stack: ['Python', 'Random Forest', '1D CNN', '802.11g', 'RFFI'],
    figure: 'rf',
    channel: 'clk',
  },
  {
    slug: 'smart-anti-tremor-glove',
    title: 'Smart Anti-Tremor Glove',
    kind: 'Wearable, IEEE published',
    year: '2026',
    line: 'A glove that spots 4–7 Hz tremor and answers with vibration. Published at IEEE IDCIoT 2026.',
    role: 'First author',
    specs: [
      { k: 'Threshold', v: '0.08 g', num: 0.08, decimals: 2, suffix: ' g' },
      { k: 'Band', v: '4–7 Hz' },
      { k: 'Motors', v: '5', num: 5 },
      { k: 'Telemetry', v: '20 Hz', num: 20, suffix: ' Hz' },
      { k: 'Latency', v: '< 80 ms', num: 80, prefix: '< ', suffix: ' ms' },
    ],
    did: [
      'Designed the wearable: an IMU, five vibration motors and Bluetooth.',
      'Threshold detection at 0.08 g with PWM vibration feedback for 4–7 Hz oscillation.',
      '20 Hz telemetry under 80 ms delay through a 15-minute continuous test.',
    ],
    stack: ['IMU', 'PWM', 'Bluetooth', 'Embedded C'],
    figure: 'glove',
    channel: 'pwr',
    links: [{ label: 'Paper (DOI)', href: 'https://doi.org/10.1109/IDCIOT67589.2026.11455655' }],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
