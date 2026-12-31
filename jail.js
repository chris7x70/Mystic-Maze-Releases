'use strict';
// ===== Dungeon Escape: The Great Jailbreak. Find a key, free the prisoners, lead three of them out through the gate. =====
// G.jail is what everyone may know (it is sent to other devices): the cells, the prisoners and the gate. G.jailPlan stays on the host: the
// path each leader has walked, so that the prisoners go round corners exactly as the leader did. Prisoners touch nothing and nothing touches them.
const JAIL = {
  need: 3, most: 3, unlock: 1, gate: 1.5,                              // prisoners to escape, followers at most, seconds at a cell and in the gate
  singles: 4, doubles: 2, coop: [3, 1],                               // six cells and eight prisoners; an expedition has four cells and five prisoners
  gap: 11, pace: 250, touch: 13, wait: .8,                            // the caravan: pixels between prisoners, how fast they catch up, how close you must come, and how long abandoned prisoners need
  keys: 1, keyAt: 25, keyEvery: 36, keyCoop: [2, 8, 12], keyChest: .35, keyElite: .6, keyGuard: .25, keyFoe: .06, keyCrate: .03, keyLate: 10, guardHp: 2,   // keys at the start, when, and how long before the maze gives up another; an expedition is quicker. Then where they come from, and how long before one falls from the sky
  far: 14, rise: 25, reveal: 60, portals: 2, portalHp: .4, budget: 12, spaced: 9, clear: 8, fair: 6, tries: 50
};
const Jail = {
  // ---------- the maze: called by shapeWorld() on a finished maze ----------
  shape(W, r) {
    const base = W.t.slice(), I = (x, y) => y * MW + x, inVault = q => q.x >= VAULT.x0 && q.x <= VAULT.x1 && q.y >= VAULT.y0 && q.y <= VAULT.y1;
    // the middle vault is open ground here: the only keys are prison keys
    for (const [x, y] of [[VAULT.door.x, VAULT.door.y], [23, 12], [20, 15], [26, 15]]) base[I(x, y)] = T.FLOOR; W.items = W.items.filter(i => !inVault(i)); W.chests = W.chests.filter(c => !inVault(c));
    const walls = []; for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) if (base[I(x, y)] === T.WALL && (!SOLID[base[I(x - 1, y)]] && !SOLID[base[I(x + 1, y)]] || !SOLID[base[I(x, y - 1)]] && !SOLID[base[I(x, y + 1)]])) walls.push(I(x, y));
    r.shuffle(walls); for (let k = 0; k < walls.length * .11; k++) base[walls[k]] = k % 3 ? T.FLOOR : T.CRACK;   // more ways round: a caravan is chased from both sides
    let best = null, bs = 1e9;
    for (let n = 0; n < JAIL.tries && bs > JAIL.fair; n++) {
      const cells = Jail.places(r, Math.max(5, JAIL.spaced - (n >> 4))); if (!cells) continue; const t = base.slice();
      for (const c of cells) for (let y = c.y - 1; y <= c.y + 1; y++) for (let x = c.x - 1; x <= c.x + c.w; x++) t[I(x, y)] = T.FLOOR;
      const D = STARTS.map(s => Vaults.walk(t, [[s.x, s.y]])), at = (d, c) => d[I(c.x, c.y)]; if (cells.some(c => D.some(d => at(d, c) < 0))) continue;
      const near = L => { const v = D.map(d => Math.min(...L.map(c => at(d, c)))); return Math.max(...v) - Math.min(...v); }, s = Math.max(near(cells), near(cells.filter(c => c.w > 1)) * .6);   // no corner may be much closer than another
      if (s < bs) { bs = s; best = { t, cells, near: Math.min(...cells.map(c => Math.min(...D.map(d => at(d, c))))) }; }
    }
    if (!best) { const t = base.slice(), cells = [[23, 5, 2], [22, 25, 2], [9, 15, 1], [37, 15, 1], [15, 15, 1], [31, 15, 1]].map(([x, y, w]) => ({ x, y, w })); for (const c of cells) for (let y = c.y - 1; y <= c.y + 1; y++) for (let x = c.x - 1; x <= c.x + c.w; x++) t[I(x, y)] = T.FLOOR; best = { t, cells, fallback: true }; }
    W.t.set(best.t); W.cells = best.cells; W.layout = { fair: bs, fallback: !!best.fallback, near: best.near };
    const inside = q => W.cells.some(c => q.x >= c.x - 1 && q.x <= c.x + c.w && q.y >= c.y - 1 && q.y <= c.y + 1), on = (q, type) => W.t[I(q.x, q.y)] === type;
    W.traps = W.traps.filter(q => !inside(q) && !(q.type === 'gate' && !on(q, T.GATEO)) && !(q.type === 'arrow' && !on(q, T.ARROW))); W.spawners = W.spawners.filter(q => !inside(q) && on(q, T.SPAWN)); W.secrets = W.secrets.filter(q => !inside(q) && [0, 1, 2, 3].every(d => SOLID[W.t[I(q.x + DX[d], q.y + DY[d])]])); W.chests = W.chests.filter(c => !inside(c) && on(c, T.FLOOR) && (c.kind !== 'secret' || W.secrets.some(s => s.x === c.x && s.y === c.y))); W.items = W.items.filter(i => !inside(i));
    W.keep = new Set(); for (const c of W.cells) for (let y = c.y - 1; y <= c.y + 1; y++) for (let x = c.x - 1; x <= c.x + c.w; x++) W.keep.add(I(x, y));   // nothing falls or burns around a cell
  },
  // the two double cells are drawn first, away from the corners, where everybody has a long way to go
  places(r, gap) {
    const out = [], fits = c => STARTS.every(s => Math.abs(s.x - c.x) + Math.abs(s.y - c.y) >= JAIL.clear + (c.w > 1 ? 5 : 0)) && out.every(o => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) >= gap + (c.w > 1 && o.w > 1 ? 7 : 0)) && !(c.y >= EXITPOS.y - 2 && Math.abs(c.x - EXITPOS.x) < 3);
    for (let n = 0; n < JAIL.doubles + JAIL.singles; n++) { let c = null; for (let k = 0; k < 40 && !c; k++) { const q = { x: 5 + 2 * r.int(0, 18), y: 5 + 2 * r.int(0, 10), w: n < JAIL.doubles ? 2 : 1 }; if (fits(q)) c = q; } if (!c) return null; out.push(c); }
    return out;
  },

  // ---------- the start of a round ----------
  setup(coop) {
    const E = G.W.exit; if (G.t[idx(E.x, E.y)] === T.EXIT) G.t[idx(E.x, E.y)] = T.FLOOR; G.exitOpen = false;   // nobody knows the way out yet
    let L = G.W.cells; if (coop) L = L.filter(c => c.w > 1).slice(0, JAIL.coop[1]).concat(L.filter(c => c.w === 1).slice(0, JAIL.coop[0]));
    const cells = L.map(c => ({ x: c.x, y: c.y, w: c.w, open: false, by: -1, at: 0 })), men = [], looks = mrand.shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
    cells.forEach((c, i) => { for (let k = 0; k < c.w; k++) { G.t[idx(c.x + k, c.y)] = T.POST; men.push({ c: i, k: looks[men.length % 8], x: (c.x + k) * TS + 8, y: c.y * TS + 8, own: -1, st: 0, dir: 2, an: 0 }); } });   // st: 0 locked in, 1 following, 2 left behind, 3 safe
    G.items = G.items.filter(i => !solidT(Math.floor(i.x / TS), Math.floor(i.y / TS)) && i.type !== 'key');
    G.jail = { cells, men, exit: null, run: -1, alarm: 0, saved: 0, need: JAIL.need };
    G.jailPlan = { trail: [], men: men.map(() => ({ s: 0, ox: 0, oy: 0, n: 0, wait: 0 })), n: 0, dry: 0, given: 0, seen: new Set(), late: false };
    G.sched = G.sched.filter(e => e[1] !== 'goldkey' && e[2] !== 'royal' && e[1] !== 'guardian' && e[2] !== 'mystickey');
    for (const p of G.players) { p.ms = 0; p.freed = 0; p.stole = 0; p.gateT = 0; } const moods = mrand.shuffle(['hunter', 'raider', 'raider', 'warden']); G.players.forEach((p, i) => p.mood = moods[i % 4]);
    cells.forEach((c, i) => { Jail.guard(i, c.w > 1); if (c.w > 1) { Jail.guard(i, false); Jail.guard(i, false); } });   // a double cell is worth more, and watched by three
  },
  // the first keys lie where no corner has the better of it; the seconds before belong to weapons and runes
  first() {
    const coop = G.coop; const D = STARTS.map(s => Vaults.walk(G.t, [[s.x, s.y]])), pool = mrand.shuffle(dropPool(false)).map(([x, y]) => { const v = coop ? [D[0][idx(x, y)]] : D.map(d => d[idx(x, y)]); return [x, y, Math.min(...v), Math.max(...v) - Math.min(...v)]; }).filter(q => q[2] >= 9).sort((a, b) => a[3] - b[3]), put = [];
    for (const q of pool) if (put.length < Jail.pace()[0] && put.every(o => Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) > 12)) { put.push(q); G.jailPlan.given++; tileItem('key', q[0], q[1]).k = 'jail'; G.fx.push({ k: 'ring', x: q[0] * TS + 8, y: q[1] * TS + 8, t: .35 }); }
    sfx('secret'); announce(put.length > 1 ? 'PRISON KEYS LIE IN THE MAZE!' : 'A PRISON KEY LIES IN THE MAZE!', 2.4);
  },
  guard(i, strong) {
    const c = G.jail.cells[i], L = []; for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + c.w + 1; x++) if (!solidT(x, y) && tileAt(x, y) !== T.PIT && !G.enemies.some(e => e.ttx === x && e.tty === y) && Math.abs(x - c.x) + Math.abs(y - c.y) <= 3) L.push([x, y]);
    const [x, y] = L.length ? mrand.pick(L) : [c.x, c.y + 1], e = spawnEnemy(Vaults.kin(strong), x, y, strong); if (!e) return null; e.vg = i; e.st = 'move'; e.hp = e.maxhp = Math.round(e.maxhp * JAIL.guardHp); e.home = { x: c.x, y: c.y + 1 }; G.budget += TIERTHREAT[e.tier]; return e;
  },

  // ---------- small questions ----------
  shut: () => G.jail.cells.filter(c => !c.open).length,
  loose: () => G.items.filter(i => i.type === 'key' && i.k === 'jail'),
  keys: () => Jail.loose().length + G.players.filter(p => p.key === 'jail').length + G.drops.filter(d => d.kind === 'jkey').length,
  mine: p => G.jail.men.filter(m => m.own === p.id),
  // how close a warrior, or in an expedition the whole Fellowship, is to an escape
  have: p => G.coop && p.team === 0 ? G.jail.saved + G.jail.men.filter(m => m.own >= 0 && G.players[m.own].team === 0).length : Jail.mine(p).length,
  runner: () => G.players.find(p => p.alive && !p.escaped && Jail.have(p) >= JAIL.need && (!G.coop || Jail.mine(p).length)),
  near(p) { if (!G.jail) return -1; const x = tx(p), y = ty(p); return G.jail.cells.findIndex(c => !c.open && x >= c.x - 1 && x <= c.x + c.w && y >= c.y - 1 && y <= c.y + 1 && (x >= c.x && x < c.x + c.w || y === c.y)); },
  chip(p) { return Jail.near(p) < 0 ? null : { text: 'UNLOCK', ok: p.key === 'jail' }; },

  // ---------- keys: any key opens any cell, and there is never one more than there are locked cells ----------
  pace: () => G.coop ? JAIL.keyCoop : [JAIL.keys, JAIL.keyAt * Math.min(1, G.dur / 300), JAIL.keyEvery],
  due() { const [n, at, every] = Jail.pace(); return G.time < at ? 0 : n + Math.floor((G.time - at) / every); },   // how many keys the maze has given up by now, at most
  giveKey(px, py) { if (!G.jail || G.jailPlan.given >= Jail.due() || Jail.keys() >= Jail.shut()) return false; G.jailPlan.given++; const k = Vaults.drop('key', px, py, { k: 'jail' }); G.fx.push({ k: 'ring', x: k.x, y: k.y, t: .35 }); sfx('secret'); floatText(k.x, k.y - 14, 'A PRISON KEY!', 2); return true; },
  chance(px, py, c) { if (mrand.chance(c)) Jail.giveKey(px, py); },
  slain(e) { if (!e.summoned && !e.decoy && !e.portal) Jail.chance(e.x, e.y, e.vg !== undefined ? JAIL.keyGuard : e.elite || e.guardian ? JAIL.keyElite : JAIL.keyFoe); },
  watch(dt) {
    const P = G.jailPlan, n = Jail.shut(); if (!P.out) { if (!Jail.due()) return; P.out = true; Jail.first(); }
    if (!n) { if (P.late) return; P.late = true; G.items = G.items.filter(i => i.type !== 'key' || i.k !== 'jail'); G.drops = G.drops.filter(d => d.kind !== 'jkey'); for (const p of G.players) if (p.key === 'jail') { p.key = null; floatText(p.x, p.y - 14, 'EVERY CELL IS OPEN', 2); } return; }
    P.dry = P.given >= Jail.due() || Jail.keys() >= n ? 0 : P.dry + dt; if (P.dry < JAIL.keyLate) return; P.dry = 0; P.given++;
    const D = G.players.filter(p => p.alive && (!G.coop || p.team === 0)).map(p => bfs(tx(p), ty(p), (x, y) => !solidT(x, y)).dist), even = ([x, y]) => { const v = D.map(d => d[idx(x, y)]).map(q => q < 0 ? 90 : q); return v.length ? Math.max(...v) - Math.min(...v) + (Math.min(...v) < 6 ? 30 : 0) : 0; }, L = mrand.shuffle(dropPool(false)).slice(0, 50).sort((a, b) => even(a) - even(b)); if (!L.length) return;
    G.drops.push({ tx: L[0][0], ty: L[0][1], t: 3, ph: 0, kind: 'jkey', content: ['key:jail'] }); sfx('drop_warn'); announce('A PRISON KEY FALLS FROM THE SKY!', 2.2);
  },

  // ---------- the cells ----------
  use(p) {
    const i = Jail.near(p); if (i < 0) return false; if (p.key !== 'jail') { if (!(p.lockT > G.time)) { p.lockT = G.time + 1.2; if (!p.ai) { sfx('locked'); floatText(p.x, p.y - 14, 'NEED A PRISON KEY', 2); } } return true; }
    const c = G.jail.cells[i], dx = (c.x + c.w / 2) * TS - p.x, dy = c.y * TS + 8 - p.y; p.opening = { c: { cell: i }, t: JAIL.unlock, d: JAIL.unlock }; p.dir = Math.abs(dx) > Math.abs(dy) + (c.w - 1) * 8 ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; sfx('gate'); return true;
  },
  // every warrior needs the same second; a blow, a step away or a rival who was quicker ends it
  turning(p) { const c = G.jail && G.jail.cells[p.opening.c.cell]; if (!c || c.open || p.key !== 'jail' || Jail.near(p) !== p.opening.c.cell) p.opening = null; },
  turned(p, i) {
    const J = G.jail, c = J.cells[i]; if (!c || c.open || p.key !== 'jail') return; p.key = null; c.open = true; c.by = p.id; c.at = G.time; p.freed += c.w; addScore(p, 300 * c.w, true); sfx('unlock'); sfx('door'); if (c.w > 1) { sfx('secret'); G.shake = .2; }
    for (let k = 0; k < c.w; k++) G.fx.push({ k: 'dust', x: (c.x + k) * TS + 8, y: c.y * TS + 8, t: .4 }, { k: 'ring', x: (c.x + k) * TS + 8, y: c.y * TS + 8, t: .35 });
    announce(c.w > 1 ? PNAME(p) + ' FREED TWO PRISONERS!' : PNAME(p) + ' FREED A PRISONER!', c.w > 1 ? 2.6 : 1.8);
    J.men.forEach((m, k) => { if (m.c !== i || m.st) return; if (!Jail.join(p, k)) { const [x, y] = Vaults.safe(p.x, p.y); m.x = x * TS + 8; m.y = y * TS + 8; m.st = 2; } });   // no room for another: free all the same, and waiting for anyone
  },

  // ---------- the caravan ----------
  join(p, k) {
    if (Jail.mine(p).length >= JAIL.most || p.escaped) return false; const m = G.jail.men[k], q = G.jailPlan.men[k], T_ = Jail.trail(p), n = Jail.mine(p).length; if (m.st === 2 && q.last !== undefined && q.last !== p.id) p.stole++;
    m.own = p.id; m.st = 1; q.last = p.id; q.n = ++G.jailPlan.n; q.s = T_.d - JAIL.gap * (n + 1); const a = Jail.along(T_, q.s); q.ox = m.x - a[0]; q.oy = m.y - a[1]; sfx('pick'); floatText(m.x, m.y - 14, Jail.have(p) + '/' + JAIL.need, 2); return true;
  },
  trail(p) { const L = G.jailPlan.trail; return L[p.id] || (L[p.id] = { d: 0, pts: [[p.x, p.y, 0]] }); },
  // where the leader was when they had come this far
  along(T_, s) { const L = T_.pts; if (s <= L[0][2]) return L[0]; for (let i = L.length - 1; i > 0; i--) if (L[i - 1][2] <= s) { const a = L[i - 1], b = L[i], u = Math.min(1, (s - a[2]) / Math.max(.01, b[2] - a[2])); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; } return L[0]; },
  walk(p, dt) {
    const T_ = Jail.trail(p), e = T_.pts[T_.pts.length - 1], far = Math.hypot(p.x - e[0], p.y - e[1]), J = G.jail, P = G.jailPlan;
    if (far > 24) { T_.pts = [[p.x, p.y, T_.d]]; J.men.forEach((m, k) => { if (m.own === p.id) { P.men[k].s = T_.d; P.men[k].ox = P.men[k].oy = 0; G.fx.push({ k: 'dust', x: m.x, y: m.y, t: .3 }); } }); }   // the leader was carried off in one leap: the prisoners appear beside them
    else if (far > 1.5) { T_.d += far; T_.pts.push([p.x, p.y, T_.d]); while (T_.pts.length > 2 && T_.pts[1][2] < T_.d - JAIL.gap * (JAIL.most + 2)) T_.pts.shift(); }
    J.men.map((m, k) => [m, P.men[k]]).filter(q => q[0].own === p.id).sort((a, b) => a[1].n - b[1].n).forEach(([m, q], i) => {
      const goal = T_.d - JAIL.gap * (i + 1), x = m.x, y = m.y; q.s += clamp(goal - q.s, -JAIL.pace * dt, JAIL.pace * dt); const a = Jail.along(T_, q.s), o = Math.hypot(q.ox, q.oy), k = o > 0 ? Math.max(0, o - 170 * dt) / o : 0; q.ox *= k; q.oy *= k; m.x = a[0] + q.ox; m.y = a[1] + q.oy;
      const dx = m.x - x, dy = m.y - y, v = Math.hypot(dx, dy); if (v > .15) { m.an += dt; m.dir = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 1 : 3 : dy > 0 ? 2 : 0; } else m.an = 0;
    });
  },
  // the leader fell: nobody is hurt, and whoever comes first may lead them
  fallen(p) {
    if (!G.jail) return; let n = 0; G.jail.men.forEach((m, k) => { if (m.own !== p.id) return; n++; m.own = -1; m.st = 2; m.an = 0; const x = Math.floor(m.x / TS), y = Math.floor(m.y / TS), t = tileAt(x, y); G.jailPlan.men[k].wait = G.time + JAIL.wait; if (SOLID[t] || t === T.PIT) { const [a, b] = Vaults.safe(m.x, m.y); m.x = a * TS + 8; m.y = b * TS + 8; } G.fx.push({ k: 'dust', x: m.x, y: m.y, t: .3 }); });
    G.jailPlan.trail[p.id] = null; if (n) floatText(p.x, p.y - 24, n > 1 ? n + ' PRISONERS LOST' : 'PRISONER LOST', 2);
  },

  // ---------- every step ----------
  tick(dt) {
    const J = G.jail, P = G.jailPlan; if (G.over) return; P.n2 = (P.n2 || 0) + 1; Jail.watch(dt);
    const who = G.players.filter(p => p.alive && !p.escaped && !p.out && (!G.coop || p.team === 0)); for (const p of G.players) if (!p.alive && Jail.mine(p).length) Jail.fallen(p);
    for (const p of who) Jail.walk(p, dt);
    J.men.forEach((m, k) => {   // the closest warrior leads; when two are equally close, the turn goes round
      if (m.st !== 2) return; const t = tileAt(Math.floor(m.x / TS), Math.floor(m.y / TS)); if (SOLID[t] || t === T.PIT) { const [x, y] = Vaults.safe(m.x, m.y); m.x = x * TS + 8; m.y = y * TS + 8; } if (P.men[k].wait > G.time) return;
      let b = null, bd = JAIL.touch; for (const p of who) { const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < bd - .01 || d <= bd && b && (p.id + P.n2) % 4 < (b.id + P.n2) % 4) { if (Jail.mine(p).length < JAIL.most) { b = p; bd = d; } } } if (b) Jail.join(b, k);
    });
    for (const p of G.players) if (!p.escaped) p.ms = p.team === 0 && G.coop ? Jail.have(p) : Jail.mine(p).length;
    if (J.exit && J.exit.t > 0 && (J.exit.t = Math.max(0, J.exit.t - dt)) === 0) { sfx('door'); G.fx.push({ k: 'ring', x: J.exit.x * TS + 8, y: J.exit.y * TS + 8, t: .35 }); announce('THE GATE STANDS OPEN!', 2.2); }
    const r = Jail.runner(), was = J.run; J.run = r ? r.id : -1; if (r && !J.alarm) Jail.alarm(r); else if (r && was !== r.id && !P.seen.has(r.id) && !G.coop) { P.seen.add(r.id); announce(PNAME(r) + ' HAS THREE! STOP THEM!', 2.4); } if (!r) P.seen.clear();
    if (!J.exit && G.dur + G.bonusTime - G.time <= JAIL.reveal) { Jail.open(null); announce('THE WAY OUT IS FOUND!', 2.6); }
  },
  // the third prisoner: the whole dungeon knows
  alarm(p) {
    const J = G.jail; J.alarm = G.time || .01; G.jailPlan.seen.add(p.id); Jail.open(p); G.shake = .5; sfx('collapse'); announce(G.coop ? 'PRISON BREAK! GET TO THE GATE!' : 'PRISON BREAK! ' + PNAME(p) + ' HAS THREE!', 3);
    G.budget += JAIL.budget; for (const s of G.W.spawners) if (!s.sealed && s.state === 'dormant') s.t = Math.random() * 3;
    for (const e of G.enemies) if (e.vg !== undefined) { e.vg = undefined; e.aware = true; e.spd *= 1.15; }   // the guards leave their posts
    const L = mrand.shuffle(dropPool(false).filter(([x, y]) => [0, 1, 2, 3].filter(d => !solidT(x + DX[d], y + DY[d])).length > 2 && G.players.every(q => !q.alive || Math.abs(tx(q) - x) + Math.abs(ty(q) - y) > 6) && Math.abs(J.exit.x - x) + Math.abs(J.exit.y - y) > 5)); let n = G.coop ? 1 : JAIL.portals;
    for (const [x, y] of L) { if (n <= 0) break; if (G.enemies.some(e => e.portal && Math.abs(tx(e) - x) + Math.abs(ty(e) - y) < 14)) continue; const e = spawnEnemy('portal', x, y, false); if (!e) continue; n--; e.portal = 1 + mrand.int(0, PORTALKINDS.length - 1); e.aware = true; e.st = 'move'; e.hx = e.x; e.hy = e.y; e.spawnT = 2; e.hp = e.maxhp = Math.round(e.maxhp * JAIL.portalHp); G.fx.push({ k: 'boom', x: e.x, y: e.y, t: .3 }); }
  },
  // the gate stands far from whoever set off the alarm, and stays where it is
  open(p) {
    const J = G.jail, from = p ? [p] : G.players.filter(q => q.alive && (!G.coop || q.team === 0)), D = from.map(q => bfs(tx(q), ty(q), (x, y) => !solidT(x, y)).dist), L = dropPool(false).map(([x, y]) => [x, y, D.length ? Math.min(...D.map(d => d[idx(x, y)])) : 20]).filter(q => q[2] >= JAIL.far).sort((a, b) => b[2] - a[2]), s = L.length ? mrand.pick(L.slice(0, Math.max(1, Math.ceil(L.length * .3)))) : [EXITPOS.x, EXITPOS.y];
    J.exit = { x: s[0], y: s[1], t: p ? JAIL.rise : 0 }; G.W.exit = J.exit; setTile(s[0], s[1], T.EXIT); G.exitOpen = true; if (G.redrawAll) G.redrawAll(); G.items = G.items.filter(i => Math.floor(i.x / TS) !== s[0] || Math.floor(i.y / TS) !== s[1] || i.type === 'key'); G.fx.push({ k: 'ring', x: s[0] * TS + 8, y: s[1] * TS + 8, t: .35 }); sfx('door');
  },
  // stand in the gate for a moment. Alone you need three with you; a Fellowship may bring them in turns
  gate(p, dt) {
    const E = G.jail.exit, here = E && Math.abs(p.x - (E.x * TS + 8)) < 8 && Math.abs(p.y - (E.y * TS + 8)) < 8; if (!here || p.escaped) { if (p.gateT) p.gateT = Math.max(0, p.gateT - dt * 2); return; }
    const L = Jail.mine(p); if (G.coop ? !L.length || p.team !== 0 : L.length < JAIL.need) { p.gateT = 0; if (!p.ai && !(p.lockT > G.time)) { p.lockT = G.time + 2; floatText(p.x, p.y - 14, G.coop ? 'BRING PRISONERS' : 'THREE PRISONERS NEEDED', 2); } return; }
    if (G.jail.exit.t > 0) { p.gateT = 0; return; }   // the bars are still rising
    if (!p.gateT) sfx('gate'); p.gateT = (p.gateT || 0) + dt; if (p.gateT < JAIL.gate) return; p.gateT = 0;
    for (const m of L) { m.own = -1; m.st = 3; G.fx.push({ k: 'ring', x: m.x, y: m.y, t: .35 }); } G.jail.saved += L.length; G.jail.out = p.id; addScore(p, 1000, true); sfx('win');
    if (G.coop) { if (G.jail.saved < JAIL.need) announce(G.jail.saved + ' OF ' + JAIL.need + ' ARE SAFE!', 2.2); return; }
    p.ms = L.length; p.escaped = true; p.escT = G.time; G.winner = p; announce(PNAME(p) + ' ESCAPED WITH THREE!', 2.5);
  },

  // ---------- computer warriors: only what anybody can see ----------
  beside(i, B) { const c = G.jail.cells[i]; let best = null, bd = 1e9; for (let x = c.x - 1; x <= c.x + c.w; x++) for (let y = c.y - 1; y <= c.y + 1; y++) { if (!(x >= c.x && x < c.x + c.w) && y !== c.y || solidT(x, y)) continue; const d = B.dist[idx(x, y)]; if (d >= 0 && d < bd) { bd = d; best = [x, y, d]; } } return best; },
  wish(p, consider, B) {
    const J = G.jail, n = Jail.mine(p).length, need = JAIL.need - Jail.have(p), well = p.hp > p.maxhp * .4, key = p.key === 'jail';
    if (J.exit && n && need <= 0) { consider(J.exit.x, J.exit.y, 9000, 'exit'); return true; }
    if (n < JAIL.most) for (const m of J.men) if (m.st === 2) consider(Math.floor(m.x / TS), Math.floor(m.y / TS), 900, 'item');
    J.cells.forEach((c, i) => { if (c.open) return; const s = key && Jail.beside(i, B); if (s) consider(s[0], s[1], (c.w > 1 && need > 1 ? 1300 : 750) * (well || !G.enemies.some(e => e.vg === i) ? 1 : .4), 'seal'); });
    if (!key && Jail.shut()) { for (const it of Jail.loose()) consider(Math.floor(it.x / TS), Math.floor(it.y / TS), 650, 'item'); for (const c of G.W.chests) if (c.state === 0) consider(c.x, c.y, 200, 'chest'); if (well) for (const e of G.enemies) if (e.elite || e.vg !== undefined) consider(tx(e), ty(e), 130, 'fight'); }
    return false;
  },
  ai(p, consider, B) {
    if (p.daring === undefined) p.daring = .7 + Math.random() * .8; if (Jail.wish(p, consider, B)) return; const J = G.jail, r = Jail.runner();
    for (const q of G.players) { if (q === p || !q.alive || q.escaped || allied(p, q) || q.aw && !p.aw || unseen(q)) continue; const n = Jail.mine(q).length; if (!n) continue; const d = B.dist[idx(tx(q), ty(q))];
      if (q === r) { if (p.mood === 'warden' && J.exit && d > 9) consider(J.exit.x, J.exit.y, 700, 'item'); else consider(tx(q), ty(q), p.hp > p.maxhp * .25 ? 1500 : 200, 'fight'); }
      else if (p.hp > p.maxhp * .5 && d >= 0 && d < (p.mood === 'raider' ? 22 : 12)) consider(tx(q), ty(q), 190 * n * p.daring, 'fight'); }
  },
  // companions share the work out, and stay with whoever leads the prisoners once there are three
  ally(p, B, foes) {
    const J = G.jail, lead = G.players[G.me], well = p.hp > p.maxhp * .4, n = Jail.mine(p).length; if (J.exit && n && Jail.have(p) >= JAIL.need) return [J.exit.x, J.exit.y, 'exit'];
    let near = null, nd = 5; for (const e of foes) { const d = B.dist[idx(tx(e), ty(e))]; if (d >= 0 && d < nd && e.st !== 'dormant') { nd = d; near = e; } } if (near && well) return [tx(near), ty(near), 'fight'];
    for (const q of G.players) if (q.team === 0 && !q.alive && !q.escaped && (q.revived || 0) < 1) { const d = B.dist[idx(tx(q), ty(q))]; if (d >= 0 && d < 24) return [tx(q), ty(q), 'revive']; }
    if (p.hp < p.maxhp * .5) { let h = null, hd = 16; for (const it of G.items) if (it.type === 'heart') { const d = B.dist[idx(Math.floor(it.x / TS), Math.floor(it.y / TS))]; if (d >= 0 && d < hd) { hd = d; h = it; } } if (h) return [Math.floor(h.x / TS), Math.floor(h.y / TS), 'item']; }
    if (Jail.have(p) >= JAIL.need && !J.men.some(m => m.st === 2)) return null;
    let best = null, bs = 0; const mates = G.players.filter(q => q !== p && q.team === 0 && q.alive && q.ai && q.aiGoal); Jail.wish(p, (x, y, v, kind) => { const d = B.dist[idx(x, y)]; if (d < 0) return; const s = v / (d + 4); if (s <= bs || kind !== 'fight' && kind !== 'exit' && mates.some(q => q.aiGoal.x === x && q.aiGoal.y === y)) return; bs = s; best = [x, y, kind]; }, B); return best;
  },

  // ---------- words ----------
  marks(me) { const J = G.jail, out = [], r = J.run >= 0 ? G.players[J.run] : null; if (J.exit) out.push([J.exit.x * TS + 8, J.exit.y * TS + 8]); if (me.key === 'jail') for (const c of J.cells) if (!c.open) out.push([(c.x + c.w / 2) * TS, c.y * TS + 8]); for (const m of J.men) if (m.st === 2) out.push([m.x, m.y]); if (r && r !== me && r.alive && !G.coop) out.push([r.x, r.y]); return out; },
  line(me) {
    const J = G.jail, r = J.run >= 0 ? G.players[J.run] : null; if (Jail.have(me) >= JAIL.need) return J.exit && J.exit.t > 0 ? 'THE GATE OPENS IN ' + Math.ceil(J.exit.t) : 'GET TO THE GATE!'; if (r && r !== me && !G.coop) return 'STOP ' + PNAME(r) + '!'; if (J.men.some(m => m.st === 2)) return 'PRISONERS WITHOUT A LEADER';
    return !Jail.shut() ? G.coop ? 'BRING THEM TOGETHER' : 'TAKE PRISONERS FROM RIVALS' : me.key === 'jail' ? 'UNLOCK A CELL' : 'FIND A PRISON KEY';
  },
  tip(me) {
    const J = G.jail, n = Jail.have(me); if (n >= JAIL.need) return 'LEAD THEM TO THE GATE. IF YOU FALL, YOU LOSE THEM ALL'; if (J.run >= 0 && J.run !== me.id && !G.coop) return 'DEFEAT ' + PNAME(G.players[J.run]) + ' BEFORE THE GATE AND TAKE THE PRISONERS'; if (me.key === 'jail') return 'ONE KEY OPENS ANY CELL. A DOUBLE CELL HOLDS TWO PRISONERS';
    return 'FREE THREE PRISONERS AND LEAD THEM OUT. KEYS: CHESTS, MONSTERS, THE FLOOR';
  },
  // under each name on the results page
  result: p => 'FREED ' + (p.freed || 0) + '   TAKEN OVER ' + (p.stole || 0) + '   KILLS ' + p.stats.kills + (p.escaped ? '   ESCAPED' : ''),
  // the escape first, then whoever held the most prisoners at the end
  value: p => (p.escaped ? 1e9 : 0) + (p.ms || 0) * 1e6 + (p.freed || 0) * 1e5
};
