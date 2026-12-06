// Campus landmarks, each drawn once into its own canvas.
// Every builder returns { c, w, h, bottom, lights, door, extras }.
//   bottom: world y of the canvas's bottom edge
//   lights: window rects (canvas coords) that glow at night
//   door:   { x, w } where a walkway should meet the building, or null
import {
  rng, makeNoise, makeCanvas, rect, px, dither, line, gable, disc, bayer,
  brickWall, stoneWall, windowPane, archWindow, engrave, drawText, textWidth,
} from './core.js';
import { makeBush, makeTree } from './sprites.js';

const BRICK = { base: '#a4513e', light: '#b9644d', dark: '#8c4232', mortar: '#c48f76' };
const BRICK_DARK = { base: '#874c3b', light: '#9a5a45', dark: '#713e30', mortar: '#a57760' };
const LIME = { base: '#e4d8bb', light: '#efe5cc', dark: '#d6c8a7', joint: '#c4b490' };
const CONCRETE = { base: '#bdb6aa', light: '#cbc5ba', dark: '#aca599', joint: '#9a9388' };
const STADIUM = { base: '#d6cdb9', light: '#e3dbc9', dark: '#c6bda8', joint: '#b2a890' };
const ORTON = { base: '#c4aa7e', light: '#d3bb90', dark: '#b0966c', joint: '#957f5c' };
const CREAM = '#efe4c8';

function hedge(ctx, x, y, w, h, r, skip = null) {
  const n = makeNoise(Math.floor(r() * 9999));
  for (let i = 0; i < w; i++) {
    const xx = x + i;
    if (skip && xx >= skip[0] && xx <= skip[1]) continue;
    const top = y + Math.round(2 + Math.sin(i * 0.55) * 1.2 + n(i / 3, 0) * 2);
    for (let yy = top; yy < y + h; yy++) {
      const t = (yy - top) / (y + h - top) + (n(i / 2, yy / 2) - 0.5) * 0.5 + bayer(xx, yy) * 0.3;
      const col = t < 0.25 ? '#6a9e45' : t < 0.55 ? '#4f843a' : t < 0.85 ? '#3d6b2e' : '#2d5224';
      px(ctx, xx, yy, col);
    }
  }
}

function flagpole(ctx, x, top, bottom, wave = 0) {
  rect(ctx, x, top, 1, bottom - top, '#e9e3d6');
  px(ctx, x, top - 1, '#d9b44a');
  const stripes = ['#bf2d33', '#bf2d33', '#ece6da', '#bf2d33', '#bf2d33'];
  stripes.forEach((col, j) => {
    for (let i = 0; i < 9; i++) {
      const dy = Math.round(Math.sin((i + wave) * 0.7) * 0.6);
      px(ctx, x + 1 + i, top + 1 + j + dy, i > 6 && j === 2 ? '#9aa3ab' : col);
    }
  });
}

