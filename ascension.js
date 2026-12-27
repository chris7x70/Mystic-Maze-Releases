'use strict';
// ===== The Ascension: sixteen defenses, staged Ultimates and legendary blows =====
// Only used while the Power Runes are in play (G.runes). Under the original rules nothing in this file runs.
// Rules only: everything here also runs without a screen. The drawing is in ascension-art.js.

// ---------- the sixteen defenses ----------
// hold: guard spent per second while held. cost: guard spent at once. hit: guard one normal blow costs a held defense.
// red: the part of a blow it stops. all: works from every side. cd: seconds before it can be used again, counted from the press.
const DEFENSES = [
  { k: 'royal', n: 'ROYAL GUARD', hold: 12, hit: 10, red: 1, say: 'TIMED: SENDS SHOTS BACK', max: 'BLOCKS SEND OUT A SHOCKWAVE' },
  { k: 'wind', n: 'WINDSTEP', cost: 30, cd: 1.2, dur: 1.2, say: 'LEAPS BACK, WIND TURNS SHOTS', max: 'A WIDER WHIRLWIND' },
  { k: 'arcane', n: 'ARCANE BARRIER', hold: 25, hit: 8, red: 1, all: 1, say: 'GUARDS EVERY SIDE', max: 'STRIKES BACK WITH LIGHTNING' },
  { k: 'quick', n: 'QUICK ESCAPE', cost: 35, cd: 3, dur: 2, say: '65% FASTER FOR A MOMENT', max: 'LASTS LONGER' },
  { k: 'iron', n: 'IRON HIDE', hold: 25, hit: 6, red: .75, all: 1, noKb: 1, say: 'SHRUGS OFF 75%', max: 'SHRUGS OFF MORE FOR LESS' },
  { k: 'fort', n: 'DIVINE FORTRESS', hold: 10, hit: 8, red: 1, noKb: 1, say: 'SHIELDS ALLIES BEHIND', max: 'A WALL OF HOLY LIGHT' },
  { k: 'bone', n: 'BONE FORTRESS', cost: 45, cd: 6, dur: 5, say: 'THREE BONES, THREE BLOWS', max: 'A FOURTH BONE' },
  { k: 'trans', n: 'TRANSMUTATION', cost: 30, cd: 2.5, dur: 1.5, say: 'TURNS SHOTS INTO MANA', max: 'LASTS LONGER' },
  { k: 'bark', n: 'BARKSKIN', cost: 35, cd: 4, dur: 3, red: .6, say: 'HARD BARK, SHARP THORNS', max: 'SHARPER THORNS' },
  { k: 'keg', n: 'POWDER KEG', cost: 40, cd: 2, dur: 1.2, say: 'LEAPS BACK, LEAVES A KEG', max: 'A GREATER BLAST' },
  { k: 'ice', n: 'GLACIAL ARMOR', cost: 40, cd: 4, dur: 3, say: 'ICE SHELL, SHATTERS COLD', max: 'SHATTERS WIDER' },
  { k: 'flame', n: 'FLAME BARRIER', hold: 25, hit: 6, red: .5, all: 1, say: 'BURNS SHOTS AND FOES', max: 'BURNS HOTTER' },
  { k: 'smoke', n: 'SMOKE SCREEN', cost: 50, cd: 5, dur: 2.5, say: 'UNSEEN UNTIL YOU STRIKE', max: 'LEAVES A DECOY' },
  { k: 'stone', n: 'STONE FORM', hold: 30, hit: 5, red: .9, all: 1, noKb: 1, still: 1, say: 'SOLID ROCK, CANNOT MOVE', max: 'CHEAPER TO HOLD' },
  { k: 'mirror', n: 'MIRROR WARD', hold: 25, hit: 8, red: 1, say: 'SENDS SHOTS BACK', max: 'TIMED SHOTS SEEK' },
  { k: 'soul', n: 'SOUL GUARD', hold: 20, hit: 8, red: .7, all: 1, say: 'STORES PAIN, LETS IT GO', max: 'A WIDER SOUL BLAST' }
];
DEFENSES.forEach(g => { g.t = g.hold ? 'held' : 'cast'; g.shown = g.hold || g.cost; });
const newRules = () => typeof G !== 'undefined' && G ? !!G.runes : RULESET.power;
const defOf = p => newRules() ? DEFENSES[p.cls] : kitOf(p).def;
const heldDef = p => newRules() ? !!DEFENSES[p.cls].hold : !!HOLD_DEF[kitOf(p).def.t];
const unseen = p => !!(p && p.gd && p.gd.k === 'smoke');
const underGuard = (p, k) => !!(p.gd && p.gd.k === k);
const holds = (p, k) => !!(G.runes && p.blocking && DEFENSES[p.cls].k === k);
// a stronger warrior holds a defense for less and keeps a timed one up for longer: never another kind of defense
const thrift = p => 1 - .06 * powerOf(p);
const lasting = p => 1 + .06 * powerOf(p);

