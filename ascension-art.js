'use strict';
// ===== The Ascension, drawn: defenses, elements and the great blows =====
// Pictures only: nothing here changes a match. Everything keeps to the three colours of the world; FX lays the light on top.

// small figures, drawn at any size: # bright, + middle, o dark
const AM = {
  sword: ['....#....', '...###...', '...#+#...', '...#+#...', '...#+#...', '...#+#...', '...#+#...', '...#+#...', '...#+#...', '...#+#...', '.#######.', '.#..+..#.', '....+....', '....+....', '...###...'],
  arrow: ['.#...#.', '.##.##.', '..#+#..', '...+...', '...+...', '...+...', '...+...', '.#.+.#.', '.##+##.', '..###..', '...#...'],
  bolt: ['...###..', '..###...', '..###...', '.####...', '.######.', '...###..', '..###...', '..##....', '.###....', '.##.....', '.#......'],
  knife: ['...#...', '...#...', '..##...', '..##...', '..##...', '..##...', '.####..', '...+...', '...+...'],
  rock: ['...####..', '..##++##.', '.##+++++#', '##+++o++#', '#++o++++#', '#+++++o+#', '##++o+++#', '.##+++##.', '..#####..'],
  light: ['....#....', '....#....', '...###...', '...#+#...', '...#+#...', '####+####', '##+++++##', '####+####', '...#+#...', '...#+#...', '...###...', '....#....', '....#....'],
  hammer: ['.#########.', '##+++++++##', '#+++###+++#', '#++##+##++#', '#+++###+++#', '##+++++++##', '.#########.', '....#+#....', '....#+#....', '....#+#....', '....#+#....', '....#+#....', '....###....'],
  skull: ['..#####..', '.#######.', '#########', '##oo#oo##', '##oo#oo##', '####o####', '.#######.', '..#o#o#..', '..#####..'],
  flask: ['...###...', '...#+#...', '...#+#...', '..##+##..', '.##+++##.', '##+++++##', '#++#++++#', '#+++++#+#', '##+++++##', '.#######.'],
  thorn: ['..###..', '..#+#..', '.##+##.', '#.#+#..', '..#+#.#', '..#+##.', '...+...', '...#...', '...#...'],
  ball: ['..####..', '.##++##.', '##++++##', '#++##++#', '#++##++#', '##++++##', '.##++##.', '..####..'],
  icicle: ['#######', '#+++++#', '.#+++#.', '.#+++#.', '.#+++#.', '..#+#..', '..#+#..', '..#+#..', '...#...', '...#...'],
  meteor: ['..#...#...', '.#..#...#.', '...#..#...', '..##.##...', '.##++###..', '.#++++##..', '##+##++#..', '##+##++#..', '.##++##...', '..####....'],
  star: ['....#....', '....#....', '...###...', '.#######.', '#########', '.#######.', '...###...', '....#....', '....#....'],
  axe: ['.##...##.', '####.####', '#++###++#', '#+++#+++#', '#++###++#', '####+####', '.##.+.##.', '....+....', '....+....', '....+....', '....#....'],
  phoenix: ['#...........#...........#', '##.........###.........##', '##+........#o#........+##', '.##+......#####......+##.', '.###++.....###.....++###.', '..###+++...###...+++###..', '..#####+++#####+++#####..', '...####+++#####+++####...', '....####++#+#+#++####....', '......####+#+#+####......', '........###+#+###........', '..........##+##..........', '.........##+#+##.........', '........##.#.#.##........', '.......#...#.#...#.......', '......#...#...#...#......'],
  tree: ['.......####.......', '....####++####....', '..###++#++#++###..', '.##+#++++++++#+##.', '##+++#+++#+++++##.', '#++#+++++++#++++##', '##++++#++++++#++##', '.###+++++#++++###.', '...####++++####...', '......##++##......', '...#...#++#...#...', '....#..#++#..#....', '.....###++###.....', '.......#++#.......', '......##++##......', '....###+##+###....', '..###..#..#..###..'],
  cannon: ['...........##..', '........#####..', '.....######+#..', '..######+++##..', '.###+++++###...', '##+++++###.....', '#+++####.......', '.####.##.......', '.#++#.#++#.....', '.####.####.....'],
  crown: ['#...#...#', '##.###.##', '#########', '#+#+#+#+#', '#########'],
  eye: ['...#######...', '.###.....###.', '##...###...##', '#...##o##...#', '##...###...##', '.###.....###.', '...#######...'],
  fist: ['..#######..', '.#+#+#+#+#.', '.#+#+#+#+#.', '.#########.', '.#++++++##.', '.#++++++#..', '..#++++##..', '..######...'],
  crystal: ['.....#.....', '....###....', '.#..#+#..#.', '.##.#+#.##.', '#+#.#+#.#+#', '#+#.#+#.#+#', '#+##+++##+#', '#++#+++#++#', '.#+++++++#.', '..#######..']
};
const FIG = ['sword', 'arrow', 'bolt', 'knife', 'axe', 'hammer', 'skull', 'flask', 'tree', 'cannon', 'crystal', 'phoenix', 'eye', 'fist', 'star', 'crown'];
// draws a figure centred on x, standing on y; part: how much of it shows, from the bottom (it rises) ; rough: only every other row
function stamp(name, x, y, k, a, b, part, rough) {
  const m = AM[name], h = m.length, w = m[0].length, from = part === undefined ? 0 : Math.floor(h * (1 - part)), X = Math.round(x - w * k / 2), Y = Math.round(y - (h - from) * k), R = rough ? Math.floor(G.time * 24) : 0;
  for (let j = from; j < h; j++) { if (rough && (j + R) % 2) continue; const row = m[j]; for (let i = 0; i < w; i++) { const ch = row[i]; if (ch === '.') continue; let n = 1; while (i + n < w && row[i + n] === ch) n++; ctx.fillStyle = ch === '#' ? a : ch === '+' ? b : G.pal[0]; ctx.fillRect(X + i * k, Y + (j - from) * k, n * k, k); i += n - 1; } }
}
// when the picture falls behind (tablets, handhelds) the shapes thin out by themselves; what hits and where never changes
const ASCV = { avg: 1 / 60, lean: 0 };
function ascWatch() { ASCV.avg += (Math.min(.1, rdtR) - ASCV.avg) * .06; const cap = typeof DISP !== 'undefined' && DISP.fps ? 1.35 / DISP.fps : 0; if (ASCV.avg > Math.max(.024, cap)) ASCV.lean = 1; else if (ASCV.avg < Math.max(.019, cap * .8)) ASCV.lean = 0; }
const calm = () => typeof DISP !== 'undefined' && !!DISP.flash, plainLook = () => typeof DISP === 'undefined' || DISP.look === 'classic';
const easeOut = u => 1 - (1 - u) * (1 - u), uOf = f => Math.max(0, Math.min(1, 1 - f.t / (f.d || f.dur || 1)));

