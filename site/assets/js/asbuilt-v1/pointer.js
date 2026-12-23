/* Fine pointers only, and the native cursor is always kept:
   - an object-snap marker beside the pointer that names what a link will do
   - magnetic primary buttons
   - depth on the portrait plate, and a blueprint lens that shows the cyanotype print
   Everything starts once the cover-sheet intro has finished. */

const TARGETS = 'a[href], button, input, textarea, select, label';
const LENS = 75;

function clamp(value) {
  return Math.max(-1, Math.min(1, value));
}

function decodeId(fragment) {
  try {
    return decodeURIComponent(fragment);
  } catch (err) {
    return ''; // a malformed escape names no sheet
  }
}

function sheetLabel(id) {
  const target = id ? document.getElementById(id) : null;
  const sheet = target ? target.closest('[data-sheet]') : null;
  if (!sheet) return '→';
  return `${sheet.id === 'top' ? '↑' : '→'} ${sheet.dataset.sheet} · ${sheet.dataset.sheetName}`;
}

/** What the marker says for a hovered element; null hides it over text entry. */
function labelFor(el) {
  if (el.matches('input, textarea, select')) return null;
  if (el.matches('label')) return el.querySelector('input, textarea, select') ? null : '';
  if (el.matches('button[type="submit"]')) return 'Send';
  if (el.matches('.menu-toggle')) return 'Index';
  if (el.matches('.motion-switch')) return 'Motion';
  if (el.tagName !== 'A') return '';
  const href = el.getAttribute('href') || '';
  if (href.startsWith('mailto:')) return 'Mail';
  if (el.hasAttribute('download')) return '↓ PDF';
  if (href.startsWith('#')) return sheetLabel(decodeId(href.slice(1)));
  try {
    const url = new URL(el.href, window.location.href);
    return url.origin === window.location.origin ? '→' : `↗ ${url.hostname.replace(/^www\./, '')}`;
  } catch (err) {
    return '→'; // unparsable href: point without naming a destination
  }
}

function createSnap(gsap) {
  const node = document.createElement('div');
  node.className = 'snap';
  node.setAttribute('aria-hidden', 'true');
  const box = document.createElement('span');
  box.className = 'snap-box';
  const label = document.createElement('span');
  label.className = 'snap-label';
  node.append(box, label);
  document.body.appendChild(node);
  const moveX = gsap.quickTo(node, 'x', { duration: 0.2, ease: 'power3' });
  const moveY = gsap.quickTo(node, 'y', { duration: 0.2, ease: 'power3' });
  let hovered = null;
  let last = null;
  let frame = 0;

  const describe = (target) => {
    if (target === hovered) return;
    hovered = target;
    const text = target ? labelFor(target) : '';
    node.classList.toggle('is-text', text === null);
    node.classList.toggle('is-hot', Boolean(target) && text !== null);
    label.textContent = text || '';
  };
  // Scrolling moves the page under a still pointer, so look again at what is under it.
  const retarget = () => {
    frame = 0;
    if (!last || !node.classList.contains('is-on')) return;
    const el = document.elementFromPoint(last.x, last.y);
    describe(el ? el.closest(TARGETS) : null);
  };
  return {
    move(event) {
      if (node.classList.contains('is-on')) {
        moveX(event.clientX);
        moveY(event.clientY);
      } else {
        moveX(event.clientX, event.clientX);
        moveY(event.clientY, event.clientY);
        node.classList.add('is-on');
      }
      last = { x: event.clientX, y: event.clientY };
      node.classList.toggle('is-flip', event.clientX > window.innerWidth - 240);
      describe(event.target instanceof Element ? event.target.closest(TARGETS) : null);
    },
    scrolled() {
      if (!frame) frame = window.requestAnimationFrame(retarget);
    },
    hide() {
      node.classList.remove('is-on');
    },
    remove() {
      if (frame) window.cancelAnimationFrame(frame);
      node.remove();
    },
  };
}

