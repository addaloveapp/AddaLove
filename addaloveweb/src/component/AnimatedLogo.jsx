import { useEffect, useRef } from 'react';
import './AddaLoveLogo.css';
import glow from '../assets/logo/glow.webp';
import bodyBlue from '../assets/logo/body-blue.webp';
import bodyPink from '../assets/logo/body-pink.webp';
import arcBlue from '../assets/logo/arc-blue.webp';
import arcPink from '../assets/logo/arc-pink.webp';
import headPink from '../assets/logo/head-pink.webp';
import headBlue from '../assets/logo/head-blue.webp';
import starGold from '../assets/logo/star-gold.webp';
import starPink from '../assets/logo/star-pink.webp';
import starBlue from '../assets/logo/star-blue.webp';

const TILT = 15;           // strongest tilt, in degrees
const FASTER = 1.9;        // conversation speed while awake
const TOUCH_TIME = 1900;   // how long a touch keeps the logo awake, in ms
const LINK_DELAY = 380;    // lets the burst show before a link opens, 0 = at once
const COLOURS = ['#ff4fb0', '#ff8fd6', '#8f7bff', '#4fa8ff', '#ffb35c'];
const STAR = 'M50 0C53 34 66 47 100 50 66 53 53 66 50 100 47 66 34 53 0 50 34 47 47 34 50 0Z';

const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const isPlainClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Animated AddaLove logo.
 * href       link target (default "#")
 * size       number (px) or CSS length; leave empty for the large responsive size
 * onNavigate called with href instead of a page reload (for React Router)
 * centered   false removes the centring wrapper (use in a navbar)
 */
