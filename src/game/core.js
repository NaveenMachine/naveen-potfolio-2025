// Low-level pixel-art helpers: seeded randomness, noise, canvas primitives, and a tiny bitmap font.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 2D value noise in [0, 1].
export function makeNoise(seed) {
  const r = rng(seed);
  const size = 64;
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = r();
  const at = (x, y) => grid[((y & 63) * size) + (x & 63)];
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = smooth(x - x0);
    const fy = smooth(y - y0);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return a + (b - a) * fy;
  };
}

export const BAYER = [0, 0.5, 0.75, 0.25];
export const bayer = (x, y) => BAYER[(x & 1) + ((y & 1) << 1)];

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function px(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

export function dither(ctx, x, y, w, h, color, phase = 0) {
  ctx.fillStyle = color;
  for (let j = 0; j < h; j++) {
    for (let i = (j + phase) & 1; i < w; i += 2) ctx.fillRect(x + i, y + j, 1, 1);
  }
}

export function line(ctx, x0, y0, x1, y1, color, thick = 1) {
  ctx.fillStyle = color;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    ctx.fillRect(x0, y0, thick, thick);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// Filled triangle rising to a point at (cx, top).
export function gable(ctx, cx, top, halfW, h, color) {
  ctx.fillStyle = color;
  for (let j = 0; j <= h; j++) {
    const w = Math.round((halfW * j) / h);
    ctx.fillRect(Math.round(cx - w), top + j, w * 2 + 1, 1);
  }
}

export function disc(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6));
    ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}

// Brick wall with mortar lines and per-brick tint variation.
export function brickWall(ctx, x, y, w, h, r, pal) {
  const { base, light, dark, mortar } = pal;
  rect(ctx, x, y, w, h, base);
  for (let row = 0; row * 3 < h; row++) {
    const yy = y + row * 3;
    const off = (row & 1) * 3;
    for (let bx = -off; bx < w; bx += 6) {
      const v = r();
      if (v < 0.18) rect(ctx, x + Math.max(0, bx), yy, Math.min(5, w - Math.max(0, bx)), 2, light);
      else if (v < 0.32) rect(ctx, x + Math.max(0, bx), yy, Math.min(5, w - Math.max(0, bx)), 2, dark);
      if (bx + 5 >= 0 && bx + 5 < w && r() < 0.55) px(ctx, x + bx + 5, yy, mortar);
    }
    if ((row * 3 + 2) < h && r() < 0.9) dither(ctx, x, yy + 2, w, 1, mortar, row & 1);
  }
}

// Cut stone wall: large blocks with subtle joints.
export function stoneWall(ctx, x, y, w, h, r, pal, bw = 10, bh = 5) {
  const { base, light, dark, joint } = pal;
  rect(ctx, x, y, w, h, base);
  for (let row = 0; row * bh < h; row++) {
    const yy = y + row * bh;
    const off = (row & 1) * Math.floor(bw / 2);
    for (let bx = -off; bx < w; bx += bw) {
      const v = r();
      const x0 = Math.max(0, bx);
      const ww = Math.min(bw - 1, w - x0);
      if (v < 0.2) rect(ctx, x + x0, yy, ww, bh - 1, light);
      else if (v < 0.32) rect(ctx, x + x0, yy, ww, bh - 1, dark);
      if (bx + bw - 1 < w && bx + bw - 1 >= 0) rect(ctx, x + bx + bw - 1, yy, 1, bh - 1, joint);
    }
    if (yy + bh - 1 < y + h) rect(ctx, x, yy + bh - 1, w, 1, joint);
  }
}

// A framed window. Pushes its rect into `lights` so it can glow at night.
export function windowPane(ctx, x, y, w, h, opts = {}) {
  const { frame = '#efe4c8', glass = '#7ea8d6', hi = '#b9d4ef', dark = '#56739c', lights, mullion = true } = opts;
  rect(ctx, x - 1, y - 1, w + 2, h + 2, frame);
  rect(ctx, x, y, w, h, glass);
  rect(ctx, x, y + h - Math.max(1, Math.floor(h / 4)), w, Math.max(1, Math.floor(h / 4)), dark);
  // diagonal glint
  for (let i = 0; i < Math.min(w, h) - 1; i += 1) {
    if (i < 3) px(ctx, x + 1 + i, y + h - 3 - i - Math.floor(h / 4), hi);
  }
  if (mullion && w >= 5) rect(ctx, x + Math.floor(w / 2), y, 1, h, frame);
  if (mullion && h >= 9) rect(ctx, x, y + Math.floor(h / 2), w, 1, frame);
  if (lights) lights.push({ x, y, w, h });
}

// Semicircular arched glass.
export function archWindow(ctx, cx, cy, r, opts = {}) {
  const { frame = '#efe4c8', glass = '#7ea8d6', hi = '#b9d4ef', spokes = 4 } = opts;
  for (let y = -r - 1; y <= 0; y++) {
    for (let x = -r - 1; x <= r + 1; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= r - 0.5) px(ctx, cx + x, cy + y, (x + y) % 7 === 0 ? hi : glass);
      else if (d <= r + 1.2) px(ctx, cx + x, cy + y, frame);
    }
  }
  for (let s = 1; s < spokes; s++) {
    const a = Math.PI + (Math.PI * s) / spokes;
    line(ctx, cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, frame);
  }
  rect(ctx, cx - r, cy, r * 2 + 1, 1, frame);
}

// ---------------------------------------------------------------------------
// Tiny variable-width bitmap font (5px tall) for signs drawn into the scene.
const G = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['10001', '11011', '10101', '10001', '10001'], N: ['1001', '1101', '1011', '1001', '1001'],
  O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '110', '011'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  W: ['10001', '10001', '10101', '11011', '10001'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'],
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'],
  2: ['110', '001', '010', '100', '111'], 3: ['110', '001', '010', '001', '110'],
  4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '110', '001', '110'],
  6: ['011', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '110'],
  ' ': ['00', '00', '00', '00', '00'], '.': ['0', '0', '0', '0', '1'],
  '-': ['00', '00', '11', '00', '00'], '!': ['1', '1', '1', '0', '1'],
  '/': ['001', '001', '010', '100', '100'], ':': ['0', '1', '0', '1', '0'],
};

export function textWidth(text, spacing = 1) {
  let w = 0;
  for (const ch of text.toUpperCase()) w += (G[ch] || G[' '])[0].length + spacing;
  return w - spacing;
}

export function drawText(ctx, text, x, y, color, spacing = 1, scale = 1) {
  ctx.fillStyle = color;
  let cx = Math.round(x);
  for (const ch of text.toUpperCase()) {
    const g = G[ch] || G[' '];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < g[row].length; col++) {
        if (g[row][col] === '1') ctx.fillRect(cx + col * scale, Math.round(y) + row * scale, scale, scale);
      }
    }
    cx += (g[0].length + spacing) * scale;
  }
  return cx - x;
}

// Engraved text: dark letters with a light lip underneath.
export function engrave(ctx, text, cx, y, dark, light, spacing = 1) {
  const w = textWidth(text, spacing);
  const x = Math.round(cx - w / 2);
  drawText(ctx, text, x, y + 1, light, spacing);
  drawText(ctx, text, x, y, dark, spacing);
  return { x, w };
}

// Render a grid of characters into a canvas using a palette map.
export function gridSprite(rows, palette, flip = false) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const [c, ctx] = makeCanvas(w, h);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = palette[row[x]];
      if (col) px(ctx, flip ? w - 1 - x : x, y, col);
    }
  });
  return c;
}
