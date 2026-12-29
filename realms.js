'use strict';
// ===== Every world breaks its own curse: its own seals, its own gate and its own trouble during the escape. The rules are the same in all. =====
// Small marks that rise, burst out of or circle a seal, and that fill the ground during an escape (3 colours, no smoothing).
const GLYPH = {
  flame: '..2..|.22..|.222.|22122|.212.', ghost: '.222.|20202|22222|22222|2.2.2', root: '2...2|22.2.|.222.|..22.|.2..2', shard: '..2|.22|22.|2..', bone: '22.22|.222.|22.22', ankh: '.222.|.2.2.|..2..|22222|..2..|..2..',
  gear: '.2.2.|22222|.2.2.|22222|.2.2.', ember: '.2.|222|.2.', bubble: '.22.|2..2|2..2|.22.', bat: '2...2|22222|.2.2.', drop: '.2.|222|222', rune: '..2..|.2.2.|2.2.2|.2.2.|..2..|..2..', sword: '..2..|..2..|..2..|.222.|..1..', web: '2..2..2|.2.2.2.|..222..|2222222|..222..|.2.2.2.|2..2..2',
  ray: '..2..|2.2.2|.222.|2.2.2|..2..', toy: '.2.2.|22222|20202|22222|.202.', warp: '2222.|....2|.22.2|.2..2|..22.', rock: '.222.|22212|22112|.111.', wave: '.22..|2..2.|....2', spike: '..2..|..2..|.221.|.221.|22211', wind: '222..|...2.|222..', sand: '2..2.|..2..|.2..2', cart: '22222|21112|22222|.2.2.', bars: '2.2.2|22222|2.2.2|22222|2.2.2'
};
const glyphs = {};
function glyph(name, x, y, s, a, b) {   // a: bright colour, b: middle colour
  const g = glyphs[name] || (glyphs[name] = GLYPH[name].split('|')); x = Math.round(x - g[0].length * s / 2); y = Math.round(y - g.length * s / 2);
  for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) { const c = g[j][i]; if (c !== '.') rectF(c === '2' ? a : c === '1' ? b : G.pal[0], x + i * s, y + j * s, s, s); }
}
// art: the left half of a 16 by 16 emblem, mirrored. fx: what breaks loose when the seal does [mark, movement].
// ev: the two troubles of the escape. gate: the frame it is built as.
const REALMS = [
  { seal: 'DEMON ALTAR', gate: 'horns', fx: ['flame', 'rise'], cry: 'FIRE VENTS ERUPT!', ev: [{ k: 'burst', look: 'flame', s: 'boom' }, { k: 'volley', look: 'flame', shot: 'ball', s: 'fire' }],
    art: '..2.....|.22.....|.22.....|.222..22|.2222222|..222222|..200222|..210022|..222222|...22202|...22222|...20202|....2222|...11111|..111111|.1111111' },
  { seal: 'CRYSTAL MONOLITH', gate: 'crystal', fx: ['shard', 'out'], cry: 'ICE BREAKS THROUGH THE FLOOR!', ev: [{ k: 'burst', look: 'shard', s: 'ice', st: 'chill' }, { k: 'slow', look: 'shard', s: 'ice' }],
    art: '.......2|......22|......21|.....221|.....211|.2...211|222..211|2122.211|21122211|.2112211|.2111211|..211211|..211211|...21211|...22222|..111111' },
  { seal: 'DRUID STONE', gate: 'tree', fx: ['root', 'out'], cry: 'THE ROOTS CLOSE IN!', ev: [{ k: 'block', look: 'root', s: 'gate' }, { k: 'rise', look: 'root', id: ['wolf', 'spider'], s: 'monster_spawn' }],
    art: '....2222|...21111|..211111|..211112|..211122|..211211|..211211|..211221|..211112|..211112|..211111|..211122|..211111|.2211111|22.21111|.1111111' },
  { seal: 'SKULL OBELISK', gate: 'tomb', fx: ['ghost', 'rise'], cry: 'THE DEAD CLIMB OUT!', ev: [{ k: 'rise', look: 'ghost', id: ['skeleton', 'ghost'], s: 'monster_spawn' }, { k: 'burst', look: 'bone', s: 'spike' }],
    art: '....2222|..222222|.2222222|.2222222|.2000222|.2000022|.2000022|.2200220|..222220|...22222|...20202|...20202|....2222|...11111|..111111|.1111111' },
  { seal: 'SKULL AND CROSSBONES', gate: 'tunnel', fx: ['bone', 'out'], cry: 'CANNONS OPEN FIRE!', ev: [{ k: 'volley', look: 'ember', shot: 'cannon', s: 'cannon', n: 2 }, { k: 'push', look: 'wave', s: 'rush' }],
    art: '......11|....1111|..111111|.1111211|11111111|...22222|...20022|...20022|...22220|22..2222|222.2020|.222.222|...222..|....2222|..222..2|222.....' },
  { seal: 'GOLDEN SCARAB', gate: 'sarcophagus', fx: ['ankh', 'spin'], cry: 'THE SARCOPHAGI OPEN!', ev: [{ k: 'rise', look: 'ankh', id: ['mummy'], s: 'monster_spawn' }, { k: 'slow', look: 'sand', s: 'rush' }],
    art: '.....22.|......22|..2..222|...22212|..222122|2.221122|.2222222|..211112|22211112|..211112|.2211112|2.211112|...21112|..2.2222|.2....22|........' },
  { seal: 'IRON GEAR', gate: 'lift', fx: ['gear', 'out'], cry: 'RUNAWAY MINE CARTS!', ev: [{ k: 'volley', look: 'cart', shot: 'cart', s: 'gate', slow: 1 }, { k: 'block', look: 'rock', s: 'collapse' }],
    art: '......22|......22|..22.222|..222222|...22111|...21111|..221100|22221000|22221000|..221100|...21111|...22111|..222222|..22.222|......22|......22' },
  { seal: 'DRAGON EGG', gate: 'dragon', fx: ['ember', 'rise'], cry: 'THE LAIR CATCHES FIRE!', ev: [{ k: 'pool', look: 'flame', s: 'fire' }, { k: 'burst', look: 'flame', s: 'boom' }],
    art: '......22|.....222|....2221|....2212|...22122|...21222|..222221|..222212|..221122|..212222|..222221|...22212|.1.22222|.11.2222|.1111111|..111111' },
  { seal: 'SERPENT IDOL', gate: 'sunken', fx: ['bubble', 'rise'], cry: 'POISON FLOODS THE MARSH!', ev: [{ k: 'pool', look: 'bubble', s: 'poison', st: 'poison' }, { k: 'rise', look: 'bubble', id: ['snake', 'blob'], s: 'monster_spawn' }],
    art: '......22|.....222|.....202|..2.2222|.222.222|.2221.22|.22211.2|.2221122|..221122|..222112|...22122|....2212|.....222|..222222|.2221111|.2222222' },
  { seal: 'STONE GARGOYLE', gate: 'castle', fx: ['bat', 'rise'], cry: 'THE CASTLE WAKES!', ev: [{ k: 'rise', look: 'bat', id: ['bat', 'bat', 'vampire'], s: 'monster_spawn' }, { k: 'block', look: 'bars', s: 'gate' }],
    art: '2.......|22...2..|222..22.|2222.222|21222222|2112.200|2111.222|2.112.20|..1.2222|....2122|....2112|....2212|...22222|...2.2.2|..111111|.1111111' },
  { seal: 'GIANT PEARL', gate: 'coral', fx: ['bubble', 'out'], cry: 'THE SEA BREAKS IN!', ev: [{ k: 'push', look: 'wave', s: 'rush' }, { k: 'burst', look: 'drop', s: 'pit' }],
    art: '....2.22|..22.212|.221.212|.2212212|22212212|21221111|.2211000|.2210022|..110222|....0222|22..0022|22222222|.2212212|..221221|...22222|....1111' },
  { seal: 'LIVING SPELLBOOK', gate: 'portal', fx: ['rune', 'spin'], cry: 'THE SPELLS BREAK LOOSE!', ev: [{ k: 'volley', look: 'rune', shot: 'bolt', s: 'zap', n: 2 }, { k: 'rise', look: 'rune', id: ['imp', 'gremlin'], s: 'monster_spawn' }],
    art: '......2.|...2....|......2.|........|222222..|21111122|21222112|21111112|21222112|21111112|21222112|21111112|22222112|.1112222|...11111|........' },
  { seal: 'WAR HELM', gate: 'portcullis', fx: ['sword', 'spin'], cry: 'ARCHERS ON THE WALLS!', ev: [{ k: 'volley', look: 'sword', shot: 'arrow', s: 'shoot', n: 3 }, { k: 'burst', look: 'spike', s: 'spike' }],
    art: '......22|......12|....2222|...22212|..222212|..222212|..222222|..200002|..200002|..222222|..220202|..220202|...20202|...22222|.1111111|11111111' },
  { seal: 'BROOD IDOL', gate: 'web', fx: ['web', 'out'], cry: 'THE EGGS ARE HATCHING!', ev: [{ k: 'rise', look: 'web', id: ['spider', 'spider', 'scorpion'], s: 'monster_spawn' }, { k: 'slow', look: 'web', s: 'rush' }],
    art: '........|2.......|2..2....|.2.2..22|.2..2222|..222222|....2222|.2222202|2..22222|2.2.2111|..2.2112|.2.22111|.2..2222|2....222|......11|..111111' },
  { seal: 'SUN DISC', gate: 'golden', fx: ['ray', 'spin'], cry: 'THE HEAVENS JUDGE YOU!', ev: [{ k: 'sweep', look: 'ray', s: 'zap' }, { k: 'push', look: 'wind', s: 'rush' }],
    art: '.......2|.2.....2|..2..2.2|...2....|.....222|..2.2222|....2211|222.2110|222.2110|....2211|..2.2222|.....222|...2....|..2..2.2|.2.....2|.......2' },
  { seal: 'JESTER MASK', gate: 'tent', fx: ['toy', 'out'], cry: 'THE SHOW BEGINS!', ev: [{ k: 'burst', look: 'toy', s: 'secret' }, { k: 'rise', look: 'toy', id: ['gremlin', 'imp'], s: 'monster_spawn' }],
    art: '..2.....|.222....|..211..2|..2111.2|...21122|...22112|...22222|..222222|..200222|..220222|..222222|..202222|..220000|...22002|....2222|......22' },
  { seal: 'FORBIDDEN EYE', gate: 'rift', fx: ['warp', 'spin'], cry: 'THE VOID TEARS OPEN!', ev: [{ k: 'rise', look: 'warp', id: ['ghost', 'warlock'], s: 'monster_spawn' }, { k: 'push', look: 'warp', s: 'zap' }],
    art: '........|.......1|..1....1|...1....|.....222|...22222|..222001|.2220011|22220010|.2220011|..222001|...22222|.....222|...1....|..1....1|.......1' }
];
// s: 0 asleep (a dark outline of itself), 1 waiting for the key, 2 broken
D.emblem = (g, o) => {
  REALMS[o.w].art.split('|').forEach((row, y) => { for (let x = 0; x < 8; x++) { const c = row[x]; if (c === '.') continue; const v = o.s === 0 ? (c === '2' ? 1 : 0) : +c; g.p(v, x, y); g.p(v, 15 - x, y); } });
  if (o.s === 2) { const [a, b] = [[1, 2], [13, 1], [14, 11], [2, 12]][o.f || 0]; g.r(2, a, b - 1, 1, 3); g.r(2, a - 1, b, 3, 1); }   // a glint that walks around it
};
// ---------- gates: 24 by 28, one frame for each world. The door opens for whoever carries the key ----------
const GATES = {
  horns(m, r) { m(2, 3, 9, 4, 19); m(1, 4, 11, 1, 17); m(2, 5, 6, 7, 4); m(2, 2, 0, 2, 7); m(2, 3, 5, 4, 3); m(0, 8, 7, 3, 2); m(2, 8, 10, 1, 3); m(2, 10, 10, 1, 2); },
  crystal(m) { m(2, 3, 12, 4, 16); m(1, 4, 13, 2, 15); m(2, 5, 8, 4, 5); m(2, 8, 4, 4, 5); m(2, 10, 0, 2, 5); m(1, 10, 3, 1, 5); m(2, 0, 18, 3, 10); m(1, 1, 20, 1, 8); },
  tree(m) { m(1, 2, 8, 5, 20); m(2, 2, 8, 1, 20); m(2, 5, 12, 1, 16); m(1, 4, 5, 8, 5); m(2, 0, 2, 6, 4); m(2, 5, 0, 7, 4); m(1, 2, 3, 2, 2); m(1, 8, 1, 2, 2); m(2, 0, 25, 3, 3); },
  tomb(m) { m(2, 2, 11, 5, 17); m(1, 4, 13, 1, 13); m(2, 1, 9, 11, 3); m(2, 4, 7, 8, 2); m(2, 8, 5, 4, 2); m(2, 11, 0, 1, 5); m(2, 9, 1, 2, 2); m(1, 0, 26, 7, 2); },
  tunnel(m) { m(1, 1, 8, 5, 20); m(2, 2, 11, 4, 2); m(2, 2, 17, 4, 2); m(2, 2, 23, 4, 2); m(1, 3, 5, 9, 5); m(2, 5, 6, 3, 2); m(2, 10, 6, 2, 2); m(2, 9, 0, 3, 4); m(0, 10, 1, 1, 2); },
  sarcophagus(m) { m(2, 4, 3, 3, 25); m(2, 6, 0, 6, 4); m(1, 5, 5, 1, 22); m(2, 2, 5, 3, 10); m(1, 3, 6, 1, 8); m(0, 8, 2, 2, 1); m(2, 11, 4, 1, 4); m(2, 6, 6, 3, 2); },
  lift(m) { m(1, 2, 3, 3, 25); m(2, 2, 3, 1, 25); m(2, 1, 1, 11, 3); m(2, 9, 4, 1, 5); m(1, 5, 9, 7, 2); for (let i = 0; i < 4; i++) m(2, 4 + i % 2, 6 + i * 6, 2, 3); m(2, 10, 0, 2, 3); m(1, 0, 26, 12, 2); },
  dragon(m) { m(2, 2, 8, 5, 20); m(1, 3, 10, 2, 16); m(2, 3, 4, 9, 6); m(0, 6, 5, 3, 2); m(2, 1, 1, 2, 6); m(1, 9, 2, 3, 2); m(2, 7, 10, 2, 4); m(2, 10, 10, 1, 3); m(2, 7, 24, 2, 4); },
  sunken(m) { m(2, 3, 10, 4, 18); m(1, 4, 12, 1, 12); m(2, 1, 7, 11, 3); m(1, 3, 5, 9, 2); m(2, 6, 3, 6, 2); m(2, 9, 1, 3, 2); m(1, 0, 24, 3, 4); m(1, 1, 14, 1, 5); m(2, 0, 27, 12, 1); },
  castle(m) { m(1, 1, 6, 6, 22); m(2, 1, 6, 1, 22); m(2, 6, 10, 1, 18); m(2, 0, 2, 3, 5); m(2, 5, 4, 3, 4); m(2, 10, 4, 2, 4); m(1, 7, 7, 5, 3); m(0, 3, 11, 2, 4); m(2, 3, 18, 2, 2); },
  coral(m) { m(2, 3, 9, 3, 19); m(2, 5, 6, 4, 4); m(2, 8, 4, 4, 4); m(1, 4, 11, 1, 14); m(2, 0, 11, 3, 2); m(2, 0, 7, 1, 5); m(2, 1, 18, 2, 2); m(2, 6, 1, 2, 5); m(2, 11, 0, 1, 4); m(1, 9, 5, 2, 1); },
  portal(m) { m(2, 4, 10, 2, 13); m(2, 5, 7, 3, 3); m(2, 7, 5, 5, 2); m(2, 5, 22, 3, 4); m(2, 7, 25, 5, 2); m(1, 1, 13, 2, 3); m(1, 2, 5, 2, 2); m(2, 11, 1, 1, 2); m(1, 2, 22, 2, 2); },
  portcullis(m) { m(2, 1, 5, 5, 23); m(1, 2, 8, 3, 2); m(1, 2, 13, 3, 2); m(1, 2, 18, 3, 2); m(1, 2, 23, 3, 2); m(2, 6, 5, 6, 5); m(2, 1, 1, 3, 4); m(2, 6, 1, 3, 4); m(2, 11, 1, 1, 4); m(1, 7, 7, 5, 1); },
  web(m) { m(1, 2, 7, 4, 21); m(1, 5, 4, 7, 5); m(2, 5, 9, 1, 19); m(2, 6, 9, 3, 1); m(2, 8, 10, 1, 4); m(2, 0, 3, 3, 1); m(2, 2, 4, 2, 3); m(2, 11, 0, 1, 5); m(2, 6, 14, 2, 1); m(2, 0, 16, 5, 1); },
  golden(m) { m(2, 2, 9, 4, 19); m(1, 3, 10, 1, 18); m(2, 1, 7, 11, 3); m(1, 1, 26, 6, 2); m(2, 9, 1, 3, 5); m(0, 11, 3, 1, 1); m(2, 6, 3, 2, 1); m(2, 7, 0, 1, 1); m(2, 4, 5, 3, 1); },
  tent(m) { m(2, 0, 14, 6, 14); m(1, 2, 14, 2, 14); m(2, 3, 9, 4, 6); m(2, 6, 5, 4, 6); m(1, 8, 6, 2, 4); m(2, 9, 2, 3, 6); m(1, 11, 0, 1, 3); m(2, 0, 12, 3, 2); },
  rift(m) { m(2, 6, 8, 1, 18); m(2, 4, 12, 2, 8); m(2, 8, 4, 1, 6); m(2, 10, 0, 1, 6); m(1, 2, 10, 1, 9); m(1, 1, 3, 2, 2); m(1, 5, 1, 1, 2); m(2, 8, 25, 4, 2); m(1, 3, 23, 1, 3); }
};
const gateCache = new Map();
function gateSprite(w, pal, open) {
  const k = w + '|' + open + '|' + pal.join(); let s = gateCache.get(k); if (s) return s; if (gateCache.size > 80) gateCache.clear();
  s = document.createElement('canvas'); s.width = 24; s.height = 28; const q = s.getContext('2d'), r = (c, x, y, a, b) => { q.fillStyle = pal[c]; q.fillRect(x, y, a, b); }, m = (c, x, y, a, b) => { r(c, x, y, a, b); r(c, 24 - x - a, y, a, b); };
  r(0, 5, 7, 14, 21); if (open) for (let i = 0; i < 9; i++) r(i % 3 === 2 ? 1 : 2, 7, 10 + i * 2, 10, i < 3 ? 1 : 2); else { for (let i = 7; i < 17; i += 3) r(1, i, 9, 1, 19); r(1, 6, 15, 12, 1); r(1, 6, 22, 12, 1); r(2, 10, 16, 4, 4); r(0, 11, 17, 2, 2); }
  GATES[REALMS[w].gate](m, r); gateCache.set(k, s); return s;
}
// ---------- the escape: two kinds of trouble for each world, always announced on the ground first, never a closed road ----------
const OMEN = { first: 4, gap: 6, warn: 1.1, burst: .45, pool: 9, slow: 10, block: 7, push: 2.4, near: 2, crowd: 22, detour: 16 };
const Realms = {
  of: () => REALMS[G.worldIdx] || REALMS[0],
  begin() { const S = G.seals; S.omens = []; S.nOmen = 0; G.omenT = OMEN.first; G.omenCry = 3; },
  gateNear: (x, y, n) => { const E = G.seals.exit; return Math.abs(x - E.x) + Math.abs(y - E.y) <= (n === undefined ? OMEN.near : n); },
  floor: (x, y) => tileAt(x, y) === T.FLOOR && !Realms.gateNear(x, y),
  busy: (x, y) => G.seals.omens.some(o => o.tiles.some(t => t[0] === x && t[1] === y)),
  // everything outside the trouble stays connected to the gate, and everyone alive must keep a road to the gate that is not blocked, burning or sticky, and not much longer than the straight one
  road(add, bare) {
    const E = G.seals.exit, bad = new Set(add.map(t => idx(t[0], t[1]))); for (const o of G.seals.omens) if (o.k === 'pool' || o.k === 'slow' || o.k === 'block') for (const t of o.tiles) bad.add(idx(t[0], t[1]));
    const open = (x, y) => { const t = tileAt(x, y); return !solidT(x, y) || t === T.CRATE || t === T.BARREL || t === T.GATEC; }, A = bfs(E.x, E.y, open), B = bfs(E.x, E.y, (x, y) => open(x, y) && !bad.has(idx(x, y))), it = Seals.loose(), who = (bare ? [] : G.players.filter(p => p.alive && !p.escaped)).map(p => [tx(p), ty(p)]); if (it) who.push([Math.floor(it.x / TS), Math.floor(it.y / TS)]);
    for (let i = 0; i < A.dist.length; i++) if (A.dist[i] >= 0 && B.dist[i] < 0 && !bad.has(i)) return false;   // no corner of the maze is ever cut off
    return who.every(([x, y]) => { const a = A.dist[idx(x, y)]; if (a < 0) return true; let b = 1e9; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = B.dist[idx(x + i, y + j)]; if (d >= 0) b = Math.min(b, d); } return b <= a + OMEN.detour; });
  },
  // the tiles between someone and the gate, nearest first
  ahead(p) { const E = G.seals.exit, B = bfs(E.x, E.y, (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT), out = []; let c = idx(tx(p), ty(p)); if (B.dist[c] < 0) return out; while (c >= 0 && out.length < 14) { out.push([c % MW, (c / MW) | 0]); c = B.par[c]; } return out; },
  blob(x, y, n) { const out = [], seen = new Set([idx(x, y)]), q = [[x, y]]; while (q.length && out.length < n) { const [a, b] = q.shift(); if (!Realms.floor(a, b)) continue; out.push([a, b]); for (const d of mrand.shuffle([0, 1, 2, 3])) { const i = a + DX[d], j = b + DY[d]; if (!seen.has(idx(i, j))) { seen.add(idx(i, j)); q.push([i, j]); } } } return out; },
  put(o) { G.seals.omens.push(Object.assign({ on: false, t: OMEN.warn }, o)); return true; },
  // a straight corridor through a tile: where it starts, and every tile a shot would cross
  lane(x, y, d) { let a = x, b = y, n = 0; while (n++ < 8 && !solidT(a - DX[d], b - DY[d])) { a -= DX[d]; b -= DY[d]; } const out = []; while (!solidT(a, b) && out.length < 13) { out.push([a, b]); a += DX[d]; b += DY[d]; } return out.length >= 4 && !out.some(t => Realms.gateNear(t[0], t[1], 1)) ? out : null; },
  make(ev, p) {
    const P = Realms.ahead(p), spot = (a, b) => { const L = P.slice(a, b + 1).filter(t => Realms.floor(t[0], t[1]) && !Realms.busy(t[0], t[1])); return L.length ? mrand.pick(L) : null; };
    if (ev.k === 'burst') { const s = spot(2, 5); return !!s && Realms.put({ k: 'burst', tiles: Realms.blob(s[0], s[1], 7) }); }
    if (ev.k === 'sweep') { const L = P.slice(1, 13).filter(t => Realms.floor(t[0], t[1])); if (L.length < 3) return false; for (let i = 0; i < L.length; i += 3) Realms.put({ k: 'burst', tiles: L.slice(i, i + 3), t: OMEN.warn + i * .13 }); return true; }
    if (ev.k === 'volley' || ev.k === 'push') {
      const at = spot(0, 4); if (!at) return false; const i = P.findIndex(t => t[0] === at[0] && t[1] === at[1]), nx = P[i + 1] || P[i - 1]; if (!nx) return false; let d = [0, 1, 2, 3].find(k => at[0] + DX[k] === nx[0] && at[1] + DY[k] === nx[1]); if (P[i + 1]) d = (d + 2) % 4;   // it comes from where you are going
      const L = Realms.lane(at[0], at[1], d) || Realms.lane(at[0], at[1], (d + 1) % 4) || Realms.lane(at[0], at[1], (d + 3) % 4); if (!L) return false; const e = L[1], dir = [0, 1, 2, 3].find(k => L[0][0] + DX[k] === e[0] && L[0][1] + DY[k] === e[1]);
      return Realms.put({ k: ev.k, tiles: L, dir });
    }
    if (ev.k === 'rise') {
      if (G.enemies.length >= OMEN.crowd) return false; const n = 2 + (Seals.depth() >= 5 ? 1 : 0), L = mrand.shuffle(dropPool(false).filter(([x, y]) => { const d = Math.abs(x - tx(p)) + Math.abs(y - ty(p)); return d >= 4 && d <= 9 && Realms.floor(x, y) && G.players.every(q => !q.alive || q.escaped || Math.abs(x - tx(q)) + Math.abs(y - ty(q)) >= 4); })).slice(0, n);
      return L.length > 0 && Realms.put({ k: 'rise', tiles: L, t: OMEN.warn + .3 });
    }
    if (ev.k === 'pool' || ev.k === 'slow') { const s = spot(3, 8); if (!s) return false; const L = ev.k === 'slow' ? Realms.blob(s[0], s[1], 8) : [s]; while (L.length && !Realms.road(L)) L.pop(); return L.length > 0 && Realms.put({ k: ev.k, tiles: L }); }
    if (ev.k === 'block') { const L = []; for (const t of P.slice(3, 11)) if (L.length < 2 && Realms.clear(t[0], t[1]) && !Realms.busy(t[0], t[1]) && Realms.road(L.concat([t]))) L.push(t); return L.length > 0 && Realms.put({ k: 'block', tiles: L }); }
    return false;
  },
  clear(x, y) { return Realms.floor(x, y) && !G.items.some(i => i.type === 'key' && Math.floor(i.x / TS) === x && Math.floor(i.y / TS) === y) && !G.W.traps.some(t => t.x === x && t.y === y) && ![...G.players.filter(p => p.alive && !p.escaped), ...G.enemies, ...G.minions].some(e => Math.abs(e.x - (x * TS + 8)) < 17 && Math.abs(e.y - (y * TS + 8)) < 17 || e.ttx === x && e.tty === y); },
  strike(o, ev) {
    o.on = true; if (ev.s) sfx(ev.s);
    if (o.k === 'burst') { o.t = OMEN.burst; G.shake = Math.max(G.shake || 0, .12); }
    else if (o.k === 'push') o.t = OMEN.push; else if (o.k === 'slow') o.t = OMEN.slow; else if (o.k === 'pool') { o.t = OMEN.pool; o.grow = .6; }
    else if (o.k === 'volley') { o.shots = ev.n || 1; o.t = .01 + o.shots * .3; o.next = 0; }
    else if (o.k === 'rise') { o.t = .4; for (const [x, y] of o.tiles) { const e = spawnEnemy(mrand.pick(ev.id), x, y, false); if (e) { e.summoned = true; e.aware = true; e.st = 'move'; } } }
    else if (o.k === 'block') { o.tiles = o.tiles.filter(t => Realms.clear(t[0], t[1])); const keep = o.tiles; o.tiles = []; for (const t of keep) if (Realms.road([t])) { o.tiles.push(t); setTile(t[0], t[1], T.POST); } o.t = o.tiles.length ? OMEN.block : 0; G.seals.recheck = true; }
  },
  end(o) { if (o.k === 'block' && o.on) for (const [x, y] of o.tiles) { setTile(x, y, T.FLOOR); G.fx.push({ k: 'dust', x: x * TS + 8, y: y * TS + 8, t: .3 }); } G.seals.omens.splice(G.seals.omens.indexOf(o), 1); G.seals.recheck = true; },
  // trouble that was harmless beside other trouble can shut a corner in once that other one passes: then it passes too
  reopen() { const S = G.seals; S.recheck = false; for (const o of S.omens.slice()) { if (Realms.road([], true)) return; if (o.k === 'pool' || o.k === 'slow' || o.k === 'block') Realms.end(o); } S.recheck = false; },
  tick(dt) {
    const S = G.seals; if (!S.omens || G.over) return; const R = Realms.of(); if (G.omenCry > 0 && (G.omenCry -= dt) <= 0) announce(R.cry, 2.6);
    if ((G.omenT -= dt) <= 0) {
      G.omenT = OMEN.gap + (G.stage ? Math.max(0, 3.5 - Seals.depth() * .5) : 0); const live = G.players.filter(p => p.alive && !p.escaped && (!G.coop || p.team === 0)), c = Seals.carrier(), p = c && S.nOmen % 3 !== 2 ? c : live.length ? mrand.pick(live) : null;
      if (p) { const n = S.nOmen++ % 2, who = [p].concat(mrand.shuffle(live.filter(q => q !== p))); who.some(q => Realms.make(R.ev[n], q) || Realms.make(R.ev[1 - n], q)); }   // no room around one, at the gate itself for example: then around another
    }
    for (let i = S.omens.length - 1; i >= 0; i--) {
      const o = S.omens[i], ev = R.ev.find(e => e.k === o.k || e.k === 'sweep' && o.k === 'burst'); o.t -= dt;
      if (!o.on) { if (o.t <= 0) Realms.strike(o, ev); continue; }
      const inside = p => p.alive && !p.escaped && o.tiles.some(t => t[0] === tx(p) && t[1] === ty(p));
      if (o.k === 'burst') for (const [x, y] of o.tiles) entsInTile(x, y, e => { if (hurt(e, 1, x * TS + 8, y * TS + 8, null, 'spike') && ev.st && e.isPlayer) e.chill = Math.max(e.chill || 0, 1.5); });
      else if (o.k === 'pool') { for (const p of G.players) if (inside(p) && hurt(p, 1, 0, 0, null, 'fire') && ev.st) p.poison = Math.max(p.poison || 0, 2); o.grow -= dt; if (o.grow <= 0 && o.tiles.length < 10 && o.t > 1.5) { o.grow = .7; const L = []; for (const [x, y] of o.tiles) for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (Realms.floor(a, b) && !Realms.busy(a, b)) L.push([a, b]); } if (L.length) { const t = mrand.pick(L); if (Realms.road([t])) o.tiles.push(t); } } }
      else if (o.k === 'slow') { for (const p of G.players) if (inside(p) && !p.aw) p.slow = Math.max(p.slow, .25); }
      else if (o.k === 'push') { for (const p of G.players) if (inside(p) && !p.aw) moveEnt(p, DX[o.dir] * 44 * dt, DY[o.dir] * 44 * dt, 5); }
      else if (o.k === 'volley' && o.shots > 0 && (o.next -= dt) <= 0) { o.next = .28; o.shots--; const [x, y] = o.tiles[0], v = ev.slow ? 110 : 150; G.projs.push({ x: x * TS + 8, y: y * TS + 8, vx: DX[o.dir] * v, vy: DY[o.dir] * v, dmg: ev.slow ? 2 : 1, own: null, team: 'e', kind: ev.shot, rng: o.tiles.length * TS, brk: 0 }); if (o.shots) sfx(ev.s); }
      if (o.t <= 0) Realms.end(o);
    }
    if (S.recheck) Realms.reopen();
  },
  // computer warriors see the warnings too: 1 is wait or step off, 2 is walk around
  danger() { for (const o of G.seals.omens || []) { const v = o.k === 'burst' || o.k === 'volley' ? 1 : o.k === 'rise' || o.k === 'block' ? 0 : 2; if (v && (o.k !== 'burst' || o.on || o.t < .7)) for (const [x, y] of o.tiles) if (v === 1 || !G.haz[idx(x, y)]) G.haz[idx(x, y)] = v; } },

  // ---------- pictures ----------
  still: () => typeof calm === 'function' && calm(),
  ground() {
    const pal = G.pal, R = Realms.of(), on = Realms.still() ? 1 : Math.floor(G.time * 8) % 2;
    for (const o of G.seals.omens || []) {
      const ev = R.ev.find(e => e.k === o.k || e.k === 'sweep' && o.k === 'burst'); if (!ev) continue;
      o.tiles.forEach(([x, y], i) => {
        const X = x * TS, Y = y * TS;
        if (!o.on) { const c = pal[on ? 2 : 1]; for (const [a, b, w, h] of [[0, 0, 5, 1], [0, 0, 1, 5], [11, 0, 5, 1], [15, 0, 1, 5], [0, 15, 5, 1], [0, 11, 1, 5], [11, 15, 5, 1], [15, 11, 1, 5]]) rectF(c, X + a, Y + b, w, h); if (o.k === 'volley' || o.k === 'push') Realms.arrow(X + 8, Y + 8, o.dir, c); else glyph(ev.look, X + 8, Y + 8, 1, pal[1], pal[1]); return; }
        if (o.k === 'burst') { rectF(pal[1], X + 1, Y + 12, 14, 3); glyph(ev.look, X + 8, Y + 6 - (i + Math.floor(G.time * 12)) % 2, 2, pal[2], pal[1]); }
        else if (o.k === 'pool') { if (o.t < 1.5 && on) return; rectF(pal[1], X, Y, TS, TS); const f = (Math.floor(G.time * 5) + i * 3) % 4; glyph(ev.look, X + 5 + i % 3 * 3, Y + 10 - f, 1, pal[2], pal[0]); rectF(pal[0], X + (i * 5 + 3) % 12, Y + (i * 7 + 2) % 13, 3, 1); }
        else if (o.k === 'slow') { if (o.t < 1.5 && on) return; glyph(ev.look, X + 8, Y + 8, 2, pal[1], pal[0]); rectF(pal[2], X + (i * 5) % 13, Y + (i * 7) % 13, 2, 1); rectF(pal[2], X + (i * 3 + 8) % 14, Y + (i * 5 + 6) % 14, 1, 2); }
        else if (o.k === 'push') { const k = (G.time * 44 + i * 5) % 16 - 8; glyph(ev.look, X + 8 + DX[o.dir] * k, Y + 8 + DY[o.dir] * k, 2, pal[i % 2 ? 2 : 1], pal[1]); Realms.arrow(X + 8, Y + 8, o.dir, pal[2]); }
        else if (o.k === 'block') { rectF(pal[0], X, Y, TS, TS); glyph(ev.look, X + 8, Y + 8, 3, o.t < 1.5 && on ? pal[1] : pal[2], pal[1]); }
      });
    }
  },
  arrow(x, y, d, c) { for (let k = 0; k < 4; k++) { const w = 7 - k * 2; if (DX[d]) rectF(c, x + DX[d] * (k - 1), y - (w >> 1), 1, w); else rectF(c, x - (w >> 1), y + DY[d] * (k - 1), w, 1); } },
  gate(x, y, open) { ctx.drawImage(gateSprite(G.worldIdx, G.pal, open), x * TS - 4, y * TS - 13); },
  // the emblem stands on the same keyhole stone in every world, so a seal is always known for what it is
  emblem(i, x, y) { const q = G.seals.pillars[i], s = q.on ? 2 : G.seals.act > 1 ? 1 : 0, bob = q.on && !Realms.still() ? Math.round(Math.sin(G.time * 3 + i) * 1.4) - 1 : 0; ctx.drawImage(Spr.get('emblem', G.pal, { w: G.worldIdx, s, f: s === 2 ? Math.floor(G.time * 4) % 4 : 0 }), x - 8, y - 26 + bob); },
  // what breaks loose: loud for a moment, then a little of it for as long as the seal is broken
  loose(q, x, y) {
    const age = q.at === undefined ? 9 : G.time - q.at, [g, how] = Realms.of().fx, pal = G.pal, big = age < 1.5, n = big ? 12 : 2;
    for (let k = 0; k < n; k++) {
      const u = big ? age / 1.5 : (G.time * .45 + k * .5) % 1, a = k * 6.283 / n + (how === 'spin' ? G.time * (big ? 5 : 1.5) : k % 2 * .3); let X, Y;
      if (how === 'rise') { X = x + ((k * 37) % 41 - 20) * (big ? 1 : .6); Y = y + 4 - u * (30 + (k * 13) % 20); } else if (how === 'out') { const r = 6 + u * (big ? 38 : 16); X = x + Math.cos(a) * r; Y = y - 8 + Math.sin(a) * r; } else { const r = big ? 14 + u * 20 : 17; X = x + Math.cos(a) * r; Y = y - 10 + Math.sin(a) * r * .7; }
      if (u > .8 && k % 2) continue; glyph(g, X, Y, big && k % 3 === 0 ? 2 : 1, pal[u > .65 ? 1 : 2], pal[1]);
    }
  }
};
