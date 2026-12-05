// Procedurally generated sprites: foliage, clouds, characters, and props.
import { rng, makeNoise, makeCanvas, rect, px, line, bayer, gridSprite } from './core.js';

const RAMPS = {
  green: ['#b7dd6c', '#8dc254', '#6aa942', '#4d8a34', '#335f26'],
  lime: ['#cde373', '#a6cb57', '#80ae44', '#5d8c36', '#3e6528'],
  orange: ['#fcd36d', '#f3a545', '#da7c34', '#b05a2b', '#7e3f22'],
  red: ['#f48e5e', '#d95c40', '#b34034', '#852f2a', '#5c201f'],
  yellow: ['#fce688', '#f1c853', '#d3a036', '#a3752b', '#735222'],
};
const AUTUMN = new Set(['orange', 'red', 'yellow']);
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const RAMP_NAMES = Object.keys(RAMPS);
const RAMP_RGB = RAMP_NAMES.map((k) => RAMPS[k].map(hexRgb));

// Deciduous tree built from overlapping leaf clumps. Each clump is lit from the
// top-left and has a shadowed lower-right rim, so clumps read as separate masses.
// Autumn colour comes in coherent patches rather than speckle.
// The returned canvas carries `canopy` (bounding box) and `leafColors` for falling leaves.
export function makeTree({ seed = 1, cw = 48, ch = 44, trunkH = 26, trunkW = 4, autumn = 0.4, alt = 'orange', flip = false }) {
  const r = rng(seed);
  const patch = makeNoise(seed * 13 + 5);
  const fine = makeNoise(seed * 7 + 1);
  const W = cw + 4;
  const H = Math.round(ch * 0.78 + trunkH);
  const [c, ctx] = makeCanvas(W, H);
  const cx = W / 2;
  const R = Math.min(cw, ch);
  const dir = flip ? -1 : 1;

  // Clumps inside an ellipse, plus a core clump so the middle never shows gaps.
  const clumps = [];
  const count = Math.min(26, Math.max(5, Math.round((cw * ch) / 240)));
  const ex = cw * 0.5 - 2;
  const ey = ch * 0.5 - 2;
  for (let k = 0; k < count; k++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const rad = R * (0.16 + r() * 0.11);
    clumps.push({
      x: cx + Math.cos(a) * d * Math.max(1, ex - rad * 0.75),
      y: ch * 0.5 + Math.sin(a) * d * Math.max(1, ey - rad * 0.75),
      r: rad,
    });
  }
  clumps.push({ x: cx, y: ch * 0.56, r: R * 0.3 });
  clumps.sort((a, b) => a.y - b.y);
  for (const q of clumps) {
    const v = patch(q.x / 15 + 3, q.y / 15);
    q.ramp = v < autumn ? (r() < 0.22 ? 'yellow' : alt) : (r() < 0.3 ? 'lime' : 'green');
    q.ri = RAMP_NAMES.indexOf(q.ramp);
  }

  // Trunk and branches (drawn first; they peek between clumps).
  if (trunkH > 0) {
    const tx = Math.round(cx - trunkW / 2);
    const ty = Math.round(ch * 0.5);
    for (let y = ty; y < H; y++) {
      const flare = y > H - 3 ? 1 : 0;
      rect(ctx, tx - flare, y, Math.ceil(trunkW / 2) + flare, 1, '#6a4630');
      rect(ctx, tx + Math.ceil(trunkW / 2), y, Math.floor(trunkW / 2) + flare, 1, '#432a1b');
      if ((y * 7 + seed) % 5 === 0) px(ctx, tx + 1 + (y % Math.max(1, trunkW - 1)), y, '#2f1d12');
    }
    const low = clumps.filter((q) => q.y > ch * 0.45).slice(0, 5);
    for (const q of low) {
      line(ctx, cx, ty + ch * 0.18, q.x, q.y, '#4d3220', trunkW > 8 ? 2 : 1);
    }
  }

  // Canopy: rasterise clumps back-to-front into ramp/level maps.
  const rows = Math.min(ch, H);
  const rampMap = new Int8Array(W * rows).fill(-1);
  const levelMap = new Int8Array(W * rows);
  for (const q of clumps) {
    const x0 = Math.max(0, Math.floor(q.x - q.r - 2));
    const x1 = Math.min(W - 1, Math.ceil(q.x + q.r + 2));
    const y0 = Math.max(0, Math.floor(q.y - q.r - 2));
    const y1 = Math.min(rows - 1, Math.ceil(q.y + q.r + 2));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - q.x;
        const dy = y + 0.5 - q.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const edge = (fine(x / 2.1, y / 2.1) - 0.5) * 0.28 * q.r;
        if (dist > q.r + edge) continue;
        const lx = (dx / q.r) * dir;
        const ly = dy / q.r;
        let t = 0.48 + lx * 0.3 + ly * 0.42;
        t += (fine(x / 1.5 + 40, y / 1.5) - 0.5) * 0.5;
        if (dist > q.r * 0.76 && lx * 0.6 + ly > 0.15) t += 0.3;
        const level = Math.max(0, Math.min(4, Math.floor(t * 4 + bayer(x, y) * 0.8 - 0.25)));
        const i = y * W + x;
        rampMap[i] = q.ri;
        levelMap[i] = level;
      }
    }
  }

  const img = ctx.getImageData(0, 0, W, H);
  const out = img.data;
  const filled = (x, y) => x >= 0 && y >= 0 && x < W && y < rows && rampMap[y * W + x] >= 0;
  let bx0 = W, bx1 = 0, by0 = rows, by1 = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const ri = rampMap[i];
      if (ri < 0) continue;
      let level = levelMap[i];
      const depth = y / ch;
      if (depth > 0.78 && bayer(x, y) < (depth - 0.78) * 2) level += 1;
      if (!filled(x, y + 1)) level = Math.max(level, 3);
      else if (!filled(x, y - 1) || !filled(x - dir, y)) level = Math.max(0, level - 1);
      level = Math.min(4, level);
      let [R8, G8, B8] = RAMP_RGB[ri][level];
      if (level >= 2 && r() < 0.005) { R8 = 38; G8 = 38; B8 = 26; }
      const o = i * 4;
      out[o] = R8; out[o + 1] = G8; out[o + 2] = B8; out[o + 3] = 255;
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
    }
  }
  ctx.putImageData(img, 0, 0);

  c.canopy = { x0: bx0, x1: bx1, y0: by0, y1: by1 };
  const autumnClumps = clumps.filter((q) => AUTUMN.has(q.ramp));
  const pool = autumnClumps.length ? autumnClumps.concat(clumps.slice(0, 2)) : clumps;
  c.leafColors = pool.map((q) => [RAMPS[q.ramp][1], RAMPS[q.ramp][3]]);
  return c;
}

