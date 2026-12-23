/* A-000 Cover sheet. On tablet and desktop the cover sheet is held in place while the
   specification sheet slides over it (no added scroll length, so nothing is hijacked):
   it is pushed back and shaded, the name is pulled apart and the portrait drifts up.
   On phones the same pull-apart runs as the cover sheet scrolls away. */

/**
 * @param {{ stack: boolean }} c matched media conditions
 * @returns {null} everything here is reverted by the gsap.matchMedia context
 */
export function initHero(c) {
  const { gsap } = window;
  const hero = document.querySelector('.hero');
  if (!hero) return null;
  const q = gsap.utils.selector(hero);
  const spread = c.stack ? 0.12 : 0.07;
  const scrollTrigger = c.stack
    ? { trigger: hero, start: 'bottom bottom', end: '+=100%', pin: true, pinSpacing: false, scrub: 0.3, invalidateOnRefresh: true }
    : { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.3, invalidateOnRefresh: true };

  const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger });
  tl.to(q('.row--1 .row-move'), { x: () => -spread * window.innerWidth }, 0)
    .to(q('.row--2 .row-move'), { x: () => spread * window.innerWidth }, 0)
    .to(q('.figure-drift'), { yPercent: c.stack ? -10 : -6 }, 0)
    .to(q('.hero-meta, .scroll-cue, .bubbles, .sheet-frame'), { opacity: 0, duration: 0.6 }, 0);

  if (c.stack) {
    tl.to(q('.hero-stage'), { scale: 0.92, transformOrigin: '50% 30%' }, 0)
      .to(q('.hero-shade'), { opacity: 0.55 }, 0);
  }
  return null;
}
