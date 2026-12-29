/*
 * The rig turns numbers into a pose.
 *
 * Several independent channels are added together on every frame:
 *   idle   the seamless idle loop
 *   act    the current action (welcome, wink, playful ...)
 *   look   the smoothed mouse direction, -1 to 1
 *   blink  eyelids, 0 open to 1 closed
 * Because timelines only ever change numbers in their own channel, they can
 * overlap without fighting over the same element.
 */

export const REST = Object.freeze({
  x: 0, y: 0, rot: 0, stretch: 0,        // whole character
  headRot: 0, headY: 0,
  armR: 0, handR: 0,                     // waving arm, degrees
  armL: 0, handL: 0,                     // 0 = holding the panel, 1 = raised
  closeL: 0, closeR: 0,                  // eyelids per eye
  joyL: 0, joyR: 0,                      // 0 = normal lid curve, 1 = happy arc
  wide: 0, brow: 0,                      // surprised eyes, raised brows
  lookX: 0, lookY: 0,
  grin: 0, smile: 0, gasp: 0,            // mouth shapes, blended
  blush: 0, heart: 0, glow: 0, pop: 0,
});

export const createChannels = () => ({
  idle: { y: 0, rot: 0, headRot: 0, heart: 0, grin: 0 },
  act: { ...REST },
  look: { x: 0, y: 0 },
  blink: { v: 0 },
});

// Mouth shapes share one structure (a start point and five curves), so they blend.
const MOUTH = {
  open: [713, 395, 713, 389, 717, 387.5, 722, 387.5, 745, 391, 757, 385, 767, 377, 774, 373, 780, 376, 781, 383, 786, 402, 780, 436, 751, 436, 730, 436, 714, 408, 713, 395],
  grin: [706, 393, 706, 386, 711, 384, 717, 385, 743, 390, 760, 383, 772, 372, 780, 367, 787, 371, 788, 379, 794, 404, 784, 444, 752, 444, 727, 444, 707, 410, 706, 393],
  smile: [720, 408, 719, 403, 723, 401, 727, 404, 741, 412, 760, 407, 770, 394, 773, 391, 777, 393, 775, 398, 767, 417, 752, 422, 744, 422, 733, 421, 723, 415, 720, 408],
  gasp: [735, 409, 734, 399, 739, 392, 747, 390, 750, 389, 754, 389, 757, 391, 762, 394, 766, 400, 766, 408, 766, 420, 760, 429, 751, 429, 742, 429, 736, 420, 735, 409],
};

const mix = (a, b, t) => a + (b - a) * t;
const n = (v) => Math.round(v * 100) / 100;

function mouthPath(grin, smile, gasp) {
  const p = MOUTH.open.map((v, i) =>
    n(v + (MOUTH.grin[i] - v) * grin + (MOUTH.smile[i] - v) * smile + (MOUTH.gasp[i] - v) * gasp));
  let d = `M${p[0]},${p[1]}`;
  for (let i = 2; i < p.length; i += 6) d += `C${p.slice(i, i + 6).join(',')}`;
  return `${d}Z`;
}