// Leafless tree with recursive branches.
export function makeBareTree({ seed = 3, w = 46, h = 60 }) {
  const r = rng(seed);
  const [c, ctx] = makeCanvas(w, h);
  const branch = (x, y, a, len, depth) => {
    const x2 = x + Math.cos(a) * len;
    const y2 = y + Math.sin(a) * len;
    line(ctx, x, y, x2, y2, depth > 2 ? '#4a3122' : '#3a2619', depth > 3 ? 2 : 1);
    if (depth <= 0) {
      if (r() < 0.25) px(ctx, x2, y2, '#e0913a');
      return;
    }
    const n = 2 + (r() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(x2, y2, a + (r() - 0.5) * 1.3, len * (0.62 + r() * 0.15), depth - 1);
  };
  rect(ctx, w / 2 - 1, h - 22, 3, 22, '#4a3122');
  branch(w / 2, h - 20, -Math.PI / 2, h * 0.22, 5);
  return c;
}

export function makeBush({ seed = 5, w = 22, h = 14, alt = 'yellow', autumn = 0.6 }) {
  return makeTree({ seed, cw: w, ch: h, trunkH: 0, trunkW: 0, autumn, alt });
}

export function makeCloud({ seed = 2, w = 60, h = 22 }) {
  const r = rng(seed);
  const [c, ctx] = makeCanvas(w, h);
  const blobs = [];
  const count = 4 + Math.floor(r() * 3);
  for (let i = 0; i < count; i++) {
    const bx = w * (0.18 + (i / (count - 1)) * 0.64) + (r() - 0.5) * 6;
    const rad = h * (0.3 + r() * 0.3) * (1 - Math.abs(i / (count - 1) - 0.5) * 0.7);
    blobs.push({ x: bx, y: h - rad - 2, r: rad });
  }
  const flatY = h - 3;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (y > flatY) continue;
      const inBody = x >= w * 0.14 && x <= w * 0.86 && y >= h * 0.5;
      if (!inBody && !blobs.some((b) => (x - b.x) ** 2 + (y - b.y) ** 2 <= b.r * b.r)) continue;
      const fromBottom = flatY - y;
      let col = '#ffffff';
      if (fromBottom < 2) col = '#c7d6ee';
      else if (fromBottom < 4) col = bayer(x, y) > 0.4 ? '#c7d6ee' : '#e8eff9';
      else if (fromBottom < 6) col = bayer(x, y) > 0.6 ? '#e8eff9' : '#ffffff';
      px(ctx, x, y, col);
    }
  }
  return c;
}

