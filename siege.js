'use strict';
// ===== Mystic Hourglasses: wherever the clock can defeat you, good play wins some of it back. =====
// Lesser 10, greater 20, royal 30 seconds. What chance gives is capped for each match, so nobody can farm the clock; what a portal gives is always given.
const HOUR = { chest: .28, elite: .4, low: 45, rescue: 1.7, cap: { siege: 60, other: 60, stage: 50 } };
const Hour = {
  // not where time decides who survives longest, nor where the clock only ends a race for points
  on: () => !G.adv && Hour.allowed() && !G.lab && !G.quest && !G.bossFight && (G.stage ? G.stage.type !== 'survive' : ['key', 'jail', 'siege'].includes(G.mode)),
  // teams race one clock; in Treasure Rush the haul decides it, so the clock is never added to
  allowed: () => !G.teams && !G.rush,
  cap: () => G.siege ? HOUR.cap.siege : G.stage ? HOUR.cap.stage : HOUR.cap.other,
  give(px, py, v, sure) { if (!Hour.on() || !sure && (G.hourSum || 0) + v > Hour.cap()) return false; if (!sure) G.hourSum = (G.hourSum || 0) + v; Vaults.drop('hourglass', px, py, { v }); G.fx.push({ k: 'ring', x: px, y: py, t: .35 }); return true; },
  chance(px, py, v, c) { const low = G.dur + G.bonusTime - G.time < HOUR.low; if (mrand.chance(Math.min(1, c * (low ? HOUR.rescue : 1)))) Hour.give(px, py, v); },   // kinder when there is little left
  chest(c) { if (!Hour.on()) return; const rare = c.kind === 'royal' || c.kind === 'secret'; Hour.chance(c.x * TS + 8, c.y * TS + 8, rare ? 30 : 10, rare ? 1 : HOUR.chest); },
  slain(e) { if (!Hour.on() || e.summoned || e.decoy || e.portal || e.boss) return; if (e.guardian) Hour.chance(e.x, e.y, 20, 1); else if (e.elite) Hour.chance(e.x, e.y, 10, HOUR.elite); },
  taken(p, it) { const v = it.v || 20; G.bonusTime += v; sfx(v > 10 ? 'secret' : 'pick'); floatText(p.x, p.y - 14, '+' + v + ' SEC', 2); if (v >= 30) announce('THIRTY SECONDS MORE!', 1.8); }
};

