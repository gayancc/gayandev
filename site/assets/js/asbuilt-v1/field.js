/* A-000 survey field (fine pointers only). Behind the cover sheet a drafting crosshair
   and survey marks follow the pointer and snap to the 24px drawing grid, the nearest
   grid bubbles light up, and a click sends out a ping. Canvas 2D, redrawn only while
   something changes, and paused while the cover sheet is off screen or the tab hidden. */

const GRID = 24;
const REACH = 150;
const GAP = 16;
const PING_MS = 700;
const MAX_DPR = 1.75;
const COBALT = '35, 64, 245';
const INK = '#0F1B2D';
const MARIGOLD = '#F5B700';
const LETTERS = 'ABCDEFGHIJ';

function nearest(centres, value) {
  let best = -1;
  let distance = Infinity;
  centres.forEach((centre, i) => {
    if (centre === null) return;
    const d = Math.abs(centre - value);
    if (d < distance) {
      distance = d;
      best = i;
    }
  });
  return best;
}

function drawCross(ctx, s) {
  const x = Math.round(s.px) + 0.5;
  const y = Math.round(s.py) + 0.5;
  ctx.strokeStyle = `rgba(${COBALT}, ${(0.3 * s.alpha).toFixed(3)})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(Math.max(0, x - GAP), y);
  ctx.moveTo(x + GAP, y);
  ctx.lineTo(s.w, y);
  ctx.moveTo(x, 0);
  ctx.lineTo(x, Math.max(0, y - GAP));
  ctx.moveTo(x, y + GAP);
  ctx.lineTo(x, s.h);
  ctx.stroke();
}

/* Survey marks: a "+" at each grid point near the pointer, larger and turning toward
   an "x" the closer it is. */
function drawMarks(ctx, s) {
  ctx.lineWidth = 1.2;
  const fromX = Math.max(0, Math.ceil((s.px - REACH) / GRID)) * GRID;
  const fromY = Math.max(0, Math.ceil((s.py - REACH) / GRID)) * GRID;
  for (let gx = fromX; gx <= Math.min(s.w, s.px + REACH); gx += GRID) {
    for (let gy = fromY; gy <= Math.min(s.h, s.py + REACH); gy += GRID) {
      const d = Math.hypot(gx - s.px, gy - s.py);
      if (d <= REACH) {
        const t = 1 - d / REACH;
        const arm = 1.5 + t * 4.5;
        const turn = t * (Math.PI / 4);
        const c = Math.cos(turn) * arm;
        const n = Math.sin(turn) * arm;
        ctx.strokeStyle = `rgba(${COBALT}, ${((0.15 + 0.65 * t) * s.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(gx - c, gy - n);
        ctx.lineTo(gx + c, gy + n);
        ctx.moveTo(gx + n, gy - c);
        ctx.lineTo(gx - n, gy + c);
        ctx.stroke();
      }
    }
  }
}