// ---------------------------------------------------------------------------
// Naveen: front-facing, curly hair, scarlet hoodie, jeans.
const NAVEEN_PAL = {
  k: '#2b1d1a', h: '#1d1512', H: '#46342b', s: '#b67d54', S: '#94603e', e: '#161010',
  m: '#7d3e31', r: '#bf2d33', R: '#8a1d22', g: '#ece6da', j: '#34466e', J: '#263352', b: '#3a2a22',
};
const NAVEEN_TOP = [
  '..kk.kk.kk..',
  '.khhkhhkhhk.',
  '.khHhhHhhHk.',
  'khhhhhhhhhhk',
  'khHhhhhhhHhk',
  'khhsssssshhk',
  '.ksessssesk.',
  '.kssssssssk.',
  '..ksssmssk..',
  '...kssssk...',
  '.kkrrsSrrkk.',
  'krrrgrrgrrrk',
  'krrrgrrgrrrk',
  'krRrrrrrrRrk',
  'krRrrrrrrRrk',
  'ksRrrrrrrRsk',
  '.kkRRRRRRkk.',
  '...jjjjjj...',
];
const LEGS = {
  idle: ['...jj..jj...', '...jj..jj...', '...JJ..JJ...', '..bbb..bbb..'],
  a: ['...jj..jj...', '..jj....jj..', '..JJ....JJ..', '.bbb....bbb.'],
  b: ['....jjjj....', '....jjjj....', '....JJJJ....', '...bbbbbb...'],
};

export function makeNaveen() {
  const blinkTop = NAVEEN_TOP.map((row, i) => (i === 6 ? row.replace(/e/g, 's') : row));
  return {
    idle: gridSprite([...NAVEEN_TOP, ...LEGS.idle], NAVEEN_PAL),
    blink: gridSprite([...blinkTop, ...LEGS.idle], NAVEEN_PAL),
    a: gridSprite([...NAVEEN_TOP, ...LEGS.a], NAVEEN_PAL),
    b: gridSprite([...NAVEEN_TOP, ...LEGS.b], NAVEEN_PAL),
  };
}

