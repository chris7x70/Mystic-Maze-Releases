'use strict';
// ===== The Path of Legends on screen: icons, small living demonstrations, and the Training Grounds =====
// An icon is 12 by 12: # light, o gold, x middle, - dark edge, . nothing
const TREEICON = {
  heavy: ['.xxxxxxxx...', 'x########x..', 'x#oooooo#x..', 'x########x..', '.xxx##xxx...', '....oo......', '....oo......', '....oo......', '....oo......', '....oo......', '....oo......', '....xx......'],
  smite: ['.....##.....', '.....##.....', '..o..##..o..', '...o.##.o...', '..########..', '..########..', '...o.##.o...', '..o..##..o..', '.....##.....', '.....##.....', '...xxxxxx...', '..xx-xx-xx..'],
  crush: ['..xxxx......', '.x####x...o.', '.x####x..oo.', '.x####x.ooo.', '..xooxooooo.', '...oo.oooooo', '...oo.ooooo.', '...oo...ooo.', '...oo....oo.', '...oo.....o.', '.x.....x....', 'xxx.x.xxx.x.'],
  steel: ['..........##', '.........###', '........###.', '.......###..', '......###...', '.....###....', '.o..###.....', '.oo###......', '..ooo.......', '..oooo......', '.oo..o......', 'oo..........'],
  fury: ['....oooo....', '..oo....oo..', '.o...##...o.', '.o...##....o', 'o....##.....', 'o....####...', 'o.....###..o', 'o..........o', '.o......o.o.', '.o.....ooo..', '..oo..ooooo.', '....oo..o...'],
  wave: ['............', '...o........', '..o#o....o..', '..o#o...o#o.', '.o##o...o#o.', '.o###o.o##o.', 'o####oo###o.', 'x##########x', 'xx###xx###xx', '-xxxx--xxxx-', '.-xx-..-xx-.', '..--....--..'],
  fire: ['.....o......', '....oo......', '....ooo..o..', '..o.ooo.oo..', '..ooo#oooo..', '.oooo##ooo..', '.ooo####ooo.', '.oo##xx##oo.', '.oo##xx##oo.', '..oo####oo..', '...oooooo...', '....oooo....'],
  exec: ['...######...', '..########..', '.##########.', '.#--####--#.', '.#--####--#.', '.####--####.', '..########..', '...#-##-#...', '...#-##-#...', 'oo........oo', '.oooooooooo.', 'oo........oo'],
  echo: ['.xxxx.......', 'x####x.oooo.', 'x####xo....o', '.x##x.o....o', '..oo...o..o.', '..oo....oo..', '..oo....oo..', '..oo....oo..', '..oo....oo..', '..oo....oo..', '..oo....oo..', '..xx....oo..'],
  wrath: ['o..o.##.o..o', '.oo.####.oo.', '....####....', '....####....', '#...####...#', '#...####...#', '#...####...#', '#...####...#', '#...####...#', '#..######..#', '#.########.#', 'oooooooooooo'],
  armor: ['.xx......xx.', 'x##x....x##x', 'x###xxxx###x', 'x##########x', '.x###oo###x.', '.x###oo###x.', '.x#oooooo#x.', '.x###oo###x.', '.x###oo###x.', '..x##oo##x..', '..x######x..', '...xxxxxx...'],
  tower: ['.xxxxxxxxxx.', '.x###oo###x.', '.x###oo###x.', '.x###oo###x.', '.xoooooooox.', '.xoooooooox.', '.x###oo###x.', '.x###oo###x.', '.x###oo###x.', '.x###oo###x.', '..x##oo##x..', '...xxxxxx...'],
  fort: ['............', '.ooo....ooo.', 'o##oo..ooooo', 'o##ooooooooo', 'oooooo##oooo', 'oooooo##oooo', '.oooo####oo.', '..ooo####o..', '...ooo##o...', '....oooo....', '.....oo.....', '............'],
  steady: ['....xxxx....', '...x####x...', '...x####x...', '....x##x....', '....x##x....', '....x##x....', '...x####x...', '..x######xx.', '..x########x', '..xxxxxxxxxx', 'o....oo....o', 'oooooooooooo'],
  bash: ['.xxxxx....o.', 'x#####x..o..', 'x##o##x.o...', 'x##o##x.....', 'x#ooo#xoooo.', 'x#ooo#xoooo.', 'x##o##x.....', 'x##o##x.o...', '.x###x...o..', '..xxx.....o.', '............', '............'],
  mirror: ['.....x......', '....x#x...oo', '...x###x.oo.', '..x#####oo..', '.x#####oox..', 'x#####oo##x.', 'x####oo###x.', '.x###ooooooo', '..x###oo#x..', '...x###oo...', '....x#x.oo..', '.....x....o.'],
  sanct: ['....oooo....', '..oo....oo..', '.o........o.', '.o..x##x..o.', 'o...x##x...o', 'o.x..xx..x.o', 'o##x.xx.x##o', 'o##x####x##o', '.x..####..x.', '.o..####..o.', '..oo.xx.oo..', '....oooo....'],
  stand: ['.#..........', '.#oooooooo..', '.#ooo##oooo.', '.#oo####ooo.', '.#ooo##oooo.', '.#oooooooo..', '.#oo....oo..', '.#..........', '.#..........', '.#....x.....', 'x#x.xxxxx..x', 'xxxxxxxxxxxx'],
  angel: ['....oooo....', '...o....o...', '....oooo....', '#....##....#', '##..####..##', '###.####.###', '####.##.####', '.##########.', '..###oo###..', '...##oo##...', '....#oo#....', '.....oo.....'],
  dome: ['....oooo....', '..oo....oo..', '.o..x..x..o.', 'o..xxxxxx..o', 'o..######..o', 'o..#-##-#..o', 'o..######..o', 'o..##--##..o', 'o..##--##..o', 'oxx##--##xxo', 'oooooooooooo', 'xxxxxxxxxxxx'],
  medit: ['.....##.....', '....#..#....', '.....##.....', '....x##x....', '...x####x...', '..x#x##x#x..', '..x#x##x#x..', '.x#..##..#x.', '...######...', '..########..', 'o.xxx##xxx.o', '.oooooooooo.'],
  heart: ['.....##.....', '.oo..##..oo.', 'oooo.##.oooo', 'ooo######ooo', 'ooo######ooo', 'oooooo##oooo', '.ooooo##ooo.', '.ooooo##ooo.', '..oooo##oo..', '...oooooo...', '....oooo....', '.....oo.....'],
  rest: ['......##....', '.....##.....', '....##......', '...###......', '...###....o.', '..####...ooo', '..####....o.', '..#####.....', '...#####..##', '...########.', '....######..', '......##....'],
  pulse: ['....oooo....', '..oo....oo..', '.o..oooo..o.', '.o.o....o.o.', 'o.o..##..o.o', 'o.o.####.o.o', 'o.o.####.o.o', 'o.o..##..o.o', '.o.o....o.o.', '.o..oooo..o.', '..oo....oo..', '....oooo....'],
  pure: ['.....#......', '.....##.....', '....###.....', '....####....', '...#####....', '...######...', '..###o####..', '..##o#####..', '..##o#####..', '..###oo###..', '...######...', '....####....'],
  share: ['.oo.oo......', 'ooooooo.....', 'ooooooo.....', '.ooooo...x..', '..ooo...x#x.', '...o...x###x', '.........x..', '..x.........', '.x#x...oo.oo', 'x###x..ooooo', '..x....ooooo', '........ooo.'],
  ground: ['.....##.....', '.....##.....', '...######...', '...######...', '.....##.....', '.....##.....', '..o..##..o..', '.oo......oo.', 'o..........o', 'ooooo..ooooo', '.xxoooooooxx', '...xxxxxx...'],
  redeem: ['..##........', '.####.......', '.####.......', '..##....##..', '.xxxx..#####', 'x####x####..', 'x#####x##...', 'x#x###.##...', '.xx###......', '..x#x#x..o..', '..x#x#x.ooo.', '..xx.xx..o..'],
  miracle: ['.....oo.....', '.....oo.....', '.....##.....', '....o##o....', '...o####o...', 'oo########oo', 'oo########oo', '...o####o...', '....o##o....', '.....##.....', '.....oo.....', '.....oo.....'],
  raise: ['o...####...o', '.o.#....#.o.', '....####....', '....x##x....', '#..x####x..#', '##.x####x.##', '############', '.####oo####.', '..##oooo##..', '....oooo....', '...oooooo...', '..oooooooo..']
};
const ICONC = {};   // drawn once per look
function treeIcon(s, id, look) { // look: 0 locked, 1 can be learned, 2 learned, 3 mastered
  const key = id + look + s.l; if (ICONC[key]) return ICONC[key]; const c = document.createElement('canvas'); c.width = c.height = 36; const g = c.getContext('2d'), P = look === 0 ? { '#': s.hi, o: s.stone, x: s.stone, '-': s.d } : look === 1 ? { '#': s.dim, o: s.m, x: s.hi, '-': s.d } : { '#': s.l, o: s.gold, x: s.m, '-': s.d };
  (TREEICON[id] || []).forEach((row, y) => { for (let x = 0; x < 12; x++) if (P[row[x]]) { g.fillStyle = P[row[x]]; g.fillRect(x * 3, y * 3, 3, 3); } }); return ICONC[key] = c;
}

