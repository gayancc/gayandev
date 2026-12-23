/* Generated drawings: the career elevation (A-301) and the blue-hour skyline.
   Both are drawn from the floor list in the page, so they always match the content:
   each floor is as tall as the years spent there, and the current one keeps growing. */

const NS = 'http://www.w3.org/2000/svg';
const T = { ground: 930, top: 250, left: 150, right: 400, shaftX: 414, shaftW: 28, carW: 24, carH: 28, roofH: 34 };
const DATE_RANGE = /(\d{1,2})\/(\d{4})\s*to\s*(?:(\d{1,2})\/(\d{4})|now)/i;
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/* Share of skyline windows lit once blue hour is over. */
export const LIT_SHARE = 0.72;

let tower = null;    // generated elevation: { svg, geo, carTour, roofLevel, nowYear }
let readout = null;  // lift readout wells
let lastKey = '';
let lastCode = -1;
let readingIndex = -1;
let readoutHeld = false; // true while the scroll-built tower owns the readout

function svgNode(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  Object.keys(attrs).forEach((key) => node.setAttribute(key, String(attrs[key])));
  if (parent) parent.appendChild(node);
  return node;
}

function spanYears(text, nowMonth) {
  const match = DATE_RANGE.exec(text);
  if (!match) return 0;
  const start = Number(match[2]) * 12 + Number(match[1]);
  const end = match[3] ? Number(match[4]) * 12 + Number(match[3]) : nowMonth;
  return Math.max(0.25, (end - start) / 12);
}

/* Reads the floor list (most recent first) and returns floors from the ground up. */
export function measureFloors() {
  const items = Array.from(document.querySelectorAll('.floors .floor'));
  const now = new Date();
  const nowMonth = now.getFullYear() * 12 + now.getMonth() + 1;
  const floors = items.map((li, index) => {
    const dates = li.querySelector('.dates');
    const fallback = parseFloat(li.style.getPropertyValue('--yrs')) || 1;
    const years = spanYears(dates ? dates.textContent : '', nowMonth) || fallback;
    li.style.setProperty('--yrs', years.toFixed(1));
    const levelYear = li.querySelector('.level-year');
    return {
      index,
      years,
      level: items.length - index,
      year: levelYear ? levelYear.textContent.trim() : '',
      current: li.classList.contains('floor--current'),
    };
  });
  return floors.reverse();
}

/* ---------- Career elevation ---------- */