function createMagnets(gsap) {
  const ease = { duration: 0.45, ease: 'power3' };
  const to = (node, prop) => (node ? gsap.quickTo(node, prop, ease) : () => {});
  // The button's resting box: its own pull is taken back out, so it can be measured mid-pull.
  const restingRect = (el) => {
    const r = el.getBoundingClientRect();
    const left = r.left - Number(gsap.getProperty(el, 'x'));
    const top = r.top - Number(gsap.getProperty(el, 'y'));
    return { cx: left + r.width / 2, cy: top + r.height / 2, hw: r.width / 2 || 1, hh: r.height / 2 || 1 };
  };
  const handlers = Array.from(document.querySelectorAll('[data-magnetic]')).map((el) => {
    const label = el.querySelector('.btn-label');
    const item = { el, rect: null, x: to(el, 'x'), y: to(el, 'y'), lx: to(label, 'x'), ly: to(label, 'y') };
    const pull = (dx, dy) => {
      item.x(dx * 10);
      item.y(dy * 6);
      item.lx(dx * 4); // the label leads a little
      item.ly(dy * 3);
    };
    return {
      el,
      enter: () => { item.rect = restingRect(el); },
      move: (event) => {
        if (event.pointerType === 'touch') return;
        const r = item.rect || (item.rect = restingRect(el));
        pull(clamp((event.clientX - r.cx) / r.hw), clamp((event.clientY - r.cy) / r.hh));
      },
      leave: () => {
        item.rect = null;
        pull(0, 0);
      },
      forget: () => { item.rect = null; },
    };
  });
  // Scrolling or resizing moves a button under a still pointer: measure it again.
  const forget = () => handlers.forEach((h) => h.forget());
  return {
    listen() {
      handlers.forEach((h) => {
        h.el.addEventListener('pointerenter', h.enter, { passive: true });
        h.el.addEventListener('pointermove', h.move, { passive: true });
        h.el.addEventListener('pointerleave', h.leave, { passive: true });
      });
      window.addEventListener('scroll', forget, { passive: true });
      window.addEventListener('resize', forget, { passive: true });
    },
    stop() {
      handlers.forEach((h) => {
        h.el.removeEventListener('pointerenter', h.enter);
        h.el.removeEventListener('pointermove', h.move);
        h.el.removeEventListener('pointerleave', h.leave);
      });
      window.removeEventListener('scroll', forget);
      window.removeEventListener('resize', forget);
    },
  };
}

function createLens(gsap, frame) {
  const print = frame.querySelector('.portrait-print');
  const ring = frame.querySelector('.portrait-lens');
  const lens = { x: 0, y: 0, r: 0 };
  const draw = () => {
    if (print) print.style.clipPath = `circle(${lens.r.toFixed(1)}px at ${lens.x.toFixed(1)}px ${lens.y.toFixed(1)}px)`;
    if (!ring) return;
    ring.style.transform = `translate(${lens.x.toFixed(1)}px, ${lens.y.toFixed(1)}px) scale(${(lens.r / LENS).toFixed(3)})`;
    ring.style.opacity = lens.r > 2 ? '1' : '0';
  };
  const lensX = gsap.quickTo(lens, 'x', { duration: 0.3, ease: 'power3', onUpdate: draw });
  const lensY = gsap.quickTo(lens, 'y', { duration: 0.3, ease: 'power3', onUpdate: draw });
  const lensR = gsap.quickTo(lens, 'r', { duration: 0.45, ease: 'power3', onUpdate: draw });
  let rect = null;
  let shown = false;
  const hide = () => {
    if (!shown) return;
    shown = false;
    lensR(0);
  };
  return {
    /* Hit-tested against the frame's box, so the lens still works where the name overlaps the photo. */
    track(event) {
      rect = rect || frame.getBoundingClientRect();
      const { clientX: cx, clientY: cy } = event;
      if (cx < rect.left || cx > rect.right || cy < rect.top || cy > rect.bottom) {
        hide();
        return;
      }
      const scale = rect.width / (frame.offsetWidth || 1) || 1;
      const x = (cx - rect.left) / scale;
      const y = (cy - rect.top) / scale;
      if (!shown && lens.r < 1) {
        lensX(x, x);
        lensY(y, y);
      } else {
        lensX(x);
        lensY(y);
      }
      shown = true;
      lensR(LENS);
    },
    hide,
    forget() {
      rect = null;
    },
    clear() {
      if (print) print.style.clipPath = '';
      if (ring) {
        ring.style.transform = '';
        ring.style.opacity = '';
      }
    },
  };
}

