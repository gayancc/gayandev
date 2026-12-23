/* Motion layer: GSAP + ScrollTrigger + SplitText, loaded only while motion is on.
   Every scene is created inside one gsap.matchMedia(), so all of it is reverted as a
   unit when a breakpoint changes, the Motion switch is turned off, or the system
   asks for reduced motion. Scrolling stays native throughout.

   Reveals play once through ScrollTrigger's default toggleActions ('play none none
   none'), never `once: true`. A once-trigger that is already passed when it is built
   (a visit that opens at #contact) kills itself inside another trigger's first
   refresh; ScrollTrigger 3.15 then throws and leaves every later trigger unplaced. */
import { initHero } from './hero.js';
import { initType } from './type.js';
import { initSections } from './sections.js';
import { initCareer } from './career.js';
import { initDusk } from './dusk.js';
import { initPointer } from './pointer.js';
import { initField } from './field.js';

const root = document.documentElement;

/* "all" is a key gsap.matchMedia() treats as always active, so phones get their scenes too. */
const QUERIES = {
  all: 'all',
  stack: '(min-width: 768px) and (min-height: 600px)',
  desktop: '(min-width: 1024px) and (min-height: 620px)',
  fine: '(hover: hover) and (pointer: fine)',
  reduce: '(prefers-reduced-motion: reduce)',
};

let media = null;
let fontsHooked = false;
let failed = false; // a scroll scene threw: the layer stays off for the rest of this visit

/**
 * Builds one scene. A scene that throws is skipped and reported.
 * @param {string} name
 * @param {(...args: unknown[]) => unknown} init
 * @returns {{ ok: boolean, cleanup: unknown }}
 */
function run(name, init, ...args) {
  try {
    return { ok: true, cleanup: init(...args) };
  } catch (err) {
    console.warn(`As-Built: the ${name} animation failed.`, err);
    return { ok: false, cleanup: null };
  }
}

/* Scroll scenes hold content in its from-state until a trigger fires, and one that
   throws mid-build can leave ScrollTrigger half set up for the life of the page. So the
   page falls back to the static drawing set. A matchMedia handler cannot revert its own
   context, so the failure is reported once the handler has returned. */
function fail(onFailure) {
  if (failed) return;
  failed = true;
  if (typeof onFailure === 'function') window.setTimeout(onFailure, 0);
}

/**
 * Builds every scene for the matched conditions (inside the matchMedia handler).
 * @returns {(() => void)|undefined} reverts what the scenes changed outside GSAP
 */
function build(c, intro, onFailure) {
  if (c.reduce) return undefined;
  const scroll = [
    run('cover sheet', initHero, c),
    run('heading', initType, c),
    run('section', initSections, c),
    run('career', initCareer, c),
    run('blue hour', initDusk, c),
  ];
  if (scroll.some((scene) => !scene.ok)) fail(onFailure);
  // Pointer layers hide no content, so one that fails is simply left out.
  const pointer = c.fine ? [run('pointer', initPointer, intro), run('survey field', initField, intro)] : [];
  const cleanups = [...scroll, ...pointer].map((scene) => scene.cleanup);
  return () => cleanups.forEach((cleanup) => {
    if (typeof cleanup === 'function') cleanup();
  });
}

/**
 * @param {Promise<void>|null} intro resolves when the cover-sheet intro has finished
 * @param {{ onFailure: () => void, onMeasured: () => void }} hooks
 *   onFailure turns motion off if a scroll scene throws while it is built;
 *   onMeasured runs after each full measure the layer makes (once built, once fonts load)
 * @returns {boolean} false once a failure has switched the layer off for this visit
 */
export function enable(intro, hooks) {
  if (failed) return false;
  if (media) return true;
  const { gsap, ScrollTrigger, SplitText } = window;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  root.classList.add('gsap-on');
  media = gsap.matchMedia();
  media.add(QUERIES, (context) => build(context.conditions, intro, hooks.onFailure));
  const measure = () => {
    ScrollTrigger.refresh();
    hooks.onMeasured();
  };
  measure(); // every scene, and the cover sheet's pin spacing, now exists
  if (!fontsHooked && document.fonts && document.fonts.ready) {
    fontsHooked = true;
    document.fonts.ready.then(() => {
      if (media) measure();
    });
  }
  return true;
}

export function disable() {
  if (!media) return;
  media.revert();
  media = null;
  root.classList.remove('gsap-on');
}
