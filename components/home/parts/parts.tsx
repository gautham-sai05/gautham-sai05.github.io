/**
 * The loose parts: real things from his builds, drawn in the same flat
 * datasheet style as the project figures. Every drawing is sized in its own
 * units (1 unit = 1 CSS px at full scale) and the physics body matches it.
 */
import type { ReactElement } from 'react';

const ink = 'var(--ink)';
const ink3 = 'var(--ink-3)';
const paper = 'var(--bg-2)';
const plate = 'var(--mask)';
const mono = 'var(--font-mono)';
const sans = 'var(--font-sans)';

export type PartDef = {
  id: string;
  /** Spoken name for the keyboard focus label. */
  name: string;
  kind: 'box' | 'circle';
  /** Box: full width/height. Circle: w = h = diameter. */
  w: number;
  h: number;
  density?: number;
  friction?: number;
  restitution?: number;
  /** Smallest screens drop the parts with the highest number. */
  tier: 1 | 2 | 3;
  /** Corner radius of the drop shadow, in px. */
  round: number;
  art: () => ReactElement;
};

const Txt = ({ x, y, size, children, fill = ink, weight = 500, anchor = 'middle', font = mono }: { x: number; y: number; size: number; children: React.ReactNode; fill?: string; weight?: number; anchor?: 'start' | 'middle' | 'end'; font?: string }) => (
  <text x={x} y={y} fontSize={size} fill={fill} fontWeight={weight} textAnchor={anchor} fontFamily={font}>
    {children}
  </text>
);

function Esp32() {
  // ESP32-S3-WROOM-1: PCB antenna on top, shield can below, castellated edges.
  const pads = [];
  for (let i = 0; i < 9; i++) {
    const y = 34 + i * 7.2;
    pads.push(<rect key={`l${i}`} x="0" y={y} width="3.2" height="3.6" fill="var(--copper)" />);
    pads.push(<rect key={`r${i}`} x="68.8" y={y} width="3.2" height="3.6" fill="var(--copper)" />);
  }
  return (
    <svg viewBox="0 0 72 100" width="100%" height="100%">
      <rect x="0.75" y="0.75" width="70.5" height="98.5" rx="2.5" fill={plate} stroke={ink} strokeWidth="1.5" />
      <path d="M10 22 V8 h8 v10 h8 v-10 h8 v10 h8 v-10 h8 v10 h8 V8" fill="none" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
      {pads}
      <rect x="6" y="28" width="60" height="64" rx="2" fill={paper} stroke={ink} strokeWidth="1.4" />
      <Txt x={36} y={52} size={9} weight={700}>
        ESP32-S3
      </Txt>
      <Txt x={36} y={63} size={7}>
        WROOM-1
      </Txt>
      <Txt x={36} y={76} size={6.5} fill={ink3}>
        N16R8
      </Txt>
      <circle cx="12" cy="86" r="1.8" fill={ink} />
    </svg>
  );
}

function Lqfp({ w, top, bottom, pins }: { w: number; top: string; bottom: string; pins: number }) {
  // A quad flat pack with `pins` legs per side; body inset 7 units.
  const legs = [];
  const inset = 7;
  const body = w - inset * 2;
  const step = body / (pins + 1);
  for (let i = 1; i <= pins; i++) {
    const p = inset + i * step;
    legs.push(<path key={i} d={`M${p} 0.5v${inset}M${p} ${w - 0.5}v-${inset}M0.5 ${p}h${inset}M${w - 0.5} ${p}h-${inset}`} />);
  }
  return (
    <svg viewBox={`0 0 ${w} ${w}`} width="100%" height="100%">
      <g stroke={ink3} strokeWidth="1.3">{legs}</g>
      <rect x={inset} y={inset} width={body} height={body} rx="2" fill={ink} />
      <circle cx={inset + 5} cy={inset + 5} r="1.8" fill={paper} />
      <Txt x={w / 2} y={w / 2 + 1} size={7.5} weight={700} fill={paper}>
        {top}
      </Txt>
      <Txt x={w / 2} y={w / 2 + 10} size={5.6} fill={paper}>
        {bottom}
      </Txt>
    </svg>
  );
}

