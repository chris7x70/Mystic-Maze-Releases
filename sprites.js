'use strict';
// ===== Procedural 16x16 palette-indexed sprites (3 indexed colors, binary alpha, no AA) =====
// Color index: 0 = dark/background, 1 = mid, 2 = light. Every sprite is drawn with integer fillRects only.
const D = {};
const Spr = {
  cache: new Map(),
  get(name, pal, o) {
    let k = name + '|' + pal[0] + pal[1] + pal[2]; if (pal.length > 3) k += pal.join();   // hundreds of times a frame, so the name is put together by hand
    if (o) for (const q in o) { const v = o[q]; k += '|' + q + ':' + (typeof v === 'object' ? JSON.stringify(v) : v); } else o = {};
    let c = this.cache.get(k); if (c) return c;
    if (this.cache.size > 1200) this.cache.clear();   // bounded: sprites are cheap to regenerate, stale palettes are not
    c = document.createElement('canvas'); c.width = c.height = 16;
    const x = c.getContext('2d');
    const g = {
      r(ci, a, b, w, h) { x.fillStyle = pal[ci]; x.fillRect(a, b, w, h); },
      p(ci, a, b) { x.fillStyle = pal[ci]; x.fillRect(a, b, 1, 1); },
      art(rows, ox, oy) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const ch = rows[j][i]; if (ch === '.') continue; x.fillStyle = pal[+ch]; x.fillRect(ox + i, oy + j, 1, 1); } }
    };
    if (!D[name]) throw new Error('no sprite ' + name);
    D[name](g, o); this.cache.set(k, c); return c;
  },
  clear() { this.cache.clear(); }
};