// ---------- under everyone's feet: the dark that falls, the ground that is lit, pools and wards ----------
function drawAscGround() {
  const pal = G.pal, c = ctx; ascWatch();
  for (const f of G.fx) if (f.k === 'dk') { // the maze holds its breath
    const u = uOf(f), T_ = u * f.d, a = Math.min(1, T_ / .2) * Math.min(1, f.t / .5) * .62;
    if (plainLook()) { c.fillStyle = pal[0]; if (a > .2) for (let y = 0; y < MH * TS; y += 2) c.fillRect(0, y, MW * TS, 1); }
    else { c.globalAlpha = a; c.fillStyle = pal[0]; c.fillRect(-64, -64, MW * TS + 128, MH * TS + 128); c.globalAlpha = 1; }
    if (f.c === 2 && !calm()) { const s = G.fx.find(q => q.k === 'splat' && q.c === 2 && q.t > .32); if (s) { c.globalAlpha = .28; c.fillStyle = pal[2]; c.fillRect(-64, -64, MW * TS + 128, MH * TS + 128); c.globalAlpha = 1; } }
    // the seal of the calling, burning on the floor beneath the warrior
    const R = 30 + 6 * Math.sin(G.time * 5), n = 28, seal = Math.min(1, T_ / .5); for (let i = 0; i < n * seal; i++) { const q = i / n * 6.283 + G.time * .8; rectF(pal[i % 3 ? 1 : 2], f.x + Math.cos(q) * R - 1, f.y + 4 + Math.sin(q) * R * .62 - 1, 2, 2); }
    for (let i = 0; i < 6 * seal; i++) { const q = i * 1.047 - G.time * .8; pxLine(f.x + Math.cos(q) * R, f.y + 4 + Math.sin(q) * R * .62, f.x + Math.cos(q + 2.094) * R, f.y + 4 + Math.sin(q + 2.094) * R * .62, pal[1], 1); }
  }
  for (const w of G.warns) if (w.u) { const on = calm() || Math.floor(G.time * 14) % 2; for (const [a, b] of w.tiles) { rectF(pal[on ? 2 : 1], a * TS + 1, b * TS + 1, 4, 1); rectF(pal[on ? 2 : 1], a * TS + 1, b * TS + 1, 1, 4); rectF(pal[on ? 2 : 1], a * TS + 11, b * TS + 14, 4, 1); rectF(pal[on ? 2 : 1], a * TS + 14, b * TS + 11, 1, 4); } }
  for (const f of G.fx) if (f.k === 'crk') { // what runs along the floor
    const u = 1 - f.t / f.d_, hz = f.d < 4 ? f.d % 2 === 1 : Math.abs(DX[f.d]) >= Math.abs(DY[f.d]), slant = f.d >= 4, far = Math.min(f.tiles.length, Math.ceil(f.tiles.length * u * 3)), fade = f.t < .2;
    for (let i = 0; i < far; i++) { const [a, b] = f.tiles[i], X = a * TS + 8, Y = b * TS + 8, j = ((a * 7 + b * 11) % 5) - 2, up = Math.max(0, 1 - Math.abs(u * f.tiles.length * 2.4 - i) / 3);
      if (slant) { const [pa, pb] = i ? f.tiles[i - 1] : [a - DX[f.d], b - DY[f.d]], X0 = i ? pa * TS + 8 + (((pa * 7 + pb * 11) % 5) - 2) : X - DX[f.d] * 10, Y0 = i ? pb * TS + 8 : Y - DY[f.d] * 10, lt = f.w === 'light'; pxLine(X0, Y0, X + j, Y, pal[lt ? 1 : 0], lt ? 6 : 4); pxLine(X0, Y0, X + j, Y, fade ? pal[1] : pal[2], lt ? 3 : 2); if (lt) continue; }
      if (f.w === 'light') { rectF(pal[2], hz ? X - 8 : X - 1, hz ? Y - 1 : Y - 8, hz ? 16 : 3, hz ? 3 : 16); rectF(pal[1], hz ? X - 8 : X - 4, hz ? Y - 4 : Y - 8, hz ? 16 : 1, hz ? 1 : 16); rectF(pal[1], hz ? X - 8 : X + 4, hz ? Y + 4 : Y - 8, hz ? 16 : 1, hz ? 1 : 16); continue; }
      const col = fade ? pal[1] : pal[2]; if (slant) { /* drawn above */ } else if (hz) { pxLine(X - 8, Y + (i % 2 ? 3 : -3), X, Y + j, pal[0], 4); pxLine(X, Y + j, X + 8, Y + (i % 2 ? -3 : 3), pal[0], 4); pxLine(X - 8, Y + (i % 2 ? 3 : -3), X, Y + j, col, 2); pxLine(X, Y + j, X + 8, Y + (i % 2 ? -3 : 3), col, 2); } else { pxLine(X + (i % 2 ? 3 : -3), Y - 8, X + j, Y, pal[0], 4); pxLine(X + j, Y, X + (i % 2 ? -3 : 3), Y + 8, pal[0], 4); pxLine(X + (i % 2 ? 3 : -3), Y - 8, X + j, Y, col, 2); pxLine(X + j, Y, X + (i % 2 ? -3 : 3), Y + 8, col, 2); }
      if (up > 0) { const h = Math.round(14 * up); if (f.w === 'ice') { for (const s of [-4, 1, 5]) { rectF(pal[1], X + s - 1, Y + 6 - h + Math.abs(s), 3, h - Math.abs(s) + 1); rectF(pal[2], X + s, Y + 3 - h + Math.abs(s), 1, h); } } else if (f.w === 'root') { for (const s of [-4, 3]) { rectF(pal[1], X + s, Y + 5 - h, 3, h); rectF(pal[2], X + s, Y + 5 - h, 1, h); rectF(pal[2], X + s + (s < 0 ? -2 : 3), Y + 6 - h, 2, 1); } } else if (f.w === 'soul') { rectF(pal[1], X - 3, Y + 6 - h * 1.5, 6, h * 1.5); rectF(pal[2], X - 1, Y + 3 - h * 1.5, 2, h * 1.5); } else { rectF(pal[1], X - 5, Y + 2 - h * .6, 5, 5); rectF(pal[2], X - 4, Y + 1 - h * .6, 3, 2); rectF(pal[1], X + 2, Y + 4 - h, 4, 4); rectF(pal[2], X + 3, Y + 3 - h, 2, 1); } }
    }
  }
  if (G.legend) drawLegends(pal);
  for (const w of G.wards || []) {
    const x = Math.round(w.x), y = Math.round(w.y);
    if (w.k === 'vortex') { for (let k = 0; k < 18; k++) { const q = G.time * 9 + k * .7, r = w.r * (.25 + .75 * k / 18); rectF(pal[k % 3 ? 1 : 2], x + Math.cos(q) * r, y + Math.sin(q) * r * .7, 3, 1 + (k & 1)); } }
    else if (w.k === 'keg') { const hot = w.t < .5 && Math.floor(G.time * 16) % 2; rectF(pal[0], x - 7, y - 8, 14, 16); rectF(hot ? pal[2] : pal[1], x - 6, y - 7, 12, 14); rectF(hot ? pal[1] : pal[2], x - 6, y - 4, 12, 1); rectF(hot ? pal[1] : pal[2], x - 6, y + 3, 12, 1); rectF(pal[0], x - 2, y - 2, 4, 4); rectF(pal[2], x, y - 11, 1, 4); rectF(pal[2], x - 1 + Math.floor(G.time * 20) % 3, y - 13, 2, 2); }
    else if (w.k === 'decoy') { const p = w.own, f = w.dir === 3 ? 1 : w.dir; blit(c, Spr.get('warrior', playerPal(p), { cls: p.cls, cos: p.cos, dir: f, frame: Math.floor(G.time * 9) % 2 }), Math.round(x - 8), Math.round(y - 11), w.dir === 3); }
  }
}

