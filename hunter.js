'use strict';
// ===== Monster Hunter: the Mystic Crystal Hunt. Hostile monsters pay at once. Peaceful Mystic Monsters are weakened, set apart and caught in =====
// thrown crystals, and what a crystal is worth is only known when the horn has sounded.
// G.hunt is what everyone may know (it is sent to other devices). G.huntPlan stays on the host: the potency of every creature, what comes next,
// and the record of every crystal. Computer warriors read only G.hunt and what stands in the maze.
const HUNT = {
  note: 7, lead: .9, cash: [.35, .35, .5, .9], rows: 9,   // seconds: a catch on the screen, the leaderboard before the first crystal is cashed, each one after that by rarity; lines on the board
  start: 1, cap: 3, floor: 4, supply: 45, supplyTo: 3, chest: .35, crate: .05, elite: .5, air: 70,            // empty crystals
  flight: .4, radius: 24, bind: .8, reform: 1, tap: 3, far: 5, aimAt: .16, aimUp: 3, bump: 9, gap: .35,        // the throw
  ready: .5, low: .25, pot: [.95, 1.05], pure: [1, .75, .5, .25, .15, .1], more: .6, bond: 1.15, legendKill: 800, pay: 2,   // what it is worth
  open: 2, quest: [3, .7], wait: [35, 45], most: 4, least: 5, legend: .6, far0: 9, room: 16,                                   // when they arrive
  walk: .42, flee: .85, burst: 1.3, burstT: .7, burstCd: 2.6, fleeFor: 4, rest: .9, run: 3.2, calm: 5, near: 4,   // how they move, as a part of the slowest warrior
  // no blow ends a Mystic: in any short moment it can lose only this part of its health. Most are sturdy, some frail, some mighty
  blow: .7, natures: { frail: { odds: .15, hp: 1.15, cap: .45 }, sturdy: { odds: .65, hp: 1.6, cap: .3 }, mighty: { odds: .2, hp: 2.4, cap: .22, mend: .05, after: 4 } },
  goal: [2500, 2500, 2500, 3200, 3200, 3200, 4000, 4000], over: 500, overUp: .05, overMax: .25
};
const HSTYLES = ['aggressive', 'precision', 'opportunist', 'legendary', 'cautious'];
const HSTYLE = {
  aggressive: { foes: 1.35, prey: [.5, .7, .9, 1.4], ord: 2, wait: 1, spare: false }, precision: { foes: .8, prey: [1, 1.2, 1.4, 1.7], ord: 0, wait: 5, spare: true }, opportunist: { foes: 1, prey: [.9, 1, 1.2, 1.6], ord: 3, wait: 0, spare: true },
  legendary: { foes: .8, prey: [.5, .8, 1.3, 2.6], ord: 1, wait: 3, spare: true }, cautious: { foes: .7, prey: [1, 1.1, 1, 1.2], ord: 0, wait: 6, spare: true }
};
const SECTOR = ['NORTH WEST', 'NORTH', 'NORTH EAST', 'WEST', 'HEART', 'EAST', 'SOUTH WEST', 'SOUTH', 'SOUTH EAST'];