// a blow struck by a defense: small, grows with the rank like everything else
function guardBlow(p, d, more) {
  const r = powerOf(p), ab = Object.assign({ id: 'guard_' + DEFENSES[p.cls].k, n: DEFENSES[p.cls].n, g: 'burst', d, r: 1, cat: 'normal', slot: 'normal', rank: r, kit: p.cls, cap: [40, 30], guard_: 1 }, more);
  return { n: ++atkSerial, own: p, ab, d, dm: Math.floor(d * (1 + .1 * r) + .5), dr: Math.floor(d * (1 + .06 * r) + .5), mul: p.dmgMul || 1, dir: aimOf(p), hit: new Set(), healed: 0 };
}
const nearFoe = (p, tiles) => { let best = null, bd = tiles * TS; for (const e of hostiles(p)) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd && !unseen(e) && sightClear(tx(p), ty(p), tx(e), ty(e))) { bd = d; best = e; } } return best; };
function leapBack(p, tiles) { // straight away from where the warrior aims, at any angle; round an obstacle if need be
  const back = turnDir(aimOf(p), 180); for (const by of [0, 40, -40, 80, -80]) if (slide(p, by ? turnDir(back, by) : back, tiles) >= 8 || !by && p.aim < 4) break;
  G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .25 });
}
// one press or one held moment of the Guard button. True while a held guard is up
function guardPress(p, ctl, dt) {
  const D = DEFENSES[p.cls], ready = p.frozen <= 0 && p.shieldBreak <= 0, fresh = ctl.block && !p.blockWas && ready;
  p.blockWas = !!ctl.block; if (!ctl.block) p.gDry = 0;
  const down = !!(ctl.block && ready && p.shieldE > 0 && !p.gDry);
  if (fresh) p.parryW = p.noParry > 0 ? 0 : CFG.perfectWindow;
  if (!D.hold && fresh) castGuard(p, D);
  if (D.hold || p.stance) {
    if (down) {
      p.guardT = CFG.guardDelay;
      if (D.hold && !p.aw) { p.shieldE -= D.hold * thrift(p) * (p.stance ? CFG.stanceCost : 1) * dt; if (p.shieldE <= 0) { p.shieldE = 0; p.gDry = 1; if (p.blocking) letGo(p); if (!p.ai) { floatText(p.x, p.y - 12, 'GUARD SPENT', 2); sfx('nomana'); } return false; } }   // spent, not broken: let go and wait
      return true;
    }
    if (p.blocking) { p.noParry = .4; letGo(p); }
  }
  return false;
}
function castGuard(p, D) {
  if (p.gCd > 0) { if (!p.stance) reject(p, 'NOT READY YET'); return; }
  const cost = D.cost * (1 - (p.tl && p.tl.block || 0)); if (p.shieldE < cost) { if (!p.stance) reject(p, 'GUARD TOO LOW'); return; }
  const r = powerOf(p), dur = D.dur * lasting(p) + (p.tl && p.tl.gdur || 0), x = p.x, y = p.y;
  p.shieldE -= cost; p.guardT = CFG.guardDelay; p.noParry = .4; p.gCd = D.cd * (1 - (p.tl && p.tl.swift || 0)); interruptCharge(p);
  const on = n => { p.gd = { k: D.k, t: dur, d: dur, n: n || 0 }; };
  switch (D.k) {
    case 'wind': p.dodge = .3; leapBack(p, 2); G.wards.push({ k: 'vortex', own: p, x, y, t: dur, d: dur, r: r >= 5 ? 26 : 17 }); sfx('swing'); break;
    case 'keg': p.dodge = .3; leapBack(p, 1); G.wards.push({ k: 'keg', own: p, x: tx({ x }) * TS + 8, y: ty({ y }) * TS + 8, t: D.dur, d: D.dur, arm: .2 }); sfx('swing'); break;
    case 'quick': p.dodge = .35; on(); sfx('rush'); break;
    case 'bone': on(r >= 5 ? 4 : 3); sfx('block'); break;
    case 'ice': on(30 + 4 * r); sfx('ice'); break;
    case 'smoke': on(); for (let i = 0; i < 3; i++) G.fx.push({ k: 'dust', x: x + (i - 1) * 6, y, t: .4 }); if (r >= 5) G.wards.push({ k: 'decoy', own: p, x, y, dir: p.dir, t: 1.6, d: 1.6 }); sfx('swing'); break;
    default: on(); sfx('block');
  }
  if (p.tl) Legends.cast(p, x, y);
}
function letGo(p) { // Soul Guard answers with what it took
  if (p.tl) Legends.release(p);
  if (DEFENSES[p.cls].k !== 'soul' || !(p.gSoul >= 4)) { p.gSoul = 0; return; }
  const n = Math.min(40, Math.round(p.gSoul)), rad = powerOf(p) >= 5 ? 2 : 1; p.gSoul = 0;
  const atk = guardBlow(p, n); atk.dm = Math.min(40, n); atk.dr = Math.min(30, n); hitArea(atk, areaTiles(tx(p), ty(p), rad), p.x, p.y);
  G.fx.push({ k: 'wv', x: p.x, y: p.y, r: rad, c: 15, t: .4, d: .4 }); floatText(p.x, p.y - 16, 'SOULS FREED', 2); sfx('boom'); G.shake = Math.max(G.shake, .1);
}
// guard paid for a blow; an empty guard breaks
function payGuard(t, n, by) {
  if (t.tl && t.tl.block) n *= 1 - t.tl.block; t.shieldE -= n; t.guardT = CFG.guardDelay; if (t.shieldE > 0) { if (t.tl) Legends.blocked(t, by); if (t.rg) Rare.did(t, 'held', by); return true; }
  t.shieldE = 0; t.shieldBreak = 2.2; t.blocking = false; t.gSoul = 0; t.frozen = Math.max(t.frozen, .5); interruptCharge(t); sfx('guard_break'); floatText(t.x, t.y - 12, 'GUARD BREAK', 2); dislodgeStone(t, by); return false;
}
// whoever stands where a blow came from
const strikerAt = (owner, sx, sy) => owner || G.enemies.find(e => Math.abs(e.x - sx) < 5 && Math.abs(e.y - sy) < 5) || null;
// a Paladin between you and the blow takes it on the shield
function shelter(t, sx, sy) {
  return G.players.find(p => p !== t && allied(p, t) && p.alive && !p.escaped && (holds(p, 'fort') || holds(p, 'royal') && p.tl) && (Legends.covers(p, t) || holds(p, 'fort') && Math.hypot(p.x - t.x, p.y - t.y) <= 2.3 * TS && (sx - p.x) * (t.x - p.x) + (sy - p.y) * (t.y - p.y) < 0));
}
// called from hurt() by way of defend(): the damage that gets through
function guardAgainst(t, dmg, sx, sy, owner, cat) {
  const mul = CFG.guardMul[cat] || 1, r = powerOf(t), cover = G.coop || G.friendly ? shelter(t, sx, sy) : null;
  if (cover) { payGuard(cover, DEFENSES[cover.cls].hit * mul * thrift(cover), owner); if (cover.rg) Rare.did(cover, 'cover', owner); sfx('block'); G.fx.push({ k: 'spark', x: t.x, y: t.y, t: .15 }); return 0; }
  const g = t.gd;
  if (g && g.k === 'bone') { if (t.rg) Rare.did(t, 'bone', owner); g.n--; sfx('block'); G.fx.push({ k: 'el', x: t.x, y: t.y, c: 6, r: 3, t: .35, d: .35 }); floatText(t.x, t.y - 14, g.n ? 'BONE LOST' : 'BONES GONE', 2); if (g.n <= 0) t.gd = null; return 0; }
  if (g && g.k === 'ice') {
    g.n -= dmg; if (t.rg) Rare.did(t, 'ice', strikerAt(owner, sx, sy)); sfx('ice'); if (g.n > 0) { floatText(t.x, t.y - 14, 'ICE HOLDS', 2); return 0; }
    t.gd = null; const rad = r >= 5 ? 2 : 1, atk = guardBlow(t, 8, { st: { chill: 2 }, kind: 'ice' }); hitArea(atk, areaTiles(tx(t), ty(t), rad), t.x, t.y); G.fx.push({ k: 'wv', x: t.x, y: t.y, r: rad, c: 10, t: .4, d: .4 }); floatText(t.x, t.y - 14, 'SHATTERED', 2); if (t.tl) Legends.shattered(t); return 0;
  }
  if (g && g.k === 'bark') {
    const by = strikerAt(owner, sx, sy); if (t.rg && by) Rare.did(t, 'bark', by); if (by && Math.hypot(by.x - t.x, by.y - t.y) < 30) { const atk = guardBlow(t, Math.max(3, Math.round(dmg * (r >= 5 ? .5 : .35)))); atk.dm = atk.dr = Math.min(20, atk.d); strike(atk, by, t.x, t.y); G.fx.push({ k: 'el', x: by.x, y: by.y, c: 8, r: 3, t: .35, d: .35 }); }
    return Math.ceil(dmg * (1 - DEFENSES[8].red - .03 * r) - 1e-6);
  }
  if (!t.blocking || t.shieldE <= 0) return dmg;
  const D = DEFENSES[t.cls], st = !!t.stance, hx = sx - t.x, hy = sy - t.y, perfect = t.parryW > 0;
  if (D.k === 'mirror' && !st && (cat === 'normal' || cat === 'charged') && Math.hypot(hx, hy) < 20) return dmg;   // a ward for shots and spells, not for blades
  const late = !D.all && !st && !isFront(t, sx, sy); faceBlow(t, hx, hy);   // every guard works at any angle. One that does not cover every side by nature pays more for a blow from behind
  const held = payGuard(t, (D.hit || 18) * mul * thrift(t) * (late ? CFG.guardBack : 1) * (perfect ? CFG.perfectMul : 1) * (st ? CFG.stanceCost : 1), owner);
  sfx(perfect ? 'perfect_block' : 'block'); if (!t.ai) Input.rumble(60, .1, .6); G.fx.push({ k: 'spark', x: t.x + DX[aimOf(t)] * DSP[aimOf(t)] * 9, y: t.y + DY[aimOf(t)] * DSP[aimOf(t)] * 9, t: .15 }); if (perfect) floatText(t.x, t.y - 14, 'PERFECT', 2);
  if (held && perfect && t.rg) Rare.did(t, 'timed', owner);
  if (held && D.k === 'soul') t.gSoul = Math.min(40, (t.gSoul || 0) + dmg * .5);
  if (held && r >= 5 && !(t.gPulse > 0)) {
    if (D.k === 'royal') { t.gPulse = .6; hitArea(guardBlow(t, 6, { kb: 1 }), areaTiles(tx(t), ty(t), 1), t.x, t.y); G.fx.push({ k: 'wv', x: t.x, y: t.y, r: 1, c: 0, t: .3, d: .3 }); }
    if (D.k === 'arcane') { const by = strikerAt(owner, sx, sy), o = by && Math.hypot(by.x - t.x, by.y - t.y) < 4 * TS ? by : nearFoe(t, 3); if (o) { t.gPulse = .4; strike(guardBlow(t, 8), o, t.x, t.y); G.fx.push({ k: 'arc', x0: t.x, y0: t.y, x1: o.x, y1: o.y, t: .2 }); } }
  }
  const red = !D.hold ? CFG.stanceRed : D.k === 'iron' ? Math.min(.85, .75 + .02 * r) : D.red;
  return red >= 1 ? 0 : Math.ceil(dmg * (1 - red) - 1e-6);
}
// a shot about to land on a warrior. 0: it lands. 1: it was sent back. 2: it is gone
function guardShot(p, q) {
  if (p.tl && p.tl.reflect && !q.reflected && !['royal', 'fort', 'mirror'].includes(DEFENSES[p.cls].k) && (p.gd && ['bone', 'ice'].includes(p.gd.k) || DEFENSES[p.cls].hold && p.blocking && p.shieldE > 0) && Math.random() < p.tl.reflect) {   // a learned skill turns the shot
    if (p.gd) { p.gd.n -= p.gd.k === 'bone' ? 1 : 8; if (p.gd.n <= 0) p.gd = null; } else payGuard(p, DEFENSES[p.cls].hit * thrift(p), q.own); sfx('block'); sendBack(p, q, false); return 1;
  }
  const burst = () => G.fx.push({ k: 'el', x: q.x, y: q.y, c: p.cls, r: 3, t: .35, d: .35 });
  if (underGuard(p, 'trans')) { if (p.rg) Rare.did(p, 'convert', q.own); if (p.tl) Legends.gild(p); if (p.gd.n < 2) { p.gd.n++; p.mana = Math.min(100, p.mana + 8); floatText(p.x, p.y - 14, '+MANA', 2); } sfx('heart'); burst(); return 2; }
  if (!p.blocking || p.shieldE <= 0) return 0;
  const D = DEFENSES[p.cls], perfect = p.parryW > 0, cost = m => payGuard(p, D.hit * m * thrift(p) * (perfect ? CFG.perfectMul : 1), q.own);
  if (D.k === 'flame') { if (p.rg) Rare.did(p, 'burn', q.own); cost(1); sfx('fire'); burst(); return 2; }
  if (!(D.k === 'mirror' || D.k === 'royal' && (perfect || p.tl && p.tl.reflect && !q.reflected && Math.random() < p.tl.reflect))) return 0;
  faceBlow(p, q.x - p.x, q.y - p.y); cost(1); sfx(perfect ? 'perfect_block' : 'block'); if (q.reflected) { burst(); return 2; }   // one reflection only
  if (p.rg && D.k === 'mirror' && perfect) Rare.did(p, 'reflect', q.own); sendBack(p, q, D.k === 'mirror' && perfect); return 1;
}
function sendBack(p, q, seek) {
  if (Legends.K(p, 'loom').length) p.loomT = 5;
  q.reflected = true; q.vx = -q.vx; q.vy = -q.vy; q.own = p; q.team = 'p';
  if (q.a) { const ab = Object.assign({}, q.a.ab, { arc: 0, ric: 0, chips: 0, thorns: 0, echo: 0, blade: 0, leg: 0 }), k = seek ? 1.25 : 1, up = (v, i) => Math.min(ab.cap ? ab.cap[i] : CFG.directCap, Math.round(v * k)); q.a = Object.assign({}, q.a, { own: p, hit: new Set(), ab, dm: up(q.a.dm, 0), dr: up(q.a.dr, 1), U: undefined }); q.a.dir = turnDir(q.a.dir, 180); }
  else if (seek) q.dmg += 1;
  if (seek && powerOf(p) >= 5) q.home = 3;
  floatText(p.x, p.y - 14, 'REFLECT!', 2); G.fx.push({ k: 'ring', x: q.x, y: q.y, t: .35 });
}
function guardTimers(p, dt) {
  if (p.gCd > 0) p.gCd = Math.max(0, p.gCd - dt); if (p.gPulse > 0) p.gPulse = Math.max(0, p.gPulse - dt);
  if (p.gd && (p.gd.t -= dt) <= 0) { const k = p.gd.k; p.gd = null; if (p.tl) Legends.ended(p, k); }
  if (p.ultT > 0) p.ultT = p.aw ? Math.max(0, p.ultT - dt) : 0;
}
function clearGuard(p) { p.gd = null; p.gCd = 0; p.gSoul = 0; p.gPulse = 0; p.ultT = 0; }
// everything a defense leaves in the maze, and the ones that act by themselves
function updateGuards(dt) {
  const foreign = (own, q) => q.own !== own && !allied(own, q.own);
  for (const p of G.players) if (p.alive && !p.escaped && p.blocking) {
    if (holds(p, 'fort')) { // the towering shield stops what flies at whoever stands behind it
      const half = powerOf(p) >= 5 ? 26 : 12;
      for (let i = G.projs.length - 1; i >= 0; i--) { const q = G.projs[i]; if (!foreign(p, q)) continue; const rx = q.x - p.x, ry = q.y - p.y, off = Math.hypot(rx, ry);
        if (off < 3 || off > half + 8 || q.vx * rx + q.vy * ry >= 0 || !sightClear(tx(p), ty(p), tx(q), ty(q))) continue; faceBlow(p, rx, ry);
        if (p.tl && p.tl.reflect && !q.reflected && Math.random() < p.tl.reflect) sendBack(p, q, false); else G.projs.splice(i, 1); G.fx.push({ k: 'el', x: q.x, y: q.y, c: 5, r: 3, t: .35, d: .35 }); sfx('block'); if (!payGuard(p, DEFENSES[5].hit * .7 * thrift(p), q.own)) break; }
    }
    if (holds(p, 'flame') && !(p.gPulse > 0)) {
      const atk = guardBlow(p, powerOf(p) >= 5 ? 7 : 5, { fire: 1 }); for (const e of hostiles(p)) if (Math.hypot(e.x - p.x, e.y - p.y) < 14 + hwOf(e) && sightClear(tx(p), ty(p), tx(e), ty(e))) strike(atk, e, p.x, p.y);
      if (atk.hit.size) p.gPulse = .5;
    }
  }
  for (let i = G.wards.length - 1; i >= 0; i--) {
    const w = G.wards[i]; w.t -= dt;
    if (w.k === 'vortex') { for (const q of G.projs) if (!q.turned && foreign(w.own, q) && Math.hypot(q.x - w.x, q.y - w.y) < w.r) { const s = q.vx * (w.y - q.y) - q.vy * (w.x - q.x) > 0 ? 1 : -1, vx = q.vx; q.vx = q.vy * s; q.vy = -vx * s; q.turned = 1; q.home = 0; G.fx.push({ k: 'spark', x: q.x, y: q.y, t: .15 }); sfx('swing'); } }
    else if (w.k === 'decoy') { const x = w.x + DX[w.dir] * 52 * dt, y = w.y + DY[w.dir] * 52 * dt; if (!solidT(Math.floor((x + DX[w.dir] * 6) / TS), Math.floor((y + DY[w.dir] * 6) / TS))) { w.x = x; w.y = y; } }
    else if (w.k === 'keg') {
      w.arm -= dt; let go = w.t <= 0;
      if (!go) { const j = G.projs.findIndex(q => foreign(w.own, q) && Math.abs(q.x - w.x) < 9 && Math.abs(q.y - w.y) < 9); if (j >= 0) { G.projs.splice(j, 1); go = true; } }
      if (!go && w.arm <= 0) go = hostiles(w.own).some(e => Math.abs(e.x - w.x) < 11 + hwOf(e) && Math.abs(e.y - w.y) < 11 + hwOf(e));
      if (go) { w.t = 0; if (w.own.rg && G.enemies.some(e => Math.abs(tx(e) - tx(w)) <= 1 && Math.abs(ty(e) - ty(w)) <= 1)) Rare.did(w.own, 'keg'); explodeAt(guardBlow(w.own, 20, { kb: 1, brk: 2, fire: 1, arms: powerOf(w.own) >= 5 ? 1 : 0 }), tx(w), ty(w), 1); G.fx.push({ k: 'wv', x: w.x, y: w.y, r: 1, c: 9, t: .35, d: .35 }); }
    }
    if (w.t <= 0) G.wards.splice(G.wards.indexOf(w), 1);
  }
}

