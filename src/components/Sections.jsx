import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import emailjs from '@emailjs/browser';
import {
  ABOUT, SKILLS, RESEARCH, INDUSTRY, PROJECTS, RIVALRY, CONTACT, LINKS,
} from '../data/content.js';
import resume from '../assets/resume.pdf';

const photos = Object.values(import.meta.glob('../assets/img/naveen/*.{avif,png,jpg,jpeg}', { eager: true, import: 'default' }));
const projectImgs = import.meta.glob('../assets/img/projects/*.{avif,png,jpg,jpeg}', { eager: true, import: 'default' });
const projectImg = (file) => {
  if (!file) return null;
  const key = Object.keys(projectImgs).find((k) => k.endsWith(file));
  return key ? projectImgs[key] : null;
};

function Stats({ items }) {
  return (
    <dl className="stats">
      {items.map((s) => (
        <div className="stat" key={s.label}>
          <dt>{s.value}</dt>
          <dd>{s.label}</dd>
        </div>
      ))}
    </dl>
  );
}
Stats.propTypes = { items: PropTypes.array.isRequired };

function Chips({ items }) {
  return (
    <ul className="chips">
      {items.map((t) => <li key={t}>{t}</li>)}
    </ul>
  );
}
Chips.propTypes = { items: PropTypes.array.isRequired };

function Quest({ q, defaultOpen }) {
  return (
    <details className="quest" open={defaultOpen}>
      <summary>
        <span className="quest-org">{q.org}</span>
        <span className="quest-meta">{q.role} · {q.dates}</span>
        <span className="quest-title">{q.title}</span>
        <span className="quest-summary">{q.summary}</span>
      </summary>
      <div className="quest-body">
        <Stats items={q.stats} />
        {q.story.map((s) => (
          <div className="story" key={s.h}>
            <h4>{s.h}</h4>
            <p>{s.p}</p>
          </div>
        ))}
        <Chips items={q.tech} />
      </div>
    </details>
  );
}
Quest.propTypes = { q: PropTypes.object.isRequired, defaultOpen: PropTypes.bool };

// ---------------------------------------------------------------------------
export function AboutSection() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (photos.length < 2) return undefined;
    const id = setInterval(() => setI((v) => (v + 1) % photos.length), 3600);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="about-grid">
      <div className="photo-frame">
        {photos.map((src, k) => (
          <img key={src} src={src} alt={k === i ? 'Naveen Kamath' : ''} className={k === i ? 'on' : ''} />
        ))}
      </div>
      <div>
        <h3 className="lead">{ABOUT.heading}</h3>
        {ABOUT.paragraphs.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
        <div className="btn-row">
          <a className="btn" href={resume} download="Naveen_Kamath_Resume.pdf">Download résumé</a>
          <a className="btn btn-ghost" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a className="btn btn-ghost" href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </div>
      <div className="about-stats"><Stats items={ABOUT.stats} /></div>
    </div>
  );
}

const BOOK_COLORS = ['#bb2a2f', '#2f5d8a', '#3f7a46', '#8a5a2b', '#5b3f86', '#b5832a', '#2d6b6b', '#7e1a1f'];
export function SkillsSection() {
  return (
    <div className="library">
      <p className="muted">Every shelf in the stacks, sorted the way I use them.</p>
      {SKILLS.shelves.map((shelf, si) => (
        <div className="shelf" key={shelf.name}>
          <h4 className="plaque">{shelf.name}</h4>
          <ul className="books">
            {shelf.items.map((it, k) => (
              <li
                key={it}
                className={`book h${(k * 7 + si * 3) % 3}`}
                style={{ '--book': BOOK_COLORS[(k * 5 + si * 3) % BOOK_COLORS.length] }}
              >
                {it}
              </li>
            ))}
          </ul>
          <div className="plank" />
        </div>
      ))}
      <p className="courses"><span className="label">Relevant courses</span> {SKILLS.courses.join(' · ')}</p>
    </div>
  );
}

export function ResearchSection({ classic }) {
  return (
    <div className="quests">
      <p className="muted">Three labs, three different problems. Open a card for the full story.</p>
      {RESEARCH.map((q, i) => <Quest key={q.org} q={q} defaultOpen={classic || i === 0} />)}
    </div>
  );
}
ResearchSection.propTypes = { classic: PropTypes.bool };