export function createRig(root, channels) {
  const part = {};
  root.querySelectorAll('[data-part]').forEach((el) => { part[el.dataset.part] = el; });
  const cache = new Map();

  // Skips the DOM when nothing changed.
  const set = (name, attribute, value) => {
    const key = name + attribute;
    if (!part[name] || cache.get(key) === value) return;
    cache.set(key, value);
    part[name].setAttribute(attribute, value);
  };
  const move = (name, x, y, angle = 0, px = 0, py = 0, sx = 1, sy = sx) => {
    let t = `translate(${n(x)} ${n(y)})`;
    if (angle) t += ` rotate(${n(angle)} ${px} ${py})`;
    if (sx !== 1 || sy !== 1) t += ` translate(${px} ${py}) scale(${Math.round(sx * 1e4) / 1e4} ${Math.round(sy * 1e4) / 1e4}) translate(${-px} ${-py})`;
    set(name, 'transform', t);
  };

  // Loose parts trail behind on springs, like follow-through in hand animation.
  const spring = (stiffness, damping) => ({ x: 0, v: 0, stiffness, damping });
  const pinkLock = spring(90, 7);
  const purpleLock = spring(130, 8);
  const tail = spring(38, 5);
  const step = (s, target, dt) => {
    for (let i = 0; i < 2; i++) {
      s.v += ((target - s.x) * s.stiffness - s.v * s.damping) * dt * 0.5;
      s.x += s.v * dt * 0.5;
    }
    return s.x;
  };
  let before = null;

  function eye(side, close, joy, wide, lookX, lookY) {
    const open = 1 - close;
    const corner = mix(mix(7, 13, joy), 0, open);
    const line = mix(19, -22, joy);                       // closed lid: gentle curve or happy arc
    const top = n(mix(line, -82, open));
    const bottom = n(mix(line, 82, open));
    const c = n(corner);
    const w = n(mix(36, 56, Math.min(1, open * 1.6)));     // the opening narrows as it closes
    set(`ball${side}`, 'opacity', n(Math.min(1, Math.max(0, (0.86 - close) * 7))));
    set(`lidClip${side}`, 'd', `M${-w},${c} C${4 - w},${top} ${w - 4},${top} ${w},${c} C${w - 4},${bottom} ${4 - w},${bottom} ${-w},${c} Z`);
    set(`lash${side}`, 'd', `M-38,${c} C-28,${top} 28,${top} 38,${c}`);
    set(`lash${side}`, 'stroke-width', n(mix(5, 8, close)));
    set(`lash${side}`, 'opacity', n(Math.min(1, Math.max(0, (close - 0.25) * 4))));
    const size = 1 + wide * 0.13;
    const [ox, oy] = side === 'L' ? [647.3, 374] : [833, 333.4];
    move(`eye${side}`, 0, 0, 0, ox, oy, size);
    move(`iris${side}`, lookX * 6.5, lookY * 5.5, 0, 0, 0, 1 - wide * 0.14);
    move(`shine${side}`, lookX * 3.4, lookY * 3);
  }

  function render(time, dt) {
    const { idle, act, look, blink } = channels;
    const lx = Math.max(-1, Math.min(1, look.x + act.lookX));
    const ly = Math.max(-1, Math.min(1, look.y + act.lookY));

    const y = idle.y + act.y;
    const headRot = idle.headRot + act.headRot + lx * 3.2;
    const headX = lx * 7;
    const headY = act.headY + ly * 5 - idle.y * 0.12;

    // springs react to speed, not to position
    if (!before || dt <= 0) before = { headRot, y };
    const spin = dt > 0 ? (headRot - before.headRot) / dt : 0;
    const fall = dt > 0 ? (y - before.y) / dt : 0;
    before = { headRot, y };
    const wind = Math.sin(time * 1.7);
    const cap = (v, max) => Math.max(-max, Math.min(max, v));
    const hairA = step(pinkLock, cap(-spin * 0.09 + fall * 0.03, 9) + wind * 1.7, dt);
    const hairB = step(purpleLock, cap(-spin * 0.11 + fall * 0.035, 10) + Math.sin(time * 1.7 - 0.7) * 2.3, dt);
    const tailA = step(tail, cap(-fall * 0.05, 9) + Math.sin(time * 1.25) * 3.2, dt);

    move('character', act.x, y, idle.rot + act.rot, 790, 640, 1 - act.stretch * 0.5, 1 + act.stretch);
    move('tail', 0, 0, tailA, 915, 650);
    move('tailGlow', 0, 0, tailA, 915, 650);
    move('armR', 0, 0, act.armR + wind * 1.1, 890, 498);
    move('handR', 0, 0, act.handR + Math.sin(time * 1.7 - 0.9) * 1.6, 964, 466);
    move('head', headX, headY, headRot, 735, 488);
    move('headGlow', headX, headY, headRot, 735, 488);
    move('face', lx * 8, ly * 6);
    move('blush', lx * 2, ly * 2);
    move('hairPink', 0, 0, hairA, 700, 218);
    move('hairPurple', 0, 0, hairB, 706, 222);

    eye('L', 1 - (1 - blink.v) * (1 - act.closeL), act.joyL, act.wide, lx, ly);
    eye('R', 1 - (1 - blink.v) * (1 - act.closeR), act.joyR, act.wide, lx, ly);
    const brow = act.brow * -9 + blink.v * 1.6 - idle.grin * 2;
    move('browL', 0, brow + act.closeL * (1 - act.closeR) * 4);
    move('browR', 0, brow + act.closeR * (1 - act.closeL) * 4);
    const mouth = mouthPath(idle.grin + act.grin, act.smile, act.gasp);
    set('mouth', 'd', mouth); set('mouthClip', 'd', mouth); set('mouthRim', 'd', mouth);
    move('tongue', 0, act.gasp * 9 + act.smile * 14, -12, 756, 426);
    set('blush', 'opacity', n(act.blush * 0.5));

    const beat = idle.heart + act.heart;
    move('heart', 0, 0, 0, 792, 556, 1 + beat * 0.13);
    move('heartGlow', 0, 0, 0, 792, 556, 0.85 + beat * 0.3 + act.glow * 0.5);
    set('heartGlow', 'opacity', n(Math.min(1, 0.4 + beat * 0.35 + act.glow * 0.6)));
    set('aura', 'opacity', n(Math.min(1, 0.55 + idle.heart * 0.12 + act.glow * 0.45)));

    // The panel floats with Addy, a little calmer. The left hand stays on it.
    move('panel', 0, idle.y * 0.85, idle.rot * 0.35, 650, 715);
    const lift = act.armL;
    set('armL', 'visibility', lift > 0.02 ? 'visible' : 'hidden');
    move('armL', act.x, y, mix(-82, 22, lift), 588, 520);
    move('handL', 0, 0, act.handL, 964, 466);
    const letGo = Math.min(1, Math.max(0, lift * 5));
    move('grip', 0, -letGo * 6, 0, 606, 494, 1 - letGo * 0.25);
    set('grip', 'opacity', n(1 - letGo));
    set('floor', 'opacity', n(0.85 + idle.y * 0.02));
    move('accents', 0, 0, 0, 975, 200, 1 + act.pop * 0.22 + wind * 0.02);
  }

  return { render };
}
