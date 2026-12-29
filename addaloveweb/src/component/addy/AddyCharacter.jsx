import { ART } from './addyArt.js';

/*
 * Addy as layered SVG. Nothing here moves by itself: every element with a
 * data-part attribute is a joint that addyRig.js can drive on its own.
 *
 * Coordinates are pixels of the original artwork. The painted surfaces (hood,
 * hair, body, hands) are cut from that artwork; eyes, brows, mouth, chest heart
 * and code panel are live vectors.
 */

export const VIEW_BOX = '150 -20 1170 1040';

export const HEART_PATH =
  'M0,45 C-5,45 -10,41 -16,36 C-32,24 -50,7 -50,-15 C-50,-33 -38,-45 -23,-45 C-12,-45 -4,-39 0,-30 C4,-39 12,-45 23,-45 C38,-45 50,-33 50,-15 C50,7 32,24 16,36 C10,41 5,45 0,45 Z';

export const CODE_LINES = [
  { x: 454, y: 628, angle: 7.9, size: 37, step: 22.4, text: [['<', 'bracket'], ['AddaLove', 'pink'], ['>', 'bracket']] },
  { x: 526, y: 689, angle: 8.4, size: 33, step: 19.7, text: [['<', 'pale'], ['Connect', 'white'], [' />', 'pale']] },
  { x: 536, y: 741, angle: 9.0, size: 34, step: 20.4, text: [['<', 'blue'], ['Share', 'blue'], ['  />', 'pale']] },
  { x: 521, y: 789, angle: 10, size: 33.5, step: 20, text: [['<', 'magenta'], ['Belong', 'magenta'], ['  />', 'pale']] },
  { x: 411, y: 821, angle: 10.2, size: 35.5, step: 21.5, text: [['</', 'bracket'], ['AddaLove', 'pink'], ['>', 'bracket']] },
];

function Layer({ name, ...rest }) {
  const { href, x, y, width, height } = ART[name];
  return <image href={href} x={x} y={y} width={width} height={height} preserveAspectRatio="none" {...rest} />;
}

/** Glossy heart, also used for the floating ones. `size` is its width. */
export function Heart({ id, x = 0, y = 0, size = 100, angle = 0, tone = 'pink' }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size / 100})`}>
      <circle r="105" fill={`url(#${id}-halo-${tone})`} />
      <path d={HEART_PATH} fill={`url(#${id}-heart-${tone})`} stroke={`url(#${id}-rim-${tone})`} strokeWidth="3.4" />
      <ellipse cx="25" cy="-26" rx="9.5" ry="7" transform="rotate(24 25 -26)" fill="#fff" opacity="0.7" />
      <ellipse cx="-25" cy="-30" rx="11" ry="4" transform="rotate(-14 -25 -30)" fill="#fff" opacity="0.32" />
    </g>
  );
}