function Mcp2515() {
  // The blue-board CAN module: MCP2515 + TJA1050, 8 MHz can, screw terminal, header.
  return (
    <svg viewBox="0 0 90 56" width="100%" height="100%">
      <rect x="0.75" y="0.75" width="88.5" height="54.5" rx="3" fill={plate} stroke={ink} strokeWidth="1.5" />
      <circle cx="6" cy="6" r="2.4" fill="var(--bg)" stroke={ink} strokeWidth="1" />
      <circle cx="6" cy="50" r="2.4" fill="var(--bg)" stroke={ink} strokeWidth="1" />
      {/* screw terminal, CANH / CANL */}
      <rect x="2" y="17" width="14" height="22" rx="1.5" fill="var(--ch-can)" stroke={ink} strokeWidth="1.2" />
      <circle cx="9" cy="23" r="2.6" fill={paper} stroke={ink} strokeWidth="1" />
      <circle cx="9" cy="33" r="2.6" fill={paper} stroke={ink} strokeWidth="1" />
      {/* chips */}
      <rect x="24" y="8" width="26" height="14" rx="1.5" fill={ink} />
      <Txt x={37} y={17.5} size={5.6} fill={paper} weight={600}>
        MCP2515
      </Txt>
      <rect x="24" y="34" width="20" height="12" rx="1.5" fill={ink} />
      <Txt x={34} y={42} size={4.8} fill={paper}>
        TJA1050
      </Txt>
      {/* crystal */}
      <rect x="54" y="30" width="18" height="9" rx="4.5" fill={paper} stroke={ink} strokeWidth="1.1" />
      <Txt x={63} y={36.6} size={4.6}>
        8.000
      </Txt>
      {/* header */}
      <rect x="78" y="6" width="8" height="44" rx="1" fill={ink} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x="80.5" y={9 + i * 6} width="3" height="3" fill="var(--copper)" />
      ))}
      <Txt x={57} y={18} size={5} anchor="start" fill={ink}>
        CAN
      </Txt>
    </svg>
  );
}

function Soic({ w, h, label }: { w: number; h: number; label: string }) {
  const legs = [];
  const lead = 5;
  const n = 4;
  const step = w / (n + 0.6);
  for (let i = 0; i < n; i++) {
    const x = step * 0.8 + i * step;
    legs.push(<rect key={`t${i}`} x={x - 1.6} y={0} width="3.2" height={lead + 1} fill={ink3} />);
    legs.push(<rect key={`b${i}`} x={x - 1.6} y={h - lead - 1} width="3.2" height={lead + 1} fill={ink3} />);
  }
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%">
      {legs}
      <rect x="0.5" y={lead} width={w - 1} height={h - lead * 2} rx="1.5" fill={ink} />
      <circle cx="4.5" cy={h - lead - 3.5} r="1.3" fill={paper} />
      <Txt x={w / 2} y={h / 2 + 2.2} size={6.4} fill={paper} weight={600}>
        {label}
      </Txt>
    </svg>
  );
}