// ---------- terrain ----------
D.floor = (g, o) => {
  g.r(0, 0, 0, 16, 16);
  const P = [[[3, 4], [11, 9], [7, 13]], [[12, 3], [5, 10], [2, 14]], [[8, 2], [13, 12], [3, 7]], [[5, 5], [10, 11], [14, 2]]][o.v || 0];
  for (const [x, y] of P) g.p(1, x, y);
};
D.wall = (g) => {
  g.r(0, 0, 0, 16, 16);
  for (let b = 0; b < 3; b++) { const y = b * 5, off = (b % 2) * 4; for (let k = -1; k < 3; k++) { const x = off + k * 8; g.r(2, x, y, 7, 4); g.r(1, x, y + 3, 7, 1); } }
};
D.crack = (g) => {
  D.wall(g);
  for (const [x, y] of [[7, 1], [8, 2], [8, 3], [7, 4], [7, 5], [8, 6], [9, 7], [9, 8], [8, 9], [8, 10], [7, 11], [7, 12], [6, 13], [10, 5], [11, 5], [12, 6], [5, 8], [4, 9]]) g.p(0, x, y);
};
D.crate = (g) => {
  g.r(1, 1, 1, 14, 14); g.r(2, 1, 1, 14, 2); g.r(2, 1, 13, 14, 2); g.r(2, 1, 1, 2, 14); g.r(2, 13, 1, 2, 14);
  for (let i = 3; i < 13; i++) { g.p(2, i, i); g.p(2, 15 - i, i); }
  g.r(0, 0, 0, 1, 1); g.r(0, 15, 0, 1, 1); g.r(0, 0, 15, 1, 1); g.r(0, 15, 15, 1, 1);
};
D.barrel = (g) => {
  g.r(1, 3, 1, 10, 14); g.r(1, 2, 3, 12, 10); g.r(2, 2, 4, 12, 1); g.r(2, 2, 11, 12, 1); g.r(0, 3, 1, 10, 1); g.r(0, 3, 14, 10, 1);
  g.r(2, 7, 6, 2, 3); g.r(2, 6, 7, 4, 1);
};
D.door = (g) => {
  g.r(0, 0, 0, 16, 16); g.r(2, 1, 1, 14, 15); g.r(1, 3, 3, 10, 13); g.r(0, 3, 3, 1, 1); g.r(0, 12, 3, 1, 1);
  g.r(2, 3, 8, 10, 1); g.r(2, 7, 4, 2, 11);
  g.r(2, 6, 6, 4, 4); g.r(0, 7, 7, 2, 2); g.r(0, 7, 9, 2, 2);
};
// a hole in the floor: a broken bright lip, the cut stone of the far wall going down, and nothing below. o.c: closing again
D.pit = (g, o) => {
  D.floor(g, { v: 1 });
  if (o.c) return g.art(['................', '......1.........', '...1..22.2..1...', '....222122212...', '...22111011122..', '..1.2110111012..', '...20000000021..', '..220101101002..', '...2000000002.1.', '..12000000002...', '...21000000212..', '..1.221001212...', '.....1.221..1...', '...1.....1......', '................', '................'], 0, 0);
  g.art(['2..1.2....1..2.1', '.2212221.22122.2', '1222222222222221', '.21110111101112.', '2211101111011121', '1200000000000022', '.21101111011012.', '1210101010101021', '.20000000000001.', '1200100010001021', '2100000000000012', '.100000000000001', '1200000000000012', '.21000000000121.', '2.12210012201..2', '.1...1221..12.1.'], 0, 0);
};
D.exit = (g, o) => {
  g.r(0, 0, 0, 16, 16); g.r(2, 1, 1, 14, 14); g.r(0, 3, 3, 10, 12);
  if (o.open) { for (let i = 0; i < 5; i++) g.r(2, 3 + i, 4 + i * 2, 10 - i, 1); g.r(1, 3, 14, 10, 1); }
  else { for (let i = 3; i < 13; i += 2) g.r(2, i, 3, 1, 12); g.r(2, 3, 8, 10, 1); }
};
D.spawn = (g, o) => {
  const k = o.k || 'door', st = o.s, w = st === 'warning' && o.f, sh = st === 'warning' ? (o.f ? 1 : 0) : 0;
  g.r(0, 0, 0, 16, 16);
  if (st === 'sealed') { g.r(2, 1, 1, 14, 15); g.r(1, 3, 4, 10, 12); for (let y = 5; y < 16; y += 3) g.r(2, 3, y, 10, 1); for (let y = 4; y < 16; y += 6) g.r(2, 7, y, 1, 3); g.r(2, 6, 7, 4, 1); return; }
  const spawning = st === 'spawning';
  if (k === 'coffin') { g.r(1, 0, 0, 16, 16); g.r(2, 4 + sh, 1, 8, 2); g.r(2, 3 + sh, 3, 10, 3); g.r(2, 4 + sh, 6, 8, 7); g.r(2, 6 + sh, 13, 4, 2); g.r(0, 5 + sh, 4, 6, 8); g.r(2, 7 + sh, 5, 2, 7); g.r(2, 5 + sh, 7, 6, 2); if (spawning) g.r(1, 5 + sh, 4, 6, 8); return; }
  if (k === 'portal') { g.r(1, 0, 0, 16, 16); g.r(w ? 1 : 2, 3, 1, 10, 14); g.r(2, 2, 3, 12, 10); g.r(0, 4, 3, 8, 10); g.r(0, 3, 4, 10, 8); g.r(w ? 2 : 1, 5, 4, 6, 8); g.r(0, 6, 6, 4, 4); g.r(2, 7, 7, 2, 2); if (spawning) g.r(2, 5, 4, 6, 8); return; }
  if (k === 'statue') { g.r(2, 1, 1, 14, 15); g.r(0, 3, 3, 10, 13); g.r(w ? 1 : 2, 6, 4, 4, 4); g.r(w ? 1 : 2, 4, 8, 8, 6); g.r(0, 7, 5, 1, 1); g.r(0, 9, 5, 1, 1); g.r(w ? 1 : 2, 3, 15, 10, 1); if (spawning) g.r(1, 4, 4, 8, 11); return; }
  if (k === 'egg') { g.r(1, 0, 0, 16, 16); g.r(2, 4, 2, 8, 12); g.r(2, 3, 4, 10, 8); g.r(0, 5, 3, 6, 10); g.r(1, 5, 5, 6, 8); g.r(1, 4 + sh, 6, 8, 4); g.p(0, 6, 6); g.p(0, 9, 9); g.p(0, 8, 5); if (w) { g.r(0, 7, 3, 1, 5); g.r(0, 8, 8, 2, 1); } if (spawning) g.r(0, 5, 3, 6, 10); return; }
  if (k === 'water') { g.r(1, 0, 0, 16, 16); g.r(0, 2, 2, 12, 12); for (let y = 3; y < 14; y += 3) { g.r(1, 3 + ((y / 3) % 2) * 3, y, 4, 1); g.r(1, 9 - ((y / 3) % 2) * 2, y + 1, 3, 1); } if (w) { g.r(2, 6, 6, 2, 2); g.r(2, 9, 9, 2, 2); } if (spawning) g.r(2, 5, 4, 6, 8); g.r(2, 1, 1, 14, 1); g.r(2, 1, 14, 14, 1); return; }
  if (k === 'hole') { g.r(1, 0, 0, 16, 16); g.r(0, 3, 5, 10, 8); g.r(0, 2, 7, 12, 4); g.r(0, 5, 3, 6, 12); g.r(2, 3, 4, 3, 1); g.r(2, 9, 4, 3, 1); g.r(2, 2, 12, 4, 1); if (w) { g.r(2, 6, 6, 4, 1); g.r(2, 5, 12, 6, 1); } if (spawning) g.r(1, 5, 5, 6, 8); return; }
  if (k === 'cellar') { g.r(2, 1, 1, 14, 15); g.r(0, 3, 3, 10, 13); for (let i = 0; i < 5; i++) g.r(w ? 1 : 2, 3, 4 + i * 2 + (i > 1 ? 1 : 0), 10 - i * 2, 1); if (spawning) g.r(1, 4, 5, 8, 10); return; }
  if (k === 'cave') { g.r(1, 0, 0, 16, 16); g.r(2, 1, 1, 14, 3); g.r(2, 1, 4, 3, 12); g.r(2, 12, 4, 3, 12); g.r(0, 4, 4, 8, 12); g.r(0, 3, 6, 10, 10); g.r(2, 5, 4, 2, 2); g.r(2, 10, 4, 2, 2); if (w) { g.r(2, 5, 9, 2, 2); g.r(2, 9, 9, 2, 2); } if (spawning) g.r(1, 4, 6, 8, 10); return; }
  // default: dark doorway
  g.r(2, 1, 1, 14, 15); g.r(2, 2, 0, 12, 1); g.r(0, 3, 4, 10, 12); g.r(0, 4, 3, 8, 1); g.r(1, 3, 3, 1, 1); g.r(1, 12, 3, 1, 1);
  if (st === 'warning') { if (o.f) { g.r(1, 5, 8, 2, 2); g.r(1, 9, 8, 2, 2); } g.r(1, 3, 14, 10, 1); }
  else if (spawning) { g.r(1, 4, 5, 8, 10); g.r(0, 5, 8, 2, 2); g.r(0, 9, 8, 2, 2); }
  else g.r(1, 3, 15, 10, 1);
};
D.arrowt = (g, o) => {
  D.wall(g); const d = o.d;
  g.r(0, 5, 5, 6, 6);
  const warn = o.s === 'warning' && o.f, act = o.s === 'active';
  const c = act || warn ? 2 : 1;
  if (d === 0) { g.r(c, 7, 5, 2, 4); g.p(c, 6, 7); g.p(c, 9, 7); g.p(c, 7, 4); } else if (d === 2) { g.r(c, 7, 7, 2, 4); g.p(c, 6, 9); g.p(c, 9, 9); g.p(c, 7, 11); }
  else if (d === 1) { g.r(c, 7, 7, 4, 2); g.p(c, 9, 6); g.p(c, 9, 9); g.p(c, 11, 7); } else { g.r(c, 5, 7, 4, 2); g.p(c, 6, 6); g.p(c, 6, 9); g.p(c, 4, 7); }
};
D.spike = (g, o) => {
  D.floor(g, { v: o.v });
  const s = o.s;
  for (const [x, y] of [[3, 3], [10, 3], [3, 10], [10, 10]]) {
    if (s === 'active') { g.r(2, x + 1, y - 2, 1, 6); g.r(2, x, y, 3, 4); g.r(2, x + 1, y - 3, 1, 1); g.r(1, x, y + 3, 3, 1); }
    else if (s === 'warning') { if (o.f) g.r(2, x, y + 1, 3, 2); else g.r(1, x, y + 1, 3, 2); }
    else g.r(1, x + 1, y + 1, 1, 1);
  }
};
D.vent = (g, o) => {
  D.floor(g, { v: o.v }); g.r(1, 3, 3, 10, 10); g.r(0, 4, 4, 8, 8);
  for (let i = 4; i < 12; i += 2) g.r(1, i, 4, 1, 8);
  if (o.s === 'warning') { if (o.f) { g.r(2, 5, 6, 2, 2); g.r(2, 9, 8, 2, 2); } }
  else if (o.s === 'active') {
    const a = o.f ? 0 : 1;
    g.r(2, 4, 8 + a, 8, 5 - a); g.r(1, 5, 4 + a, 6, 5); g.r(2, 7, 2 + a, 2, 6); g.r(2, 4, 5 + a, 2, 3); g.r(2, 10, 5 + a, 2, 3);
  }
};
D.gate = (g, o) => {
  if (o.s === 'closed') { g.r(0, 0, 0, 16, 16); g.r(2, 0, 0, 16, 2); g.r(2, 0, 14, 16, 2); if (o.h) for (let i = 1; i < 16; i += 3) g.r(2, i, 2, 2, 12); else for (let i = 1; i < 16; i += 3) g.r(2, 2, i, 12, 2); }
  else { D.floor(g, { v: 0 }); if (o.h) { g.r(1, 0, 0, 16, 2); g.r(1, 0, 14, 16, 2); } else { g.r(1, 0, 0, 2, 16); g.r(1, 14, 0, 2, 16); } if (o.s === 'warning' && o.f) { g.r(2, 7, 7, 2, 2); } }
};
// cracked floor: a web of cracks with light along the edges. When someone stands on it the cracks run wide and pieces drop out
D.fall = (g, o) => {
  D.floor(g, { v: o.v });
  if (o.s === 'cracking') return g.art(['...1......2.....', '..21.....21...1.', '...22...12...12.', '1...21..2...12..', '22...22122.12...', '.121..2002212...', '...2221001.1....', '.....20000222211', '..12210000012...', '.12..12002.21...', '12....2122..21..', '1....12..21..22.', '....12....21..1.', '...12......2....', '..21.......21...', '..1.........1...'], 0, 0);
  g.art(['................', '...1.......1....', '...21.....11....', '....1.....1.....', '....12...12.....', '.....11.11......', '......212...1...', '.11..11.1111....', '...111..12......', '....1....11.....', '...11.....1.....', '...2......12....', '..11.......1....', '...........11...', '................', '................'], 0, 0);
};
D.torch = (g, o) => {
  D.wall(g); g.r(0, 6, 5, 4, 8); g.r(1, 7, 6, 2, 7); g.r(2, 6, 9, 4, 1);
  const f = o.f % 3;
  if (f === 0) { g.r(2, 7, 1, 2, 4); g.r(1, 6, 3, 4, 2); g.r(2, 7, 0, 1, 1); } else if (f === 1) { g.r(2, 7, 2, 2, 3); g.r(1, 6, 3, 4, 2); g.r(2, 8, 0, 1, 2); } else { g.r(2, 6, 2, 4, 3); g.r(1, 7, 1, 2, 2); }
};
D.chest = (g, o) => {
  D.floor(g, { v: 1 });
  if (o.s === 0) { g.r(1, 2, 5, 12, 9); g.r(2, 2, 5, 12, 1); g.r(2, 2, 9, 12, 1); g.r(2, 2, 13, 12, 1); g.r(2, 2, 5, 1, 9); g.r(2, 13, 5, 1, 9); g.r(0, 7, 8, 2, 3); g.r(2, 7, 8, 2, 2); }
  else { g.r(1, 2, 2, 12, 4); g.r(2, 2, 2, 12, 1); g.r(1, 2, 7, 12, 7); g.r(2, 2, 13, 12, 1); g.r(0, 3, 7, 10, 4); if (o.s === 1) { g.r(2, 4, 8, 2, 2); g.r(2, 7, 9, 2, 2); g.r(2, 10, 8, 2, 2); } }
};
D.sealmark = (g) => { g.r(2, 3, 3, 10, 2); g.r(2, 3, 11, 10, 2); };

