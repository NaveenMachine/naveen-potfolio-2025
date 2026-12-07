// The campus renderer: owns the canvas, camera, walking, ambient life, and lighting.
import { buildWorld, Y } from './world.js';
import { makeNaveen, makeBell } from './sprites.js';
import { makeCanvas, rect, px, disc, dither, bayer, rng, drawText, textWidth } from './core.js';

const SKY = {
  day: ['#3f77d1', '#4882d8', '#558ede', '#639ae2', '#73a8e7', '#86b6eb', '#9cc5ef', '#b4d4f2'],
  sunset: ['#2e2a5c', '#46336f', '#6e3f7b', '#9e4c78', '#ca626c', '#e8855f', '#f4a95f', '#f8cb7a'],
  night: ['#060918', '#0a0f25', '#0e1531', '#131b3c', '#182246', '#1e2950', '#253159', '#2c3962'],
};
// 'auto' ties the time of day to the walk: day at the Oval, dusk mid-campus, night at the stadium.
export const TIME_MODES = ['auto', 'day', 'sunset', 'night'];
const SKY_ORDER = ['day', 'sunset', 'night'];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function autoTimeMode(date = new Date()) {
  const h = date.getHours();
  if (h >= 7 && h < 17) return 'day';
  if (h >= 17 && h < 19) return 'sunset';
  return 'night';
}

