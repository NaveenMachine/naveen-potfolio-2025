import PropTypes from 'prop-types';

// 11x11 pixel icons. "x" uses currentColor, "a" uses the accent color.
const ICONS = {
  oval: [
    'xxxxxxxxxxx',
    'xaaaaaaaaax',
    'xaxxxaxxxax',
    'xaaaaaaaaax',
    'xxxxxxxxxxx',
    '..x.....x..',
    '..x.....x..',
    '..x.....x..',
    '..x.....x..',
    'xxxxxxxxxxx',
    '...........',
  ],
  union: [
    '.....x.....',
    '....xxx....',
    '...xx.xx...',
    '..xx...xx..',
    'xxxxxxxxxxx',
    'x.x.xax.x.x',
    'x.x.xax.x.x',
    'xxxxxxxxxxx',
    'x.x.x.x.x.x',
    'xxxxxxxxxxx',
    'aaaaaaaaaaa',
  ],
  library: [
    '...aaaaa...',
    '..aaaaaaa..',
    'xxxxxxxxxxx',
    '...........',
    '.x..x.x..x.',
    '.x..x.x..x.',
    '.x..x.x..x.',
    '.x..x.x..x.',
    'xxxxxxxxxxx',
    'xxxxxxxxxxx',
    '...........',
  ],
  lab: [
    '...xxxxx...',
    '....x.x....',
    '....x.x....',
    '....x.x....',
    '...x...x...',
    '..x.....x..',
    '.x.aaaaa.x.',
    'x.aaaaaaa.x',
    'x.aaaaaaa.x',
    'xxxxxxxxxxx',
    '...........',
  ],
  briefcase: [
    '...........',
    '....xxx....',
    '...x...x...',
    'xxxxxxxxxxx',
    'x.........x',
    'x....a....x',
    'xxxxxaxxxxx',
    'x.........x',
    'x.........x',
    'xxxxxxxxxxx',
    '...........',
  ],
  lake: [
    '.....a.....',
    '....a.a....',
    '...a.a.a...',
    '.....a.....',
    '.....x.....',
    '...xxxxx...',
    '...........',
    'xx..xx..xx.',
    '..xx..xx..x',
    '...........',
    'xx..xx..xx.',
  ],
  stadium: [
    '...........',
    '..xxxxxxx..',
    '.xx.....xx.',
    'xx.aaaaa.xx',
    'x.aa...aa.x',
    'x.a.....a.x',
    'x.a.....a.x',
    'x.aa...aa.x',
    'xx.a...a.xx',
    '.x.......x.',
    '...........',
  ],
  bell: [
    '.....x.....',
    '....xxx....',
    '...xxxxx...',
    '..xxxxxxx..',
    '..xxxxxxx..',
    '..xxxxxxx..',
    '.xxxxxxxxx.',
    'xxxxxxxxxxx',
    '.....a.....',
    '....aaa....',
    '...........',
  ],
};

export default function PixelIcon({ name, size = 22, accent = '#e0464c' }) {
  const rows = ICONS[name] || ICONS.oval;
  const rects = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.') { x++; continue; }
      let run = 1;
      while (row[x + run] === ch) run++;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={run} height={1} fill={ch === 'a' ? accent : 'currentColor'} />);
      x += run;
    }
  });
  return (
    <svg width={size} height={size} viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true">
      {rects}
    </svg>
  );
}

PixelIcon.propTypes = {
  name: PropTypes.string.isRequired,
  size: PropTypes.number,
  accent: PropTypes.string,
};
