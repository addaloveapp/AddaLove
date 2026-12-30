import React, { useEffect, useRef } from 'react';
import './AddaLovePoster.css';

import logoImg from '../assets/poster/logo.webp';
import emojiHappyImg from '../assets/poster/emoji-happy.webp';
import emojiHappyEyesImg from '../assets/poster/emoji-happy-eyes.webp';
import emojiSadImg from '../assets/poster/emoji-sad.webp';
import tearLeftImg from '../assets/poster/tear-left.webp';
import tearRightImg from '../assets/poster/tear-right.webp';
import emojiChillImg from '../assets/poster/emoji-chill.webp';
import emojiLovedImg from '../assets/poster/emoji-loved.webp';
import heartEyeLeftImg from '../assets/poster/heart-eye-left.webp';
import heartEyeRightImg from '../assets/poster/heart-eye-right.webp';
import manImg from '../assets/poster/man.webp';
import womanImg from '../assets/poster/woman.webp';

const DUST = { phone: 12, desktop: 24 };
const DEPTH = { x: 14, y: 9 };
const COLOURS = ['#ff7bea', '#a98bff', '#6fb6ff', '#ffd66b'];

const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (value) => Math.max(-1, Math.min(1, value));

export default function AddaLovePoster() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !('IntersectionObserver' in window)) return;

    /* ---- Entrance: each part animates once, when it scrolls into view ---- */
    section.classList.add('al--ready');
    const entrance = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-in');
          entrance.unobserve(entry.target);
        }
      },
      { threshold: 0.12 }
    );
    section.querySelectorAll('[data-reveal]').forEach((part) => entrance.observe(part));

    /* ---- Loops only run while the section is on screen ---- */
    let live = false;
    let frame = 0;
    let last = 0;

    const layers = [...section.querySelectorAll('[data-depth]')].map((node) => ({
      node,
      depth: Number(node.dataset.depth),
    }));
    const light = section.querySelector('[data-cursor]');
    const goal = { x: 0, y: 0, lx: 0, ly: 0 };
    const now = { x: 0, y: 0, lx: 0, ly: 0 };

    function move() {
      if (!frame && live) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    }

    function draw(time) {
      frame = 0;
      const ease = 1 - Math.exp(-Math.min(time - last, 50) / 130);
      last = time;
      let rest = true;
      for (const key in goal) {
        now[key] += (goal[key] - now[key]) * ease;
        if (Math.abs(goal[key] - now[key]) > (key.length > 1 ? 0.5 : 0.002)) {
          rest = false;
        }
      }
      for (const { node, depth } of layers) {
        node.style.transform = `translate3d(${(now.x * depth * DEPTH.x).toFixed(2)}px, ${(
          now.y *
          Math.abs(depth) *
          DEPTH.y
        ).toFixed(2)}px, 0)`;
      }
      if (light) {
        light.style.transform = `translate3d(${now.lx.toFixed(1)}px, ${now.ly.toFixed(1)}px, 0)`;
      }
      if (!rest && live) frame = requestAnimationFrame(draw);
    }

    const liveObserver = new IntersectionObserver(([entry]) => {
      live = entry.isIntersecting;
      section.classList.toggle('is-live', live);
      if (live) move();
    });
    liveObserver.observe(section);

    /* ---- Floating particles ---- */
    const dust = section.querySelector('[data-dust]');
    const amount = section.clientWidth < 700 ? DUST.phone : DUST.desktop;
    if (dust) {
      dust.innerHTML = '';
      for (let i = 0; i < amount; i++) {
        const dot = document.createElement('i');
        dot.className = 'al-dust';
        const time = random(11, 20);
        dot.style.cssText = `--x:${random(2, 98)}%;--y:${random(20, 98)}%;--size:${random(
          1.5,
          3.5
        )}px;--c:${pick(COLOURS)};--t:${time}s;--d:${-random(0, time)}s;--dx:${random(
          -40,
          40
        )}px`;
        dust.append(dot);
      }
    }

    /* ---- Depth: layers drift with the mouse or finger ---- */
    function follow(event) {
      const box = section.getBoundingClientRect();
      goal.x = clamp(((event.clientX - box.left) / box.width) * 2 - 1);
      goal.y = clamp((event.clientY / window.innerHeight) * 2 - 1);
      goal.lx = event.clientX - box.left;
      goal.ly = event.clientY - box.top;
      section.classList.add('is-pointing');
      move();
    }

    function release() {
      goal.x = goal.y = 0;
      section.classList.remove('is-pointing');
      move();
    }

    /* ---- A tap releases a few small hearts ---- */
    function hearts(event) {
      const box = section.getBoundingClientRect();
      for (let i = 0; i < 5; i++) {
        const heart = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        heart.setAttribute('viewBox', '0 0 100 100');
        heart.setAttribute('class', 'al-tap');
        heart.setAttribute('aria-hidden', 'true');
        heart.innerHTML = '<use href="#al-heart"/>';
        heart.style.cssText = `--x:${event.clientX - box.left}px;--y:${
          event.clientY - box.top
        }px;--size:${random(12, 22)}px;--c:${pick(COLOURS)};--dx:${random(-60, 60)}px;--dy:${random(
          -110,
          -45
        )}px;--r:${random(-40, 40)}deg`;
        heart.addEventListener('animationend', () => heart.remove());
        section.append(heart);
      }
    }

    const passive = { passive: true };
    section.addEventListener('pointermove', follow, passive);
    section.addEventListener('pointerdown', follow, passive);
    section.addEventListener('click', hearts, passive);
    section.addEventListener('pointerleave', release, passive);
    section.addEventListener('pointercancel', release, passive);

    return () => {
      entrance.disconnect();
      liveObserver.disconnect();
      if (frame) cancelAnimationFrame(frame);
      if (dust) dust.innerHTML = '';
      section.removeEventListener('pointermove', follow);
      section.removeEventListener('pointerdown', follow);
      section.removeEventListener('click', hearts);
      section.removeEventListener('pointerleave', release);
      section.removeEventListener('pointercancel', release);
    };
  }, []);

  return (
    <section className="al" data-addalove ref={sectionRef} aria-labelledby="al-title">
      {/* Shared shapes and colours */}
      <svg className="al-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <path
            id="al-heart"
            d="M50 92C20 68 4 50 4 30 4 15 15 5 28 5 38 5 46 10 50 19 54 10 62 5 72 5 85 5 96 15 96 30 96 50 80 68 50 92Z"
          />
          <path
            id="al-star"
            d="M50 0C52 36 64 48 100 50 64 52 52 64 50 100 48 64 36 52 0 50 36 48 48 36 50 0Z"
          />
          <linearGradient id="al-blue" gradientUnits="userSpaceOnUse" x1="0" y1="785" x2="0" y2="1222">
            <stop offset="0" stopColor="#1fa2ff" />
            <stop offset="0.55" stopColor="#2b7bff" />
            <stop offset="0.68" stopColor="#a45bff" />
            <stop offset="1" stopColor="#ff8bff" />
          </linearGradient>
          <linearGradient id="al-magenta" gradientUnits="userSpaceOnUse" x1="0" y1="785" x2="0" y2="1222">
            <stop offset="0" stopColor="#ff2f9a" />
            <stop offset="1" stopColor="#ff3fb4" />
          </linearGradient>
          <linearGradient id="al-pink" gradientUnits="userSpaceOnUse" x1="0" y1="785" x2="0" y2="1222">
            <stop offset="0" stopColor="#ff3fc8" />
            <stop offset="1" stopColor="#ff5fd6" />
          </linearGradient>
          <linearGradient id="al-violet" gradientUnits="userSpaceOnUse" x1="0" y1="785" x2="0" y2="1222">
            <stop offset="0" stopColor="#c13bff" />
            <stop offset="1" stopColor="#7a3bff" />
          </linearGradient>
          <linearGradient id="al-cyan" gradientUnits="userSpaceOnUse" x1="0" y1="785" x2="0" y2="1222">
            <stop offset="0" stopColor="#19d3ff" />
            <stop offset="0.3" stopColor="#29b6ff" />
            <stop offset="0.41" stopColor="#e9fbff" />
            <stop offset="0.5" stopColor="#ffd84a" />
            <stop offset="0.78" stopColor="#ffb72e" />
            <stop offset="0.86" stopColor="#29a9ff" />
            <stop offset="1" stopColor="#1f8bff" />
          </linearGradient>
          <linearGradient id="al-yellow" gradientUnits="userSpaceOnUse" x1="0" y1="785" x2="0" y2="1222">
            <stop offset="0" stopColor="#ffe23d" />
            <stop offset="0.45" stopColor="#ffc42e" />
            <stop offset="0.8" stopColor="#ffe04a" />
            <stop offset="1" stopColor="#ff9d2e" />
          </linearGradient>
          <linearGradient id="al-heart-right" x2="0" y2="1">
            <stop stopColor="#ffc4fb" />
            <stop offset="1" stopColor="#f95cf0" />
          </linearGradient>
          <linearGradient id="al-heart-left" x2="0" y2="1">
            <stop stopColor="#d3b6ff" />
            <stop offset="1" stopColor="#7f4dff" />
          </linearGradient>
          <linearGradient id="al-icon-shield" x2="0" y2="1">
            <stop stopColor="#ff7af0" />
            <stop offset="1" stopColor="#8a35e8" />
          </linearGradient>
          <linearGradient id="al-icon-user" x2="0" y2="1">
            <stop stopColor="#2fb4ff" />
            <stop offset="1" stopColor="#2a55e8" />
          </linearGradient>
          <linearGradient id="al-icon-chat" x2="0" y2="1">
            <stop stopColor="#ff6f9c" />
            <stop offset="1" stopColor="#e81d64" />
          </linearGradient>
          <linearGradient id="al-icon-lock" x2="0" y2="1">
            <stop stopColor="#8d6bff" />
            <stop offset="1" stopColor="#4a2fd6" />
          </linearGradient>
        </defs>
      </svg>

      {/* Background */}
      <div className="al-bg" aria-hidden="true">
        <div className="al-bg__light al-bg__light--pink"></div>
        <div className="al-bg__light al-bg__light--blue"></div>
        <div className="al-bg__stars"></div>
        <div className="al-bg__stars al-bg__stars--two"></div>
        <div className="al-bg__dust" data-dust></div>
        <div className="al-bg__cursor" data-cursor></div>
      </div>

      <div className="al-inner">
        {/* Large stars, at their places in the poster */}
        <div className="al-stars" data-depth="0.35" aria-hidden="true">
          <svg viewBox="0 0 100 100" style={{ '--x': '77.9%', '--y': '4.8%', '--size': 36, '--c': '#ff8df0', '--d': '0.00s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '8.2%', '--y': '11.6%', '--size': 52, '--c': '#b7a6ff', '--d': '0.73s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '12.3%', '--y': '7.2%', '--size': 28, '--c': '#ff86d8', '--d': '1.46s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '15.4%', '--y': '4.5%', '--size': 10, '--c': '#ff9fe6', '--d': '2.19s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '75.7%', '--y': '9.5%', '--size': 10, '--c': '#ffa6f2', '--d': '2.92s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '92.6%', '--y': '18.4%', '--size': 32, '--c': '#a08bff', '--d': '3.65s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '89.9%', '--y': '24.3%', '--size': 9, '--c': '#c9b8ff', '--d': '0.38s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '92.5%', '--y': '31.8%', '--size': 22, '--c': '#b3a6ff', '--d': '1.11s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '19.6%', '--y': '32%', '--size': 12, '--c': '#d7ccff', '--d': '1.84s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '9.1%', '--y': '35%', '--size': 24, '--c': '#e59bff', '--d': '2.57s' }}><use href="#al-star" /></svg>
          <svg viewBox="0 0 100 100" style={{ '--x': '9.5%', '--y': '16.7%', '--size': 8, '--c': '#c98bff', '--d': '3.30s' }}><use href="#al-star" /></svg>
        </div>

        {/* Chat bubbles */}
        <div className="al-bubble al-bubble--left" data-depth="0.9" aria-hidden="true">
          <div className="al-bubble__float">
            <svg viewBox="40 308 135 130">
              <path className="al-bubble__glow" d="M119 322C132 318.5 144 325 148 338L157 372C160 387 152 398 139 401.5L131 404 129 423Q128.5 426.5 125 425L104 410.5 91 413.5C78 416.5 67 410 64 398L54.5 362C52 350 58 339 70 335Z" />
              <path className="al-bubble__line" d="M119 322C132 318.5 144 325 148 338L157 372C160 387 152 398 139 401.5L131 404 129 423Q128.5 426.5 125 425L104 410.5 91 413.5C78 416.5 67 410 64 398L54.5 362C52 350 58 339 70 335Z" />
              <path className="al-bubble__run" pathLength="100" d="M119 322C132 318.5 144 325 148 338L157 372C160 387 152 398 139 401.5L131 404 129 423Q128.5 426.5 125 425L104 410.5 91 413.5C78 416.5 67 410 64 398L54.5 362C52 350 58 339 70 335Z" />
              <g transform="translate(105.5 369) rotate(-15) scale(0.41) translate(-50 -48)">
                <use className="al-bubble__heart" href="#al-heart" fill="url(#al-heart-left)" />
              </g>
            </svg>
            <span className="al-bubble__message"><i></i><i></i><i></i></span>
          </div>
        </div>
        <div className="al-bubble al-bubble--right" data-depth="1.1" aria-hidden="true">
          <div className="al-bubble__float">
            <svg viewBox="825 90 150 142">
              <path className="al-bubble__glow" d="M886 104L943 122.5C957 127 965 141 961.5 155L950 195C944 211 931 216.5 916 213L897 207.5 872 221Q867.5 223 868 218L869.5 197 852 190.5C840 185 836.5 171 840 159L854 122C859 107 872 100.5 886 104Z" />
              <path className="al-bubble__line" d="M886 104L943 122.5C957 127 965 141 961.5 155L950 195C944 211 931 216.5 916 213L897 207.5 872 221Q867.5 223 868 218L869.5 197 852 190.5C840 185 836.5 171 840 159L854 122C859 107 872 100.5 886 104Z" />
              <path className="al-bubble__run" pathLength="100" d="M886 104L943 122.5C957 127 965 141 961.5 155L950 195C944 211 931 216.5 916 213L897 207.5 872 221Q867.5 223 868 218L869.5 197 852 190.5C840 185 836.5 171 840 159L854 122C859 107 872 100.5 886 104Z" />
              <g transform="translate(902.5 158) rotate(18) scale(0.47) translate(-50 -48)">
                <use className="al-bubble__heart" href="#al-heart" fill="url(#al-heart-right)" />
              </g>
            </svg>
            <span className="al-bubble__message"><i></i><i></i><i></i></span>
          </div>
        </div>

        {/* Logo */}
        <header className="al-brand" data-depth="0.25">
          <div className="al-logo" data-reveal style={{ '--d': '.1s' }}>
            <img className="al-logo__glow" src={logoImg} alt="" width="756" height="196" />
            <img className="al-logo__img" src={logoImg} alt="AddaLove" width="756" height="196" />
            <svg className="al-logo__shine" viewBox="0 0 756 196" aria-hidden="true">
              <defs>
                <mask id="al-logo-mask" style={{ maskType: 'alpha' }}>
                  <image href={logoImg} width="756" height="196" />
                </mask>
                <linearGradient id="al-shine">
                  <stop stopColor="#fff" stopOpacity="0" />
                  <stop offset=".5" stopColor="#fff" stopOpacity=".85" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g mask="url(#al-logo-mask)">
                <rect className="al-logo__beam" x="-220" y="-40" width="150" height="280" fill="url(#al-shine)" />
              </g>
            </svg>
          </div>
          <p className="al-tagline" data-reveal style={{ '--d': '.55s' }}>
            <span>Where Voices Connect</span>
          </p>
        </header>

        {/* Headline */}
        <h2 className="al-title" id="al-title" data-depth="0.18">
          <span className="al-title__line">
            <span className="al-word al-word--pink" data-text="Your" data-reveal style={{ '--d': '0.6s' }}>
              <span className="al-word__ink">Your</span>
            </span>{' '}
            <span className="al-word al-word--pink" data-text="mood." data-reveal style={{ '--d': '0.78s' }}>
              <span className="al-word__ink">mood.</span>
            </span>
          </span>
          <span className="al-title__line">
            <span className="al-word al-word--violet" data-text="Your" data-reveal style={{ '--d': '0.96s' }}>
              <span className="al-word__ink">Your</span>
            </span>{' '}
            <span className="al-word al-word--violet" data-text="match" data-reveal style={{ '--d': '1.14s' }}>
              <span className="al-word__ink">match</span>
            </span>
            <span className="al-title__dot" data-reveal style={{ '--d': '1.5s' }}>
              <span className="al-sr">.</span>
              <svg className="al-heart" viewBox="0 0 100 100" aria-hidden="true">
                <use href="#al-heart" />
              </svg>
            </span>
          </span>
        </h2>

        {/* Subtitle */}
        <p className="al-subtitle">
          <span className="al-subtitle__line" data-reveal style={{ '--d': '1.4s' }}>
            Talk to someone
          </span>
          <span className="al-subtitle__line" data-reveal style={{ '--d': '1.55s' }}>
            who{' '}
            <strong className="al-gold" data-text="understands.">
              <span>understands.</span>
            </strong>
          </span>
        </p>

        {/* Moods */}
        <ul className="al-emojis" data-depth="0.5">
          <li className="al-emoji al-emoji--happy" data-reveal style={{ '--d': '1.7s' }}>
            <div className="al-emoji__face">
              <img className="al-emoji__base" src={emojiHappyImg} alt="" width="296" height="296" decoding="async" />
              <img className="al-happy__smiling" src={emojiHappyEyesImg} alt="" width="296" height="296" decoding="async" />
              <svg className="al-happy__open" viewBox="140 579 148 148" aria-hidden="true">
                <g fill="#3a1b05">
                  <ellipse cx="189.5" cy="638" rx="8.5" ry="11" />
                  <ellipse cx="238.5" cy="638" rx="8.5" ry="11" />
                </g>
                <g fill="#fff">
                  <circle cx="192.5" cy="633.5" r="3" />
                  <circle cx="241.5" cy="633.5" r="3" />
                </g>
              </svg>
            </div>
            <span className="al-emoji__label">Happy</span>
          </li>
          <li className="al-emoji al-emoji--sad" data-reveal style={{ '--d': '1.82s' }}>
            <div className="al-emoji__face">
              <img className="al-emoji__base" src={emojiSadImg} alt="" width="296" height="296" decoding="async" />
              <img className="al-tear al-tear--left" src={tearLeftImg} alt="" width="296" height="296" decoding="async" />
              <img className="al-tear al-tear--right" src={tearRightImg} alt="" width="296" height="296" decoding="async" />
            </div>
            <span className="al-emoji__label">Sad</span>
          </li>
          <li className="al-emoji al-emoji--chill" data-reveal style={{ '--d': '1.94s' }}>
            <div className="al-emoji__face">
              <img className="al-emoji__base" src={emojiChillImg} alt="" width="296" height="296" decoding="async" />
              <svg className="al-chill__shine" viewBox="537 579 148 148" aria-hidden="true">
                <defs>
                  <clipPath id="al-lenses">
                    <path d="M558 628Q559 623.5 565 623.5H594Q601 624 600.5 631 599 650 592 656 586 659.5 575 659 564 658.5 561 650 558 640 558 628ZM664 628Q663 623.5 657 623.5H628Q621 624 621.5 631 623 650 630 656 636 659.5 647 659 658 658.5 661 650 664 640 664 628Z" />
                  </clipPath>
                </defs>
                <g clipPath="url(#al-lenses)">
                  <path className="al-chill__beam" d="M520 615H534L518 665H504ZM540 615H545L529 665H524Z" fill="#fff" />
                </g>
              </svg>
            </div>
            <span className="al-emoji__label">Chill</span>
          </li>
          <li className="al-emoji al-emoji--loved" data-reveal style={{ '--d': '2.06s' }}>
            <div className="al-emoji__face">
              <img className="al-emoji__base" src={emojiLovedImg} alt="" width="296" height="296" decoding="async" />
              <img className="al-loved__eye al-loved__eye--left" src={heartEyeLeftImg} alt="" width="296" height="296" decoding="async" />
              <img className="al-loved__eye al-loved__eye--right" src={heartEyeRightImg} alt="" width="296" height="296" decoding="async" />
              <span className="al-loved__hearts" aria-hidden="true">
                <svg className="al-heart" viewBox="0 0 100 100" aria-hidden="true"><use href="#al-heart" /></svg>
                <svg className="al-heart" viewBox="0 0 100 100" aria-hidden="true"><use href="#al-heart" /></svg>
                <svg className="al-heart" viewBox="0 0 100 100" aria-hidden="true"><use href="#al-heart" /></svg>
              </span>
            </div>
            <span className="al-emoji__label">Loved</span>
          </li>
        </ul>

        {/* The two people and the light between them */}
        <div className="al-scene">
          <div className="al-trails" data-depth="0.3" aria-hidden="true">
            <div className="al-trails__reveal" data-reveal style={{ '--d': '.5s' }}>
              <svg className="al-trails__glow" viewBox="370 770 290 470" preserveAspectRatio="none">
                <path className="al-trail" pathLength="100" stroke="url(#al-blue)" d="M417 786C425 820 465 838 500 849 545 862 600 890 622 935 640 970 628 1010 600 1035 590 1043 580 1047 570 1050 540 1060 510 1076 490 1088 460 1104 445 1122 437 1145" strokeWidth="9.2" />
                <path className="al-trail" pathLength="100" stroke="url(#al-magenta)" d="M634 787C635 830 610 852 590 864 570 876 550 884 535 893 518 904 512 912 511 930 509 950 510 980 518 1002" strokeWidth="8.3" />
                <path className="al-trail" pathLength="100" stroke="url(#al-pink)" d="M397 784C402 815 430 835 455 843 490 856 520 873 540 887 575 910 603 945 603 980 603 1000 597 1008 590 1016" strokeWidth="10.0" />
                <path className="al-trail" pathLength="100" stroke="url(#al-violet)" d="M511 932C530 965 545 985 555 998 566 1015 567 1025 565 1040" strokeWidth="5.0" />
                <path className="al-trail" pathLength="100" stroke="url(#al-cyan)" d="M437 785C442 812 470 835 500 849 525 861 550 868 575 881 605 897 622 925 622 953 622 985 602 1003 585 1020 560 1042 540 1062 520 1083 500 1105 485 1125 478 1142 473 1155 470 1165 469 1180" strokeWidth="12.5" />
                <path className="al-trail" pathLength="100" stroke="url(#al-yellow)" d="M611 786C612 812 598 826 580 840 560 856 545 868 532 884 515 904 496 925 496 955 496 985 515 1003 535 1018 548 1028 556 1034 563 1042 575 1055 584 1068 584 1085 584 1112 570 1128 550 1145 530 1162 496 1188 484 1222" strokeWidth="12.5" />
              </svg>
              <svg className="al-trails__lines" viewBox="370 770 290 470" preserveAspectRatio="none">
                <path className="al-trail" pathLength="100" stroke="url(#al-blue)" d="M417 786C425 820 465 838 500 849 545 862 600 890 622 935 640 970 628 1010 600 1035 590 1043 580 1047 570 1050 540 1060 510 1076 490 1088 460 1104 445 1122 437 1145" strokeWidth="2.9" />
                <path className="al-trail" pathLength="100" stroke="url(#al-magenta)" d="M634 787C635 830 610 852 590 864 570 876 550 884 535 893 518 904 512 912 511 930 509 950 510 980 518 1002" strokeWidth="2.6" />
                <path className="al-trail" pathLength="100" stroke="url(#al-pink)" d="M397 784C402 815 430 835 455 843 490 856 520 873 540 887 575 910 603 945 603 980 603 1000 597 1008 590 1016" strokeWidth="3.1" />
                <path className="al-trail" pathLength="100" stroke="url(#al-violet)" d="M511 932C530 965 545 985 555 998 566 1015 567 1025 565 1040" strokeWidth="1.6" />
                <path className="al-trail" pathLength="100" stroke="url(#al-cyan)" d="M437 785C442 812 470 835 500 849 525 861 550 868 575 881 605 897 622 925 622 953 622 985 602 1003 585 1020 560 1042 540 1062 520 1083 500 1105 485 1125 478 1142 473 1155 470 1165 469 1180" strokeWidth="3.9" />
                <path className="al-trail" pathLength="100" stroke="url(#al-yellow)" d="M611 786C612 812 598 826 580 840 560 856 545 868 532 884 515 904 496 925 496 955 496 985 515 1003 535 1018 548 1028 556 1034 563 1042 575 1055 584 1068 584 1085 584 1112 570 1128 550 1145 530 1162 496 1188 484 1222" strokeWidth="3.9" />
                <path className="al-flow" pathLength="100" stroke="url(#al-blue)" d="M417 786C425 820 465 838 500 849 545 862 600 890 622 935 640 970 628 1010 600 1035 590 1043 580 1047 570 1050 540 1060 510 1076 490 1088 460 1104 445 1122 437 1145" style={{ '--w': 2.2, '--t': '5.2s', '--d': '0s' }} />
                <path className="al-flow" pathLength="100" stroke="url(#al-magenta)" d="M634 787C635 830 610 852 590 864 570 876 550 884 535 893 518 904 512 912 511 930 509 950 510 980 518 1002" style={{ '--w': 2, '--t': '4.4s', '--d': '-0.9s' }} />
                <path className="al-flow" pathLength="100" stroke="url(#al-pink)" d="M397 784C402 815 430 835 455 843 490 856 520 873 540 887 575 910 603 945 603 980 603 1000 597 1008 590 1016" style={{ '--w': 2.4, '--t': '4.8s', '--d': '-1.8s' }} />
                <path className="al-flow" pathLength="100" stroke="url(#al-violet)" d="M511 932C530 965 545 985 555 998 566 1015 567 1025 565 1040" style={{ '--w': 1.2, '--t': '3.8s', '--d': '-2.7s' }} />
                <path className="al-flow" pathLength="100" stroke="url(#al-cyan)" d="M437 785C442 812 470 835 500 849 525 861 550 868 575 881 605 897 622 925 622 953 622 985 602 1003 585 1020 560 1042 540 1062 520 1083 500 1105 485 1125 478 1142 473 1155 470 1165 469 1180" style={{ '--w': 3, '--t': '5.6s', '--d': '-3.6s' }} />
                <path className="al-flow" pathLength="100" stroke="url(#al-yellow)" d="M611 786C612 812 598 826 580 840 560 856 545 868 532 884 515 904 496 925 496 955 496 985 515 1003 535 1018 548 1028 556 1034 563 1042 575 1055 584 1068 584 1085 584 1112 570 1128 550 1145 530 1162 496 1188 484 1222" style={{ '--w': 3, '--t': '6.2s', '--d': '-4.5s' }} />
                <path className="al-spark" pathLength="100" stroke="url(#al-blue)" d="M417 786C425 820 465 838 500 849 545 862 600 890 622 935 640 970 628 1010 600 1035 590 1043 580 1047 570 1050 540 1060 510 1076 490 1088 460 1104 445 1122 437 1145" style={{ '--w': 4.8, '--t': '7s', '--d': '0s' }} />
                <path className="al-spark" pathLength="100" stroke="url(#al-magenta)" d="M634 787C635 830 610 852 590 864 570 876 550 884 535 893 518 904 512 912 511 930 509 950 510 980 518 1002" style={{ '--w': 4.6, '--t': '5.5s', '--d': '-1.3s' }} />
                <path className="al-spark" pathLength="100" stroke="url(#al-pink)" d="M397 784C402 815 430 835 455 843 490 856 520 873 540 887 575 910 603 945 603 980 603 1000 597 1008 590 1016" style={{ '--w': 5.0, '--t': '6.3s', '--d': '-2.6s' }} />
                <path className="al-spark" pathLength="100" stroke="url(#al-violet)" d="M511 932C530 965 545 985 555 998 566 1015 567 1025 565 1040" style={{ '--w': 3.7, '--t': '4.6s', '--d': '-3.9000000000000004s' }} />
                <path className="al-spark" pathLength="100" stroke="url(#al-cyan)" d="M437 785C442 812 470 835 500 849 525 861 550 868 575 881 605 897 622 925 622 953 622 985 602 1003 585 1020 560 1042 540 1062 520 1083 500 1105 485 1125 478 1142 473 1155 470 1165 469 1180" style={{ '--w': 5.7, '--t': '7.6s', '--d': '-5.2s' }} />
                <path className="al-spark" pathLength="100" stroke="url(#al-yellow)" d="M611 786C612 812 598 826 580 840 560 856 545 868 532 884 515 904 496 925 496 955 496 985 515 1003 535 1018 548 1028 556 1034 563 1042 575 1055 584 1068 584 1085 584 1112 570 1128 550 1145 530 1162 496 1188 484 1222" style={{ '--w': 5.7, '--t': '8.2s', '--d': '-6.5s' }} />
                <g className="al-motes">
                  <circle cx="513" cy="829" r="1.7" fill="#b98bff" style={{ '--d': '0s' }} />
                  <circle cx="537" cy="843" r="1.7" fill="#26c9ff" style={{ '--d': '-0.61s' }} />
                  <circle cx="481" cy="892" r="1.7" fill="#8f6bff" style={{ '--d': '-1.22s' }} />
                  <circle cx="545" cy="919" r="1.7" fill="#2f8fff" style={{ '--d': '-1.83s' }} />
                  <circle cx="559" cy="932" r="1.7" fill="#46b4ff" style={{ '--d': '-2.44s' }} />
                  <circle cx="533" cy="934" r="1.7" fill="#c13bff" style={{ '--d': '-3.05s' }} />
                  <circle cx="548" cy="987" r="1.7" fill="#ff9bff" style={{ '--d': '-3.66s' }} />
                  <circle cx="561" cy="1005" r="1.7" fill="#a9c4ff" style={{ '--d': '-0.27s' }} />
                  <circle cx="442" cy="1101" r="1.7" fill="#ff8bff" style={{ '--d': '-0.88s' }} />
                  <circle cx="521" cy="1134" r="1.7" fill="#d15bff" style={{ '--d': '-1.49s' }} />
                  <circle cx="539" cy="1123" r="1.7" fill="#e04bff" style={{ '--d': '-2.1s' }} />
                  <circle cx="518" cy="1210" r="1.7" fill="#ff4b9a" style={{ '--d': '-2.71s' }} />
                  <circle cx="606" cy="1031" r="1.7" fill="#38c8ff" style={{ '--d': '-3.32s' }} />
                  <circle cx="588" cy="865" r="1.7" fill="#ff5b8a" style={{ '--d': '-3.93s' }} />
                </g>
              </svg>
            </div>
          </div>
          <div className="al-person al-person--man" data-depth="0.7">
            <div className="al-person__in" data-reveal style={{ '--d': '.2s' }}>
              <div className="al-person__glow"></div>
              <img
                src={manImg}
                alt="Smiling man in a white T-shirt looking at the woman opposite"
                width="530"
                height="554"
                decoding="async"
              />
            </div>
          </div>
          <div className="al-person al-person--woman" data-depth="-0.7">
            <div className="al-person__in" data-reveal style={{ '--d': '.35s' }}>
              <div className="al-person__glow"></div>
              <img
                src={womanImg}
                alt="Smiling woman in a cream cardigan looking back at the man"
                width="472"
                height="518"
                decoding="async"
              />
            </div>
          </div>
        </div>

        {/* Trust badges */}
        <div className="al-panel" data-reveal>
          <ul className="al-badges">
            <li className="al-badge al-badge--safe" data-reveal style={{ '--d': '0.15s' }}>
              <svg className="al-badge__icon" viewBox="0 0 60 60" aria-hidden="true">
                <path
                  d="M30 3C37 9 45 11 53 11V30C53 44 43 53 30 58 17 53 7 44 7 30V11C15 11 23 9 30 3Z"
                  fill="none"
                  stroke="url(#al-icon-shield)"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path d="M20 31L27 38 41 24" fill="none" stroke="#ff7af0" strokeWidth="4.5" />
              </svg>
              <span>
                Safe &amp;
                <br />
                Trusted
              </span>
            </li>
            <li className="al-badge al-badge--verified" data-reveal style={{ '--d': '0.3s' }}>
              <svg className="al-badge__icon" viewBox="0 0 60 60" aria-hidden="true">
                <g fill="url(#al-icon-user)">
                  <circle cx="28" cy="16" r="14" />
                  <path d="M4 53C4 41 13 34 24 34H32C36 34 38 35 41 36 33 41 32 50 36 58H8Q4 58 4 53Z" />
                </g>
                <circle cx="46" cy="47" r="11" fill="#1c47b8" />
                <path d="M41 47.5L45 51 51 43" fill="none" stroke="#fff" strokeWidth="2.5" />
              </svg>
              <span>
                Verified
                <br />
                Profiles
              </span>
            </li>
            <li className="al-badge al-badge--real" data-reveal style={{ '--d': '0.45s' }}>
              <svg className="al-badge__icon" viewBox="0 0 60 60" aria-hidden="true">
                <path
                  d="M30 2C46 2 57 13 57 28 57 35 54 41 51 45L57 57C50 58 45 56 41 53 34 56 26 56 19 53 15 56 10 58 3 57L9 45C6 41 3 35 3 28 3 13 14 2 30 2Z"
                  fill="url(#al-icon-chat)"
                />
                <path d="M20 24H40M20 36H40" stroke="#2a0424" strokeWidth="6" strokeLinecap="round" />
              </svg>
              <span>
                Real
                <br />
                Conversations
              </span>
            </li>
            <li className="al-badge al-badge--privacy" data-reveal style={{ '--d': '0.6s' }}>
              <svg className="al-badge__icon" viewBox="0 0 60 60" aria-hidden="true">
                <path
                  d="M17 26V17C17 8 23 4 30 4S43 8 43 17V26"
                  fill="none"
                  stroke="url(#al-icon-lock)"
                  strokeWidth="5.5"
                />
                <rect x="7" y="24" width="46" height="34" rx="6" fill="url(#al-icon-lock)" />
                <circle cx="30" cy="38" r="5" fill="#0d0330" />
                <path d="M28 40H32L33 49H27Z" fill="#0d0330" />
              </svg>
              <span>
                Privacy
                <br />
                Protected
              </span>
            </li>
          </ul>
        </div>

        {/* Closing line */}
        <div className="al-closing" data-reveal style={{ '--d': '.3s' }}>
          <svg className="al-heart al-heart--violet" viewBox="0 0 100 100" aria-hidden="true">
            <use href="#al-heart" />
          </svg>
          <p>
            <span className="al-flowtext al-flowtext--pink">Real</span> People.{' '}
            <span className="al-flowtext al-flowtext--blue">Real</span> Chats.{' '}
            <span className="al-flowtext al-flowtext--violet">Real Connections.</span>
          </p>
          <svg className="al-heart al-heart--red" viewBox="0 0 100 100" aria-hidden="true">
            <use href="#al-heart" />
          </svg>
        </div>
      </div>
    </section>
  );
}