// ---------------------------------------------------------------------------
export function ohioUnion(seed = 11) {
  const w = 330, h = 128, base = h - 12;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(seed);
  const lights = [];

  const wing = (x0) => {
    rect(ctx, x0, 39, 110, 3, '#5a5e6c');
    brickWall(ctx, x0, 45, 110, base - 45, r, BRICK);
    rect(ctx, x0 - 1, 42, 112, 3, CREAM);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) windowPane(ctx, x0 + 8 + col * 21, 53 + row * 20, 10, 13, { lights });
    }
  };
  wing(8);
  wing(212);

  // Center pavilion with gable
  brickWall(ctx, 118, 30, 94, base - 30, r, BRICK);
  gable(ctx, 165, 6, 50, 24, BRICK.base);
  for (let y = 8; y < 30; y += 3) dither(ctx, 165 - (y - 6) * 2, y, (y - 6) * 4, 1, BRICK.mortar, y & 1);
  line(ctx, 114, 31, 165, 5, CREAM, 2);
  line(ctx, 165, 5, 216, 31, CREAM, 2);
  rect(ctx, 158, 18, 14, 4, CREAM);
  rect(ctx, 159, 19, 12, 2, '#7ea8d6');
  rect(ctx, 116, 26, 4, base - 26, CREAM);
  rect(ctx, 210, 26, 4, base - 26, CREAM);

  // Big arched glass
  archWindow(ctx, 165, 64, 30, { spokes: 6 });
  rect(ctx, 134, 64, 63, 30, CREAM);
  rect(ctx, 135, 65, 61, 28, '#7ea8d6');
  for (let x = 135; x < 196; x += 6) rect(ctx, x, 65, 1, 28, CREAM);
  for (let y = 65; y < 93; y += 7) rect(ctx, 135, y, 61, 1, CREAM);
  for (let i = 0; i < 18; i++) px(ctx, 140 + i * 3, 90 - (i % 6) * 4, '#b9d4ef');
  lights.push({ x: 135, y: 65, w: 61, h: 28 });

  // Entrance
  rect(ctx, 138, 93, 54, base - 93, CREAM);
  for (let i = 0; i < 4; i++) {
    rect(ctx, 141 + i * 12, 96, 10, base - 96, '#3b4a66');
    px(ctx, 143 + i * 12, 98, '#8fb1d8');
    px(ctx, 144 + i * 12, 97, '#8fb1d8');
  }
  lights.push({ x: 141, y: 96, w: 46, h: base - 96 });

  hedge(ctx, 0, base - 14, w, 14, r, [136, 194]);
  [[26, 14], [62, 9], [96, 18], [234, 18], [268, 9], [304, 14]].forEach(([x, t], i) => flagpole(ctx, x, t, base, i));

  // Monument sign wall
  stoneWall(ctx, 46, base, 238, 12, r, LIME, 16, 6);
  rect(ctx, 46, base, 238, 1, '#f6efdc');
  engrave(ctx, 'OHIO UNION', 165, base + 4, '#9c8a66', '#fbf5e6', 4);

  return { c, w, h, bottom: 184, lights, door: { x: 165, w: 44 } };
}

// ---------------------------------------------------------------------------
export function thompsonLibrary(seed = 22) {
  const w = 320, h = 150, base = h - 10;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(seed);
  const lights = [];
  const glass = { frame: '#d6c8a7', glass: '#5d7ca8', hi: '#9fbfe3', dark: '#435c82', lights, mullion: false };

  for (const x0 of [0, 224]) {
    rect(ctx, x0, 66, 96, 3, '#9c4a32');
    stoneWall(ctx, x0, 72, 96, base - 72, r, LIME, 8, 4);
    rect(ctx, x0, 69, 96, 3, '#d6c8a7');
    for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) windowPane(ctx, x0 + 11 + col * 22, 82 + row * 26, 7, 16, glass);
  }

  // Central block
  stoneWall(ctx, 96, 44, 128, base - 44, r, LIME, 8, 4);
  rect(ctx, 94, 41, 132, 3, '#d6c8a7');
  for (let i = 0; i < 5; i++) {
    const x = 104 + i * 24;
    rect(ctx, x - 1, 58, 11, 43, '#d6c8a7');
    rect(ctx, x, 60, 9, 40, '#5d7ca8');
    disc(ctx, x + 4, 60, 5, '#d6c8a7');
    disc(ctx, x + 4, 60, 4, '#5d7ca8');
    rect(ctx, x + 4, 56, 1, 44, '#d6c8a7');
    for (let y = 64; y < 100; y += 6) rect(ctx, x, y, 9, 1, '#d6c8a7');
    px(ctx, x + 2, 70, '#9fbfe3');
    px(ctx, x + 1, 71, '#9fbfe3');
    lights.push({ x, y: 60, w: 9, h: 40 });
  }
  engrave(ctx, 'THOMPSON LIBRARY', 160, 104, '#8c7c5c', '#f6efdc', 1);

  // Tower with hipped tile roof
  stoneWall(ctx, 126, 14, 68, 30, r, LIME, 8, 4);
  for (let i = 0; i < 3; i++) windowPane(ctx, 137 + i * 20, 20, 5, 18, glass);
  for (let j = 0; j <= 12; j++) {
    const half = 20 + Math.round((j / 12) * 16);
    rect(ctx, 160 - half, 2 + j, half * 2, 1, j % 3 === 0 ? '#7e3a27' : '#9c4a32');
  }

  // Door and steps
  rect(ctx, 149, 116, 22, base - 116, '#d6c8a7');
  rect(ctx, 151, 119, 18, base - 119, '#4a3b2e');
  disc(ctx, 160, 119, 9, '#d6c8a7');
  disc(ctx, 160, 119, 8, '#4a3b2e');
  rect(ctx, 151, 119, 18, 2, '#4a3b2e');
  for (let s = 0; s < 5; s++) rect(ctx, 136 - s * 2, base + s * 2, 48 + s * 4, 2, s % 2 ? '#cfc2a2' : '#ece2ca');

  const bush = makeBush({ seed: 41, w: 26, h: 14, alt: 'orange', autumn: 0.5 });
  ctx.drawImage(bush, 104, base - 12);
  ctx.drawImage(bush, 190, base - 12);
  return { c, w, h, bottom: 182, lights, door: { x: 160, w: 40 } };
}

