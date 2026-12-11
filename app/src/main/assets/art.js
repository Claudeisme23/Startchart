/* Starchart card art: original pixel sprites rendered once to data URLs. Printed-card look. */
(function (root) {
  const INK = { sun: '#c0392b', moon: '#23315f', star: '#1d6fa5', nebula: '#7b2d9b' };
  const LIT = { sun: '#f39c3d', moon: '#8ea2e0', star: '#7cc8ff', nebula: '#c792ff' };
  const ROBE2 = { sun: '#7d1f16', moon: '#121a38', star: '#0f4268', nebula: '#4a1660' };
  const SMALL = {
    sun: ['.#.#.#.', '#.###.#', '.#o###.', '##o####', '.#####.', '#.###.#', '.#.#.#.'],
    moon: ['..###', '.##..', '##o..', '##o..', '##o..', '.##..', '..###'],
    star: ['...#...', '..###..', '#######', '.##o##.', '..###..', '.##.##.', '.#...#.'],
    nebula: ['.####..', '#....#.', '#.##..#', '#.#o#.#', '#..##.#', '.#....#', '..####.']
  };
  const BIG = {
    sun: ['......#......', '.#....#....#.', '..#.......#..', '.....###.....', '....#####....', '...##o####...', '##.##o####.##', '...#######...', '....#####....', '.....###.....', '..#.......#..', '.#....#....#.', '......#......'],
    moon: ['...#####', '.####...', '.###....', '###o....', '###o....', '###o....', '###o....', '###o....', '###o....', '###o....', '.###....', '.####...', '...#####'],
    star: ['......#......', '......#......', '.....###.....', '.....#o#.....', '#############', '.####o######.', '..#########..', '...#######...', '...###o###...', '..####.####..', '..###...###..', '.##.......##.', '.#.........#.'],
    nebula: ['....#####....', '..##.....##..', '.#...###...#.', '#...#...#...#', '#..#..o..#..#', '#..#.ooo.#..#', '#..#..o..#..#', '#...#...#..#.', '.#...###..#..', '..#......#...', '...##..##....', '.....##......']
  };
  const COURT = {
    13: ['....C.CC.C....', '....CCCCCC....', '....CgCCgC....', '...HSSSSSSH...', '...SSESSESS...', '...SSSSSSSS...', '...BSSMMSSB...', '....BBBBBB....', '..RRRBBBBRRR..', '.RRLRRRRRRLRR.', 'RRRLRRgRRRLRRR', 'RRRLRRRRRRLRRR'],
    12: ['....C.CC.C....', '....CCCCCC....', '...HHHHHHHH...', '..HHSSSSSSHH..', '..HSSESSESSH..', '..HSSSSSSSSH..', '..HSSSMMSSSH..', '..HHSSSSSSHH..', '..HH.LLLL.HH..', '.RRRRLLLLRRRR.', 'RRRRRLggLRRRRR', 'RRRRRRLLRRRRRR'],
    11: ['..........F...', '.....PPPPPF...', '...PPPPPPPP...', '..PPPPPPPPPP..', '...SSSSSSSS...', '...SESSSSES...', '...SSSSSSSS...', '...SSSMMSSS...', '....SSSSSS....', '..LLLLLLLLLL..', '.RRRRRRRRRRRR.', 'RRRgRRRRRRgRRR']
  };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function paint(ctx, rows, pal, ox = 0, oy = 0) {
    rows.forEach((r, y) => [...r].forEach((ch, x) => { const col = pal[ch]; if (col) { ctx.fillStyle = col; ctx.fillRect(ox + x, oy + y, 1, 1); } }));
  }
  function sprite(rows, pal) {
    const w = Math.max(...rows.map(r => r.length)), c = canvas(w, rows.length);
    paint(c.getContext('2d'), rows, pal); return c.toDataURL();
  }
  function court(rank, suit) {
    const rows = COURT[rank], w = 14, h = rows.length, c = canvas(w, h * 2 + 1), x = c.getContext('2d');
    const pal = { C: '#e0a92a', g: '#ffd75e', H: '#4a2a1a', S: '#f2c79b', E: '#1a1220', M: '#b0403a', B: '#d9d2c3', R: INK[suit], L: '#f6efdc', P: INK[suit], F: LIT[suit] };
    paint(x, rows, pal);
    x.fillStyle = ROBE2[suit]; x.fillRect(0, h, w, 1);
    x.save(); x.translate(w, h * 2 + 1); x.rotate(Math.PI); paint(x, rows, pal); x.restore();
    return c.toDataURL();
  }
  function paper() {
    const c = canvas(48, 48), x = c.getContext('2d'), img = x.createImageData(48, 48);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 48 * 48; i++) {
      const n = r(); const v = n > 0.93 ? 222 : n > 0.75 ? 240 : n < 0.04 ? 210 : 252;
      img.data[i * 4] = v; img.data[i * 4 + 1] = v - 3; img.data[i * 4 + 2] = v - 12; img.data[i * 4 + 3] = 255;
    }
    // a few paper fibres
    for (let k = 0; k < 10; k++) { let px = (r() * 48) | 0, py = (r() * 48) | 0; for (let j = 0; j < 4; j++) { const i = (((py + j) % 48) * 48 + ((px + (j >> 1)) % 48)) * 4; img.data[i] -= 18; img.data[i + 1] -= 18; img.data[i + 2] -= 14; } }
    x.putImageData(img, 0, 0); return c.toDataURL();
  }
  const cache = {};
  const get = (k, f) => cache[k] || (cache[k] = f());
  const ART = {
    INK,
    pip: s => get('p' + s, () => sprite(SMALL[s], { '#': INK[s], o: LIT[s] })),
    big: s => get('b' + s, () => sprite(BIG[s], { '#': INK[s], o: LIT[s] })),
    court: (r, s) => get('c' + r + s, () => court(r, s)),
    paper: () => get('paper', paper),
    _data: { SMALL, BIG, COURT }
  };
  root.ART = ART;
})(typeof window !== 'undefined' ? window : globalThis);