// ---------- the elements: one small burst for each calling ----------
function drawElement(f) {
  const pal = G.pal, u = uOf(f), c = f.c, s = 1 + Math.max(0, (f.r || 3) - 3) * .35, x = f.x, y = f.y, r = (4 + 13 * easeOut(u)) * s, dot = (a, d, w, col) => rectF(col || pal[2], x + Math.cos(a) * d - w / 2, y + Math.sin(a) * d - w / 2, w, w);
  const spokes = (n, w, spin) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (spin || 0) * u; dot(a, r, w); dot(a, r * .6, Math.max(1, w - 1), pal[1]); } };
  if (c === 0 || c === 5) { const L = Math.round(r); rectF(pal[2], x - L, y, L * 2 + 1, 1); rectF(pal[2], x, y - L, 1, L * 2 + 1); if (c === 5) spokes(8, 2); else for (const k of [1, -1]) pxLine(x - r * .6, y - r * .6 * k, x + r * .6, y + r * .6 * k, pal[1], 1); }        // steel, holy light
  else if (c === 1 || c === 3) { for (const k of [0, 2.09, 4.19]) for (let i = 0; i < 6; i++) dot(k + u * 5 + i * .2, r - i, 2, i < 3 ? pal[2] : pal[1]); }   // wind
  else if (c === 2) { for (let i = 0; i < 4; i++) { const a = i * 1.571 + .5; let px = x, py = y; for (let j = 1; j <= 3; j++) { const b = a + (j % 2 ? .5 : -.4), qx = x + Math.cos(b) * r * j / 2.4, qy = y + Math.sin(b) * r * j / 2.4; pxLine(px, py, qx, qy, pal[2], 1); px = qx; py = qy; } } }   // lightning
  else if (c === 4 || c === 13) { for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3, h = Math.sin(u * 3.14) * 9; rectF(pal[i % 2 + 1], x + Math.cos(a) * r - 1, y + 4 + Math.sin(a) * r * .5 - h, 3, 3); } if (c === 13) spokes(5, 1); }   // stone and embers
  else if (c === 6) { if (u < .8) stamp('skull', x, y + 4 - u * 12, 1, pal[2], pal[1]); }      // death
  else if (c === 7) { for (let i = 0; i < 7; i++) { const a = i * .9, h = u * 12; rectF(pal[i % 2 + 1], x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .4 - (i % 3) * h * .5, 2 + i % 2, 2 + i % 2); } }   // bubbles
  else if (c === 8) { for (let i = 0; i < 6; i++) { const a = i * 1.047; pxLine(x + Math.cos(a) * r * .4, y + Math.sin(a) * r * .4, x + Math.cos(a) * r, y + Math.sin(a) * r, i % 2 ? pal[1] : pal[2], 1); } }   // thorns
  else if (c === 9 || c === 11) { for (let i = 0; i < 8; i++) { const a = i * .785 + .2, h = c === 11 ? u * 10 : 0; dot(a, r * (.6 + .4 * (i % 2)), u < .5 ? 3 : 2, i % 2 ? pal[1] : pal[2]); if (h) rectF(pal[2], x + Math.cos(a) * r * .5, y - h - i % 3 * 2, 1, 2); } }   // powder, fire
  else if (c === 10) { for (let i = 0; i < 6; i++) { const a = i * 1.047; pxLine(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, pal[1], 1); dot(a, r, 2); dot(a + .35, r * .6, 1); } }   // frost
  else if (c === 12 || c === 15) { const L = r * 1.1; pxLine(x - L, y + L * .7, x + L, y - L * .7, pal[2], 1); pxLine(x - L * .7, y + L, x + L, y - L * .4, pal[1], 1); if (c === 15) spokes(6, 2, -2); }   // shadow, souls
  else { for (let i = 0; i < 5; i++) { const a = i * 1.257 + u * 3; dot(a, r, 1); rectF(pal[2], x + Math.cos(a) * r - 1, y + Math.sin(a) * r, 3, 1); rectF(pal[2], x + Math.cos(a) * r, y + Math.sin(a) * r - 1, 1, 3); } }   // stars
}
// ---------- the great blows ----------
function drawAscFx(f) {
  const pal = G.pal, u = uOf(f), c = ctx;
  if (f.k === 'el') return drawElement(f);
  if (f.k === 'wv') { // a wave that grows to the edge of what it struck
    const R = (f.r + .6) * TS * easeOut(u), n = Math.max(10, Math.round(R * (ASCV.lean ? .4 : .8))); for (let ring = 0; ring < (ASCV.lean ? 1 : 3); ring++) { const q = R - ring * 5; if (q < 3) continue; for (let i = ring; i < n; i++) { const a = i / n * 6.283 + ring * .1, w = ring === 0 ? 4 : 2; if (u > .7 && i % 2) continue; rectF(pal[ring === 1 ? 1 : 2], f.x + Math.cos(a) * q - w / 2, f.y + Math.sin(a) * q - w / 2, w, w); } }
    if (f.r >= 3 && !ASCV.lean) for (let i = 0; i < 12; i++) { const a = i * .524 + .26, q = R * .7; drawCue(f.c, f.x + Math.cos(a) * q, f.y + Math.sin(a) * q, i % 2 ? pal[1] : pal[2]); if (i % 3) i++; }
  }
  else if (f.k === 'gather') { // strength flows in from every side
    const n = ASCV.lean ? 12 : 26; for (let i = 0; i < n; i++) { const a = i * 2.399, v = (u * 1.6 + i / n) % 1, r = 70 * (1 - v); rectF(pal[i % 2 + 1], f.x + Math.cos(a + v) * r, f.y + Math.sin(a + v) * r, v > .7 ? 3 : 2, v > .7 ? 3 : 2); }
    if (u > .5) { const h = Math.round((u - .5) * 2 * 46); rectF(pal[1], f.x - 5, f.y + 6 - h, 10, h); rectF(pal[2], f.x - 2, f.y + 6 - h, 4, h); }
  }
  else if (f.k === 'fig') { // the great figure above the warrior: rises, hangs, and comes down with the last blow
    const T_ = u * f.d, rise = Math.min(1, Math.max(0, (T_ - .4) / .45)), fall = Math.max(0, (T_ - 2.2) / .3), name = FIG[f.c], k = name === 'phoenix' || name === 'tree' ? 3 : name === 'cannon' ? 4 : 4, m = AM[name], up = name === 'tree' ? 6 : 26 + (1 - Math.min(1, fall)) * 14 + Math.sin(G.time * 4) * 2;
    if (rise <= 0) return; const solid = rise >= 1 && T_ > .85 && !(fall > .9), y = f.y - up + (name === 'phoenix' ? -30 * Math.sin(Math.min(1, T_ / 2.4) * 3.14) + fall * 40 : fall * 26);
    if (name === 'cannon') { for (const s of [-1, 1]) { c.save(); c.translate(Math.round(f.x + s * 44), 0); c.scale(s, 1); stamp(name, 0, y + 12, 3, pal[2], pal[1], rise, !solid); c.restore(); } return; }
    if (name === 'eye' || name === 'star') for (let i = 0; i < 40; i++) { const q = i * .5 + G.time * 3, r = 8 + i * 1.7; rectF(pal[i % 3 ? 1 : 2], f.x + Math.cos(q) * r, y - 14 + Math.sin(q) * r * .45, 3, 2); }
    stamp(name, f.x, y, k, pal[2], pal[1], rise, !solid || !plainLook() && Math.floor(G.time * 30) % 3 === 0);
    if (name === 'phoenix' || name === 'sword' || name === 'hammer') for (let i = 0; i < 6; i++) { const q = (G.time * 1.3 + i * .167) % 1; rectF(pal[i % 2 + 1], f.x + Math.sin(i * 2.6) * m[0].length * k * .4, y + q * 26, 2, 3); }
  }
  else if (f.k === 'drop') { // out of the sky onto its mark
    const h = (1 - u * u) * 120, x = f.x + (f.w === 'meteor' || f.w === 'ball' ? h * .35 : 0), y = f.y - h, k = f.w === 'arrow' || f.w === 'thorn' || f.w === 'star' ? 1 : 2; rectF(pal[1], f.x - 6 * u, f.y - 1, 12 * u, 3);
    for (let i = 1; i < 6; i++) rectF(i < 3 ? pal[2] : pal[1], x + (f.w === 'meteor' || f.w === 'ball' ? i * 3 : 0) - 1, y - AM[f.w].length * k * .6 - i * 9, i < 3 ? 3 : 2, 7); stamp(f.w, x, y + 5, k, pal[2], pal[1]);
  }
  else if (f.k === 'splat') { // and there it strikes
    const r = 6 + 16 * easeOut(u); if (u < .45 && ['sword', 'arrow', 'icicle', 'thorn', 'axe', 'light', 'hammer', 'knife'].includes(f.w)) stamp(f.w, f.x, f.y + 5, f.w === 'arrow' || f.w === 'thorn' ? 1 : 2, pal[2], pal[1]);
    if (f.w === 'bolt') { let px = f.x, py = f.y; for (let i = 1; i < 9 && u < .6; i++) { const qx = f.x + ((i * 37 + Math.floor(G.time * 24) * 13) % 19) - 9, qy = f.y - i * 16; pxLine(px, py, qx, qy, pal[1], 4); pxLine(px, py, qx, qy, pal[2], 2); px = qx; py = qy; } }
    if (f.w === 'light') { const w = Math.round(12 * (1 - u)); rectF(pal[1], f.x - w / 2 - 2, f.y - 130, w + 4, 134); rectF(pal[2], f.x - w / 2, f.y - 130, w, 134); }
    if (u < .3 && !calm()) rectF(pal[2], f.x - 7, f.y - 7, 14, 14); for (let i = 0; i < 12; i += ASCV.lean ? 2 : 1) { const a = i * .524; rectF(pal[i % 2 + 1], f.x + Math.cos(a) * r - 1, f.y + Math.sin(a) * r * .75 - (i % 3) * Math.sin(u * 3.14) * 5, 3, 3); } if (!ASCV.lean) drawElement({ k: 'el', x: f.x, y: f.y, c: f.c, r: 5, t: f.t, d: f.d });
  }
  else if (f.k === 'pil') { // grown out of the floor
    const h = Math.round(Math.sin(Math.min(1, u * 1.15) * 3.14 * .85 + .1) * (f.w === 'hand' ? 14 : 18)), x = Math.round(f.x), y = Math.round(f.y) + 6; if (h <= 0) return;
    if (f.w === 'rock') { rectF(pal[0], x - 6, y - h - 1, 12, h + 2); rectF(pal[1], x - 5, y - h, 10, h); rectF(pal[2], x - 5, y - h, 10, 2); rectF(pal[2], x - 5, y - h, 2, h); }
    else if (f.w === 'ice') { for (const [s, k] of [[-4, .6], [0, 1], [4, .7]]) { const q = Math.round(h * k); rectF(pal[1], x + s - 2, y - q, 5, q); rectF(pal[2], x + s - 1, y - q - 3, 2, q); } }
    else if (f.w === 'root') { for (const s of [-5, 0, 5]) { const q = Math.round(h * (s ? .7 : 1)), w = Math.round(Math.sin(G.time * 9 + s) * 2); pxLine(x + s, y, x + s + w, y - q, pal[1], 3); pxLine(x + s, y, x + s + w, y - q, pal[2], 1); rectF(pal[2], x + s + w - 2, y - q, 2, 1); } }
    else if (f.w === 'hand') { rectF(pal[2], x - 2, y - h, 4, h); for (const s of [-4, -1, 2, 5]) rectF(pal[2], x + s - 1, y - h - 5 + Math.abs(s) % 3, 2, 6); rectF(pal[0], x - 1, y - h + 3, 1, Math.max(0, h - 4)); }
    else { rectF(pal[1], x - 3, y - h, 6, h); rectF(pal[2], x - 1, y - h - 4, 2, h + 4); }
  }
  else if (f.k === 'spec') { // a double beside its prey, one cut from each side
    const q = f.own, s = f.s % 2 ? 1 : -1, back = 16 * (1 - easeOut(Math.min(1, u * 2))) + 11; if (!q) return; const g = Math.floor(G.time * 24) % 2, spr = Spr.get('warrior', g ? [pal[1], pal[2], pal[1]] : [pal[0], pal[1], pal[2]], { cls: q.cls, cos: q.cos, dir: 1, frame: g });
    if (u < .85) for (const e of [s, -s]) blit(c, spr, Math.round(f.x + e * back - 8), Math.round(f.y - 11), e > 0);
    if (u > .4 && u < .8) for (const e of [1, -1]) { const L = 15; pxLine(f.x - L, f.y - L * .7 * e, f.x + L, f.y + L * .7 * e, pal[2], 2); }
  }
}

