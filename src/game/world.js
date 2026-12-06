// World layout: where each stop sits and every static layer of the campus.
import { rng, makeNoise, makeCanvas, rect, px, dither, bayer } from './core.js';
import {
  makeTree, makeBareTree, makeBush, makeCloud, makeLamp, makeBench, makeStudent, makeSquirrel, makeBird,
} from './sprites.js';
import {
  theOval, ohioUnion, thompsonLibrary, dreeseLabs, industry, mirrorLake, ohioStadium, ortonHall,
} from './landmarks.js';
import { STOP_META } from '../data/stops.js';

const BUILDERS = {
  home: theOval, about: ohioUnion, skills: thompsonLibrary, research: dreeseLabs,
  industry, projects: mirrorLake, rivalry: ohioStadium, contact: ortonHall,
};
const WIDTHS = { home: 420, about: 330, skills: 320, research: 240, industry: 300, projects: 380, rivalry: 440, contact: 230 };
const GAP = 170;

export const Y = {
  lawn: 150,
  backPath: 186,
  pathTop: 222,
  pathBottom: 233,
  feet: 230,
};

export function stopPositions() {
  const xs = [];
  let x = 0;
  STOP_META.forEach((s, i) => {
    if (i > 0) x += WIDTHS[STOP_META[i - 1].id] / 2 + GAP + WIDTHS[s.id] / 2;
    xs.push(x);
  });
  return xs;
}

function farLayer(x0, x1, industryX) {
  const w = Math.ceil(x1 - x0);
  const h = 70;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(404);
  const baseY = h - 2;
  // distant treeline clumps
  const n = makeNoise(17);
  for (let x = 0; x < w; x++) {
    const top = baseY - 8 - Math.round(n(x / 9, 0) * 10);
    for (let y = top; y < h; y++) px(ctx, x, y, bayer(x, y) + (y - top) / 20 > 0.9 ? '#7ea36e' : '#8db37d');
  }
  let x = 0;
  while (x < w) {
    const bw = 34 + Math.floor(r() * 56);
    const bh = 18 + Math.floor(r() * 24);
    if (r() < 0.62) {
      const brick = r() < 0.55;
      const wall = brick ? '#c49e90' : '#d7cebd';
      const win = brick ? '#a8b6c8' : '#b2bfcf';
      rect(ctx, x, baseY - bh, bw, bh, wall);
      rect(ctx, x, baseY - bh - 2, bw, 2, '#9ea3b0');
      for (let yy = baseY - bh + 4; yy < baseY - 4; yy += 6) {
        for (let xx = x + 3; xx < x + bw - 3; xx += 5) rect(ctx, xx, yy, 2, 3, win);
      }
    }
    x += bw + 8 + Math.floor(r() * 30);
  }
  // Columbus skyline behind the industry stop
  const sx = Math.round(industryX * 0.5 - x0);
  const towers = [
    [-110, 18, 44], [-88, 14, 56], [-70, 20, 38], [-46, 16, 70], [-26, 22, 50], [0, 12, 86],
    [16, 18, 62], [38, 14, 74], [56, 22, 46], [82, 16, 58], [100, 20, 40],
  ];
  towers.forEach(([dx, tw, th], i) => {
    const tx = sx + dx;
    const col = i % 2 ? '#9fb0c8' : '#8fa2bd';
    rect(ctx, tx, baseY - th, tw, th, col);
    for (let yy = baseY - th + 3; yy < baseY - 3; yy += 4) dither(ctx, tx + 2, yy, tw - 4, 1, '#b3c2d6', yy & 1);
  });
  // Art-deco tower (the tall one)
  const lt = sx + 2;
  rect(ctx, lt + 2, baseY - 96, 8, 10, '#8fa2bd');
  rect(ctx, lt + 4, baseY - 104, 4, 8, '#8fa2bd');
  rect(ctx, lt + 5, baseY - 110, 2, 6, '#8fa2bd');
  return { c, x0 };
}