// ---------- items ----------
D.gold = (g) => { g.r(2, 6, 4, 4, 9); g.r(2, 4, 6, 8, 5); g.r(1, 7, 6, 2, 5); g.r(0, 7, 7, 2, 1); g.p(0, 6, 4); g.p(0, 9, 4); };
D.gem = (g) => { g.r(2, 7, 3, 2, 1); g.r(2, 5, 4, 6, 2); g.r(2, 3, 6, 10, 2); g.r(2, 4, 8, 8, 1); g.r(2, 5, 9, 6, 1); g.r(2, 6, 10, 4, 1); g.r(2, 7, 11, 2, 1); g.r(1, 7, 6, 2, 2); g.r(0, 6, 4, 1, 1); g.p(1, 5, 8); g.p(1, 10, 8); };
D.heart = (g) => { g.art(['..22.22..', '.2222222.', '.2222222.', '..22222..', '...222...', '....2....'], 3, 5); g.p(0, 4, 6); };
D.boots = (g) => { g.r(2, 4, 3, 4, 7); g.r(2, 4, 9, 8, 4); g.r(1, 4, 12, 8, 1); g.r(1, 4, 5, 4, 1); g.r(0, 11, 9, 1, 1); };
D.arrows = (g) => { for (const x of [4, 7, 10]) { g.r(2, x, 4, 1, 9); g.r(2, x - 1, 5, 3, 1); g.p(2, x - 1, 4); g.p(2, x + 1, 4); g.r(1, x - 1, 12, 3, 1); } };
D.crystal = (g) => { g.r(2, 7, 2, 2, 2); g.r(2, 6, 4, 4, 6); g.r(2, 7, 10, 2, 3); g.r(1, 7, 4, 1, 7); g.p(0, 5, 6); };
D.rune = (g, o) => {
  g.r(2, 4, 2, 8, 12); g.r(2, 2, 4, 12, 8); g.r(0, 4, 4, 8, 8); g.r(1, 3, 3, 10, 10); g.r(0, 4, 4, 8, 8);
  if (o.k === 'power') { g.r(2, 7, 5, 2, 6); g.r(2, 5, 6, 6, 1); }
  else if (o.k === 'range') { g.r(2, 5, 8, 6, 1); g.r(2, 9, 6, 1, 5); g.p(2, 10, 7); g.p(2, 10, 9); g.p(2, 8, 5); }
  else { g.r(2, 5, 5, 6, 3); g.r(2, 6, 8, 4, 2); g.r(2, 7, 10, 2, 1); }
};
// the Power Rune: a stepped diamond around two solid arrowheads pointing up. The rim and the arrowheads take turns to shine
D.prune = (g, o) => {
  const W = [2, 4, 6, 8, 10, 12, 14, 16], rim = o.f ? 1 : 2;
  for (let y = 0; y < 16; y++) { const w = W[y < 8 ? y : 15 - y]; g.r(rim, 8 - w / 2, y, w, 1); if (w > 4) g.r(0, 10 - w / 2, y, w - 4, 1); }
  for (const top of [3, 8]) for (let k = 0; k < 3; k++) { g.r(2, 7 - k, top + k, 2 + 2 * k, 1); if (k === 2) { g.r(2, 5, top + 3, 2, 1); g.r(2, 9, top + 3, 2, 1); } }
};
D.hourglass = (g, o) => { const v = (o && o.v) || 20; if (v >= 30) { g.r(1, 2, 1, 12, 14); g.r(0, 3, 2, 10, 12); g.p(2, 3, 0); g.r(2, 7, 0, 2, 1); g.p(2, 12, 0); } else if (v >= 20) { g.r(1, 3, 2, 1, 12); g.r(1, 12, 2, 1, 12); } g.r(2, 4, 2, 8, 1); g.r(2, 4, 13, 8, 1); g.r(2, 5, 3, 6, 2); g.r(1, 6, 5, 4, 2); g.r(2, 7, 7, 2, 2); g.r(1, 6, 9, 4, 1); g.r(2, 5, 10, 6, 3); };   // lesser, greater with posts, royal with a crown
D.key = (g, o) => {
  const c = o.k === 'mystic' ? 1 : 2;
  g.r(c, 2, 5, 5, 5); g.r(0, 4, 7, 1, 1); g.r(0, 3, 6, 3, 3); g.r(c, 4, 7, 1, 1);
  g.r(c, 7, 7, 8, 1); g.r(c, 7, 8, 8, 1); g.r(c, 11, 9, 2, 3); g.r(c, 14, 9, 1, 2);
  if (o.k === 'mystic') { g.r(2, 8, 6, 5, 1); g.r(2, 8, 9, 2, 1); }
  if (o.k === 'jail') { g.r(1, 7, 8, 8, 1); g.r(2, 8, 9, 2, 4); g.r(2, 11, 9, 2, 4); g.r(2, 14, 9, 1, 4); g.r(0, 9, 11, 1, 1); g.r(0, 12, 11, 1, 1); }   // a heavy key with a big bit
};
D.relic = (g) => { g.r(2, 3, 2, 10, 2); g.r(2, 4, 4, 8, 3); g.r(2, 5, 7, 6, 2); g.r(2, 7, 9, 2, 3); g.r(2, 4, 12, 8, 2); g.r(1, 6, 4, 4, 2); g.r(0, 7, 5, 2, 1); g.r(2, 1, 4, 2, 2); g.r(2, 13, 4, 2, 2); };
D.dropmark = (g, o) => { const c = o.f ? 2 : 1; g.r(c, 7, 0, 2, 2); g.r(c, 5, 2, 6, 1); g.r(c, 3, 3, 10, 1); g.r(c, 1, 4, 14, 1); g.r(c, 0, 5, 16, 6); g.r(0, 2, 6, 12, 4); g.r(c, 1, 11, 14, 1); g.r(c, 3, 12, 10, 1); g.r(c, 5, 13, 6, 1); g.r(c, 7, 14, 2, 2); g.r(c, 7, 6, 2, 4); g.r(c, 5, 7, 6, 2); };

