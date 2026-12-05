import { useEffect, useState } from 'react';
import Game from './components/Game.jsx';
import ClassicView from './components/ClassicView.jsx';
import './styles/pixel.css';

const isClassicUrl = () => new URLSearchParams(window.location.search).get('view') === 'classic';

export default function App() {
  const [classic, setClassic] = useState(isClassicUrl());

  useEffect(() => {
    const onPop = () => setClassic(isClassicUrl());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('is-classic', classic);
  }, [classic]);

  const show = (toClassic) => {
    const url = toClassic ? `${window.location.pathname}?view=classic` : window.location.pathname;
    window.history.pushState(null, '', url);
    window.scrollTo(0, 0);
    setClassic(toClassic);
  };

  return classic ? <ClassicView onPlay={() => show(false)} /> : <Game onClassic={() => show(true)} />;
}