function hillsLayer(x0, x1) {
  const w = Math.ceil(x1 - x0);
  const h = 56;
  const [c, ctx] = makeCanvas(w, h);
  for (let x = 0; x < w; x++) {
    const X = x + x0;
    const back = Math.round(16 + Math.sin(X / 47) * 6 + Math.sin(X / 13 + 1) * 3 + Math.sin(X / 5.3) * 1.2);
    const front = Math.round(30 + Math.sin(X / 61 + 2) * 7 + Math.sin(X / 17) * 3 + Math.abs(Math.sin(X / 4.1)) * 2);
    for (let y = back; y < h; y++) px(ctx, x, y, '#9cc0a0');
    for (let y = front; y < h; y++) px(ctx, x, y, (y - front) < 2 && bayer(x, y) > 0.3 ? '#93ba8a' : '#84ad7c');
  }
  return { c, x0 };
}

function lawnTile() {
  const w = 128;
  const h = 140;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(9);
  const n = makeNoise(31);
  for (let y = 0; y < h; y++) {
    const stripe = Math.floor((y + 4) / 11) % 2 === 0;
    for (let x = 0; x < w; x++) {
      const v = n(x / 5, y / 4) + (r() - 0.5) * 0.5;
      let col = stripe ? '#86c255' : '#7ab74c';
      if (v > 0.78) col = '#98cf62';
      else if (v < 0.25) col = '#68a443';
      if (r() < 0.012) col = ['#e39a3c', '#f2c25a', '#c9562f'][Math.floor(r() * 3)];
      px(ctx, x, y, col);
    }
  }
  return c;
}

function pathTile(h, seed) {
  const [c, ctx] = makeCanvas(32, h);
  const r = rng(seed);
  rect(ctx, 0, 0, 32, h, '#eadfc5');
  for (let i = 0; i < 26; i++) px(ctx, Math.floor(r() * 32), 1 + Math.floor(r() * (h - 2)), r() < 0.5 ? '#d6c7a6' : '#f6eedb');
  rect(ctx, 0, 0, 32, 1, '#c9b892');
  rect(ctx, 0, h - 1, 32, 1, '#b9a681');
  return c;
}

function walkway(door, fromY, toY, seed) {
  const r = rng(seed);
  const topW = door.w;
  const botW = door.w + 26;
  const h = toY - fromY;
  const [c, ctx] = makeCanvas(botW + 2, h);
  for (let y = 0; y < h; y++) {
    const ww = Math.round(topW + ((botW - topW) * y) / h);
    const x = Math.round((botW - ww) / 2) + 1;
    rect(ctx, x, y, ww, 1, '#eadfc5');
    px(ctx, x, y, '#c9b892');
    px(ctx, x + ww - 1, y, '#c9b892');
    for (let k = 0; k < 2; k++) if (r() < 0.6) px(ctx, x + 1 + Math.floor(r() * (ww - 2)), y, r() < 0.5 ? '#d6c7a6' : '#f6eedb');
  }
  return c;
}