export default function AddaLoveLogo({ href = '#', size, onNavigate, centered = true, className = '' }) {
  const logoRef = useRef(null);
  const navigateRef = useRef(onNavigate);

  useEffect(() => { navigateRef.current = onNavigate; }, [onNavigate]);

  useEffect(() => {
    const logo = logoRef.current;

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { // still logo
      const openStill = (event) => {
        if (!navigateRef.current || !isPlainClick(event)) return;
        event.preventDefault();
        navigateRef.current(logo.getAttribute('href'));
      };
      logo.addEventListener('click', openStill);
      return () => logo.removeEventListener('click', openStill);
    }

    // everything registered here is undone when the component unmounts
    const controller = new AbortController();
    const { signal } = controller;
    const timers = new Set();
    const later = (fn, ms) => {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
      return id;
    };
    const created = [];

    const find = (selector) => [...logo.querySelectorAll(selector)];
    const [tilt] = find('[data-tilt]'), [pop] = find('[data-pop]'), [stars] = find('[data-stars]');
    const [link] = find('[data-link]'), [burst] = find('[data-burst]'), [gloss] = find('.adl-gloss');
    const pinkParts = find('[data-hop="pink"]'), blueParts = find('[data-hop="blue"]');

    /* ---- Travelling lights and floating sparkles ---- */
    const cycle = parseFloat(getComputedStyle(logo).getPropertyValue('--adl-cycle')) || 8;
    for (const [side, start] of [['pink', 0], ['blue', cycle / 2]]) {
      for (let i = 0; i < 9; i++) {
        const spark = document.createElement('span');
        const delay = start + i * cycle * 0.026 + 0.15 - cycle;
        const size = i % 3 ? random(1.5, 2.3) : random(2.8, 3.6);
        spark.className = `adl-spark adl-spark--${side}`;
        spark.style.cssText = `--d:${delay.toFixed(2)}s;--s:${size.toFixed(2)};--h:${(-[14, 34, 22, 46, 10, 28, 40, 18, 32][i] + random(-2, 2)).toFixed(1)}`;
        spark.append(document.createElement('i'));
        link.append(spark);
        created.push(spark);
      }
    }
    for (let i = 0; i < 12; i++) {
      const mote = document.createElement('i');
      const time = random(6, 11);
      mote.className = 'adl-mote';
      mote.style.cssText = `--x:${random(2, 96).toFixed(1)};--y:${random(20, 100).toFixed(1)};--s:${random(0.8, 1.7).toFixed(2)};--c:${pick(COLOURS)};--t:${time.toFixed(1)}s;--d:${(-random(0, time)).toFixed(1)}s;--dx:${random(-5, 5).toFixed(1)}`;
      burst.append(mote);
      created.push(mote);
    }

    /* ---- Springs: [stiffness, damping]. They only run while something moves. ---- */
    const spring = (k, c, value = 0) => ({ k, c, value, goal: value, speed: 0 });
    const s = {
      rx: spring(110, 13), ry: spring(110, 13),
      pinkY: spring(210, 11), pinkR: spring(150, 10),
      blueY: spring(210, 11), blueR: spring(150, 10),
      pop: spring(260, 13, 1), stars: spring(150, 11, 1),
    };
    let frame = 0, last = 0, visible = true;

    function run() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
    function step(now) {
      frame = 0;
      let left = Math.min((now - last) / 1000, 0.05);
      last = now;
      let moving = false;
      while (left > 0) {                      // small fixed steps: same motion on every screen
        const dt = Math.min(left, 1 / 240);
        for (const key in s) {
          const p = s[key];
          p.speed += ((p.goal - p.value) * p.k - p.speed * p.c) * dt;
          p.value += p.speed * dt;
        }
        left -= dt;
      }
      for (const key in s) {
        const p = s[key];
        if (Math.abs(p.speed) > 0.004 || Math.abs(p.goal - p.value) > 0.0008) moving = true;
        else { p.value = p.goal; p.speed = 0; }
      }
      tilt.style.transform = `rotateX(${s.rx.value.toFixed(3)}deg) rotateY(${s.ry.value.toFixed(3)}deg)`;
      pop.style.transform = `scale(${s.pop.value.toFixed(4)})`;
      stars.style.transform = `scale(${s.stars.value.toFixed(4)})`;
      const pink = `translateY(${s.pinkY.value.toFixed(3)}%) rotate(${s.pinkR.value.toFixed(3)}deg)`;
      const blue = `translateY(${s.blueY.value.toFixed(3)}%) rotate(${s.blueR.value.toFixed(3)}deg)`;
      for (const part of pinkParts) part.style.transform = pink;
      for (const part of blueParts) part.style.transform = blue;
      if (moving && visible) frame = requestAnimationFrame(step);
    }

    /* ---- Actions ---- */
    function hop(power = 1, gap = 110) {
      s.pinkY.speed -= 55 * power; s.pinkR.speed += 26 * power;
      later(() => { s.blueY.speed -= 55 * power; s.blueR.speed -= 26 * power; run(); }, gap);
      run();
    }
    function heartbeat(power = 1) {
      s.pop.speed += 1.5 * power;
      later(() => { s.pop.speed += 1.1 * power; run(); }, 190);
      s.stars.speed += 2.4 * power;
      run();
    }
    function sparkle(amount, reach) {
      for (let i = 0; i < amount; i++) {
        const star = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        star.setAttribute('viewBox', '0 0 100 100');
        star.innerHTML = `<path d="${STAR}" fill="${pick(COLOURS)}"/><circle cx="50" cy="50" r="13" fill="#fff"/>`;
        const size = random(2.4, 6);
        star.style.cssText = `width:${size}%;left:${50 - size / 2}%;top:${60 - size / 2}%`;
        burst.append(star);
        const angle = (i / amount) * Math.PI * 2 + random(-0.2, 0.2);
        const far = random(0.7, 1) * reach * logo.offsetWidth;
        const x = Math.cos(angle) * far, y = Math.sin(angle) * far, turn = random(-160, 160);
        star.animate([
          { opacity: 0, transform: `translate(${x * 0.45}px, ${y * 0.45}px) scale(.2)` },
          { opacity: 1, transform: `translate(${x * 0.8}px, ${y * 0.8}px) rotate(${turn * 0.6}deg) scale(1)`, offset: 0.35 },
          { opacity: 0, transform: `translate(${x}px, ${y + far * 0.08}px) rotate(${turn}deg) scale(.1)` },
        ], { duration: random(700, 1200), delay: random(0, 90), easing: 'cubic-bezier(.15,.75,.35,1)' }).finished.then(() => star.remove(), () => star.remove());
      }
    }
    function wave() {
      const glow = logo.querySelector('.adl-glow').cloneNode();
      glow.className = 'adl-glow adl-glow--wave';
      logo.querySelector('.adl-glow').before(glow);
      glow.animate([{ opacity: 0.9, transform: 'scale(.92)' }, { opacity: 0, transform: 'scale(1.32)' }], { duration: 850, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.then(() => glow.remove(), () => glow.remove());
    }

    /* The whole conversation speeds up together, so nothing gets out of step */
    function pace(rate) {
      for (const animation of logo.getAnimations({ subtree: true })) {
        if ((animation.animationName || '').startsWith('adl-say')) animation.updatePlaybackRate(rate);
      }
    }
    let awake = false, sleepTimer = 0;
    function wake() {
      clearTimeout(sleepTimer);
      if (awake) return;
      awake = true;
      logo.classList.add('is-awake');
      pace(FASTER);
    }
    function rest() {
      clearTimeout(sleepTimer);
      awake = false;
      logo.classList.remove('is-awake');
      pace(1);
      s.rx.goal = s.ry.goal = 0;
      run();
    }

    /* ---- Mouse ---- */
    function lean(event, amount) {
      const box = logo.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
      const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
      s.ry.goal = (x - 0.5) * 2 * TILT * amount;
      s.rx.goal = (0.5 - y) * 2 * TILT * amount;
      gloss.style.setProperty('--gx', (x * 100).toFixed(1));
      gloss.style.setProperty('--gy', (y * 100).toFixed(1));
      run();
    }
    logo.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      wake(); hop(0.8); sparkle(10, 0.52);
    }, { signal });
    logo.addEventListener('pointermove', (event) => { if (event.pointerType !== 'touch') lean(event, 1); }, { passive: true, signal });
    logo.addEventListener('pointerleave', (event) => { if (event.pointerType !== 'touch') rest(); }, { signal });

    /* ---- Touch: never blocks scrolling ---- */
    logo.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      wake(); lean(event, 0.6); hop(0.8); heartbeat(0.7); sparkle(8, 0.48);
      sleepTimer = later(rest, TOUCH_TIME);
    }, { passive: true, signal });

    /* ---- Keyboard ---- */
    logo.addEventListener('focus', () => { if (logo.matches(':focus-visible')) { wake(); hop(0.8); } }, { signal });
    logo.addEventListener('blur', rest, { signal });

    /* ---- Click: burst, then follow the link ---- */
    logo.addEventListener('click', (event) => {
      hop(1.25, 0); heartbeat(1.3); wave(); sparkle(22, 0.62);
      const target = logo.getAttribute('href') || '';
      if (target.startsWith('#') && !navigateRef.current) { if (target === '#') event.preventDefault(); return; }
      if (!target || !isPlainClick(event) || event.defaultPrevented || (logo.target && logo.target !== '_self') || logo.hasAttribute('download')) return;
      event.preventDefault();
      later(() => {
        if (navigateRef.current) navigateRef.current(target);
        else location.href = logo.href;
      }, LINK_DELAY);
    }, { signal });

    /* ---- Entrance, then rest whenever the logo is off screen ---- */
    let entered = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      logo.classList.toggle('is-asleep', !visible);
      if (!visible) return;
      if (!entered) {
        entered = true;
        logo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
        s.pop.value = 0.7;
        s.pinkR.value = -2.4; s.pinkY.value = 5;
        s.blueR.value = 2.4; s.blueY.value = 5;
        s.stars.value = 0;
        later(() => { heartbeat(0.9); wave(); sparkle(12, 0.5); }, 420);
      }
      run();
    });
    observer.observe(logo);

    return () => {
      controller.abort();
      observer.disconnect();
      timers.forEach(clearTimeout);
      cancelAnimationFrame(frame);
      visible = false;
      created.forEach((node) => node.remove());
      logo.querySelectorAll('.adl-burst svg, .adl-glow--wave').forEach((node) => node.remove());
      [tilt, pop, stars, ...pinkParts, ...blueParts].forEach((node) => { node.style.transform = ''; });
      logo.classList.remove('is-awake', 'is-asleep');
    };
  }, []);

  const link = (
      <a
        ref={logoRef}
        className={`adl ${className}`.trim()}
        style={size ? { '--adl-size': typeof size === 'number' ? `${size}px` : size } : undefined}
        href={href}
        data-addalove-logo
        aria-label="AddaLove"
        draggable={false}
      >
    <span className="adl-stage" aria-hidden="true">
      <span className="adl-shadow"></span>
      <span className="adl-float"><span className="adl-beat"><span className="adl-pop" data-pop>
        <span className="adl-tilt" data-tilt>
          {/* Neon glow */}
          <span className="adl-plane" style={{ '--z': -12 }}>
            <img className="adl-glow" src={glow} alt="" draggable={false} />
            <img className="adl-glow adl-glow--awake" src={glow} alt="" draggable={false} />
            <span className="adl-aura adl-aura--pink"></span>
            <span className="adl-aura adl-aura--blue"></span>
          </span>
          {/* Thickness, seen when the logo tilts */}
          <span className="adl-plane" style={{ '--z': -3.6 }}>
            <span className="adl-hop" data-hop="blue"><span className="adl-idle adl-idle--blue"><span className="adl-talk adl-talk--blue"><img className="adl-layer adl-layer--side" src={bodyBlue} alt="" draggable={false} style={{ '--x': 45.287, '--y': 40.642, '--w': 41.047 }} width="486" height="659" /></span></span></span>
            <span className="adl-hop" data-hop="pink"><span className="adl-idle adl-idle--pink"><span className="adl-talk adl-talk--pink"><img className="adl-layer adl-layer--side" src={bodyPink} alt="" draggable={false} style={{ '--x': 13.446, '--y': 40.642, '--w': 53.209 }} width="630" height="663" /></span></span></span>
          </span>
          {/* Thickness, second step, and the outer arcs */}
          <span className="adl-plane" style={{ '--z': -1.8 }}>
            <span className="adl-hop" data-hop="blue"><span className="adl-idle adl-idle--blue"><span className="adl-talk adl-talk--blue"><img className="adl-layer adl-layer--side" src={bodyBlue} alt="" draggable={false} style={{ '--x': 45.287, '--y': 40.642, '--w': 41.047 }} width="486" height="659" /><img className="adl-layer" src={arcBlue} alt="" draggable={false} style={{ '--x': 51.368, '--y': 33.547, '--w': 41.892 }} width="496" height="458" /></span></span></span>
            <span className="adl-hop" data-hop="pink"><span className="adl-idle adl-idle--pink"><span className="adl-talk adl-talk--pink"><img className="adl-layer adl-layer--side" src={bodyPink} alt="" draggable={false} style={{ '--x': 13.446, '--y': 40.642, '--w': 53.209 }} width="630" height="663" /><img className="adl-layer" src={arcPink} alt="" draggable={false} style={{ '--x': 6.605, '--y': 33.547, '--w': 40.625 }} width="481" height="480" /></span></span></span>
          </span>
          {/* Blue character */}
          <span className="adl-plane" style={{ '--z': 0 }}>
            <span className="adl-hop" data-hop="blue"><span className="adl-idle adl-idle--blue"><span className="adl-talk adl-talk--blue"><img className="adl-layer" src={bodyBlue} alt="" draggable={false} style={{ '--x': 45.287, '--y': 40.642, '--w': 41.047 }} width="486" height="659" /></span></span></span>
          </span>
          {/* Pink character */}
          <span className="adl-plane" style={{ '--z': 1.2 }}>
            <span className="adl-hop" data-hop="pink"><span className="adl-idle adl-idle--pink"><span className="adl-talk adl-talk--pink"><img className="adl-layer" src={bodyPink} alt="" draggable={false} style={{ '--x': 13.446, '--y': 40.642, '--w': 53.209 }} width="630" height="663" /></span></span></span>
          </span>
          {/* Light and energy, kept inside the heart */}
          <span className="adl-plane" style={{ '--z': 1.8 }}>
            <span className="adl-inside"><i className="adl-pulse adl-pulse--pink"></i><i className="adl-pulse adl-pulse--blue"></i><i className="adl-meet"></i><i className="adl-shine"></i><i className="adl-gloss"></i></span>
          </span>
          {/* Conversation dots */}
          <span className="adl-plane" style={{ '--z': 3 }}>
            <span className="adl-hop" data-hop="pink"><span className="adl-idle adl-idle--pink"><span className="adl-talk adl-talk--pink"><i className="adl-dot" style={{ '--x': 25.57, '--y': 58.08, '--w': 4.223, '--h': 4.223, '--n': 0 }}></i><i className="adl-dot" style={{ '--x': 33.00, '--y': 58.08, '--w': 4.139, '--h': 4.223, '--n': 1 }}></i><i className="adl-dot" style={{ '--x': 40.43, '--y': 58.08, '--w': 4.139, '--h': 4.223, '--n': 2 }}></i></span></span></span>
            <span className="adl-hop" data-hop="blue"><span className="adl-idle adl-idle--blue"><span className="adl-talk adl-talk--blue"><i className="adl-dot" style={{ '--x': 59.10, '--y': 58.08, '--w': 4.139, '--h': 4.223, '--n': 0 }}></i><i className="adl-dot" style={{ '--x': 66.44, '--y': 58.08, '--w': 4.139, '--h': 4.223, '--n': 1 }}></i><i className="adl-dot" style={{ '--x': 73.79, '--y': 58.08, '--w': 4.139, '--h': 4.223, '--n': 2 }}></i></span></span></span>
          </span>
          {/* Heads */}
          <span className="adl-plane" style={{ '--z': 4 }}>
            <span className="adl-hop" data-hop="pink"><span className="adl-idle adl-idle--pink"><span className="adl-talk adl-talk--pink"><img className="adl-layer" src={headPink} alt="" draggable={false} style={{ '--x': 14.544, '--y': 15.557, '--w': 22.213 }} width="263" height="201" /></span></span></span>
            <span className="adl-hop" data-hop="blue"><span className="adl-idle adl-idle--blue"><span className="adl-talk adl-talk--blue"><img className="adl-layer" src={headBlue} alt="" draggable={false} style={{ '--x': 65.135, '--y': 15.389, '--w': 16.807 }} width="199" height="201" /></span></span></span>
          </span>
          {/* Light travelling between the two (filled by script.js) */}
          <span className="adl-plane" style={{ '--z': 6 }}>
            <span className="adl-link" data-link></span>
          </span>
          {/* Stars */}
          <span className="adl-plane" style={{ '--z': 8 }}>
            <span className="adl-stars" data-stars><span className="adl-star adl-star--gold" style={{ '--x': 35.405, '--y': 3.395, '--w': 10.642, '--h': 11.064 }}><i className="adl-star__glow"></i><img src={starGold} alt="" draggable={false} /><i className="adl-twinkle"></i><i className="adl-twinkle"></i><i className="adl-twinkle"></i></span><span className="adl-star adl-star--pink" style={{ '--x': 54.24, '--y': 6.52, '--w': 9.291, '--h': 9.628 }}><i className="adl-star__glow"></i><img src={starPink} alt="" draggable={false} /><i className="adl-twinkle"></i><i className="adl-twinkle"></i><i className="adl-twinkle"></i></span><span className="adl-star adl-star--blue" style={{ '--x': 41.571, '--y': 14.628, '--w': 14.78, '--h': 15.456 }}><i className="adl-star__glow"></i><img src={starBlue} alt="" draggable={false} /><i className="adl-twinkle"></i><i className="adl-twinkle"></i><i className="adl-twinkle"></i></span></span>
          </span>
        </span>
      </span></span></span>
      <span className="adl-burst" data-burst></span>
    </span>
  </a>
  );

  return centered ? <div className="adl-scene">{link}</div> : link;
}