// ---------- a skill shown in a few seconds, again and again ----------
function treeDemo(s, cls, sk, x, y, w, h, rank) {
  const D = sk.demo, T_ = 2.6, t = U.menuT % T_, u = t / T_, fy = y + h - 12, pal = WORLDS[KEEPPAL].pal; plate(x, y, w, h, s.stone, s.d); ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, w - 8, h - 8); ctx.clip();
  rectF(s.lo, x, fy, w, 20); for (let i = 0; i < 12; i++) rectF(s.stone, x + i * 22 + 4, fy, 18, 2);
  const hx = x + (D.hit || D.guard ? 54 : D.ally || D.fallen ? 78 : w / 2), man = (cx, c, a, sz, d) => { if (a !== undefined) ctx.globalAlpha = a; warrior(KEEPPAL, c, 0, cx, fy - (sz || 44) + 2, sz || 44, undefined, d); ctx.globalAlpha = 1; };
  const light = (cx, k) => { if (k <= 0) return; ctx.globalAlpha = Math.min(1, k); rectF(s.gold, cx - 11, y, 22, h); rectF(s.l, cx - 7, y, 14, h); ctx.globalAlpha = 1; }, ring = (cx, cy, r, c, a) => { ctx.globalAlpha = a === undefined ? 1 : Math.max(0, a); for (let i = 0; i < 20; i++) { const q = i * .314; rectF(c, cx + Math.cos(q) * r - 1, cy + Math.sin(q) * r * .8 - 1, 3, 3); } ctx.globalAlpha = 1; };
  const bar = (cx, k, c) => { rectF(s.stone, cx - 18, y + 8, 36, 6); rectF(c || s.gold, cx - 17, y + 9, Math.round(34 * Math.max(0, Math.min(1, k))), 4); }, heart = (hx_, hy, c) => { rectF(c || s.gold, hx_ - 5, hy - 4, 4, 5); rectF(c || s.gold, hx_ + 1, hy - 4, 4, 5); rectF(c || s.gold, hx_ - 5, hy - 2, 10, 4); rectF(c || s.gold, hx_ - 3, hy + 2, 6, 2); rectF(c || s.gold, hx_ - 1, hy + 4, 2, 2); };
  const plus = (cx, k) => { if (k < 0 || k > 1) return; ctx.globalAlpha = 1 - k * .8; const py = fy - 40 - k * 18; rectF(s.l, cx - 1, py - 4, 3, 9); rectF(s.l, cx - 4, py - 1, 9, 3); ctx.globalAlpha = 1; };
  if (D.hit) {
    const n = D.hit, beats = n > 1 ? [.35, .95, 1.4] : [.5], since = Math.min(...beats.map(b => t >= b ? t - b : 9)), far = D.long ? 44 : 0; let fx_ = x + 98 + far;
    if (D.push && t > .5) fx_ += Math.min(1, (t - .5) * 4) * (24 + 14 * rank); const flash = since < .12, dead = D.low && t > .56, m = D.holy ? 'zombie' : 'orc';
    if (!dead) ctx.drawImage(Spr.get('m_' + (BEST[m] ? m : 'zombie'), flash ? [s.l, s.l, s.l] : pal, { f: Math.floor(U.menuT * 3) % 2 }), Math.round(fx_ - 20 + (flash ? 3 : 0)), fy - 38, 40, 40); else for (let i = 0; i < 8; i++) { const k = t - .56; ctx.globalAlpha = Math.max(0, 1 - k * 1.4); rectF(i % 2 ? s.l : s.gold, fx_ + Math.cos(i) * k * 40, fy - 20 + Math.sin(i * 2) * k * 34, 4, 4); } ctx.globalAlpha = 1;
    man(hx, cls, 1, 44, 1);
    const swing = (at, a, ox) => { const k = (t - at + .14) / .26; if (k < 0 || k > 1) return; ctx.globalAlpha = a; const q = -1.5 + k * (D.long ? 1.55 : 2.1), L = 26 + (D.long ? 30 : 0); for (let i = 8; i < L; i += 4) rectF(s.gold, hx + ox + Math.cos(q) * i - 1, fy - 20 + Math.sin(q) * i - 1, 4, 4); const ex = hx + ox + Math.cos(q) * (L + 4), ey = fy - 20 + Math.sin(q) * (L + 4); rectF(s.hi, ex - 8, ey - 7, 16, 14); rectF(s.l, ex - 6, ey - 5, 12, 10); ctx.globalAlpha = 1; };
    beats.forEach(b => swing(b, 1, 6)); if (D.echo) swing(.95, .55, 10); if (D.low) bar(fx_, dead ? 0 : .3);
    if (D.holy && since < .5) ring(fx_, fy - 18, 8 + since * 50, s.l, 1 - since * 2); if (D.wave && t > .6) for (let i = 0; i < 9; i++) { const k = (t - .6) * 5 - i * .5; if (k > 0 && k < 3) { const hh = Math.round(Math.sin(k) * 20); if (hh > 0) { rectF(s.gold, x + 84 + i * 16, fy - hh, 10, hh); rectF(s.l, x + 86 + i * 16, fy - hh - 4, 5, hh); } } }
    if (D.burn && t > .5 && t < 2.3) for (let i = 0; i < 7; i++) { const hh = 7 + Math.round(flick(i, 14) * 16); rectF(i % 2 ? s.gold : s.l, fx_ - 16 + i * 5, fy - hh, 4, hh); } if (D.pillars) { for (let i = 0; i < rank; i++) light(fx_ + [0, 42, 76][i], t > 1 && t < 1.7 ? (1.7 - t) * 2 : 0); if (t > .55 && t < 1) for (let i = 0; i < rank; i++) rectF(s.gold, fx_ - 12 + [0, 42, 76][i], fy - 2, 24, 4); }
  } else if (D.guard) {
    const up = t < 1.75, ax = x + w - 34, act = t % 1.3; if (D.dome) { const r = 30 + rank * 7; ring(hx, fy - 16, r + Math.sin(U.menuT * 4) * 2, s.gold); ring(hx, fy - 16, r - 5, s.hi); man(hx - 34, 4, 1, 40, 1); } man(hx, cls, 1, 44, 1);
    let push = 0; if (D.bash && t > 1.5 && t < 1.8) push = Math.sin((t - 1.5) / .3 * 3.14) * 22; if (up || push) { plate(hx + 14 + push, fy - 38, 14, 34, s.l, s.m); rectF(s.gold, hx + 19 + push, fy - 34, 4, 26); }
    if (D.bash) { const k = t > 1.62 ? Math.min(1, (t - 1.62) * 3) : 0; ctx.drawImage(Spr.get('m_zombie', t > 1.62 && t < 1.74 ? [s.l, s.l, s.l] : pal, { f: 0 }), hx + 40 + k * 44, fy - 38, 40, 40); }
    else { const hitx = hx + 30, back = D.back && act > .6, px = act < .6 ? ax - (ax - hitx) * act / .6 : back ? hitx + (ax - hitx) * (act - .6) / .6 : -99; if (px > 0) { rectF(s.l, px, fy - 22, 16, 3); rectF(s.gold, back ? px + 14 : px - 2, fy - 24, 5, 7); } if (act > .58 && act < .75) ring(hitx, fy - 21, 4 + (act - .58) * 60, s.l); }
  } else if (D.fallen) {
    const k = D.ray ? 1.4 : 2 * (1 - sk.v[rank - 1]) + .3, up = t > k; man(hx - (D.ray ? 14 : 0), cls, 1); if (up) man(hx + 44, 2, 1); else { ctx.save(); ctx.translate(hx + 44, fy - 6); ctx.rotate(1.57); ctx.globalAlpha = .55; warrior(KEEPPAL, 2, 0, 0, -20, 40); ctx.restore(); ctx.globalAlpha = 1; if (!D.ray) bar(hx + 44, t / k); }
    if (up) { plus(hx + 44, (t - k) * 1.4); ring(hx + 44, fy - 18, 8 + (t - k) * 40, s.l, 1 - (t - k)); } if (D.ray) light(hx + 44, t > 1 && t < 1.8 ? (1.8 - t) * 2 : 0);
  } else {
    const struck = (D.hurt || D.angel) && t > .8 && t < .95, fr = D.ally ? hx + 52 : 0; if (D.ground) { const k = t > .4 && t < 2.3; if (k) for (let i = 0; i < 26; i++) { const q = i * .241; rectF(i % 2 ? s.gold : s.l, hx + 26 + Math.cos(q) * 62, fy - 1 + Math.sin(q) * 8, 5, 3); } for (let i = 0; k && i < 8; i++) { const r = (U.menuT * .7 + hash(i)) % 1; rectF(s.gold, hx - 26 + i * 15, fy - r * 40, 3, 3); } }
    if (D.aura) ring(hx + 26, fy - 16, 50, s.gold, .6 + .3 * Math.sin(U.menuT * 4)); const slide = D.hurt && t > .8 ? Math.min(1, (t - .8) * 6) * (D.steady ? 20 * (1 - sk.v[rank - 1]) : 6) : 0; man(hx - slide, cls, struck && Math.floor(t * 30) % 2 ? .3 : 1); if (D.ally) man(fr, 2, D.angel && struck ? .4 : 1);
    if (D.hurt) { const k = t / .8; if (k < 1) { rectF(s.gold, hx + 90 - k * 74, fy - 24, 14, 6); rectF(s.l, hx + 90 - k * 74, fy - 22, 14, 2); } else if (t < 1.1) ring(hx + 10, fy - 20, 6 + (t - .8) * 60, s.gold); const left = D.last ? .3 : .9, cut = D.steady ? .2 : .2 - (D.last ? .2 : .6) * (typeof sk.v[rank - 1] === 'number' ? Math.min(.33, sk.v[rank - 1]) : 0); bar(hx, t > .8 ? left - (D.last ? Math.max(.06, cut) : cut) : left); if (D.last) ring(hx, fy - 20, 26 + Math.sin(U.menuT * 9) * 3, s.l, .8); }
    if (D.hearts) { const n = 3 + Math.min(3, Math.floor(u * 4.5)) * (rank / 3); for (let i = 0; i < Math.round(n); i++) heart(hx - 40 + i * 16, y + 14, i > 2 ? s.l : s.gold); if (n > 3) ring(hx, fy - 20, 24 + (u * 30) % 12, s.gold, .5); }
    if (D.mana) { bar(hx, (u * (1 + rank * .5)) % 1, s.l); for (let i = 0; i < 7; i++) { const k = (U.menuT * .6 + hash(i)) % 1; rectF(i % 2 ? s.l : s.gold, hx - 36 + i * 12, fy - k * 46, 3, 3); } }
    if (D.pickup) { const k = Math.min(1, t / .8); if (k < 1) heart(hx, y + 4 + k * (h - 40)); else { plus(hx, (t - .8) / 1.1); if (D.ally) { plus(fr, (t - 1) / 1.1); if (t < 1.1) heart(hx + (fr - hx) * (t - .8) / .3, fy - 28, s.l); } } }
    if (D.rest) { bar(hx, .3 + u * .7 * sk.v[rank - 1][1]); for (let i = 0; i < 3; i++) plus(hx - 22 + i * 22, (u * 2 + i * .33) % 1); }
    if (D.pulse) { const k = t - .6; if (k > 0 && k < .9) { ring(hx, fy - 18, 8 + k * 80, s.l, 1 - k); ring(hx, fy - 18, 2 + k * 70, s.gold, 1 - k); } if (D.pure) { for (const cx of rank > 1 ? [hx, fr] : [hx]) if (t < .75) for (let i = 0; i < 5; i++) { rectF(s.m, cx - 14 + i * 7, fy - 44 - Math.round(flick(i, 6) * 10), 4, 4); } else if (rank > 2 && t < 2.3) ring(cx, fy - 20, 20, s.gold, .7); } else plus(fr, (t - .8) / 1.2); }
    if (D.ground) plus(fr, (t * 1.2) % 1); if (D.aura && t > 1 && t < 1.4) ring(fr, fy - 20, 6 + (t - 1) * 50, s.l);
    if (D.angel) { const who = D.ally ? fr : hx, k = t < .8 ? .15 : t < 1.05 ? 0 : D.ally ? .25 : sk.v[rank - 1]; bar(who, k); if (t > 1 && t < 2.2) { for (const d of [-1, 1]) for (let i = 0; i < 4; i++) rectF(i % 2 ? s.gold : s.l, who + d * (15 + i * 5) - 2, fy - 38 + i * 3 - Math.sin(U.menuT * 8) * 3, 5, 14 - i * 2); rectF(s.gold, who - 8, fy - 50, 16, 3); light(who, t < 1.4 ? (1.4 - t) * 2 : 0); } }
  }
  ctx.restore();
}