// ---------- staged Ultimates ----------
// One Ultimate, many blows, one shared allowance: whatever hits a target, all of it together never does more than U.B.
// at 0 the warrior gathers strength, .65 the ground warns, .85 the great blow, 1.1 the second, from 1.5 it rains, 2.5 the last.
const ULT = { warn: .65, blow: .85, second: 1.1, rain: 1.5, last: 2.5, end: 3.1, hold: 1.05 };
function ultPart(U, part, o) {
  const ab = Object.assign({}, U.ab, PLAIN, { g: 'burst', brk: 2, sd: 1, fire: 0, kind: undefined, ghost: 0, waves: 0, lanes: 0, dirs: 0, leg: 0 }, o);
  return Object.assign({}, U.atk, { ab, U, hit: new Set(), dm: Math.max(1, Math.ceil(U.B[0] * part)), dr: Math.max(1, Math.ceil(U.B[1] * part)) });
}
const ultLeft = (U, e) => U.B[e.isPlayer || e.minion ? 1 : 0] - (U.out.get(e) || 0);
function ultHit(U, tiles, part, o, sx, sy) {
  const atk = ultPart(U, part, o); hitArea(atk, tiles, sx === undefined ? U.x : sx, sy === undefined ? U.y : sy);
  if (o && o.conduct) for (const e of [...atk.hit]) { let n = 2; for (const f of hostiles(U.own)) if (n && f !== e && !atk.hit.has(f) && Math.hypot(f.x - e.x, f.y - e.y) < 3.2 * TS && sightClear(tx(e), ty(e), tx(f), ty(f))) { n--; G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: f.x, y1: f.y, t: .2 }); strike(atk, f, e.x, e.y); } }
  return atk;
}
function castUlt(p, ab, atk) {
  const x = tx(p), y = ty(p), c = p.cls, base = ab.g === 'summon' ? 56 : 0, U = { own: p, ab, atk, x: p.x, y: p.y, tx: x, ty: y, c, out: new Map(), B: [0, 1].map(i => Math.min(ab.cap[i], Math.round(Math.max(base, i ? atk.dr : atk.dm) * (atk.mul || 1)))) };   // the dead do little themselves, so their king has an allowance of his own
  p.ultT = ULT.hold; p.ultD = ULT.hold; const g = G;
  const fx = o => G.fx.push(o);
  fx({ k: 'dk', x: p.x, y: p.y, c, t: ULT.end, d: ULT.end }); fx({ k: 'gather', x: p.x, y: p.y, c, t: ULT.blow, d: ULT.blow }); fx({ k: 'fig', x: p.x, y: p.y, c, t: ULT.last + .2, d: ULT.last + .2 });
  sfx('ult'); sfx(ULT_VOICE[c]); floatText(p.x, p.y - 18, ab.n, 2); if (!p.ai) Input.rumble(400, 1, 1); G.stats.ults++;
  ULT_ACTS[c](ultStage(p, U), p, ab, atk);
}
// the beats an Ultimate (or a Maximum Enhancement attack) is built from, around the spot it was cast on
function ultStage(p, U) {
  const x = U.tx, y = U.ty, c = U.c, g = G;
  const at = (t, fn) => G.acts.push({ t, fn: () => { if (G === g) fn(); } });
  const fx = o => G.fx.push(o), quake = n => { G.shake = Math.max(G.shake, n); };
  return {
    at, U, fx,
    ring(t, r, part, o) { // spreads over the open floor, never through a wall
      const walls = [], tiles = areaTiles(x, y, r, walls); at(Math.max(0, t - (t < 1 ? .2 : .4)), () => G.warns.push({ tiles, t: Math.min(t, t < 1 ? .2 : .4), u: 1 }));
      at(t, () => { fx({ k: 'wv', x: U.x, y: U.y, r, c, t: .5, d: .5 }); ultHit(U, tiles, part, Object.assign({ kb: 1 }, o)); for (const [a, b] of walls) strikeTile(a, b, { brk: 2, sd: 2 }, p); for (const [a, b] of tiles) if (o && o.up) fx({ k: 'pil', x: a * TS + 8, y: b * TS + 8, c, w: o.up, t: .55, d: .55 }); sfx('slam'); quake(.3); if (!p.ai) Input.rumble(200, 1, 1); });
    },
    cross(t, len, part, o, look) { // runs down the corridors until a wall stops it
      const L = [0, 1, 2, 3].map(d => [d, lineTiles(x, y, d, len)]); at(t - .3, () => G.warns.push({ tiles: L.flatMap(q => q[1].tiles), t: .3, u: 1 }));
      at(t, () => { for (const [d, q] of L) { if (q.wall) strikeTile(q.wall[0], q.wall[1], { brk: 2, sd: 2 }, p); if (look === 'bolt') fx({ k: 'bolt', tiles: q.tiles, d, ox: x, oy: y, t: .35 }); else if (look === 'flame') fx({ k: 'flame', tiles: q.tiles, t: .7 }); else fx({ k: 'crk', tiles: q.tiles, d, c, w: look, t: .8, d_: .8 }); } ultHit(U, L.flatMap(q => q[1].tiles), part, o); sfx(look === 'flame' ? 'fireball' : look === 'bolt' ? 'lightning' : 'boom'); quake(.15); });
    },
    volley(t, kind, part, o) { at(t, () => { const a = ultPart(U, part, Object.assign({ kind, spd: 13, r: 9, g: 'proj' }, o)); for (let d = 0; d < 8; d++) shootAbility({ x: U.x, y: U.y, isPlayer: true, own: p }, a, Object.assign({ pierce: 9, fat: 2, rank: 5, kit: c }, a.ab), d, x, y); for (const q of G.projs) if (q.a === a) q.own = p; sfx(kind === 'cannon' ? 'cannon' : 'arrow'); quake(.12); }); },
    rain(t0, t1, n, what, part, o) { for (let i = 0; i < n; i++) at(Math.max(0, t0 + (t1 - t0) * i / n - .5), () => {
      const foes = hostiles(p).filter(e => !unseen(e) && Math.max(Math.abs(tx(e) - x), Math.abs(ty(e) - y)) <= 6 && ultLeft(U, e) > 0), e = i % 2 === 0 && foes.length ? foes[Math.floor(Math.random() * foes.length)] : null;
      let a = e ? tx(e) : x, b = e ? ty(e) : y; for (let k = 0; !e && k < 12; k++) { a = x + Math.round((Math.random() - .5) * 12); b = y + Math.round((Math.random() - .5) * 10); if (a > 0 && b > 0 && a < MW - 1 && b < MH - 1 && !solidT(a, b) && (a !== x || b !== y)) break; }
      if (a < 1 || b < 1 || a >= MW - 1 || b >= MH - 1 || solidT(a, b)) return;
      const tiles = areaTiles(a, b, o && o.rad_ || 0), X = a * TS + 8, Y = b * TS + 8, w = Array.isArray(what) ? what[i % what.length] : what; G.warns.push({ tiles, t: .5, u: 1 }); fx({ k: 'drop', x: X, y: Y, c, w, t: .5, d: .5 });
      at(.5, () => { fx({ k: 'splat', x: X, y: Y, c, w, t: .4, d: .4 }); ultHit(U, tiles, part, o, X, Y); if (o && o.brk) for (let d = 0; d < 4; d++) strikeTile(a + DX[d], b + DY[d], o, p); if (o && o.pool) ultPool(U, tiles, o.pool); if (i % 3 === 0) sfx(o && o.sound || 'boom'); quake(.06); });
    }); },
    copies(t, n, part) { at(t - .25, () => { // spectres beside every foe nearby
      const foes = hostiles(p).filter(e => Math.hypot(e.x - U.x, e.y - U.y) <= 6 * TS && sightClear(x, y, tx(e), ty(e))).sort((a, b) => Math.hypot(a.x - U.x, a.y - U.y) - Math.hypot(b.x - U.x, b.y - U.y)).slice(0, n);
      foes.forEach((e, i) => { const a = tx(e), b = ty(e); G.warns.push({ tiles: [[a, b]], t: .25, u: 1 }); fx({ k: 'spec', x: a * TS + 8, y: b * TS + 8, c, own: p, s: i, t: .6, d: .6 }); });
      if (!foes.length) for (let i = 0; i < 4; i++) if (!solidT(x + DX[i], y + DY[i])) fx({ k: 'spec', x: (x + DX[i]) * TS + 8, y: (y + DY[i]) * TS + 8, c, own: p, s: i, t: .6, d: .6 });
      const tiles = foes.map(e => [tx(e), ty(e)]); at(.25, () => { if (tiles.length) ultHit(U, tiles, part); sfx('swing'); });
    }); },
    draw(t0, t1) { for (let t = t0; t < t1; t += .2) at(t, () => { for (const e of hostiles(p)) if (!e.minion && !e.boss && !e.guardian && !e.portal && Math.hypot(e.x - U.x, e.y - U.y) < 5 * TS && Math.hypot(e.x - U.x, e.y - U.y) > 14 && sightClear(x, y, tx(e), ty(e))) { if (e.isPlayer) { if (!e.aw) moveEnt(e, Math.sign(U.x - e.x) * 3, Math.sign(U.y - e.y) * 3, 5); } else if (Math.random() < .35) knockback(e, 2 * e.x - U.x, 2 * e.y - U.y, 1); } }); }
  };
}
function ultPool(U, tiles, st) { // a pool that stays a moment and draws on the same allowance
  const a = ultPart(U, .12, { st: st === 'fire' ? null : { chill: .6 }, fire: st === 'fire' ? 1 : 0, cap: U.ab.cap }); addField(U.own, a.ab, tiles, a.dm, 1.5, a.ab.st, a); G.fields[G.fields.length - 1].U = U;
}
const mend = (q, n) => { if (q.alive && !q.escaped && q.hp < q.maxhp) { q.hp = Math.min(q.maxhp, q.hp + n); floatText(q.x, q.y - 14, '+' + n, 2); } };
const ULT_VOICE = ['swing', 'arrow', 'lightning', 'swing', 'slam', 'heart', 'summon', 'poison', 'poison', 'cannon', 'ice', 'fireball', 'swing', 'slam', 'zap', 'boom'];
const ULT_ACTS = [
  /* Judgment of the King */ (S) => { S.ring(.85, 4, .5); S.cross(1.1, 12, .4, { kb: 1 }, 'bolt'); S.rain(1.6, 2.4, 10, 'sword', .25); S.ring(2.5, 3, .35); },
  /* Wrath of the Wild */ (S) => { S.ring(.85, 3, .45); S.volley(1.1, 'wind', .35); S.rain(1.6, 2.5, 20, 'arrow', .22); S.volley(1.8, 'wind', .25); S.volley(2.5, 'wind', .35); },
  /* Thunderstorm */ (S) => { S.ring(.85, 3, .45, { st: { stun: .5 }, conduct: 1 }); S.cross(1.1, 14, .4, { conduct: 1 }, 'bolt'); S.rain(1.6, 2.4, 10, 'bolt', .25, { conduct: 1, sound: 'lightning' }); S.cross(2.5, 14, .35, { conduct: 1 }, 'bolt'); },
  /* Blade Tempest */ (S) => { S.volley(.85, 'knife', .4); S.copies(1.2, 6, .35); S.volley(1.5, 'knife', .25); S.copies(1.9, 6, .3); S.volley(2.1, 'knife', .25); S.volley(2.5, 'knife', .35); },
  /* Worldbreaker */ (S) => { S.ring(.85, 4, .55, { up: 'rock' }); S.cross(1.1, 9, .3, { kb: 1 }, 'rock'); S.rain(1.6, 2.4, 9, 'rock', .25, { rad_: 1, brk: 2, sd: 2 }); S.ring(2.5, 4, .35); },
  /* Heaven's Judgment */ (S, p) => { S.ring(.85, 4, .5); S.at(.85, () => { mend(p, 20); for (const q of G.players) if (allied(p, q) && Math.hypot(q.x - p.x, q.y - p.y) < 6 * TS) mend(q, 20); sfx('heart'); }); S.ring(1.15, 5, .3); S.rain(1.6, 2.4, 9, 'light', .25, { rad_: 1 }); S.ring(2.5, 4, .35); },
  /* Undead Legion */ (S, p, ab, atk) => { S.ring(.85, 4, .35, { st: { root: .9 }, kb: 0, up: 'hand' }); S.at(1.1, () => { if (p.alive) COMP.summon(p, ab, atk); }); S.rain(1.6, 2.4, 10, 'skull', .22); S.ring(2.5, 4, .3); },
  /* Chain Catastrophe */ (S) => { S.ring(.85, 2, .45); S.rain(1.1, 1.7, 8, 'flask', .3, { rad_: 1, pool: 'acid' }); S.rain(1.7, 2.4, 9, 'flask', .25, { rad_: 1, pool: 'fire', brk: 2, sd: 1 }); S.ring(2.5, 3, .4); },
  /* Nature's Wrath */ (S) => { S.ring(.85, 4, .35, { st: { root: 1, chill: 2 }, kb: 0, up: 'root' }); S.cross(1.1, 10, .35, { st: { root: .6 } }, 'root'); S.rain(1.6, 2.4, 16, 'thorn', .22); S.ring(2.5, 4, .4); },
  /* Ghost Armada */ (S) => { S.ring(.85, 2, .4); S.volley(1.1, 'cannon', .45, { rad: 1, spd: 10, brk: 2 }); S.rain(1.6, 2.4, 10, 'ball', .25, { rad_: 1, brk: 2, sd: 1, sound: 'cannon' }); S.volley(2.5, 'cannon', .4, { rad: 1, spd: 10, brk: 2 }); },
  /* Absolute Zero */ (S) => { S.ring(.85, 4, .5, { st: { freeze: 1 }, kb: 0 }); S.cross(1.1, 11, .3, { st: { chill: 2 } }, 'ice'); S.rain(1.6, 2.4, 14, 'icicle', .22, { sound: 'ice' }); S.ring(2.5, 4, .4, { up: 'ice', kb: 0 }); },
  /* Phoenix Inferno */ (S) => { S.ring(.85, 3, .45, { fire: 1 }); S.cross(1.1, 12, .35, { fire: 1 }, 'flame'); S.rain(1.6, 2.4, 10, 'meteor', .25, { rad_: 1, fire: 1, pool: 'fire', sound: 'fireball' }); S.ring(2.5, 4, .45, { fire: 1 }); },
  /* Shadow Execution */ (S) => { S.copies(.85, 6, .4); S.volley(1.1, 'knife', .35); S.copies(1.5, 6, .3); S.copies(2, 6, .25); S.volley(2.5, 'knife', .4); },
  /* Mountainfall */ (S) => { S.ring(.85, 4, .5, { up: 'rock' }); S.cross(1.1, 11, .3, null, 'lava'); S.volley(1.5, 'axe', .3); S.rain(1.7, 2.4, 9, 'rock', .25, { rad_: 1, brk: 2, sd: 2 }); S.ring(2.5, 4, .4); },
  /* Celestial Storm */ (S) => { S.ring(.85, 3, .4, { kb: 0 }); S.draw(1.1, 2.4); S.rain(1.2, 2.4, 18, ['star', 'star', 'light', 'meteor'], .25, { sound: 'zap' }); S.ring(2.5, 4, .5); },
  /* Soul Devourer */ (S, p) => { S.ring(.85, 4, .45, { up: 'blade', kb: 0 }); S.cross(1.1, 9, .3, null, 'soul'); S.rain(1.6, 2.3, 9, 'bolt', .25, { sound: 'lightning' }); S.ring(2.5, 5, .45); S.at(2.5, () => { const n = Math.min(20, S.U.out.size * 5); if (n) mend(p, n); }); }
];

