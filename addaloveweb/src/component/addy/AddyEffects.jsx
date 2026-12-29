import { Heart, Neon } from './AddyCharacter.jsx';

/* Everything around Addy: orbital rings, code symbols, hearts and particles. */

const RINGS = {
  back: [
    { d: 'M372,515 C300,535 228,580 229,628', from: [372, 515], to: [229, 628], colors: ['#7a1cff00', '#d23cff', '#c9a2ff'] },
    { d: 'M1010,297 C1110,292 1200,325 1193,376 C1185,430 1100,485 1040,500', from: [1010, 297], to: [1040, 500], colors: ['#7a1cff00', '#d05cff', '#6a1cff00'], vertical: true },
    { d: 'M1015,741 C1085,752 1136,775 1131,802', from: [1015, 741], to: [1131, 802], colors: ['#7a1cff00', '#a02cff', '#f08cff'] },
  ],
  front: [
    { d: 'M229,628 C230,680 320,725 412,748', from: [229, 628], to: [412, 748], colors: ['#c9a2ff', '#6f9bff', '#3a6cff00'] },
    { d: 'M1131,802 C1122,850 960,915 640,921', from: [1131, 802], to: [640, 921], colors: ['#f08cff', '#e648ff', '#8a1cff00'] },
  ],
};

function Rings({ id, layer }) {
  return RINGS[layer].map((ring, i) => {
    const key = `${id}-ring-${layer}-${i}`;
    const [x1, y1] = ring.from;
    const [x2, y2] = ring.to;
    const stroke = `url(#${key})`;
    return (
      <g key={key} fill="none" strokeLinecap="round">
        <linearGradient id={key} gradientUnits="userSpaceOnUse" x1={ring.vertical ? 1100 : x1} y1={y1} x2={ring.vertical ? 1100 : x2} y2={y2}>
          {ring.colors.map((c, n) => <stop key={n} offset={n / 2} stopColor={c.slice(0, 7)} stopOpacity={c.length > 7 ? 0 : 1} />)}
        </linearGradient>
        {/* stacked strokes give the neon glow without an expensive blur filter */}
        <Neon d={ring.d} color={stroke} width={6} strength={1.5} />
        <path d={ring.d} stroke={stroke} strokeWidth="8" />
        <path d={ring.d} stroke="#ffeaff" strokeOpacity="0.75" strokeWidth="4" pathLength="100"
          className="addy__comet" style={{ animationDelay: `${(layer === 'front' ? 1.2 : 0) + i * -2.3}s` }} />
      </g>
    );
  });
}

const drift = (delay, distance = 12) => ({ animationDelay: `${delay}s`, '--drift': `${distance}px` });

function Symbols() {
  const glyphs = [
    ['M1158,190 L1131,209 L1155,226 M1192,178 L1170,237 M1207,190 L1232,209 L1204,226', '#8d78ff', -1],
    ['M312,421 C297,421 293,428 294,440 C295,452 292,457 283,460 C293,462 296,468 298,480 C299,492 303,496 315,495', '#b56bff', -3],
    ['M1267,618 C1281,618 1283,624 1282,634 C1281,646 1284,651 1291,654 C1282,656 1279,662 1277,673 C1276,684 1273,688 1262,687', '#a45cff', -5],
    ['M1178,652 L1203,655 M1190,654 L1183,724 M1171,723 L1196,727', '#c97bff', -2],
  ];
  return glyphs.map(([d, color, delay]) => (
    <g key={d} className="addy__drift" style={drift(delay)} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <Neon d={d} color={color} width={8} />
      <path d={d} strokeWidth="9" />
      <path d={d} stroke="#fff" strokeOpacity="0.35" strokeWidth="2.5" />
    </g>
  ));
}

export function EffectsBack({ id }) {
  return (
    <g>
      <Rings id={id} layer="back" />
      <Symbols />
      <g className="addy__drift" style={drift(0, 16)}><Heart id={id} x={386} y={285} size={104} angle={-8} /></g>
      <g className="addy__drift" style={drift(-2.6, 14)}><Heart id={id} x={256} y={812} size={56} angle={-8} /></g>
      <g className="addy__drift" style={drift(-4.2, 14)}><Heart id={id} x={1181} y={544} size={73} angle={8} tone="blue" /></g>
      <g data-part="accents" fill="none" stroke="#ff74e4" strokeLinecap="round">
        <Neon d="M984,99 L958,146 M1038,144 L988,176" color="#ff3fd8" width={18} />
        <path d="M984,99 L958,146 M1038,144 L988,176" strokeWidth="19" />
      </g>
    </g>
  );
}

/** Rings in front of the panel, plus the hearts that burst out during animations. */
export function EffectsFront({ id, hearts = 12 }) {
  return (
    <g>
      <Rings id={id} layer="front" />
      {Array.from({ length: hearts }, (_, i) => (
        <g key={i} data-burst opacity="0"><Heart id={id} size={34 + (i % 4) * 9} tone={i % 6 === 5 ? 'blue' : 'pink'} /></g>
      ))}
    </g>
  );
}

// Fixed positions, so server and browser render the same markup.
const PARTICLES = Array.from({ length: 26 }, (_, i) => {
  const r = (n) => { const v = Math.sin((i + 1) * n) * 43758.5453; return v - Math.floor(v); };
  return {
    kind: i % 5 === 0 ? 'star' : 'dot',
    left: 3 + r(12.9898) * 94,
    top: 4 + r(78.233) * 90,
    size: i % 5 === 0 ? 1.8 + r(3.7) * 2 : 0.45 + r(9.1) * 0.85,
    color: ['#ff5fd6', '#a45cff', '#5c9bff'][i % 3],
    time: 6 + r(5.3) * 7,
    delay: -r(1.7) * 12,
  };
});

/** Pure CSS particles. They only use transform and opacity, so the GPU moves them. */
export default function AddyEffects() {
  return (
    <div className="addy__particles" aria-hidden="true">
      {PARTICLES.map((p, i) => (
        <i key={i} className={`addy__${p.kind}`} style={{
          left: `${p.left.toFixed(2)}%`, top: `${p.top.toFixed(2)}%`, width: `${p.size.toFixed(2)}%`, color: p.color,
          animationDuration: `${p.time.toFixed(2)}s`, animationDelay: `${p.delay.toFixed(2)}s`,
        }} />
      ))}
    </div>
  );
}
