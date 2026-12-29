import { gsap } from 'gsap';
import { REST } from './addyRig.js';

/* Reusable GSAP building blocks. They only tween numbers, see addyRig.js. */

export const STATES = Object.freeze({
  IDLE: 'IDLE',
  WELCOME: 'WELCOME',
  BLINK: 'BLINK',
  WINK: 'WINK',
  HAPPY: 'HAPPY',
  SURPRISED: 'SURPRISED',
  HEART_GLOW: 'HEART_GLOW',
  PLAYFUL: 'PLAYFUL',
});

/** 8 second loop: float, blink, heart pulse, head tilt, small smile, back to start. */
export function idleLoop(idle, blink) {
  const tl = gsap.timeline({ repeat: -1, defaults: { ease: 'sine.inOut' } });
  tl.to(idle, { y: -11, duration: 2 }, 0).to(idle, { y: 0, duration: 2 }, 2)
    .to(idle, { y: -11, duration: 2 }, 4).to(idle, { y: 0, duration: 2 }, 6)
    .to(idle, { rot: 1.1, duration: 2 }, 0).to(idle, { rot: -1.1, duration: 4 }, 2).to(idle, { rot: 0, duration: 2 }, 6);
  tl.call(() => blinkOnce(blink), null, 1.7);
  tl.add(heartBeat(idle, 'heart', 0.7), 2.5).add(heartBeat(idle, 'heart', 0.7), 6.3);
  tl.to(idle, { headRot: -3.4, duration: 1.3 }, 3.7).to(idle, { headRot: 0, duration: 1.5 }, 6);
  tl.to(idle, { grin: 0.6, duration: 0.7 }, 4.4).to(idle, { grin: 0, duration: 0.9 }, 6.4);
  tl.set({}, {}, 8);
  return tl;
}

export function heartBeat(target, key, strength = 1) {
  return gsap.timeline()
    .to(target, { [key]: strength, duration: 0.16, ease: 'power2.out' })
    .to(target, { [key]: strength * 0.25, duration: 0.18, ease: 'sine.inOut' })
    .to(target, { [key]: strength * 0.8, duration: 0.16, ease: 'power2.out' })
    .to(target, { [key]: 0, duration: 0.55, ease: 'sine.inOut' });
}

/** Closes fast and opens slower, like a real blink. */
export function blinkOnce(blink) {
  return gsap.timeline({ overwrite: true })
    .to(blink, { v: 1, duration: 0.08, ease: 'power2.in', overwrite: true })
    .to(blink, { v: 0, duration: 0.17, ease: 'power2.out' }, '+=0.035');
}

/** Little hearts that pop out around Addy and float away. */
export function burstHearts(nodes, count) {
  const tl = gsap.timeline();
  const picked = gsap.utils.shuffle([...nodes]).slice(0, count);
  picked.forEach((node, i) => {
    const side = i % 2 ? 1 : -1;
    const x = 735 + side * gsap.utils.random(235, 330);
    const y = gsap.utils.random(300, 470);
    const drift = side * gsap.utils.random(10, 70);
    const h = { t: 0 };
    const turn = gsap.utils.random(-24, 24);
    const place = () => {
      const { t } = h;
      const scale = Math.min(1, t * 6) * (1 + 0.25 * Math.sin(Math.min(1, t * 4) * Math.PI));
      node.setAttribute('transform', `translate(${(x + drift * t + Math.sin(t * 7 + i) * 12).toFixed(1)} ${(y - 270 * t).toFixed(1)}) rotate(${(turn * Math.cos(t * 6)).toFixed(1)}) scale(${scale.toFixed(3)})`);
      node.setAttribute('opacity', Math.min(1, t * 8, (1 - t) * 2.4).toFixed(2));
    };
    tl.fromTo(h, { t: 0 }, { t: 1, duration: gsap.utils.random(1.7, 2.6), ease: 'sine.out', onUpdate: place, onComplete: () => node.setAttribute('opacity', '0') }, i * 0.11);
  });
  return tl;
}

const settle = (tl, act, at = '>', duration = 0.6) =>
  tl.to(act, { ...REST, duration, ease: 'sine.inOut' }, at);

/*
 * One function per state. Each gets the action channel and { hearts(count) },
 * and marks its clearest pose with a "peak" label (used for reduced motion).
 */