function drawDefs(svg) {
  const defs = svgNode('defs', {}, svg);
  [['t-hatch', '#0F1B2D', 1.5], ['t-hatch-cobalt', '#2340F5', 1.2]].forEach(([id, color, width]) => {
    const pattern = svgNode('pattern', { id, width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    svgNode('line', { x1: 0, y1: 0, x2: 0, y2: 8, stroke: color, 'stroke-width': width }, pattern);
  });
}

function drawWindows(group, floor) {
  const cols = 5;
  const rows = Math.max(1, Math.round(floor.years));
  const padX = 18;
  const padY = 12;
  const gap = 10;
  const cellW = (T.right - T.left - padX * 2) / cols;
  const cellH = (floor.h - padY * 2) / rows;
  const winW = cellW - gap;
  const winH = Math.max(6, Math.min(cellH - gap, 36));
  // Bottom row first, so windows appear from the floor up while it is built.
  for (let r = rows - 1; r >= 0; r -= 1) {
    for (let c = 0; c < cols; c += 1) {
      svgNode('rect', {
        class: 't-window',
        x: (T.left + padX + c * cellW + gap / 2).toFixed(1),
        y: (floor.top + padY + r * cellH + (cellH - winH) / 2).toFixed(1),
        width: winW.toFixed(1),
        height: winH.toFixed(1),
      }, group);
    }
  }
}

function drawMarker(group, floor) {
  const marker = svgNode('g', { class: 't-marker-g' }, group);
  const y = floor.bottom;
  const x = T.left - 14;
  svgNode('line', { class: 't-level-line', x1: T.left - 44, y1: y, x2: T.left - 4, y2: y }, marker);
  svgNode('path', { class: 't-datum', d: `M${x - 6} ${y - 11}h12l-6 10z` }, marker);
  const label = svgNode('text', { class: 't-marker', x: T.left - 26, y: y - 16, 'text-anchor': 'end' }, marker);
  label.textContent = `L${floor.level} · ${floor.year}`;
}

function drawFloor(svg, floor) {
  const group = svgNode('g', {
    class: floor.current ? 't-floor is-current' : 't-floor',
    'data-index': floor.index,
    'data-level': floor.level,
    'data-year': floor.year,
    'data-h': floor.h.toFixed(1),
  }, svg);
  const box = { x: T.left, y: floor.top.toFixed(1), width: T.right - T.left, height: floor.h.toFixed(1) };
  svgNode('rect', { class: 't-walls', ...box }, group);
  svgNode('rect', { class: 't-hl', ...box }, group);
  drawWindows(group, floor);
  svgNode('line', { class: 't-slab', x1: T.left - 6, y1: floor.top.toFixed(1), x2: T.right + 6, y2: floor.top.toFixed(1) }, group);
  drawMarker(group, floor);
}

function drawRoof(svg, roofLevel) {
  const group = svgNode('g', { class: 't-roof-g' }, svg);
  svgNode('rect', { class: 't-roof', x: T.left + 16, y: roofLevel - T.roofH, width: T.right - T.left - 32, height: T.roofH }, group);
  const label = svgNode('text', { class: 't-roof-label', x: (T.left + T.right) / 2, y: roofLevel - 12, 'text-anchor': 'middle' }, group);
  label.textContent = 'Still building';
}

function drawCrane(svg, base) {
  const mast = 340;
  const jib = base - 150;
  const apex = base - 186;
  const group = svgNode('g', { class: 't-crane', 'data-x': mast, 'data-y': base }, svg);
  svgNode('line', { x1: mast - 6, y1: base, x2: mast - 6, y2: jib }, group);
  svgNode('line', { x1: mast + 6, y1: base, x2: mast + 6, y2: jib }, group);
  let lattice = `M${mast - 6} ${base}`;
  for (let y = base, i = 0; y - 16 >= jib; y -= 16, i += 1) lattice += `L${i % 2 ? mast - 6 : mast + 6} ${y - 16}`;
  svgNode('path', { class: 't-lattice', d: lattice }, group);
  svgNode('line', { x1: mast, y1: jib, x2: mast, y2: apex }, group);
  svgNode('line', { x1: 206, y1: jib, x2: 522, y2: jib }, group);
  svgNode('path', { d: `M206 ${jib}L${mast} ${apex}L522 ${jib}` }, group);
  svgNode('line', { x1: 486, y1: jib, x2: 486, y2: jib + 58 }, group);
  svgNode('rect', { class: 't-hook', x: 480, y: jib + 58, width: 12, height: 10 }, group);
  svgNode('rect', { class: 't-hook', x: 210, y: jib + 3, width: 28, height: 14 }, group);
}

function drawCar(svg, roofLevel) {
  const build = svgNode('g', { class: 'car-build' }, svg);
  const tour = svgNode('g', { class: 'car-tour' }, build);
  const car = svgNode('g', { class: 't-car' }, tour);
  svgNode('rect', { x: T.shaftX + 2, y: roofLevel - T.carH, width: T.carW, height: T.carH }, car);
  svgNode('circle', { cx: T.shaftX + 2 + T.carW / 2, cy: roofLevel - T.carH + 7, r: 3.5 }, car);
  return tour;
}

function well(items) {
  const node = document.createElement('span');
  node.className = 'well';
  const strip = document.createElement('span');
  items.forEach((text) => {
    const item = document.createElement('b');
    item.textContent = text;
    strip.appendChild(item);
  });
  node.appendChild(strip);
  return { node, strip };
}

function buildReadout(levels) {
  const host = document.querySelector('.lift-read');
  if (!host) return;
  const codes = ['G', ...Array.from({ length: levels }, (_, i) => String(i + 1)), 'R'];
  const level = well(codes);
  const digits = [0, 1, 2, 3].map(() => well(DIGITS));
  const dot = document.createElement('span');
  dot.className = 'lift-dot';
  dot.textContent = '·';
  const arrow = document.createElement('span');
  arrow.className = 'lift-arrow';
  arrow.textContent = '▲';
  host.textContent = '';
  host.append(level.node, dot, ...digits.map((d) => d.node), arrow);
  readout = { codes, level, digits, arrow };
}

/* Sets the lift readout: code is 'G', a level number or 'R'. Rolls like an odometer
   (CSS transition, which the no-motion styles make instant). */
export function setReadout(code, year) {
  if (!readout) return;
  const key = `${code}|${year}`;
  if (key === lastKey) return;
  const index = Math.max(0, readout.codes.indexOf(String(code)));
  if (lastCode >= 0 && index !== lastCode) readout.arrow.textContent = index > lastCode ? '▲' : '▼';
  lastKey = key;
  lastCode = index;
  readout.level.strip.style.transform = `translateY(${-index}em)`;
  String(year).padStart(4, '0').slice(-4).split('').forEach((digit, i) => {
    readout.digits[i].strip.style.transform = `translateY(${-Number(digit)}em)`;
  });
}

/* Marks the floor being read (list index, most recent first) or -1 for the roof,
   and sends the hoist car there. */
export function setReading(index) {
  readingIndex = index;
  if (!tower) return;
  const floor = tower.geo.find((g) => g.index === index);
  tower.svg.querySelectorAll('.t-floor').forEach((node) => {
    node.classList.toggle('is-reading', Boolean(floor) && Number(node.dataset.index) === index);
  });
  const offset = floor ? floor.bottom - tower.roofLevel : 0;
  tower.carTour.style.transform = `translateY(${offset.toFixed(1)}px)`;
  if (readoutHeld) return;
  if (floor) setReadout(floor.level, floor.year);
  else setReadout('R', tower.nowYear);
}

export function refreshReading() {
  setReading(readingIndex);
}

/* While the desktop build is still in progress its scroll position names the level,
   so the floor list must not overwrite the readout. */
export function holdReadout(held) {
  if (held === readoutHeld) return;
  readoutHeld = held;
  if (!held) refreshReading();
}

export function buildTower(floors) {
  const svg = document.querySelector('.tower');
  if (!svg || !floors.length) return;
  const total = floors.reduce((sum, f) => sum + f.years, 0);
  const unit = (T.ground - T.top) / total;
  let y = T.ground;
  const geo = floors.map((floor) => {
    const h = Math.max(30, floor.years * unit);
    const placed = { ...floor, bottom: y, top: y - h, h };
    y -= h;
    return placed;
  });
  const roofLevel = y;
  svg.textContent = '';
  drawDefs(svg);
  svgNode('rect', { class: 't-ghost', x: T.left, y: roofLevel - 150, width: T.right - T.left, height: T.ground - roofLevel + 150 }, svg);
  svgNode('rect', { class: 't-ground-hatch', x: 24, y: T.ground, width: 512, height: 44 }, svg);
  svgNode('line', { class: 't-ground-line', x1: 24, y1: T.ground, x2: 536, y2: T.ground }, svg);
  svgNode('rect', { class: 't-shaft', x: T.shaftX, y: roofLevel - T.roofH, width: T.shaftW, height: T.ground - roofLevel + T.roofH }, svg);
  geo.forEach((floor) => drawFloor(svg, floor));
  drawRoof(svg, roofLevel);
  drawCrane(svg, roofLevel - T.roofH);
  const carTour = drawCar(svg, roofLevel);
  svg.dataset.carRise = (T.ground - roofLevel).toFixed(1);
  tower = { svg, geo, carTour, roofLevel, nowYear: String(new Date().getFullYear()) };
  buildReadout(geo.length);
  setReading(readingIndex);
}

/* ---------- Blue-hour skyline ---------- */

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function windowGrid(svg, box, windows, cols) {
  const rows = Math.max(1, Math.min(7, Math.floor((box.h - 14) / 24)));
  const cellW = (box.w - 16) / cols;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      windows.push(svgNode('rect', {
        class: 's-window',
        x: (box.x + 8 + c * cellW + (cellW - 8) / 2).toFixed(1),
        y: (box.y + 12 + r * 24).toFixed(1),
        width: 8,
        height: 11,
      }, svg));
    }
  }
}

