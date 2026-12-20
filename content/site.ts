/**
 * Single source of truth for everything on the site except project case studies
 * (see content/projects.ts). Every claim here comes from the resume or from
 * public GitHub / verified public pages. Link fields are optional on purpose:
 * omit a link rather than guess one.
 */

export type ExternalLink = {
  label: string;
  href: string;
};

export const site = {
  url: 'https://gautham-sai05.github.io',
  name: 'Gautham Sai',
  title: 'Gautham Sai: hardware security and embedded engineer',
  description:
    'Gautham Sai builds hardware security platforms (training boards, CTF badges, CAN testbeds) and teaches people how to break them. Hardware Team Lead at Team bi0s, co-founder of The Wired Village.',
  /** One line, above the fold, answering "what does this person do?" */
  oneLiner: 'I build hardware for security training, then show people how to break it.',
  role: 'Hardware security and embedded engineer',
  location: 'Kerala, India',
  email: '2005gauthamsai@gmail.com',
  resume: '/resume/Gautham-Sai-Resume.pdf',
  discord: 'the_cyberhawk',
  links: {
    github: 'https://github.com/gautham-sai05',
    linkedin: 'https://www.linkedin.com/in/gautham-sai-b3781b205',
    bi0s: 'https://www.bi0shardware.in/',
    wiredVillage: 'https://thewiredvillage.com',
    source: 'https://github.com/gautham-sai05/gautham-sai05.github.io',
  },
} as const;

/** Sections of the homepage, in order. Used by the header and the command palette. */
export const sections = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'talks', label: 'Talks' },
  { id: 'experience', label: 'Experience' },
  { id: 'publication', label: 'Publication' },
  { id: 'skills', label: 'Skills' },
  { id: 'recognition', label: 'Recognition' },
  { id: 'contact', label: 'Contact' },
] as const;

export type SectionId = (typeof sections)[number]['id'];

/* ------------------------------------------------------------------ about */

export const about = {
  /** Kept short on purpose: 40–70 words of running text. */
  lines: [
    'ECE undergrad at Amrita Vishwa Vidyapeetham, Amritapuri.',
    'I lead the hardware team at Team bi0s: custom PCBs, firmware, CTF infrastructure and mentoring.',
    'My projects go the whole way: schematic, board, firmware, bring-up, test. Then someone attacks them, usually on purpose.',
  ],
  now: ['Embedded Linux', 'BLE systems', 'PCB design', 'Automotive networks', 'Hardware security'],
  setup: 'EndeavourOS + Hyprland',
  facts: [
    { k: 'Role', v: 'Hardware Team Lead, Team bi0s' },
    { k: 'Also', v: 'Co-founder, The Wired Village' },
    { k: 'Study', v: 'B.Tech ECE, Amrita, 2024 to now' },
    { k: 'Speaks', v: 'English, Malayalam, Tamil, Hindi' },
  ],
};

export type Milestone = {
  /** Sortable year; `when` is the display string. */
  year: number;
  when: string;
  title: string;
  detail: string;
  kind: 'study' | 'role' | 'talk' | 'paper' | 'build' | 'award';
  upcoming?: boolean;
  href?: string;
};

/** The path, shown (not narrated) as a timeline. A real sequence, so it is numbered by year. */
export const milestones: Milestone[] = [
  { year: 2023, when: '2021–23', title: 'Higher secondary', detail: 'Sacred Heart HSS, Dwaraka', kind: 'study' },
  { year: 2024, when: '2024', title: 'B.Tech ECE starts', detail: 'Amrita Vishwa Vidyapeetham, Amritapuri', kind: 'study' },
  { year: 2025, when: '2025', title: 'Two hackathon wins', detail: 'TWIST Hack 2025, IGNITE 2025 Ideathon', kind: 'award' },
  { year: 2025, when: '2025', title: 'Hardware Team Lead, Team bi0s', detail: 'Embedded and automotive security', kind: 'role' },
  { year: 2026, when: '2026', title: 'IEEE paper', detail: 'Smart anti-tremor glove, IDCIoT 2026', kind: 'paper', href: 'https://doi.org/10.1109/IDCIOT67589.2026.11455655' },
  { year: 2026, when: '2026', title: 'Vanguard badge ships', detail: 'Hardware CTF badge for INCTF 2026', kind: 'build' },
  { year: 2026, when: 'Sep 2026', title: 'IndiaFOSS talk', detail: 'AES keys out of embedded devices', kind: 'talk', href: 'https://fossunited.org/c/indiafoss/2026/cfp/erphckugi7' },
  { year: 2026, when: '2026', title: 'Black Hat India Arsenal', detail: 'Presented CompatrIoT', kind: 'talk' },
  { year: 2026, when: '2026', title: 'Co-founded The Wired Village', detail: 'Volunteer hardware hacking village', kind: 'role', href: 'https://thewiredvillage.com' },
  { year: 2027, when: 'Mar 2027', title: 'Black Hat Asia Arsenal', detail: 'Selected. Singapore.', kind: 'talk', upcoming: true },
];