// weapon icons (also used in HUD)
D.wicon = (g, o) => {
  const w = o.w;
  const line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) g.p(c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)); };
  if (w === 'sword') { line(3, 12, 12, 3, 2); line(4, 12, 13, 3, 2); line(2, 9, 6, 13, 1); line(1, 14, 4, 11, 1); }
  else if (w === 'dagger') { line(5, 11, 11, 5, 2); line(6, 11, 12, 5, 2); line(3, 9, 7, 13, 1); line(3, 13, 5, 11, 1); }
  else if (w === 'axe') { line(3, 13, 11, 5, 1); line(4, 13, 12, 5, 1); g.r(2, 8, 2, 5, 5); g.r(2, 6, 4, 3, 3); g.r(0, 10, 4, 1, 1); }
  else if (w === 'bow') { for (let y = 2; y < 14; y++) { const x = 4 + Math.round(5 * Math.sin((y - 2) / 11 * Math.PI)); g.p(2, x, y); g.p(2, x + 1, y); } g.r(1, 4, 2, 1, 12); g.r(2, 3, 8, 9, 1); g.p(2, 12, 7); g.p(2, 12, 9); }
  else if (w === 'crossbow') { g.r(2, 2, 4, 12, 2); g.r(2, 2, 4, 2, 4); g.r(2, 12, 4, 2, 4); g.r(1, 7, 4, 2, 10); g.r(2, 7, 2, 2, 3); g.r(1, 4, 6, 8, 1); }
  else { // staffs and orb
    if (w !== 'orb') { line(4, 14, 11, 5, 1); line(5, 14, 12, 5, 1); }
    if (w === 'lightning') { g.r(2, 10, 0, 2, 2); g.r(2, 9, 2, 2, 2); g.r(2, 11, 4, 2, 1); g.r(2, 8, 1, 1, 3); g.r(2, 12, 3, 2, 2); }
    else if (w === 'fire') { g.r(2, 10, 1, 3, 4); g.r(1, 9, 3, 5, 2); g.r(2, 11, 0, 1, 1); g.r(0, 11, 3, 1, 2); }
    else if (w === 'ice') { g.r(2, 11, 0, 2, 6); g.r(2, 9, 2, 6, 2); g.r(1, 11, 2, 2, 2); }
    else if (w === 'orb') { g.r(2, 5, 3, 6, 10); g.r(2, 3, 5, 10, 6); g.r(1, 5, 5, 6, 6); g.r(2, 6, 5, 2, 2); }
  }
};
D.heartH = (g, o) => {
  const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < 7; i++) {
    if (rows[j][i] === '.') continue; const full = o.s === 2 || (o.s === 1 && i < 3.5);
    g.p(full ? 2 : 1, i, j + 1); if (!full) { if ((i + j) % 2 === 0) g.p(0, i, j + 1); }
  }
};