const FG_TREE_Y = -34;
// Tumbling leaf frames: [dx, dy, useDarkColour]
const LEAF_FRAMES = [
  [[0, 0, 0], [1, 0, 0], [1, 1, 1], [2, 1, 0]],
  [[0, 0, 0], [1, 0, 0], [2, 0, 1]],
  [[2, 0, 0], [1, 0, 0], [1, 1, 1], [0, 1, 0]],
  [[1, 0, 1], [1, 1, 0]],
];
const LEAF_FRAMES_SMALL = [
  [[0, 0, 0], [1, 0, 1]],
  [[0, 0, 0]],
];
const FIREWORK_COLORS = ['#ff4b4b', '#bf2d33', '#ece6da', '#c3cad0', '#f2c14e'];
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// A copy of a landmark where only the glass inside each window glows, so frames and
// mullions stay visible when the window is lit.
function litCopy(lm) {
  const [c, ctx] = makeCanvas(lm.w, lm.h);
  ctx.drawImage(lm.c, 0, 0);
  const img = ctx.getImageData(0, 0, lm.w, lm.h);
  const d = img.data;
  for (const l of lm.lights) {
    if (l.sign || l.lamp || l.blink) continue;
    for (let y = l.y; y < l.y + l.h; y++) {
      for (let x = l.x; x < l.x + l.w; x++) {
        const i = (y * lm.w + x) * 4;
        if (d[i + 3] === 0) continue;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = 0.3 * r + 0.59 * g + 0.11 * b;
        const glass = b - r > 35 || (l.interior && lum < 70);
        if (!glass) continue;
        let col;
        if (l.screen) col = lum > 150 ? [214, 238, 255] : [166, 214, 255];
        else col = lum > 150 ? [255, 241, 194] : [255, 216, 134];
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2];
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export class Engine {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mainCtx = this.ctx;
    this.opts = opts;
    this.reduced = !!opts.reducedMotion;
    this.world = buildWorld();
    for (const st of this.world.stops) st.lm.lit = litCopy(st.lm);
    this.naveen = makeNaveen();
    this.bell = makeBell();
    this.mode = opts.mode || 'auto';
    this.tod = 0;
    this.idx = opts.initial || 0;
    this.leaves = [];
    this.birds = [];
    this.fireworks = [];
    this.bellT = -1;
    this.dingText = 'DING!';
    this.t = 0;
    this.walk = 0;
    this.moving = false;
    this.blinkAt = 2;
    this.lastCam = 0;

    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    this.resize();
    this.charX = this.standX(this.idx);
    this.targetX = this.charX;
    this.travel = 0;
    this.camX = this.camTarget();
    this.lastCam = this.camX;
    this.arrived = this.idx;
    window.addEventListener('resize', this.resize);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
  }

  // ---- layout ---------------------------------------------------------------
  resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let s = Math.min(vh / 270, Math.max(vw / 340, 2));
    if (s >= 3) s = Math.floor(s);
    this.scale = s;
    this.W = Math.ceil(vw / s);
    this.H = Math.ceil(vh / s);
    this.base = this.H - 270;
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.canvas.style.width = `${this.W * s}px`;
    this.canvas.style.height = `${this.H * s}px`;
    this.ctx.imageSmoothingEnabled = false;
    [this.layer, this.lctx] = makeCanvas(this.W, this.H);
    [this.fgLayer, this.fgctx] = makeCanvas(this.W, this.H);
    this.buildSky();
    const root = document.documentElement.style;
    root.setProperty('--px', `${s}px`);
    root.setProperty('--lawn-y', `${(this.base + Y.lawn) * s}px`);
    root.setProperty('--path-y', `${(this.base + Y.pathTop) * s}px`);
    if (this.charX !== undefined && this.arrived >= 0) {
      this.charX = this.targetX = this.standX(this.idx);
      this.camX = this.camTarget();
    }
  }

  standX(i) {
    const s = this.world.stops[i];
    return i === 0 ? s.x - Math.min(150, this.W * 0.3) : s.x;
  }

  camTarget() {
    const s0 = this.world.stops[0];
    const stand0 = this.standX(0);
    const d = Math.abs(this.charX - stand0);
    return this.charX + (s0.x - stand0) * Math.max(0, 1 - d / 260);
  }

  setMode(mode) {
    this.mode = mode;
  }

  // Time of day as a number: 0 = day, 1 = dusk, 2 = night.
  computeTod() {
    if (this.mode === 'day') return 0;
    if (this.mode === 'sunset') return 1;
    if (this.mode === 'night') return 2;
    const xs = this.world.stops.map((st) => st.x);
    const c = this.camX;
    let f = 0;
    if (c >= xs[xs.length - 1]) f = xs.length - 1;
    else if (c > xs[0]) {
      let i = 0;
      while (c >= xs[i + 1]) i++;
      f = i + (c - xs[i]) / (xs[i + 1] - xs[i]);
    }
    // Day through Thompson Library, dusk by Dreese Labs, night from Ohio Stadium on.
    if (f <= 2) return 0;
    if (f < 4) return (f - 2) / 2;
    if (f < 5) return 1 + (f - 4);
    return 2;
  }

  // ---- navigation -----------------------------------------------------------
  goTo(i) {
    const n = this.world.stops.length;
    i = Math.max(0, Math.min(n - 1, i));
    if (i === this.idx && this.arrived === i) return;
    this.idx = i;
    this.targetX = this.standX(i);
    this.travel = Math.abs(this.targetX - this.charX);
    if (this.arrived !== -1) {
      this.arrived = -1;
      this.opts.onArrive?.(-1);
    }
    this.opts.onTarget?.(i);
    if (this.reduced) {
      this.charX = this.targetX;
      this.camX = this.camTarget();
    }
  }

  step(d) {
    this.goTo(this.idx + d);
  }

  ringBell(text = 'DING!') {
    this.bellT = 0;
    this.dingText = text;
  }

  celebrate() {
    if (this.reduced) return;
    const s = this.world.stops.find((st) => st.id === 'rivalry');
    for (let b = 0; b < 4; b++) {
      const cx = s.x - 120 + Math.random() * 240;
      const cy = 20 + Math.random() * 40;
      const delay = b * 0.35;
      const col = FIREWORK_COLORS[b % FIREWORK_COLORS.length];
      for (let k = 0; k < 34; k++) {
        const a = (k / 34) * Math.PI * 2;
        const sp = 26 + Math.random() * 18;
        this.fireworks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.3, delay, col: k % 5 === 0 ? '#ffffff' : col });
      }
    }
  }

  // ---- loop -----------------------------------------------------------------
  frame(now) {
    // rAF timestamps can trail performance.now() (e.g. in background tabs), so clamp dt
    // to [0, 0.05]; a negative step would run the clock backwards.
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
    this.last = Math.max(this.last, now);
    try {
      this.update(dt);
      this.render();
      this.opts.onFrame?.(this.camX, this.scale);
    } catch (err) {
      // One bad frame must never stop the animation for good.
      this.ctx = this.mainCtx;
      this.ctx.globalAlpha = 1;
      this.ctx.globalCompositeOperation = 'source-over';
      if (!this.warned) { this.warned = true; console.error('[campus] frame error', err); }
    }
    this.raf = requestAnimationFrame(this.frame);
  }

  update(dt) {
    this.t += dt;
    const w = this.world;

    const diff = this.targetX - this.charX;
    if (Math.abs(diff) > 0.01) {
      const speed = Math.max(120, this.travel / 1.7);
      const move = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
      this.charX += move;
      this.walk += Math.abs(move) / 7;
      this.moving = true;
    } else {
      this.charX = this.targetX;
      if (this.moving || this.arrived !== this.idx) {
        this.moving = false;
        if (this.arrived !== this.idx) {
          this.arrived = this.idx;
          this.opts.onArrive?.(this.idx);
          const id = w.stops[this.idx].id;
          if (id === 'rivalry') this.celebrate();
          if (id === 'contact') this.ringBell();
        }
      }
    }
    const target = this.camTarget();
    this.camX += (target - this.camX) * Math.min(1, dt * (this.reduced ? 60 : 5));
    this.tod = this.computeTod();

    // Students
    for (const n of w.npcs) {
      if (this.t < n.pauseUntil) continue;
      const next = n.x + n.dir * n.speed * dt;
      // Back-path walkers turn around at the lake instead of crossing it (sprite is 7px wide).
      if (n.back && w.water.some(([a, b]) => next + 7 > a && next < b)) {
        n.dir = -n.dir;
        continue;
      }
      n.x = next;
      n.phase += (n.speed * dt) / 5;
      if (n.x > w.maxX) n.x = w.minX;
      if (n.x < w.minX) n.x = w.maxX;
      if (Math.random() < dt * 0.04) n.pauseUntil = this.t + 1.5 + Math.random() * 2.5;
    }
    // Squirrels
    for (const s of w.squirrels) {
      s.next -= dt;
      if (s.next <= 0 && !s.target) {
        s.target = s.home - 60 + Math.random() * 120;
        s.dir = s.target > s.x ? 1 : -1;
      }
      if (s.target !== undefined && s.target !== null) {
        s.x += s.dir * 34 * dt;
        s.hopT += dt;
        if ((s.dir > 0 && s.x >= s.target) || (s.dir < 0 && s.x <= s.target)) {
          s.target = null;
          s.next = 1.5 + Math.random() * 4;
        }
      }
    }

    if (this.reduced) return;
    const camDelta = this.camX - this.lastCam;
    this.lastCam = this.camX;
    this.updateLeaves(dt);
    // Birds
    if (this.birds.length < 2 && Math.random() < dt * 0.15) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const count = 3 + Math.floor(Math.random() * 3);
      const y = this.base + 30 + Math.random() * 50;
      this.birds.push({
        x: dir > 0 ? -30 : this.W + 30, y, dir, speed: 16 + Math.random() * 8,
        members: Array.from({ length: count }, (_, i) => ({ dx: -i * 7 * dir, dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3, ph: Math.random() })),
      });
    }
    for (const b of this.birds) b.x += b.dir * b.speed * dt - camDelta * 0.2;
    this.birds = this.birds.filter((b) => b.x > -80 && b.x < this.W + 80);
    // Fireworks
    for (const f of this.fireworks) {
      if (f.delay > 0) { f.delay -= dt; continue; }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 30 * dt;
      f.vx *= 0.985;
      f.life -= dt;
    }
    this.fireworks = this.fireworks.filter((f) => f.life > 0);
    if (this.bellT >= 0) {
      this.bellT += dt;
      if (this.bellT > 2.4) this.bellT = -1;
    }
  }

  // ---- drawing --------------------------------------------------------------
  buildSky() {
    this.skies = Object.fromEntries(SKY_ORDER.map((m) => [m, this.skyFor(m)]));
  }

  skyFor(mode) {
    const { W, H, base } = this;
    const [c, ctx] = makeCanvas(W, H);
    const pal = SKY[mode];
    const horizon = base + Y.lawn;
    const bandH = horizon / pal.length;
    for (let y = 0; y < H; y++) {
      const f = y / bandH;
      const i = Math.min(pal.length - 1, Math.floor(f));
      const frac = f - i;
      for (let x = 0; x < W; x++) {
        let col = pal[i];
        if (i < pal.length - 1 && frac > 0.65 && bayer(x, y) < (frac - 0.65) / 0.35) col = pal[i + 1];
        px(ctx, x, y, col);
      }
    }
    const r = rng(77);
    if (mode === 'day') {
      const sx = Math.round(W * 0.64);
      const sy = base + 24;
      dither(ctx, sx - 16, sy - 16, 33, 33, '#cfe2f6');
      disc(ctx, sx, sy, 13, '#e3eefa');
      disc(ctx, sx, sy, 10, '#fff4cf');
      disc(ctx, sx, sy, 8, '#fffbe8');
    } else if (mode === 'sunset') {
      const sx = Math.round(W * 0.3);
      const sy = horizon - 14;
      disc(ctx, sx, sy, 20, '#f7b765');
      disc(ctx, sx, sy, 15, '#fbd07c');
      disc(ctx, sx, sy, 12, '#fde6a6');
    } else {
      for (let k = 0; k < Math.round((W * horizon) / 900); k++) {
        const x = Math.floor(r() * W);
        const y = Math.floor(r() * horizon * 0.85);
        px(ctx, x, y, r() < 0.7 ? '#e8ecff' : '#9fb0ff');
        if (r() < 0.08) { px(ctx, x - 1, y, '#6f7fb8'); px(ctx, x + 1, y, '#6f7fb8'); px(ctx, x, y - 1, '#6f7fb8'); px(ctx, x, y + 1, '#6f7fb8'); }
      }
      const mx = Math.round(W * 0.72);
      const my = base + 34;
      dither(ctx, mx - 13, my - 13, 27, 27, '#24305a');
      disc(ctx, mx, my, 9, '#f3edd6');
      disc(ctx, mx + 4, my - 3, 8, pal[1]);
    }
    return c;
  }

  // Dusk/night colour wash, blended continuously by this.tod.
  tint(ctx, W, H) {
    const t = this.tod;
    if (t <= 0.001) return;
    const night = clamp01(t - 1);
    const dusk = clamp01(t);
    const R = Math.round(150 + (14 - 150) * night);
    const G = Math.round(70 + (20 - 70) * night);
    const B = Math.round(90 + (58 - 90) * night);
    const A = 0.26 * dusk + (0.62 - 0.26) * night;
    ctx.fillStyle = `rgba(${R}, ${G}, ${B}, ${A.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    const warm = 0.12 * (t <= 1 ? t : 2 - t);
    if (warm > 0.005) {
      ctx.fillStyle = `rgba(255, 150, 70, ${warm.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  sx(x, f = 1) {
    return Math.round(x - this.camX * f + this.W / 2);
  }

  render() {
    const main = this.ctx;
    const { W, H, base, world: w } = this;
    const cam = this.camX;
    const k = Math.min(1, Math.floor(this.tod));
    const frac = this.tod - k;
    main.drawImage(this.skies[SKY_ORDER[k]], 0, 0);
    if (frac > 0.003 && k < 2) {
      main.globalAlpha = frac;
      main.drawImage(this.skies[SKY_ORDER[k + 1]], 0, 0);
      main.globalAlpha = 1;
    }

    // Everything except the sky goes onto a transparent layer so dusk/night tint skips the sky.
    const ctx = this.lctx;
    this.ctx = ctx;
    ctx.clearRect(0, 0, W, H);

    const span = W + 160;
    w.clouds.forEach((cl, i) => {
      const cx = i * 173 + 40 + this.t * (2 + i * 0.6);
      const x = ((((cx - cam * 0.12) % span) + span) % span) - 80;
      const y = base + 14 + ((i * 37) % 70);
      ctx.globalAlpha = 1 - 0.55 * clamp01(this.tod - 1);
      ctx.drawImage(cl, Math.round(x), y);
      ctx.globalAlpha = 1;
    });
    this.renderBirds();

    ctx.drawImage(w.hills.c, this.sx(w.hills.x0, 0.3), base + Y.lawn - w.hills.c.height + 2);
    ctx.drawImage(w.far.c, this.sx(w.far.x0, 0.5), base + Y.lawn - w.far.c.height + 2);

    // Ground
    this.tileX(w.lawn, base + Y.lawn);
    this.tileX(w.backPath, base + Y.backPath);
    for (const ww of w.walkways) this.drawWorld(ww.c, ww.x, ww.y);
    this.tileX(w.path, base + Y.pathTop);
    rect(ctx, 0, base + Y.pathBottom, W, 1, '#5f9a3c');

    // Landmarks
    for (const s of w.stops) this.drawWorld(s.lm.c, s.lm.left, s.lm.top);
    this.renderLandmarkLife();

    // Depth-sorted props, people, and Naveen
    const items = [];
    for (const p of w.props) items.push({ y: p.bottom, draw: () => this.drawWorld(p.img, p.x, p.bottom - p.img.height) });
    for (const n of w.npcs) items.push({ y: n.y, draw: () => this.drawNpc(n) });
    for (const s of w.squirrels) items.push({ y: s.y, draw: () => this.drawSquirrel(s) });
    items.push({ y: Y.feet, draw: () => this.drawNaveen() });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    this.renderLeaves('mid');
    this.renderLighting();
    this.renderFgTrees();
    this.renderFireworks();
    this.renderDing();

    this.ctx = main;
    main.drawImage(this.layer, 0, 0);
  }

  tileX(img, y) {
    const off = ((Math.round(this.camX - this.W / 2) % img.width) + img.width) % img.width;
    for (let x = -off; x < this.W; x += img.width) this.ctx.drawImage(img, x, y);
  }

  drawWorld(img, x, y) {
    const sx = this.sx(x);
    if (sx > this.W || sx + img.width < 0) return;
    this.ctx.drawImage(img, sx, Math.round(y + this.base));
  }

  drawNpc(n) {
    const sx = this.sx(n.x);
    if (sx < -10 || sx > this.W + 10) return;
    const set = n.dir > 0 ? n.sprite.right : n.sprite.left;
    const paused = this.t < n.pauseUntil;
    const img = paused ? set.b : Math.floor(n.phase) % 2 ? set.a : set.b;
    const y = Math.round(n.y + this.base - img.height);
    this.ctx.fillStyle = 'rgba(30,50,20,0.25)';
    this.ctx.fillRect(sx - 1, y + img.height - 1, 9, 2);
    this.ctx.drawImage(img, sx, y);
  }

  drawSquirrel(s) {
    const sx = this.sx(s.x);
    if (sx < -10 || sx > this.W + 10) return;
    const set = s.dir > 0 ? this.world.squirrelSprite.right : this.world.squirrelSprite.left;
    const hopping = s.target !== undefined && s.target !== null;
    const hop = hopping ? Math.abs(Math.sin(s.hopT * 11)) * 3 : 0;
    const img = hopping && Math.sin(s.hopT * 11) > 0 ? set[1] : set[0];
    this.ctx.drawImage(img, sx, Math.round(s.y + this.base - img.height - hop));
  }

  drawNaveen() {
    const { ctx } = this;
    const sx = this.sx(this.charX) - 6;
    let img = this.naveen.idle;
    let bob = 0;
    if (this.moving) {
      const f = Math.floor(this.walk) % 4;
      img = f === 0 ? this.naveen.a : f === 2 ? this.naveen.b : this.naveen.idle;
      bob = f % 2 === 0 ? -1 : 0;
    } else {
      if (this.t > this.blinkAt) {
        img = this.naveen.blink;
        if (this.t > this.blinkAt + 0.14) this.blinkAt = this.t + 2 + Math.random() * 3;
      }
    }
    const y = Math.round(Y.feet + this.base - img.height + bob);
    ctx.fillStyle = 'rgba(30,50,20,0.3)';
    ctx.fillRect(sx, Math.round(Y.feet + this.base) - 1, 12, 2);
    ctx.fillRect(sx + 1, Math.round(Y.feet + this.base), 10, 1);
    ctx.drawImage(img, sx, y);
  }

  renderLandmarkLife() {
    const { ctx, base } = this;
    for (const s of this.world.stops) {
      const lm = s.lm;
      if (this.sx(lm.left) > this.W || this.sx(lm.left + lm.w) < 0) continue;
      const ex = lm.extras || {};
      if (ex.crowd) {
        // Fans hop up a pixel in small groups at their own rhythm, like a cheering student section.
        const cr = ex.crowd;
        for (let x = 0; x < lm.w; x++) {
          if (cr.skip(x)) continue;
          const fan = Math.floor(x / 2);
          const jump = !this.reduced && Math.sin(this.t * (7 + (fan % 5)) + fan * 1.7) > 0.45 ? 1 : 0;
          ctx.drawImage(cr.c, x, 0, 1, cr.rows, this.sx(lm.left + x), lm.top + cr.tops[x] + base - jump, 1, cr.rows);
        }
      }
      if (ex.pond) {
        const p = ex.pond;
        for (let k = 0; k < 14; k++) {
          const span = p.x1 - p.x0 - 30;
          const x = lm.left + p.x0 + 15 + ((k * 53 + this.t * (4 + (k % 3))) % span);
          const y = lm.top + p.y0 + 6 + ((k * 7) % (p.y1 - p.y0 - 12));
          rect(ctx, this.sx(x), y + base, 3, 1, k % 2 ? '#cfe4f7' : '#a9cdf0');
        }
      }
      if (ex.fountain) {
        const fx = lm.left + ex.fountain.x;
        const fy = lm.top + ex.fountain.y + base;
        const N = 26;
        for (let k = 0; k < N; k++) {
          const ph = (this.t * 0.8 + k / N) % 1;
          const side = (k % 3) - 1;
          const x = this.sx(fx + side * ph * (4 + (k % 4)));
          const y = Math.round(fy - 26 * 4 * ph * (1 - ph) * (side === 0 ? 1 : 0.7));
          px(ctx, x, y, ph > 0.85 ? '#a9cdf0' : '#f2f8ff');
        }
        rect(ctx, this.sx(fx) - 1, fy - 2, 3, 2, '#e8f2fc');
      }
      if (ex.bell) {
        let dx = 0;
        if (this.bellT >= 0) dx = Math.round(Math.sin(this.bellT * 14) * 2 * Math.max(0, 1 - this.bellT / 2.4));
        ctx.drawImage(this.bell, this.sx(lm.left + ex.bell.x - 3 + dx), lm.top + ex.bell.y + base);
      }
    }
  }

  renderDing() {
    if (this.bellT < 0) return;
    const s = this.world.stops.find((st) => st.id === 'contact');
    const ex = s.lm.extras.bell;
    const x = this.sx(s.lm.left + ex.x);
    const y = s.lm.top + ex.y + this.base - 10 - this.bellT * 8;
    const tw = textWidth(this.dingText);
    this.ctx.globalAlpha = Math.max(0, 1 - this.bellT / 2.4);
    drawText(this.ctx, this.dingText, x - tw / 2 + 1, y + 1, '#3a2a22');
    drawText(this.ctx, this.dingText, x - tw / 2, y, '#f2c14e');
    this.ctx.globalAlpha = 1;
  }

  // Screen placement of the big framing trees (parallax 1.25).
  fgTreeSlots() {
    const { W } = this;
    const margin = W < 300 ? -46 : 16;
    const slots = [];
    for (const s of this.world.stops) {
      for (const side of [-1, 1]) {
        const k = side < 0 ? 0 : 1;
        const img = this.world.fgTrees[k];
        const wx = s.x + (side * (W / 2 - margin)) / 1.25;
        const x = Math.round((wx - this.camX) * 1.25 + W / 2 - img.width / 2);
        if (x > W || x + img.width < 0) continue;
        slots.push({ k, wx, x, img });
      }
    }
    return slots;
  }

  renderFgTrees() {
    const layer = this.ctx;
    const fg = this.fgctx;
    fg.clearRect(0, 0, this.W, this.H);
    this.ctx = fg;
    for (const slot of this.fgTreeSlots()) fg.drawImage(slot.img, slot.x, FG_TREE_Y);
    this.renderLeaves('fg');
    fg.globalCompositeOperation = 'source-atop';
    this.tint(fg, this.W, this.H);
    fg.globalCompositeOperation = 'source-over';
    this.ctx = layer;
    layer.drawImage(this.fgLayer, 0, 0);
  }

  // Leaves are born inside canopies, tumble down, land, and fade.
  // `ax` anchors a leaf to its tree so it follows that tree's parallax.
  updateLeaves(dt) {
    const w = this.world;
    const cap = 90;
    const spawn = (kind, ax, img, baseY, groundY) => {
      if (this.leaves.length >= cap || !img.canopy) return;
      const cp = img.canopy;
      const colors = img.leafColors[Math.floor(Math.random() * img.leafColors.length)];
      this.leaves.push({
        kind, ax,
        ox: cp.x0 + 4 + Math.random() * Math.max(1, cp.x1 - cp.x0 - 8),
        y: baseY + cp.y0 + (0.35 + Math.random() * 0.55) * (cp.y1 - cp.y0),
        vy: 7 + Math.random() * 7,
        ph: Math.random() * 10,
        amp: 5 + Math.random() * 9,
        spin: 3 + Math.random() * 4,
        groundY,
        col: colors[0],
        dark: colors[1],
        rest: 0,
      });
    };
    // Big foreground trees shed the most.
    for (const slot of this.fgTreeSlots()) {
      if (Math.random() < dt * 2.6) spawn('fg', slot.wx, slot.img, FG_TREE_Y, this.H - 2 - Math.random() * 26);
    }
    // Trees along the paths.
    const left = this.camX - this.W / 2 - 60;
    const right = this.camX + this.W / 2 + 60;
    for (const p of w.props) {
      if (p.kind !== 'tree' || !p.img.canopy || p.x > right || p.x + p.img.width < left) continue;
      if (Math.random() < dt * 0.3) {
        const top = p.bottom - p.img.height;
        spawn('mid', p.x, p.img, top, Math.min(268, p.bottom + 4 + Math.random() * 46));
      }
    }
    for (const l of this.leaves) {
      if (l.rest > 0) { l.rest += dt; continue; }
      l.y += l.vy * dt;
      l.ox += (Math.sin(this.t * 1.5 + l.ph) * l.amp + 3) * dt;
      if (l.y >= l.groundY) { l.y = l.groundY; l.rest = dt; }
    }
    this.leaves = this.leaves.filter((l) => l.rest < 6);
  }

  renderLeaves(kind) {
    const { ctx, W } = this;
    for (const l of this.leaves) {
      if (l.kind !== kind) continue;
      let x;
      let y;
      if (kind === 'fg') {
        const tw = this.world.fgTrees[0].width;
        x = Math.round((l.ax - this.camX) * 1.25 + W / 2 - tw / 2 + l.ox);
        y = Math.round(l.y);
      } else {
        x = this.sx(l.ax + l.ox);
        y = Math.round(l.y + this.base);
      }
      if (x < -4 || x > W + 4) continue;
      const fade = l.rest > 4.5 ? Math.max(0, 1 - (l.rest - 4.5) / 1.5) : 1;
      ctx.globalAlpha = fade;
      const step = Math.floor(this.t * l.spin + l.ph);
      const frame = l.rest > 0 ? 1 : ((step % 4) + 4) % 4;
      const shape = kind === 'fg' ? LEAF_FRAMES[frame] : LEAF_FRAMES_SMALL[frame % 2];
      if (!shape) continue;
      for (const [dx, dy, d] of shape) px(ctx, x + dx, y + dy, d ? l.dark : l.col);
    }
    ctx.globalAlpha = 1;
  }

  renderBirds() {
    const [a, b] = this.world.bird;
    for (const fl of this.birds) {
      for (const m of fl.members) {
        const img = Math.floor(this.t * 4 + m.ph * 2) % 2 ? a : b;
        this.ctx.drawImage(img, Math.round(fl.x + m.dx), Math.round(fl.y + m.dy));
      }
    }
  }

  renderFireworks() {
    for (const f of this.fireworks) {
      if (f.delay > 0) continue;
      this.ctx.globalAlpha = Math.min(1, f.life * 1.4);
      px(this.ctx, this.sx(f.x), f.y + this.base, f.col);
      this.ctx.globalAlpha = 1;
    }
  }

  renderLighting() {
    if (this.tod <= 0.001) return;
    const { ctx, W, H, base } = this;
    const nightAmt = clamp01(this.tod - 1);
    const night = nightAmt > 0.35;
    const litFrac = this.tod < 0.45 ? 0 : Math.min(0.68, (this.tod - 0.45) * 0.45);
    ctx.globalCompositeOperation = 'source-atop';
    this.tint(ctx, W, H);
    ctx.globalCompositeOperation = 'source-over';
    for (const s of this.world.stops) {
      const lm = s.lm;
      if (this.sx(lm.left) > W || this.sx(lm.left + lm.w) < 0) continue;
      lm.lights.forEach((l, i) => {
        const x = this.sx(lm.left + l.x);
        const y = lm.top + l.y + base;
        if (l.sign) { if (this.tod > 0.5) ctx.drawImage(lm.c, l.x, l.y, l.w, l.h, x, y, l.w, l.h); return; }
        if (l.blink) { if (Math.floor(this.t * 1.5) % 2 === 0) px(ctx, x, y, '#ff4b4b'); return; }
        if (l.lamp) { if (night) { rect(ctx, x, y, l.w, l.h, '#fff3c4'); this.glow(x + l.w / 2, y + 4, 26); } return; }
        const lit = hash(i + s.x) < litFrac;
        if (!lit) return;
        ctx.drawImage(lm.lit, l.x, l.y, l.w, l.h, x, y, l.w, l.h);
      });
    }
    if (night) {
      for (const lp of this.world.lamps) {
        const x = this.sx(lp.x);
        if (x < -30 || x > W + 30) continue;
        rect(ctx, x - 1, lp.y + base + 1, 3, 2, '#fff3c4');
        this.glow(x, lp.y + base + 2, 16);
      }
    }
  }

  glow(x, y, r) {
    const { ctx } = this;
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 3; k >= 1; k--) {
      ctx.globalAlpha = 0.06;
      disc(ctx, Math.round(x), Math.round(y), Math.round((r * k) / 3), '#ffb85a');
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
