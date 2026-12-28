'use strict';
// ===== Prison Break in a championship: two of your three are locked up. Free them, keep them, and all three walk out =====
// Four Fellowships of three on one board (teams.js). G.brk is what everyone may know (it is sent to other devices).
// A warrior in a cell is not alive to the rest of the game: nothing sees, harms or moves them. p.jail is their cell.
const BRK = {
  cells: 8, unlock: 1, pick: 3, carry: 2, exit: 1, safe: 3, final: 30, self: 12, selfHp: .5, back: .6,   // cells; seconds at a lock with a key, and picking it; keys carried; seconds in the gate; peace after a rescue; the last call once one Fellowship is out; a whole Fellowship locked up picks its way out; health then, and after a recapture
  first: 25, every: 28, share: .5, least: 2, drop: 65, chest: .15, elite: .25, foe: .02, guard: .25, crate: .03, rise: 20, guardHp: 2.4, guards: 2, near: 18, deep: 34,   // seconds before the first keys and between new ones; spares; the sky; where else they come from; guards at a cell; the walk to the nearer and the deeper companion
  warden: 5, chain: [6, 5, .7], slam: [7, 2, .6, 26], patrol: 9,   // the Warden: health; chain: seconds between, reach in tiles, warning; slam: seconds between, reach, warning, damage
  far: 9, gap: 7, tries: 60, budget: 12
};
const Breakout = {
  // ---------- the maze: eight single cells, well away from every corner ----------
  shape(W, r) {
    const I = (x, y) => y * MW + x, base = W.t.slice(), inVault = q => q.x >= VAULT.x0 && q.x <= VAULT.x1 && q.y >= VAULT.y0 && q.y <= VAULT.y1;
    for (const [x, y] of [[VAULT.door.x, VAULT.door.y], [23, 12], [20, 15], [26, 15]]) base[I(x, y)] = T.FLOOR; W.items = W.items.filter(i => !inVault(i)); W.chests = W.chests.filter(c => !inVault(c));
    let cells = null;
    for (let n = 0; n < BRK.tries && !cells; n++) {
      const L = []; for (let k = 0; k < 400 && L.length < BRK.cells; k++) { const q = { x: 5 + 2 * r.int(0, 18), y: 5 + 2 * r.int(0, 10) }; if (STARTS.every(s => Math.abs(s.x - q.x) + Math.abs(s.y - q.y) >= BRK.far) && L.every(o => Math.abs(o.x - q.x) + Math.abs(o.y - q.y) >= BRK.gap - (n >> 4))) L.push(q); }
      if (L.length === BRK.cells) cells = L;
    }
    if (!cells) cells = [[15, 7], [31, 7], [23, 9], [9, 15], [37, 15], [23, 21], [15, 25], [31, 25]].map(([x, y]) => ({ x, y }));
    for (const c of cells) for (let y = c.y - 1; y <= c.y + 1; y++) for (let x = c.x - 1; x <= c.x + 1; x++) base[I(x, y)] = T.FLOOR;
    W.t.set(base); W.cells = cells.map(c => ({ x: c.x, y: c.y }));
    const near = q => W.cells.some(c => Math.abs(q.x - c.x) <= 1 && Math.abs(q.y - c.y) <= 1), on = (q, type) => W.t[I(q.x, q.y)] === type;
    W.traps = W.traps.filter(q => !near(q) && !(q.type === 'gate' && !on(q, T.GATEO)) && !(q.type === 'arrow' && !on(q, T.ARROW))); W.spawners = W.spawners.filter(q => !near(q) && on(q, T.SPAWN)); W.secrets = W.secrets.filter(q => !near(q) && [0, 1, 2, 3].every(d => SOLID[W.t[I(q.x + DX[d], q.y + DY[d])]])); W.chests = W.chests.filter(c => !near(c) && on(c, T.FLOOR) && (c.kind !== 'secret' || W.secrets.some(s => s.x === c.x && s.y === c.y))); W.items = W.items.filter(i => !near(i));
    W.keep = new Set(); for (const c of W.cells) for (let y = c.y - 1; y <= c.y + 1; y++) for (let x = c.x - 1; x <= c.x + 1; x++) W.keep.add(I(x, y));
  },

  // ---------- the start: who was caught ----------
  setup() {
    const cells = G.W.cells.map(c => ({ x: c.x, y: c.y, who: -1 })); for (const c of cells) G.t[idx(c.x, c.y)] = T.POST;
    G.items = G.items.filter(i => !solidT(Math.floor(i.x / TS), Math.floor(i.y / TS)) && i.type !== 'key');
    G.sched = G.sched.filter(e => e[1] !== 'goldkey' && e[2] !== 'royal' && e[1] !== 'guardian' && e[2] !== 'mystickey');
    G.dur = 300;
    G.brk = { cells, exit: Breakout.gatePlace(), known: [0, 0, 0, 0], fin: [0, 0, 0, 0], open: 0, gone: [0, 0, 0, 0], rescued: [[], [], [], []], caught: [0, 0, 0, 0], lock: 0, end: 0, self: [0, 0, 0, 0], warden: 0 };
    G.brkPlan = { key: BRK.first, drop: BRK.drop, patrol: 0, chain: BRK.chain[0], slam: BRK.slam[0], acts: [] };
    for (const p of G.players) { p.ms = 0; p.freed = 0; p.pk = 0; p.taken = 0; p.jail = -1; }
    // one of each Fellowship got away (two, for a friend who came along). Which one is nobody's choice
    const free = G.teams.map((q, t) => { const L = mrand.shuffle(Teams.crew(t)); return L.slice(0, t === 0 && typeof Coop !== 'undefined' && Coop.peer && LAN.quest ? 2 : 1); });
    // nobody starts beside their own: hand the cells out so that no Fellowship has a much shorter road than another
    const D = G.teams.map((q, t) => { const s = Teams.corner(t); return Vaults.walk(G.t, [[s.x, s.y]]); }), by = (t, c) => { const c_ = cells[c], v = [0, 1, 2, 3].map(d => D[t][idx(c_.x + DX[d], c_.y + DY[d])]).filter(v => v >= 0); return v.length ? Math.min(...v) : 90; };
    const held = G.teams.map((q, t) => Teams.crew(t).filter(p => !free[t].includes(p))); let best = null, bs = 1e9;
    for (let n = 0; n < 200; n++) { const order = mrand.shuffle(cells.map((c, i) => i)); let k = 0; const give = held.map(L => L.map(() => order[k++])), road = give.map((g, t) => g.map(c => by(t, c)).sort((a, b) => a - b)), sum = road.map(r => r.reduce((a, v) => a + v, 0)), s = Math.max(...sum) - Math.min(...sum) + road.reduce((a, r) => a + (r.length > 1 ? Math.abs(r[0] - BRK.near) + Math.abs(r[1] - BRK.deep) : Math.abs(r[0] - BRK.deep)) + r.filter(v => v < 10).length * 40, 0); if (s < bs) { bs = s; best = give; } }
    held.forEach((L, t) => L.forEach((p, k) => Breakout.lockUp(p, best[t][k], p.hp)));
    cells.forEach((c, i) => { for (let k = 0; k < BRK.guards; k++) Breakout.guard(i); });
    Breakout.spawnWarden();
    const me = G.players[G.me || 0]; if (!me.alive) { const q = Teams.crew(me.team).find(c => c.alive); if (q) { me.ai = true; q.ai = false; G.me = G.players.indexOf(q); } }
    sfx('gate'); announce('YOUR FELLOWSHIP WAS AMBUSHED! FREE YOUR COMPANIONS', 4);
  },
  // the way out: about as far from every corner
  gatePlace() {
    const D = STARTS.map(s => Vaults.walk(G.t, [[s.x, s.y]])), L = dropPool(false).map(([x, y]) => { const v = D.map(d => d[idx(x, y)]); return [x, y, v.every(q => q >= 0) ? Math.max(...v) - Math.min(...v) - Math.min(...v) * .3 : 999]; }).sort((a, b) => a[2] - b[2]).slice(0, 8), q = L.length ? mrand.pick(L) : [EXITPOS.x, EXITPOS.y];
    return { x: q[0], y: q[1] };
  },
  guard(i) {
    const c = G.brk.cells[i], L = []; for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) if (!solidT(x, y) && tileAt(x, y) !== T.PIT && Math.abs(x - c.x) + Math.abs(y - c.y) <= 3 && !G.enemies.some(e => e.ttx === x && e.tty === y)) L.push([x, y]);
    if (!L.length) return; const [x, y] = mrand.pick(L), e = spawnEnemy(Vaults.kin(false), x, y, false); if (!e) return; e.vg = i; e.jg = i; e.st = 'move'; e.hp = e.maxhp = Math.round(e.maxhp * BRK.guardHp); e.home = { x: c.x, y: c.y + 1 }; G.budget += TIERTHREAT[e.tier];
  },
  spawnWarden() {
    const L = dropPool(false).filter(([x, y]) => STARTS.every(s => Math.abs(s.x - x) + Math.abs(s.y - y) > 14)); if (!L.length) return;
    const [x, y] = mrand.pick(L), e = spawnEnemy(Vaults.kin(true), x, y, true); if (!e) return;
    e.warden = true; e.elite = true; e.aware = true; e.st = 'move'; e.hp = e.maxhp = Math.round(e.maxhp * BRK.warden); e.home = { x, y }; G.brk.warden = 1;
  },

  // ---------- small questions ----------
  crew: t => Teams.crew(t),
  free: t => Teams.crew(t).filter(p => p.alive && !p.escaped),
  held: t => Teams.crew(t).filter(p => p.jail >= 0),
  loose: () => G.items.filter(i => i.type === 'key' && i.k === 'jail'),
  supply: () => Breakout.loose().length + G.players.reduce((a, p) => a + (p.pk || 0), 0) + G.drops.filter(d => d.kind === 'jkey').length,
  wanted: () => G.players.filter(p => p.jail >= 0 && p.taken < 2).length,
  // the maze never holds as many keys as there are locks: they have to be fought for
  most: () => { const n = Breakout.wanted(); return n ? Math.max(BRK.least, Math.ceil(n * BRK.share)) : 0; },
  needsKey: q => q.taken < 2,
  // the cell beside this warrior that holds one of their own
  near(p) { if (!G.brk) return -1; const x = tx(p), y = ty(p); return G.brk.cells.findIndex(c => c.who >= 0 && G.players[c.who].team === p.team && Math.abs(x - c.x) + Math.abs(y - c.y) === 1); },
  chip(p) { const i = Breakout.near(p); return i < 0 ? null : { text: 'UNLOCK', ok: p.pk > 0 || !Breakout.needsKey(G.players[G.brk.cells[i].who]) }; },
  scored: t => G.brk.rescued[t].length > 0 || G.brk.fin[t] > 0,

  // ---------- keys ----------
  giveKey(px, py) { if (!G.brk || Breakout.supply() >= Breakout.most()) return false; const k = Vaults.drop('key', px, py, { k: 'jail' }); G.fx.push({ k: 'ring', x: k.x, y: k.y, t: .35 }); sfx('secret'); floatText(k.x, k.y - 14, 'A PRISON KEY!', 2); return true; },
  chance(px, py, c) { if (mrand.chance(c)) Breakout.giveKey(px, py); },
  // a key on the floor. false: hands are full, leave it lying
  take(p) { if (p.pk >= BRK.carry) return false; p.pk++; sfx('key'); floatText(p.x, p.y - 14, p.pk > 1 ? 'TWO PRISON KEYS' : 'PRISON KEY', 2); return true; },
  slain(e) {
    if (e.warden) { G.brk.warden = 0; announce('THE WARDEN HAS FALLEN!', 3); sfx('unlock'); G.shake = .4; for (let i = 0; i < 2; i++) { const k = Vaults.drop('key', e.x + i * 16 - 8, e.y, { k: 'jail' }); G.fx.push({ k: 'ring', x: k.x, y: k.y, t: .35 }); } for (let i = 0; i < 4; i++) lootDrop(e.x, e.y, true); return; }
    if (!e.summoned && !e.decoy) Breakout.chance(e.x, e.y, e.jg !== undefined ? BRK.guard : e.elite ? BRK.elite : BRK.foe);
  },

  // ---------- cells ----------
  lockUp(p, i, hp) {
    const c = G.brk.cells[i]; c.who = p.id; p.jail = i; p.jailHp = Math.max(1, Math.round(hp)); p.alive = false; p.respawnT = 0; p.hp = 0; p.x = p.safeX = c.x * TS + 8; p.y = p.safeY = c.y * TS + 8; p.opening = null; p.plan = null; p.aiPath = null; p.aiGoal = null;
  },
  // called by killPlayer(): back behind bars, in an empty cell or in a cage set up on the spot
  captured(p, owner) {
    const B = G.brk; G.teams[p.team].fell++; if (owner && owner.isPlayer && owner.team !== p.team) { const b = owner.beat || (owner.beat = {}); b[p.team] = (b[p.team] || 0) + 1; if (owner.team === 0) G.stageXp = (G.stageXp || 0) + 12; }
    for (; p.pk > 0; p.pk--) Vaults.drop('key', p.x, p.y, { k: 'jail' });
    p.taken++; B.caught[p.team]++;
    let L = B.cells.map((c, i) => i).filter(i => B.cells[i].who < 0 && !G.players.some(q => q.alive && Math.abs(tx(q) - B.cells[i].x) + Math.abs(ty(q) - B.cells[i].y) < 3));
    if (!L.length) L = B.cells.map((c, i) => i).filter(i => B.cells[i].who < 0);
    let i = L.length ? mrand.pick(L) : -1;
    if (i < 0) { const F = dropPool(false).filter(([x, y]) => !B.cells.some(c => Math.abs(c.x - x) + Math.abs(c.y - y) < 3)), [x, y] = F.length ? mrand.pick(F) : [EXITPOS.x, EXITPOS.y]; B.cells.push({ x, y, who: -1, cage: 1 }); i = B.cells.length - 1; }
    Breakout.lockUp(p, i, p.maxhp * BRK.back);
    announce('THE ' + CLASSES[p.cls].name + ' HAS BEEN RECAPTURED!', 2.4);
  },
  release(p, hp) {
    const B = G.brk, c = B.cells[p.jail]; c.who = -1; p.jail = -1;
    const L = [2, 1, 3, 0].map(d => [c.x + DX[d], c.y + DY[d]]).filter(([x, y]) => !solidT(x, y) && tileAt(x, y) !== T.PIT), [x, y] = L.length ? L[0] : Vaults.safe(c.x * TS + 8, c.y * TS + 8);
    p.alive = true; p.out = false; p.x = p.safeX = x * TS + 8; p.y = p.safeY = y * TS + 8; p.hp = Math.min(p.maxhp, hp); p.inv = p.safe = BRK.safe; p.mana = Math.max(p.mana, 50); p.poison = p.slow = p.frozen = p.chill = p.root = 0; p.aiT = 0; p.plan = null; p.aiPath = null;
    G.fx.push({ k: 'dust', x: c.x * TS + 8, y: c.y * TS + 8, t: .4 }, { k: 'ring', x: p.x, y: p.y, t: .35 }); sfx('unlock'); sfx('door');
  },
  use(p) {
    const i = Breakout.near(p); if (i < 0) return false; const q = G.players[G.brk.cells[i].who], key = Breakout.needsKey(q);
    if (key && !p.pk) { if (!(p.lockT > G.time)) { p.lockT = G.time + 1.2; if (!p.ai) { sfx('locked'); floatText(p.x, p.y - 14, 'NEED A PRISON KEY', 2); } } return true; }
    const c = G.brk.cells[i], dx = c.x * TS + 8 - p.x, dy = c.y * TS + 8 - p.y, t = key ? BRK.unlock : BRK.pick; p.opening = { c: { brk: i }, t, d: t }; p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; sfx('gate'); return true;
  },
  turning(p) { if (Breakout.near(p) !== p.opening.c.brk) p.opening = null; },
  turned(p, i) {
    const c = G.brk.cells[i]; if (!c || c.who < 0) return; const q = G.players[c.who]; if (q.team !== p.team) return; if (Breakout.needsKey(q)) { if (!p.pk) return; p.pk--; }
    Breakout.release(q, q.jailHp); p.freed++; addScore(p, 300, true); const R = G.brk.rescued[p.team]; if (!R.includes(q.id)) R.push(q.id);
    announce(PNAME(p) + ' FREED THE ' + CLASSES[q.cls].name + '!', 2);
  },

  // ---------- the way out ----------
  gate(p, dt) {
    const B = G.brk, E = B.exit, t = p.team, here = B.known[t] && G.time >= B.open && !p.escaped && Math.abs(p.x - (E.x * TS + 8)) < 8 && Math.abs(p.y - (E.y * TS + 8)) < 8; if (!here) { if (p.gateT) p.gateT = Math.max(0, p.gateT - dt * 2); return; }
    if (!p.gateT) sfx('gate'); p.gateT = (p.gateT || 0) + dt; if (p.gateT < BRK.exit) return; p.gateT = 0;
    p.escaped = true; p.escT = G.time; B.gone[t]++; addScore(p, 500, true); sfx('win'); G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 });
    if (B.gone[t] < Teams.crew(t).length) { announce(PNAME(p) + ' IS OUT: ' + B.gone[t] + ' OF 3', 2); return; }
    B.fin[t] = G.time; if (!B.end) { B.end = G.time + BRK.final; announce(G.teams[t].name + ' HAS ESCAPED! ' + BRK.final + ' SECONDS LEFT', 3); sfx('collapse'); G.shake = .5; } else announce(G.teams[t].name + ' HAS ESCAPED!', 2.4);
  },
  // the first whole Fellowship on its feet: the prison answers
  lockdown() {
    const B = G.brk; B.lock = G.time || .01; B.open = G.time + BRK.rise; G.shake = .6; sfx('collapse'); sfx('alarm'); announce('LOCKDOWN! THE PRISONERS ARE ESCAPING!', 3.2);
    G.budget += BRK.budget; for (const s of G.W.spawners) if (!s.sealed && s.state === 'dormant') s.t = Math.random() * 3; for (const tr of G.W.traps) if (tr.type === 'spike') tr.hot = true;
    for (const e of G.enemies) if (e.jg !== undefined || e.warden) { e.vg = undefined; e.aware = true; e.spd *= 1.15; }
  },

  // ---------- the Warden: a chain that drags, and a blow to the ground. Both are seen coming ----------
  warden(dt) {
    const B = G.brk, P = G.brkPlan; for (let i = P.acts.length - 1; i >= 0; i--) { const a = P.acts[i]; if ((a.t -= dt) > 0) continue; P.acts.splice(i, 1); if (G.enemies.includes(a.e)) a.go(); }
    const e = G.enemies.find(e => e.warden); if (!e) return; const fierce = 1 + G.players.filter(p => p.jail < 0).length / 24;
    if ((P.patrol -= dt) <= 0) { P.patrol = BRK.patrol; const L = B.cells.filter(c => c.who >= 0), c = L.length ? mrand.pick(L) : B.exit; e.home = { x: c.x, y: c.y + 1 }; e.aware = true; if (e.st === 'dormant') e.st = 'move'; }
    const seen = reach => G.players.filter(p => p.alive && !p.escaped && !(p.safe > 0) && Math.hypot(p.x - e.x, p.y - e.y) <= reach * TS && sightClear(tx(e), ty(e), tx(p), ty(p))).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
    const [every, reach, warn] = BRK.chain; if ((P.chain -= dt * fierce) <= 0) { const q = seen(reach); if (!q) P.chain = .5; else { P.chain = every; G.fx.push({ k: 'ring', x: q.x, y: q.y, t: warn }); floatText(e.x, e.y - 22, 'CHAIN!', 2); sfx('warn'); P.acts.push({ e, t: warn, go: () => {
      if (!q.alive || q.escaped || q.dodge > 0 || Math.hypot(q.x - e.x, q.y - e.y) > (reach + 1) * TS || !sightClear(tx(e), ty(e), tx(q), ty(q))) return; const n = Math.hypot(q.x - e.x, q.y - e.y) || 1, x = e.x + (q.x - e.x) / n * TS, y = e.y + (q.y - e.y) / n * TS; if (!solidT(Math.floor(x / TS), Math.floor(y / TS))) { for (let k = 1; k < 8; k++) G.fx.push({ k: 'spark', x: e.x + (q.x - e.x) * k / 8, y: e.y + (q.y - e.y) * k / 8, t: .25 }); q.x = x; q.y = y; q.opening = null; hurt(q, 8, e.x, e.y, null, 'melee', 0, { hp: true }); sfx('gate'); } } }); } }
    const [gap, r, w2, dmg] = BRK.slam; if ((P.slam -= dt * fierce) <= 0) { if (!seen(r)) P.slam = .5; else { P.slam = gap; G.fx.push({ k: 'ring', x: e.x, y: e.y, t: w2 }); floatText(e.x, e.y - 22, 'SLAM!', 2); sfx('warn'); P.acts.push({ e, t: w2, go: () => { G.shake = .35; sfx('boom'); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) <= r && !solidT(tx(e) + x, ty(e) + y)) G.fx.push({ k: 'boom', x: e.x + x * TS, y: e.y + y * TS, t: .25 }); for (const p of G.players) if (p.alive && !p.escaped && Math.abs(tx(p) - tx(e)) + Math.abs(ty(p) - ty(e)) <= r) hurt(p, dmg, e.x, e.y, null, 'melee', 0, { hp: true }); } }); } }
  },

  // ---------- every step ----------
  tick(dt) {
    const B = G.brk, P = G.brkPlan; if (G.over) return;
    for (const p of G.players) if (p.safe > 0) { p.safe -= dt; if (p.alive && p.atkT > 0) { p.inv = 0; p.safe = 0; } }
    // keys: there is always another on the way while somebody is locked up
    const need = Breakout.most();
    if ((P.key -= dt) <= 0) { P.key = B.lock ? BRK.every * .7 : BRK.every; for (let n = P.begun ? 1 : 2; n > 0 && Breakout.supply() < need; n--) { const L = dropPool(false).filter(([x, y]) => G.players.every(q => !q.alive || Math.abs(tx(q) - x) + Math.abs(ty(q) - y) > 6)); if (L.length) { const [x, y] = mrand.pick(L); tileItem('key', x, y).k = 'jail'; G.fx.push({ k: 'ring', x: x * TS + 8, y: y * TS + 8, t: .35 }); } } P.begun = 1; }
    if ((P.drop -= dt) <= 0) { P.drop = BRK.drop; const L = dropPool(false); if (L.length && Breakout.supply() < need) { const [x, y] = mrand.pick(L); G.drops.push({ tx: x, ty: y, t: 3, ph: 0, kind: 'jkey', content: ['key:jail'] }); sfx('drop_warn'); announce('A PRISON KEY FALLS FROM THE SKY!', 2); } }
    Breakout.warden(dt);
    G.teams.forEach((q, t) => {
      const held = Breakout.held(t), free = Breakout.free(t);
      // a Fellowship with nobody at liberty picks its own lock, slowly
      if (held.length && !free.length) { if (!B.self[t]) { B.self[t] = G.time + BRK.self; if (t === 0) announce('ALL LOCKED UP! SOMEBODY IS PICKING THE LOCK', 3); } else if (G.time >= B.self[t]) { const p = mrand.pick(held); B.self[t] = 0; Breakout.release(p, Math.round(p.maxhp * BRK.selfHp)); announce(CLASSES[p.cls].name + ' BROKE FREE!', 2); } } else B.self[t] = 0;
      if (!held.length && !B.known[t]) { B.known[t] = 1; if (t === 0) { announce('ALL THREE ARE FREE! THE WAY OUT IS LIT', 3); sfx('secret'); } if (!B.lock) Breakout.lockdown(); }
      q.pts = B.gone[t];
    });
    // the one you play has walked out: take up one who is still inside
    const me = G.players[G.me || 0]; if (me.escaped || !me.alive) { const q = Breakout.free(0).find(c => !c.friend); if (q) Expedition.take(G.players.indexOf(q)); }
    Breakout.rank();
  },
  // who is ahead: out first, then heads outside, at liberty, companions ever freed, fewest recaptures, and the shortest way to the gate
  rank() {
    const B = G.brk, E = B.exit, way = t => Teams.crew(t).reduce((a, p) => a + (p.escaped ? 0 : Math.abs(tx(p) - E.x) + Math.abs(ty(p) - E.y)), 0);
    const L = [0, 1, 2, 3].sort((a, b) => (B.fin[a] || 1e9) - (B.fin[b] || 1e9) || B.gone[b] - B.gone[a] || Breakout.free(b).length - Breakout.free(a).length || B.rescued[b].length - B.rescued[a].length || B.caught[a] - B.caught[b] || way(a) - way(b) || a - b);
    L.forEach((t, i) => { G.teams[t].place = i + 1; }); return L;
  },
  over: () => G.brk.fin.every(Boolean) || !!G.brk.end && G.time >= G.brk.end,
  // the end: whoever still sits in a cell is let out unhurt, so that the road goes on with the health they had
  settle() { Breakout.rank(); for (const p of G.players) if (p.jail >= 0) { G.brk.cells[p.jail].who = -1; p.jail = -1; p.alive = true; p.hp = p.jailHp; } },

  // ---------- computer warriors: only what anybody can see ----------
  beside(i, B) { const c = G.brk.cells[i]; let best = null, bd = 1e9; for (let d = 0; d < 4; d++) { const x = c.x + DX[d], y = c.y + DY[d]; if (solidT(x, y)) continue; const v = B.dist[idx(x, y)]; if (v >= 0 && v < bd) { bd = v; best = [x, y]; } } return best; },
  wish(p, consider, B) {
    const K = G.brk, held = Breakout.held(p.team), well = p.hp > p.maxhp * .45, locked = held.filter(Breakout.needsKey).length;
    if (K.known[p.team] && !held.length) { consider(K.exit.x, K.exit.y, 9000, 'exit'); return true; }
    for (const q of held) { if (p.pk || !Breakout.needsKey(q)) { const s = Breakout.beside(q.jail, B); if (s) consider(s[0], s[1], 1500, 'seal'); } }
    if (p.pk < Math.min(BRK.carry, Math.max(1, locked))) { for (const it of Breakout.loose()) consider(Math.floor(it.x / TS), Math.floor(it.y / TS), locked ? 1100 : 150, 'item'); if (locked) { for (const c of G.W.chests) if (c.state === 0) consider(c.x, c.y, 220, 'chest'); if (well) for (const e of G.enemies) if (e.warden ? p.hp > p.maxhp * .7 : e.elite || e.jg !== undefined) consider(tx(e), ty(e), e.warden ? 260 : 130, 'fight'); } }
    return false;
  },
  ai(p, consider, B) {
    if (Breakout.wish(p, consider, B)) return;
    for (const q of G.players) if (q !== p && q.alive && !q.escaped && !allied(p, q) && !unseen(q)) { const d = B.dist[idx(tx(q), ty(q))]; if (d >= 0 && d < 12 && p.hp > p.maxhp * .5) consider(tx(q), ty(q), 260, 'fight'); }
  },
  ally(p, B, foes) {
    let near = null, nd = 4; for (const e of foes) { const d = B.dist[idx(tx(e), ty(e))]; if (d >= 0 && d < nd && e.st !== 'dormant') { nd = d; near = e; } } if (near && p.hp > p.maxhp * .4 && !(G.brk.known[p.team] && !Breakout.held(p.team).length)) return [tx(near), ty(near), 'fight'];
    let best = null, bs = 0; const mates = G.players.filter(q => q !== p && q.team === p.team && q.alive && q.ai && q.aiGoal); Breakout.wish(p, (x, y, v, kind) => { const d = B.dist[idx(x, y)]; if (d < 0) return; let s = v / (d + 4); if (kind !== 'fight' && kind !== 'exit' && mates.some(q => q.aiGoal.x === x && q.aiGoal.y === y)) s *= .3; if (s <= bs) return; bs = s; best = [x, y, kind]; }, B); return best;
  },

  // ---------- on screen ----------
  cage(i) {
    const c = G.brk.cells[i], pal = G.pal, open = c.who < 0, S = cageSprite(G.worldIdx, 1, open, pal), X = c.x * TS - 4, Y = c.y * TS - 15, me = G.players[G.follow !== undefined ? G.follow : G.me || 0]; ctx.drawImage(S.back, X, Y);
    if (!open) { const q = G.players[c.who], up = Math.floor((G.time + q.id * 1.7) / 2) % 3 === 0; ctx.drawImage(Spr.get('warrior', [pal[0], colOf(q), pal[2]], { cls: q.cls, cos: q.cos || 0, dir: 2, frame: up && !Realms.still() ? 1 : 0 }), c.x * TS, c.y * TS - 3); }
    ctx.drawImage(S.front, X, Y);
    if (!open) { const q = G.players[c.who]; const her = G.teams[q.team].her; if (her) { rectF(colOf(q), c.x * TS - 2, c.y * TS - 33, 20, 20); Heraldry.mark(her, c.x * TS - 1, c.y * TS - 32); } else Teams.mark(q.team, c.x * TS + 6, c.y * TS - 22, 1, colOf(q)); if (q.team === me.team) { if (me.pk || !Breakout.needsKey(q)) beacon(c.x * TS + 8, c.y * TS - 16); const say = ['HELP!', 'OVER HERE!', 'GET ME OUT!', 'HURRY!'], n = Math.floor((G.time + q.id * 5) / 9); if ((G.time + q.id * 5) % 9 < 1.6) T2(say[(n + q.id) % 4], c.x * TS + 8, c.y * TS - 34, 2, 1, pal, 'c'); } }
  },
  ground() {
    const B = G.brk, pal = G.pal, me = G.players[G.follow !== undefined ? G.follow : G.me || 0], on = Math.floor(G.time * 4) % 2;
    if (B.known[me.team]) { const x = B.exit.x * TS, y = B.exit.y * TS, c = colOf(me), wait = Math.ceil(B.open - G.time); rectF(c, x - 3, y - 3, 22, 22); rectF(pal[0], x - 1, y - 1, 18, 18); rectF(on ? c : pal[2], x + 3, y + 3, 10, 10); rectF(pal[0], x + 6, y + 6, 4, 4); T2(wait > 0 ? 'OPENS IN ' + wait : 'EXIT', x + 8, y - 12, 2, 1, pal, 'c'); }
    const e = G.enemies.find(e => e.warden); if (e) { const x = Math.round(e.x), y = Math.round(e.y); rectF(pal[on ? 2 : 1], x - 11, y + 6, 22, 3); T2('WARDEN', x, y - 28, 2, 1, pal, 'c'); }
  },
  marks(me) { const B = G.brk, out = []; if (B.known[me.team]) out.push([B.exit.x * TS + 8, B.exit.y * TS + 8]); for (const q of Breakout.held(me.team)) out.push([q.x, q.y]); if (Breakout.held(me.team).length && !me.pk) for (const it of Breakout.loose()) out.push([it.x, it.y]); return out; },
  // under the clock: for each Fellowship who is at liberty and who is out, then your keys
  hud(p) {
    const pal = G.pal, B = G.brk, split = splitOn(), y = HUDH, w = 104, x0 = Math.round((VW - w * 4 - 96) / 2); rectF(pal[0], x0 - 4, y, w * 4 + 104, 21);
    G.teams.forEach((q, t) => { const x = x0 + t * w, c = PCOL[hueOf(t)]; if (t === p.team) rectF(pal[1], x, y + 2, w - 6, 17); Teams.mark(t, x + 3, y + 5, 2, c); Teams.crew(t).forEach((m, k) => { const X = x + 18 + k * 18; rectF(c, X, y + 5, 14, 11); if (m.jail >= 0) { rectF(pal[0], X + 1, y + 6, 12, 9); for (let j = 0; j < 3; j++) rectF(c, X + 3 + j * 4, y + 6, 1, 9); } else if (m.escaped) { rectF(pal[2], X + 3, y + 8, 8, 5); } }); if (B.fin[t]) T2('OUT', x + 74, y + 7, 2, 1, pal); });
    const left = B.end ? Math.max(0, Math.ceil(B.end - G.time)) : 0; T2(left ? 'LAST CALL ' + left : 'KEYS ' + (p.pk || 0) + '/' + BRK.carry, x0 + w * 4 + 46, y + 7, left && Math.floor(G.time * 3) % 2 ? 1 : 2, 1, pal, 'c');
    if (!split && !G.over && !Breakout.free(p.team).length && B.self[p.team]) { const t = 'THE LOCK GIVES IN ' + Math.max(1, Math.ceil(B.self[p.team] - G.time)), W = textW(t, 2) + 28; box((VW - W) / 2, OY + AH * TS / 2 - 18, W, 36, pal); T2(t, VW / 2, OY + AH * TS / 2 - 7, 2, 2, pal, 'c'); }
  },
  tip(p) { const held = Breakout.held(p.team); if (held.length) return p.pk || !Breakout.needsKey(held[0]) ? 'STAND BESIDE YOUR COMPANION\'S CELL AND PRESS USE' : 'PRISON KEYS: GUARDS, CHESTS, THE FLOOR. THE WARDEN CARRIES TWO'; return 'ALL THREE MUST REACH THE EXIT. WHOEVER FALLS IS LOCKED UP AGAIN'; },
  // the next thing to do, for the line under the bar
  guide(me) {
    const B = G.brk, held = Breakout.held(me.team), cell = q => [q.x, q.y];
    if (!held.length) return { k: 'exit', t: G.time < B.open ? 'ALL FREE: HOLD ON AT THE EXIT TILL IT OPENS' : 'ALL FREE: GET EVERY WARRIOR TO THE EXIT', to: B.known[me.team] ? [B.exit.x * TS + 8, B.exit.y * TS + 8] : null };
    const open = held.find(q => me.pk || !Breakout.needsKey(q)); if (open) return { k: 'cell' + open.id, t: 'UNLOCK YOUR ' + CLASSES[open.cls].name, to: Guide.closest(me, held.filter(q => me.pk || !Breakout.needsKey(q)).map(cell)) };
    const it = Guide.item(me, i => i.type === 'key' && i.k === 'jail'); return { k: 'find', t: it ? 'TAKE THE PRISON KEY' : 'FIND A KEY: GUARDS, CHESTS, THE WARDEN', to: it };
  },
  result: t => 'OUT ' + G.brk.gone[t] + '   FREED ' + G.brk.rescued[t].length + '   RECAPTURED ' + G.brk.caught[t]
};
