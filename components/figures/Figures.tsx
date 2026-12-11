/**
 * Purpose-made technical drawings, one per project. Stylised: they show only
 * parts named in the resume and are labelled "Drawing" wherever they appear,
 * so nobody mistakes them for a board layout or a photo.
 *
 * Animation is CSS (transform / offset-distance / opacity) and pauses when the
 * figure is off screen (see FigurePlayer) or under reduced motion.
 */
import type { FigureId } from '@/content/projects';
import type { ReactElement } from 'react';

const ink = 'var(--ink)';
const ink3 = 'var(--ink-3)';
const sig = 'var(--signal)';
const link = 'var(--link)';
const plate = 'var(--mask)';
const paper = 'var(--bg-2)';

const T = ({ x, y, children, size = 11, fill = ink, anchor = 'start', weight = 400, mono = true }: { x: number; y: number; children: React.ReactNode; size?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number; mono?: boolean }) => (
  <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor} fontWeight={weight} fontFamily={mono ? 'var(--font-mono)' : 'var(--font-sans)'}>
    {children}
  </text>
);

function Qfp({ x, y, s, pins = 8 }: { x: number; y: number; s: number; pins?: number }) {
  const step = s / (pins + 1);
  const legs = [];
  for (let i = 1; i <= pins; i++) {
    const p = i * step;
    legs.push(<path key={`t${i}`} d={`M${x + p} ${y - 6}v6M${x + p} ${y + s}v6M${x - 6} ${y + p}h6M${x + s} ${y + p}h6`} />);
  }
  return (
    <g>
      <g stroke={ink} strokeWidth="1.4">{legs}</g>
      <rect x={x} y={y} width={s} height={s} rx="3" fill={ink} />
      <circle cx={x + 7} cy={y + 7} r="2.2" fill={paper} />
    </g>
  );
}

function Module({ x, y, w, h, label, sub }: { x: number; y: number; w: number; h: number; label: string; sub?: string }) {
  // Generic RF module: can plus a meander antenna.
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={paper} stroke={ink} strokeWidth="1.5" />
      <path d={`M${x + 8} ${y + 14} h10 v-8 h10 v8 h10 v-8 h10 v8 h10`} fill="none" stroke={ink} strokeWidth="1.3" />
      <rect x={x + 6} y={y + 24} width={w - 12} height={h - 30} rx="2" fill="none" stroke={ink} strokeWidth="1.2" strokeDasharray="3 3" />
      <T x={x + w / 2} y={y + h / 2 + (sub ? 12 : 16)} anchor="middle" size={9} weight={600}>
        {label}
      </T>
      {sub ? (
        <T x={x + w / 2} y={y + h / 2 + 25} anchor="middle" size={8.5} fill={ink3}>
          {sub}
        </T>
      ) : null}
    </g>
  );
}