// ---------- warriors ----------
D.warrior = (g, o) => {
  const d = o.dir, f = o.frame, cls = o.cls, cs = o.cos;
  // legs
  if (d === 1) { g.r(1, 6, 13, 2, 3 - f); g.r(1, 8, 13, 2, 2 + f); g.r(2, 6, 15 - f, 2, 1); g.r(2, 8, 14 + f, 2, 1); }
  else { g.r(1, 5, 13, 2, 3 - f); g.r(1, 9, 13, 2, 2 + f); g.r(2, 5, 15 - f, 2, 1); g.r(2, 9, 14 + f, 2, 1); }
  // body & arms
  if (d === 1) { g.r(1, 5, 8, 6, 5); g.r(2, 5, 11, 6, 1); g.r(2, 7, 8, 3, 3); }
  else { g.r(1, 4, 8, 8, 5); g.r(2, 4, 11, 8, 1); g.r(2, 2, 8, 2, 4); g.r(2, 12, 8, 2, 4); if (d === 2) g.r(2, 7, 11, 2, 1); }
  // head
  if (d === 1) { g.r(2, 5, 3, 6, 5); g.p(0, 9, 5); g.p(0, 9, 6); } else { g.r(2, 5, 3, 6, 5); if (d === 2) { g.p(0, 6, 5); g.p(0, 9, 5); g.p(0, 7, 7); g.p(0, 8, 7); } else { g.r(1, 5, 3, 6, 3); } }
  // class headgear
  const back = d === 0;
  if (cls === 0) { // knight: helm + plume
    g.r(2, 4, 2, 8, 4); g.r(1, 4, 2, 8, 1); if (d === 2) { g.r(0, 5, 4, 6, 1); g.p(2, 7, 4); g.p(2, 8, 4); } if (d === 1) { g.r(0, 8, 4, 3, 1); } g.r(1, 7, 0, 2, 2); g.r(2, 4, 6, 1, 2); g.r(2, 11, 6, 1, 2);
  } else if (cls === 1) { // ranger: hood
    g.r(1, 4, 2, 8, 4); g.r(1, 4, 6, 1, 3); g.r(1, 11, 6, 1, 3); g.p(2, 11, 1); g.p(2, 12, 0); if (d === 2) { g.r(2, 6, 5, 4, 2); g.p(0, 6, 5); g.p(0, 9, 5); } if (d === 1) { g.r(2, 8, 5, 3, 2); g.p(0, 9, 5); }
  } else if (cls === 2) { // wizard: pointed hat + beard
    g.r(1, 3, 3, 10, 1); g.r(1, 5, 1, 6, 2); g.r(1, 7, 0, 3, 1); g.r(2, 5, 2, 6, 1); if (d === 2) { g.r(2, 6, 8, 4, 2); g.r(2, 7, 10, 2, 1); } if (d === 1) { g.r(2, 8, 8, 2, 2); }
  } else if (cls >= 4) { drawGear(g, d, cls);
  } else { // rogue: bandana + mask
    g.r(1, 4, 3, 8, 2); g.r(1, 12, 4, 2, 1); g.p(1, 13, 5); if (d === 2) { g.r(1, 5, 6, 6, 2); g.p(2, 6, 5); g.p(2, 9, 5); } if (d === 1) { g.r(1, 8, 6, 3, 2); }
  }
  // costumes (distinct silhouettes)
  if (cs === 1) { g.r(2, 2, 7, 3, 2); g.r(2, 11, 7, 3, 2); if (d === 1) g.r(2, 9, 7, 3, 2); }
  else if (cs === 2) { if (back) { g.r(1, 3, 8, 10, 6); g.r(2, 3, 13, 10, 1); } else { g.r(1, 3, 8, 1, 5); g.r(1, 12, 8, 1, 5); g.r(2, 3, 12, 1, 1); g.r(2, 12, 12, 1, 1); } }
  else if (cs === 3) { g.p(2, 3, 1); g.p(2, 12, 1); g.p(2, 2, 0); g.p(2, 13, 0); g.p(2, 3, 2); g.p(2, 12, 2); g.r(2, 7, 12, 2, 1); }
};
D.shield = (g, o) => { // drawn in front of warrior while blocking: o.dir
  if (o.dir === 1 || o.dir === 3) { g.r(2, 6, 3, 3, 10); g.r(1, 7, 4, 1, 8); g.r(0, 6, 3, 1, 1); } else { g.r(2, 3, 6, 10, 3); g.r(1, 4, 7, 8, 1); }
};

