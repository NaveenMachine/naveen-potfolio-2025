import PropTypes from 'prop-types';
import { STOP_META } from '../data/stops.js';
import { HERO, LINKS } from '../data/content.js';
import { SECTIONS } from './sectionMap.js';
import resume from '../assets/resume.pdf';

// A plain, fast-to-skim page with the same content as the campus.
export default function ClassicView({ onPlay }) {
  return (
    <div className="classic">
      <header className="classic-hero">
        <div className="classic-wrap">
          <span className="label">{HERO.sub}</span>
          <h1>Naveen Kamath</h1>
          <p>{HERO.tagline}</p>
          <div className="btn-row">
            <button type="button" className="btn btn-walk" onClick={onPlay}>Walk the campus ▶</button>
            <a className="btn btn-ghost" href={resume} download="Naveen_Kamath_Resume.pdf">Résumé</a>
            <a className="btn btn-ghost" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="btn btn-ghost" href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
          </div>
          <nav className="classic-toc" aria-label="Sections">
            {STOP_META.slice(1).map((s) => <a key={s.id} href={`#c-${s.id}`}>{s.label}</a>)}
          </nav>
        </div>
      </header>
      <main className="classic-wrap">
        {STOP_META.slice(1).map((s) => {
          const Section = SECTIONS[s.id];
          return (
            <section key={s.id} id={`c-${s.id}`} className="classic-section pixel-box">
              <span className="kicker">{s.name}</span>
              <h2 className="panel-title">{s.label}</h2>
              <Section classic />
            </section>
          );
        })}
        <footer className="classic-foot">
          Unofficial fan-made portfolio. Not affiliated with or endorsed by The Ohio State University.
        </footer>
      </main>
    </div>
  );
}
ClassicView.propTypes = { onPlay: PropTypes.func.isRequired };