function createPortrait(gsap) {
  const hero = document.querySelector('.hero');
  const frame = hero ? hero.querySelector('.portrait-frame') : null;
  if (!frame) return { listen() {}, stop() {} };
  const ease = { duration: 0.7, ease: 'power3' };
  const layers = [[hero.querySelector('.depth-photo'), 4], [hero.querySelector('.depth-shadow'), -6]]
    .concat(Array.from(hero.querySelectorAll('.depth-dims')).map((node) => [node, 9]))
    .filter(([node]) => node)
    .map(([node, depth]) => ({ depth, x: gsap.quickTo(node, 'x', ease), y: gsap.quickTo(node, 'y', ease) }));
  const lens = createLens(gsap, frame);
  let heroRect = null;

  const onHeroMove = (event) => {
    if (event.pointerType === 'touch') return;
    heroRect = heroRect || hero.getBoundingClientRect();
    const nx = clamp(((event.clientX - heroRect.left) / heroRect.width) * 2 - 1);
    const ny = clamp(((event.clientY - heroRect.top) / heroRect.height) * 2 - 1);
    layers.forEach((layer) => {
      layer.x(nx * layer.depth);
      layer.y(ny * layer.depth);
    });
    lens.track(event);
  };
  const onHeroLeave = () => {
    heroRect = null;
    layers.forEach((layer) => {
      layer.x(0);
      layer.y(0);
    });
    lens.hide();
  };
  const onLayoutChange = () => {
    heroRect = null;
    lens.forget();
  };
  return {
    listen() {
      hero.addEventListener('pointermove', onHeroMove, { passive: true });
      hero.addEventListener('pointerleave', onHeroLeave, { passive: true });
      window.addEventListener('scroll', onLayoutChange, { passive: true });
      window.addEventListener('resize', onLayoutChange, { passive: true });
    },
    stop() {
      hero.removeEventListener('pointermove', onHeroMove);
      hero.removeEventListener('pointerleave', onHeroLeave);
      window.removeEventListener('scroll', onLayoutChange);
      window.removeEventListener('resize', onLayoutChange);
      lens.clear();
    },
  };
}

/**
 * @param {Promise<void>|null} intro resolves when the cover-sheet intro has finished
 * @returns {() => void} removes listeners and the marker
 */
export function initPointer(intro) {
  const { gsap } = window;
  // quickTo tweens are created now, inside the matchMedia context, so they revert with it.
  const snap = createSnap(gsap);
  const magnets = createMagnets(gsap);
  const portrait = createPortrait(gsap);
  let stopped = false;
  const onMove = (event) => {
    if (event.pointerType !== 'touch') snap.move(event);
  };
  const onOut = (event) => {
    if (!event.relatedTarget) snap.hide();
  };
  const start = () => {
    if (stopped) return;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', snap.scrolled, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('blur', snap.hide);
    magnets.listen();
    portrait.listen();
  };
  Promise.resolve(intro).then(start, start);
  return () => {
    stopped = true;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', snap.scrolled);
    document.removeEventListener('pointerout', onOut);
    window.removeEventListener('blur', snap.hide);
    magnets.stop();
    portrait.stop();
    snap.remove();
  };
}