function W5500() {
  // W5500 Ethernet board: RJ45 jack, the chip, 25 MHz can, header.
  return (
    <svg viewBox="0 0 84 58" width="100%" height="100%">
      <rect x="0.75" y="0.75" width="82.5" height="56.5" rx="3" fill={plate} stroke={ink} strokeWidth="1.5" />
      <rect x="3" y="8" width="32" height="42" rx="2" fill={paper} stroke={ink} strokeWidth="1.3" />
      <rect x="9" y="18" width="20" height="16" rx="1" fill={ink} />
      <rect x="14" y="34" width="10" height="5" fill={ink} />
      <circle cx="8" cy="45" r="1.8" fill="var(--ch-uart)" stroke={ink} strokeWidth="0.6" />
      <circle cx="30" cy="45" r="1.8" fill="var(--ch-can)" stroke={ink} strokeWidth="0.6" />
      <g stroke={ink3} strokeWidth="1">
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${46 + i * 5} 9v4M${46 + i * 5} 41v4M40 ${18 + i * 5}h4M68 ${18 + i * 5}h4`} />
        ))}
      </g>
      <rect x="44" y="13" width="24" height="28" rx="1.5" fill={ink} />
      <Txt x={56} y={30} size={6.4} fill={paper} weight={700}>
        W5500
      </Txt>
      <rect x="74" y="8" width="7" height="42" rx="1" fill={ink} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x="76" y={12 + i * 7.5} width="3" height="3" fill="var(--copper)" />
      ))}
      <Txt x={56} y={53} size={5} fill={ink3}>
        ETH
      </Txt>
    </svg>
  );
}

function LoRa() {
  // An SX127x module: castellated board with a shield can.
  const pads = [];
  for (let i = 0; i < 6; i++) {
    const y = 8 + i * 7;
    pads.push(<rect key={`l${i}`} x="0" y={y} width="3" height="3.4" fill="var(--copper)" />);
    pads.push(<rect key={`r${i}`} x="49" y={y} width="3" height="3.4" fill="var(--copper)" />);
  }
  return (
    <svg viewBox="0 0 52 52" width="100%" height="100%">
      <rect x="0.75" y="0.75" width="50.5" height="50.5" rx="2.5" fill={plate} stroke={ink} strokeWidth="1.5" />
      {pads}
      <rect x="6" y="6" width="40" height="40" rx="2" fill={paper} stroke={ink} strokeWidth="1.3" />
      <Txt x={26} y={25} size={8.4} weight={700}>
        LoRa
      </Txt>
      <Txt x={26} y={35} size={5.8} fill={ink3}>
        SX1276
      </Txt>
    </svg>
  );
}

function Pot() {
  // Trimmer/rotary pot from above: the notch shows the shaft turning.
  return (
    <svg viewBox="0 0 50 50" width="100%" height="100%">
      <circle cx="25" cy="25" r="24" fill={paper} stroke={ink} strokeWidth="1.5" />
      <circle cx="25" cy="25" r="16" fill={ink} />
      <path d="M25 11 V22" stroke={paper} strokeWidth="2.6" strokeLinecap="round" />
      <Txt x={25} y={34} size={5.6} fill={paper}>
        B10K
      </Txt>
    </svg>
  );
}

function Jumper() {
  // 0.1" female-female jumper: two housings and the wire between them.
  return (
    <svg viewBox="0 0 112 12" width="100%" height="100%">
      <rect x="15" y="3.5" width="82" height="5" rx="2.5" fill="var(--jumper)" />
      <rect x="0.5" y="0.5" width="18" height="11" rx="1" fill={ink} />
      <rect x="93.5" y="0.5" width="18" height="11" rx="1" fill={ink} />
      <rect x="2.5" y="4" width="4" height="4" fill={paper} />
      <rect x="105.5" y="4" width="4" height="4" fill={paper} />
    </svg>
  );
}

function Resistor() {
  // 120 Ω, 5 %: brown red brown gold.
  return (
    <svg viewBox="0 0 76 12" width="100%" height="100%">
      <path d="M0 6 H76" stroke="var(--lead)" strokeWidth="1.8" />
      <rect x="20" y="1" width="36" height="10" rx="4.5" fill="var(--res-body)" stroke={ink} strokeWidth="0.9" />
      <rect x="25" y="1.4" width="3.4" height="9.2" fill="var(--band-brown)" />
      <rect x="31" y="1.4" width="3.4" height="9.2" fill="var(--band-red)" />
      <rect x="37" y="1.4" width="3.4" height="9.2" fill="var(--band-brown)" />
      <rect x="47" y="1.4" width="3" height="9.2" fill="var(--band-gold)" />
    </svg>
  );
}

function UsbC() {
  return (
    <svg viewBox="0 0 40 18" width="100%" height="100%">
      <rect x="0.75" y="0.75" width="38.5" height="16.5" rx="8" fill={paper} stroke={ink} strokeWidth="1.5" />
      <rect x="5" y="4.5" width="30" height="9" rx="4.5" fill={ink} />
      <rect x="10" y="7.6" width="20" height="2.8" rx="1" fill={paper} />
    </svg>
  );
}

function Led({ color }: { color: string }) {
  // 5 mm LED from above: flat-sided rim, dome, highlight.
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%">
      <circle cx="12" cy="12" r="11.2" fill={color} stroke={ink} strokeWidth="1.2" />
      <circle cx="12" cy="12" r="7.6" fill={color} stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
      <ellipse cx="9" cy="8.6" rx="2.6" ry="1.6" fill="rgba(255,255,255,0.7)" transform="rotate(-30 9 8.6)" />
    </svg>
  );
}

function Imu() {
  // A generic 6-axis IMU breakout: mounting holes, the sensor, a header row.
  return (
    <svg viewBox="0 0 58 44" width="100%" height="100%">
      <rect x="0.75" y="0.75" width="56.5" height="42.5" rx="3" fill={plate} stroke={ink} strokeWidth="1.5" />
      <circle cx="6" cy="6" r="2.6" fill="var(--bg)" stroke={ink} strokeWidth="1" />
      <circle cx="52" cy="6" r="2.6" fill="var(--bg)" stroke={ink} strokeWidth="1" />
      <rect x="21" y="10" width="16" height="16" rx="1.5" fill={ink} />
      <circle cx="24" cy="13" r="1.1" fill={paper} />
      {/* axis marks on the silkscreen */}
      <path d="M8 26 v-9 M8 26 h9" stroke={ink} strokeWidth="1" fill="none" />
      <Txt x={8} y={15} size={4.6}>
        Y
      </Txt>
      <Txt x={19.5} y={27.8} size={4.6} anchor="start">
        X
      </Txt>
      <Txt x={46} y={22} size={6} weight={700}>
        IMU
      </Txt>
      <rect x="6" y="33" width="46" height="7" rx="1" fill={ink} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={8 + i * 5.6} y="35" width="2.6" height="2.6" fill="var(--copper)" />
      ))}
    </svg>
  );
}

function CoinMotor() {
  return (
    <svg viewBox="0 0 34 34" width="100%" height="100%">
      <circle cx="17" cy="17" r="16" fill={paper} stroke={ink} strokeWidth="1.5" />
      <circle cx="17" cy="17" r="11" fill="none" stroke={ink3} strokeWidth="1" />
      <circle cx="17" cy="17" r="3" fill={ink} />
      <path d="M17 5.5 v4" stroke="var(--band-red)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M17 24.5 v4" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Badge({ line1, line2 }: { line1: string; line2: string }) {
  // A blank conference badge card with a slot punched for a lanyard clip.
  return (
    <svg viewBox="0 0 96 64" width="100%" height="100%">
      <rect x="0.75" y="0.75" width="94.5" height="62.5" rx="4" fill={paper} stroke={ink} strokeWidth="1.5" />
      <rect x="38" y="5" width="20" height="5" rx="2.5" fill="var(--bg-3)" stroke={ink} strokeWidth="1" />
      <Txt x={48} y={31} size={10.5} weight={750} font={sans}>
        {line1}
      </Txt>
      <Txt x={48} y={43} size={7} fill={ink3} font={sans}>
        {line2}
      </Txt>
      <rect x="0.75" y="52" width="94.5" height="5" fill="var(--signal)" />
    </svg>
  );
}

export const PARTS: PartDef[] = [
  { id: 'esp32', name: 'ESP32-S3-WROOM-1 module', kind: 'box', w: 72, h: 100, tier: 1, round: 3, art: Esp32 },
  { id: 'r120', name: '120 ohm termination resistor', kind: 'box', w: 76, h: 12, density: 1.6, friction: 0.8, restitution: 0.1, tier: 1, round: 6, art: Resistor },
  { id: 'stm32', name: 'STM32F103 in LQFP-48', kind: 'box', w: 52, h: 52, density: 1.3, tier: 1, round: 3, art: () => <Lqfp w={52} pins={7} top="STM32" bottom="F103C8T6" /> },
  { id: 'mcp2515', name: 'MCP2515 CAN module', kind: 'box', w: 90, h: 56, tier: 1, round: 3, art: Mcp2515 },
  { id: 'tja1050', name: 'TJA1050 CAN transceiver, SOIC-8', kind: 'box', w: 40, h: 24, density: 1.3, tier: 1, round: 2, art: () => <Soic w={40} h={24} label="TJA1050" /> },
  { id: 'badge-bios', name: 'Badge blank, bi0s hardware', kind: 'box', w: 96, h: 64, density: 0.6, friction: 0.5, tier: 1, round: 4, art: () => <Badge line1="bi0s" line2="hardware" /> },
  { id: 'pot', name: 'Potentiometer', kind: 'circle', w: 50, h: 50, tier: 1, round: 25, restitution: 0.25, art: Pot },
  { id: 'led-red', name: 'Red LED', kind: 'circle', w: 24, h: 24, density: 1.2, restitution: 0.35, tier: 1, round: 12, art: () => <Led color="var(--signal)" /> },
  { id: 'coin', name: 'Coin vibration motor', kind: 'circle', w: 34, h: 34, density: 1.6, restitution: 0.25, tier: 1, round: 17, art: CoinMotor },
  { id: 'usbc', name: 'USB-C receptacle', kind: 'box', w: 40, h: 18, density: 1.4, tier: 2, round: 9, art: UsbC },
  { id: 'imu', name: 'IMU breakout', kind: 'box', w: 58, h: 44, tier: 2, round: 3, art: Imu },
  { id: 'jumper', name: 'Jumper wire, 0.1 inch', kind: 'box', w: 112, h: 12, density: 0.8, friction: 0.7, restitution: 0.1, tier: 2, round: 2, art: Jumper },
  { id: 'w5500', name: 'W5500 Ethernet module', kind: 'box', w: 84, h: 58, tier: 3, round: 3, art: W5500 },
  { id: 'lora', name: 'LoRa module', kind: 'box', w: 52, h: 52, tier: 3, round: 3, art: LoRa },
  { id: 'led-blue', name: 'Blue LED', kind: 'circle', w: 24, h: 24, density: 1.2, restitution: 0.35, tier: 3, round: 12, art: () => <Led color="var(--ch-can)" /> },
  { id: 'badge-twv', name: 'Badge blank, The Wired Village', kind: 'box', w: 96, h: 64, density: 0.6, friction: 0.5, tier: 3, round: 4, art: () => <Badge line1="The Wired" line2="Village" /> },
];