function drawSnap(ctx, s) {
  const x = Math.round(s.px / GRID) * GRID;
  const y = Math.round(s.py / GRID) * GRID;
  ctx.globalAlpha = s.alpha;
  ctx.fillStyle = MARIGOLD;
  ctx.fillRect(x - 4, y - 4, 8, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(x - 4.5, y - 4.5, 9, 9);
  ctx.font = '600 10px "Space Grotesk", system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`${s.ref}   ${x} / ${y}`, x + 10, y - 9);
  ctx.globalAlpha = 1;
}

function drawPings(ctx, pings, now) {
  pings.forEach((ping) => {
    const k = Math.max(0, Math.min(1, (now - ping.t0) / PING_MS));
    const eased = 1 - (1 - k) ** 3;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = `rgba(${COBALT}, ${(0.8 * (1 - k)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ping.x, ping.y, 6 + eased * 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(245, 183, 0, ${(1 - k).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ping.x, ping.y, 4 + eased * 30, 0, Math.PI * 2);
    ctx.stroke();
  });
}

class SurveyField {
  constructor(hero, canvas, ctx) {
    this.hero = hero;
    this.canvas = canvas;
    this.ctx = ctx;
    this.bubblesX = Array.from(hero.querySelectorAll('.bubbles--x li'));
    this.bubblesY = Array.from(hero.querySelectorAll('.bubbles--y li'));
    this.s = { w: 0, h: 0, dpr: 1, px: 0, py: 0, alpha: 0, target: 0, ref: '', pings: [], rect: null, onScreen: true, cx: [], cy: [], hotX: -1, hotY: -1 };
    this.frame = 0;
    this.draw = this.draw.bind(this);
    this.measure = this.measure.bind(this);
    this.onMove = (event) => {
      if (event.pointerType === 'touch') return;
      this.locate(event);
      this.s.target = 1;
      this.updateHot();
      this.request();
    };
    this.onLeave = () => {
      this.s.target = 0;
      this.setHot(-1, -1);
      this.request();
    };
    this.onDown = (event) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      this.locate(event);
      const ping = { x: Math.round(this.s.px / GRID) * GRID, y: Math.round(this.s.py / GRID) * GRID, t0: performance.now() };
      this.s.pings = [...this.s.pings, ping];
      this.request();
    };
    this.onScroll = () => {
      this.s.rect = null;
    };
    this.onVisibility = () => this.request();
  }

  start() {
    if ('ResizeObserver' in window) {
      this.resize = new ResizeObserver(this.measure);
      this.resize.observe(this.canvas);
    } else {
      window.addEventListener('resize', this.measure, { passive: true });
    }
    this.seen = new IntersectionObserver(([entry]) => {
      this.s.onScreen = entry.isIntersecting;
      if (entry.isIntersecting) this.request();
    });
    this.seen.observe(this.hero);
    this.hero.addEventListener('pointermove', this.onMove, { passive: true });
    this.hero.addEventListener('pointerleave', this.onLeave, { passive: true });
    this.hero.addEventListener('pointerdown', this.onDown, { passive: true });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    this.measure();
  }

  stop() {
    if (this.frame) window.cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (this.resize) this.resize.disconnect();
    if (this.seen) this.seen.disconnect();
    window.removeEventListener('resize', this.measure);
    this.hero.removeEventListener('pointermove', this.onMove);
    this.hero.removeEventListener('pointerleave', this.onLeave);
    this.hero.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('scroll', this.onScroll);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.setHot(-1, -1);
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  measure() {
    const { canvas, s } = this;
    s.w = canvas.clientWidth;
    s.h = canvas.clientHeight;
    s.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.max(1, Math.round(s.w * s.dpr));
    canvas.height = Math.max(1, Math.round(s.h * s.dpr));
    s.rect = null;
    // Bubble centres in canvas space, so the lit bubbles match the drawn grid.
    const box = canvas.getBoundingClientRect();
    const scale = box.width / (s.w || 1) || 1;
    const centre = (li, axis) => {
      const r = li.getBoundingClientRect();
      if (!r.width) return null; // hidden at this width
      return axis === 'x' ? (r.left + r.width / 2 - box.left) / scale : (r.top + r.height / 2 - box.top) / scale;
    };
    s.cx = this.bubblesX.map((li) => centre(li, 'x'));
    s.cy = this.bubblesY.map((li) => centre(li, 'y'));
    this.request();
  }

  locate(event) {
    const { s } = this;
    s.rect = s.rect || this.canvas.getBoundingClientRect();
    s.px = (event.clientX - s.rect.left) * (s.w / (s.rect.width || 1));
    s.py = (event.clientY - s.rect.top) * (s.h / (s.rect.height || 1));
  }

  setHot(ix, iy) {
    const { s } = this;
    if (ix !== s.hotX) {
      if (this.bubblesX[s.hotX]) this.bubblesX[s.hotX].classList.remove('is-hot');
      if (this.bubblesX[ix]) this.bubblesX[ix].classList.add('is-hot');
      s.hotX = ix;
    }
    if (iy !== s.hotY) {
      if (this.bubblesY[s.hotY]) this.bubblesY[s.hotY].classList.remove('is-hot');
      if (this.bubblesY[iy]) this.bubblesY[iy].classList.add('is-hot');
      s.hotY = iy;
    }
  }

  updateHot() {
    const { s } = this;
    const ix = nearest(s.cx, s.px);
    const iy = nearest(s.cy, s.py);
    this.setHot(ix, iy);
    const letter = ix >= 0 ? this.bubblesX[ix].textContent : LETTERS[Math.min(9, Math.floor((s.px / (s.w || 1)) * 10))];
    const number = iy >= 0 ? this.bubblesY[iy].textContent : String(Math.min(5, Math.floor((s.py / (s.h || 1)) * 5) + 1));
    s.ref = `${letter}-${number}`;
  }

  request() {
    if (this.frame || !this.s.onScreen || document.hidden) return;
    this.frame = window.requestAnimationFrame(this.draw);
  }

  draw(now) {
    this.frame = 0;
    const { ctx, s } = this;
    s.alpha += (s.target - s.alpha) * 0.2;
    if (Math.abs(s.target - s.alpha) < 0.01) s.alpha = s.target;
    s.pings = s.pings.filter((ping) => now - ping.t0 < PING_MS);
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.clearRect(0, 0, s.w, s.h);
    if (s.alpha > 0) {
      drawCross(ctx, s);
      drawMarks(ctx, s);
      drawSnap(ctx, s);
    }
    drawPings(ctx, s.pings, now);
    if (s.alpha !== s.target || s.pings.length) this.request();
  }
}

/**
 * @param {Promise<void>|null} intro resolves when the cover-sheet intro has finished
 * @returns {(() => void)|null} stops drawing and removes listeners
 */
export function initField(intro) {
  const hero = document.querySelector('.hero');
  const canvas = hero ? hero.querySelector('.field') : null;
  const ctx = canvas ? canvas.getContext('2d') : null;
  if (!ctx) return null;
  const field = new SurveyField(hero, canvas, ctx);
  let stopped = false;
  const start = () => {
    if (!stopped) field.start();
  };
  Promise.resolve(intro).then(start, start);
  return () => {
    stopped = true;
    field.stop();
  };
}