/* ------------------------------------------------------------------ talks */

export type Talk = {
  event: string;
  place?: string;
  when: string;
  role: string;
  title: string;
  /** One sentence. */
  blurb: string;
  status: 'upcoming' | 'delivered';
  coSpeakers?: string[];
  href?: string;
  /** Badge colour band, a token name from globals.css */
  band: 'signal' | 'ink' | 'copper' | 'link';
};

export const talks: Talk[] = [
  {
    event: 'Black Hat Asia 2027',
    place: 'Singapore',
    when: 'Mar 2027',
    role: 'Arsenal',
    title: 'CompatrIoT: A Multi-Domain Cyber-Physical Security Range',
    blurb: 'Hands-on platform for embedded, firmware, automotive, network and wireless security.',
    status: 'upcoming',
    href: 'https://blackhat.com/asia/arsenal/schedule/#compatriot--a-multi-domain-cyber-physical-security-range-59039',
    band: 'signal',
  },
  {
    event: 'Black Hat India 2026',
    place: 'Bengaluru',
    when: '2026',
    role: 'Arsenal',
    title: 'CompatrIoT',
    blurb: 'Hands-on hardware, firmware and wireless security, shown alongside SYSRUPT (Portable OT Cyber Range).',
    status: 'delivered',
    href: 'https://www.blackhat-india.com/arsenal-schedule#sysrupt-portable-ot-cyber-range-60032',
    band: 'ink',
  },
  {
    event: 'IndiaFOSS 2026',
    place: 'Bengaluru, Security devroom',
    when: '27 Sep 2026',
    role: 'Speaker',
    title: 'Extracting AES Keys from Embedded Devices Using Open Source Hardware',
    blurb: 'ChipWhisperer power analysis, live, ending in a recovered AES key.',
    status: 'delivered',
    coSpeakers: ['Alwin Varghese'],
    href: 'https://fossunited.org/c/indiafoss/2026/cfp/erphckugi7',
    band: 'copper',
  },
  {
    event: 'bi0s Meetup',
    when: '',
    role: 'Speaker',
    title: 'Introduction to Side-Channel Analysis',
    blurb: 'Fundamentals plus live demos of physical leakage from embedded devices.',
    status: 'delivered',
    band: 'link',
  },
];

/* ------------------------------------------------------------- experience */

export type Role = {
  org: string;
  role: string;
  period: string;
  current: boolean;
  /** One line each. */
  points: string[];
  /** Short tags that cycle in the live ticker. */
  ships: string[];
  href?: string;
  photo?: { src: string; alt: string; width: number; height: number; caption?: string; credit: string; creditHref: string };
};

export const experience: Role[] = [
  {
    org: 'Team bi0s',
    role: 'Hardware Team Lead',
    period: '2025 – now',
    current: true,
    points: [
      'Lead hardware security work across embedded and automotive.',
      'Drive security platforms, custom PCBs, firmware integration and CTF infrastructure.',
      'Mentor the team hands-on.',
    ],
    ships: ['custom PCBs', 'firmware', 'CTF infra', 'Vanguard', 'CompatrIoT', 'mentoring'],
    href: 'https://www.bi0shardware.in/',
  },
  {
    org: 'The Wired Village',
    role: 'Co-founder',
    period: '2026 – now',
    current: true,
    points: [
      'Volunteer-run hardware hacking village: badges and training kits with real buses, radios and chips, brought to security conferences.',
      'Helped deliver the Black Hat India 2026 Arsenal Lab, which used the CompatrIoT and SYSRUPT kits.',
    ],
    ships: ['badges', 'training kits', 'Arsenal Lab', 'CompatrIoT'],
    href: 'https://thewiredvillage.com',
    photo: {
      src: '/images/wired-village/code-blue-2026.webp',
      alt: 'A full room of players at laptops with badges and boards on the tables, at CODE BLUE 2026',
      width: 1400,
      height: 1091,
      credit: 'Photo: The Wired Village',
      creditHref: 'https://thewiredvillage.com',
    },
  },
];

