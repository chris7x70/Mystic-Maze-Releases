'use strict';
// ===== Warrior combat layer: charge attacks, specials, guard =====
//   A  tap = attack, hold = charge (release to strike)   0.6s = CHARGED, 1.4s = FULL
//   X  tap = special, hold = charged special             mana 20 / 35 / 50
//   B  hold = guard (perfect-guard window on fresh press)
//   L/R (or Q/R keys) = cycle weapon,  Y = interact
const CHG = { t1: .6, t2: 1.4, slow: .65 };
const SPCOST = [20, 35, 50];
const lvlOf = t => t >= CHG.t2 ? 2 : t >= CHG.t1 ? 1 : 0;

// per-warrior special: archetype + parameters (all 16 warriors)
const SPECIALS = {
  'KNIGHT': { a: 'ward', n: 'SHIELD WALL' },
  'RANGER': { a: 'fan', n: 'ARROW STORM', kind: 'arrow', w: 'bow', cnt: [3, 5, 7], spread: .2, dmg: [1, 1, 2], range: 9 },
  'WIZARD': { a: 'nova', n: 'STORM SURGE', kind: 'zap', r: [34, 48, 64], dmg: [1, 2, 3], fx: 'zap' },
  'ROGUE': { a: 'dash', n: 'SHADOW STEP', len: [34, 48, 64], dmg: [1, 2, 3] },
  'BARBARIAN': { a: 'nova', n: 'WHIRLWIND', kind: 'heavy', r: [22, 28, 34], dmg: [1, 2, 3], fx: 'spin', brk: 1 },
  'PALADIN': { a: 'heal', n: 'DIVINE LIGHT', hp: [2, 3, 4], sh: [.8, 1.2, 1.6] },
  'NECROMANCER': { a: 'fan', n: 'SKULL SWARM', kind: 'skull', w: 'bone', cnt: [2, 3, 4], spread: .35, dmg: [1, 1, 2], range: 8, home: 7 },
  'ALCHEMIST': { a: 'bomb', n: 'VOLATILE FLASK', r: [1, 1, 2] },
  'DRUID': { a: 'fan', n: 'THORN BURST', kind: 'thorn', w: 'thorn', cnt: [3, 5, 7], spread: .28, dmg: [1, 1, 2], range: 6, frz: .5 },
  'PIRATE': { a: 'dash', n: 'BOARDING RUSH', len: [32, 46, 60], dmg: [1, 2, 3] },
  'FROSTGUARD': { a: 'nova', n: 'FLASH FREEZE', kind: 'ice', r: [32, 46, 60], dmg: [0, 1, 2], fx: 'ice', frz: [1.2, 2, 3] },
  'PYROMANCER': { a: 'flame', n: 'FIRE WAVE', len: [3, 5, 7] },
  'ASSASSIN': { a: 'dash', n: 'VANISH STRIKE', len: [40, 56, 72], dmg: [2, 3, 4] },
  'DWARF': { a: 'nova', n: 'EARTHQUAKE', kind: 'stun', r: [30, 44, 58], dmg: [0, 1, 2], fx: 'quake', stun: [.8, 1.3, 2], brk: 1 },
  'SORCERESS': { a: 'fan', n: 'ARCANE ORBS', kind: 'ball', w: 'wand', cnt: [2, 4, 6], spread: .3, dmg: [1, 1, 2], range: 8, home: 2.5 },
  'DARK KNIGHT': { a: 'nova', n: 'SOUL DRAIN', kind: 'void2', r: [30, 42, 56], dmg: [1, 2, 3], fx: 'drain', drain: [1, 2, 3] }
};
function specOf(p) { return SPECIALS[p.cl.name] || { a: 'ward', n: 'SPECIAL' }; }

function foesNear(p, r, f) {
  for (const e of G.enemies.slice()) if (Math.hypot(e.x - p.x, e.y - p.y) < r + (e.hw || 5)) f(e);
  for (const q of G.players) if (q !== p && q.alive && !q.escaped && Math.hypot(q.x - p.x, q.y - p.y) < r + 5) f(q);
}
function ringFx(p, n) { for (let i = 0; i < n; i++) G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .25 + i * .1 }); }
function smash(p, r) { // break crates/barrels in a radius
  const x0 = Math.floor((p.x - r) / TS), x1 = Math.floor((p.x + r) / TS), y0 = Math.floor((p.y - r) / TS), y1 = Math.floor((p.y + r) / TS);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = tileAt(x, y); if (t === T.CRATE || t === T.BARREL) breakTile(x, y, p); }
}

