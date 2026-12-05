import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Engine, TIME_MODES } from '../game/engine.js';
import { STOP_META } from '../data/stops.js';
import { HERO, LINKS } from '../data/content.js';
import { SECTIONS } from './sectionMap.js';
import PixelIcon from './PixelIcon.jsx';
import resume from '../assets/resume.pdf';

const TIME_LABEL = { day: 'Day', sunset: 'Dusk', night: 'Night' };

function indexFromHash() {
  const id = window.location.hash.replace('#', '');
  const i = STOP_META.findIndex((s) => s.id === id);
  return i < 0 ? 0 : i;
}

function initialTime() {
  const t = new URLSearchParams(window.location.search).get('time');
  return TIME_MODES.includes(t) ? t : 'day';
}

function isTyping(el) {
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

function Panel({ index, onStep, collapsed, setCollapsed, children }) {
  const stop = STOP_META[index];
  const next = STOP_META[index + 1];
  const prev = STOP_META[index - 1];
  const scrollRef = useRef(null);
  const acc = useRef(0);
  const timer = useRef(0);
  const mountedAt = useRef(performance.now());
  const [prog, setProg] = useState(0);

  useEffect(() => {
    mountedAt.current = performance.now();
    acc.current = 0;
    setProg(0);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [index]);

  // Scrolling past the end of a panel walks to the next stop.
  const onWheel = (e) => {
    const el = scrollRef.current;
    if (!el) return;
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    const atTop = el.scrollTop <= 1;
    if ((d > 0 && atBottom && next) || (d < 0 && atTop && prev && index > 1)) {
      if (performance.now() - mountedAt.current < 700) return;
      acc.current += d;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => { acc.current = 0; setProg(0); }, 450);
      const p = acc.current / 420;
      setProg(p);
      if (Math.abs(p) >= 1) {
        acc.current = 0;
        setProg(0);
        onStep(Math.sign(p));
      }
    } else if (acc.current) {
      acc.current = 0;
      setProg(0);
    }
  };

  return (
    <section className={`panel pixel-box${collapsed ? ' collapsed' : ''}`} aria-labelledby="panel-title">
      <header className="panel-head">
        <span className="kicker">
          Stop {index + 1}/{STOP_META.length} <span className="sep">·</span> {stop.name}
        </span>
        <span className="pips" aria-hidden="true">
          {STOP_META.map((s, i) => <i key={s.id} className={i < index ? 'done' : i === index ? 'now' : ''} />)}
        </span>
        <button type="button" className="panel-toggle" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed}>
          {collapsed ? '▴ Open' : '▾ Look around'}
        </button>
      </header>
      <div className="panel-scroll" ref={scrollRef} onWheel={onWheel}>
        <h2 id="panel-title" className="panel-title">{stop.label}</h2>
        {children}
        {next && (
          <div className="panel-foot">
            <button type="button" className="btn" onClick={() => onStep(1)}>
              Next stop: {next.name} ▶
            </button>
          </div>
        )}
      </div>
      {prog !== 0 && (
        <div className="overscroll" aria-hidden="true">
          <div className="fill" style={{ width: `${Math.min(100, Math.abs(prog) * 100)}%` }} />
          <span>{prog > 0 ? `Keep scrolling to walk to ${next?.name}` : `Keep scrolling to walk back to ${prev?.name}`}</span>
        </div>
      )}
    </section>
  );
}
Panel.propTypes = {
  index: PropTypes.number.isRequired,
  onStep: PropTypes.func.isRequired,
  collapsed: PropTypes.bool,
  setCollapsed: PropTypes.func.isRequired,
  children: PropTypes.node,
};