// ---------- the Training Grounds for warriors with three branches ----------
const TREEV = { x: [94, 262, 430], y: r => 113 + r * 56, spots: [[0, 0], [1, -1], [1, 1], [2, 0], [3, -1], [3, 1], [4, 0], [5, -1], [5, 1], [6, 0]], burst: null };
const treeAt = (b, i) => [TREEV.x[b] + TREEV.spots[i][1] * 44, TREEV.y(TREEV.spots[i][0])];
const Tree = {
  now(H, c) { const k = H.tree || (H.tree = {}); if (k.c !== c) { const m = Fellow.entry(hero(), c); let b = 0, i = 0; const f = TREES[c].map((B, bb) => B.skills.findIndex(q => !Legends.why(m, c, q.id))); if (f.some(q => q >= 0) && Legends.spent(m)) { b = f.findIndex(q => q >= 0); i = f[b]; } Object.assign(k, { c, b, i, low: -1, side: 1, sure: 0 }); } return k; },
  learn(p, c, k) { const id = TREES[c][k.b].skills[k.i].id; k.sure = 0; if (Legends.learn(p, c, id)) { TREEV.burst = { b: k.b, i: k.i, t: U.menuT }; sfx('train'); } else sfx('denied'); },
  reset(p, c, k) { const m = Fellow.entry(p, c), n = Legends.cost(m); if (!n || p.fw.bank < n) { sfx('denied'); k.sure = 0; return; } if (!k.sure) { k.sure = 1; sfx('menu'); return; } k.sure = 0; Legends.reset(p, c); sfx('equip'); },
  spar(p) { QuestSession.begin(U.qSlot); startMatch({ cls: p.cls, cos: p.cos, quest: true }); },
  who(H, n) { H.who = (H.who + n + 3) % 3; H.c.training = undefined; sfx('menu'); },
  up(H, p, c, n, lr, A) {
    const k = Tree.now(H, c), row = TREEV.spots[k.i][0], in_ = r => TREEV.spots.map((q, i) => i).filter(i => TREEV.spots[i][0] === r), to = r => { const L = in_(r); k.i = L.length > 1 ? L[k.side > 0 ? 1 : 0] : L[0]; };
    if (Input.pressed('prevw')) return Tree.who(H, -1); if (Input.pressed('nextw') || Input.pressed('alt')) return Tree.who(H, 1); if (Input.pressed('interact')) { Tree.reset(p, c, k); return; }
    if (n || lr) { k.sure = 0; sfx('menu'); }
    if (k.low >= 0) { if (lr) k.low = 1 - k.low; if (n < 0) k.low = -1; if (A) k.low ? Tree.spar(p) : Tree.reset(p, c, k); return; }
    if (n > 0 && row === 6) k.low = 0; else if (n && row + n >= 0) to(row + n);
    if (lr) { const L = TREES[c].flatMap((B, b) => in_(row).map(i => [b, i])), at = L.findIndex(q => q[0] === k.b && q[1] === k.i), g = L[(at + lr + L.length) % L.length]; k.b = g[0]; k.i = g[1]; if (TREEV.spots[k.i][1]) k.side = TREEV.spots[k.i][1]; }
    if (A) Tree.learn(p, c, k);
  },
  draw(s, p, F, H) {
    const c = partyOf(p)[H.who], m = Legends.clean(Fellow.entry(p, c), c), k = Tree.now(H, c), t = m.tree || {}, free = Legends.free(m), need = Experience.need(m.level), done = need === Infinity;
    // who, how far, how many points
    plate(8, 42, 752, 46, s.stone, s.bg); partyOf(p).forEach((cl, i) => { const x = 14 + i * 46, on = i === H.who; plate(x, 45, 42, 40, on ? s.l : s.stone, on ? s.red : s.d); warrior(KEEPPAL, cl, i ? 0 : p.cos, x + 21, 48, 34, PCOL[i]); hit(x, 45, 42, 40, () => { if (H.who !== i) Tree.who(H, i - H.who); }); });
    T2(cname(c), 160, 49, s.l, 2, s.pal); T2('LEVEL ' + m.level, 160, 69, s.gold, 2, s.pal); rectF(s.stone, 306, 51, 230, 14); rectF(s.d, 308, 53, 226, 10); rectF(s.gold, 308, 53, Math.round(226 * (done ? 1 : Math.min(1, m.xp / need))), 10); for (let i = 1; i < 10; i++) rectF(s.stone, 308 + Math.round(i * 22.6), 53, 1, 10); T2(done ? 'HIGHEST LEVEL' : m.xp >= need ? 'NEXT LEVEL AFTER YOUR NEXT STAGE' : m.xp + ' OF ' + need + ' XP TO LEVEL ' + (m.level + 1), 421, 72, s.dim, 1, s.pal, 'c');
    if (free) { ctx.globalAlpha = .3 + .2 * Math.sin(U.menuT * 5); plate(548, 44, 206, 42, s.gold); ctx.globalAlpha = 1; } plate(551, 46, 200, 38, free ? s.gold : s.stone, free ? s.red : s.d); T2('SKILL POINTS', 560, free > 9 ? 62 : 58, free ? s.l : s.dim, free > 9 ? 1 : 2, s.pal); T2(String(free), 740, 54, free ? s.l : s.dim, 3, s.pal, 'r');
    // three branches
    TREES[c].forEach((B, b) => {
      const x = TREEV.x[b] - 82, n = Legends.inBranch(m, c, b), here = k.low < 0 && k.b === b; plate(x, 92, 164, 418, here ? s.gold : s.stone, s.bg); ctx.globalAlpha = .18; glow(TREEV.x[b], 300, 140, s.m, .12 + n * .012); ctx.globalAlpha = 1;
      T2(B.n, TREEV.x[b] - 72, 100, here ? s.l : s.gold, 1, s.pal); T2(n + '/30', TREEV.x[b] + 72, 100, n ? s.l : s.dim, 1, s.pal, 'r');
      B.skills.forEach((q, i) => LEGENDS.needs[i].forEach(j => { // the lines that join them
        const [x1, y1] = treeAt(b, j), [x2, y2] = treeAt(b, i), a = y1 + 51, z = y2 - 1, on = t[B.skills[j].id] > 0, lit = on && t[q.id] > 0, col = lit ? s.gold : on ? s.hi : s.stone, mid = Math.round((a + z) / 2) - 1; rectF(col, x1 - 1, a, 3, mid - a + 1); rectF(col, Math.min(x1, x2) - 1, mid, Math.abs(x1 - x2) + 3, 3); rectF(col, x2 - 1, mid, 3, z - mid + 1);
        if (lit) { const L = (mid - a) + Math.abs(x1 - x2) + (z - mid), d = (U.menuT * 40 + i * 13) % (L + 30), dx = Math.sign(x2 - x1); const pt = d < mid - a ? [x1, a + d] : d < mid - a + Math.abs(x1 - x2) ? [x1 + dx * (d - (mid - a)), mid + 1] : d < L ? [x2, mid + d - (mid - a) - Math.abs(x1 - x2)] : null; if (pt) rectF(s.l, pt[0] - 2, pt[1] - 2, 5, 5); }
      }));
      B.skills.forEach((q, i) => {
        const [X, Y] = treeAt(b, i), r = t[q.id] || 0, why = Legends.why(m, c, q.id), can = !why, open = can || r > 0 || /^NEXT POINT/.test(why), look = r >= 3 ? 3 : r > 0 ? 2 : open ? 1 : 0, sel = here && k.i === i;
        if (look === 3) { glow(X, Y + 21, 38, s.gold, .35 + .12 * Math.sin(U.menuT * 3 + i)); for (let j = 0; j < 6; j++) { const g = U.menuT * 1.6 + j * 1.047 + i; rectF(j % 2 ? s.l : s.gold, X + Math.cos(g) * 27 - 1, Y + 21 + Math.sin(g) * 25 - 1, 3, 3); } }
        else if (can) { ctx.globalAlpha = .3 + .25 * Math.sin(U.menuT * 4 + i); plate(X - 24, Y - 3, 48, 48, s.gold); ctx.globalAlpha = 1; }
        plate(X - 21, Y, 42, 42, sel ? s.l : look === 3 ? s.gold : can ? s.gold : r ? s.m : s.stone, look >= 2 ? s.red : s.d); ctx.drawImage(treeIcon(s, q.id, look, q.icon), X - 18, Y + 3);
        if (look === 3 && !ASCV.lean) { const f = (U.menuT * .5 + hash(i + b * 10)) % 1; if (f < .3) { ctx.globalAlpha = .5; rectF(s.l, X - 18 + f * 110, Y + 3, 3, 36); ctx.globalAlpha = 1; } }
        for (let j = 0; j < 3; j++) { rectF(j < r ? s.gold : s.hi, X - 17 + j * 12, Y + 43, 10, 7); rectF(j < r ? s.l : s.d, X - 16 + j * 12, Y + 44, 8, 5); }
        if (sel) { const o = 3 + Math.round(1 + Math.sin(U.menuT * 6)); for (const [a, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const cx = X + a * (21 + o), cy = Y + (z < 0 ? -1 - o : 48 + o); rectF(s.l, a < 0 ? cx : cx - 8, cy - 1, 9, 3); rectF(s.l, cx - 1, z < 0 ? cy : cy - 8, 3, 9); } }
        hit(X - 26, Y - 5, 52, 52, () => { k.low = -1; k.sure = 0; if (k.b === b && k.i === i) Tree.learn(p, c, k); else { k.b = b; k.i = i; if (TREEV.spots[i][1]) k.side = TREEV.spots[i][1]; sfx('menu'); } });
      });
    });
    { const f = TREEV.burst, a = f ? U.menuT - f.t : 9; if (a >= 0 && a < .8 && !(typeof calm === 'function' && calm())) { const [X, Y] = treeAt(f.b, f.i); for (let j = 0; j < 20; j++) { const g = j * .314, r = 20 + a * 90; ctx.globalAlpha = 1 - a / .8; rectF(j % 2 ? s.l : s.gold, X + Math.cos(g) * r, Y + 21 + Math.sin(g) * r, 4, 4); } ctx.globalAlpha = 1; } }
    // what the chosen skill does
    const B = TREES[c][k.b], q = B.skills[k.i], r = t[q.id] || 0, why = Legends.why(m, c, q.id), say = (str, y, col, rows) => { const L = wrap(str, 214); L.slice(0, rows).forEach((l, i) => T2(l, 638, y + i * 16, col, 2, s.pal, 'c')); return L.length; };
    panel(520, 92, 236, 418, s); T2(q.n, 638, 102, s.l, fitK(q.n, 216, 2), s.pal, 'c'); treeDemo(s, c, q, 530, 122, 216, 84, Math.max(1, Math.min(3, r + (r < 3 ? 1 : 0)))); T2(q.say, 638, 211, s.dim, 1, s.pal, 'c');
    T2(r ? 'NOW: RANK ' + r : 'NOT LEARNED YET', 638, 227, s.gold, 1, s.pal, 'c'); let y = 239; if (r) y += 16 * say(q.txt(q.v[r - 1], r), y, s.l, 4); y += 7;
    if (r < 3) { T2(r ? 'NEXT RANK' : 'RANK 1', 638, y, s.gold, 1, s.pal, 'c'); y += 12; y += 16 * say(q.txt(q.v[r], r + 1), y, r ? s.dim : s.l, 4); } else T2('THE HIGHEST RANK', 638, y, s.gold, 1, s.pal, 'c');
    if (why && r < 3) wrap(why, 420).slice(0, 2).forEach((l, i) => T2(l, 638, 372 + i * 12, s.l, 1, s.pal, 'c')); else if (!why) T2('COSTS 1 SKILL POINT', 638, 378, s.dim, 1, s.pal, 'c');
    if (!why && r < 3) {   // what this rank would do to the two ratings: try it on, and take it off again
      const a = Rating.warrior(p, c), had = m.tree; m.tree = Object.assign({}, had, { [q.id]: r + 1 }); const b = Rating.warrior(p, c); m.tree = had;
      T2('ATK ' + a.atk.toFixed(1) + ' > ' + b.atk.toFixed(1) + '   DEF ' + a.def.toFixed(1) + ' > ' + b.def.toFixed(1), 638, 388, b.atk + b.def > a.atk + a.def ? '#63c96a' : s.dim, 1, s.pal, 'c');
    }
    actBtn(s, 532, 398, 212, 46, r >= 3 ? 'MASTERED' : why ? 'LOCKED' : r ? 'TRAIN RANK ' + (r + 1) : 'LEARN', !why && k.low < 0, () => { k.low = -1; Tree.learn(p, c, k); });
    const n = Legends.cost(m); actBtn(s, 532, 452, 124, 48, k.sure ? 'SURE?' : 'RESET', k.low === 0, () => Tree.reset(p, c, k)); T2(n ? n + ' GOLD' : 'NOTHING SPENT', 594, 489, n && F.bank < n ? s.m : s.dim, 1, s.pal, 'c'); actBtn(s, 664, 452, 80, 48, 'SPAR', k.low === 1, () => Tree.spar(p));
    return k.sure ? 'PRESS AGAIN TO TAKE BACK EVERY POINT FOR ' + n + ' GOLD' : 'A: TRAIN   Y: RESET   L1/R1: WARRIOR   B: BACK';
  }
};
{ // a warrior whose three branches are not made yet still has the single one
  const old = HQD.training, has = H => Legends.has(partyOf(hero())[H.who]);
  HQD.training = Object.assign({}, old, { bare: has, up(H, p, F, n, lr, A) { const c = partyOf(p)[H.who]; if (Legends.has(c)) return Tree.up(H, p, c, n, lr, A); if (Input.pressed('prevw')) return Tree.who(H, -1); if (Input.pressed('nextw') || Input.pressed('alt')) return Tree.who(H, 1); old.up.call(HQD.training, H, p, F, n, lr, A); }, draw(s, p, F, H) { return (has(H) ? Tree : old).draw(s, p, F, H); } });
}

// ---------- in the maze: hallowed floor, the barrier over the Fellowship, and holy fire on a foe ----------
function drawLegends(pal) {
  const N = ASCV.lean ? 14 : 28, ring = (x, y, r, c, sp) => { for (let i = 0; i < N; i++) { const a = i * 6.283 / N + G.time * sp; rectF(c, Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 3, 2); } };
  for (const h of G.holy || []) {
    if (h.t < 1 && Math.floor(G.time * 8) % 2) continue; const r = 2.3 * TS * Math.min(1, (h.d - h.t) * 4), x = Math.round(h.x), y = Math.round(h.y); ctx.globalAlpha = .16; for (let j = -r; j < r; j += 4) { const w = Math.sqrt(r * r - j * j); rectF(pal[2], Math.round(x - w), Math.round(y + j), Math.round(w * 2), 4); } ctx.globalAlpha = 1;
    ring(x, y, r, pal[2], .5); ring(x, y, r - 5, pal[1], -.5); rectF(pal[2], x - 2, y - 14, 4, 28); rectF(pal[2], x - 9, y - 7, 18, 4); if (!ASCV.lean) for (let i = 0; i < 8; i++) { const k = (G.time * .7 + hash(i)) % 1; rectF(pal[2], Math.round(x + (hash(i + 9) - .5) * r * 1.6), Math.round(y + (hash(i + 20) - .5) * r * 1.4 - k * 18), 2, 3); }
  }
  for (const p of G.players) if (p.tl && p.tl.dome && p.alive && p.blocking) { ring(p.x, p.y, p.tl.dome * TS + Math.sin(G.time * 5), pal[2], .8); ring(p.x, p.y, p.tl.dome * TS - 4, pal[1], -.8); }
  for (const e of G.enemies) if (e.holyB) for (let i = 0; i < 4; i++) { const h = 3 + Math.round((.5 + .5 * Math.sin(G.time * 14 + i * 2)) * 6); rectF(i % 2 ? pal[2] : pal[1], Math.round(e.x) - 7 + i * 4, Math.round(e.y) + 7 - h, 3, h); }
}
