'use strict';
// ===== The Mystic Collection: what this profile has caught, kept with the campaign saves and shared by every device on one account =====
// Each device counts only its own captures (dev[id]); records are the best of all; the log is a union by capture number. So two copies can always
// be joined, in any order and any number of times, without losing or doubling anything.
const COLLOG = 240;
const FEATS = [
  ['first', 'FIRST CAPTURE', 'SECURE ANY MYSTIC CRYSTAL', s => [s.n, 1]], ['ten', 'CRYSTAL HUNTER', 'SECURE TEN CRYSTALS', s => [s.n, 10]], ['pure', 'PURIST', 'SECURE A PURE MYSTIC CRYSTAL', s => [s.solo, 1]], ['legend', 'LEGENDARY HUNTER', 'CATCH A LEGENDARY MONSTER', s => [s.legends, 1]],
  ['perfect', 'PERFECT LEGEND', 'CATCH A LEGENDARY ALONE AND PURE', s => [s.pureLegends, 1]], ['double', 'DOUBLE ESSENCE', 'TWO MYSTICS IN ONE CRYSTAL', s => [s.res + s.conv, 1]], ['reson', 'PERFECT RESONANCE', 'TWO THAT ANSWER EACH OTHER, PURE', s => [s.bonds, 1]], ['conv', 'CONVERGENCE', 'THREE MYSTICS IN ONE CRYSTAL', s => [s.conv, 1]],
  ['master', 'MASTER HUNTER', 'DISCOVER EVERY SPECIES', s => [s.found, SPECIES.length]], ['purity', 'MASTER OF PURITY', 'A PURE CRYSTAL OF EVERY SPECIES', s => [s.pureFound, SPECIES.length]], ['legends', 'LEGENDARY COLLECTION', 'DISCOVER EVERY LEGENDARY', s => [s.legendFound, 17]]
];
const Collection = {
  blank: () => ({ v: 1, dev: {}, sp: {}, mix: {}, log: [], top: null }),
  // which copy of the game is counting
  me() { try { let d = localStorage.getItem('mm_dev'); if (!d) { d = 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36); localStorage.setItem('mm_dev', d); } return d; } catch (e) { return 'd0'; } },
  fix(c) { if (!c || typeof c !== 'object' || c.v > 1) return c && c.v > 1 ? c : Collection.blank(); const b = Collection.blank(); for (const k of ['dev', 'sp', 'mix']) if (!c[k] || typeof c[k] !== 'object') c[k] = b[k]; if (!Array.isArray(c.log)) c.log = []; c.log = c.log.filter(r => Array.isArray(r) && typeof r[0] === 'string' && Array.isArray(r[1]) && r[1].every(n => SPECIES[n])); if (c.top === undefined) c.top = null; c.v = 1; return c; },
  get data() { const h = SaveManager.data.meta.hunt; return h && h.v === 1 && h.dev && h.log ? h : Collection.fix(h); },   // looking changes nothing; only a finished hunt writes
  own(c) { const id = Collection.me(); return c.dev[id] || (c.dev[id] = { seq: 0, sp: {}, mix: {}, cls: {}, pure: 0, imp: 0, res: 0, conv: 0, bonds: 0, bounty: 0, app: 0, hunts: 0, last: [] }); },
  key: sp => sp.slice().sort((a, b) => a - b).join('.'),

  // one crystal: [id, species, ordinary foes, value, day, warrior, in a quest]
  add(c, D, r) {
    const [id, sp, ord, v, day, cls] = r; if (D.last.includes(id) || c.log.some(q => q[0] === id)) return false; D.last.push(id); if (D.last.length > 60) D.last.shift(); D.seq++;
    const pure = Hunter.purity(ord), k = Collection.key(sp); D[ord ? 'imp' : 'pure']++; if (sp.length === 2) D.res++; if (sp.length > 2) D.conv++; if (!ord && Hunter.bond(sp)) D.bonds++; D.app += v; D.cls[cls] = (D.cls[cls] || 0) + 1;
    for (const s of new Set(sp)) { const q = D.sp[s] || (D.sp[s] = [0, 0]); q[0] += sp.filter(z => z === s).length; if (!ord && sp.length === 1) q[1]++; Collection.best(c.sp, s, { first: day, pur: pure, v, cls, solo: !ord && sp.length === 1 ? 1 : 0, res: sp.length > 1 ? 1 : 0 }); }
    if (sp.length > 1) { D.mix[k] = (D.mix[k] || 0) + 1; Collection.best(c.mix, k, { first: day, pur: pure, v, cls, solo: 0, res: Hunter.bond(sp) ? 1 : 0 }); }
    if (!c.top || v > c.top[3]) c.top = r; c.log.unshift(r); if (c.log.length > COLLOG) c.log.length = COLLOG; return true;
  },
  best(o, k, n) { const b = o[k]; if (!b) { o[k] = n; return; } b.first = Math.min(b.first, n.first); b.pur = Math.max(b.pur, n.pur); b.solo = Math.max(b.solo, n.solo); b.res = Math.max(b.res, n.res); if (n.v > b.v || n.v === b.v && n.cls < b.cls) { b.v = n.v; b.cls = n.cls; } },
  // two copies become one: safe to repeat, and the same whichever comes first
  merge(a, b) {
    const o = Collection.fix(JSON.parse(JSON.stringify(a || null))); if (!b || b.v !== 1) return o; b = Collection.fix(JSON.parse(JSON.stringify(b)));
    for (const d in b.dev) if (!o.dev[d] || (b.dev[d].seq || 0) > (o.dev[d].seq || 0)) o.dev[d] = b.dev[d]; for (const t of ['sp', 'mix']) for (const k in b[t]) Collection.best(o[t], k, b[t][k]);
    const seen = new Set(o.log.map(r => r[0])); o.log = o.log.concat(b.log.filter(r => !seen.has(r[0]))).sort((x, y) => y[4] - x[4] || (x[0] < y[0] ? 1 : -1)).slice(0, COLLOG); if (b.top && (!o.top || b.top[3] > o.top[3] || b.top[3] === o.top[3] && b.top[0] < o.top[0])) o.top = b.top; return o;
  },
  used: c => !!c && !!c.dev && Object.values(c.dev).some(d => d.seq > 0),
  same: (a, b) => JSON.stringify(Collection.sort(a)) === JSON.stringify(Collection.sort(b)),
  sort: v => Array.isArray(v) ? v.map(Collection.sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, Collection.sort(v[k])])) : v,

  // the finished hunt of this device's player. Solo quests count the whole Fellowship; computer rivals and other people never count
  settle() {
    const R = G.hunt && G.hunt.result; if (!R || !G.over || G.lab || G.auto || G.tv || U_view()) return null; if (G.hunt.kept) return G.hunt.kept; const c = Collection.data; if (c.v !== 1) return null;
    const mine = r => G.stage ? G.players[r.p].team === 0 : r.p === (G.me || 0) && r.who === 1, L = R.show.filter(mine), before = Collection.stats(c), had = new Set(Object.keys(c.sp)), fresh = [], D = Collection.own(c), day = Math.floor(Date.now() / 60000); let n = 0;
    for (const r of L) { const news = [...new Set(r.sp)].filter(s => !had.has(String(s))); if (Collection.add(c, D, [r.id, r.sp, r.ord, r.v, day, r.cls, G.stage ? 1 : 0])) { n++; news.forEach(s => { if (!fresh.includes(s)) fresh.push(s); }); } }
    const id = '#' + R.id, first = !D.last.includes(id); if (first) { D.last.push(id); if (D.last.length > 60) D.last.shift(); D.seq++; D.hunts++; const p = G.players[G.me || 0]; if (!p.ai || G.stage) D.bounty += G.stage ? Hunter.shared() : R.rows[p.id].bounty; }
    const after = Collection.stats(c); if (n || first) { SaveManager.data.meta.hunt = c; SaveManager.save(); } return G.hunt.kept = { n, fresh, feats: FEATS.filter(f => { const a = f[3](before), b = f[3](after); return a[0] < a[1] && b[0] >= b[1]; }).map(f => f[1]) };
  },
  stats(c) {
    c = c || Collection.data; const s = { n: 0, pure: 0, imp: 0, res: 0, conv: 0, bonds: 0, bounty: 0, app: 0, hunts: 0, solo: 0, legends: 0, pureLegends: 0, found: 0, pureFound: 0, legendFound: 0, mixes: Object.keys(c.mix).length, cls: {}, top: c.top }; for (const d of Object.values(c.dev)) { for (const k of ['pure', 'imp', 'res', 'conv', 'bonds', 'bounty', 'app', 'hunts']) s[k] += d[k] || 0; for (const k in d.cls) s.cls[k] = (s.cls[k] || 0) + d.cls[k]; for (const k in d.sp) { s.solo += d.sp[k][1]; if (SPECIES[k] && SPECIES[k].rare === 3) { s.legends += d.sp[k][0]; s.pureLegends += d.sp[k][1]; } } }
    s.n = s.pure + s.imp; for (const k in c.sp) if (SPECIES[k]) { s.found++; if (c.sp[k].solo) s.pureFound++; if (SPECIES[k].rare === 3) s.legendFound++; } const fav = Object.entries(s.cls).sort((a, b) => b[1] - a[1])[0]; s.fav = fav ? +fav[0] : null; return s;
  },
  // everything known about one species, or null
  of(n, c) { c = c || Collection.data; const b = c.sp[n]; if (!b) return null; let k = 0, solo = 0; for (const d of Object.values(c.dev)) if (d.sp[n]) { k += d.sp[n][0]; solo += d.sp[n][1]; } return Object.assign({ n: k, pures: solo }, b); }
};
const U_view = () => typeof LAN !== 'undefined' && !!LAN.view;