function Compatriot() {
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" role="img" aria-label="Drawing of CompatrIoT: ESP32-C6, STM32F103C8T6 and W5500 Ethernet on one board, with headers for CAN, UART, I2C, SPI and SWD">
      <rect x="18" y="22" width="444" height="256" rx="14" fill={plate} stroke={ink} strokeWidth="1.6" />
      {/* traces */}
      <g fill="none" stroke={ink3} strokeWidth="1.6" strokeLinejoin="round">
        <path id="cmp-a" d="M150 96 H200 L214 110 H246" />
        <path d="M150 116 H186 L200 130 H246" />
        <path d="M110 150 V188 L124 202 H312 L326 188 V150" />
        <path d="M374 118 H420" />
        <path d="M96 150 V228" />
        <path d="M280 168 V228" />
      </g>
      {/* packets: CAN frames leaving the STM32, tunnelling out over Ethernet */}
      <g className="fig-anim">
        <rect width="14" height="7" rx="1.5" fill={sig} className="fig-packet" style={{ offsetPath: "path('M280 130 V168 L266 182 H140 L110 152 V140')", animationDuration: '3.2s' }} />
        <rect width="14" height="7" rx="1.5" fill={link} className="fig-packet" style={{ offsetPath: "path('M110 150 V188 L124 202 H312 L326 188 V140 L330 118 H420')", animationDuration: '3.2s', animationDelay: '1.6s' }} />
      </g>
      <Module x={46} y={58} w={104} h={92} label="ESP32-C6" sub="RISC-V" />
      <Qfp x={246} y={84} s={70} pins={8} />
      <rect x={340} y={96} width="34" height="34" rx="3" fill={ink} />
      <rect x={420} y={98} width="34" height="40" rx="2" fill={paper} stroke={ink} strokeWidth="1.5" />
      <path d="M426 104 h22 M426 110 h22 M426 116 h22" stroke={ink3} strokeWidth="1.2" />
      {/* headers */}
      <g>
        {['CAN', 'UART', 'I2C', 'SPI', 'SWD'].map((n, i) => (
          <g key={n} transform={`translate(${70 + i * 64} 228)`}>
            <rect width="48" height="22" rx="2" fill={paper} stroke={ink} strokeWidth="1.3" />
            {[0, 1, 2, 3].map((p) => (
              <circle key={p} cx={8 + p * 11} cy="11" r="3" fill="none" stroke={ink} strokeWidth="1.2" />
            ))}
          </g>
        ))}
        {['CAN', 'UART', 'I2C', 'SPI', 'SWD'].map((n, i) => (
          <T key={n} x={94 + i * 64} y={266} anchor="middle" size={9.5}>
            {n}
          </T>
        ))}
      </g>
      {/* radio */}
      <g fill="none" stroke={sig} strokeWidth="1.4" className="fig-anim">
        {[0, 1, 2].map((i) => (
          <path key={i} className="fig-wave" d="M60 44 q38 -18 76 0" style={{ animationDelay: `${i * 0.5}s` }} />
        ))}
      </g>
      <T x={46} y={50} size={9.5} fill={sig}>
        BLE / Wi-Fi
      </T>
      <T x={46} y={168} size={10} weight={600} fill={sig}>U1</T>
      <T x={246} y={72} size={10} weight={600}>U2 STM32F103C8T6</T>
      <T x={340} y={88} size={10} weight={600}>U3 W5500</T>
      <T x={420} y={154} size={10} weight={600}>J1</T>
      <T x={420} y={166} size={9} fill={ink3}>RJ45</T>
      <T x={196} y={196} size={9} fill={ink3}>CAN over IP</T>
    </svg>
  );
}

function Vanguard() {
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" role="img" aria-label="Drawing of the Vanguard badge: an ESP32-S3-WROOM-1 module and a LoRa radio on a badge-shaped board, with BLE">
      <path d="M140 24 H340 L392 76 V232 L340 280 H140 L88 232 V76 Z" fill={plate} stroke={ink} strokeWidth="1.6" />
      <rect x="214" y="36" width="52" height="12" rx="6" fill="var(--bg)" stroke={ink} strokeWidth="1.4" />
      <g fill="none" stroke={ink3} strokeWidth="1.6">
        <path d="M218 150 V178 L232 192 H262" />
        <path d="M262 150 V170" />
        <path d="M162 210 H318" strokeDasharray="2 4" />
      </g>
      <Module x={150} y={70} w={112} h={80} label="ESP32-S3-WROOM-1" sub="16 MB flash" />
      <rect x={278} y={92} width="70" height="58" rx="3" fill={paper} stroke={ink} strokeWidth="1.5" />
      <rect x={292} y={104} width="42" height="34" rx="2" fill={ink} />
      {/* LoRa spring antenna */}
      <path d="M340 92 V76 c6 -3 -6 -6 0 -9 c6 -3 -6 -6 0 -9 c6 -3 -6 -6 0 -9" fill="none" stroke={ink} strokeWidth="1.5" />
      {/* LoRa chirp */}
      <g className="fig-anim">
        <path className="fig-chirp" d="M352 56 c4 -10 8 10 12 0 c3 -8 6 8 9 0 c2 -6 4 6 6 0 c1.5 -4 3 4 4.5 0 c1 -3 2 3 3 0" fill="none" stroke={link} strokeWidth="1.5" />
      </g>
      <g fill="none" stroke={sig} strokeWidth="1.4" className="fig-anim">
        {[0, 1, 2].map((i) => (
          <path key={i} className="fig-wave" d="M160 60 q46 -20 92 0" style={{ animationDelay: `${i * 0.5}s` }} />
        ))}
      </g>
      {/* buttons + status LEDs */}
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={172 + i * 46} cy={236} r="9" fill={paper} stroke={ink} strokeWidth="1.4" />
      ))}
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={210 + i * 30} cy={180} r="4" fill={sig} className="fig-anim fig-led" style={{ animationDelay: `${i * 0.35}s` }} />
      ))}
      <T x={150} y={166} size={10} weight={600} fill={sig}>U1</T>
      <T x={278} y={166} size={10} weight={600} fill={sig}>U2</T>
      <T x={313} y={126} size={8.5} anchor="middle" fill="var(--bg-2)">LoRa</T>
      <T x={160} y={52} size={9.5} fill={sig}>BLE</T>
      <T x={240} y={264} size={9.5} anchor="middle" fill={ink3}>INCTF 2026</T>
    </svg>
  );
}

