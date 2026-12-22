'use client';

import { useEffect } from 'react';

const STAR = 'M8 0c.7 4.9 3.1 7.3 8 8-4.9.7-7.3 3.1-8 8-.7-4.9-3.1-7.3-8-8 4.9-.7 7.3-3.1 8-8Z';
const BAT = 'M24 6c1 2 3 2 4 0l1 4c5-7 12-9 19-7-4 3-5 6-5 10-4-2-7-1-9 3-2-2-4-2-5 0l-3 6-3-6c-1-2-3-2-5 0-2-4-5-5-9-3 0-4-1-7-5-10 7-2 14 0 19 7Z';
const CASTS = '.btn-spell, #pricing [aria-pressed], #pricing [role="tab"], .stepper, .choice';

function spawn(path: string, viewBox: string, color: string, width: number, className = 'w-fx') {
  const el = document.createElement('span');
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  el.style.width = `${width}px`;
  el.innerHTML = `<svg viewBox="${viewBox}"><path fill="${color}" d="${path}"/></svg>`;
  document.body.appendChild(el);
  return el;
}

function fly(el: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const animation = el.animate(frames, { fill: 'both', ...options });
  animation.onfinish = animation.oncancel = () => el.remove();
}

const token = (at: Element, name: string) => getComputedStyle(at).getPropertyValue(name).trim();
const at = (x: number, y: number, rest = '') => `translate(${x}px, ${y}px) translate(-50%, -50%) ${rest}`;

/** A handful of stars out of the pointer, or out of the middle of the button for keyboard users. */
function burst(target: Element, x: number, y: number) {
  const colors = [token(target, '--moon'), token(target, '--accent')];
  const count = 11;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const reach = 56 + Math.random() * 60;
    const dx = x + Math.cos(angle) * reach;
    const dy = y + Math.sin(angle) * reach;
    fly(
      spawn(STAR, '0 0 16 16', colors[i % 2], 16 + Math.random() * 18),
      [
        { transform: at(x, y, 'scale(.2)'), opacity: 1 },
        { transform: at(dx, dy, 'scale(1) rotate(60deg)'), opacity: 1, offset: 0.55, easing: 'ease-in' },
        { transform: at(dx, dy + 34, 'scale(.1) rotate(160deg)'), opacity: 0.6 },
      ],
      { duration: 620 + Math.random() * 260, easing: 'cubic-bezier(.15,.8,.3,1)' },
    );
  }
}

/** Night or day, the switch wakes the bats up. */
function bats(x: number, y: number) {
  for (let i = 0; i < 9; i += 1) {
    const side = -window.innerWidth * (0.25 + Math.random() * 0.75);
    const drop = window.innerHeight * (0.15 + Math.random() * 0.75);
    const size = 44 + Math.random() * 46;
    fly(
      spawn(BAT, '0 0 52 24', 'var(--accent)', size, 'w-fx w-bat'),
      [
        { transform: at(x, y, 'scale(.2)') },
        { transform: at(x + side * 0.35, y + drop * 0.75, 'scale(1) rotate(-14deg)'), offset: 0.4 },
        { transform: at(x + side, y + drop * 0.35, 'scale(1.1) rotate(10deg)'), offset: 0.75 },
        { transform: at(x + side * 1.5 - 120, -80, 'scale(.8) rotate(-8deg)') },
      ],
      { duration: 1900 + Math.random() * 1100, delay: i * 55, easing: 'ease-in-out' },
    );
  }
}

/**
 * The site's small spells. Mount once (SiteShell).
 * - `[data-spell]` props run only while on screen, and wait for their entrance if they start below it
 * - stars on order and price buttons, bats on the theme switch, star dust behind a mouse in the hero
 * Skipped entirely for `prefers-reduced-motion`.
 */
export function useWitchery() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const props = Array.from(document.querySelectorAll('[data-spell]'));
    const live = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target, isIntersecting }) => {
          target.toggleAttribute('data-spell-off', !isIntersecting);
          if (isIntersecting) target.removeAttribute('data-spell-wait');
        }),
      { threshold: 0.15 },
    );
    props.forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight) el.setAttribute('data-spell-wait', '');
      live.observe(el);
    });

    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const button = target?.closest(`${CASTS}, [data-theme-toggle]`);
      if (!button) return;
      const box = button.getBoundingClientRect();
      const x = event.detail ? event.clientX : box.left + box.width / 2;
      const y = event.detail ? event.clientY : box.top + box.height / 2;
      if (button.matches('[data-theme-toggle]')) bats(x, y);
      else burst(button, x, y);
    };
    // Capture: the theme toggle swaps its icon while handling the click, which detaches the target.
    document.addEventListener('click', onClick, true);

    const hero = document.getElementById('top');
    let last = { x: -99, y: -99 };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || Math.hypot(event.clientX - last.x, event.clientY - last.y) < 34) return;
      last = { x: event.clientX, y: event.clientY };
      const { x, y } = last;
      fly(
        spawn(STAR, '0 0 16 16', token(hero!, Math.random() > 0.5 ? '--moon' : '--accent'), 10 + Math.random() * 12),
        [
          { transform: at(x, y, 'scale(1)'), opacity: 1 },
          { transform: at(x + (Math.random() - 0.5) * 40, y + 50 + Math.random() * 30, 'scale(.1) rotate(120deg)'), opacity: 0.5 },
        ],
        { duration: 850, easing: 'ease-out' },
      );
    };
    hero?.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      live.disconnect();
      document.removeEventListener('click', onClick, true);
      hero?.removeEventListener('pointermove', onMove);
    };
  }, []);
}
