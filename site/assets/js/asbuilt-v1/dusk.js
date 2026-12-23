/* Blue hour, between the work and the contact sheet: the sun sinks behind the skyline
   and the city's windows light in a fixed, seeded order as you scroll. The header
   switches to its night tone (spy.js) as the band passes under it. */
import { LIT_SHARE } from './tower.js';

/** @returns {(() => void)|null} restores the finished (lit) skyline */
export function initDusk() {
  const { gsap } = window;
  const band = document.querySelector('.dusk');
  if (!band) return null;
  const sun = band.querySelector('.sun');
  const windows = Array.from(band.querySelectorAll('.s-window'))
    .sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
  const finalLit = Math.round(windows.length * LIT_SHARE);
  let lit = -1;
  const light = (progress) => {
    const share = Math.min(1, Math.max(0, (progress - 0.25) / 0.6));
    const count = Math.round(share * finalLit);
    if (count === lit) return;
    lit = count;
    windows.forEach((node, i) => node.classList.toggle('is-lit', i < count));
  };

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: band,
      start: 'top 85%',
      end: 'bottom 30%',
      scrub: 0.4,
      onUpdate: (self) => light(self.progress),
      onRefresh: (self) => light(self.progress),
    },
  });
  if (sun) tl.fromTo(sun, { yPercent: -240, scale: 1.1 }, { yPercent: 150, scale: 1 }, 0);
  light(0);
  return () => windows.forEach((node, i) => node.classList.toggle('is-lit', i < finalLit));
}