export function buildWorld() {
  const xs = stopPositions();
  const stops = STOP_META.map((meta, i) => {
    const lm = BUILDERS[meta.id]();
    return { ...meta, x: xs[i], lm: { ...lm, left: Math.round(xs[i] - lm.w / 2), top: lm.bottom - lm.h } };
  });
  const minX = xs[0] - 700;
  const maxX = xs[xs.length - 1] + 700;
  const r = rng(2026);

  const industryX = stops.find((s) => s.id === 'industry').x;
  const far = farLayer(minX * 0.5 - 500, maxX * 0.5 + 500, industryX);
  const hills = hillsLayer(minX * 0.3 - 500, maxX * 0.3 + 500);
  const clouds = Array.from({ length: 5 }, (_, i) => makeCloud({ seed: 50 + i, w: 44 + i * 9, h: 16 + (i % 3) * 4 }));

  // Walkways from each door to the main path
  const walkways = stops
    .filter((s) => s.lm.door)
    .map((s, i) => {
      const cvs = walkway(s.lm.door, s.lm.bottom, Y.pathTop + 1, 600 + i);
      return { c: cvs, x: s.lm.left + s.lm.door.x - cvs.width / 2, y: s.lm.bottom };
    });

  // Props between and around landmarks
  const props = [];
  const treeKinds = [
    () => makeTree({ seed: Math.floor(r() * 1e6), cw: 44 + Math.floor(r() * 20), ch: 40 + Math.floor(r() * 16), trunkH: 22 + Math.floor(r() * 10), trunkW: 4, autumn: 0.25 + r() * 0.5, alt: r() < 0.3 ? 'red' : 'orange' }),
    () => makeBareTree({ seed: Math.floor(r() * 1e6), w: 40, h: 56 }),
    () => makeBush({ seed: Math.floor(r() * 1e6), w: 20 + Math.floor(r() * 10), h: 12, alt: r() < 0.5 ? 'yellow' : 'orange' }),
  ];
  for (let i = -1; i < stops.length; i++) {
    const left = i < 0 ? minX : stops[i].lm.left + stops[i].lm.w + 4;
    const right = i + 1 >= stops.length ? maxX : stops[i + 1].lm.left - 4;
    for (let x = left + 10; x < right - 10; x += 26 + Math.floor(r() * 30)) {
      const roll = r();
      const img = roll < 0.6 ? treeKinds[0]() : roll < 0.78 ? treeKinds[1]() : treeKinds[2]();
      const bottom = 168 + Math.floor(r() * 14);
      props.push({ img, x: x - img.width / 2, bottom, kind: 'tree' });
    }
  }
  // Trees on the lawn in front of the path (sparse, small) and lamps/benches along the path.
  const lamp = makeLamp();
  const bench = makeBench();
  const lamps = [];
  for (let x = minX + 40; x < maxX; x += 110) {
    props.push({ img: lamp, x, bottom: Y.pathTop + 1, kind: 'lamp' });
    lamps.push({ x: x + 2, y: Y.pathTop - 22 });
    if (r() < 0.35) props.push({ img: bench, x: x + 30, bottom: Y.pathTop + 1, kind: 'bench' });
  }
  for (let x = minX + 60; x < maxX; x += 140 + Math.floor(r() * 120)) {
    const b = makeBush({ seed: Math.floor(r() * 1e6), w: 18, h: 10, alt: 'yellow', autumn: 0.7 });
    props.push({ img: b, x, bottom: 252 + Math.floor(r() * 10), kind: 'bush' });
  }

  // Big framing trees (foreground parallax)
  const fgTrees = [
    makeTree({ seed: 7001, cw: 150, ch: 118, trunkH: 300, trunkW: 16, autumn: 0.42 }),
    makeTree({ seed: 7002, cw: 150, ch: 118, trunkH: 300, trunkW: 16, autumn: 0.5, flip: true }),
  ];

  // People and squirrels
  const studentKinds = Array.from({ length: 10 }, (_, i) => makeStudent(i + 1));
  const npcs = Array.from({ length: 22 }, () => {
    const back = r() < 0.35;
    return {
      x: minX + r() * (maxX - minX),
      y: back ? Y.backPath + 2 : Y.feet - 1 + Math.floor(r() * 3),
      back,
      dir: r() < 0.5 ? -1 : 1,
      speed: 8 + r() * 9,
      phase: r() * 10,
      sprite: studentKinds[Math.floor(r() * studentKinds.length)],
      pauseUntil: 0,
    };
  });
  // The back footpath stops at Mirror Lake's rim; nobody walks on water.
  const water = stops
    .filter((st) => st.lm.extras && st.lm.extras.pond)
    .map((st) => [st.lm.left + st.lm.extras.pond.x0 - 6, st.lm.left + st.lm.extras.pond.x1 + 6]);
  for (const n of npcs) {
    if (!n.back) continue;
    for (const [a, b] of water) {
      if (n.x > a - 8 && n.x < b) n.x = n.x - a < b - n.x ? a - 8 : b;
    }
  }
  const squirrel = makeSquirrel();
  const squirrels = [1, 3, 5, 7].map((i) => ({
    home: xs[i] - 70 + r() * 140,
    x: xs[i] - 70 + r() * 140,
    y: 244 + Math.floor(r() * 12),
    dir: 1,
    hopT: 0,
    next: r() * 3,
  }));

  return {
    stops,
    minX,
    maxX,
    far,
    hills,
    clouds,
    walkways,
    props,
    lamps,
    fgTrees,
    npcs,
    water,
    squirrels,
    squirrelSprite: squirrel,
    bird: makeBird(),
    lawn: lawnTile(),
    path: pathTile(Y.pathBottom - Y.pathTop, 3),
    backPath: pathTile(4, 4),
  };
}