/* ------------------------------------------------------------ publication */

export const publication = {
  title: 'An IoT-based Smart Glove for Real-Time Tremor Detection and Suppression in Parkinson’s Patients',
  authors: ['Gautham Sai', 'Hrishikesh S.', 'Gunisha Kaur', 'Gowrinandana R. Kaimal', 'Aswathy K. Nair', 'Prajitha S.'],
  self: 'Gautham Sai',
  venue:
    '2026 4th International Conference on Intelligent Data Communication Technologies and Internet of Things (IDCIoT)',
  publisher: 'IEEE',
  year: 2026,
  doi: '10.1109/IDCIOT67589.2026.11455655',
  href: 'https://doi.org/10.1109/IDCIOT67589.2026.11455655',
  project: 'smart-anti-tremor-glove',
};

/* ----------------------------------------------------------------- skills */

/**
 * Skills drawn as an IC pinout. Four sides of ten pins.
 * `uses` maps a pin to things on this site that actually used it.
 */
export type Pin = {
  name: string;
  uses?: string[];
  /** The no-connect pin. */
  nc?: boolean;
};

export type Port = {
  id: 'PA' | 'PB' | 'PC' | 'PD';
  label: string;
  side: 'left' | 'top' | 'right' | 'bottom';
  pins: Pin[];
};

export const ports: Port[] = [
  {
    id: 'PA',
    label: 'Protocols',
    side: 'left',
    pins: [
      { name: 'CAN', uses: ['CAN Bus toolkit', 'CompatrIoT'] },
      { name: 'UDS', uses: ['CompatrIoT'] },
      { name: 'UART', uses: ['CompatrIoT'] },
      { name: 'SPI', uses: ['CompatrIoT', 'MCP2515 in the CAN toolkit'] },
      { name: 'I2C', uses: ['CompatrIoT'] },
      { name: 'BLE', uses: ['Vanguard', 'CompatrIoT', 'PeerDrop'] },
      { name: 'Wi-Fi', uses: ['CompatrIoT', 'RF fingerprinting (802.11g)'] },
      { name: 'LoRa', uses: ['Vanguard'] },
      { name: 'MQTT' },
      { name: 'NC', nc: true },
    ],
  },
  {
    id: 'PB',
    label: 'Embedded',
    side: 'top',
    pins: [
      { name: 'ESP32', uses: ['Vanguard (ESP32-S3)', 'CompatrIoT (ESP32-C6)', 'PeerDrop'] },
      { name: 'ESP-IDF', uses: ['Vanguard firmware'] },
      { name: 'STM32', uses: ['CompatrIoT (STM32F103)', 'STM32 workshop, Anokha 2024'] },
      { name: 'Arduino', uses: ['CAN Bus toolkit', 'Vanguard (PlatformIO build)'] },
      { name: 'Raspberry Pi' },
      { name: 'LPC2148' },
      { name: 'Firmware', uses: ['Vanguard CTF firmware', 'CompatrIoT'] },
      { name: 'C', uses: ['CompatrIoT firmware', 'Vanguard firmware'] },
      { name: 'Embedded C', uses: ['Smart anti-tremor glove', 'CompatrIoT (STM32)'] },
      { name: 'Python', uses: ['RF fingerprinting', 'budslab'] },
    ],
  },
  {
    id: 'PC',
    label: 'Tools',
    side: 'right',
    pins: [
      { name: 'KiCad', uses: ['Vanguard', 'CompatrIoT', 'Theyyam badge'] },
      { name: 'ChipWhisperer', uses: ['IndiaFOSS 2026 talk'] },
      { name: 'Wireshark', uses: ['CompatrIoT wireless challenges'] },
      { name: 'GNU Radio' },
      { name: 'PulseView', uses: ['CompatrIoT embedded challenges'] },
      { name: 'LTspice' },
      { name: 'MATLAB', uses: ['Caterpillar Tech Challenge 2026'] },
      { name: 'Linux', uses: ['Auralis', 'daily driver: EndeavourOS'] },
      { name: 'Git', uses: ['CompatrIoT', 'CAN Bus toolkit'] },
      { name: 'GitHub', uses: ['CompatrIoT', 'CAN Bus toolkit', 'Theyyam badge', 'budslab', 'Auralis'] },
    ],
  },
  {
    id: 'PD',
    label: 'Security + hardware',
    side: 'bottom',
    pins: [
      { name: 'HW security', uses: ['Team bi0s', 'The Wired Village'] },
      { name: 'Embedded sec', uses: ['CompatrIoT'] },
      { name: 'Side-channel', uses: ['IndiaFOSS 2026 talk', 'bi0s Meetup talk'] },
      { name: 'Automotive', uses: ['CAN Bus toolkit', 'CompatrIoT'] },
      { name: 'CTF dev', uses: ['bi0sCTF hardware challenges', 'CompatrIoT (18 challenges)', 'Vanguard'] },
      { name: 'PCB design', uses: ['Vanguard', 'CompatrIoT', 'Theyyam badge'] },
      { name: 'Schematics', uses: ['Vanguard', 'CompatrIoT', 'Theyyam badge'] },
      { name: 'Circuits', uses: ['Smart anti-tremor glove'] },
      { name: 'Bring-up', uses: ['Vanguard'] },
      { name: 'Debugging', uses: ['Vanguard bring-up', 'CompatrIoT'] },
    ],
  },
];

