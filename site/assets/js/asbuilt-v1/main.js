/* As-Built — entry module. Runs for every visitor, with or without motion.
   It draws the generated elevation and skyline from the page content, keeps the
   drawing index in step with the reading position, and loads the motion layer
   (GSAP, ScrollTrigger, SplitText) only while motion is on. */
import { measureFloors, buildTower, buildSkyline, setReading } from './tower.js';
import { initSpy } from './spy.js';

const root = document.documentElement;
const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const LIBS = ['gsap-3.15.1.min.js', 'ScrollTrigger-3.15.1.min.js', 'SplitText-3.15.1.min.js'];
const STORE_KEY = 'gd-motion';
const MOVES = ['wheel', 'touchstart', 'keydown', 'pointerdown']; // the visitor taking the scroll

let motion = null;   // the motion module, once imported
let starting = null; // the start in progress, if any
let broken = false;  // motion could not start or a scene failed: static for this visit
let settleFragment = () => {}; // puts a visit that opened at a #fragment back on its sheet

function readChoice() {
  try {
    return window.localStorage.getItem(STORE_KEY);
  } catch (err) {
    return null; // storage blocked: no saved choice
  }
}

function saveChoice(value) {
  try {
    window.localStorage.setItem(STORE_KEY, value);
  } catch (err) {
    // Storage blocked (private mode or policy): the choice holds for this page view only.
  }
}

function motionIsOn() {
  return root.dataset.motion === 'on';
}

/* The same decision as the boot script in <head>: a saved choice wins, and with none,
   Save-Data keeps motion off. The system setting is applied by setMotion(). */
function wantsMotion() {
  const choice = readChoice();
  if (choice === 'on' || choice === 'off') return choice === 'on';
  const connection = navigator.connection;
  return !(connection && connection.saveData);
}

/** The element a #fragment names, or null (a malformed escape names nothing). */
function fragmentTarget(hash) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch (err) {
    return null;
  }
}

/* The boot script in <head> starts loading the libraries when motion is on at first
   paint. If motion is switched on later, load them here. */
function loadLibs() {
  if (window.gsap && window.ScrollTrigger && window.SplitText) return Promise.resolve();
  const gd = window.__gd || (window.__gd = { libs: null, intro: null });
  if (gd.libs) return gd.libs;
  gd.libs = new Promise((resolve, reject) => {
    let left = LIBS.length;
    LIBS.forEach((file) => {
      const script = document.createElement('script');
      script.src = `/assets/js/${file}`;
      script.async = false;
      script.onload = () => {
        left -= 1;
        if (left === 0) resolve();
      };
      script.onerror = () => reject(new Error(`Could not load ${file}`));
      document.head.appendChild(script);
    });
  });
  return gd.libs;
}

function startMotion() {
  if (starting) return starting;
  starting = (async () => {
    try {
      await loadLibs();
      motion = motion || (await import('./motion.js'));
      const hooks = { onFailure: motionFailed, onMeasured: () => settleFragment() };
      if (motionIsOn() && !motion.enable(window.__gd && window.__gd.intro, hooks)) motionFailed();
    } catch (err) {
      console.warn('As-Built: animation is off because it could not start.', err);
      motionFailed();
    } finally {
      starting = null;
    }
  })();
  return starting;
}

/* A visit that opens at a fragment (#contact) is placed by the browser before the
   motion layer adds the cover sheet's pin spacing, and ScrollTrigger measures from the
   top. So each time the layer is measured, the visitor is put back on that sheet,
   until they start to move through the page themselves. */
function watchFragment() {
  const target = fragmentTarget(window.location.hash);
  if (!target || target.id === 'top') return () => {};
  let moved = false;
  const stop = () => {
    moved = true;
    MOVES.forEach((type) => window.removeEventListener(type, stop, true));
  };
  MOVES.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
  return () => {
    if (!moved) target.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
}

/* Motion could not start, or a scroll scene threw while it was built (motion.js explains
   why that matters): the page stays static for the rest of this visit, and the switch is
   hidden because there is nothing left to switch. The saved choice is kept for the next. */
function motionFailed() {
  broken = true;
  setMotion(false);
}

/* Switching motion changes the page height (the career runway), so hold the
   section in view where it is. */
function keepPlace(change) {
  const sheets = Array.from(document.querySelectorAll('main section[data-sheet]'));
  const anchor = sheets.find((sheet) => sheet.getBoundingClientRect().bottom > 80);
  const before = anchor ? anchor.getBoundingClientRect().top : 0;
  change();
  if (!anchor) return;
  const delta = anchor.getBoundingClientRect().top - before;
  if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
}

function setMotion(wanted) {
  const next = wanted && !reduceQuery.matches && !broken;
  if (motionIsOn() === next) {
    syncSwitches();
    return;
  }
  keepPlace(() => {
    root.dataset.motion = next ? 'on' : 'off';
    if (!next) {
      root.classList.remove('plotting');
      if (motion) motion.disable();
    }
  });
  syncSwitches();
  if (next) startMotion();
}

function syncSwitches() {
  const pressed = String(motionIsOn());
  document.querySelectorAll('.motion-switch').forEach((button) => {
    button.hidden = reduceQuery.matches || broken; // the system (or a failure) decides
    button.setAttribute('aria-pressed', pressed);
  });
}

function initSwitches() {
  document.querySelectorAll('.motion-switch').forEach((button) => {
    button.addEventListener('click', () => {
      const next = !motionIsOn();
      saveChoice(next ? 'on' : 'off');
      setMotion(next);
    });
  });
  const onSystemChange = () => setMotion(wantsMotion());
  if (typeof reduceQuery.addEventListener === 'function') reduceQuery.addEventListener('change', onSystemChange);
  else reduceQuery.addListener(onSystemChange);
  syncSwitches();
}

/* In-page links: scroll natively (smoothly only with motion), keep the URL in step
   and move focus to the section heading so keyboard and screen reader users follow. */
function focusSheet(target) {
  const heading = target.matches('h1, h2') ? target : target.querySelector('h1, h2');
  const node = heading || target;
  if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1');
  node.focus({ preventScroll: true });
}

function initAnchors() {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link || link.hash.length < 2) return;
    const target = fragmentTarget(link.hash);
    if (!target) return;
    event.preventDefault();
    const behavior = motionIsOn() ? 'smooth' : 'auto';
    // The cover sheet can carry a pin transform, so "top" scrolls to the very top.
    if (target.id === 'top') window.scrollTo({ top: 0, behavior });
    else target.scrollIntoView({ behavior, block: 'start' });
    if (window.location.hash !== link.hash) window.history.pushState(null, '', link.hash);
    focusSheet(target);
  });
}

function initDrawings() {
  const floors = measureFloors();
  buildTower(floors);
  buildSkyline(floors);
  document.addEventListener('gd:floor', (event) => setReading(event.detail.index));
}

function boot() {
  settleFragment = watchFragment();
  initDrawings();
  initSpy();
  initAnchors();
  initSwitches();
  if (motionIsOn()) startMotion();
}

boot();