// Students walking around campus.
const NPC_TOP = [
  '..hhh..',
  '.hhhhh.',
  '.hhsss.',
  '..sss..',
  '.kccc..',
  '.kcccc.',
  '.kccsc.',
  '.kccsc.',
  '..ccc..',
  '..ppp..',
];
const NPC_LEGS = {
  a: ['..p.p..', '.p...p.', '.p...p.', 'bb...bb'],
  b: ['..pp...', '..pp...', '..pp...', '..bbb..'],
};
const SKINS = ['#f1c7a0', '#d9a77c', '#b67d54', '#8d5a3b', '#6b4029'];
const HAIRS = ['#1d1512', '#3b2a1e', '#6b4a2b', '#c9a15a', '#2a2420', '#8a3b22'];
const SHIRTS = ['#bf2d33', '#bf2d33', '#9aa3ab', '#1f2a44', '#f0ece2', '#2d6b4f', '#bf2d33', '#3a3f4b'];
const PANTS = ['#34466e', '#2a2a30', '#5b5f6b', '#c8b48e', '#34466e'];
const PACKS = ['#2a2a30', '#9aa3ab', '#7a2a22', '#3a4a6a'];

export function makeStudent(seed) {
  const r = rng(seed * 31 + 7);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const pal = { h: pick(HAIRS), s: pick(SKINS), c: pick(SHIRTS), p: pick(PANTS), b: '#2a221e', k: pick(PACKS) };
  const top = r() < 0.35 ? NPC_TOP.map((row, i) => (i === 3 || i === 4 ? 'h' + row.slice(1) : row)).map((row, i) => (i === 3 ? '.hsss..' : row)) : NPC_TOP;
  const make = (flip) => ({
    a: gridSprite([...top, ...NPC_LEGS.a], pal, flip),
    b: gridSprite([...top, ...NPC_LEGS.b], pal, flip),
  });
  return { right: make(false), left: make(true) };
}

const SQUIRREL = [
  'tt.......',
  'ttt...bb.',
  'tt...bbbb',
  't...bbbkb',
  't.bbbbbbb',
  '.tbbbbbb.',
  '..b..b.b.',
];
const SQUIRREL_HOP = [
  'tt.......',
  'ttt...bb.',
  'tt...bbbb',
  't...bbbkb',
  't.bbbbbbb',
  '.tbbbbbb.',
  '.b.....b.',
];
export function makeSquirrel() {
  const pal = { t: '#c98b4f', b: '#9a6234', k: '#1a1210' };
  return {
    right: [gridSprite(SQUIRREL, pal), gridSprite(SQUIRREL_HOP, pal)],
    left: [gridSprite(SQUIRREL, pal, true), gridSprite(SQUIRREL_HOP, pal, true)],
  };
}

export function makeLamp() {
  const [c, ctx] = makeCanvas(5, 24);
  rect(ctx, 2, 3, 1, 19, '#2b2d38');
  rect(ctx, 1, 0, 3, 1, '#2b2d38');
  rect(ctx, 1, 1, 3, 2, '#f3e6b2');
  rect(ctx, 0, 3, 5, 1, '#2b2d38');
  rect(ctx, 1, 22, 3, 2, '#2b2d38');
  return c;
}

export function makeBench() {
  const [c, ctx] = makeCanvas(14, 7);
  rect(ctx, 0, 0, 14, 1, '#7a4f30');
  rect(ctx, 0, 2, 14, 1, '#7a4f30');
  rect(ctx, 0, 4, 14, 1, '#93613b');
  rect(ctx, 1, 5, 1, 2, '#2b2d38');
  rect(ctx, 12, 5, 1, 2, '#2b2d38');
  rect(ctx, 1, 0, 1, 5, '#2b2d38');
  rect(ctx, 12, 0, 1, 5, '#2b2d38');
  return c;
}

export function makeBell() {
  return gridSprite(
    ['...k...', '..yyy..', '.yYyyy.', '.yYyyy.', '.yYyyy.', 'yyyyyyy', '...d...'],
    { k: '#3a2a22', y: '#d9a83a', Y: '#f4d27a', d: '#7a5a1e' },
  );
}

export function makeBird() {
  return [
    gridSprite(['k...k', '.k.k.', '..k..'], { k: '#1f2433' }),
    gridSprite(['.....', 'kk.kk', '..k..'], { k: '#1f2433' }),
  ];
}