// ---------- legendary blows: what a charged attack leaves behind at rank 4, and more of it at rank 5 ----------
// Monsters only, and only those the blow itself has not hit, except where a second strike is the whole point.
function legend(atk, x, y, d) {
  const p = atk.own, r = atk.ab.rank, big = r >= 5, c = atk.ab.kit; if (atk.told || solidT(x, y)) return; atk.told = 1;
  const X = x * TS + 8, Y = y * TS + 8, sub = more => childAtk(atk, big ? .45 : .3, more), area = (tiles, a) => { hitArea(a || sub(), tiles, X, Y, true); G.fx.push({ k: 'zone', tiles, t: .3 }); };
  const wave = n => G.fx.push({ k: 'wv', x: X, y: Y, r: n, c, t: .4, d: .4 }), run = n => lineTiles(x, y, d, n).tiles, again = tiles => { const a = childAtk(atk, big ? .3 : .2); a.hit = new Set(); a.dm = Math.min(a.dm, atk.ab.cap[0] - Math.round(atk.dm * (atk.mul || 1))); if (a.dm > 0) area(tiles, a); };
  const later = (t, fn) => { const g = G; G.acts.push({ t, fn: () => { if (G === g) fn(); } }); }, sparks = (n, len) => { for (let i = 0; i < n; i++) spark2({ own: p, pw: 2, cls: c }, sub(), X, Y, DX[i] * 12 * TS * DSP[i], DY[i] * 12 * TS * DSP[i], len * TS); };
  const crack = (tiles, w) => G.fx.push({ k: 'crk', tiles, d, c, w, t: .7, d_: .7 }), stay = (tiles, dur, st, fire) => { const a = childAtk(atk, .25); a.ab = Object.assign({}, a.ab, { fire: fire ? 1 : 0, st }); addField(p, a.ab, tiles, a.dm, dur, st, a); const f = G.fields[G.fields.length - 1]; for (const e of atk.hit) f.done.set(e, 1e9); };   // whoever took the blow itself is spared the rest
  switch (c) {
    case 0: { const L = run(big ? 5 : 3); crack(L, 'light'); area(L); break; }                                       // shockwave down the corridor
    case 1: sparks(big ? 8 : 4, 3); wave(1); break;                                                                  // splits into smaller arrows
    case 2: for (const i of [0, 1, 2, 3]) { const L = lineTiles(x, y, i, big ? 3 : 2).tiles; G.fx.push({ k: 'bolt', tiles: L, d: i, ox: x, oy: y, t: .25 }); area(L); } break;   // branching lightning
    case 3: area(areaTiles(x, y, big ? 2 : 1)); wave(big ? 2 : 1); break;                                             // spinning blades
    case 4: { const L = run(big ? 4 : 2); crack(L, 'rock'); area(L, sub({ kb: 1 })); break; }                         // tremor
    case 5: G.fx.push({ k: 'drop', x: X, y: Y, c, w: 'hammer', t: .3, d: .3 }); later(.3, () => { area(areaTiles(x, y, big ? 2 : 1)); wave(big ? 2 : 1); sfx('slam'); }); break;   // a spectral hammer follows
    case 6: area(areaTiles(x, y, 1)); G.fx.push({ k: 'splat', x: X, y: Y, c, w: 'skull', t: .4, d: .4 }); break;
    case 7: stay(areaTiles(x, y, big ? 2 : 1), 2, { chill: .5 }); break;                                              // acid pool
    case 8: { const L = [[x, y], [x - Math.round(DY[d]), y + Math.round(DX[d])], [x + Math.round(DY[d]), y - Math.round(DX[d])]].filter(q => !solidT(q[0], q[1])); stay(L, big ? 2 : 1.2, { root: .4 }); for (const q of L) G.fx.push({ k: 'pil', x: q[0] * TS + 8, y: q[1] * TS + 8, c, w: 'root', t: 1, d: 1 }); break; }   // thorn wall
    case 9: sparks(big ? 8 : 4, 2); wave(1); break;                                                                   // shrapnel
    case 10: stay(areaTiles(x, y, big ? 2 : 1), 2, { chill: 1 }); for (const q of areaTiles(x, y, 1)) G.fx.push({ k: 'pil', x: q[0] * TS + 8, y: q[1] * TS + 8, c, w: 'ice', t: .6, d: .6 }); break;   // frozen ground
    case 11: { const lx = -DY[d], ly = DX[d], L = [[x, y]]; for (const s of [1, -1]) for (let i = 1; i <= (big ? 2 : 1); i++) { const a = Math.round(x + lx * s * i), b = Math.round(y + ly * s * i); if (solidT(a, b)) break; L.push([a, b]); } stay(L, big ? 2 : 1.4, null, 1); break; }   // flame wall
    case 12: { const L = areaTiles(x, y, 1); later(.3, () => { G.fx.push({ k: 'spec', x: X, y: Y, c, own: p, s: 0, t: .4, d: .4 }); again(L); sfx('swing'); }); break; }   // a shadow copy strikes again
    case 13: area(areaTiles(x, y, big ? 2 : 1), sub({ brk: 2 })); for (const [a, b] of areaTiles(x, y, 1)) for (let i = 0; i < 4; i++) strikeTile(a + DX[i], b + DY[i], { brk: 2, sd: 2 }, p); crack(run(big ? 3 : 2), 'lava'); break;   // small earthquake
    case 14: for (const e of G.enemies.slice()) if (ordinary(e) && !ours(p, e) && Math.hypot(e.x - X, e.y - Y) < (big ? 3.2 : 2.2) * TS && Math.hypot(e.x - X, e.y - Y) > 12 && sightClear(x, y, tx(e), ty(e))) knockback(e, 2 * e.x - X, 2 * e.y - Y, 1); area(areaTiles(x, y, 1)); wave(big ? 2 : 1); break;   // gravity
    case 15: { const L = [[x, y]].concat(run(big ? 3 : 2)); later(.35, () => { crack(L, 'soul'); again(L); sfx('swing'); }); break; }   // the shadow of the blow
  }
}
// where a blow without a shot lands: the last open tile in front
function legendSpot(p, ab) { const f = lineTiles(...fromOf(p, aimOf(p)), aimOf(p), Math.max(1, Math.min(2, ab.r || 1))).tiles; return f.length ? f[f.length - 1] : [tx(p), ty(p)]; }
const isLegend = ab => ab.rank >= 4 && ab.slot === 'charged' && ab.kit !== undefined;
// Necromancer: what falls sometimes rises as a spirit and looks for the next
function freeSpirit(e, own) {
  if (!own || !own.isPlayer || own.cls !== 6 || powerOf(own) < 3 || !(Math.random() < .15 + .05 * powerOf(own))) return;
  const atk = guardBlow(own, 9, { id: 'spirit', kind: 'skull', g: 'proj' }), a = Math.random() * 6.28; G.projs.push({ x: e.x, y: e.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, a: atk, own, team: 'p', kind: 'skull', rng: 9 * TS, pw: 2, fat: 0, cls: 6, pierce: 1, mon: 1, home: 5, sx: e.x, sy: e.y });
}
CLASSES.forEach((c, i) => { c.adv = KITS[i].form + ' / ' + DEFENSES[i].n; });