// returns true if the special fired
function castSpecial(p, lvl) {
  if (p.spCd > 0 || p.frozen > 0) return false;
  const cost = SPCOST[lvl];
  if (p.mana < cost) { if (!p.ai) { floatText(p.x, p.y - 14, 'NEED ' + cost + ' MANA', 2); sfx('locked'); } p.spCd = .3; return false; }
  const S = specOf(p), f = p.dir, fx = DX[f], fy = DY[f];
  p.mana -= cost; p.spCd = .5 + lvl * .2; p.cd = Math.max(p.cd, .25); p.atkT = p.atkDur = .22; p.atkW = p.weapons[p.wi];
  sfx(lvl === 2 ? 'charge_s_full' : 'charge_s');
  if (lvl) floatText(p.x, p.y - 16, (lvl === 2 ? 'FULL ' : 'CHARGED ') + S.n, 2); else floatText(p.x, p.y - 16, S.n, 2);
  if (!p.ai) Input.rumble(120 + lvl * 80, .5, .8);
  switch (S.a) {
    case 'ward': p.sh = Math.max(p.sh, [1.5, 2.5, 4][lvl]); p.shieldE = p.shieldMax; ringFx(p, 1 + lvl); break;
    case 'heal': p.hp = Math.min(p.maxhp, p.hp + S.hp[lvl]); p.sh = Math.max(p.sh, S.sh[lvl]); sfx('heart'); ringFx(p, 2); break;
    case 'nova': {
      sfx(S.fx === 'zap' ? 'zap' : S.fx === 'ice' ? 'ice' : S.fx === 'quake' ? 'boom' : 'swing'); ringFx(p, 2 + lvl); G.shake = Math.max(G.shake || 0, .1 + lvl * .06);
      let drained = 0;
      foesNear(p, S.r[lvl], e => {
        const d = S.dmg[lvl];
        if (d > 0) hurt(e, d, p.x, p.y, p, S.kind === 'void2' ? 'melee' : S.kind === 'stun' ? 'melee' : S.kind, S.frz ? S.frz[lvl] : 0);
        if (S.stun) { if (e.isPlayer) e.frozen = Math.max(e.frozen, S.stun[lvl] * .5); else e.stun = Math.max(e.stun || 0, S.stun[lvl]); }
        if (S.frz && !e.isPlayer && d === 0) { e.frz = Math.max(e.frz || 0, S.frz[lvl]); e.flash = .2; }
        else if (S.frz && e.isPlayer && d === 0) e.frozen = Math.max(e.frozen, S.frz[lvl] * (e.coldRes || 1) * .5);
        drained++;
      });
      if (S.drain && drained) { p.hp = Math.min(p.maxhp, p.hp + Math.min(S.drain[lvl], drained)); sfx('heart'); }
      if (S.brk) smash(p, S.r[lvl]);
      break;
    }
    case 'fan': {
      const W = WEAPONS[S.w], n = S.cnt[lvl]; sfx(S.kind === 'ball' ? 'zap' : 'shoot');
      const base = Math.atan2(fy, fx);
      for (let i = 0; i < n; i++) {
        const q = shoot(p, S.kind, W.spd, S.dmg[lvl] + p.power, S.range, 1, S.frz || 0), a = base + (i - (n - 1) / 2) * S.spread;
        q.vx = Math.cos(a) * W.spd; q.vy = Math.sin(a) * W.spd; if (S.home) q.home = S.home;
      }
      break;
    }
    case 'dash': {
      sfx('swing'); p.sh = Math.max(p.sh, .45 + lvl * .1); const hit = new Set(); let moved = 0; const step = 3;
      while (moved < S.len[lvl]) {
        const ox = p.x, oy = p.y; moveEnt(p, fx * step, fy * step, 5); if (Math.abs(p.x - ox) + Math.abs(p.y - oy) < .5) break; moved += step;
        for (const e of G.enemies.slice()) if (!hit.has(e) && Math.abs(e.x - p.x) < 8 + e.hw && Math.abs(e.y - p.y) < 8 + e.hw) { hit.add(e); hurt(e, S.dmg[lvl] + p.power, p.x - fx * 6, p.y - fy * 6, p, 'melee'); }
        for (const q of G.players) if (q !== p && !hit.has(q) && q.alive && !q.escaped && Math.abs(q.x - p.x) < 10 && Math.abs(q.y - p.y) < 10) { hit.add(q); hurt(q, S.dmg[lvl] + p.power, p.x, p.y, p, 'melee'); }
        if (moved % 9 === 0) G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .25 });
      }
      p.safeX = p.x; p.safeY = p.y; break;
    }
    case 'flame': {
      sfx('fireball'); const lx = -fy, ly = fx;
      for (let a = 1; a <= S.len[lvl]; a++) {
        let wall = false; for (let s = 1; s <= a; s++) { const t = tileAt(tx(p) + fx * s, ty(p) + fy * s); if (SOLID[t] && t !== T.CRATE && t !== T.BARREL) wall = true; } if (wall) break;
        for (const b of (lvl && a > 1 ? [-1, 0, 1] : [0])) { const x = tx(p) + fx * a + lx * b, y = ty(p) + fy * a + ly * b, t = tileAt(x, y); if (t === T.CRATE || t === T.BARREL) { breakTile(x, y, p); continue; } if (SOLID[t]) continue; G.fires.push({ tx: x, ty: y, t: 2.6, delay: .06 * a, own: p }); }
      }
      break;
    }
    case 'bomb': {
      let n = 0; while (n < 4 && !solidT(tx(p) + fx * (n + 1), ty(p) + fy * (n + 1))) n++; if (n < 1) n = 1;
      const x = tx(p) + fx * n, y = ty(p) + fy * n; G.fx.push({ k: 'lob', x0: p.x, y0: p.y, x1: x * TS + 8, y1: y * TS + 8, t: .35, dur: .35 }); sfx('fire');
      const R = S.r[lvl];
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { if (lvl === 1 && a && b && Math.abs(a) + Math.abs(b) > 2) continue; if (Math.abs(a) + Math.abs(b) > R + (lvl ? 1 : 1)) continue; const t = tileAt(x + a, y + b); if (t === T.CRATE || t === T.BARREL) { breakTile(x + a, y + b, p); continue; } if (SOLID[t]) continue; G.fires.push({ tx: x + a, ty: y + b, t: 2.4, delay: .35, own: p }); }
      break;
    }
  }
  return true;
}