function CanBus() {
  const node = (x: number, name: string, sub: string, hot = false) => (
    <g>
      <path d={`M${x + 34} 120 V96 M${x + 46} 132 V96`} stroke={ink} strokeWidth="1.5" />
      <rect x={x} y={150} width="80" height="88" rx="4" fill={hot ? 'var(--signal-soft)' : paper} stroke={hot ? sig : ink} strokeWidth="1.5" />
      <rect x={x + 10} y={160} width="60" height="22" rx="2" fill={ink} />
      <rect x={x + 10} y={188} width="28" height="18" rx="2" fill="none" stroke={ink} strokeWidth="1.2" />
      <rect x={x + 42} y={188} width="28" height="18" rx="2" fill="none" stroke={ink} strokeWidth="1.2" />
      <path d={`M${x + 34} 132 V150 M${x + 46} 132 V150`} stroke={ink} strokeWidth="1.5" />
      <T x={x + 40} y={226} size={10} anchor="middle" weight={600} fill={hot ? sig : ink}>{name}</T>
      <T x={x + 40} y={256} size={9} anchor="middle" fill={ink3}>{sub}</T>
    </g>
  );
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" role="img" aria-label="Drawing of the CAN testbed: three Arduino Nano nodes with MCP2515 and TJA1050 on a shared CANH/CANL bus, one of them a tool node for sniffing, injection and flooding">
      <g stroke={ink} strokeWidth="2">
        <path d="M40 96 H440" />
        <path d="M40 120 H440" stroke={ink3} />
      </g>
      <g fill={paper} stroke={ink} strokeWidth="1.3">
        <rect x="26" y="100" width="12" height="16" />
        <rect x="442" y="100" width="12" height="16" />
      </g>
      <T x={20} y={92} size={9.5}>CANH</T>
      <T x={20} y={136} size={9.5} fill={ink3}>CANL</T>
      <T x={460} y={140} size={9} anchor="end" fill={ink3}>120 Ω</T>
      {node(52, 'ECU A', 'sends rpm', false)}
      {node(200, 'ECU B', 'receives', false)}
      {node(348, 'Tool node', 'sniff / inject / DoS', true)}
      {/* frames on the bus */}
      <g className="fig-anim">
        <g className="fig-frame" style={{ animationDuration: '2.6s' }}>
          <rect x="0" y="84" width="34" height="11" rx="2" fill={link} />
          <T x={17} y={92.5} size={7.5} anchor="middle" fill="var(--bg-2)">0x12</T>
        </g>
        {[0, 1, 2].map((i) => (
          <g key={i} className="fig-flood" style={{ animationDelay: `${0.9 + i * 0.22}s` }}>
            <rect x="0" y="84" width="22" height="11" rx="2" fill={sig} />
            <T x={11} y={92.5} size={7.5} anchor="middle" fill="var(--bg-2)">0x1</T>
          </g>
        ))}
      </g>
      <T x={92} y={40} size={10} anchor="middle" weight={600}>500 kbps</T>
      <T x={92} y={54} size={9} anchor="middle" fill={ink3}>MCP2515 + TJA1050 each</T>
    </svg>
  );
}