// ---------- defenses on the warrior ----------
function drawGuard(p, front) {
  const pal = G.pal, x = Math.round(p.x), y = Math.round(p.y), t = G.time, g = p.gd, r = powerOf(p), D = DEFENSES[p.cls], held = p.blocking && D.hold;
  const orbit = (n, R, sp, fn) => { for (let i = 0; i < n; i++) { const a = t * sp + i / n * 6.283; if (Math.sin(a) >= 0 === front) fn(x + Math.cos(a) * R, y - 2 + Math.sin(a) * R * .8, a, i); } };
  if (g && !(g.t < .5 && Math.floor(t * 12) % 2)) {
    if (g.k === 'bone') orbit(g.n, 14, 4, (a, b) => { rectF(pal[0], a - 3, b - 6, 7, 12); rectF(pal[2], a - 2, b - 4, 4, 8); rectF(pal[2], a - 3, b - 5, 2, 2); rectF(pal[2], a + 1, b - 5, 2, 2); rectF(pal[2], a - 3, b + 3, 2, 2); rectF(pal[2], a + 1, b + 3, 2, 2); });
    else if (g.k === 'trans') orbit(10, 12, 5, (a, b, q, i) => rectF(pal[i % 2 + 1], a - 1, b - 1, i % 2 ? 3 : 2, i % 2 ? 3 : 2));
    else if (g.k === 'bark' && front) for (const s of [-1, 1]) { rectF(pal[1], x + s * 8 - 1, y - 9, 3, 15); rectF(pal[2], x + s * 9 - 1, y - 7, 1, 4); rectF(pal[2], x + s * 11 - 1, y - 8, 2, 1); rectF(pal[2], x + s * 11 - 1, y, 2, 1); rectF(pal[2], x + s * 6 - 1, y - 11, 2, 2); }
    else if (g.k === 'ice' && front) { const full = g.n / (30 + 4 * r); for (const s of [-1, 1]) { pxLine(x + s * 9, y - 8, x + s * 9, y + 6, pal[2], 1); pxLine(x + s * 9, y - 8, x, y - 14, pal[2], 1); pxLine(x + s * 9, y + 6, x, y + 9, pal[1], 1); } if (full < .6) { pxLine(x - 5, y - 8, x + 2, y, pal[2], 1); pxLine(x + 2, y, x - 2, y + 6, pal[2], 1); } rectF(pal[2], x + 4, y - 7, 2, 2); }
    else if (g.k === 'quick' && !front) for (let i = 1; i < 5; i++) rectF(pal[i % 2 + 1], x - DX[p.dir] * (6 + i * 5) - 3 + i % 3 * 2, y - DY[p.dir] * (6 + i * 5) - 4 + i % 3 * 4, DX[p.dir] ? 7 : 1, DX[p.dir] ? 1 : 7);
  }
  if (!held) return;
  const ad = aimOf(p), d = faceOf(ad), ux = DX[ad] * DSP[ad], uy = DY[ad] * DSP[ad], side = (o, q) => [x + ux * o - uy * q, y - 2 + uy * o + ux * q];   // the shield stands square to the foe, at any angle
  if (D.k === 'arcane') { orbit(20, 14, 2, (a, b, q, i) => rectF(pal[i % 3 ? 1 : 2], a - 1, b - 1, 3, 2)); if (r >= 5 && front) { const a = Math.floor(t * 10) * 2.1; pxLine(x + Math.cos(a) * 14, y + Math.sin(a) * 11, x + Math.cos(a + .9) * 14, y + Math.sin(a + .9) * 11, pal[2], 1); } }
  else if (D.k === 'flame') orbit(r >= 5 ? 9 : 7, 14, 6, (a, b, q, i) => { const h = 4 + (i + Math.floor(t * 12)) % 3; rectF(pal[1], a - 2, b - h, 5, h + 2); rectF(pal[2], a - 1, b - h + 2, 3, h); });
  else if (D.k === 'soul') { const n = 4 + Math.round((p.gSoul || 0) / 5); orbit(n, 13, 3, (a, b) => { rectF(pal[2], a - 1, b - 2, 3, 3); rectF(pal[1], a, b + 1, 1, 3); }); }
  else if (D.k === 'iron' && front) { for (const s of [-1, 1]) { rectF(pal[0], x + s * 7 - 2, y - 8, 5, 13); rectF(pal[2], x + s * 7 - 1, y - 7, 3, 11); rectF(pal[1], x + s * 7 - 1, y - 2, 3, 1); } rectF(pal[2], x - 5, y - 1, 10, 2); }
  else if (D.k === 'stone' && front) { rectF(pal[0], x - 9, y - 13, 18, 22); rectF(pal[1], x - 8, y - 12, 16, 20); for (const [a, b, w] of [[-8, -12, 16], [-8, -5, 16], [-8, 2, 16]]) rectF(pal[0], x + a, y + b + 6, w, 1); rectF(pal[0], x - 1, y - 12, 1, 6); rectF(pal[0], x - 4, y - 5, 1, 6); rectF(pal[0], x + 3, y + 2, 1, 6); rectF(pal[2], x - 8, y - 12, 16, 1); rectF(pal[2], x - 8, y - 12, 1, 20); rectF(pal[2], x - 5, y - 9, 3, 2); rectF(pal[2], x + 2, y - 9, 3, 2); }
  else if (D.k === 'royal' || D.k === 'fort' || D.k === 'mirror') {
    const back = d === 0; if (front === back) return; const half = D.k === 'fort' ? (r >= 5 ? 26 : 13) : D.k === 'mirror' ? 9 : 9;
    if (D.k === 'mirror') { for (let q = -half; q <= half; q += 2) { const [a, b] = side(13 - q * q * .05, q), on = (Math.floor(t * 14) * 2 + q) % 9 < 2; rectF(on ? pal[2] : pal[1], a - 1, b - 1, 3, 3); } return; }
    for (let q = -half; q <= half; q++) { const edge = Math.abs(q) > 8, [a, b] = side(edge ? 13 : 12, q); if (edge) { if ((q + Math.floor(t * 8)) % 3) rectF(pal[(q & 1) + 1], a - 1, b - 2, 2, 4); } }
    const tall = D.k === 'fort' ? 9 : 7, slant = Math.min(Math.abs(ux), Math.abs(uy)) > .2; if (slant) { const [a0, b0] = side(12, -tall), [a1, b1] = side(12, tall), [c0, e0] = side(14, -tall + 1), [c1, e1] = side(14, tall - 1), [m, n] = side(13, 0); pxLine(a0, b0, a1, b1, pal[1], 4); pxLine(c0, e0, c1, e1, pal[2], 3); rectF(pal[0], m - 2, n - 2, 5, 5); rectF(pal[2], m - 1, n - 1, 3, 3); return; }
    for (let q = -tall; q <= tall; q++) { const [a, b] = side(12, q); rectF(pal[Math.abs(q) === tall ? 1 : 2], a - (DX[d] ? 2 : 1), b - (DY[d] ? 2 : 1), DX[d] ? 5 : 2, DY[d] ? 5 : 2); } const [a, b] = side(12, 0); rectF(pal[0], a - (DX[d] ? 1 : 4), b - (DY[d] ? 1 : 4), DX[d] ? 3 : 8, DY[d] ? 3 : 8); rectF(pal[2], a - 1, b - 1, 2, 2);
  }
}
// at full power the element itself gathers around a warrior: a small Awakening
function drawAscAura(p, front) {
  const r = powerOf(p); if (r < 4 || p.aw) return; const pal = G.pal, n = r >= 5 ? 5 : 2, x = p.x, y = p.y + 3;
  for (let i = 0; i < n; i++) { const a = G.time * 2.2 + i / n * 6.283; if (Math.sin(a) >= 0 !== front) continue; const X = x + Math.cos(a) * 13, Y = y + Math.sin(a) * 6, h = r >= 5 ? (G.time * 1.4 + i * .3) % 1 * 9 : 0, w = i % 2 + 1;
    if ([2, 14].includes(p.cls)) { rectF(pal[2], X - 1, Y - h, 3, 1); rectF(pal[2], X, Y - 1 - h, 1, 3); } else if ([9, 11, 13].includes(p.cls)) { rectF(pal[1], X, Y - h, 2, 3); rectF(pal[2], X, Y - 1 - h, 1, 2); } else if ([10, 0, 5].includes(p.cls)) { rectF(pal[2], X, Y - 2 - h, 1, 4); rectF(pal[1], X - 1, Y - h, 3, 1); } else rectF(pal[w], X, Y - h, 2, 2); }
  if (r >= 5 && !front) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; if ((i + Math.floor(G.time * 7)) % 3) rectF(pal[1], x + Math.cos(a) * 11, y + 2 + Math.sin(a) * 5, 2, 1); }
}
// the moment the weapon goes up
function drawUltPose(p) {
  if (!(p.ultT > 0)) return; const u = 1 - p.ultT / (p.ultD || 1), pal = G.pal, h = Math.round(Math.min(1, u * 2.2) * 26); pxLine(p.x, p.y - 12, p.x, p.y - 12 - h, pal[1], 5); pxLine(p.x, p.y - 12, p.x, p.y - 12 - h, pal[2], 2); drawCue(p.cls, p.x + .5, p.y - 16 - h, pal[2]);
}
