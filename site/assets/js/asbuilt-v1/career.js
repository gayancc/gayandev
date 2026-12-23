/* A-301 Elevation.
   Desktop: while the note holds still beside it (CSS sticky, no pinning), the tower is
   built from the ground up as you scroll: ground line, then each floor in turn (walls,
   windows, slab, level datum), the hoist car riding up with the work, then the dashed
   roof and the crane. Each floor takes as much scroll as it is tall, and the lift readout
   counts the years. After that, the floor list drives the car (see tower.js).
   Tablet and phone: the list itself is the building; each floor is raised on entry. */
import { setReadout, holdReadout } from './tower.js';

/* SVG origins go in the from-values as well: changing an SVG element's origin mid-tween
   makes GSAP compensate with x/y (smoothOrigin), which would leave the parts offset. */
const RISE = '50% 100%';
const MID = '50% 50%';

function addFloor(gsap, tl, floor, at, duration) {
  const q = gsap.utils.selector(floor);
  const windows = q('.t-window');
  tl.fromTo(q('.t-walls, .t-hl'), { scaleY: 0, transformOrigin: RISE }, { scaleY: 1, transformOrigin: RISE, duration }, at)
    .fromTo(windows, { opacity: 0 }, {
      opacity: 1,
      duration: 0.12,
      stagger: (duration * 0.7) / Math.max(1, windows.length),
    }, at + duration * 0.15)
    .fromTo(q('.t-slab'), { scaleX: 0, transformOrigin: MID }, { scaleX: 1, transformOrigin: MID, duration: 0.25, ease: 'power2.out' }, at + duration - 0.1)
    .fromTo(q('.t-marker-g'), { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.3, ease: 'power2.out' }, at + 0.05);
}

function initBuild() {
  const { gsap, ScrollTrigger } = window;
  const svg = document.querySelector('.tower');
  const runway = document.querySelector('.career-runway');
  if (!svg || !runway || !svg.querySelector('.t-floor')) return null;
  const header = document.querySelector('.site-header');
  const q = gsap.utils.selector(svg);
  const floors = q('.t-floor'); // drawn from the ground up
  const crane = svg.querySelector('.t-crane');
  const origin = crane ? `${crane.dataset.x} ${crane.dataset.y}` : '0 0';
  const nowYear = String(new Date().getFullYear());
  const marks = [];
  const start = 0.7;

  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  tl.fromTo(q('.t-ghost'), { opacity: 0.5 }, { opacity: 0.14, duration: 1 }, 0)
    .fromTo(q('.t-ground-line'), { scaleX: 0, transformOrigin: MID }, { scaleX: 1, transformOrigin: MID, duration: 0.6, ease: 'power2.out' }, 0)
    .fromTo(q('.t-ground-hatch'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.2);

  let at = start;
  floors.forEach((floor) => {
    const duration = Math.max(0.35, Number(floor.dataset.h) / 100);
    addFloor(gsap, tl, floor, at, duration);
    marks.push({ end: at + duration, level: floor.dataset.level, year: floor.dataset.year });
    at += duration;
  });

  tl.fromTo(q('.car-build'), { y: Number(svg.dataset.carRise) || 0 }, { y: 0, duration: at - start }, start)
    .fromTo(q('.t-roof-g'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, at)
    .fromTo(crane, { opacity: 0, rotation: -28, svgOrigin: origin }, {
      opacity: 1, rotation: 0, svgOrigin: origin, duration: 0.9, ease: 'back.out(1.5)',
    }, at + 0.2);

  const total = tl.duration();
  const firstYear = floors[0].dataset.year;
  const follow = (self) => {
    holdReadout(self.progress < 1);
    if (self.progress >= 1) return; // built: the floor list drives the readout again
    const time = self.progress * total;
    if (time < start) {
      setReadout('G', firstYear);
      return;
    }
    const mark = marks.find((m) => time < m.end);
    if (mark) setReadout(mark.level, mark.year);
    else setReadout('R', nowYear);
  };

  ScrollTrigger.create({
    animation: tl,
    trigger: runway,
    start: () => `top ${(header ? header.offsetHeight : 64) + 20}px`,
    end: 'bottom bottom',
    scrub: 0.5,
    // No invalidateOnRefresh: nothing here is function-based (start is re-read on every
    // refresh anyway), and invalidating would reveal the staggered windows not yet built.
    onUpdate: follow,
    onRefresh: follow,
  });
  return () => holdReadout(false);
}

function initRaise() {
  const { gsap } = window;
  gsap.utils.toArray('.floors .floor').forEach((floor) => {
    gsap.fromTo(floor, { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 1,
      ease: 'expo.out',
      clearProps: 'clipPath',
      scrollTrigger: { trigger: floor, start: 'top 88%' },
    });
  });
  const roof = document.querySelector('.building .roof');
  if (roof) {
    gsap.from(roof, { y: -16, opacity: 0, duration: 0.8, ease: 'back.out(2)', scrollTrigger: { trigger: roof, start: 'top 90%' } });
  }
  const ground = document.querySelector('.building .ground');
  if (ground) {
    gsap.fromTo(ground, { clipPath: 'inset(0% 50% 0% 50%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 1,
      ease: 'expo.out',
      clearProps: 'clipPath',
      scrollTrigger: { trigger: ground, start: 'top 95%' },
    });
  }
  return null;
}

/**
 * @param {{ desktop: boolean }} c matched media conditions
 * @returns {(() => void)|null}
 */
export function initCareer(c) {
  return c.desktop ? initBuild() : initRaise();
}