const Hunter = {
  // ---------- small questions ----------
  sp: e => SPECIES[e.my],
  mystic: e => e.my !== undefined,
  ready: e => e.my !== undefined && e.hp > 0 && e.hp <= e.maxhp * HUNT.ready,
  prey: () => G.enemies.filter(e => e.my !== undefined),
  foes: () => G.enemies.reduce((n, e) => n + (e.my === undefined ? 1 : 0), 0),
  left: () => G.dur + G.bonusTime - G.time,
  // ordinary living hostile monsters: they spoil a crystal, but never fill one
  common: e => e.my === undefined && e.hp > 0 && !e.boss && !e.guardian && !e.portal && !e.decoy && !e.quarry && !(e.turnT > 0),
  sector: (x, y) => Math.min(2, Math.floor(y * 3 / MH)) * 3 + Math.min(2, Math.floor(x * 3 / MW)),

  // ---------- what a crystal is worth ----------
  purity: n => HUNT.pure[Math.min(5, n)],
  bond(sp) { for (const a of sp) for (const b of sp) if (a !== b && SPECIES[a].mates.includes(b)) return true; return false; },
  kind: (sp, ord) => (ord ? 'IMPURE ' : 'PURE ') + (sp.length === 1 ? 'MYSTIC' : sp.length === 2 ? 'RESONANT' : 'CONVERGENCE') + ' CRYSTAL',
  // the strongest in full, a part of every other, once a bonus for creatures that answer each other; never more than each caught alone. Rounded once, at the end
  worth(sp, pot, ord) { const v = sp.map((s, i) => SPECIES[s].value * pot[i]), sum = v.reduce((a, b) => a + b, 0), top = Math.max(...v), all = (top + (sum - top) * HUNT.more) * (Hunter.bond(sp) ? HUNT.bond : 1); return Math.round(Math.min(sum, all) * Hunter.purity(ord)); },

  // ---------- the start of a round ----------
  setup() {
    const slow = Math.min(...CLASSES.map(c => c.speed || 1)) * 64, k = G.dur / 300;
    G.hunt = { throws: [], binds: [], duds: [], note: null, legend: null, came: 0, got: 0, met: false, result: null, places: null };
    G.huntPlan = { id: G.seed.toString(36) + '-' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36), pot: new Map(), book: [], n: 0, tick: 0, slow, k, next: 0, bag: [], last: [], legendAt: G.dur * HUNT.legend, supplyAt: HUNT.supply * k, airAt: HUNT.air * k, seen: [], clean: !G.lab && !G.bossFight, log: { spawn: 0, legend: 0, killed: 0, lost: 0, throws: 0, duds: 0, ordinary: 0 } };
    G.players.forEach((p, i) => { p.xtal = HUNT.start; p.sec = 0; p.aimT = 0; p.aimN = 0; p.thrT = 0; p.hk = null; }); const L = mrand.shuffle(HSTYLES.slice()); G.players.forEach((p, i) => { p.hk = L[i % L.length]; });
    for (let i = 0; i < HUNT.floor; i++) Hunter.supply(true); for (let i = 0; i < (G.stage ? HUNT.quest[0] : HUNT.open); i++) Hunter.arrive(false);   // three hunters on one side meet more of them, or a stage could not be won
    G.huntPlan.next = Hunter.wait();
  },
  wait: () => G.time + (HUNT.wait[0] + Math.random() * (HUNT.wait[1] - HUNT.wait[0])) * G.huntPlan.k * (G.stage ? HUNT.quest[1] : 1),

  // ---------- arrivals ----------
  // every kind that is not legendary comes by once before any comes again; a lesser one opens the hunt
  draw() { const P = G.huntPlan, w = G.worldIdx * 6; if (!P.bag.length) { P.bag = [0, 1, 2, 3, 4]; for (let i = 4; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [P.bag[i], P.bag[j]] = [P.bag[j], P.bag[i]]; } if (!P.log.spawn) { const i = P.bag.findIndex(k => k < 3), [k] = P.bag.splice(i, 1); P.bag.push(k); } } return w + P.bag.pop(); },
  // safe connected floor with room to run, away from everybody, and not where the last one appeared
  spot() {
    const S = Vaults.walk(G.t, [[STARTS[0].x, STARTS[0].y]]), who = G.players.filter(p => p.alive), last = G.huntPlan.last; let best = null, bs = -1e9;
    const pool = mrand.shuffle(dropPool(false).filter(([x, y]) => S[idx(x, y)] >= 0 && !G.haz[idx(x, y)])).slice(0, 60);
    for (const [x, y] of pool) {
      const near = Math.min(...who.map(p => Math.abs(tx(p) - x) + Math.abs(ty(p) - y)), 40); let room = 0; const R = bfs(x, y, Hunter.step, 5).dist; for (let j = Math.max(0, y - 5); j <= Math.min(MH - 1, y + 5); j++) for (let i = Math.max(0, x - 5); i <= Math.min(MW - 1, x + 5); i++) if (R[idx(i, j)] >= 0) room++;
      const s = (near >= HUNT.far0 ? 30 : near * 3) + Math.min(room, 26) + (room >= HUNT.room ? 14 : 0) + (last.length ? Math.min(14, ...last.map(q => Math.abs(q[0] - x) + Math.abs(q[1] - y))) : 0) - G.enemies.filter(e => Math.abs(e.ttx - x) + Math.abs(e.tty - y) < 3).length * 3; if (s > bs) { bs = s; best = [x, y]; }
    }
    return best;
  },
  arrive(legend, id, at) {
    const P = G.huntPlan, n = id !== undefined ? id : legend ? G.worldIdx * 6 + 5 : Hunter.draw(), S = SPECIES[n], q = at || Hunter.spot(); if (!q) return null;
    const rate = G.eliteRate; G.eliteRate = 0; const e = spawnEnemy(S.base, q[0], q[1], false); G.eliteRate = rate; if (!e) return null;
    delete e.lv; const B = BEST[S.base]; e.b = Object.assign({}, B, { armor: 0, frontArmor: 0, shieldCycle: 0, phase: 0, regen: 0, contact: 0, fleeHurt: 0, smash: 0, thief: 0, fireWeak: 0, heavyWeak: 0, loot: 0, sz: 1 });
    e.my = n; e.mid = ++P.n; e.sz = 1; e.hw = Math.max(5, Math.min(7, B.hw)); e.nature = Hunter.nature(S.rare === 3); e.hp = e.maxhp = Math.round(S.hp * HUNT.natures[e.nature].hp * Math.min(1.25, G.hpMul || 1)); e.dmg = 1; e.tier = [2, 3, 4, 5][S.rare]; e.pts = [100, 200, 300, 800][S.rare]; e.spd = P.slow; e.st = 'move'; e.aware = false; e.home = { x: e.ttx, y: e.tty };
    e.mood = 'calm'; e.moodT = 0; e.runT = 0; e.burstCd = 0; e.skillCd = 0; e.brace = 0; e.quiet = 9; e.lost = 0;
    P.pot.set(e.mid, HUNT.pot[0] + Math.random() * (HUNT.pot[1] - HUNT.pot[0])); P.last.unshift([e.ttx, e.tty]); P.last.length = Math.min(3, P.last.length); P.log.spawn++; G.hunt.came++; P.seen.push({ mid: e.mid, sp: n, f: 0 });
    G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .35 });
    if (S.rare === 3) { P.log.legend++; G.hunt.legend = { sp: n, sec: Hunter.sector(e.ttx, e.tty), at: G.time }; announce('A LEGENDARY ' + S.name + ' WAKES IN THE ' + SECTOR[G.hunt.legend.sec] + '!', 4); sfx('secret'); } else if (G.time > 1) { announce(e.nature === 'sturdy' ? 'A MYSTIC MONSTER WANDERS IN' : e.nature === 'frail' ? 'A FRAIL MYSTIC: GO GENTLY' : 'A MIGHTY MYSTIC: WEAKEN IT AND THROW FAST', 1.8); sfx('secret'); }
    cry(e, 'v_');
    return e;
  },
  pace() {
    const P = G.huntPlan, live = Hunter.prey().length;
    if (P.legendAt !== null && G.time >= P.legendAt) { P.legendAt = null; Hunter.arrive(true); }
    if (G.time >= P.next) { if (live < HUNT.most) { Hunter.arrive(false); P.next = Hunter.wait(); } else P.next = G.time + 3; }
    const H = G.hunt.legend; if (H) { const e = G.enemies.find(q => q.my === H.sp); if (!e) G.hunt.legend = null; else if (G.time - H.at > 12) { H.at = G.time; H.sec = Hunter.sector(e.ttx, e.tty); } }   // a coarse corner of the maze, now and then, never a place
  },

  // ---------- empty crystals ----------
  lying: () => G.items.filter(i => i.type === 'mcrystal').length + G.hunt.duds.length + G.drops.reduce((n, d) => n + (d.content ? d.content.filter(c => c === 'mcrystal').length : 0), 0),
  // one on open floor, away from the others, the same walk for everyone as far as it goes
  supply(first) {
    const S = Vaults.walk(G.t, STARTS.map(s => [s.x, s.y])), L = G.items.filter(i => i.type === 'mcrystal'), used = new Set(G.items.map(i => idx(Math.floor(i.x / TS), Math.floor(i.y / TS)))); let best = null, bs = -1;
    for (const [x, y] of mrand.shuffle(dropPool(false)).slice(0, 90)) { const d = S[idx(x, y)]; if (d < 4 || used.has(idx(x, y)) || G.haz[idx(x, y)]) continue; const s = Math.min(22, ...L.map(i => Math.abs(i.x / TS - x) + Math.abs(i.y / TS - y))) - (first && d > 22 ? d - 22 : 0) + Math.min(6, ...G.players.map(p => p.alive ? Math.abs(tx(p) - x) + Math.abs(ty(p) - y) : 9)); if (s > bs) { bs = s; best = [x, y]; } }
    if (!best) return null; if (!first) G.fx.push({ k: 'ring', x: best[0] * TS + 8, y: best[1] * TS + 8, t: .35 }); return spawnItem('mcrystal', best[0] * TS + 8, best[1] * TS + 8);
  },
  stock() {
    const P = G.huntPlan, n = G.players.filter(p => !p.out && !p.escaped).length;
    if (G.time >= P.supplyAt) { P.supplyAt = G.time + HUNT.supply * P.k; if (Hunter.lying() < n) for (let i = 0; i < HUNT.supplyTo; i++) Hunter.supply(); }
    if (G.time >= P.airAt) { P.airAt = G.time + HUNT.air * P.k; const pool = dropPool(false); if (pool.length) { const [x, y] = mrand.pick(pool); G.drops.push({ tx: x, ty: y, t: 3, ph: 0, kind: 'supply', content: ['mcrystal', 'mcrystal'] }); sfx('drop_warn'); } }
    if (!Hunter.lying() && G.players.every(p => !p.alive || !p.xtal) && !G.hunt.throws.length) { P.dry = (P.dry || 0) + 1; if (P.dry > 240) { P.dry = 0; Hunter.supply(); } } else P.dry = 0;   // nobody is ever left without
  },
  take(p) { if ((p.xtal || 0) >= HUNT.cap) return false; p.xtal++; sfx('pick'); floatText(p.x, p.y - 14, '+CRYSTAL', 2); return true; },
  fallen(p) { p.aimT = 0; if (p.xtal > 1) { p.xtal--; Vaults.drop('mcrystal', p.x, p.y); } },
  spill(x, y, chance) { if (mrand.chance(chance)) Vaults.drop('mcrystal', x, y); },

  // ---------- the throw: the same for all sixteen ----------
  // the arc runs along one of eight directions, stops before a wall, breaks on the first weakened Mystic it meets, and never lands in a pit
  path(p, d, n) {
    const sx = DX[d] * DSP[d], sy = DY[d] * DSP[d], prey = G.enemies.filter(Hunter.ready); let x = p.x, y = p.y, lx = x, ly = y, hit = false, met = null;
    for (let i = 0; i < n * TS; i += 2) {
      const a = x + sx * 2, b = y + sy * 2, cx = Math.floor(a / TS), cy = Math.floor(b / TS), px = Math.floor(x / TS), py = Math.floor(y / TS); if (solidT(cx, cy) || cx !== px && cy !== py && solidT(cx, py) && solidT(px, cy)) { hit = true; break; } x = a; y = b;
      if (tileAt(cx, cy) !== T.PIT) { lx = x; ly = y; const e = prey.find(e => Math.hypot(e.x - x, e.y - y) < HUNT.bump); if (e) { met = e; break; } }
    }
    return { x: lx, y: ly, wall: hit, met };
  },
  reach: p => p.aimT > HUNT.aimAt ? Math.min(HUNT.far, HUNT.tap + (p.aimT - HUNT.aimAt) * HUNT.aimUp) : HUNT.tap,
  // auto lock-on for the throw: the nearest weakened Mystic a crystal could reach, and just the strength to reach it
  mark_: p => { if (!lockOn(p)) return null; let best = null, bd = (HUNT.far + .3) * TS; for (const e of G.enemies) if (Hunter.ready(e)) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd && d > 1 && rayClear(p.x, p.y, e.x, e.y)) { bd = d; best = e; } } return best; },
  throwFar(p) { const e = Hunter.mark_(p), n = Hunter.reach(p); return e ? clamp(Math.hypot(e.x - p.x, e.y - p.y) / TS + .3, 1, HUNT.far) : n; },
  // what USE does here: something to open or seal comes first
  other(p) { if (G.W.chests.some(c => c.state === 0 && Math.hypot(c.x * TS + 8 - p.x, c.y * TS + 8 - p.y) < 18)) return true; const x = tx(p) + DX[p.dir], y = ty(p) + DY[p.dir]; return tileAt(x, y) === T.SPAWN && G.W.spawners.some(s => s.x === x && s.y === y && !s.sealed); },
  hand(p, ctl, canAct, dt) {
    p.thrT = Math.max(0, (p.thrT || 0) - dt);
    if (ctl.interact && canAct && !(p.aimT > 0)) { if (p.ai || Hunter.other(p)) { interact(p); return; } if (!(p.xtal > 0)) { if (!(p.lockT > G.time)) { p.lockT = G.time + .8; sfx('locked'); floatText(p.x, p.y - 14, 'NO EMPTY CRYSTAL', 2); } return; } p.aimT = 1e-4; }
    if (!(p.aimT > 0)) return; if (!canAct || p.blocking || p.frozen > 0) { p.aimT = 0; return; }
    const mark = Hunter.mark_(p); if (mark) { setAim(p, dirTo360(mark.x - p.x, mark.y - p.y)); p.aimLock = true; }
    if (ctl.use) { p.aimT += dt; return; } const n = Hunter.throwFar(p); p.aimT = 0; Hunter.toss(p, aimOf(p), n);
  },
  toss(p, d, n) {
    if (G.over || !p.alive || !(p.xtal > 0) || p.thrT > 0) return false; const P = G.huntPlan, q = Hunter.path(p, d, n); p.xtal--; p.thrT = HUNT.gap; P.log.throws++;
    G.hunt.throws.push({ id: ++P.n, p: p.id, by: p.ai ? 0 : 1, x0: p.x, y0: p.y, x: q.x, y: q.y, t: HUNT.flight, at: P.tick, turn: (p.id + P.tick) % 4 }); sfx('shoot'); return true;
  },
  // one look at everything inside the circle that nothing solid stands in front of
  field(x, y) {
    const X = Math.floor(x / TS), Y = Math.floor(y / TS), L = G.enemies.filter(e => e.hp > 0 && !e.gone && Math.hypot(e.x - x, e.y - y) <= HUNT.radius && !solidT(tx(e), ty(e)) && (tx(e) === X && ty(e) === Y || sightClear(X, Y, tx(e), ty(e))));
    return { prey: L.filter(Hunter.ready).sort((a, b) => a.my - b.my || a.mid - b.mid), wild: L.filter(e => e.my !== undefined && !Hunter.ready(e)), foes: L.filter(Hunter.common) };
  },
  land(th) {
    const H = G.hunt, P = G.huntPlan, p = G.players[th.p], F = Hunter.field(th.x, th.y); for (const e of F.wild) { e.flash = .15; floatText(e.x, e.y - 12, 'RESISTS', 2); }
    if (!F.prey.length) { P.log.duds++; H.duds.push({ x: th.x, y: th.y, t: HUNT.reform }); G.fx.push({ k: 'spark', x: th.x, y: th.y, t: .2 }); sfx('block'); return null; }
    const all = F.prey.concat(F.foes), sp = F.prey.map(e => e.my), pot = F.prey.map(e => P.pot.get(e.mid)), ord = F.foes.length, rec = { id: P.id + '.' + (++P.n), p: p.id, who: th.by, cls: p.cls, sp, pot, ord, t: Math.round(G.time) };
    for (const e of all) { const i = G.enemies.indexOf(e); G.enemies.splice(i, 1); e.gone = true; e.hp = 0; P.pot.delete(e.mid); for (const q of G.players) { const L = lockOf(q); if (L.tg === e) L.tg = null; if (L.pin === e) L.pin = null; } }   // out of the fight at once: no loot, no bounty, nothing that waits for a kill
    for (const e of F.prey) Hunter.fate(e.mid, 1); P.book.push(rec); P.log.ordinary += ord; p.sec = (p.sec || 0) + 1; H.got++; addScore(p, 100 * sp.length); H.binds.push({ id: rec.id, p: p.id, x: th.x, y: th.y, t: HUNT.bind, sp, ord, parts: all.slice(0, 10).map(e => ({ id: e.id, my: e.my, x: Math.round(e.x), y: Math.round(e.y) })) });
    H.note = { p: p.id, sp, ord, bond: Hunter.bond(sp), at: G.time }; sfx('unlock'); if (!ord) sfx('win'); G.fx.push({ k: 'ring', x: th.x, y: th.y, t: .35 }); if (sp.some(s => SPECIES[s].rare === 3)) announce(PNAME(p) + ' CAUGHT THE ' + SPECIES[sp.find(s => SPECIES[s].rare === 3)].name + '!', 3); return rec;
  },

  // ---------- every step, after all blows of the step have landed ----------
  tick(dt) {
    const H = G.hunt, P = G.huntPlan; if (G.over) return; P.tick++; const legal = Hunter.left() > 0;
    for (const b of H.binds) b.t -= dt; H.binds = H.binds.filter(b => b.t > -.7);
    if (!legal) { H.throws = []; return; }   // the horn has sounded: what has not landed does not count
    for (const t of H.throws) t.t -= dt; const L = H.throws.filter(t => t.t <= 0).sort((a, b) => a.at - b.at || a.turn - b.turn); if (L.length) { H.throws = H.throws.filter(t => t.t > 0); L.forEach(Hunter.land); }
    for (const d of H.duds) if ((d.t -= dt) <= 0) Vaults.drop('mcrystal', d.x, d.y); H.duds = H.duds.filter(d => d.t > 0);
    for (const it of G.items) if (it.type === 'mcrystal') { const t = tileAt(Math.floor(it.x / TS), Math.floor(it.y / TS)); if (SOLID[t] || t === T.PIT) { const [x, y] = Vaults.safe(it.x, it.y); it.x = x * TS + 8; it.y = y * TS + 8; } }
    Hunter.pace(); Hunter.stock();
  },
  // what became of each Mystic Monster: 0 got away, 1 caught, 2 slain
  fate(mid, f) { const s = G.huntPlan.seen.find(q => q.mid === mid); if (s) s.f = f; },
  // ordinary value for a slain Mystic: whoever kills one loses the treasure
  bounty: e => e.my === undefined ? null : SPECIES[e.my].rare === 3 ? HUNT.legendKill : BOUNTY[e.id] || 50,
  slain(e, owner) { if (e.my !== undefined) { G.huntPlan.log.killed++; Hunter.fate(e.mid, 2); floatText(e.x, e.y - 14, 'ESSENCE LOST', 1); G.huntPlan.pot.delete(e.mid); } else if (e.elite && !e.summoned) Hunter.spill(e.x, e.y, HUNT.elite); },

  // ---------- creatures: peaceful until a warrior hurts them ----------
  step: (x, y) => { const t = tileAt(x, y); return !SOLID[t] && t !== T.PIT && t !== T.EXIT && !G.haz[idx(x, y)]; },
  // only what a warrior does can harm one; bracing takes the edge off a blow, and whatever is left is held to what it can lose at once
  soften(e, dmg) {
    if (e.brace > 0) dmg = Math.max(1, Math.round(dmg * .4));
    if (!(G.time - e.hitAt < HUNT.blow)) { e.hitAt = G.time; e.took = 0; }
    const room = Math.max(0, Math.round(e.maxhp * HUNT.natures[e.nature || 'sturdy'].cap) - e.took), d = Math.min(dmg, room); e.took += d;
    if (d < dmg && !(e.wardT > G.time)) { e.wardT = G.time + 1; floatText(e.x, e.y - 20, 'WARDED', 2); }
    return d;
  },
  nature(legend) { if (legend) return 'mighty'; const N = HUNT.natures, r = Math.random(); return r < N.frail.odds ? 'frail' : r < N.frail.odds + N.mighty.odds ? 'mighty' : 'sturdy'; },
  struck(e) {
    const S = SPECIES[e.my], low = Hunter.ready(e); e.quiet = 0; e.pauseT = 0; if (!e.known) { e.known = 1; if (e.nature !== 'sturdy') floatText(e.x, e.y - 26, e.nature === 'frail' ? 'FRAIL' : 'MIGHTY', 2); } if (e.st === 'warn' && low) { e.st = 'move'; e.tele = null; }
    if (!low && (e.mood === 'answer' || e.mood === 'guard')) return;
    if (!low && e.skillCd <= 0 && e.mood !== 'flee') {
      if (S.temper === 'defensive') { e.brace = 1.2; e.skillCd = 6; e.mood = 'guard'; e.moodT = 1.2; floatText(e.x, e.y - 14, 'BRACES', 1); return; }
      if (S.temper === 'territorial' || S.temper === 'proud') { e.mood = 'answer'; e.moodT = 2.6; e.skillCd = S.temper === 'proud' ? 9 : 7; e.blows = S.temper === 'proud' ? 1 : 2; return; }
      if (S.temper === 'trickster') { e.skillCd = 5; Hunter.aside(e); }
    }
    if (e.mood !== 'flee') { e.mood = 'flee'; e.runT = 0; e.goalT = 0; if (e.burstCd <= 0) { e.burst = HUNT.burstT; e.burstCd = HUNT.burstCd; } }
    e.moodT = HUNT.fleeFor + (low ? 1.5 : 0);
  },
  // a trickster's step: at most three tiles along ground it could walk, never onto a warrior, and an image that fades stays behind
  aside(e) {
    const R = bfs(e.ttx, e.tty, Hunter.step, 3).dist, L = []; for (let y = e.tty - 3; y <= e.tty + 3; y++) for (let x = e.ttx - 3; x <= e.ttx + 3; x++) if (x > 0 && y > 0 && x < MW && y < MH && R[idx(x, y)] >= 2 && G.players.every(p => !p.alive || Math.abs(tx(p) - x) + Math.abs(ty(p) - y) > 1)) L.push([x, y]);
    if (!L.length) return; const [x, y] = mrand.pick(L); G.fx.push({ k: 'mirage', x: e.x, y: e.y, id: e.id, t: 1 }); e.ttx = x; e.tty = y; e.x = x * TS + 8; e.y = y * TS + 8; G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .2 }); sfx('secret');
  },
  hunterNear(e) { let b = null, bd = 99; for (let i = 0; i < G.players.length; i++) { const p = G.players[i]; if (!p || !p.alive || p.escaped || unseen(p) || !G.df[i]) continue; const d = G.df[i].dist[idx(e.ttx, e.tty)]; if (d >= 0 && d < bd) { bd = d; b = p; } } return b ? { p: b, d: bd } : null; },
  // where to run: ground it reaches before any warrior, as far from them as it gets, and not a dead end if there is a choice
  escape(e) {
    const R = bfs(e.ttx, e.tty, Hunter.step, 9), fields = G.df.filter(Boolean); let best = -1, bs = -1e9;
    for (let y = Math.max(1, e.tty - 9); y <= Math.min(MH - 2, e.tty + 9); y++) for (let x = Math.max(1, e.ttx - 9); x <= Math.min(MW - 2, e.ttx + 9); x++) {
      const i = idx(x, y), d = R.dist[i]; if (d < 1) continue; let h = 26; for (const f of fields) { const v = f.dist[i]; if (v >= 0 && v < h) h = v; } let ways = 0; for (let k = 0; k < 4; k++) if (Hunter.step(x + DX[k], y + DY[k])) ways++; const s = Math.min(h, 16) * 2 - (h <= d ? 14 : 0) - d * .35 + (ways > 1 ? 1.5 : -2) + Math.random(); if (s > bs) { bs = s; best = i; }
    }
    e.way = []; if (best < 0) return; for (let c = best; c >= 0 && c !== idx(e.ttx, e.tty); c = R.par[c]) e.way.push([c % MW, (c / MW) | 0]); e.way.reverse();
  },
  toward(e, x, y, n) { const R = bfs(e.ttx, e.tty, Hunter.step, n || 9); let c = idx(x, y); e.way = []; if (R.dist[c] < 1) return false; for (; c >= 0 && c !== idx(e.ttx, e.tty); c = R.par[c]) e.way.push([c % MW, (c / MW) | 0]); e.way.reverse(); return true; },
  stroll(e, r) { const L = []; for (let k = 0; k < 4; k++) { const x = e.ttx + DX[k], y = e.tty + DY[k]; if (Hunter.step(x, y) && Math.abs(x - e.home.x) + Math.abs(y - e.home.y) <= r) L.push([x, y]); } if (L.length) e.way = [mrand.pick(L)]; else if (!Hunter.toward(e, e.home.x, e.home.y, 14)) e.home = { x: e.ttx, y: e.tty }; },
  // what it does with itself while nobody bothers it
  idle(e, S, near) {
    const t = S.temper; if (near && near.d <= (t === 'proud' || t === 'territorial' ? 0 : t === 'curious' ? 2 : HUNT.near)) { if (e.quiet > 1) Hunter.escape(e); e.way = (e.way || []).slice(0, 3); return; }   // steps back from whoever comes close
    if (t === 'territorial' && near && near.d <= 3 && !(e.sayT > G.time)) { e.sayT = G.time + 6; e.dir = dirOf(near.p.x - e.x, near.p.y - e.y); floatText(e.x, e.y - 14, 'GROWLS', 1); e.pauseT = .8; return; }
    if (S.mates.length && Math.random() < .5) { const m = G.enemies.find(o => S.mates.includes(o.my) && o.hp > 0); if (m && Math.abs(m.ttx - e.ttx) + Math.abs(m.tty - e.tty) > 2 && Hunter.toward(e, m.ttx, m.tty, 60)) { e.way = e.way.slice(0, Math.min(8, e.way.length - 1)); const l = e.way[e.way.length - 1]; if (l) e.home = { x: l[0], y: l[1] }; return; } }   // two that answer each other drift together: that is when a resonant crystal can be won
    if (Math.random() < { timid: .25, curious: .2, territorial: .35, defensive: .6, proud: .65, trickster: .08 }[t]) { e.pauseT = .6 + Math.random() * 1.4; return; }
    if (t === 'curious' && Math.random() < .5) { let b = null, bd = 9; for (const it of G.items) { const d = Math.abs(it.x / TS - e.ttx - .5) + Math.abs(it.y / TS - e.tty - .5); if (d > 1.5 && d < bd) { bd = d; b = it; } } if (b && Hunter.toward(e, Math.floor(b.x / TS), Math.floor(b.y / TS), 12)) { e.way = e.way.slice(0, -1); e.home = { x: e.ttx, y: e.tty }; return; } if (near && near.d > 4 && near.d < 9 && Hunter.toward(e, tx(near.p), ty(near.p), 10)) { e.way = e.way.slice(0, -3); return; } }
    Hunter.stroll(e, { timid: 4, curious: 9, territorial: 4, defensive: 5, proud: 7, trickster: 9 }[t]);
  },
  // runs instead of the ordinary monster mind; stun, frost and roots were dealt with before
  live(e, dt) {
    const S = SPECIES[e.my], slow = G.huntPlan.slow; e.quiet += dt; e.moodT -= dt; e.burstCd -= dt; e.skillCd -= dt; e.brace = Math.max(0, e.brace - dt); if (e.burst > 0) e.burst -= dt;
    const N = HUNT.natures[e.nature || 'sturdy']; if (N.mend && e.quiet > N.after && e.hp < e.maxhp * .75) e.hp = Math.min(e.maxhp * .75, e.hp + e.maxhp * N.mend * dt);   // a mighty one gets its strength back
    if (SOLID[tileAt(e.ttx, e.tty)] || tileAt(e.ttx, e.tty) === T.PIT) { const [x, y] = Vaults.safe(e.x, e.y); e.ttx = x; e.tty = y; e.x = x * TS + 8; e.y = y * TS + 8; e.way = []; }
    if (e.st === 'warn') { e.stT -= dt; if (e.stT <= 0) { const at = e.tele || []; for (const p of G.players) if (p.alive && !p.escaped && at.some(q => q[0] === tx(p) && q[1] === ty(p))) hurt(p, e.dmg, e.x, e.y, null, 'melee'); G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .3 }); sfx('swing'); e.tele = null; e.st = 'recover'; e.stT = .8; if (--e.blows <= 0) { e.mood = 'flee'; e.moodT = HUNT.fleeFor; } } return; }
    if (e.st === 'recover') { e.stT -= dt; if (e.stT <= 0) e.st = 'move'; return; } if (e.pauseT > 0) { e.pauseT -= dt; return; }
    if (e.mood === 'guard') { if (e.moodT <= 0) { e.mood = 'flee'; e.moodT = HUNT.fleeFor; } else return; }
    const near = Hunter.hunterNear(e), hurtBad = Hunter.ready(e); if (hurtBad && e.mood !== 'flee' && near && near.d <= 5) { e.mood = 'flee'; e.moodT = 2; }
    if (e.mood === 'answer' && (e.moodT <= 0 || hurtBad)) { e.mood = 'flee'; e.moodT = HUNT.fleeFor; }
    if (e.mood === 'flee' && e.moodT <= 0) { if (near && near.d <= (hurtBad ? 5 : 3) && e.quiet < HUNT.calm) e.moodT = 1; else { e.mood = 'calm'; e.home = { x: e.ttx, y: e.tty }; e.way = []; } }
    const flee = e.mood === 'flee', base = slow * (flee ? e.burst > 0 ? HUNT.burst : e.burstCd > HUNT.burstCd - HUNT.burstT - .8 ? .6 : HUNT.flee : e.mood === 'answer' ? .8 : S.temper === 'defensive' ? HUNT.walk * .7 : HUNT.walk), sp = e.root > 0 ? 0 : base * (e.chill > 0 ? .7 : 1);
    if (flee && sp > 0) { e.runT += dt; if (e.runT > HUNT.run * (e.hp <= e.maxhp * HUNT.low ? .75 : 1)) { e.runT = 0; e.pauseT = HUNT.rest; return; } if (hurtBad && near && near.d <= 2 && e.burstCd <= 0) { e.burst = HUNT.burstT; e.burstCd = HUNT.burstCd; } }   // it runs out of breath
    const cx = e.ttx * TS + 8, cy = e.tty * TS + 8, dx = cx - e.x, dy = cy - e.y, dist = Math.hypot(dx, dy), go = sp * dt; if (dist > go) { if (go > 0) { e.x += dx / dist * go; e.y += dy / dist * go; e.dir = dirOf(dx, dy); } return; } e.x = cx; e.y = cy;
    if (e.mood === 'answer' && near) { const a = tx(near.p), b = ty(near.p); if (Math.max(Math.abs(a - e.ttx), Math.abs(b - e.tty)) <= 1) { e.st = 'warn'; e.stT = .75; e.tele = areaFor(e, 'slam', e.dir); e.dir = dirOf(a - e.ttx, b - e.tty); return; } if (!e.way || !e.way.length || e.goalT <= G.time) { e.goalT = G.time + .5; Hunter.toward(e, a, b, 7); } }
    else if (flee) { if (!e.way || !e.way.length || (e.goalT || 0) <= G.time) { e.goalT = G.time + .6; Hunter.escape(e); } }
    else if (!e.way || !e.way.length) Hunter.idle(e, S, near); else if (near && near.d <= 2 && S.temper !== 'proud' && (e.goalT || 0) <= G.time) { e.goalT = G.time + 1; Hunter.escape(e); e.way = e.way.slice(0, 4); }
    const n = e.way && e.way.shift(); if (!n) return; if (!Hunter.step(n[0], n[1]) || Math.abs(n[0] - e.ttx) + Math.abs(n[1] - e.tty) !== 1) { e.way = []; return; } e.ttx = n[0]; e.tty = n[1]; e.dir = dirOf(n[0] * TS + 8 - e.x, n[1] * TS + 8 - e.y);
  },

  // ---------- the end: everything is settled once ----------
  settle() {
    const H = G.hunt, P = G.huntPlan; if (H.result) return H.result; const by = G.players.map(() => []);
    for (const r of P.book) by[r.p].push({ id: r.id, p: r.p, who: r.who, cls: r.cls, sp: r.sp, ord: r.ord, t: r.t, bond: Hunter.bond(r.sp), v: Hunter.worth(r.sp, r.pot, r.ord) });
    const rows = G.players.map(p => { const sum = by[p.id].reduce((a, c) => a + c.v, 0); return { p: p.id, bounty: p.ms, sum, total: p.ms + sum, n: by[p.id].length }; });
    return H.result = { id: P.id, rows, wild: P.seen.filter(s => s.f !== 1).map(s => ({ sp: s.sp, f: s.f })).sort((a, b) => SPECIES[b.sp].rare - SPECIES[a.sp].rare || a.sp - b.sp), show: by.flat().sort((a, b) => a.v - b.v || a.t - b.t || (a.id < b.id ? -1 : 1)) };   // the smallest first: the best crystal is opened last
  },
  rank() {
    const R = Hunter.settle(), L = G.players.slice().sort((a, b) => R.rows[b.id].total - R.rows[a.id].total || a.id - b.id), at = {}; L.forEach((p, i) => { const q = L[i - 1]; at[p.id] = q && R.rows[q.id].total === R.rows[p.id].total ? at[q.id] : i + 1; });
    G.hunt.places = at; G.ranking = L; G.winner = at[L[1].id] === 1 ? null : L[0]; return L;
  },
  // the finished hunt goes into the collection of whoever plays on this device
  keep() { try { return Collection.settle(); } catch (e) { console.error('collection', e.message); return null; } },
  // the points of tied places are added and shared out
  points(id) { const at = G.hunt.places, n = Object.values(at).filter(v => v === at[id]).length; return [5, 3, 2, 1].slice(at[id] - 1, at[id] - 1 + n).reduce((a, b) => a + b, 0) / n; },
  // bounty of the whole Fellowship, and what is known of its crystals
  shared: () => G.players.reduce((a, p) => a + (p.team === 0 ? p.ms || 0 : 0), 0),
  caught: () => G.players.reduce((a, p) => a + (p.team === 0 ? p.sec || 0 : 0), 0),
  appraised: () => { const R = Hunter.settle(); return R.rows.reduce((a, r) => a + (G.players[r.p].team === 0 ? r.total : 0), 0); },
  extra: (sum, need) => Math.min(HUNT.overMax, Math.floor(Math.max(0, sum - need) / HUNT.over) * HUNT.overUp),

  // ---------- computer warriors: only what anybody can see ----------
  style: p => HSTYLE[p.hk || 'opportunist'],
  // a creature worth keeping alive: at the threshold and I hold a crystal, or a friend of mine does
  spare(p, e) { if (e.my === undefined) return false; const S = Hunter.style(p), held = p.xtal > 0 || G.coop && G.players.some(q => q !== p && q.team === p.team && q.alive && q.xtal > 0); if (Hunter.ready(e)) return held || S.spare || G.coop; return !held && (S.spare || G.coop); },
  // near the threshold only plain blows
  gentle: e => e.my !== undefined && e.hp <= e.maxhp * HUNT.ready + 45,
  company: (e, r) => G.enemies.filter(o => Hunter.common(o) && Math.hypot(o.x - e.x, o.y - e.y) <= r),
  want(p, e) { const s = SPECIES[e.my], S = Hunter.style(p); return [85, 125, 175, 320][s.rare] * S.prey[s.rare] * (Hunter.ready(e) ? 1.8 : 1); },
  wish(p, consider) {
    const S = Hunter.style(p), low = p.hp < p.maxhp * .4, late = Hunter.left() < 25;
    if (p.xtal < HUNT.cap) for (const it of G.items) if (it.type === 'mcrystal') consider(Math.floor(it.x / TS), Math.floor(it.y / TS), p.xtal ? 45 : 170, 'item');
    if (low) return; if (p.xtal > 0) for (const e of G.enemies) if (e.my !== undefined) { const v = Hunter.want(p, e) * (late && Hunter.ready(e) ? 1.6 : 1); consider(tx(e), ty(e), v, 'fight'); if (S.ord < 2 && !late) for (const o of Hunter.company(e, 44)) if (o.st !== 'dormant') consider(tx(o), ty(o), v * 1.15, 'fight'); }
    for (const e of G.enemies) if (e.my === undefined) consider(tx(e), ty(e), (30 + Math.min(120, BOUNTY[e.id] || 20) * .6) * S.foes, 'fight');
  },
  // is there a throw from here that is worth a crystal? Judged on where they will be when it lands, and judged imperfectly
  shot(p) {
    if (!(p.xtal > 0) || p.thrT > 0) return null; const near = G.enemies.filter(e => Hunter.ready(e) && Math.hypot(e.x - p.x, e.y - p.y) < (HUNT.far + 1.8) * TS); if (!near.length) return null;
    const S = Hunter.style(p), ahead = e => { const a = e.ttx * TS + 8 - e.x, b = e.tty * TS + 8 - e.y, l = Math.hypot(a, b); if (l < 1 || e.frz > 0 || e.stun > 0 || e.root > 0) return [e.x, e.y]; if (l >= 24) return [e.x + a * 24 / l, e.y + b * 24 / l]; const c = Math.sign(Math.abs(a) > Math.abs(b) ? a : 0), d = Math.sign(Math.abs(a) > Math.abs(b) ? 0 : b), on = e.my !== undefined && Hunter.step(e.ttx + c, e.tty + d) ? 24 - l : 0; return [e.x + a + c * on, e.y + b + d * on]; };
    const at = near.map(e => ahead(e)), spoil = G.enemies.filter(Hunter.common).map(e => ahead(e)); let best = null;
    for (let d = 0; d < 8; d++) for (let n = HUNT.tap; n <= HUNT.far; n++) {
      const q = Hunter.path(p, d, n), X = Math.floor(q.x / TS), Y = Math.floor(q.y / TS), inside = c => Math.hypot(c[0] - q.x, c[1] - q.y) <= HUNT.radius - 5 && sightClear(X, Y, Math.floor(c[0] / TS), Math.floor(c[1] / TS)); const hit = near.filter((e, i) => inside(at[i])); if (!hit.length) continue;
      const ord = spoil.filter(c => Math.hypot(c[0] - q.x, c[1] - q.y) <= HUNT.radius + 2).length, val = hit.reduce((a, e) => a + [130, 220, 330, 750][SPECIES[e.my].rare], 0) * Hunter.purity(ord); if (!best || val > best.val) best = { d, n, ord, val, e: hit[0] };
    }
    if (!best) return null; const late = Hunter.left() < 20, waited = p.preyT !== undefined ? G.time - p.preyT : 0; if (best.ord > S.ord && !late && waited < S.wait && best.e.hp > best.e.maxhp * .12) return null; return best;
  },
  // holds the crystal for a moment, then throws; a slower mind lets the moment pass now and then
  aim(p, ctl, dt) {
    if (!G.hunt || !p.alive || p.frozen > 0) return false; if (p.preyT === undefined) { if (G.enemies.some(e => Hunter.ready(e) && Math.hypot(e.x - p.x, e.y - p.y) < 6 * TS)) p.preyT = G.time; } else if (!G.enemies.some(e => Hunter.ready(e) && Math.hypot(e.x - p.x, e.y - p.y) < 8 * TS)) p.preyT = undefined;
    if (p.cast) { p.cast.t -= dt; p.plan = null; ctl.attack = ctl.spec = ctl.block = false; ctl.mx = ctl.my = 0; if (p.cast.d < 4) p.dir = p.cast.d; if (p.cast.t > 0) return true; const again = Hunter.shot(p), q = again && Math.random() < .75 + .25 * p.aiSkill ? again : p.cast; p.cast = null; p.castGap = .5 + Math.random() * .8; if (again || Math.random() < .25) Hunter.toss(p, q.d, q.n); return true; }
    p.castGap = (p.castGap || 0) - dt; if (p.castGap > 0) return false; p.castGap = .1; const s = Hunter.shot(p); if (!s || Math.random() > .35 + .5 * p.aiSkill) return false; p.cast = { d: s.d, n: s.n, t: .14 + Math.random() * .3 * (1.5 - p.aiSkill) }; return true;
  },
  // companions: one stalks each creature, the others clear away what would spoil the crystal, and nobody finishes prey a crystal is meant for
  ally(p, B, foes) {
    const lead = G.players[G.me], D = (x, y) => B.dist[idx(x, y)], well = p.hp > p.maxhp * .4, mates = G.players.filter(q => q !== p && q.team === 0 && q.alive); let near = null, nd = 5; for (const e of foes) { if (e.my !== undefined) continue; const d = D(tx(e), ty(e)); if (d >= 0 && d < nd && e.st !== 'dormant') { nd = d; near = e; } }
    if (near && (well || nd <= 1)) return [tx(near), ty(near), 'fight'];
    for (const q of G.players) if (q.team === 0 && !q.alive && !q.escaped && (q.revived || 0) < 1) { const d = D(tx(q), ty(q)); if (d >= 0 && d < 24) return [tx(q), ty(q), 'revive']; }
    if (p.hp < p.maxhp * .55) { let h = null, hd = 18; for (const it of G.items) if (it.type === 'heart') { const d = D(Math.floor(it.x / TS), Math.floor(it.y / TS)); if (d >= 0 && d < hd) { hd = d; h = it; } } if (h) return [Math.floor(h.x / TS), Math.floor(h.y / TS), 'item']; if (!well && lead !== p) return null; }
    const prey = G.enemies.filter(e => e.my !== undefined && D(tx(e), ty(e)) >= 0); let best = null, bs = 0; const offer = (x, y, v, kind) => { const d = D(x, y); if (d < 0 || p !== lead && lead.alive && Math.abs(x - tx(lead)) + Math.abs(y - ty(lead)) > (kind === 'fight' ? 11 : 15)) return;   // the Fellowship hunts together
      const s = v / (d + 5); if (s > bs) { bs = s; best = [x, y, kind]; } };
    if (well) for (const e of prey) { const taken = mates.some(q => q.ai && q.preyId === e.mid), v = [160, 230, 320, 600][SPECIES[e.my].rare] * (Hunter.ready(e) ? 2 : 1); for (const o of Hunter.company(e, 44)) if (o.st !== 'dormant') offer(tx(o), ty(o), v * 1.1, 'fight'); if (p.xtal > 0 && !taken && !G.players.some(q => lockOf(q).pin === e)) { const s = bs; offer(tx(e), ty(e), v, 'fight'); if (bs > s) p.nextPrey = e.mid; } }
    p.preyId = best && p.nextPrey && prey.some(e => e.mid === p.nextPrey && tx(e) === best[0] && ty(e) === best[1]) ? p.nextPrey : undefined;
    if (p.xtal < HUNT.cap) for (const it of G.items) if (it.type === 'mcrystal' && !mates.some(q => q.ai && q.aiGoal && q.aiGoal.x === Math.floor(it.x / TS) && q.aiGoal.y === Math.floor(it.y / TS)) && !(lead.xtal < 1 && Math.hypot(lead.x - it.x, lead.y - it.y) < 5 * TS)) offer(Math.floor(it.x / TS), Math.floor(it.y / TS), p.xtal ? 60 : 200, 'item');
    if (well) for (const e of foes) if (e.my === undefined && e.st !== 'dormant') offer(tx(e), ty(e), 40 + Math.min(120, BOUNTY[e.id] || 20) * .7, 'fight'); for (const c of G.W.chests) if (c.state === 0 && !mates.some(q => q.ai && q.aiGoal && q.aiGoal.x === c.x && q.aiGoal.y === c.y)) offer(c.x, c.y, 90, 'chest'); return best;
  },

  // ---------- what USE says it will do ----------
  chip(p) { if (Hunter.other(p)) return null; return { text: p.xtal > 0 ? 'THROW' : 'NO CRYSTAL', ok: p.xtal > 0 }; }
};
