'use client';

import { forwardRef, useEffect, useId, useImperativeHandle, useRef } from 'react';
import { gsap } from 'gsap';
import AddyCharacter, { CODE_LINES } from './AddyCharacter.jsx';
import AddyEffects, { EffectsBack, EffectsFront } from './AddyEffects.jsx';
import { createChannels, createRig, REST } from './addyRig.js';
import { ACTIONS, STATES, blinkOnce, burstHearts, idleLoop } from './addyTimelines.js';
import './Addy.css';

export { STATES };

/** Runs one Addy inside `root`. Returns { play, getState, destroy }. */
function createController(root, getOptions) {
  const channels = createChannels();
  const { idle, act, look, blink } = channels;
  const rig = createRig(root, channels);
  const burst = root.querySelectorAll('[data-burst]');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');

  let state = STATES.IDLE;
  let action = null;           // the running action timeline
  let visible = false;
  let entered = false;
  let destroyed = false;
  let idleTl = null;
  let bursts = [];
  let timers = [];
  let typing = null;

  const setState = (next) => {
    if (state === next) return;
    state = next;
    root.dataset.state = next;
    getOptions().onStateChange?.(next);
  };
  const draw = (time, dtMs) => rig.render(time, Math.min((dtMs || 0) / 1000, 0.05));
  const later = (seconds, fn) => {
    const call = gsap.delayedCall(seconds, () => { timers = timers.filter((t) => t !== call); fn(); });
    timers.push(call);
    return call;
  };
  const fx = {
    hearts(count) {
      if (media.matches || !burst.length) return;
      const busy = new Set(bursts.flatMap((b) => (b.tl.isActive() ? b.nodes : [])));
      const free = [...burst].filter((node) => !busy.has(node)).slice(0, count);
      bursts = bursts.filter((b) => b.tl.isActive());
      bursts.push({ nodes: free, tl: burstHearts(free, free.length) });
    },
  };

  /* ---- state machine: at most one action runs, blinking is an overlay ---- */

  function play(next) {
    if (destroyed || !STATES[next]) return;
    if (next === STATES.BLINK) {
      if (state !== STATES.IDLE) return;
      setState(STATES.BLINK);
      if (media.matches) { later(0.2, () => state === STATES.BLINK && setState(STATES.IDLE)); return; }
      blinkOnce(blink).eventCallback('onComplete', () => { if (state === STATES.BLINK) setState(STATES.IDLE); });
      return;
    }

    const interrupted = action?.isActive();
    action?.kill();
    gsap.killTweensOf(act);
    action = null;

    if (next === STATES.IDLE) {
      setState(STATES.IDLE);
      action = gsap.to(act, { ...REST, duration: media.matches ? 0 : 0.5, ease: 'sine.inOut' });
      if (media.matches) draw(0, 0);
      return;
    }

    setState(next);
    if (media.matches) {
      // Reduced motion: show the expression as a still, then go back.
      Object.assign(act, REST);
      const still = ACTIONS[next](act, fx).pause();
      still.seek('peak', true);
      draw(0, 0);
      action = gsap.delayedCall(1.8, () => {
        still.kill(); Object.assign(act, REST); draw(0, 0); setState(STATES.IDLE);
      });
      return;
    }
    const tl = gsap.timeline({ onComplete: () => setState(STATES.IDLE) });
    // Blend out of a half-finished action before the next one starts.
    if (interrupted) tl.to(act, { ...REST, duration: 0.22, ease: 'sine.inOut' });
    // Timelines read their start values when they begin, so build the action then.
    action = tl;
    const begin = () => {
      const inner = ACTIONS[next](act, fx);
      inner.eventCallback('onComplete', () => setState(STATES.IDLE));
      action = inner;
    };
    if (interrupted) tl.eventCallback('onComplete', begin); else { tl.kill(); begin(); }
  }

  /* ---- looking around ---- */

  const lookX = gsap.quickTo(look, 'x', { duration: 0.7, ease: 'power3.out' });
  const lookY = gsap.quickTo(look, 'y', { duration: 0.7, ease: 'power3.out' });
  const lookHome = () => { lookX(0); lookY(0); };
  let lastPointer = 0;

  function onPointerMove(event) {
    if (event.pointerType === 'touch' || !visible || media.matches || !getOptions().followPointer) return;
    const box = root.getBoundingClientRect();
    const dx = (event.clientX - (box.left + box.width * 0.5)) / box.width;
    const dy = (event.clientY - (box.top + box.height * 0.36)) / box.height;
    if (Math.hypot(dx, dy) > 1.15) { lookHome(); return; }   // the mouse moved away
    lastPointer = gsap.ticker.time;
    lookX(gsap.utils.clamp(-1, 1, dx * 1.9));
    lookY(gsap.utils.clamp(-1, 1, dy * 1.9));
  }

  // Without a mouse nearby, Addy sometimes glances left or right.
  function glance() {
    if (visible && state === STATES.IDLE && gsap.ticker.time - lastPointer > 5) {
      lookX(gsap.utils.random([-0.8, 0.8])); lookY(gsap.utils.random(-0.25, 0.25));
      later(1.2, () => { if (gsap.ticker.time - lastPointer > 1.2) lookHome(); });
    }
    later(gsap.utils.random(6, 11), glance);
  }
  function randomBlink() {
    if (visible && state === STATES.IDLE) {
      play(STATES.BLINK);
      if (Math.random() < 0.2) later(0.36, () => play(STATES.BLINK));
    }
    later(gsap.utils.random(2.2, 5.5), randomBlink);
  }

  /* ---- code panel ---- */

  const chars = [...root.querySelectorAll('[data-char]')];
  const caret = root.querySelector('[data-part="caret"]');
  const slots = CODE_LINES.flatMap((line, row) => [...line.text.map((t) => t[0]).join('')].map((_, i) => ({ line, row, i })));
  let shown = -1;
  function showCode(count) {
    if (count === shown || !chars.length) return;
    shown = count;
    chars.forEach((el, i) => { el.style.opacity = i < count ? 1 : 0; });
    const at = slots[Math.max(0, count - 1)];
    const x = (count ? at.i + 1 : 0) * at.line.step;
    caret.setAttribute('transform', `translate(${at.line.x} ${at.line.y}) rotate(${at.line.angle}) translate(${x} 0)`);
  }
  function typeCode() {
    typing?.kill();
    if (media.matches || !chars.length) { showCode(chars.length); return; }
    showCode(0);
    const count = { v: 0 };
    typing = gsap.timeline({ delay: 0.5 });
    CODE_LINES.forEach((_, row) => {
      const end = slots.filter((s) => s.row <= row).length;
      typing.to(count, { v: end, duration: 0.45, ease: 'none', onUpdate: () => showCode(Math.floor(count.v)) }, row ? '+=0.16' : 0);
    });
  }

  /* ---- only work while on screen ---- */

  let ticking = false;
  function wake() {
    const on = visible && !destroyed && !media.matches;
    root.classList.toggle('addy--asleep', !on);
    if (on && !ticking) { gsap.ticker.add(draw); idleTl.play(); }
    if (!on && ticking) { gsap.ticker.remove(draw); idleTl.pause(); }
    ticking = on;
  }
  function onMotionChange() {
    action?.kill(); typing?.kill();
    gsap.killTweensOf([act, look, blink]);
    Object.assign(act, REST); Object.assign(look, { x: 0, y: 0 }); blink.v = 0;
    idleTl.pause(0);
    Object.assign(idle, createChannels().idle);
    showCode(chars.length);
    draw(0, 0);
    setState(STATES.IDLE);
    wake();
  }

  idleTl = idleLoop(idle, blink).pause();
  draw(0, 0);
  showCode(media.matches ? chars.length : 0);

  const watcher = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting;
    wake();
    if (!entered && entry.intersectionRatio >= 0.4) {
      entered = true;
      typeCode();
      if (getOptions().autoWelcome && !media.matches) later(0.35, () => state === STATES.IDLE && play(STATES.WELCOME));
    }
  }, { threshold: [0, 0.4] });
  watcher.observe(root);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', lookHome);
  media.addEventListener('change', onMotionChange);
  later(3, randomBlink);
  later(7, glance);

  return {
    play,
    typeCode,
    getState: () => state,
    destroy() {
      destroyed = true;
      wake();
      watcher.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', lookHome);
      media.removeEventListener('change', onMotionChange);
      timers.forEach((t) => t.kill());
      bursts.forEach((b) => b.tl.kill());
      action?.kill(); typing?.kill(); idleTl.kill();
      gsap.killTweensOf([act, idle, look, blink]);
    },
  };
}

