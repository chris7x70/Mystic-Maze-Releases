'use strict';
// ===== Relic Royale: find a relic, raise an altar, command the dungeon. =====
// Three altars sleep in the maze. A relic wakes one: it takes its warrior's color, summons monsters that fight for them, and pays Dominion Points every second.
// Nothing else counts. An altar that is broken sleeps again, and whoever brings the next relic may have it.
// G.royale is what everyone may know (it is sent to other devices). G.royalePlan stays on the host.
const ROYALE = {
  altars: 3, rate: [0, 20, 50, 100], kill: 250,             // points each second for one, two and three altars; for a rival warrior brought down by an army
  hp: 500, raise: 1, near: 1,                               // health of an altar; seconds a relic needs; tiles from the altar
  every: 6, first: 1.5, most: 8, crowd: 18, elite: .1,      // seconds between two monsters, how many may live for each altar, and for all altars together
  guard: 7, see: 6, claw: [12, 26], chip: [5, 11],           // how far a guard strays, how far a monster notices another; what a monster's blow takes from another monster, and from an altar
  chests: 3, spare: 2, renew: 11, bearer: 130,              // ancient chests at the start; relics that should always be waiting; seconds before a new one; health of a Relic Bearer
  wild: 20, spaced: 13, clear: 8, tries: 160,
  stage: { goal: [12000, 12500, 13000, 13500, 14000, 14000, 14500, 15000], hp: 1, raid: [15, 13], party: 4, wild: .5, most: 5, crowd: 12, bite: 4, chests: 2, full: 14, heal: .4 }   // a Fellowship: points to reach, and the raids that come for its altars
};
const ALTARNAMES = ['HELLFIRE ALTAR', 'CRYSTAL NEXUS', 'ANCIENT IDOL', 'ALTAR OF THE DEAD', 'CURSED ANCHOR', 'SACRED OBELISK', 'GREAT FORGE', 'DRAGON SHRINE', 'WITCH CAULDRON', 'BLOOD CHALICE', 'SEA THRONE', 'ARCANE ORRERY', 'IRON THRONE', 'BROOD ALTAR', 'STAR ALTAR', 'JESTER STAGE', 'DIMENSIONAL NEXUS'];
// a creature or shot that belongs to a warrior or to a friend of theirs
const ours = (p, e) => !!(p && p.isPlayer && e && e.lord >= 0 && (p.id === e.lord || allied(p, G.players[e.lord])));
const Royale = {
  // ---------- the maze: three strongholds, called by shapeWorld() ----------
  shape(W, r, clear) {
    const t = W.t, D = STARTS.map(s => Vaults.walk(t, [[s.x, s.y]])), far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); let best = null, bs = 1e9;
    for (let n = 0; n < ROYALE.tries && bs > 4; n++) {
      const L = []; for (let i = 0; i < ROYALE.altars; i++) for (let k = 0; k < 50 && L.length === i; k++) { const q = [5 + 2 * r.int(0, 18), 5 + 2 * r.int(0, 10)]; if (q[0] > 16 && q[0] < 30 && q[1] > 8 && q[1] < 22) continue; if (L.every(o => far(o, q) >= ROYALE.spaced) && STARTS.every(s => far([s.x, s.y], q) >= ROYALE.clear) && D[0][q[1] * MW + q[0]] >= 0) L.push(q); }
      if (L.length < ROYALE.altars) continue; const v = D.map(d => Math.min(...L.map(q => d[q[1] * MW + q[0]]))), all = D.map(d => L.reduce((a, q) => a + d[q[1] * MW + q[0]], 0) / 3), gap = l => Math.max(...l) - Math.min(...l), s = gap(v) + gap(all) * .4;
      if (s < bs) { bs = s; best = L; }   // no corner starts much closer than another
    }
    if (!best) best = [[9, 15], [37, 15], [23, 25]]; best.forEach(([x, y]) => clear(x, y, 2)); W.altars = best; W.fair = bs; W.chambers = best.slice();
    W.items = W.items.filter(it => best.every(q => far(q, [it.x, it.y]) > 2)); W.keep = new Set(); for (const [x, y] of best) for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) W.keep.add((y + j) * MW + x + i);   // nothing falls onto an altar
  },

  // ---------- the start ----------
  setup() {
    G.sched = G.sched.filter(e => !['guardian', 'final', 'mystickey', 'goldkey', 'awake'].includes(e[1]));
    G.royale = { altars: G.W.altars.map(([x, y]) => ({ x, y, lord: -1, hp: 0, by: -1, t: 0, at: -99, fell: -99, struck: -99 })), total: -1, totalAt: -99, raid: -99 };
    G.royalePlan = { beat: 1, stock: ROYALE.renew, turn: 0, raidT: ROYALE.stage.raid[0], map: [], tick: 0 };
    for (const p of G.players) { p.ms = 0; p.relic = 0; p.raised = 0; p.broke = 0; } G.items = G.items.filter(i => i.type !== 'relic');
    if (G.stage) G.budget = Math.round(G.budget * ROYALE.stage.wild); else { G.budget = ROYALE.wild; announce('RAISE AN ALTAR. COMMAND THE DUNGEON!', 3); }
    while (monsterThreat() > G.budget) { const i = G.enemies.findIndex(e => !e.altar); if (i < 0) break; G.enemies.splice(i, 1); }
    for (let i = 0; i < (G.stage ? ROYALE.stage : ROYALE).chests; i++) Royale.chest(); Royale.bearer(); Royale.maps();
  },
  name: () => ALTARNAMES[G.worldIdx] || ALTARNAMES[0],
  // ---------- who belongs to whom ----------
  side: e => e.lord >= 0 ? G.coop || G.friendly ? 10 + G.players[e.lord].team : e.lord : -1,
  feud: (e, o) => e !== o && Royale.side(e) !== Royale.side(o),
  wild: () => G.enemies.reduce((n, e) => n + (e.lord >= 0 ? 0 : 1), 0),
  held(p) { let n = 0; for (const a of G.royale.altars) if (a.lord >= 0 && ours(p, a)) n++; return n; },
  asleep: () => G.royale.altars.filter(a => a.lord < 0),
  altar(i) { return G.enemies.find(e => e.altar === i + 1); },
  best(p) { let n = 0; for (const q of G.players) if (q !== p && !allied(p, q)) n = Math.max(n, q.ms); return n; },

  // ---------- relics ----------
  // somewhere in reach, away from the altars and from every warrior
  spot() {
    const walk = Vaults.walk(G.t, [[STARTS[0].x, STARTS[0].y]]), P = G.players.filter(p => p.alive && !p.escaped), away = (x, y, l) => Math.min(99, ...l.map(q => Math.abs(q[0] - x) + Math.abs(q[1] - y)));
    const lying = G.W.chests.filter(c => c.kind === 'ancient' && !c.state).map(c => [c.x, c.y]).concat(G.items.filter(i => i.type === 'artifact').map(i => [i.x / TS, i.y / TS]));
    let best = null, bs = -1; const pool = mrand.shuffle(dropPool(false).filter(([x, y]) => walk[y * MW + x] >= 0)).slice(0, 26), at = P.map(p => [tx(p), ty(p)]);
    for (const [x, y] of pool) { const s = Math.min(9, away(x, y, at)) + Math.min(8, away(x, y, G.W.altars)) + Math.min(12, away(x, y, lying)); if (s > bs) { bs = s; best = [x, y]; } } return best;
  },
  chest() { const q = Royale.spot(); if (!q) return; G.W.chests.push({ x: q[0], y: q[1], state: 0, kind: 'ancient' }); G.fx.push({ k: 'ring', x: q[0] * TS + 8, y: q[1] * TS + 8, t: .5 }); },
  bearer() {
    const q = Royale.spot(), wp = worldPop(), L = [...wp.e, ...wp.p].filter(id => BEST[id].at && BEST[id].act !== 'flee' && BEST[id].tier >= 2); if (!q || !L.length) return;
    const e = spawnEnemy(L.find(id => BEST[id].tier >= 3) || L[0], q[0], q[1], true); if (!e) return; e.bears = 1; e.loot = ['artifact']; e.hp = e.maxhp = Math.round(ROYALE.bearer * (G.hpMul || 1)); if (e.st === 'dormant') e.st = 'move';
  },
  waiting: () => G.items.filter(i => i.type === 'artifact').length + G.players.filter(p => p.relic).length + G.W.chests.filter(c => c.kind === 'ancient' && !c.state).length + G.enemies.filter(e => e.bears).length,
  opened(c) { if (c.kind !== 'ancient') return false; tileItem('artifact', c.x, c.y); tileItem(mrand.pick(['heart', 'crystal', 'power']), c.x, c.y, true); return true; },
  take(p) { if (p.relic) return false; p.relic = 1; sfx('unlock'); floatText(p.x, p.y - 14, 'RELIC!', 2); return true; },
  stock(dt) {
    const P = G.royalePlan; if (Royale.waiting() >= ROYALE.spare) { P.stock = ROYALE.renew; return; } if ((P.stock -= dt) > 0) return;
    P.stock = ROYALE.renew; if (P.turn++ % 2) { Royale.bearer(); announce('A RELIC BEARER ROAMS THE MAZE!', 2); } else { Royale.chest(); announce('AN ANCIENT CHEST RISES!', 2); } sfx('secret');
  },

  // ---------- altars ----------
  beside: (p, a) => Math.abs(tx(p) - a.x) <= ROYALE.near && Math.abs(ty(p) - a.y) <= ROYALE.near,
  waking(p) { return !!p.relic && p.alive && G.royale.altars.some(a => a.lord < 0 && Royale.beside(p, a)); },
  offer(dt) {
    for (const p of G.players) if (p.relic && !p.alive) { spawnItem('artifact', p.safeX || p.x, p.safeY || p.y); p.relic = 0; }   // it falls with its carrier
    G.royale.altars.forEach((a, i) => {
      if (a.lord >= 0) return; let q = a.by >= 0 ? G.players[a.by] : null; if (!q || !Royale.waking(q) || !Royale.beside(q, a)) q = G.players.find(p => Royale.waking(p) && Royale.beside(p, a)) || null;
      if (!q) { a.by = -1; a.t = 0; return; } if (a.by !== q.id) { a.by = q.id; a.t = 0; sfx('ult_charge'); } if ((a.t += dt) >= ROYALE.raise) Royale.raise(q, i);
    });
  },
  raise(p, i) {
    const a = G.royale.altars[i], e = spawnEnemy('portal', a.x, a.y, false); if (!e) return null; p.relic = 0; p.raised++; a.lord = p.id; a.by = -1; a.t = 0; a.at = G.time;
    e.portal = 1; e.altar = i + 1; e.lord = p.id; e.elite = false; e.aware = true; e.st = 'move'; e.hx = e.x; e.hy = e.y; e.pts = 300; e.hp = e.maxhp = a.hp = a.max = Math.round(ROYALE.hp * (G.stage ? ROYALE.stage.hp : 1)); e.spawnT = ROYALE.first;
    G.shake = .5; sfx('ult'); sfx('chest'); G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .5 }); announce(PNAME(p) + ' RAISES THE ' + Royale.name() + '!', 2.4); Royale.count();
    if (G.stage) for (const q of G.players) if (q.team === 0 && q.alive && !q.escaped) { q.hp = Math.min(q.maxhp, q.hp + Math.round(q.maxhp * ROYALE.stage.heal)); floatText(q.x, q.y - 14, 'RALLY!', 2); }   // the Fellowship takes heart
    return e;
  },
  // what an altar does, instead of updatePortal()
  portal(e, dt) {
    const a = G.royale.altars[e.altar - 1]; e.x = e.hx; e.y = e.hy; if (e.hp < a.hp) a.struck = G.time; a.hp = Math.max(0, e.hp); if ((e.spawnT -= dt) > 0) return;
    let all = 0, kin = 0, near = 0; for (const m of G.enemies) if (m.lord >= 0 && !m.altar) { all++; if (m.brood === e.altar) { kin++; near += m.duty; } } const cap = G.stage ? ROYALE.stage : ROYALE; if (kin >= cap.most || all >= cap.crowd) { e.spawnT = 1; return; } e.spawnT = ROYALE.every;
    const L = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if ((x || y) && !solidT(a.x + x, a.y + y)) L.push([a.x + x, a.y + y]); if (!L.length) return; const [x, y] = mrand.pick(L), wp = worldPop(), fit = id => (BEST[id].at || BEST[id].contact) && BEST[id].act !== 'flee' && BEST[id].det > 0, P = wp.p.filter(fit), E = wp.e.filter(fit), strong = mrand.chance(ROYALE.elite);
    const m = spawnEnemy(mrand.pick(strong && E.length ? E : P.length ? P : E), x, y, false); if (!m) return; m.lord = e.lord; m.brood = e.altar; m.duty = near * 2 <= kin ? 1 : 0; m.home = { x: a.x, y: a.y }; m.aware = true; m.st = 'move'; m.pts = 15; m.summoned = true;   // half stand guard, half go hunting
    if (G.hpMul) m.hp = m.maxhp = Math.round(m.maxhp / G.hpMul * (1 + (G.hpMul - 1) * .5)); if (strong && !E.length) { m.elite = true; m.hp = m.maxhp *= 2; } G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .35 }); sfx('monster_spawn');
  },
  // called before a dead monster's own reward: true when it was part of an army and that is all there is to it
  fallen(e, owner) {
    if (!(e.lord >= 0)) return false; if (owner && owner.isPlayer) { owner.stats.kills++; addScore(owner, e.pts, true); } if (!e.altar) return true;
    const S = G.royale, a = S.altars[e.altar - 1], was = G.players[e.lord]; a.lord = -1; a.hp = 0; a.by = -1; a.t = 0; a.fell = G.time; if (owner && owner.isPlayer) owner.broke++;
    for (const m of G.enemies) if (m.brood === e.altar && m.lord >= 0) { m.lord = -1; m.brood = 0; m.duty = 0; m.home = { x: m.ttx, y: m.tty }; m.aware = true; G.fx.push({ k: 'spark', x: m.x, y: m.y, t: .3 }); }   // nobody commands them now
    G.shake = .6; sfx('boom'); sfx('collapse'); G.fx.push({ k: 'boom', x: e.x, y: e.y, t: .3 }, { k: 'ring', x: e.x, y: e.y, t: .5 }); for (const t of ['heart', 'crystal']) tileItem(t, a.x, a.y, true); Hour.give(e.x, e.y, 10);
    announce(PNAME(was) + ' LOSES AN ALTAR!', 2.2); Royale.count(); return true;
  },
  // a warrior brought down by somebody's army
  credit(lord, p) { const q = G.players[lord]; if (!q || q === p) return; q.ms += ROYALE.kill; addScore(q, ROYALE.kill); q.reaped = (q.reaped || 0) + 1; floatText(p.x, p.y - 24, '+' + ROYALE.kill + ' DOMINION', 2); if (!G.banner) announce(PNAME(q) + "'S ARMY STRIKES DOWN " + PNAME(p) + '!', 1.8); },
  // Total Dominion begins and ends here
  count() {
    const S = G.royale, l = S.altars[0].lord, full = l >= 0 && S.altars.every(a => a.lord >= 0 && ours(G.players[l], a)); if (full && S.total < 0) { S.total = l; S.totalAt = G.time; sfx('win'); G.shake = .7; announce(G.coop ? 'TOTAL DOMINION!' : PNAME(G.players[l]) + ': TOTAL DOMINION!', 3); } else if (!full && S.total >= 0) { S.total = -1; announce('THE DOMINION IS BROKEN!', 2.2); }
  },

  // ---------- every step ----------
  tick(dt) {
    if (G.over) return false; const S = G.royale, P = G.royalePlan; Royale.offer(dt); Royale.stock(dt); if ((P.tick -= dt) <= 0) { P.tick = 2; Royale.maps(); }
    if ((P.beat -= dt) <= 0) {
      P.beat += 1; const by = {}; for (const a of S.altars) if (a.lord >= 0) { const k = Royale.side(a); (by[k] || (by[k] = [])).push(a); }
      for (const k in by) { const L = by[k], n = L.length, sum = ROYALE.rate[n]; L.forEach((a, i) => { const v = Math.floor(sum * (i + 1) / n) - Math.floor(sum * i / n), p = G.players[a.lord]; p.ms += v; addScore(p, v); floatText(a.x * TS + 8, a.y * TS - 22, '+' + v, 2); }); }   // the altars of one side pay its whole rate between them
    }
    if (G.stage) Royale.raids(dt); return false;
  },
  // in an expedition the dungeon wants its altars back
  raids(dt) {
    const S = G.royale, P = G.royalePlan, up = S.altars.filter(a => a.lord >= 0); if (!up.length) { P.raidT = Math.max(P.raidT, 9); return; } if ((P.raidT -= dt) > 0) return; const n = Math.min(5, G.goal.n || 0), k = ROYALE.stage.raid; P.raidT = k[0] + (k[1] - k[0]) * n / 5;
    const a = up[mrand.int(0, up.length - 1)], wp = worldPop(), M = P.map[S.altars.indexOf(a)], L = dropPool(false).filter(([x, y]) => { const d = M ? M[idx(x, y)] : -1; return d >= 10 && d <= 24; }), fit = id => BEST[id].at && BEST[id].act !== 'flee'; if (!L.length || Royale.wild() > ROYALE.stage.full) return; const [x, y] = mrand.pick(L), size = ROYALE.stage.party;
    for (let i = 0; i < size; i++) { const big = i === 0 && wp.e.filter(fit).length, pool = (big ? wp.e : wp.p).filter(fit), m = spawnEnemy(mrand.pick(pool.length ? pool : wp.e), x + (i % 3) - 1, y + ((i / 3) | 0), false) || spawnEnemy(mrand.pick(pool.length ? pool : wp.e), x, y, false); if (m) { m.raid = 1; m.aware = true; m.st = 'move'; } }
    S.raid = G.time; announce('RAIDERS MARCH ON YOUR ALTAR!', 2.2); sfx('warn');
  },

  // ---------- how the monsters choose, instead of targetInfo() ----------
  maps() { const S = G.royale, P = G.royalePlan; P.map = S.altars.map(a => bfs(a.x, a.y, (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT, 400).dist); },
  seen: new WeakMap(),
  field(o) { const k = idx(tx(o), ty(o)); let c = Royale.seen.get(o); if (!c || c.k !== k || G.time - c.t > 1) { c = { k, t: G.time, d: bfs(tx(o), ty(o), (x, y) => !solidT(x, y), ROYALE.see + 3).dist }; Royale.seen.set(o, c); } return c.d; },
  prey(e) {
    const x = e.ttx, y = e.tty, at = idx(x, y), army = e.lord >= 0, S = G.royale, H = e.home, stays = q => !e.duty || Math.abs(tx(q) - H.x) + Math.abs(ty(q) - H.y) <= ROYALE.guard; let best = null;
    const put = (p, dist, field, more, sure, i) => { const s = dist + more; if (!best || s < best.s) best = { s, p, dist, man: Math.abs(tx(p) - x) + Math.abs(ty(p) - y), field, sure, i }; };
    for (let i = 0; i < 4; i++) { const p = G.players[i]; if (!p || !p.alive || p.escaped || unseen(p) || p.hideT > 0 || ours(p, e) || !stays(p)) continue; const df = G.df[i]; let d = df ? df.dist[at] : -1; if (d < 0) d = e.phasing || e.b.phase ? Math.abs(tx(p) - x) + Math.abs(ty(p) - y) : 999; if (army && d > 14 || e.raid && d > 2) continue; put(p, d, df && df.dist, p.relic ? -3 : 0, army, i); }
    let o = null, bd = ROYALE.see + 1; for (const m of G.enemies) if (!m.altar && m.hp > 0 && Royale.feud(e, m) && stays(m)) { const d = Math.abs(tx(m) - x) + Math.abs(ty(m) - y); if (d < bd) { bd = d; o = m; } } if (o) { const f = Royale.field(o), d = f[at]; if (d >= 0) put(o, d, f, 1, true); }
    S.altars.forEach((a, i) => { if (a.lord < 0 || e.duty || !Royale.feud(e, a)) return; const f = G.royalePlan.map[i], d = f ? f[at] : -1; if (d < 0 || !army && !e.raid && d > 5) return; const t = Royale.altar(i); if (t) put(t, d, f, e.raid ? -6 : 4, true); });
    return best;
  },
  // one monster strikes another, or an altar
  claw(e, o, dmg) {
    if (!(o.hp > 0) || o.altar && !(e.lord >= 0) && !e.raid && !G.stage && Math.random() < .5) return false; const k = dmg >= 3 ? 1 : 0, bite = o.altar && G.stage && !(e.lord >= 0) ? ROYALE.stage.bite : 1; if (o.shield > 0) { sfx('block'); return false; }
    o.hp -= (o.altar ? ROYALE.chip : ROYALE.claw)[k] * bite; o.flash = .15; o.noHurt = 0; if (o.st === 'dormant') { o.st = 'move'; o.aware = true; } G.fx.push({ k: 'hit', x: o.x, y: o.y, t: .18 }); if (o.hp <= 0) killEnemy(o, null); return true;
  },

  // ---------- computer warriors ----------
  wish(p, consider) {
    const S = G.royale, well = p.hp > p.maxhp * .35, sleep = Royale.asleep(), mine = Royale.held(p), top = Royale.best(p);
    if (p.relic) for (const a of sleep) consider(a.x, a.y, 4000, 'item');
    if (!p.relic) { for (const it of G.items) if (it.type === 'artifact') consider(Math.floor(it.x / TS), Math.floor(it.y / TS), 900, 'item'); for (const c of G.W.chests) if (c.kind === 'ancient' && !c.state) consider(c.x, c.y, 800, 'chest'); if (well) for (const e of G.enemies) if (e.bears) consider(tx(e), ty(e), 480, 'fight'); }
    if (well) S.altars.forEach(a => { if (a.lord < 0) return; if (ours(p, a)) { if (G.time - a.struck < 3) consider(a.x, a.y, 420, 'item'); return; } const l = G.players[a.lord]; consider(a.x, a.y, (sleep.length && !p.relic ? 400 : 720) * (l.ms >= top ? 1.35 : 1) * (S.total >= 0 ? 1.6 : 1) * (mine ? .9 : 1.1), 'fight'); });
    if (well) for (const q of G.players) if (q !== p && q.alive && q.relic && !allied(p, q)) consider(tx(q), ty(q), 380, 'fight');
  },
  ally(p, B) {
    const L = G.players[G.me], S = G.royale, at = (x, y) => B.dist[idx(x, y)], well = p.hp > p.maxhp * .3; let near = null, nd = 5; for (const e of G.enemies) if (!ours(p, e) && e.st !== 'dormant') { const d = at(tx(e), ty(e)); if (d >= 0 && d < nd) { nd = d; near = e; } }
    if (p.relic) { let b = null, bd = 1e9; for (const a of Royale.asleep()) { const d = at(a.x, a.y); if (d >= 0 && d < bd) { bd = d; b = a; } } if (b) return [b.x, b.y, 'item']; }
    for (const q of G.players) if (q.team === 0 && !q.alive && !q.escaped && (q.revived || 0) < 1) { const d = at(tx(q), ty(q)); if (d >= 0 && d < 24) return [tx(q), ty(q), 'revive']; }
    if (!well) { let h = null, hd = 30; for (const it of G.items) if (it.type === 'heart') { const d = at(Math.floor(it.x / TS), Math.floor(it.y / TS)); if (d >= 0 && d < hd) { hd = d; h = it; } } if (h) return [Math.floor(h.x / TS), Math.floor(h.y / TS), 'item']; }
    if (near && p.hp > p.maxhp * .15) return [tx(near), ty(near), 'fight'];
    const pick = (l, more) => { let b = null, bs = 1e9; for (const q of l) { const d = at(q[0], q[1]); if (d < 0) continue; const s = d - (L.alive && L !== p ? .4 * (Math.abs(tx(L) - q[0]) + Math.abs(ty(L) - q[1])) : 0) + (more || 0); if (s < bs) { bs = s; b = q; } } return b; };   // rather the one the leader is not going for
    if (Royale.asleep().length > G.players.filter(q => q.team === 0 && q.alive && q.relic).length) { const l = G.items.filter(i => i.type === 'artifact').map(i => [Math.floor(i.x / TS), Math.floor(i.y / TS), 'item']).concat(G.W.chests.filter(c => c.kind === 'ancient' && !c.state).map(c => [c.x, c.y, 'chest']), G.enemies.filter(e => e.bears).map(e => [tx(e), ty(e), 'fight'])); const g = pick(l); if (g) return g; }
    for (const it of G.items) if (it.type === 'hourglass') { const x = Math.floor(it.x / TS), y = Math.floor(it.y / TS), d = at(x, y); if (d >= 0 && d < 20) return [x, y, 'item']; }
    let w = null; for (const a of S.altars) if (a.lord >= 0 && (!w || a.struck > w.struck || a.struck === w.struck && a.hp < w.hp)) w = a; return w && at(w.x, w.y) > 3 ? [w.x + (p.id % 2 ? 1 : -1), w.y, 'hold'] : null;   // stand by the altar that was struck last
  },

  // ---------- words ----------
  marks(me) { const out = G.royale.altars.map(a => [a.x * TS + 8, a.y * TS + 8, a.lord >= 0 ? PCOL[a.lord] : G.pal[2]]); if (me && !me.relic) for (const e of G.enemies) if (e.bears) out.push([e.x, e.y, G.pal[2]]); for (const c of G.W.chests) if (c.kind === 'ancient' && !c.state) out.push([c.x * TS + 8, c.y * TS + 8, G.pal[2]]); return out; },
  sum: () => G.players.reduce((n, p) => n + (p.team === 0 ? p.ms : 0), 0),
  line(p) { const n = Royale.held(p); return 'DOMINION ' + (G.stage ? Math.min(Royale.sum(), G.goal.need) + '/' + G.goal.need : p.ms) + (n ? '  +' + ROYALE.rate[n] : ''); },
  tip(p) { return p.relic ? 'CARRY THE RELIC TO A SLEEPING ALTAR AND STAY BESIDE IT FOR A MOMENT' : Royale.held(p) ? 'ONLY ALTARS AND THEIR ARMIES EARN POINTS. MORE ALTARS PAY MUCH MORE' : 'RELICS LIE IN ANCIENT CHESTS AND WITH RELIC BEARERS. BRING ONE TO AN ALTAR'; },
  result: p => 'ALTARS RAISED ' + (p.raised || 0) + '  BROKEN ' + (p.broke || 0) + '  KILLS BY ARMY ' + (p.reaped || 0)
};