// ===== Dungeon Siege: The Final Breach. Three portals, two gates of Guardians, one lord of the world. =====
// G.siege is what everyone may know (it is sent to other devices). G.siegePlan stays on the host.
const SIEGE = {
  portals: 3, gates: 2, hp: [520, 1000], brood: [3, 2], every: [7, 21], first: [2, 1.5], guard: 190, bossHp: 3.8, clock: .32, stage: { hp: .62, brood: [2, 1], every: [11, 34], guard: .48, budget: 12, heal: .35 },   // health of a portal and of a gate, how many of their own may live, seconds between two, and a Guardian's health
  rest: 6, show: 9.5, burst: 6.5, grace: 5, floor: 60,        // seconds before the second act; the entrance, and when the lord steps out; time given for the last act, and the least there will be
  lives: 3,   // each warrior, for the whole siege. A third fall is the last
  pay: { portal: 150, gate: 250, guard: 100, boss: 400, foe: 10 }, crowd: 22, spaced: 11, clear: 9, tries: 60
};
const ACTS = ['', 'THE INVASION', 'THE GUARDIANS', 'THE FINAL BREACH'];
// how the lord of each world arrives. a: marks drawn into the breach, b: marks thrown out of it, by: how they fly, net: what spreads over the floor, veil: what fills the air [mark, sideways, down], cry: what everybody reads
const SHOWS = [
  { a: 'ember', b: 'flame', by: 'fountain', net: 'cracks', veil: ['ember', 6, 26], cry: 'THE EARTH SPLITS AND LAVA RISES!' },
  { a: 'shard', b: 'shard', by: 'shatter', net: 'spikes', veil: ['shard', 90, 14], cry: 'THE CRYSTALS SHATTER IN A FREEZING WIND!' },
  { a: 'leaf', b: 'root', by: 'whirl', net: 'roots', veil: ['leaf', 46, 22], cry: 'THE ROOTS TEAR THE GROUND OPEN!' },
  { a: 'bone', b: 'ghost', by: 'rise', net: 'graves', veil: ['ghost', 8, -34], cry: 'THE SOULS OF THE DEAD ARE RISING!' },
  { a: 'wave', b: 'wave', by: 'whirl', net: 'whirlpool', veil: ['bubble', 24, 40], cry: 'A WHIRLPOOL SWALLOWS THE HALL!' },
  { a: 'sand', b: 'ankh', by: 'storm', net: 'rays', veil: ['sand', 130, 6], cry: 'A GOLDEN SANDSTORM RISES!' },
  { a: 'rock', b: 'gear', by: 'fountain', net: 'rails', veil: ['rock', 0, 90], cry: 'THE MINE IS CAVING IN!' },
  { a: 'flame', b: 'flame', by: 'ring', net: 'cracks', veil: ['ember', 20, -60], cry: 'A WALL OF DRAGONFIRE!' },
  { a: 'drop', b: 'bubble', by: 'rise', net: 'pools', veil: ['bubble', 10, -24], cry: 'THE SWAMP BOILS OVER!' },
  { a: 'bat', b: 'bat', by: 'flock', net: 'rays', veil: ['bat', 60, -18], cry: 'A BLOOD MOON. A THOUSAND WINGS!' },
  { a: 'bubble', b: 'wave', by: 'ring', net: 'waves', veil: ['bubble', 6, -70], cry: 'THE DEEP CRASHES IN!' },
  { a: 'rune', b: 'rune', by: 'orbit', net: 'circle', veil: ['rune', 10, -14], cry: 'A FORBIDDEN CIRCLE IS DRAWN!' },
  { a: 'gear', b: 'sword', by: 'shatter', net: 'chains', veil: ['spike', 0, 110], cry: 'CHAINS SNAP AND IRON FALLS!' },
  { a: 'web', b: 'web', by: 'shatter', net: 'web', veil: ['web', 4, 18], cry: 'THE GREAT WEB TREMBLES!' },
  { a: 'ray', b: 'ray', by: 'orbit', net: 'rays', veil: ['ray', 0, 44], cry: 'THE HEAVENS BREAK OPEN!' },
  { a: 'toy', b: 'toy', by: 'fountain', net: 'tent', veil: ['drop', 34, 30], cry: 'THE LAST SHOW BEGINS!' },
  { a: 'warp', b: 'warp', by: 'orbit', net: 'fracture', veil: ['warp', -30, -30], cry: 'REALITY COMES APART!' }
];
GLYPH.leaf = '..22|.221|221.|2...';
const Siege = {
  // ---------- the maze: six open places, called by shapeWorld() ----------
  shape(W, r, clear) {
    const t = W.t, breach = r.pick([[23, 24], [23, 7], [11, 15], [35, 15]]); let best = null, bs = 1e9; const D = STARTS.map(s => Vaults.walk(t, [[s.x, s.y]])), far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    for (let n = 0; n < SIEGE.tries && bs > 5; n++) {
      const L = []; for (let i = 0; i < SIEGE.portals + SIEGE.gates; i++) for (let k = 0; k < 50 && L.length === i; k++) { const q = [5 + 2 * r.int(0, 18), 5 + 2 * r.int(0, 10)]; if (q[0] > 17 && q[0] < 29 && q[1] > 9 && q[1] < 21) continue; if (far(q, breach) >= 9 && L.every(o => far(o, q) >= SIEGE.spaced - (n >> 4)) && STARTS.every(s => far([s.x, s.y], q) >= SIEGE.clear) && D[0][q[1] * MW + q[0]] >= 0) L.push(q); }
      if (L.length < SIEGE.portals + SIEGE.gates) continue; const near = l => { const v = D.map(d => Math.min(...l.map(q => d[q[1] * MW + q[0]]))); return Math.max(...v) - Math.min(...v); }, s = Math.max(near(L.slice(0, SIEGE.portals)), near(L.slice(SIEGE.portals)) * .5);
      if (s < bs) { bs = s; best = L; }   // no corner may have a portal much closer than another
    }
    if (!best) best = [[9, 9], [37, 9], [23, 27], [9, 23], [37, 23]].filter(q => far(q, breach) >= 5).concat([[15, 5], [31, 5]]).slice(0, 5);
    best.forEach(([x, y], i) => clear(x, y, i < SIEGE.portals ? 1 : 2)); clear(breach[0], breach[1], 3); W.siege = { spots: best, breach, fair: bs }; W.chambers = best.concat([breach]);
    W.items = W.items.filter(it => W.chambers.every(q => far(q, [it.x, it.y]) > 1)); W.keep = new Set(); for (const [x, y] of W.chambers) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) W.keep.add((y + j) * MW + x + i);   // nothing falls onto a portal
  },

  // ---------- the start ----------
  setup() {
    G.sched = G.sched.filter(e => !['guardian', 'final', 'mystickey'].includes(e[1])); const P = G.W.siege; G.siege = { act: 1, rest: 0, show: 0, down: 0, spots: P.spots, breach: P.breach, born: false }; G.siegePlan = { hard: clamp(G.dur / 300, .75, 1.3), brood: [] }; G.bossDown = 0;
    for (const p of G.players) p.ms = 0; for (let i = 0; i < SIEGE.portals; i++) Siege.raise(i, 1); if (G.stage) { G.enemies = Siege.left(); G.budget = SIEGE.stage.budget; } else { G.budget += 14; G.dur = Math.round(G.dur * SIEGE.clock); announce('ACT 1: THE INVASION', 3); }   // the rest of the time has to be won from the portals
  },
  hard: () => (G.stage ? SIEGE.stage.hp * (G.hpMul || 1) : G.siegePlan.hard),
  rate: k => (G.stage ? SIEGE.stage : SIEGE)[k],
  raise(i, grade) {
    const [x, y] = G.siege.spots[i], e = spawnEnemy('portal', x, y, false); if (!e) return null; e.portal = 1; e.grade = grade; e.sid = i; e.aware = true; e.st = 'move'; e.hx = e.x; e.hy = e.y; e.pts = grade > 1 ? 800 : 500; e.hp = e.maxhp = Math.round(SIEGE.hp[grade - 1] * Siege.hard()); e.spawnT = SIEGE.first[grade - 1] + (grade > 1 ? 0 : i * 1.4); return e;
  },
  left: () => G.enemies.filter(e => e.grade),

  // ---------- what a portal does, instead of updatePortal() ----------
  portal(e, dt) {
    e.x = e.hx; e.y = e.hy; if ((e.spawnT -= dt) > 0) return; const g = e.grade - 1, kin = G.enemies.filter(m => m.brood === e.sid).length; if (kin >= Siege.rate('brood')[g] || G.enemies.length >= SIEGE.crowd) { e.spawnT = 1.5; return; }
    e.spawnT = Siege.rate('every')[g] * (.7 + .15 * Siege.left().length); const L = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if ((x || y) && !solidT(tx(e) + x, ty(e) + y)) L.push([tx(e) + x, ty(e) + y]); if (!L.length) return;
    const [x, y] = mrand.pick(L), wp = worldPop(), m = g ? Siege.guardian(x, y) : spawnEnemy(mrand.pick(wp.p.filter(id => BEST[id].tier <= 3).length ? wp.p.filter(id => BEST[id].tier <= 3) : wp.p), x, y, false); if (!m) return;
    m.brood = e.sid; m.aware = true; m.st = 'move'; const n = G.siegePlan.brood; n[e.sid] = (n[e.sid] || 0) + 1; if (!g && n[e.sid] > 8) m.summoned = true;   // a portal left open is no farm
    G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .35 }); sfx(g ? 'warn' : 'monster_spawn'); if (g && n[e.sid] === 1 && !G.siegePlan.said) { G.siegePlan.said = 1; announce('GUARDIANS POUR OUT: BREAK THE GATES!', 2.8); }
  },
  guardian(x, y) { const wp = worldPop(), id = mrand.pick(wp.e), e = spawnEnemy(id, x, y, BEST[id].tier < 4); if (!e) return null; e.guardian = true; e.dmg = Math.min(2, e.dmg); e.hp = e.maxhp = Math.round(SIEGE.guard * (G.stage ? SIEGE.stage.guard : 1) * Siege.hard()); G.budget += TIERTHREAT[e.tier]; return e; },   // the same strength in every world; they stay when their gate falls

  // ---------- the score: work, not the last blow ----------
  hurt(e, owner, dmg) { if ((e.grade || e.guardian || e.boss) && !e.decoy) owner.ms += dmg; },
  slain(e, owner) {
    const pay = SIEGE.pay; if (e.decoy) return; if (e.boss) return share(e, pay.boss, () => 1, owner); if (e.guardian) return share(e, pay.guard, () => 1, owner);
    if (!e.grade) { if (owner && owner.isPlayer && !e.summoned) owner.ms += pay.foe; return; }
    const S = G.siege, g = e.grade > 1, left = Siege.left().length; S.down++; share(e, g ? pay.gate : pay.portal, () => 1, owner); G.shake = .4; sfx('boom'); sfx('collapse'); G.fx.push({ k: 'boom', x: e.x, y: e.y, t: .3 }, { k: 'ring', x: e.x, y: e.y, t: .5 });
    Hour.give(e.x, e.y, g ? 30 : 20, true); for (const t of g ? ['heart', 'heart', 'crystal', 'crystal', G.runes ? 'power' : 'range', 'power'] : ['heart', 'crystal', 'crystal', 'power']) tileItem(t, tx(e), ty(e), true);
    if (mrand.chance(g ? 1 : .5)) tileItem('w:' + mrand.pick(['sword', 'axe', 'bow', 'crossbow', 'lightning', 'fire']), tx(e), ty(e), true); if (canStone() && mrand.chance((g ? 1 : .4) * lean())) placeStone(e.x, e.y);
    if (left) announce(g ? 'ONE GATE LEFT!' : left === 1 ? 'ONE PORTAL LEFT!' : 'A PORTAL FALLS!', 2);
  },

  // called by killPlayer(), after the way back has been set: how many lives are left
  spent(p) {
    const left = SIEGE.lives - p.stats.deaths, me = p === G.players[G.me || 0] || !p.ai;
    if (left > 0) { if (me) announce(left === 1 ? 'LAST LIFE!' : left + ' LIVES LEFT', 2); return; }
    p.out = true; p.outT = G.time; p.respawnT = 0; p.revived = 9; floatText(p.x, p.y - 20, 'NO LIVES LEFT', 2); if (me) announce('NO LIVES LEFT', 2.4);
  },

  // ---------- every step ----------
  time: () => G.dur + G.bonusTime - G.time,
  tick(dt) {
    const S = G.siege; if (G.over) return false; if (S.born && G.bossDown) return true;
    if (S.act < 3 && !S.rest && !Siege.left().length) { if (S.act === 1) { S.rest = SIEGE.rest; Siege.rally(); announce('THE INVASION IS BROKEN. SOMETHING STIRS...', 3); sfx('win'); } else Siege.breach(); }
    if (S.rest > 0) { const was = Math.ceil(S.rest); S.rest = Math.max(0, S.rest - dt); if (Math.ceil(S.rest) !== was && S.rest < 4) { sfx('warn'); G.shake = Math.max(G.shake, .12); } if (!S.rest) { S.act = 2; for (let i = 0; i < SIEGE.gates; i++) Siege.raise(SIEGE.portals + i, 2); G.shake = .5; sfx('collapse'); announce('ACT 2: THE GUARDIANS', 3); } }
    if (S.act === 3 && S.show < SIEGE.show) Siege.entrance(dt);
    if (Siege.time() <= 0) G.lost = true; return false;
  },
  // a Fellowship catches its breath between two acts
  rally() { if (G.stage) for (const p of G.players) if (p.team === 0 && p.alive && !p.escaped) { p.hp = Math.min(p.maxhp, p.hp + Math.round(p.maxhp * SIEGE.stage.heal)); floatText(p.x, p.y - 14, 'RALLY!', 2); } },
  breach() { const S = G.siege; Siege.rally(); S.act = 3; S.show = .001; G.bonusTime += Math.max(SIEGE.grace, SIEGE.floor - Siege.time()); announce('ACT 3: THE FINAL BREACH', 3); sfx('collapse'); G.shake = .5; },
  // the clock stands still until the lord of this world is here
  entrance(dt) {
    const S = G.siege, was = S.show, at = s => was < s && S.show >= s; S.show += dt; G.bonusTime += dt; if (!S.born) G.shake = Math.max(G.shake, .04 + .16 * S.show / SIEGE.burst * (Math.sin(S.show * 5) > 0 ? 1 : .4));
    if (at(1.2)) sfx('gate'); if (at(2.6)) { announce(SHOWS[G.worldIdx].cry, 2.8); sfx('ult_charge'); } if (at(4.2)) sfx('mon_dragon'); if (at(5.3)) sfx('ult_charge');
    if (!at(SIEGE.burst) || S.born) return; const [x, y] = S.breach, X = x * TS + 8, Y = y * TS + 8; S.born = true; G.shake = .8; sfx('ult'); sfx('boom'); sfx('collapse');
    for (const p of G.players) if (p.alive && !p.escaped && Math.hypot(p.x - X, p.y - Y) < 40) knockback(p, X, Y, 2);   // nobody is standing where the lord steps out
    const e = spawnBoss(G.worldIdx, x, y, !!G.stage && Siege.depth() < 5); if (e) { e.hp = e.maxhp = Math.round(e.maxhp * (G.stage ? (G.ease ? G.ease.lord : 1) : SIEGE.bossHp)); e.shield = 1.6; e.cdB = 2.6; }
  },
  depth: () => { const h = Expedition.hero; return h && h.fw && h.fw.run ? h.fw.run.stage : 0; },

  // ---------- computer warriors ----------
  ai(p, consider) { const well = p.hp > p.maxhp * .35; for (const e of G.enemies) if (!e.decoy) { if (e.boss) consider(tx(e), ty(e), well ? 380 : 40, 'fight'); else if (e.grade) consider(tx(e), ty(e), well ? 340 : 60, 'fight'); else if (e.guardian) consider(tx(e), ty(e), well ? 200 : 20, 'fight'); } const S = G.siege; if (S.act === 3 && !S.born) consider(S.breach[0] + (p.id % 2 ? 3 : -3), S.breach[1] + (p.id > 1 ? 2 : -2), 120, 'item'); },
  ally(p, B, foes) {
    const L = G.players[G.me]; let well = p.hp > p.maxhp * .35; const at = (x, y) => B.dist[idx(x, y)]; let near = null, nd = 4; for (const e of foes) { const d = at(tx(e), ty(e)); if (d >= 0 && d < nd && e.st !== 'dormant') { nd = d; near = e; } }
    for (const q of G.players) if (q.team === 0 && !q.alive && !q.escaped && (q.revived || 0) < 1) { const d = at(tx(q), ty(q)); if (d >= 0 && d < 24) return [tx(q), ty(q), 'revive']; }
    if (!well) { let h = null, hd = 30; for (const it of G.items) if (it.type === 'heart') { const d = at(Math.floor(it.x / TS), Math.floor(it.y / TS)); if (d >= 0 && d < hd) { hd = d; h = it; } } if (h) return [Math.floor(h.x / TS), Math.floor(h.y / TS), 'item']; well = p.hp > p.maxhp * .12; }   // nothing to heal with: fight on rather than stand and wait
    if (near && well) return [tx(near), ty(near), 'fight'];
    for (const it of G.items) if (it.type === 'hourglass') { const x = Math.floor(it.x / TS), y = Math.floor(it.y / TS), d = at(x, y); if (d >= 0 && d < (Siege.time() < 80 ? 40 : 14)) return [x, y, 'item']; }
    let best = null, bs = 1e9; for (const e of G.enemies) if ((e.grade || e.guardian || e.boss) && !e.decoy) { const d = at(tx(e), ty(e)); if (d < 0) continue; const s = d + (L.alive ? 1.2 * (Math.abs(tx(L) - tx(e)) + Math.abs(ty(L) - ty(e))) : 0) - (e.boss ? 20 : 0); if (s < bs) { bs = s; best = e; } } return best && well ? [tx(best), ty(best), 'fight'] : null;   // where the leader is fighting
  },

  // how dark it is, 0 to 1
  shade() { const S = G.siege, s = S.show; if (S.act < 3) return 0; return s < SIEGE.burst ? .62 * clamp(s / 2.2, 0, 1) : .62 - .44 * clamp((s - SIEGE.burst) / 2.5, 0, 1); },

  // ---------- words ----------
  marks() { const S = G.siege; return S.rest ? S.spots.slice(SIEGE.portals) : S.act === 3 && !S.born ? [S.breach] : []; },
  line() { const S = G.siege; return S.rest ? 'GATES OPEN IN ' + Math.ceil(S.rest) : S.act === 3 ? S.born ? 'DEFEAT ' + BOSSES[G.worldIdx].name : 'THE FINAL BREACH' : S.act === 2 ? 'BREAK THE TWO GATES' : 'BREAK THE PORTALS. ' + SIEGE.lives + ' LIVES EACH'; },
  tip() { const S = G.siege; return S.rest ? 'TAKE THE HOURGLASSES AND HEAL. TWO GATES OF GUARDIANS ARE COMING' : S.act === 3 ? S.born ? 'BRING THE LORD OF THIS WORLD DOWN BEFORE TIME RUNS OUT' : 'STAND BACK FROM THE BREACH' : S.act === 2 ? 'GUARDIANS KEEP COMING UNTIL BOTH GATES ARE BROKEN' : 'MONSTERS KEEP COMING UNTIL ALL THREE PORTALS ARE BROKEN. EACH GIVES TIME'; },
  failed: () => { const S = G.siege, n = Siege.left().length; return S.act === 3 ? 'SIEGE LOST: ' + BOSSES[G.worldIdx].name + ' STANDS' : 'SIEGE LOST: ' + n + (S.act === 2 ? n === 1 ? ' GATE STANDS' : ' GATES STAND' : n === 1 ? ' PORTAL STANDS' : ' PORTALS STAND'); }
};