function drawBlocks(svg, ground, rand, windows) {
  let x = -12;
  while (x < 1600) {
    if (x >= 640 && x < 930) {
      x = 930 + Math.floor(rand() * 16);
      continue;
    }
    let w = 52 + Math.floor(rand() * 84);
    if (x < 640 && x + w > 640) w = 640 - x;
    if (w >= 34) {
      const h = 70 + Math.floor(rand() * 180);
      svgNode('rect', { class: 's-bldg', x, y: ground - h, width: w, height: h + 2 }, svg);
      windowGrid(svg, { x, y: ground - h, w, h }, windows, Math.max(1, Math.min(4, Math.floor((w - 12) / 20))));
    }
    x += w + 8 + Math.floor(rand() * 20);
  }
}

/* The as-built tower in the skyline, with its current floor lit. */
function drawSkylineTower(svg, floors, ground, windows) {
  const total = floors.reduce((sum, f) => sum + f.years, 0);
  const unit = 230 / total;
  let y = ground;
  floors.forEach((floor) => {
    const h = Math.max(14, floor.years * unit);
    const box = { x: 690, y: y - h, w: 100, h };
    svgNode('rect', { class: floor.current ? 's-tower-current' : 's-tower', x: box.x, y: box.y.toFixed(1), width: box.w, height: h.toFixed(1) }, svg);
    if (!floor.current) windowGrid(svg, box, windows, 3);
    y -= h;
  });
  svgNode('rect', { class: 's-roof', x: 702, y: (y - 16).toFixed(1), width: 76, height: 16 }, svg);
}