// ---------------------------------------------------------------------------
export function dreeseLabs(seed = 33) {
  const w = 240, h = 170, base = h - 10;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(seed);
  const lights = [];

  // Tower
  brickWall(ctx, 60, 12, 120, 108, r, BRICK_DARK);
  for (let y = 15; y < 116; y += 9) {
    rect(ctx, 60, y, 120, 1, '#c9c2b6');
    for (let x = 62; x < 176; x += 10) {
      rect(ctx, x + 3, y + 2, 6, 5, '#2c2f3a');
      rect(ctx, x + 4, y + 3, 4, 3, r() < 0.15 ? '#8fb7e0' : '#5b7aa6');
      lights.push({ x: x + 4, y: y + 3, w: 4, h: 3, screen: r() < 0.4 });
    }
  }
  for (let x = 60; x <= 178; x += 10) rect(ctx, x, 12, 2, 108, '#d3ccc0');
  rect(ctx, 58, 9, 124, 4, '#5a5e6c');
  rect(ctx, 88, 2, 40, 7, '#8f8a80');
  rect(ctx, 90, 4, 36, 1, '#a6a196');
  rect(ctx, 150, 0, 1, 9, '#3a3d4c');
  lights.push({ x: 150, y: 0, w: 1, h: 1, blink: true });

  // Podium
  stoneWall(ctx, 0, 118, w, base - 118, r, CONCRETE, 12, 6);
  rect(ctx, 0, 118, w, 2, '#d8d2c6');
  rect(ctx, 6, 125, w - 12, 9, '#2f3a4e');
  for (let x = 6; x < w - 6; x += 8) {
    rect(ctx, x, 125, 1, 9, '#c9c2b6');
    rect(ctx, x + 1, 126, 7, 7, r() < 0.5 ? '#4d6688' : '#5a759a');
  }
  lights.push({ x: 7, y: 126, w: w - 14, h: 7 });
  engrave(ctx, 'DREESE LABS', 120, 138, '#6e685e', '#e6e0d4', 2);
  rect(ctx, 106, 146, 28, base - 146, '#d8d2c6');
  rect(ctx, 108, 148, 11, base - 148, '#3b4a66');
  rect(ctx, 121, 148, 11, base - 148, '#3b4a66');
  lights.push({ x: 108, y: 148, w: 24, h: base - 148 });

  const bush = makeBush({ seed: 77, w: 30, h: 13, alt: 'red', autumn: 0.5 });
  ctx.drawImage(bush, 20, base - 11);
  ctx.drawImage(bush, 186, base - 11);
  return { c, w, h, bottom: 182, lights, door: { x: 120, w: 30 } };
}

// ---------------------------------------------------------------------------
function glassTower(ctx, x0, top, w, bottom, tint, r, lights) {
  const { a, b, hi, mull } = tint;
  for (let y = top; y < bottom; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const t = (y - top) / (bottom - top);
      let col = t + bayer(x, y) * 0.5 < 0.55 ? a : b;
      if (((x - x0) - (y - top) * 0.7 + 400) % 46 < 7) col = hi;
      if ((x - x0) % 6 === 0 || (y - top) % 7 === 0) col = mull;
      px(ctx, x, y, col);
    }
  }
  for (let y = top + 1; y < bottom - 7; y += 7) {
    for (let x = x0 + 1; x < x0 + w - 5; x += 6) if (r() < 0.45) lights.push({ x, y, w: 5, h: 6 });
  }
}

