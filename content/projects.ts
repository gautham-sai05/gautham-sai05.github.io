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
  /**
   * 'real' = an image from a repo (his own, or a project he contributed to).
   * 'render' = a 3D-style render generated for this site.
   * 'illustration' = a flat drawing generated for this site.
   */
  kind: 'real' | 'render' | 'illustration';
  /** Visible credit line, required for third-party images. */
  credit?: string;
  creditHref?: string;
  /** Overrides the printed kind label, e.g. 'Photo' or 'Screenshot'. */
  label?: string;
  /** Screenshot with its own white background: white plate. */
  onWhite?: boolean;
  /** Photo shot on black: dark plate in both themes. */
  plate?: 'dark';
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
  /** Lead image for the homepage entry and the top of the project page. Falls back to the drawing. */
  cover?: GalleryImage;
  /** Lead image on the project page when it should differ from the homepage cover. */
  lead?: GalleryImage;
  gallery?: GalleryImage[];
  /** UI screenshots, shown as a strip. */
  screens?: GalleryImage[];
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
    cover: {
      src: '/images/compatriot/board-cutout.webp',
      alt: 'Photo of the white CompatrIoT V3 board at an angle: Ethernet jack, ESP32-C6 module, headers, and an LCD showing the CompatrIoT splash screen',
      width: 1091,
      height: 811,
      caption: 'CompatrIoT V3, powered up.',
      kind: 'real',
      label: 'Photo',
      credit: 'Photo: The Wired Village', creditHref: 'https://thewiredvillage.com',
    },
    gallery: [
      {
        src: '/images/wired-village/kits-table.webp',
        alt: 'CompatrIoT boards and Vanguard badges laid out on a black tablecloth at an event',
        width: 1200,
        height: 900,
        caption: 'Kits on the Wired Village table: CompatrIoT boards in front, Vanguard badges behind.',
        kind: 'real',
        label: 'Photo',
        credit: 'Photo: The Wired Village', creditHref: 'https://thewiredvillage.com',
      },
    ],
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
      { k: 'Display', v: '320×240 TFT, ST7789' },
      { k: 'Radios', v: 'LoRa 433 MHz, BLE' },
      { k: 'Inputs', v: 'Joystick + 5 buttons' },
      { k: 'Back LEDs', v: '14, two 74HC595', num: 14, suffix: ', two 74HC595' },
      { k: 'Event', v: 'INCTF 2026' },
    ],
    did: [
      'Led the hardware: custom PCB, component integration, testing, deployment.',
      'Designed the ESP32-S3-WROOM-1 platform with 16 MB flash, LoRa and BLE, running several apps and modes.',
      'Wrote the INCTF 2026 hardware CTF firmware, and the provisioning, flashing and monitoring workflow.',
      'The platform was also adapted for use in SYSRUPT V2.',
    ],
    stack: ['ESP32-S3', 'LoRa (LLCC68)', 'BLE', 'ST7789', '74HC595', 'PCB design', 'Firmware', 'Provisioning'],
    figure: 'vanguard',
    channel: 'uart',
    cover: {
      src: '/images/vanguard-badge/cutout.webp',
      alt: 'Photo of the Vanguard badge straight on: black PCB shaped like a fighter craft, with a colour display, a spring antenna, a red joystick and buttons',
      width: 1155,
      height: 1144,
      caption: 'Vanguard, front.',
      kind: 'real',
      label: 'Photo',
      credit: 'Photo: The Wired Village', creditHref: 'https://thewiredvillage.com',
    },
    lead: {
      src: '/images/vanguard-badge/front-photo.webp',
      alt: 'Studio photo of the assembled Vanguard badge on black, its display showing the Amrita InCTF Vanguard boot screen',
      width: 900,
      height: 1150,
      caption: 'Vanguard, assembled, showing the boot screen.',
      kind: 'real',
      label: 'Photo',
      plate: 'dark',
    },
    gallery: [
      {
        src: '/images/vanguard-badge/back-photo.webp',
        alt: 'Studio photo of the back of the Vanguard badge: a battery in its holder, the ESP32-S3 module, the LoRa module under the spring antenna and a USB-C port',
        width: 900,
        height: 1150,
        caption: 'The back: battery holder, ESP32-S3 module, LoRa module, USB-C.',
        kind: 'real',
        label: 'Photo',
        plate: 'dark',
      },
      {
        src: '/images/wired-village/kits-table.webp',
        alt: 'Vanguard badges and CompatrIoT boards laid out on a black tablecloth at an event',
        width: 1200,
        height: 900,
        caption: 'Badges on the Wired Village table.',
        kind: 'real',
        label: 'Photo',
        credit: 'Photo: The Wired Village', creditHref: 'https://thewiredvillage.com',
      },
    ],
    screens: [
      { src: '/images/vanguard-badge/ui/home-screen.webp', alt: 'Vanguard boot screen with the Amrita InCTF logo', width: 720, height: 574, caption: 'Boot screen.', kind: 'real', label: 'Screenshot' },
      { src: '/images/vanguard-badge/ui/main-menu.webp', alt: 'Vanguard main menu listing Challenges, PeerDrop (BLE), Games, Music Player, Settings and Diagnostics, Contacts Manager, Radio Chat', width: 720, height: 541, caption: 'Main menu: challenges, PeerDrop, games, music, settings, contacts, radio chat.', kind: 'real', label: 'Screenshot' },
      { src: '/images/vanguard-badge/ui/radio-chat.webp', alt: 'Radio Chat screen with Quick Messages, Morse (CW), Attack and Back', width: 720, height: 541, caption: 'Radio Chat over LoRa, with a Morse (CW) mode.', kind: 'real', label: 'Screenshot' },
      { src: '/images/vanguard-badge/ui/peerdrop.webp', alt: 'PeerDrop screen searching for nearby badges', width: 720, height: 542, caption: 'PeerDrop: badge-to-badge contact exchange over BLE.', kind: 'real', label: 'Screenshot' },
      { src: '/images/vanguard-badge/ui/game-menu.webp', alt: 'Game menu listing Tetris, Snake, Space Shooter, 2048 and Ship Battle', width: 720, height: 514, caption: 'Five games, Tetris to Ship Battle.', kind: 'real', label: 'Screenshot' },
      { src: '/images/vanguard-badge/ui/music-player.webp', alt: 'Music player screen with a cassette graphic', width: 720, height: 544, caption: 'Music player. It also drives an LED visualiser.', kind: 'real', label: 'Screenshot' },
    ],
    sections: [
      {
        heading: 'What runs on it',
        points: [
          'The INCTF 2026 hardware CTF challenges.',
          'Radio Chat between badges over LoRa, with a Morse (CW) mode.',
          'PeerDrop: contact exchange between two badges over BLE.',
          'Five games: Tetris, Snake, Space Shooter, 2048, Ship Battle.',
          'A music player that drives an LED visualiser, plus contacts and settings.',
        ],
      },
    ],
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
    cover: { src: '/images/can/circuit.webp', alt: 'Wiring diagram: two Arduino Nanos each wired over SPI to an MCP2515 CAN module, the modules joined by CANH and CANL', width: 1021, height: 389, caption: 'Wiring: Nano to MCP2515 over SPI, modules joined on CANH and CANL.', kind: 'real', onWhite: true },
    gallery: [
      { src: '/images/can/menu.webp', alt: 'Serial menu of the tool node offering sniffing, denial of service and injection', width: 518, height: 173, caption: 'Tool node menu.', kind: 'real', onWhite: true },
      { src: '/images/can/sniffer.webp', alt: 'Serial monitor output of the sniffer mode listing received CAN packets', width: 501, height: 308, caption: 'Sniffer output.', kind: 'real', onWhite: true },
      { src: '/images/can/dos.webp', alt: 'Serial monitor output showing denial of service in process', width: 357, height: 179, caption: 'DoS output.', kind: 'real', onWhite: true },
      { src: '/images/can/signal.webp', alt: 'Logic analyser view of SPI traffic with decoded bytes', width: 796, height: 384, caption: 'Signal view: SPI between Nano and MCP2515, decoded.', kind: 'real' },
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
    cover: {
      src: '/images/smart-anti-tremor-glove/render.webp',
      alt: 'Render of a dark knit glove with five coin vibration motors at the fingertips, an IMU board on the back of the hand and a Bluetooth module on the cuff',
      width: 912,
      height: 945,
      caption: 'The glove, stylised: IMU, five vibration motors, Bluetooth.',
      kind: 'render',
    },
    links: [{ label: 'Paper (DOI)', href: 'https://doi.org/10.1109/IDCIOT67589.2026.11455655' }],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