// ---------- monsters ----------
D.walker = (g, o) => {
  const f = o.f;
  g.r(2, 5, 2, 6, 5); g.p(0, 6, 4); g.p(0, 9, 4); g.r(0, 6, 6, 4, 1); g.p(2, 7, 6); g.p(2, 9, 6);
  g.r(1, 5, 8, 6, 4); g.r(0, 6, 9, 4, 1); g.r(0, 6, 11, 4, 1);
  g.r(2, 3, 8, 2, 4 + f); g.r(2, 11, 8, 2, 4 + (1 - f));
  g.r(2, 5, 12, 2, 3 - f); g.r(2, 9, 12, 2, 2 + f);
};
D.flyer = (g, o) => {
  g.r(1, 6, 5, 4, 5); g.r(1, 6, 3, 4, 3); g.p(1, 6, 2); g.p(1, 9, 2); g.p(2, 7, 4); g.p(2, 8, 4); g.r(2, 7, 9, 2, 3);
  if (o.f) { g.r(2, 1, 2, 5, 4); g.r(2, 10, 2, 5, 4); g.r(1, 0, 4, 2, 2); g.r(1, 14, 4, 2, 2); g.r(0, 3, 4, 2, 1); g.r(0, 11, 4, 2, 1); }
  else { g.r(2, 1, 6, 5, 4); g.r(2, 10, 6, 5, 4); g.r(1, 0, 8, 2, 2); g.r(1, 14, 8, 2, 2); g.r(0, 3, 8, 2, 1); g.r(0, 11, 8, 2, 1); }
};
D.brute = (g, o) => {
  const f = o.f;
  g.r(1, 2, 5, 12, 8); g.r(2, 4, 1, 8, 5); g.p(2, 3, 0); g.p(2, 12, 0); g.p(2, 4, 0); g.p(2, 11, 0); g.p(0, 5, 3); g.p(0, 10, 3); g.r(0, 6, 5, 4, 1);
  g.r(2, 0, 6, 3, 6 + f); g.r(2, 13, 6, 3, 6 + (1 - f)); g.r(0, 5, 8, 6, 1); g.r(0, 5, 10, 6, 1);
  g.r(2, 4, 13, 3, 3 - f); g.r(2, 9, 13, 3, 2 + f);
};
D.caster = (g, o) => {
  g.r(1, 4, 1, 8, 5); g.r(0, 5, 3, 6, 3); g.r(2, 6, 4, 1, 1); g.r(2, 9, 4, 1, 1);
  g.r(1, 3, 6, 10, 3); g.r(1, 2, 9, 12, 5); g.r(2, 2, 14, 12, 1); g.r(2, 4, 9, 8, 1);
  g.r(2, 14, 2, 1, 12); if (o.f) g.r(2, 13, 0, 3, 3); else g.r(2, 14, 1, 1, 1);
};
D.crown = (g) => { g.r(2, 4, 0, 8, 1); g.p(2, 4, 0); };

// ---------- drawing helpers ----------
function blit(ctx, c, x, y, flip, scale) {
  const s = scale || 1, sz = 16 * s;
  if (flip) { ctx.save(); ctx.translate(Math.round(x) + sz, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, sz, sz); ctx.restore(); }
  else ctx.drawImage(c, Math.round(x), Math.round(y), sz, sz);
}