export function IndustrySection({ classic }) {
  return (
    <div className="quests">
      <p className="muted">Four summers in industry: three at the Air Force Research Lab, then JPMorgan Chase.</p>
      {INDUSTRY.map((q, i) => <Quest key={q.org} q={q} defaultOpen={classic || i === 0} />)}
    </div>
  );
}
IndustrySection.propTypes = { classic: PropTypes.bool };

export function ProjectsSection() {
  return (
    <div className="projects-grid">
      {PROJECTS.map((p) => {
        const img = projectImg(p.image);
        return (
          <article className="project" key={p.name}>
            {img && <img src={img} alt={`${p.name} screenshot`} loading="lazy" />}
            <div className="project-body">
              <h4>{p.name}</h4>
              <span className="quest-meta">{p.context}</span>
              <p>{p.description}</p>
              <Chips items={p.tools} />
              {p.link && <a className="btn btn-small" href={p.link} target="_blank" rel="noreferrer">View on GitHub ▶</a>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function RivalrySection() {
  const img = projectImg(RIVALRY.image);
  return (
    <div className="rivalry">
      <div className="scoreboard">
        <div className="sb-title">RANK THE RIVALRY</div>
        <div className="sb-grid">
          {RIVALRY.board.map((b) => (
            <div className="sb-cell" key={b.label}>
              <span className="led">{b.value}</span>
              <span className="sb-label">{b.label}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="lead-p">{RIVALRY.pitch}</p>
      <div className="btn-row">
        <a className="btn" href={LINKS.rivalry} target="_blank" rel="noreferrer">Play RankTheRivalry.com ▶</a>
      </div>
      <h3 className="section-sub">Game recap</h3>
      <ol className="recap">
        {RIVALRY.recap.map((r) => (
          <li key={r.q}>
            <span className="q-badge">{r.q}</span>
            <div>
              <span className="quest-meta">{r.when}</span>
              <p>{r.p}</p>
            </div>
          </li>
        ))}
      </ol>
      {img && <img className="shot" src={img} alt="RankTheRivalry.com screenshot" loading="lazy" />}
      <Chips items={RIVALRY.tech} />
    </div>
  );
}

export function ContactSection({ onSent }) {
  const empty = { firstName: '', lastName: '', email: '', message: '' };
  const [form, setForm] = useState(empty);
  const [state, setState] = useState({ busy: false, msg: '', ok: null });
  const ref = useRef();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const send = (e) => {
    e.preventDefault();
    if (!form.firstName || !form.email || !form.message) {
      setState({ busy: false, ok: false, msg: 'Please fill in your name, email, and a message.' });
      return;
    }
    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    if (!serviceId || !templateId || !publicKey) {
      setState({ busy: false, ok: false, msg: `The mail room is closed right now. Email me at ${LINKS.email}.` });
      return;
    }
    setState({ busy: true, ok: null, msg: '' });
    emailjs.sendForm(serviceId, templateId, ref.current, publicKey)
      .then(() => {
        setState({ busy: false, ok: true, msg: 'Message sent. You hear the bell ring across the Oval.' });
        setForm(empty);
        onSent?.();
      })
      .catch(() => setState({ busy: false, ok: false, msg: 'Something went wrong. Please try again.' }));
  };

  return (
    <div className="contact">
      <h3 className="lead">{CONTACT.heading}</h3>
      <p>{CONTACT.blurb}</p>
      <form ref={ref} onSubmit={send} className="contact-form">
        <label>
          <span>First name</span>
          <input name="first_name" value={form.firstName} onChange={set('firstName')} autoComplete="given-name" required />
        </label>
        <label>
          <span>Last name</span>
          <input name="last_name" value={form.lastName} onChange={set('lastName')} autoComplete="family-name" />
        </label>
        <label className="full">
          <span>Email</span>
          <input name="email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        </label>
        <label className="full">
          <span>Message</span>
          <textarea name="message" rows={5} value={form.message} onChange={set('message')} required />
        </label>
        <div className="full form-foot">
          <button className="btn" type="submit" disabled={state.busy}>{state.busy ? 'Ringing…' : 'Ring the bell ▶'}</button>
          {state.msg && <p className={state.ok ? 'ok' : 'err'} role="status">{state.msg}</p>}
        </div>
      </form>
      <div className="btn-row">
        <a className="btn btn-ghost" href={`mailto:${LINKS.email}`}>{LINKS.email}</a>
        <a className="btn btn-ghost" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        <a className="btn btn-ghost" href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
        <a className="btn btn-ghost" href={LINKS.instagram} target="_blank" rel="noreferrer">Instagram</a>
      </div>
    </div>
  );
}
ContactSection.propTypes = { onSent: PropTypes.func };
