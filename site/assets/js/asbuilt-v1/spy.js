/* Keeps the drawing index in step with the reading position: the current sheet in
   the nav and the title strip, the blue-hour tone of the header, the floor being
   read in the career elevation, and the scale-bar fallback for older browsers. */

const root = document.documentElement;
const READING_LINE = 0.55;   // matches the floor band's -55% top margin
const REACH_BELOW = 100000;  // px: extends an observer root far past the end of the page
const rollTargets = new WeakMap(); // the text a strip shows, or is rolling to
let rollToken = 0;

function motionIsOn() {
  return root.dataset.motion === 'on';
}

/* Rolls the sheet name in the title strip like a split-flap. It compares against the
   text it is rolling to, not the text still showing, so a quick there-and-back settles
   on the right sheet. */
function roll(node, text) {
  const target = rollTargets.has(node) ? rollTargets.get(node) : node.textContent;
  if (target === text) return;
  rollTargets.set(node, text);
  rollToken += 1;
  const token = rollToken;
  if (typeof node.getAnimations === 'function') node.getAnimations().forEach((animation) => animation.cancel());
  if (!motionIsOn() || typeof node.animate !== 'function') {
    node.textContent = text;
    return;
  }
  const out = node.animate(
    [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }],
    { duration: 160, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' },
  );
  out.onfinish = () => {
    if (token !== rollToken) return; // a newer sheet took over
    node.textContent = text;
    out.cancel();
    node.animate(
      [{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 280, easing: 'cubic-bezier(.16, 1, .3, 1)' },
    );
  };
}

function watchSheets() {
  const sheets = Array.from(document.querySelectorAll('main section[data-sheet]'));
  const links = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
  const readout = document.querySelector('.sheet-readout span');
  const inView = new Set();
  let current = null;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    });
    // The later sheet wins: it is the one lying on top.
    const next = sheets.filter((sheet) => inView.has(sheet)).pop();
    if (!next || next === current) return;
    current = next;
    links.forEach((link) => {
      if (link.hash === `#${next.id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    if (readout) roll(readout, `${next.dataset.sheet} · ${next.dataset.sheetName}`);
  }, { rootMargin: '-45% 0px -54% 0px' });
  sheets.forEach((sheet) => observer.observe(sheet));
}

/* Night tone once the middle of the blue-hour band has passed under the header. */
function watchTone() {
  const sentinel = document.querySelector('.dusk-sentinel');
  if (!sentinel) return;
  const header = document.querySelector('.site-header');
  const line = header ? header.offsetHeight : 64;
  // The root runs from the header line down past the end of the page, so the sentinel
  // leaves it only by passing above the line. A jump between day and night (Home key,
  // an anchor with motion off) is still a change the observer reports.
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) delete root.dataset.tone;
    else root.dataset.tone = 'night';
  }, { rootMargin: `-${line}px 0px ${REACH_BELOW}px 0px` });
  observer.observe(sentinel);
}

/* The floor crossing the reading line drives the hoist car in the elevation. */
function watchFloors() {
  const floors = Array.from(document.querySelectorAll('.floors .floor'));
  if (!floors.length) return;
  const last = floors.length - 1;
  const inView = new Set();
  let current = -2;
  const evaluate = () => {
    let index = floors.findIndex((floor) => inView.has(floor));
    if (index === -1) {
      const line = window.innerHeight * READING_LINE;
      if (floors[0].getBoundingClientRect().top > line) index = -1; // above the list: the roof
      else if (floors[last].getBoundingClientRect().bottom < line) index = last; // past it
      else index = current; // between two floors
    }
    if (index === current) return;
    current = index;
    floors.forEach((floor, i) => floor.classList.toggle('is-reading', i === index));
    document.dispatchEvent(new CustomEvent('gd:floor', { detail: { index } }));
  };
  const band = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    });
    evaluate();
  }, { rootMargin: '-55% 0px -44% 0px' });
  floors.forEach((floor) => band.observe(floor));
  // The first and last floors against everything below the line: a jump past either
  // end of the list changes their state even when no floor crosses the band.
  const ends = new IntersectionObserver(evaluate, { rootMargin: `-55% 0px ${REACH_BELOW}px 0px` });
  ends.observe(floors[0]);
  if (last > 0) ends.observe(floors[last]);
}

/* The scale bar runs on a CSS scroll timeline where supported; otherwise here. */
function watchProgress() {
  const bar = document.querySelector('.scale-bar i');
  const native = window.CSS && typeof CSS.supports === 'function' && CSS.supports('animation-timeline: scroll()');
  if (!bar || native) return;
  let max = 1;
  let queued = false;
  const measure = () => {
    max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };
  const draw = () => {
    queued = false;
    if (motionIsOn()) bar.style.transform = `scaleX(${Math.min(1, window.scrollY / max).toFixed(4)})`;
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(draw);
  };
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); queue(); }).observe(document.body);
  window.addEventListener('resize', () => { measure(); queue(); }, { passive: true });
  window.addEventListener('scroll', queue, { passive: true });
  // The bar is drawn only while motion is on, so draw it again when motion comes back.
  new MutationObserver(queue).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  draw();
}

export function initSpy() {
  watchSheets();
  watchTone();
  watchFloors();
  watchProgress();
}
