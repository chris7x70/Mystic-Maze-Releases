'use strict';
// ===== The 17 named bosses: one per world, built from a shared set of telegraphed moves =====
// move = [kind, options]. Every move marks its target tiles before it lands. Damage: 20 = one heart, 40 = two.
const BMV = (k, o) => Object.assign({ k }, o || {});
const BOSSKIT = [
  { spd: 2.0, weak: ['ice', 10], m: [BMV('cross', { n: 5, d: 20, fire: 1 }), BMV('leap', { r: 1, d: 40 })], m2: [BMV('lob', { n: 5, d: 20, fire: 1 })] },
  { spd: 2.0, weak: ['fire', 11], m: [BMV('shot', { d: 20, big: 1, freeze: .6 }), BMV('slam', { r: 2, d: 20, freeze: .8 })], m2: [BMV('summon', { id: 'bat', n: 3 })] },
  { spd: 1.5, weak: ['fire', 11], m: [BMV('cross', { n: 7, d: 20 }), BMV('slam', { r: 2, d: 20 })], m2: [BMV('lob', { n: 4, d: 20, root: 1 })] },
  { spd: 2.6, ghost: 1, weak: ['heavy', 4, 13], m: [BMV('slam', { r: 1, d: 40 }), BMV('leap', { r: 1, d: 20 })], m2: [BMV('summon', { id: 'skeleton', n: 3 })] },
  { spd: 1.6, weak: ['bolt', 2], m: [BMV('beam', { n: 9, d: 20 }), BMV('fan', { d: 20, slow: 1 })], m2: [BMV('pull', { n: 8, d: 20 })] },
  { spd: 1.8, weak: ['fire', 11], m: [BMV('beam', { n: 8, d: 40 }), BMV('summon', { id: 'mummy', n: 2 })], m2: [BMV('lob', { n: 6, d: 20, slow: 1 })] },
  { spd: 2.8, weak: [], m: [BMV('lob', { n: 3, d: 20 }), BMV('slam', { r: 1, d: 20 })], m2: [BMV('summon', { id: 'goblin', n: 4 })] },
  { spd: 1.8, fireImm: 1, weak: ['ice', 10], m: [BMV('breath', { n: 6, d: 40, fire: 1 }), BMV('slam', { r: 2, d: 20 })], m2: [BMV('lob', { n: 9, d: 20, fire: 1 })] },
  { spd: 1.3, poisonImm: 1, weak: ['fire', 11], m: [BMV('lob', { n: 5, d: 20, poison: 1 }), BMV('slam', { r: 2, d: 40 })], m2: [BMV('summon', { id: 'blob', n: 3 })] },
  { spd: 2.8, weak: ['holy', 5], m: [BMV('leap', { r: 1, d: 20, drain: 1 }), BMV('beam', { n: 3, d: 20, drain: 1 })], m2: [BMV('summon', { id: 'bat', n: 4 })] },
  { spd: 2.2, weak: ['bolt', 2], m: [BMV('charge', {}), BMV('shot', { d: 20, big: 1 })], m2: [BMV('leap', { r: 2, d: 20 })] },
  { spd: 1.7, weak: ['heavy', 4, 13], m: [BMV('fan', { d: 20 }), BMV('shield', { t: 3 })], m2: [BMV('leap', { r: 1, d: 20 }), BMV('summon', { id: 'imp', n: 2 })] },
  { spd: 1.7, weak: ['dagger', 3, 12], m: [BMV('beam', { n: 4, d: 40 }), BMV('pull', { n: 7, d: 20 })], m2: [BMV('cross', { n: 2, d: 40 })] },
  { spd: 2.4, weak: ['fire', 11], m: [BMV('fan', { d: 20, slow: 1 }), BMV('leap', { r: 1, d: 40 })], m2: [BMV('summon', { id: 'spider', n: 3 })] },
  { spd: 2.2, weak: ['arrow', 'dark', 1, 15], m: [BMV('cross', { n: 8, d: 20 }), BMV('lob', { n: 6, d: 20 })], m2: [BMV('leap', { r: 2, d: 40 })] },
  { spd: 2.4, weak: [], m: [BMV('beam', { n: 4, d: 20 }), BMV('lob', { n: 4, d: 20, fire: 1 })], m2: [BMV('decoy', { n: 2 })] },
  { spd: 2.0, weak: [], m: [BMV('pull', { n: 9, d: 20 }), BMV('slam', { r: 1, d: 40 }), BMV('fan', { d: 20 })], m2: [BMV('lob', { n: 8, d: 20 })] }
];
const BOSSES = BOSS_ART.map(([w, name, hp, atk, half, weakText, art], i) => ({ w, id: 'boss_' + w, name, hp, atk, half, weakText, art, kit: BOSSKIT[i] }));
for (const B of BOSSES) {
  BEST[B.id] = { name: B.name, hp: B.hp / 12, atk: 2, spd: B.kit.spd, tier: 5, pts: 2000, sz: 3, hw: 9, idle: 'wander', act: 'chase', det: 99, at: null, boss: 1, phase: B.kit.ghost, fireImm: B.kit.fireImm, poisonImm: B.kit.poisonImm, slowImm: 1, freezeImm: 1, loot: 'hoard' };
}
const bossCache = new Map();
function bossSprite(w, pal) {
  const k = w + '|' + pal.join(); let s = bossCache.get(k); if (s) return s;
  if (bossCache.size > 80) bossCache.clear();
  s = document.createElement('canvas'); s.width = s.height = 24; const q = s.getContext('2d');
  const r = (c, a, b, ww, hh) => { q.fillStyle = pal[c]; q.fillRect(a, b, ww, hh); };
  BOSSES[w].art({ r, p: (c, a, b) => r(c, a, b, 1, 1), m: (c, a, b, ww, hh) => { r(c, a, b, ww, hh); r(c, 24 - a - ww, b, ww, hh); } });
  bossCache.set(k, s); return s;
}
// weakness by damage kind or by the attacker's class
function bossDamage(e, dmg, owner, kind) {
  const weak = BOSSES[e.boss - 1].kit.weak;
  return weak.includes(kind) || (owner && owner.isPlayer && weak.includes(owner.cls)) ? Math.round(dmg * 1.35) : dmg;
}
// quick = the lighter version for Quick Match: half health and no second phase
function spawnBoss(w, x, y, quick) {
  const B = BOSSES[w]; if (!B) return null;
  const e = spawnEnemy(B.id, x, y, false); if (!e) return null;
  e.boss = w + 1; e.guardian = true; e.aware = true; e.st = 'move'; e.quick = !!quick; e.cdB = 2; e.turn = 0;
  e.maxhp = e.hp = Math.round(e.hp * (quick ? .5 : 1));
  G.budget += 16; announce(B.name + ' HAS AWOKEN!', 3.5); G.shake = .3; if (typeof CRIES !== 'undefined' && CRIES[e.id]) sfx('v_' + e.id); return e;
}
const bossFoes = () => G.players.filter(p => p.alive && !p.escaped && !p.aw && !unseen(p));
function bossLine(x, y, d, n) { const out = []; for (let i = 1; i <= n; i++) { const a = x + DX[d] * i, b = y + DY[d] * i; if (solidT(a, b)) break; out.push([a, b]); } return out; }
function bossBlock(x, y, r) { const out = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!solidT(x + i, y + j) && tileAt(x + i, y + j) !== T.PIT) out.push([x + i, y + j]); return out; }
// can this move reach someone from here? returns { tiles, dir, target } or null
function bossPlan(e, mv, p) {
  const x = e.ttx, y = e.tty, px = tx(p), py = ty(p), man = Math.abs(px - x) + Math.abs(py - y), cheb = Math.max(Math.abs(px - x), Math.abs(py - y));
  const lined = (px === x || py === y) && man > 0 && lineClear(x, y, px, py), dir = lined ? dirTo(x, y, px, py) : dirOf(px - x, py - y);
  switch (mv.k) {
    case 'slam': return cheb <= mv.r ? { tiles: bossBlock(x, y, mv.r), dir } : null;
    case 'cross': return lined && man <= mv.n ? { tiles: [0, 1, 2, 3].flatMap(d => bossLine(x, y, d, mv.n)), dir } : null;
    case 'beam': case 'breath': return lined && man <= mv.n ? { tiles: bossLine(x, y, dir, mv.n), dir } : null;
    case 'shot': case 'charge': return lined && man <= 11 && man > 1 ? { tiles: bossLine(x, y, dir, 10), dir } : null;
    case 'fan': return man <= 8 ? { tiles: [0, 1, 3].flatMap(t => bossLine(x, y, (dir + t) % 4, 4)), dir } : null;
    case 'pull': return lined && man >= 2 && man <= mv.n ? { tiles: bossLine(x, y, dir, mv.n), dir, target: p } : null;
    case 'leap': { if (man > 10 || man < 2) return null; const spot = [0, 1, 2, 3].map(d => [px + DX[d], py + DY[d]]).find(([a, b]) => !solidT(a, b) && tileAt(a, b) !== T.PIT); return spot ? { tiles: bossBlock(spot[0], spot[1], mv.r), dir, spot } : null; }
    case 'lob': { if (man > 14) return null; const near = bossBlock(px, py, 2), tiles = [[px, py]]; while (tiles.length < mv.n && near.length) tiles.push(near.splice(Math.floor(Math.random() * near.length), 1)[0]); return { tiles, dir }; }
    case 'summon': case 'decoy': return man <= 12 && G.enemies.length < 14 ? { tiles: [], dir } : null;
    case 'shield': return man <= 8 && e.shield <= 0 ? { tiles: [], dir } : null;
  }
  return null;
}
function bossHit(e, mv, tiles) {
  for (const p of bossFoes()) {
    if (!tiles.some(([a, b]) => a === tx(p) && b === ty(p))) continue;
    if (!hurt(p, mv.d, e.x, e.y, null, 'melee', 0, { hp: true })) continue;
    if (mv.freeze) applyStatus(p, { freeze: mv.freeze }, e);
    if (mv.root) applyStatus(p, { root: 1 }, e);
    if (mv.slow) p.slow = 2.5;
    if (mv.poison) p.poison = 3;
    if (mv.drain) e.hp = Math.min(e.maxhp, e.hp + 24);
  }
}
function bossRelease(e) {
  const P = e.move; e.move = null; e.tele = null; if (!P) { e.st = 'move'; return; }
  const mv = P.mv; e.st = 'recover'; e.stT = .7; e.cdB = (e.hp < e.maxhp / 2 && !e.quick ? 1.4 : 2.1) + Math.random();
  const shoot = (d, slow) => G.projs.push({ x: e.x, y: e.y, vx: DX[d] * 110, vy: DY[d] * 110, dmg: 1, own: null, team: 'e', kind: mv.freeze ? 'ice' : 'ball', big: !!mv.big, frz: mv.freeze ? .6 : 0, rng: 10 * TS, brk: 0, slow });
  switch (mv.k) {
    case 'shot': shoot(P.dir); sfx('shoot'); return;
    case 'fan': for (const t of [0, 1, 3]) shoot((P.dir + t) % 4, mv.slow); sfx('shoot'); return;
    case 'charge': e.st = 'dash'; e.dashSteps = 14; e.dashSpd = 100; e.dashHit = false; e.after = 1; e.charge = true; sfx('rush'); return;
    case 'summon': for (let i = 0; i < mv.n; i++) { const spot = bossBlock(e.ttx, e.tty, 2); if (spot.length) { const [a, b] = spot[Math.floor(Math.random() * spot.length)]; const m = spawnEnemy(mv.id, a, b, false); if (m) { m.summoned = true; m.aware = true; m.st = 'move'; } } } return;
    case 'decoy': for (let i = 0; i < mv.n; i++) { const spot = bossBlock(e.ttx, e.tty, 3); if (spot.length) { const [a, b] = spot[Math.floor(Math.random() * spot.length)]; const m = spawnEnemy(e.id, a, b, false); if (m) { m.boss = e.boss; m.decoy = true; m.summoned = true; m.hp = m.maxhp = 24; m.cdB = 99; m.aware = true; m.st = 'move'; } } } return;
    case 'shield': e.shield = mv.t; sfx('block'); return;
    case 'leap': { const [a, b] = P.spot; G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .4 }); e.ttx = a; e.tty = b; e.x = e.px = a * TS + 8; e.y = e.py = b * TS + 8; break; }
    case 'pull': { const p = P.target; if (p.alive && !p.aw && P.tiles.some(([a, b]) => a === tx(p) && b === ty(p))) { const n = [e.ttx + DX[P.dir] * 2, e.tty + DY[P.dir] * 2]; if (!shutT(n[0], n[1])) { p.x = p.px = n[0] * TS + 8; p.y = p.py = n[1] * TS + 8; } } break; }
  }
  bossHit(e, mv, P.tiles); sfx(mv.fire ? 'fire' : mv.k === 'slam' ? 'slam' : mv.k === 'lob' ? 'boom' : 'swing'); G.shake = Math.max(G.shake, .2);
  if (mv.fire) for (const [a, b] of P.tiles.slice(0, 10)) G.fires.push({ tx: a, ty: b, t: .8, delay: .25, own: e });
  G.fx.push({ k: 'flame', tiles: P.tiles, t: .35 });
}
// picks the next move; returns true when the boss has started winding one up (it stands still until it lands)
function bossThink(e) {
  const K = BOSSES[e.boss - 1].kit; if (e.cdB > 0 || e.decoy) return false;
  const late = !e.quick && e.hp < e.maxhp / 2, moves = late ? K.m.concat(K.m2) : K.m;
  if (late && !e.enraged) { e.enraged = 1; announce(BOSSES[e.boss - 1].name + ' IS ENRAGED!', 2.5); if (typeof CRIES !== 'undefined' && CRIES[e.id]) sfx('vh_' + e.id); e.turn = K.m.length; }
  const foes = bossFoes().sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)); if (!foes.length) return false;
  for (let i = 0; i < moves.length; i++) {
    const mv = moves[(e.turn + i) % moves.length], P = bossPlan(e, mv, foes[0]); if (!P) continue;
    e.turn = (e.turn + i + 1) % moves.length; P.mv = mv; e.move = P; e.dir = P.dir; e.st = 'warn'; e.stT = mv.k === 'charge' ? .8 : .85; e.tele = P.tiles.length ? P.tiles : null; e.x = e.ttx * TS + 8; e.y = e.tty * TS + 8; sfx('warn'); return true;
  }
  return false;
}