function Eye({ id, side, cx, cy, mirror }) {
  const m = mirror ? -1 : 1; // the white crescent sits on the outer side of each eye
  return (
    <g data-part={`eye${side}`} data-origin={`${cx} ${cy}`}>
      <g transform={`translate(${cx} ${cy})`}>
        <clipPath id={`${id}-lid${side}`}>
          <path data-part={`lidClip${side}`} transform="rotate(-12)" d="M-60,-80 H60 V80 H-60 Z" />
        </clipPath>
        <clipPath id={`${id}-ball${side}`}>
          <ellipse cx={1.5 * m} cy="2.5" rx="39" ry="44.5" />
        </clipPath>
        <g data-part={`ball${side}`} clipPath={`url(#${id}-lid${side})`}>
          <ellipse cx={0.4 * m} cy="1.6" rx="47" ry="49.4" fill="#fff" opacity="0.6" />
          <ellipse rx="45.4" ry="47.6" fill={`url(#${id}-socket)`} />
          <g clipPath={`url(#${id}-ball${side})`}>
            <ellipse cx={1.5 * m} cy="2.5" rx="39" ry="44.5" fill={`url(#${id}-sclera)`} />
            <g data-part={`iris${side}`}>
              <ellipse cx={6 * m} cy="2" rx="39" ry="44.5" fill={`url(#${id}-iris)`} stroke="#150034" strokeWidth="2.4" />
              <ellipse cx={5 * m} cy="37" rx="26" ry="13" fill={`url(#${id}-irisGlow)`} />
              <ellipse cx={(mirror ? -7 : 7.5)} cy="4" rx="22" ry="25.5" fill="#10002c" />
              <circle cx={mirror ? 12 : -22} cy={mirror ? -16 : 11} r="2.1" fill="#e59bff" />
              <circle cx={mirror ? 4 : 32} cy={mirror ? -6 : 20} r="1.7" fill="#e59bff" />
              <circle cx={mirror ? -22 : 13} cy={mirror ? 32 : 37} r="2.2" fill="#f0a8ff" />
            </g>
          </g>
          {/* reflections drift less than the iris, which makes the eye look round */}
          <g data-part={`shine${side}`}>
            <circle cx={mirror ? -19 : 9.8} cy={mirror ? -15.5 : -19.5} r="17" fill={`url(#${id}-shine)`} />
            <circle cx={mirror ? -19 : 9.8} cy={mirror ? -15.5 : -19.5} r="13" fill="#fff" />
            <g transform={mirror ? 'translate(16.5 22.5) rotate(-14) scale(.2)' : 'translate(-7.5 30.5) rotate(-12) scale(.2)'}>
              <path d={HEART_PATH} fill="#ff74df" />
            </g>
          </g>
        </g>
        <path data-part={`lash${side}`} transform="rotate(-12)" d="" fill="none" stroke="#26004a" strokeLinecap="round" opacity="0" />
      </g>
    </g>
  );
}

/** Soft neon light around a line: stacked strokes, much cheaper than a blur filter. */
export function Neon({ d, color, width, strength = 1 }) {
  return (
    <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      {[[3, 0.1], [7, 0.085], [11, 0.07], [16, 0.055], [21, 0.043], [27, 0.032], [33, 0.022], [40, 0.014]].map(([extra, opacity]) => (
        <path key={extra} d={d} strokeWidth={width + extra} strokeOpacity={opacity * strength} />
      ))}
    </g>
  );
}