/**
 * <AddyAnimation />
 *
 * ref          { play(state), typeCode(), getState() }
 * state        optional: changing this prop plays that state
 * interactive  click Addy for PLAYFUL, click the chest heart for HEART_GLOW
 */
const AddyAnimation = forwardRef(function AddyAnimation({
  state,
  autoWelcome = true,
  followPointer = true,
  interactive = true,
  showPanel = true,
  showEffects = true,
  onStateChange,
  label = 'Addy, the AddaLove mascot, waving next to a floating code panel that reads AddaLove: Connect, Share, Belong',
  className = '',
  style,
}, ref) {
  const id = `addy${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const rootRef = useRef(null);
  const controller = useRef(null);
  const options = useRef({});
  options.current = { autoWelcome, followPointer, onStateChange };

  useEffect(() => {
    const addy = createController(rootRef.current, () => options.current);
    controller.current = addy;
    return () => { addy.destroy(); controller.current = null; };
  }, [showPanel, showEffects]);

  useEffect(() => { if (state) controller.current?.play(state); }, [state]);

  useImperativeHandle(ref, () => ({
    play: (next) => controller.current?.play(next),
    typeCode: () => controller.current?.typeCode(),
    getState: () => controller.current?.getState() ?? STATES.IDLE,
  }), []);

  return (
    <div ref={rootRef} className={`addy ${className}`.trim()} style={style} data-state="IDLE">
      {showEffects && <AddyEffects />}
      <div role="img" aria-label={label}>
        <AddyCharacter
          id={id}
          showPanel={showPanel}
          back={showEffects ? <EffectsBack id={id} /> : null}
          front={showEffects ? <EffectsFront id={id} /> : null}
        />
      </div>
      {interactive && (
        <>
          <button type="button" className="addy__hit addy__hit--head" aria-label="Play with Addy"
            onClick={() => controller.current?.play(STATES.PLAYFUL)} />
          <button type="button" className="addy__hit addy__hit--heart" aria-label="Make Addy's heart glow"
            onClick={() => controller.current?.play(STATES.HEART_GLOW)} />
        </>
      )}
    </div>
  );
});

export default AddyAnimation;