export function industry(seed = 44) {
  const w = 300, h = 175, base = h - 10;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(seed);
  const lights = [];

  rect(ctx, 30, 12, 90, 6, '#3a4a66');
  rect(ctx, 50, 4, 50, 8, '#4a5a78');
  rect(ctx, 74, 0, 2, 4, '#3a3d4c');
  glassTower(ctx, 30, 18, 90, 140, { a: '#7fa6d1', b: '#5f86b5', hi: '#b4d0ee', mull: '#3d5576' }, r, lights);
  rect(ctx, 140, 46, 100, 6, '#2f5560');
  glassTower(ctx, 140, 52, 100, 140, { a: '#7fb5c4', b: '#5a93a6', hi: '#b7dde6', mull: '#35606c' }, r, lights);

  stoneWall(ctx, 24, 132, 222, base - 132, r, CONCRETE, 14, 6);
  rect(ctx, 24, 132, 222, 2, '#d8d2c6');
  rect(ctx, 110, 140, 50, base - 140, '#2f3a4e');
  for (let x = 110; x < 160; x += 7) rect(ctx, x, 140, 1, base - 140, '#9aa3ab');
  lights.push({ x: 111, y: 141, w: 48, h: base - 141 });

  // Monument sign
  stoneWall(ctx, 52, 152, 46, 13, r, LIME, 12, 6);
  engrave(ctx, 'INDUSTRY', 75, 156, '#8c7c5c', '#f6efdc', 1);

  // Bus shelter
  rect(ctx, 252, 138, 46, 3, '#3a3f4b');
  rect(ctx, 255, 141, 1, base - 141, '#3a3f4b');
  rect(ctx, 294, 141, 1, base - 141, '#3a3f4b');
  dither(ctx, 256, 143, 38, base - 150, '#a9c8e6');
  rect(ctx, 258, 156, 34, 2, '#7a4f30');
  rect(ctx, 263, 131, 22, 8, '#bf2d33');
  drawText(ctx, 'BUS', 268, 132, '#ffffff');

  const tree = makeTree({ seed: 91, cw: 28, ch: 26, trunkH: 14, trunkW: 3, autumn: 0.6 });
  ctx.drawImage(tree, 0, base - 34);
  return { c, w, h, bottom: 182, lights, door: { x: 135, w: 30 } };
}