export const ACTIONS = {
  [STATES.WELCOME](act, fx) {
    const tl = gsap.timeline();
    tl.to(act, { armR: 9, stretch: -0.02, headY: 4, duration: 0.18, ease: 'sine.out' })
      .to(act, { armR: -15, y: -12, stretch: 0.015, headY: -3, headRot: -5, grin: 1, brow: 0.8, pop: 1, blush: 0.7, duration: 0.42, ease: 'back.out(1.8)' })
      .addLabel('peak')
      .call(() => fx.hearts(8), null, 'peak-=0.1');
    for (let i = 0; i < 3; i++) {                     // three waves
      tl.to(act, { handR: 17, armR: -5, duration: 0.2, ease: 'sine.inOut' })
        .to(act, { handR: -15, armR: -19, duration: 0.23, ease: 'sine.inOut' });
    }
    tl.to(act, { closeL: 1, closeR: 1, joyL: 1, joyR: 1, headRot: 4, duration: 0.24, ease: 'sine.inOut' }, 'peak+=0.62')
      .to(act, { closeL: 0, closeR: 0, duration: 0.24, ease: 'sine.inOut' }, 'peak+=1.35');
    return settle(tl, act, '>0.1', 0.75);
  },

  [STATES.WINK](act, fx) {
    const tl = gsap.timeline();
    tl.to(act, { headRot: 5, headY: -2, duration: 0.3, ease: 'back.out(1.6)' })
      .to(act, { closeR: 1, joyR: 1, grin: 0.8, blush: 0.6, duration: 0.13, ease: 'power2.in' }, 0.12)
      .addLabel('peak')
      .call(() => fx.hearts(2))
      .to(act, { closeR: 0, duration: 0.22, ease: 'power2.out' }, '+=0.5');
    return settle(tl, act, '>-0.05', 0.5);
  },

  [STATES.HAPPY](act, fx) {
    const tl = gsap.timeline();
    tl.to(act, { closeL: 1, closeR: 1, joyL: 1, joyR: 1, grin: 1, blush: 1, brow: 0.5, duration: 0.24, ease: 'sine.inOut' })
      .addLabel('peak')
      .call(() => fx.hearts(4));
    [-4, 4, -3].forEach((headRot) => {
      tl.to(act, { y: -11, headRot, duration: 0.19, ease: 'power1.out' }).to(act, { y: 0, duration: 0.19, ease: 'power1.in' });
    });
    tl.to(act, { closeL: 0, closeR: 0, duration: 0.24, ease: 'sine.inOut' }, '+=0.35');
    return settle(tl, act, '>-0.1');
  },

  [STATES.SURPRISED](act) {
    const tl = gsap.timeline();
    tl.to(act, { closeL: 0.35, closeR: 0.35, stretch: -0.025, headY: 4, duration: 0.11, ease: 'power2.in' })
      .to(act, { closeL: 0, closeR: 0, wide: 1, brow: 1.25, gasp: 1, pop: 1.3, y: -15, headY: -4, stretch: 0.02, armR: -11, duration: 0.32, ease: 'back.out(2.4)' })
      .addLabel('peak')
      .to(act, { y: -5, stretch: 0, duration: 0.3, ease: 'sine.inOut' })
      .to(act, { lookX: -0.85, headRot: -2, duration: 0.24, ease: 'power2.inOut' }, '+=0.15')
      .to(act, { lookX: 0.85, headRot: 2, duration: 0.32, ease: 'power2.inOut' }, '+=0.3')
      .to(act, { lookX: 0, headRot: 0, duration: 0.22, ease: 'power2.inOut' }, '+=0.3');
    return settle(tl, act, '>', 0.5);
  },

  [STATES.HEART_GLOW](act, fx) {
    const tl = gsap.timeline();
    tl.to(act, { glow: 1, blush: 0.8, grin: 0.5, lookY: 0.7, headY: 3, duration: 0.45, ease: 'sine.out' })
      .addLabel('peak')
      .add(heartBeat(act, 'heart', 1.35), 0.1)
      .call(() => fx.hearts(7), null, 0.25)
      .add(heartBeat(act, 'heart', 1.35), 1.15)
      .to(act, { closeL: 1, closeR: 1, joyL: 1, joyR: 1, lookY: 0, duration: 0.24, ease: 'sine.inOut' }, 1.0)
      .call(() => fx.hearts(5), null, 1.3)
      .to(act, { closeL: 0, closeR: 0, duration: 0.24, ease: 'sine.inOut' }, 2.1);
    return settle(tl, act, '>', 0.8);
  },

  [STATES.PLAYFUL](act, fx) {
    const tl = gsap.timeline();
    tl.to(act, { headRot: -8, smile: 0.9, brow: 0.5, duration: 0.42, ease: 'sine.inOut' })           // tilt, thinking
      .to(act, { headRot: -9.5, duration: 0.25, ease: 'none' })
      .to(act, { y: 7, stretch: -0.045, armR: 8, headY: 5, duration: 0.17, ease: 'sine.in' })          // crouch
      .to(act, { y: -30, stretch: 0.035, headY: -4, headRot: 4, armR: -20, handR: -8, smile: 0, grin: 1, blush: 0.8, pop: 1.2, duration: 0.3, ease: 'power2.out' }, 'up')
      .to(act, { armL: 1, handL: -8, duration: 0.36, ease: 'back.out(1.3)' }, 'up')
      .to(act, { closeL: 1, closeR: 1, joyL: 1, joyR: 1, duration: 0.2, ease: 'sine.inOut' }, 'up+=0.1')
      .addLabel('peak', 'up+=0.38')
      .call(() => fx.hearts(8), null, 'up+=0.15')
      .to(act, { y: 5, stretch: -0.035, headY: 4, duration: 0.23, ease: 'power2.in' }, 'up+=0.34')
      .to(act, { y: -17, stretch: 0.02, headY: -2, headRot: -4, duration: 0.23, ease: 'power2.out' }, '>')
      .to(act, { y: 3, stretch: -0.02, headY: 2, duration: 0.2, ease: 'power2.in' }, '>')
      .to(act, { y: 0, stretch: 0, headY: 0, headRot: 5, duration: 0.3, ease: 'back.out(2)' }, '>');
    tl.to(act, { handR: 12, handL: 12, duration: 0.2, ease: 'sine.inOut', repeat: 3, yoyo: true }, 'up+=0.36');
    tl.to(act, { closeL: 0, joyR: 1, duration: 0.2, ease: 'sine.out' }, '>-0.1')                       // left opens, right stays: a wink
      .to(act, { closeR: 0, duration: 0.22, ease: 'power2.out' }, '+=0.55')
      .to(act, { armL: 0, handL: 0, duration: 0.42, ease: 'power2.inOut' }, '>-0.1');
    return settle(tl, act, '<0.05', 0.65);
  },
};