function RfFingerprint() {
  const bars = [
    { k: 'Random Forest', v: 99.89 },
    { k: '1D CNN', v: 89.71 },
    { k: 'RF, 20 dB SNR', v: 89.04 },
  ];
  const x0 = 250;
  const w = 200;
  const scale = (v: number) => ((v - 80) / 20) * w;
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" role="img" aria-label="Drawing: 30 identical devices, and accuracy bars: Random Forest 99.89%, 1D CNN 89.71%, Random Forest at 20 dB SNR 89.04%">
      <T x={30} y={44} size={10} weight={600}>30 devices, same model</T>
      {Array.from({ length: 30 }, (_, i) => {
        const cx = 42 + (i % 6) * 30;
        const cy = 70 + Math.floor(i / 6) * 40;
        return (
          <g key={i} className="fig-anim fig-dev" style={{ animationDelay: `${(i * 7) % 30 * 0.2}s` }}>
            <rect x={cx - 10} y={cy - 8} width="20" height="16" rx="3" fill={paper} stroke={ink} strokeWidth="1.3" />
            <path d={`M${cx - 4} ${cy - 8} v-6`} stroke={ink} strokeWidth="1.3" />
          </g>
        );
      })}
      <T x={x0} y={44} size={10} weight={600}>Accuracy</T>
      {bars.map((b, i) => (
        <g key={b.k} transform={`translate(0 ${80 + i * 56})`}>
          <T x={x0} y={-6} size={9.5} fill={ink3} mono={false}>{b.k}</T>
          <rect x={x0} y="0" width={w} height="16" fill="var(--bg-3)" />
          <rect x={x0} y="0" width={scale(b.v)} height="16" fill={i === 0 ? sig : ink} className="fig-anim fig-bar" style={{ transformOrigin: `${x0}px 0`, animationDelay: `${i * 0.15}s` }} />
          <T x={x0 + w} y={30} size={10} anchor="end" weight={600}>{b.v.toFixed(2)}%</T>
        </g>
      ))}
      <g stroke={ink3} strokeWidth="1">
        {[80, 90, 100].map((t) => (
          <path key={t} d={`M${x0 + scale(t)} 246 v6`} />
        ))}
      </g>
      {[80, 90, 100].map((t) => (
        <T key={t} x={x0 + scale(t)} y={266} size={9} anchor="middle" fill={ink3}>{`${t}%`}</T>
      ))}
      <T x={30} y={278} size={9} fill={ink3}>RFFI Wi-Fi 802.11g dataset, ~30,000 samples</T>
    </svg>
  );
}

function Glove() {
  // One 5 Hz period = 60 px; draw a wave twice as wide as the window so it can scroll seamlessly.
  const period = 60;
  let d = 'M0 110';
  for (let x = 0; x <= 960; x += 3) {
    const env = 0.75 + 0.25 * Math.sin((x / 960) * Math.PI * 4);
    d += `L${x} ${(110 - Math.sin((x / period) * Math.PI * 2) * 46 * env).toFixed(1)}`;
  }
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" role="img" aria-label="Drawing: a 4 to 7 hertz tremor signal crossing the plus and minus 0.08 g thresholds, driving five vibration motors">
      <defs>
        <clipPath id="glove-clip">
          <rect x="40" y="40" width="410" height="140" />
        </clipPath>
      </defs>
      <rect x="40" y="40" width="410" height="140" fill={paper} stroke={ink3} strokeWidth="1" />
      <g stroke={sig} strokeDasharray="5 4" strokeWidth="1.3">
        <path d="M40 80 H450" />
        <path d="M40 140 H450" />
      </g>
      <path d="M40 110 H450" stroke="var(--rule)" />
      <g clipPath="url(#glove-clip)">
        <g className="fig-anim fig-scroll">
          <path d={d} fill="none" stroke={ink} strokeWidth="1.8" transform="translate(40 0)" />
        </g>
      </g>
      <T x={454} y={84} size={9} fill={sig}>+0.08 g</T>
      <T x={454} y={144} size={9} fill={sig}>−0.08 g</T>
      <T x={40} y={32} size={10} weight={600}>IMU, 4–7 Hz band</T>
      <T x={450} y={32} size={9} anchor="end" fill={ink3}>20 Hz telemetry</T>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${92 + i * 72} 222)`}>
          <circle r="18" fill={paper} stroke={ink} strokeWidth="1.5" />
          <circle r="9" fill={sig} className="fig-anim fig-motor" style={{ animationDelay: `${i * 0.04}s` }} />
          <T x={0} y={36} size={9.5} anchor="middle">{`M${i + 1}`}</T>
        </g>
      ))}
      <T x={40} y={290} size={9} fill={ink3}>PWM vibration when |a| crosses threshold</T>
    </svg>
  );
}

export const figures: Record<FigureId, () => ReactElement> = {
  compatriot: Compatriot,
  vanguard: Vanguard,
  can: CanBus,
  rf: RfFingerprint,
  glove: Glove,
};

export function ProjectFigure({ id }: { id: FigureId }) {
  const F = figures[id];
  return <F />;
}