function CodePanel({ id }) {
  return (
    <g>
      <Neon d={PANEL_PATH} color="#7f2bff" width={8} strength={1.25} />
      <path d={PANEL_PATH} fill={`url(#${id}-panel)`} />
      <path d={PANEL_PATH} fill={`url(#${id}-panelSheen)`} />
      <path d="M367,545 L590,584 Q780,612 950,662" fill="none" stroke="#6a35ff" strokeOpacity="0.32" strokeWidth="2" />
      <path d="M413,592 L408,622" stroke="#6b3cff" strokeOpacity="0.55" strokeWidth="5" strokeLinecap="round" />
      <path d="M408,622 L387,786" stroke="#6b3cff" strokeOpacity="0.28" strokeWidth="2" />
      <path d={PANEL_PATH} fill="none" stroke={`url(#${id}-panelEdge)`} strokeWidth="8" />
      <path d={PANEL_PATH} fill="none" stroke="#d9b3ff" strokeOpacity="0.55" strokeWidth="1.6" />
      {[[425, 511.5, '#ff3a78', '#ff86ad'], [483, 523.5, '#ffc64a', '#ffe19a'], [541, 536, '#33c46b', '#8be7ae']].map(([x, y, fill, rim]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="17" fill={fill} stroke={rim} strokeOpacity="0.7" strokeWidth="1.5" />
          <path d={`M${x - 11},${y - 9} A14,14 0 0 1 ${x + 11},${y - 9}`} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      {CODE_LINES.map((line, row) => {
        let column = 0;
        return (
          <g key={row} transform={`translate(${line.x} ${line.y}) rotate(${line.angle})`} fontSize={line.size}>
            {line.text.flatMap(([text, tone]) =>
              [...text].map((letter) => {
                const at = column++;
                return (
                  <text key={at} data-char x={at * line.step} className={`addy__code addy__code--${tone}`}>
                    {letter}
                  </text>
                );
              }))}
          </g>
        );
      })}
      <g data-part="caret"><rect className="addy__caret" x="2" y="-27" width="4" height="33" rx="2" /></g>
    </g>
  );
}

const PANEL_PATH =
  'M415,456 L560,490 C640,509 700,535 760,560 L944,637 C970,648 980,668 976,692 L935,935 C930,965 905,980 870,973 L370,849 C335,840 322,815 326,783 L369,492 C373,465 392,451 415,456 Z';

function Defs({ id }) {
  const stops = (...list) => list.map(([offset, color, opacity = 1]) => (
    <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
  ));
  return (
    <defs>
      <linearGradient id={`${id}-socket`} x1="0" y1="0" x2="0.2" y2="1">{stops([0, '#0c0020'], [0.6, '#22004e'], [1, '#3a0a78'])}</linearGradient>
      <linearGradient id={`${id}-sclera`} x1="0" y1="0" x2="0" y2="1">{stops([0, '#7f55b8'], [0.45, '#ecd9ff'], [1, '#fff'])}</linearGradient>
      <linearGradient id={`${id}-iris`} x1="0" y1="0" x2="0" y2="1">{stops([0, '#120036'], [0.35, '#23006e'], [0.75, '#4a0cb0'], [1, '#8a1ae6'])}</linearGradient>
      <radialGradient id={`${id}-irisGlow`}>{stops([0, '#d84bff'], [0.5, '#a21cf5', 0.8], [1, '#7a10e0', 0])}</radialGradient>
      <radialGradient id={`${id}-shine`}>{stops([0.7, '#e23bff', 0.9], [1, '#a01cf0', 0])}</radialGradient>
      <linearGradient id={`${id}-tongue`} x1="0" y1="0" x2="0" y2="1">{stops([0, '#a8006c'], [0.55, '#f02c98'], [1, '#ff45ab'])}</linearGradient>
      <linearGradient id={`${id}-brow`} x1="0" y1="0" x2="0" y2="1">{stops([0, '#2c0060'], [1, '#5a1a9a'])}</linearGradient>
      <linearGradient id={`${id}-panel`} x1="0" y1="0" x2="0.9" y2="1">{stops([0, '#1d0a7c'], [0.45, '#150562'], [0.75, '#170668'], [1, '#3204b4'])}</linearGradient>
      <radialGradient id={`${id}-panelSheen`} cx="0" cy="0.35" r="0.5">{stops([0, '#5a22ff', 0.35], [1, '#5a22ff', 0])}</radialGradient>
      <linearGradient id={`${id}-panelEdge`} x1="0" y1="0" x2="1" y2="1">{stops([0, '#a45cff'], [0.35, '#7a3bff'], [0.6, '#c06bff'], [1, '#7a2bff'])}</linearGradient>
      <radialGradient id={`${id}-aura`}>{stops([0, '#ff2fd0', 0.5], [0.5, '#8a22ff', 0.26], [1, '#6a10ff', 0])}</radialGradient>
      <radialGradient id={`${id}-floor`}>{stops([0, '#8a22ff', 0.5], [0.5, '#5a10d8', 0.22], [1, '#4a08c0', 0])}</radialGradient>
      <radialGradient id={`${id}-halo-pink`}>{stops([0.3, '#ff2fc4', 0.62], [0.5, '#ff22c8', 0.26], [0.72, '#e01cff', 0.08], [1, '#c01cff', 0])}</radialGradient>
      <radialGradient id={`${id}-halo-blue`}>{stops([0.3, '#1f7dff', 0.62], [0.5, '#1f6dff', 0.26], [0.72, '#2a55ff', 0.08], [1, '#2a55ff', 0])}</radialGradient>
      <linearGradient id={`${id}-heart-pink`} x1="0.2" y1="0" x2="0.5" y2="1">{stops([0, '#ff7fdc'], [0.35, '#ff45c6'], [1, '#ff12b0'])}</linearGradient>
      <linearGradient id={`${id}-heart-blue`} x1="0.2" y1="0" x2="0.5" y2="1">{stops([0, '#7cc0ff'], [0.4, '#4596ff'], [1, '#1c62ff'])}</linearGradient>
      <linearGradient id={`${id}-rim-pink`} x1="0" y1="0" x2="0" y2="1">{stops([0, '#ffb3ea'], [1, '#ff5fd0'])}</linearGradient>
      <linearGradient id={`${id}-rim-blue`} x1="0" y1="0" x2="0" y2="1">{stops([0, '#b5dcff'], [1, '#4d92ff'])}</linearGradient>
    </defs>
  );
}

export default function AddyCharacter({ id, showPanel = true, back = null, front = null }) {
  return (
    <svg className="addy__svg" viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
      <Defs id={id} />
      {back}
      <g data-part="aura"><circle cx="745" cy="330" r="400" fill={`url(#${id}-aura)`} /></g>
      {showPanel && <ellipse data-part="floor" cx="740" cy="985" rx="330" ry="34" fill={`url(#${id}-floor)`} />}

      <g data-part="character">
        <g data-part="tailGlow"><Layer name="tailGlow" /></g>
        <g data-part="headGlow"><Layer name="headGlow" /></g>
        <g data-part="tail"><Layer name="tail" /></g>
        <Layer name="body" />
        <g data-part="heartGlow" data-origin="792 556"><circle cx="792" cy="556" r="120" fill={`url(#${id}-halo-pink)`} /></g>
        <g data-part="heart" data-origin="792 556"><Heart id={id} x={792} y={556} size={117} angle={-9} /></g>

        <g data-part="armR">
          <Layer name="sleeve" />
          <g data-part="handR"><Layer name="hand" /></g>
        </g>

        <g data-part="head">
          <Layer name="head" />
          <g data-part="hairPink"><Layer name="hairPink" /></g>
          <g data-part="hairPurple"><Layer name="hairPurple" /></g>
          <g data-part="blush" fill="#ff3fae" opacity="0">
            <ellipse cx="631" cy="437" rx="27" ry="17" />
            <ellipse cx="876" cy="380" rx="26" ry="18" transform="rotate(-22 876 380)" />
          </g>
          <g data-part="face">
            <path data-part="browL" fill={`url(#${id}-brow)`} d="M607.5,321 C612,306 626,296.5 641,297 C648,297.6 653,300.5 654.5,304 C652,306 640,303.5 628,307 C619,310 612.5,317.5 609.5,322 C608.5,323 607.3,322.4 607.5,321 Z" />
            <path data-part="browR" fill={`url(#${id}-brow)`} d="M789,270.5 C792,260 803,255 814,255.6 C825,256.4 834,262 838,267 C837,269.6 829,265.4 817,264.2 C805,263.6 796,268 791,272 C789.6,272.8 788.6,272 789,270.5 Z" />
            <Eye id={id} side="L" cx={647.3} cy={374} />
            <Eye id={id} side="R" cx={833} cy={333.4} mirror />
            <clipPath id={`${id}-mouth`}><path data-part="mouthClip" d="" /></clipPath>
            <g>
              <path data-part="mouthRim" d="" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="4" transform="translate(0 1.4)" />
              <path data-part="mouth" d="" fill="#26003a" />
              <g clipPath={`url(#${id}-mouth)`}>
                <ellipse data-part="tongue" cx="756" cy="426" rx="30" ry="21" fill={`url(#${id}-tongue)`} transform="rotate(-12 756 426)" />
              </g>
            </g>
          </g>
        </g>
      </g>

      {showPanel && (
        <>
          {/* Addy's other arm waits behind the panel until both hands go up */}
          <g data-part="armL" visibility="hidden">
            <g transform="translate(1476 20) scale(-1 1)">
              <Layer name="sleeve" />
              <g data-part="handL"><Layer name="hand" /></g>
            </g>
          </g>
          <g data-part="panel">
            <CodePanel id={id} />
            <g data-part="grip"><Layer name="grip" /></g>
          </g>
        </>
      )}
      {front}
    </svg>
  );
}