/** The easter-egg flag behind the NC pin. A joke, not a claim. */
export const ncFlag = 'flag{n0_c0nn3ct_but_y0u_pr0b3d_1t}';

/* ------------------------------------------------------------ recognition */

export type Achievement = {
  place: string;
  event: string;
  year: string;
  /** Round or host, one short line. */
  at: string;
  note?: string;
};

export const achievements: Achievement[] = [
  {
    place: '2nd runner-up',
    event: 'Caterpillar Tech Challenge',
    year: '2026',
    at: 'National finals',
    note: 'Contributed to an LSTM-based adaptive PI controller in MATLAB/Simulink.',
  },
  { place: '1st place', event: 'TWIST Hack', year: '2025', at: 'FOSS Fest' },
  { place: '1st prize', event: 'IGNITE Ideathon', year: '2025', at: 'Amrita Vishwa Vidyapeetham' },
];

export type Certification = { name: string; issuer: string; year: string };

export const certifications: Certification[] = [
  { name: 'ISEA–ISAP', issuer: 'Security & Privacy Conference, IIT Madras', year: '2026' },
  { name: 'Embedded Systems with STM32', issuer: 'Anokha', year: '2024' },
  { name: 'Semiconductor Workshop', issuer: 'Vidyut', year: '2025' },
];

/* ------------------------------------------------------------------ bench */

/** Side work from GitHub. Secondary to the five selected projects. */
export type BenchItem = {
  name: string;
  line: string;
  role?: string;
  href?: string;
  tags: string[];
};

export const bench: BenchItem[] = [
  {
    name: 'Theyyam badge',
    line: 'USB-C night-light PCB badge for Space Carnival 2026. Dark room, the eyes light up.',
    href: 'https://github.com/gautham-sai05/theyyam-badge',
    tags: ['KiCad', 'PCB art', 'LDR + BC547'],
  },
  {
    name: 'budslab',
    line: 'Early-stage reverse engineering of the OnePlus Buds 4. Phase 1 of 8: Bluetooth SDP recon so far.',
    href: 'https://github.com/gautham-sai05/budslab',
    tags: ['Bluetooth', 'RE', 'Python'],
  },
  {
    name: 'PeerDrop',
    line: 'Offline peer-to-peer data exchange over BLE on ESP32.',
    role: 'Contributor',
    href: 'https://github.com/Alwin111/PeerDrop',
    tags: ['ESP32', 'BLE'],
  },
  {
    name: 'Auralis',
    line: 'Unofficial Apple Music desktop client for Linux, with MPRIS and a mini player.',
    href: 'https://github.com/gautham-sai05/Auralis',
    tags: ['Electron', 'Linux', 'TypeScript'],
  },
];