export default function Game({ onClassic }) {
  const canvasRef = useRef(null);
  const billboardRef = useRef(null);
  const engineRef = useRef(null);
  const initial = useRef(indexFromHash()).current;
  const [target, setTarget] = useState(initial);
  const [arrived, setArrived] = useState(initial);
  const [mode, setMode] = useState(initialTime);
  const [collapsed, setCollapsed] = useState(false);
  const [walked, setWalked] = useState(initial !== 0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const engine = new Engine(canvasRef.current, {
      initial,
      mode: initialTime(),
      reducedMotion: reduced,
      onTarget: (i) => setTarget(i),
      onArrive: (i) => {
        setArrived(i);
        if (i >= 0) {
          const id = STOP_META[i].id;
          window.history.replaceState(null, '', i === 0 ? window.location.pathname + window.location.search : `#${id}`);
        }
      },
      onFrame: (camX, scale) => {
        const el = billboardRef.current;
        if (!el) return;
        const dx = (engine.world.stops[0].x - camX) * scale;
        el.style.transform = `translate3d(${Math.round(dx)}px,0,0)`;
        el.style.visibility = Math.abs(dx) > window.innerWidth * 1.2 ? 'hidden' : 'visible';
      },
    });
    engineRef.current = engine;
    return () => engine.destroy();
  }, [initial]);

  const go = useCallback((i) => {
    engineRef.current?.goTo(i);
    setCollapsed(false);
    setWalked(true);
    setMenuOpen(false);
  }, []);
  const step = useCallback((d) => {
    const e = engineRef.current;
    if (!e) return;
    go(e.idx + d);
  }, [go]);

  // Keyboard, wheel, and swipe navigation.
  useEffect(() => {
    let acc = 0;
    let locked = false;
    let timer = 0;
    const onKey = (e) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { if (!e.repeat) step(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { if (!e.repeat) step(-1); }
      else if (e.key === 'Enter' && engineRef.current?.idx === 0 && e.target === document.body) step(1);
    };
    const onWheel = (e) => {
      if (e.target.closest?.('.panel-scroll, .hud-menu')) return;
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      clearTimeout(timer);
      timer = setTimeout(() => { locked = false; acc = 0; }, 200);
      if (locked) return;
      acc += d;
      if (Math.abs(acc) > 40) {
        step(Math.sign(acc));
        locked = true;
        acc = 0;
      }
    };
    let start = null;
    const onTouchStart = (e) => {
      if (e.target.closest?.('.panel-scroll, input, textarea, button, a')) { start = null; return; }
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchEnd = (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
      if (Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
      else step(dy < 0 ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      clearTimeout(timer);
    };
  }, [step]);

  const cycleTime = () => {
    const next = TIME_MODES[(TIME_MODES.indexOf(mode) + 1) % TIME_MODES.length];
    setMode(next);
    engineRef.current?.setMode(next);
  };

  const stop = STOP_META[target];
  const walking = arrived !== target;
  const Section = SECTIONS[stop.id];
  const showPanel = !walking && target > 0 && Section;

  return (
    <div className="game">
      <canvas ref={canvasRef} className="scene" aria-hidden="true" />

      {/* Title billboard, anchored to the Oval in world space */}
      <div className="billboard-anchor" ref={billboardRef}>
        <div className="bb-column">
          <div className="ribbon">Unofficial fan-made portfolio · not affiliated with The Ohio State University</div>
          <div className="board">
            <div className="board-inner">
              <span className="board-kicker">— {HERO.kicker} —</span>
              <h1 className="board-name">
                <span>{HERO.name[0]}</span> <span>{HERO.name[1]}</span>
              </h1>
              <span className="board-sub">✦ {HERO.sub} ✦</span>
            </div>
          </div>
          <div className="posts"><i /><i /></div>
        </div>
        <div className="bb-cta">
          <div className="info-box pixel-box">
            <span className="label">{HERO.tagline}</span>
            <p>{HERO.blurb}</p>
          </div>
          <button type="button" className="btn btn-play" onClick={() => go(1)}>Play ▶</button>
          <button type="button" className="link-btn" onClick={onClassic}>In a hurry? Classic view</button>
        </div>
      </div>

      {/* HUD */}
      <button type="button" className="logo" onClick={() => go(0)} aria-label="Back to the start">NAVEEN</button>

      <nav className="stopbar" aria-label="Campus stops">
        <ul className="pixel-box">
          {STOP_META.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={i === target ? 'active' : ''}
                onClick={() => go(i)}
                aria-label={`${s.name}: ${s.label}`}
                aria-current={i === target ? 'location' : undefined}
                title={`${s.name} · ${s.label}`}
              >
                <PixelIcon name={s.icon} />
                {i === target && <span className="you" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
        <div className="loc-chip">
          <span className="dot" /> {walking ? `Walking to ${stop.name}` : stop.name}
        </div>
      </nav>

      <main aria-live="polite">
        {showPanel && (
          <Panel key={target} index={target} onStep={step} collapsed={collapsed} setCollapsed={setCollapsed}>
            <Section onSent={() => engineRef.current?.ringBell('DING DONG!')} />
          </Panel>
        )}
      </main>

      <div className="bottom-nav">
        <button type="button" className="nav-arrow" onClick={() => step(-1)} disabled={target === 0} aria-label="Previous stop">◀</button>
        <span className="nav-label">
          <b>{target + 1}/{STOP_META.length}</b> {stop.label}
        </span>
        <button type="button" className="nav-arrow" onClick={() => step(1)} disabled={target === STOP_META.length - 1} aria-label="Next stop">▶</button>
        <button type="button" className="menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label="Menu">☰</button>
      </div>

      {!walked && <div className="walk-hint">← → or scroll to walk</div>}

      <aside className={`hud-menu pixel-box${menuOpen ? ' open' : ''}`}>
        <div className="hud-links">
          <a href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={LINKS.instagram} target="_blank" rel="noreferrer">Instagram</a>
          <a href={resume} download="Naveen_Kamath_Resume.pdf">Résumé</a>
        </div>
        <div className="hud-controls">
          <button type="button" onClick={cycleTime} aria-label={`Time of day: ${TIME_LABEL[mode]}. Click to change.`}>
            Time: {TIME_LABEL[mode]}
          </button>
          <button type="button" onClick={onClassic}>Classic view</button>
        </div>
      </aside>
    </div>
  );
}
Game.propTypes = { onClassic: PropTypes.func.isRequired };