// fire an A-attack at a charge level (0 = tap)
function fireAttack(p, lvl) {
  const cb = p.counter > 0 && p.cd <= 0, bonus = (cb ? 1 : 0) + lvl;
  p.power += bonus; p.rangeB += lvl;
  const r = doAttack(p);
  p.power -= bonus; p.rangeB -= lvl;
  if (r === true) {
    if (cb) { p.counter = 0; floatText(p.x, p.y - 14, 'COUNTER!', 2); }
    if (lvl >= 1) {
      sfx(lvl === 2 ? 'hammer' : 'sword_hit'); G.stop = Math.max(G.stop || 0, .04 + lvl * .03); G.shake = Math.max(G.shake || 0, .05 * lvl);
      floatText(p.x, p.y - 14, lvl === 2 ? 'FULL CHARGE!' : 'CHARGED!', 2); if (!p.ai) Input.rumble(80 + lvl * 80, .6, .4);
      if (lvl === 2) { ringFx(p, 2); const W = WEAPONS[p.weapons[p.wi]]; if (!W.ammo && !W.mana) foesNear(p, 22, e => { if (e.isPlayer) e.frozen = Math.max(e.frozen, .4); else e.stun = Math.max(e.stun || 0, .8); }); }
    }
  }
  return r;
}

// human input: A / X charge-and-release
function combatInput(p, ctl, canAct, dt) {
  const guard = p.blocking || !canAct;
  // ---- A: attack / charged attack
  if (ctl.attack) {
    if (!p.attackHeld) { p.chLock = guard; p.charge = 0; }
    if (guard) { if (p.charge > 0) p.charge = 0; p.chLock = true; }
    if (!p.chLock) { const b = lvlOf(p.charge); p.charge += dt; const a = lvlOf(p.charge); if (a > b) { sfx(a === 2 ? 'charge_n_full' : 'charge_n'); if (!p.ai) Input.rumble(40, .1, .3); } }
  } else if (p.attackHeld) {
    if (!p.chLock && canAct) { p.atkLvl = lvlOf(p.charge); p.atkBuf = .16; }
    p.charge = 0; p.chLock = false;
  }
  p.attackHeld = ctl.attack;
  if (canAct && !p.blocking && p.atkBuf > 0) { const r = fireAttack(p, p.atkLvl || 0); if (r !== undefined) { p.atkBuf = 0; p.atkLvl = 0; } }
  // ---- X: special / charged special
  const sx = ctl.spec;
  if (sx) {
    if (!p.spHeld) { p.sLock = guard; p.sCharge = 0; }
    if (guard) { p.sCharge = 0; p.sLock = true; }
    if (!p.sLock) { const b = lvlOf(p.sCharge); p.sCharge += dt; const a = lvlOf(p.sCharge); if (a > b) { sfx(a === 2 ? 'charge_s_full' : 'charge_s'); if (!p.ai) Input.rumble(40, .1, .3); } }
  } else if (p.spHeld) {
    if (!p.sLock && canAct) castSpecial(p, lvlOf(p.sCharge));
    p.sCharge = 0; p.sLock = false;
  }
  p.spHeld = sx;
}
function interruptCharge(p) { if (p.charge > 0 || p.sCharge > 0) { p.charge = 0; p.sCharge = 0; p.chLock = true; p.sLock = true; } }
// AI: occasional specials when enemies/rivals are close
function aiSpecial(p, dt) {
  p.aiSpT = (p.aiSpT || 1.5) - dt; if (p.aiSpT > 0) return; p.aiSpT = 1.2 + Math.random() * 2;
  if (p.mana < 40 || p.spCd > 0) return;
  let near = 0; foesNear(p, 30, () => near++); const S = specOf(p);
  if (S.a === 'heal' && p.hp <= 3) castSpecial(p, 0); else if (S.a === 'ward' && near && p.hp <= 4) castSpecial(p, 0); else if (near && S.a !== 'heal' && S.a !== 'ward' && Math.random() < .5 + .4 * p.aiSkill) castSpecial(p, p.mana >= 70 && Math.random() < .3 ? 1 : 0);
}
// ota-check 1