// ---------------------------------------------------------------------------
export function mirrorLake(seed = 55) {
  const w = 380, h = 190, bBase = 128;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(seed);
  const lights = [];

  // Hall behind the lake
  const roofTop = 50;
  for (let j = 0; j < 20; j++) {
    const inset = 14 - Math.round((j / 20) * 14);
    rect(ctx, 66 + inset, roofTop + j, 248 - inset * 2, 1, j % 3 === 0 ? '#3d4150' : '#4b5061');
  }
  brickWall(ctx, 70, 70, 240, bBase - 70, r, BRICK);
  rect(ctx, 68, 69, 244, 2, CREAM);
  for (const dx of [96, 128, 252, 284]) {
    gable(ctx, dx, 50, 7, 8, '#4b5061');
    rect(ctx, dx - 5, 58, 11, 10, BRICK.base);
    windowPane(ctx, dx - 2, 60, 5, 7, { lights, mullion: false });
  }
  for (let row = 0; row < 2; row++) {
    for (let x = 80; x < 300; x += 16) {
      if (x > 150 && x < 226) continue;
      windowPane(ctx, x, 80 + row * 24, 7, 12, { lights });
    }
  }
  brickWall(ctx, 160, 40, 60, bBase - 40, r, BRICK);
  gable(ctx, 190, 16, 32, 24, BRICK.base);
  line(ctx, 157, 41, 190, 15, CREAM, 2);
  line(ctx, 190, 15, 223, 41, CREAM, 2);
  archWindow(ctx, 190, 64, 11, { spokes: 3 });
  rect(ctx, 179, 64, 23, 28, CREAM);
  rect(ctx, 180, 65, 21, 26, '#7ea8d6');
  for (let x = 180; x < 201; x += 5) rect(ctx, x, 65, 1, 26, CREAM);
  lights.push({ x: 180, y: 65, w: 21, h: 26 });
  rect(ctx, 183, 108, 14, bBase - 108, CREAM);
  rect(ctx, 185, 110, 10, bBase - 110, '#4a3b2e');

  const t1 = makeTree({ seed: 12, cw: 56, ch: 50, trunkH: 30, trunkW: 4, autumn: 0.55 });
  const t2 = makeTree({ seed: 19, cw: 50, ch: 46, trunkH: 28, trunkW: 4, autumn: 0.45, alt: 'red' });
  ctx.drawImage(t1, 10, bBase - t1.height + 4);
  ctx.drawImage(t2, 322, bBase - t2.height + 4);

  // Lake with reflection, composited pixel by pixel so edges stay crisp.
  const pond = { x0: 18, x1: 362, y0: 140, y1: 186, rad: 10 };
  const inPond = (x, y) => {
    if (x < pond.x0 || x > pond.x1 || y < pond.y0 || y > pond.y1) return false;
    const cx = x < pond.x0 + pond.rad ? pond.x0 + pond.rad : x > pond.x1 - pond.rad ? pond.x1 - pond.rad : x;
    const cy = y < pond.y0 + pond.rad ? pond.y0 + pond.rad : y > pond.y1 - pond.rad ? pond.y1 - pond.rad : y;
    return (x - cx) ** 2 + (y - cy) ** 2 <= pond.rad * pond.rad;
  };
  const src = ctx.getImageData(0, 0, w, bBase).data;
  const img = ctx.getImageData(0, 0, w, h);
  const out = img.data;
  const water = (y, x) => {
    const t = (y - pond.y0) / (pond.y1 - pond.y0) + bayer(x, y) * 0.35;
    return t < 0.45 ? [96, 146, 196] : t < 0.85 ? [80, 128, 182] : [66, 110, 164];
  };
  for (let y = pond.y0 - 2; y <= pond.y1 + 2; y++) {
    for (let x = pond.x0 - 2; x <= pond.x1 + 2; x++) {
      const i = (y * w + x) * 4;
      if (inPond(x, y)) {
        let [R, Gc, B] = water(y, x);
        const wobble = (y % 3 === 0) ? 1 : 0;
        const sy = bBase - 1 - Math.round((y - pond.y0) * 1.6);
        const sx = x + wobble;
        if (sy >= 0 && sx < w) {
          const j = (sy * w + sx) * 4;
          if (src[j + 3] > 0) {
            R = R * 0.55 + src[j] * 0.45;
            Gc = Gc * 0.55 + src[j + 1] * 0.45;
            B = B * 0.55 + src[j + 2] * 0.45 + 12;
          }
        }
        out[i] = R; out[i + 1] = Gc; out[i + 2] = B; out[i + 3] = 255;
      } else if (inPond(x - 2, y) || inPond(x + 2, y) || inPond(x, y - 2) || inPond(x, y + 2)) {
        const light = inPond(x, y + 2) || inPond(x + 2, y);
        out[i] = light ? 222 : 196; out[i + 1] = light ? 212 : 184; out[i + 2] = light ? 186 : 156; out[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  for (let k = 0; k < 40; k++) {
    const x = pond.x0 + 6 + Math.floor(r() * (pond.x1 - pond.x0 - 12));
    const y = pond.y0 + 3 + Math.floor(r() * (pond.y1 - pond.y0 - 6));
    rect(ctx, x, y, 2 + Math.floor(r() * 4), 1, '#a9cdf0');
  }
  rect(ctx, 183, 163, 15, 3, '#d9cdb0');
  rect(ctx, 185, 162, 11, 1, '#efe6d0');

  return {
    c, w, h, bottom: 214, lights, door: null,
    extras: { fountain: { x: 190, y: 161 }, pond },
  };
}

// ---------------------------------------------------------------------------
export function ohioStadium(seed = 66) {
  const w = 440, h = 165, base = h - 12;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(seed);
  const lights = [];

  // Scoreboard (behind the stands)
  rect(ctx, 304, 1, 96, 26, '#3a3d4c');
  rect(ctx, 306, 3, 92, 22, '#16171f');
  rect(ctx, 306, 3, 92, 2, '#bf2d33');
  drawText(ctx, 'RANK THE', 352 - textWidth('RANK THE') / 2, 8, '#f2c14e');
  drawText(ctx, 'RIVALRY', 352 - textWidth('RIVALRY') / 2, 16, '#f2c14e');
  lights.push({ x: 306, y: 3, w: 92, h: 22, sign: true });
  rect(ctx, 330, 27, 2, 10, '#3a3d4c');
  rect(ctx, 372, 27, 2, 10, '#3a3d4c');

  // Horseshoe stands with crowd
  // The fans live on their own canvas so the engine can make them jump.
  const crowd = ['#bf2d33', '#bf2d33', '#bf2d33', '#ece6da', '#9aa3ab', '#2a2a30', '#d9a77c', '#8d5a3b'];
  const CROWD_ROWS = 16;
  const [crowdC, crowdCtx] = makeCanvas(w, CROWD_ROWS);
  const crowdTops = new Int16Array(w);
  for (let x = 0; x < w; x++) {
    const top = Math.round(20 + 18 * Math.cos(((x - 220) / 220) * (Math.PI / 2)));
    crowdTops[x] = top + 2;
    rect(ctx, x, top, 1, 2, '#e3ddd0');
    for (let y = top + 2; y < 80; y++) {
      if (y < top + 18) {
        px(ctx, x, y, '#6f6a62');
        if (r() < 0.72) px(crowdCtx, x, y - top - 2, crowd[Math.floor(r() * crowd.length)]);
      } else {
        px(ctx, x, y, (y - top) % 6 === 0 ? '#a29c90' : '#b5afa4');
      }
    }
  }

  // Light towers
  for (const lx of [12, 424]) {
    rect(ctx, lx + 1, 4, 2, 76, '#5a5e6c');
    rect(ctx, lx - 4, 0, 12, 7, '#3a3d4c');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) px(ctx, lx - 3 + i * 2, 1 + j * 3, '#f3e6b2');
    lights.push({ x: lx - 4, y: 0, w: 12, h: 7, lamp: true });
  }

  // Outer facade with arches
  stoneWall(ctx, 0, 80, w, base - 80, r, STADIUM, 14, 6);
  rect(ctx, 0, 78, w, 2, '#efe8da');
  rect(ctx, 0, 80, w, 3, '#c6bda8');
  let pier = 0;
  for (let x = 8; x < w - 8; x += 18) {
    if (x > 140 && x < 290) continue;
    rect(ctx, x, 100, 10, base - 100, '#3d3a40');
    disc(ctx, x + 5, 100, 5, '#3d3a40');
    rect(ctx, x + 1, 102, 1, base - 104, '#4d4a52');
    if (pier++ % 3 === 1) {
      rect(ctx, x - 5, 86, 3, 18, '#bf2d33');
      rect(ctx, x - 5, 92, 3, 2, '#d8d2c6');
    }
  }

  // Rotunda: the real north entrance, a coffered half-dome over three tall arches.
  const ROT = { ...STADIUM, base: '#ddd5c3' };
  stoneWall(ctx, 146, 24, 148, base - 24, r, ROT, 12, 6);
  rect(ctx, 150, 19, 140, 1, '#7a7468');
  for (let x = 150; x <= 290; x += 6) rect(ctx, x, 19, 1, 5, '#7a7468');
  rect(ctx, 144, 24, 152, 2, '#efe8da');
  rect(ctx, 150, 27, 140, 9, '#e7e0d0');
  engrave(ctx, 'OHIO STADIUM', 220, 29, '#9c8f74', '#fbf6ea', 2);

  // Half-dome recess
  const dcx = 220;
  const dcy = 92;
  const R_IN = 51;
  const R_OUT = 54;
  for (let y = dcy - R_OUT; y <= dcy; y++) {
    for (let x = dcx - R_OUT; x <= dcx + R_OUT; x++) {
      const d = Math.hypot(x - dcx, y - dcy);
      if (d > R_OUT) continue;
      let col;
      if (d > R_OUT - 0.8) col = '#b8ae98';
      else if (d > R_IN) col = '#ece5d6';
      else if (d > R_IN - 5) col = bayer(x, y) < (d - (R_IN - 5)) / 5 ? '#b3a993' : '#c6bca6';
      else col = bayer(x, y) < 0.15 ? '#cbc2ad' : '#d6cdb8';
      px(ctx, x, y, col);
    }
  }
  const rings = [[44, 11, 5], [34, 9, 4], [25, 7, 4], [17, 5, 3]];
  for (const [rad, n, size] of rings) {
    for (let i = 0; i < n; i++) {
      const ang = Math.PI + ((i + 0.5) / n) * Math.PI;
      const cx = Math.round(dcx + Math.cos(ang) * rad);
      const cy = Math.round(dcy + Math.sin(ang) * rad);
      if (cy > dcy - 4) continue;
      const h = Math.floor(size / 2);
      rect(ctx, cx - h - 1, cy - h - 1, size + 2, size + 2, '#a89e88');
      rect(ctx, cx - h, cy - h, size, size, '#2c3550');
      if (size >= 4) {
        rect(ctx, cx - 1, cy - 1, 2, 2, '#e07a3a');
        px(ctx, cx - 1, cy - 1, '#f2a65a');
      } else {
        px(ctx, cx, cy, '#e07a3a');
      }
    }
  }

  // Scarlet scalloped bunting under the dome (and on the side towers)
  const bunting = (x0, x1, y) => {
    for (let x = x0; x <= x1; x++) {
      const dip = Math.round(Math.abs(Math.sin(((x - x0) / 7) * Math.PI)) * 2);
      rect(ctx, x, y, 1, 2 + dip, '#a5242a');
      if ((x - x0) % 7 === 3) px(ctx, x, y + 3 + dip, '#7e1a1f');
    }
  };
  bunting(dcx - R_IN, dcx + R_IN, dcy);
  bunting(149, 163, 72);
  bunting(277, 291, 72);

  // Tall slit windows on the side towers
  for (const wx of [151, 157, 279, 285]) {
    rect(ctx, wx - 1, 43, 5, 25, '#ece5d6');
    rect(ctx, wx, 44, 3, 23, '#3d3a40');
    rect(ctx, wx, 55, 3, 1, '#ece5d6');
  }

  // Three tall arched openings below the dome
  for (const ax of [198, 220, 242]) {
    rect(ctx, ax - 7, 107, 15, base - 6 - 107, '#ece5d6');
    disc(ctx, ax, 107, 7, '#ece5d6');
    rect(ctx, ax - 6, 108, 13, base - 6 - 108, '#2e2c33');
    disc(ctx, ax, 108, 6, '#2e2c33');
    if (ax === 220) {
      rect(ctx, ax - 5, 114, 11, 26, '#3c4656');
      for (let x = ax - 5; x <= ax + 5; x += 3) rect(ctx, x, 114, 1, 26, '#6d7c8e');
      for (let y = 114; y <= 140; y += 4) rect(ctx, ax - 5, y, 11, 1, '#6d7c8e');
    } else {
      rect(ctx, ax - 6, 117, 13, 1, '#5a5660');
      for (let x = ax - 6; x <= ax + 6; x += 3) rect(ctx, x, 114, 1, 3, '#5a5660');
      rect(ctx, ax - 6, 138, 13, 1, '#5a5660');
      for (let x = ax - 5; x <= ax + 5; x += 2) rect(ctx, x, 139, 1, base - 6 - 139, '#4a4650');
    }
  }
  for (const wx of [172, 177, 182, 258, 263, 268]) rect(ctx, wx, 128, 2, 14, '#3d3a40');
  rect(ctx, 146, base - 6, 148, 6, '#cfc6b1');
  rect(ctx, 146, base - 6, 148, 1, '#efe8da');

  // Hate Week sign: BEAT (crossed-out M)ICHIGAN
  const label = 'BEAT MICHIGAN';
  const tw = textWidth(label);
  const sx = 24;
  rect(ctx, sx + 6, base - 10, 2, 22, '#5e3c22');
  rect(ctx, sx + tw - 2, base - 10, 2, 22, '#5e3c22');
  rect(ctx, sx - 2, base - 22, tw + 8, 13, '#5e3c22');
  rect(ctx, sx - 1, base - 21, tw + 6, 11, '#8a5a36');
  drawText(ctx, label, sx + 2, base - 18, '#f6efdc');
  const mx = sx + 2 + textWidth('BEAT ') + 1;
  line(ctx, mx - 1, base - 20, mx + 5, base - 12, '#ff3b3b');
  line(ctx, mx + 5, base - 20, mx - 1, base - 12, '#ff3b3b');

  return {
    c, w, h, bottom: 184, lights, door: { x: 220, w: 40 },
    extras: {
      fireworks: { x: 220, y: 0 },
      // Columns hidden behind the rotunda dome or the light-tower poles are skipped.
      crowd: { c: crowdC, tops: crowdTops, rows: CROWD_ROWS, skip: (x) => (x >= 144 && x <= 296) || x === 13 || x === 14 || x === 425 || x === 426 },
    },
  };
}

// ---------------------------------------------------------------------------
export function ortonHall(seed = 77) {
  const w = 230, h = 190, base = h - 10;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(seed);
  const lights = [];
  const glass = { frame: '#8f7a58', glass: '#5d7ca8', hi: '#9fbfe3', dark: '#435c82', lights, mullion: false };

  for (let j = 0; j < 26; j++) {
    const inset = 24 - Math.round((j / 26) * 24);
    rect(ctx, 6 + inset, 72 + j, 208 - inset * 2, 1, j % 3 === 0 ? '#5a3a2f' : '#6e4a3c');
  }
  stoneWall(ctx, 10, 98, 200, base - 98, r, ORTON, 7, 4);
  rect(ctx, 8, 97, 204, 2, '#e0cda6');
  for (let row = 0; row < 2; row++) {
    for (let x = 22; x < 200; x += 18) {
      if (x > 132 && x < 184) continue;
      if (row === 1 && x > 54 && x < 84) continue;
      const y = 112 + row * 30;
      windowPane(ctx, x, y, 7, 18, glass);
      gable(ctx, x + 3, y - 5, 4, 4, '#8f7a58');
      gable(ctx, x + 3, y - 3, 2, 2, '#5d7ca8');
    }
  }
  rect(ctx, 58, 158, 22, base - 158, '#8f7a58');
  rect(ctx, 60, 162, 18, base - 162, '#4a3226');
  gable(ctx, 69, 152, 11, 8, '#8f7a58');
  gable(ctx, 69, 155, 8, 6, '#4a3226');

  // Bell tower
  stoneWall(ctx, 140, 22, 38, base - 22, r, { ...ORTON, base: '#b99f73' }, 6, 4);
  rect(ctx, 138, 22, 42, 3, '#e0cda6');
  rect(ctx, 149, 34, 20, 26, '#2a2522');
  disc(ctx, 159, 34, 10, '#2a2522');
  rect(ctx, 149, 59, 20, 2, '#e0cda6');
  for (let y = 70; y < 160; y += 26) windowPane(ctx, 156, y, 5, 14, glass);
  gable(ctx, 159, 2, 22, 20, '#6e4a3c');
  for (let y = 6; y < 22; y += 3) rect(ctx, 159 - (y - 2), y, (y - 2) * 2, 1, '#5a3a2f');
  px(ctx, 159, 0, '#d9a83a');
  px(ctx, 159, 1, '#d9a83a');

  stoneWall(ctx, 86, base - 9, 44, 9, r, LIME, 11, 5);
  engrave(ctx, 'ORTON HALL', 108, base - 7, '#8c7c5c', '#f6efdc', 1);

  return { c, w, h, bottom: 182, lights, door: { x: 69, w: 20 }, extras: { bell: { x: 159, y: 36 } } };
}

// ---------------------------------------------------------------------------
export function theOval(seed = 88) {
  const w = 420, h = 40;
  const [c, ctx] = makeCanvas(w, h);
  const r = rng(seed);
  rect(ctx, 10, 26, 400, 10, '#5b3a26');
  rect(ctx, 10, 26, 400, 1, '#cdbd9a');
  rect(ctx, 10, 35, 400, 1, '#cdbd9a');
  for (let y = 28; y < 35; y += 2) dither(ctx, 11, y, 398, 1, '#6e4a33', y & 1);
  for (let x = 16; x < 404; x += 13) {
    const b = makeBush({ seed: 200 + x, w: 12, h: 10, alt: r() < 0.5 ? 'orange' : 'yellow', autumn: 0.8 });
    ctx.drawImage(b, x, 19);
  }
  return { c, w, h, bottom: 206, lights: [], door: null };
}