/* The empty plot next door: its windows light when someone sends a message. */
function drawPlot(svg, ground) {
  const x = 804;
  const w = 86;
  const h = 196;
  svgNode('rect', { class: 's-plot', x, y: ground - h, width: w, height: h }, svg);
  const rows = 7;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const node = svgNode('rect', { class: 's-plot-window', x: x + 12 + c * 24, y: ground - h + 14 + r * 26, width: 14, height: 12 }, svg);
      node.style.setProperty('--i', String((rows - 1 - r) * 3 + c));
    }
  }
}

export function buildSkyline(floors) {
  const svg = document.querySelector('.skyline');
  if (!svg) return;
  const rand = seeded(20140401);
  const ground = 352;
  const windows = [];
  svg.textContent = '';
  drawBlocks(svg, ground, rand, windows);
  if (floors.length) drawSkylineTower(svg, floors, ground, windows);
  drawPlot(svg, ground);
  svgNode('rect', { class: 's-ground', x: 0, y: ground, width: 1600, height: 16 }, svg);
  // Seeded shuffle: the order in which windows light at blue hour.
  const order = windows.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const lit = Math.round(windows.length * LIT_SHARE);
  order.forEach((windowIndex, rank) => {
    windows[windowIndex].dataset.order = String(rank);
    windows[windowIndex].classList.toggle('is-lit', rank < lit);
  });
}
