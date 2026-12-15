'use strict';
// ===== Mystic Maze game logic: players, weapons, monsters, traps, drops, director, AI =====
const PCOL = ['#E8423A', '#3A8CFF', '#38D060', '#F2D030'];
const WEAPONS = {
  sword: { name: 'SWORD', cd: .34, dmg: 1, brk: 1 },
  dagger: { name: 'DAGGER', cd: .2, dmg: 1, brk: 1 },
  axe: { name: 'BATTLE AXE', cd: .6, dmg: 2, brk: 2 },
  bow: { name: 'BOW', cd: .42, dmg: 1, ammo: 1, spd: 175, range: 9, brk: 1 },
  crossbow: { name: 'CROSSBOW', cd: 1.0, dmg: 3, ammo: 2, spd: 250, range: 12, brk: 2 },
  lightning: { name: 'LIGHTNING STAFF', cd: 1.1, dmg: 2, mana: 35, range: 4, brk: 2 },
  fire: { name: 'FIRE STAFF', cd: .95, mana: 25, brk: 1 },
  ice: { name: 'ICE STAFF', cd: .85, dmg: 1, mana: 20, spd: 125, range: 8, brk: 1 },
  orb: { name: 'MAGIC ORB', cd: 1.4, dmg: 3, mana: 30, range: 2, brk: 2 }
};
const CLASSES = [
  { name: 'KNIGHT', ready: 1, start: ['sword'], hint: 'DEFENSE', adv: 'STRONGER SHIELD', shield: 130 },
  { name: 'RANGER', ready: 1, start: ['bow'], hint: 'PRECISION', adv: 'EXTRA ARROWS', ammo: 14, speed: 1.05 },
  { name: 'WIZARD', ready: 1, start: ['lightning'], hint: 'MAGIC', adv: 'FAST MANA', regen: 7 },
  { name: 'ROGUE', ready: 1, start: ['dagger'], hint: 'SPEED', adv: 'QUICK CHESTS', speed: 1.12, chest: .5 }
]; // warriors 5-16 are defined in roster.js
const COSTUMES = [['ROYAL KNIGHT', 'CRUSADER', 'WANDERING KNIGHT', 'DRAGON KNIGHT'], ['WOODLAND RANGER', 'ELVEN ARCHER', 'MOUNTAIN HUNTER', 'PHANTOM ARCHER'],
['WANDERING WIZARD', 'ARCHMAGE', 'DESERT MAGICIAN', 'COSMIC WIZARD'], ['STREET THIEF', 'MASKED BANDIT', 'TOMB RAIDER', 'ROYAL OUTLAW']]; // more in roster.js
const ETYPES = {
  walker: { hp: 2, spd: 30, dmg: 1, pts: 100, hw: 5 }, flyer: { hp: 1, spd: 54, dmg: 1, pts: 100, hw: 5 },
  brute: { hp: 6, spd: 22, dmg: 2, pts: 300, hw: 6 }, caster: { hp: 2, spd: 24, dmg: 1, pts: 150, hw: 5 }
};
const MODES = [{ id: 'rush', name: 'TREASURE RUSH', desc: '5 MIN. HIGHEST SCORE WINS' }, { id: 'last', name: 'LAST WARRIOR STANDING', desc: 'NO RESPAWNS. SURVIVE.' }, { id: 'key', name: 'MYSTIC KEY', desc: 'FIRST OUT WITH THE KEY WINS' }];
const TRAPCFG = { spike: { dorm: 1.7, warn: .6, act: .8, rec: .3 }, vent: { dorm: 3.2, warn: .9, act: 1.6, rec: .5 }, arrow: { dorm: 2.6, warn: .7, act: .12, rec: .2 }, gate: { dorm: 3.6, warn: .9, act: 2.0, rec: .3 } };

let G = null;
const idx = (x, y) => y * MW + x;
const tileAt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? T.WALL : G.t[y * MW + x];
const solidT = (x, y) => SOLID[tileAt(x, y)] === 1;
const tx = e => Math.floor(e.x / TS), ty = e => Math.floor(e.y / TS);
const blocked = (x, y, hw) => solidT(Math.floor((x - hw) / TS), Math.floor((y - hw) / TS)) || solidT(Math.floor((x + hw - .01) / TS), Math.floor((y - hw) / TS)) || solidT(Math.floor((x - hw) / TS), Math.floor((y + hw - .01) / TS)) || solidT(Math.floor((x + hw - .01) / TS), Math.floor((y + hw - .01) / TS));

function moveEnt(e, dx, dy, hw) {
  if (dx) {
    if (!blocked(e.x + dx, e.y, hw)) e.x += dx;
    else { const cy = Math.floor(e.y / TS) * TS + 8, off = cy - e.y, nt = Math.floor((e.x + Math.sign(dx) * (hw + 1)) / TS); if (Math.abs(off) > .01 && Math.abs(off) <= 8 && !solidT(nt, Math.floor(e.y / TS))) { const st = Math.sign(off) * Math.min(Math.abs(off), Math.abs(dx)); if (!blocked(e.x, e.y + st, hw)) e.y += st; } }
  }
  if (dy) {
    if (!blocked(e.x, e.y + dy, hw)) e.y += dy;
    else { const cx = Math.floor(e.x / TS) * TS + 8, off = cx - e.x, nt = Math.floor((e.y + Math.sign(dy) * (hw + 1)) / TS); if (Math.abs(off) > .01 && Math.abs(off) <= 8 && !solidT(Math.floor(e.x / TS), nt)) { const st = Math.sign(off) * Math.min(Math.abs(off), Math.abs(dy)); if (!blocked(e.x + st, e.y, hw)) e.x += st; } }
  }
}
function bfs(sx, sy, pass, maxD) {
  const dist = new Int16Array(MW * MH).fill(-1), par = new Int16Array(MW * MH).fill(-1), q = new Int16Array(MW * MH);
  let h = 0, tl = 0; q[tl++] = sy * MW + sx; dist[sy * MW + sx] = 0;
  while (h < tl) {
    const c = q[h++], cx = c % MW, cy = (c / MW) | 0, dd = dist[c]; if (maxD && dd >= maxD) continue;
    for (let d = 0; d < 4; d++) { const nx = cx + DX[d], ny = cy + DY[d]; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue; const n = ny * MW + nx; if (dist[n] >= 0 || !pass(nx, ny)) continue; dist[n] = dd + 1; par[n] = c; q[tl++] = n; }
  }
  return { dist, par };
}

// ---------- tiles ----------
function setTile(x, y, v) { G.t[idx(x, y)] = v; if (G.redrawTile) G.redrawTile(x, y); }
function announce(text, t) { G.banner = { text, t: t || 3 }; sfx('alarm'); }
function floatText(x, y, str, col) { G.fx.push({ k: 'text', x, y, str, col: col === undefined ? 2 : col, t: .9 }); }
function spawnItem(type, x, y, extra) { const it = Object.assign({ type, x, y, bob: Math.random() * 6 }, extra || {}); G.items.push(it); return it; }
function tileItem(type, tx_, ty_, jitter) { return spawnItem(type, tx_ * TS + 8 + (jitter ? (mrand.next() - .5) * 6 : 0), ty_ * TS + 8 + (jitter ? (mrand.next() - .5) * 6 : 0)); }
const WPICKS = ['sword', 'axe', 'bow', 'crossbow', 'lightning', 'fire', 'ice', 'orb', 'dagger'];
function lootDrop(x, y, big) {
  const r = mrand.next(), tx_ = Math.floor(x / TS), ty_ = Math.floor(y / TS);
  if (big) { tileItem(mrand.pick(['gem', 'heart', 'arrows', 'crystal', 'boots', 'power', 'haste', 'frenzy', 'magnet']), tx_, ty_); return; }
  if (r < .45) tileItem('gold', tx_, ty_); else if (r < .6) tileItem('arrows', tx_, ty_); else if (r < .72) tileItem('heart', tx_, ty_); else if (r < .82) tileItem('crystal', tx_, ty_); else if (r < .9) tileItem('gem', tx_, ty_);
}
function breakTile(x, y, own) {
  const t = tileAt(x, y);
  if (t === T.CRATE || t === T.BARREL || t === T.CRACK) {
    setTile(x, y, T.FLOOR); sfx(t === T.CRACK ? 'boom' : 'hit');
    G.fx.push({ k: 'dust', x: x * TS + 8, y: y * TS + 8, t: .35 });
    if (t === T.BARREL) { blast(x, y, 1, 2, own, true); }
    else if (t === T.CRATE) { if (mrand.chance(.38)) lootDrop(x * TS + 8, y * TS + 8); }
    return true;
  }
  return false;
}
function entsInTile(x, y, fn) {
  for (const e of G.enemies) if (tx(e) === x && ty(e) === y) fn(e);
  for (const p of G.players) if (p.alive && !p.escaped && tx(p) === x && ty(p) === y) fn(p);
}
function blast(cx, cy, len, dmg, own, includeOwner) {
  const tiles = [[cx, cy]];
  for (let d = 0; d < 4; d++) for (let i = 1; i <= len; i++) { const x = cx + DX[d] * i, y = cy + DY[d] * i; const t = tileAt(x, y); if (SOLID[t]) { if (t === T.CRACK || t === T.CRATE || t === T.BARREL) { tiles.push([x, y]); } break; } tiles.push([x, y]); }
  sfx('boom'); G.shake = .2;
  for (const [x, y] of tiles) {
    G.fx.push({ k: 'boom', x: x * TS + 8, y: y * TS + 8, t: .35 });
    entsInTile(x, y, e => { if (e === own && !includeOwner) return; hurt(e, dmg, x * TS + 8, y * TS + 8, own, 'blast'); });
  }
  for (const [x, y] of tiles) { const t = tileAt(x, y); if (t === T.CRACK || t === T.CRATE || t === T.BARREL) breakTile(x, y, own); }
}

// ---------- damage ----------
function isFront(p, sx, sy) { const dx = sx - p.x, dy = sy - p.y; return DX[p.dir] * dx + DY[p.dir] * dy > 0; }
function hurt(t, dmg, sx, sy, owner, kind, freeze) {
  if (t.isPlayer) {
    if (!t.alive || t.escaped || t.inv > 0 || t.sh > 0) return false;
    if (kind === 'fire' && t.fireRes && (owner === t || Math.random() < t.fireRes)) return false;
    if (kind === 'blast' && t.cl.blastRes) return false;
    if (t.blocking && t.shieldE > 0 && kind !== 'fire' && kind !== 'spike' && kind !== 'void' && isFront(t, sx, sy)) {
      if (t.parryW > 0) {   // perfect parry: free, stuns the attacker, primes a counter-strike
        t.parryW = 0; t.counter = 1.6; t.cd = 0; sfx('perfect_block'); t.shieldE = Math.min(t.shieldMax, t.shieldE + 20); t.mana = Math.min(100, t.mana + 10); if (!t.ai) Input.rumble(90, .2, 1); G.stop = Math.max(G.stop || 0, .09); G.shake = Math.max(G.shake || 0, .08);
        G.fx.push({ k: 'ring', x: t.x + DX[t.dir] * 8, y: t.y + DY[t.dir] * 8, t: .35 }); floatText(t.x, t.y - 14, 'PARRY!', 2);
        if (owner && owner !== t) { if (owner.isPlayer) owner.frozen = Math.max(owner.frozen, .5); else owner.stun = Math.max(owner.stun || 0, 1); }
        else { let be = null, bd = 18; for (const e of G.enemies) { const d = Math.hypot(e.x - sx, e.y - sy); if (d < bd) { bd = d; be = e; } } if (be) { be.stun = Math.max(be.stun || 0, 1); be.flash = .2; } }
        return false;
      }
      t.shieldE -= dmg * 15; t.guardT = 1; sfx('block'); if (!t.ai) Input.rumble(60, .1, .6); G.fx.push({ k: 'spark', x: t.x + DX[t.dir] * 8, y: t.y + DY[t.dir] * 8, t: .15 });
      if (t.shieldE <= 0) { t.shieldE = 0; t.shieldBreak = 2.2; t.frozen = Math.max(t.frozen, .75); sfx('guard_break'); floatText(t.x, t.y - 12, 'GUARD BREAK', 2); }
      return false;
    }
    dmg = Math.max(1, Math.round(dmg * 5 / 3)); /* 5-heart scale: 1 hit = 1 heart (2 hp) */ t.hp -= dmg; t.inv = .75; t.flash = .25; t.opening = null; interruptCharge(t); t.stats.hurt++; sfx('hurt'); if (!t.ai && t.id === 0) Input.rumble(160 + dmg * 60, .8, .5);
    if (freeze) t.frozen = Math.max(t.frozen, freeze * (t.coldRes || 1));
    if (t.hp <= 0) killPlayer(t, owner, kind);
    return true;
  }
  return hurtMonster(t, dmg, sx, sy, owner, kind, freeze);
}
function addScore(p, n, label) { if (!p || !p.isPlayer) return; p.score += n; if (label) floatText(p.x, p.y - 14, '+' + n, 2); }
function killPlayer(p, owner, kind) {
  p.alive = false; p.hp = 0; p.stats.deaths++; sfx('die'); if (G.quest && p.id === 0) QuestSession.onDeath(p); p.opening = null;
  G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .5 });
  if (owner && owner.isPlayer && owner !== p) { addScore(owner, 300, true); owner.stats.kills++; }
  if (p.key) { spawnItem('key', p.x, p.y, { k: p.key }); p.key = null; floatText(p.x, p.y - 14, 'KEY DROPPED', 2); }
  if (p.weapons.length > 1 && mrand.chance(.7)) { const w = p.weapons.splice(p.wi, 1)[0]; p.wi = 0; spawnItem('w:' + w, p.x + 4, p.y); }
  if (G.mode === 'last') { p.out = true; } else p.respawnT = 4;
}
function respawn(p) {
  const s = STARTS[p.id]; p.x = s.x * TS + 8; p.y = s.y * TS + 8; p.alive = true; p.hp = Math.min(p.maxhp, 6); p.inv = 2; p.dir = 2; p.frozen = 0;
  const c = CLASSES[p.cls]; p.weapons = c.start.slice(); p.wi = 0; p.mana = 60; p.ammo = 10 + (c.ammo || 0); p.key = null; p.shieldE = p.shieldMax; p.safeX = p.x; p.safeY = p.y;
}

// ---------- weapons ----------
function meleeRect(p, cx, cy, hw, dmg, brk, kind) {
  for (const e of G.enemies.slice()) if (Math.abs(e.x - cx) < hw + e.hw && Math.abs(e.y - cy) < hw + e.hw) hurt(e, dmg, p.x, p.y, p, kind || 'melee');
  for (const q of G.players) if (q !== p && q.alive && !q.escaped && Math.abs(q.x - cx) < hw + 5 && Math.abs(q.y - cy) < hw + 5) hurt(q, dmg, p.x, p.y, p, kind || 'melee');
  for (let y = Math.floor((cy - hw) / TS); y <= Math.floor((cy + hw - .01) / TS); y++) for (let x = Math.floor((cx - hw) / TS); x <= Math.floor((cx + hw - .01) / TS); x++) {
    const t = tileAt(x, y); if (t === T.CRATE || t === T.BARREL || (t === T.CRACK && brk >= 2)) breakTile(x, y, p);
  }
}
function shoot(p, kind, spd, dmg, range, brk, frz) {
  const q = { x: p.x + DX[p.dir] * 8, y: p.y + DY[p.dir] * 8, vx: DX[p.dir] * spd, vy: DY[p.dir] * spd, dmg, own: p, team: 'p', kind, rng: range * TS, brk, frz: frz || 0 }; G.projs.push(q); return q;
}
function assistFace(p, reach) {
  if (p.blocking || p.ai || p.aimLock) return;
  let best = null, bd = 1e9;
  const test = o => { const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy); if (d > reach || d >= bd) return; bd = d; best = [dx, dy]; };
  for (const e of G.enemies) test(e); for (const q of G.players) if (q !== p && q.alive && !q.escaped) test(q);
  if (!best) return;
  const [dx, dy] = best, fwd = DX[p.dir] * dx + DY[p.dir] * dy, lat = Math.abs(-DY[p.dir] * dx + DX[p.dir] * dy);
  if (fwd > 0 && lat <= 9) return;
  p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
}
function swingFx(p, wid, t) { G.fx.push({ k: 'slash', x: p.x, y: p.y, d: p.dir, t, dur: t, w: wid, flip: p.flip }); }
function lunge(p, n) { moveEnt(p, DX[p.dir] * n, DY[p.dir] * n, 5); }
function doAttack(p) {
  const wid = p.weapons[p.wi], w = WEAPONS[wid];
  if (p.cd > 0 || p.frozen > 0) return;
  if (w.ammo && p.ammo < w.ammo) { p.cd = .35; if (!p.ai) { floatText(p.x, p.y - 14, 'NO ARROWS', 2); sfx('menu'); } return false; }
  if (w.mana && p.mana < w.mana) { p.cd = .35; if (!p.ai) { floatText(p.x, p.y - 14, 'NO MANA', 2); sfx('menu'); } return false; }
  if (!w.ammo && !w.mana) assistFace(p, 22);
  const fr = p.frenzy > 0 ? 1.7 : 1;
  p.ammo -= w.ammo || 0; p.mana -= w.mana || 0; p.cd = w.cd / fr; p.atkDur = Math.min(.26, Math.max(.14, w.cd * .6 / fr)); p.atkT = p.atkDur; p.atkW = wid; p.flip ^= 1; p.stats.attacks++;
  const f = p.dir, pw = p.power, rb = p.rangeB, bb = p.cl.brkB || 0;
  const fx = DX[f], fy = DY[f], lx = -DY[f], ly = DX[f];
  switch (wid) {
    case 'sword': case 'cutlass': case 'darksword': { const R = wid === 'darksword' ? 14 : 13, hw = wid === 'sword' ? 7 : 8; meleeRect(p, p.x + fx * R, p.y + fy * R, hw, w.dmg + pw, 1 + bb); swingFx(p, wid, p.atkDur); sfx('swing'); lunge(p, 2); break; }
    case 'dagger': meleeRect(p, p.x + fx * 11, p.y + fy * 11, 6, w.dmg + pw, 1 + bb); swingFx(p, wid, p.atkDur); sfx('swing'); lunge(p, 2); break;
    case 'twin': for (const o of [-5, 5]) meleeRect(p, p.x + fx * 11 + lx * o, p.y + fy * 11 + ly * o, 4, w.dmg + pw, 1 + bb); swingFx(p, wid, p.atkDur); sfx('swing'); lunge(p, 2); break;
    case 'axe': for (const o of [-9, 0, 9]) meleeRect(p, p.x + fx * 13 + lx * o, p.y + fy * 13 + ly * o, 6, w.dmg + pw, 2, 'heavy'); swingFx(p, wid, p.atkDur); sfx('swing'); lunge(p, 1); break;
    case 'pick': for (const o of [-8, 0, 8]) meleeRect(p, p.x + fx * 13 + lx * o, p.y + fy * 13 + ly * o, 6, w.dmg + pw, 3, 'heavy'); swingFx(p, wid, p.atkDur); sfx('swing'); lunge(p, 1); break;
    case 'hammer': meleeRect(p, p.x + fx * 13, p.y + fy * 13, 8, w.dmg + pw, 2, 'stun'); swingFx(p, wid, p.atkDur); sfx('swing'); G.shake = Math.max(G.shake, .06); lunge(p, 1); break;
    case 'flask': {
      let n = 0; while (n < w.range && !solidT(tx(p) + fx * (n + 1), ty(p) + fy * (n + 1))) n++; if (n < 1) n = 1;
      const x = tx(p) + fx * n, y = ty(p) + fy * n; G.fx.push({ k: 'lob', x0: p.x, y0: p.y, x1: x * TS + 8, y1: y * TS + 8, t: .35, dur: .35 });
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { if (solidT(x + a, y + b)) { const t = tileAt(x + a, y + b); if (t === T.CRATE || t === T.BARREL) breakTile(x + a, y + b, p); continue; } G.fires.push({ tx: x + a, ty: y + b, t: 2.2, delay: .35, own: p }); }
      sfx('menu'); break;
    }
    case 'bone': { const q = shoot(p, 'skull', w.spd, w.dmg + pw, w.range + rb, 1); q.home = 7; sfx('shoot'); break; }
    case 'thorn': for (const o of [-6, 0, 6]) { const q = shoot(p, 'thorn', w.spd, w.dmg + pw, w.range + rb, 1, .5); q.x += lx * o; q.y += ly * o; } sfx('shoot'); break;
    case 'wand': for (const o of [-4, 4]) { const q = shoot(p, 'ball', w.spd, w.dmg + pw, w.range + rb, 1); q.x += lx * o; q.y += ly * o; q.home = 2.5; } sfx('zap'); break;
    case 'bow': shoot(p, 'arrow', w.spd, w.dmg + pw, w.range + rb * 1.5, 1); sfx('shoot'); break;
    case 'crossbow': shoot(p, 'bolt', w.spd, w.dmg + pw, w.range + rb * 1.5, 2); sfx('shoot'); break;
    case 'ice': shoot(p, 'ice', w.spd, w.dmg + pw, w.range + rb, 1, 2.0); sfx('ice'); break;
    case 'lightning': {
      sfx('zap'); const px = tx(p), py = ty(p);
      for (let d = 0; d < 4; d++) {
        const tiles = [];
        for (let i = 1; i <= w.range + rb; i++) {
          const x = px + DX[d] * i, y = py + DY[d] * i, t = tileAt(x, y);
          if (SOLID[t]) { if (t === T.CRACK || t === T.CRATE || t === T.BARREL) breakTile(x, y, p); break; }
          tiles.push([x, y]);
          entsInTile(x, y, e => { if (e !== p) hurt(e, w.dmg + pw, p.x, p.y, p, 'zap'); });
        }
        G.fx.push({ k: 'bolt', tiles, d, ox: px, oy: py, t: .25 });
      }
      break;
    }
    case 'fire': {
      sfx('fire');
      for (const [a, b] of [[1, 0], [2, -1], [2, 0], [2, 1], [3, 0]]) {
        const x = tx(p) + fx * a + lx * b, y = ty(p) + fy * a + ly * b;
        let ok = true; for (let s = 1; s <= a; s++) if (solidT(tx(p) + fx * s, ty(p) + fy * s) && tileAt(tx(p) + fx * s, ty(p) + fy * s) !== T.CRATE && tileAt(tx(p) + fx * s, ty(p) + fy * s) !== T.BARREL) ok = false;
        if (!ok) continue;
        const t = tileAt(x, y); if (t === T.CRATE || t === T.BARREL) { breakTile(x, y, p); continue; } if (SOLID[t]) continue;
        G.fires.push({ tx: x, ty: y, t: 2.6, delay: .05 * a, own: p });
      }
      break;
    }
    case 'orb': {
      let x = tx(p), y = ty(p); for (let i = 0; i < 3; i++) { if (solidT(x + fx, y + fy)) break; x += fx; y += fy; }
      G.orbs.push({ tx: x, ty: y, t: 1.2, own: p, len: w.range + rb, dmg: w.dmg + pw }); sfx('menu'); break;
    }
  }
  return true;
}
function cycleWeapon(p, d) { if (p.weapons.length > 1) { p.wi = (p.wi + d + p.weapons.length) % p.weapons.length; sfx('menu'); if (!p.ai) floatText(p.x, p.y - 14, WEAPONS[p.weapons[p.wi]].name, 2); } }

// ---------- pickups ----------
function collect(p, it) {
  const t = it.type;
  if (t === 'gold') { addScore(p, 10, true); p.stats.gold++; sfx('gold'); return true; }
  if (t === 'gem') { addScore(p, 50, true); p.stats.gems++; sfx('gold'); return true; }
  if (t === 'relic') { addScore(p, 750, true); announce(PNAME(p) + ' TOOK THE RELIC!', 2.5); sfx('chest'); return true; }
  if (t === 'heart') { if (p.hp >= p.maxhp) return false; p.hp = Math.min(p.maxhp, p.hp + 2); sfx('heart'); floatText(p.x, p.y - 14, '+HEART', 2); return true; }
  if (t === 'boots') { if (p.boots >= 3) { addScore(p, 20); return true; } p.boots++; sfx('pick'); floatText(p.x, p.y - 14, 'SPEED UP', 2); return true; }
  if (t === 'arrows') { if (p.ammo >= p.ammoMax) return false; p.ammo = Math.min(p.ammoMax, p.ammo + 8); sfx('pick'); floatText(p.x, p.y - 14, '+ARROWS', 2); return true; }
  if (t === 'crystal') { if (p.mana >= 100) return false; p.mana = Math.min(100, p.mana + 50); sfx('pick'); floatText(p.x, p.y - 14, '+MANA', 2); return true; }
  if (t === 'power') { if (p.power >= 2) { addScore(p, 30); return true; } p.power++; sfx('pick'); floatText(p.x, p.y - 14, 'POWER UP', 2); return true; }
  if (t === 'range') { if (p.rangeB >= 2) { addScore(p, 30); return true; } p.rangeB++; sfx('pick'); floatText(p.x, p.y - 14, 'RANGE UP', 2); return true; }
  if (t === 'shieldrune') { p.sh = 8; sfx('pick'); floatText(p.x, p.y - 14, 'PROTECTED', 2); return true; }
  if (t === 'divine') { p.sh = 10; p.haste = 10; sfx('chest'); floatText(p.x, p.y - 14, 'DIVINE BLESSING', 2); return true; }
  if (t === 'hourglass') { if (G.mode === 'last') { addScore(p, 20); return true; } G.bonusTime += 20; sfx('pick'); floatText(p.x, p.y - 14, '+20 SEC', 2); return true; }
  if (t === 'key') { if (p.key) return false; p.key = it.k; sfx('unlock'); floatText(p.x, p.y - 14, (it.k === 'mystic' ? 'MYSTIC KEY' : 'GOLDEN KEY'), 2); return true; }
  if (t === 'cursed') { sfx('warn'); announce('IT WAS CURSED!', 2); for (let i = 0; i < 3; i++) spawnEnemy(mrand.pick(worldPop().p), tx(p) + mrand.int(-1, 1), ty(p) + mrand.int(-1, 1), false); p.slow = 4; return true; }
  if (t.startsWith('w:')) {
    const w = t.slice(2); sfx('pick');
    const have = p.weapons.indexOf(w);
    if (have >= 0) { p.wi = have; if (WEAPONS[w].ammo) p.ammo = Math.min(p.ammoMax, p.ammo + 6); else if (WEAPONS[w].mana) p.mana = Math.min(100, p.mana + 40); else addScore(p, 20); }
    else { if (p.weapons.length >= 4) p.weapons[p.wi] = w; else { p.weapons.push(w); p.wi = p.weapons.length - 1; } if (w === 'bow' || w === 'crossbow') p.ammo = Math.max(p.ammo, 10); if (WEAPONS[w].mana) p.mana = Math.max(p.mana, 60); }
    floatText(p.x, p.y - 14, WEAPONS[w].name, 2); return true;
  }
  return false;
}
function PNAME(p) { return 'P' + (p.id + 1); }
function openChest(p, c) {
  c.state = 2; addScore(p, 250, true); p.stats.chests++; sfx('chest');
  const cx = c.x, cy = c.y; const put = (type, n) => { for (let i = 0; i < (n || 1); i++) tileItem(type, cx, cy, true); };
  if (c.kind === 'royal') { put('w:' + mrand.pick(['lightning', 'orb', 'crossbow', 'fire']), 1); put('power'); put('range'); put('gem', 2); put('heart'); }
  else if (c.kind === 'secret') { put('gem', 3); put('w:' + mrand.pick(WPICKS)); put('gold', 2); }
  else {
    const r = mrand.next();
    if (r < .3) put('gold', 4); else if (r < .5) put('w:' + mrand.pick(WPICKS)); else if (r < .65) put('gem', 2); else if (r < .8) { put('heart'); put('arrows'); put('crystal'); } else if (r < .92) put(mrand.pick(['power', 'range', 'boots', 'shieldrune', 'haste', 'frenzy', 'magnet'])); else put('hourglass');
  }
}

// ---------- players ----------
function makePlayer(i, cls, cos, ai) {
  const c = CLASSES[cls], s = STARTS[i];
  return {
    isPlayer: true, id: i, ai, cls, cos, cl: c, coldRes: c.coldRes || 1, fireRes: c.fireRes || 0, frenzy: 0, magnet: 0, atkBuf: 0, atkDur: .2, atkW: null, flip: 0, attackHeld: false, x: s.x * TS + 8, y: s.y * TS + 8, dir: 2, hp: 10, maxhp: 10, score: 0, weapons: c.start.slice(), wi: 0,
    ammo: 10 + (c.ammo || 0), ammoMax: 30, mana: 70, regen: c.regen || 4, speed: c.speed || 1, chestT: c.chest || .85, shieldMax: c.shield || 100, shieldE: c.shield || 100, shieldBreak: 0,
    boots: 0, power: 0, rangeB: 0, sh: 0, haste: 0, slow: 0, inv: 1.5, cd: 0, atkT: 0, flash: 0, frozen: 0, blocking: false, key: null, alive: true, out: false, escaped: false,
    respawnT: 0, anim: 0, opening: null, safeX: s.x * TS + 8, safeY: s.y * TS + 8, stats: { kills: 0, deaths: 0, gold: 0, gems: 0, chests: 0, secrets: 0, attacks: 0, hurt: 0 },
    aiT: Math.random() * .3, aiGoal: null, aiPath: null, stuckT: 0, lastX: 0, lastY: 0, aiBlockT: 0, aiSkill: .6 + Math.random() * .4
  };
}
function humanControl() {
  const [mx, my] = Input.vec();
  return { mx, my, attack: Input.down('attack'), block: Input.down('block'), swap: Input.pressed('nextw') ? 1 : Input.pressed('prevw') ? -1 : 0, spec: Input.down('swap'), interact: Input.pressed('interact') };
}
const MAGNETIC = { gold: 1, gem: 1, heart: 1, arrows: 1, crystal: 1 };
function updatePlayer(p, dt) {
  if (!p.alive) { if (!p.out && p.respawnT > 0) { p.respawnT -= dt; if (p.respawnT <= 0) respawn(p); } return; }
  if (p.escaped) return;
  p.inv = Math.max(0, p.inv - dt); p.cd = Math.max(0, p.cd - dt); p.atkT = Math.max(0, p.atkT - dt); p.flash = Math.max(0, p.flash - dt);
  p.frenzy = Math.max(0, p.frenzy - dt); p.magnet = Math.max(0, p.magnet - dt); p.atkBuf = Math.max(0, p.atkBuf - dt); if (p.cl.slowDecay && p.slow > 0) p.slow = Math.max(0, p.slow - dt * p.cl.slowDecay);
  p.sh = Math.max(0, p.sh - dt); p.haste = Math.max(0, p.haste - dt); p.slow = Math.max(0, p.slow - dt); p.frozen = Math.max(0, p.frozen - dt);
  p.mana = Math.min(100, p.mana + p.regen * dt);
  if (p.poison > 0) { p.poison -= dt; p.poT = (p.poT || 0) + dt; if (p.poT >= 1.2) { p.poT = 0; if (p.sh <= 0) { p.hp -= 1; p.flash = .2; sfx('hurt'); if (p.hp <= 0) { killPlayer(p, null, 'poison'); return; } } } }
  if (p.shieldBreak > 0) { p.shieldBreak -= dt; if (p.shieldBreak <= 0) p.shieldE = p.shieldMax * .5; } else if (!p.blocking) { p.guardT = Math.max(0, (p.guardT || 0) - dt); if (!p.guardT) p.shieldE = Math.min(p.shieldMax, p.shieldE + 15 * dt); }
  p.spCd = Math.max(0, (p.spCd || 0) - dt);
  const ctl = p.ai ? aiControl(p, dt) : humanControl();
  const canAct = p.frozen <= 0;
  const wasB = p.blocking;
  p.blocking = canAct && ctl.block && p.shieldBreak <= 0 && p.shieldE > 0;
  p.noParry = Math.max(0, (p.noParry || 0) - dt); p.parryW = Math.max(0, (p.parryW || 0) - dt); p.counter = Math.max(0, (p.counter || 0) - dt);
  if (p.blocking && !wasB) p.parryW = p.noParry > 0 ? 0 : .2;     // fresh block = parry window; no spamming
  if (!p.blocking && wasB) { p.noParry = .4; p.parryW = 0; }
  // hold attack to lock aim: strafe and back-pedal without turning
  if (ctl.attack && canAct && !p.blocking) p.holdT = (p.holdT || 0) + dt; else p.holdT = 0;
  p.aimLock = p.holdT > .18;
  let mx = ctl.mx, my = ctl.my;
  if (!canAct) { mx = my = 0; }
  if (mx || my) {
    let nd = p.dir;
    const ax = Math.abs(mx), ay = Math.abs(my);
    if (mx && my) {
      // analog stick: follow the dominant axis; diagonal: turn onto the other axis, unless that way is walled
      const hd = mx > 0 ? 1 : 3, vd = my > 0 ? 2 : 0, curH = p.dir === 1 || p.dir === 3;
      if (Math.abs(ax - ay) > .3) nd = ax > ay ? hd : vd;
      else { const turn = curH ? vd : hd, keep = curH ? hd : vd; nd = (!blocked(p.x + DX[turn] * 2, p.y + DY[turn] * 2, 5) || blocked(p.x + DX[keep] * 2, p.y + DY[keep] * 2, 5)) ? turn : keep; }
      mx = DX[nd]; my = DY[nd];
    }
    else nd = my < 0 ? 0 : mx > 0 ? 1 : my > 0 ? 2 : 3;
    mx = Math.sign(mx); my = Math.sign(my);
    if (!p.blocking && !p.aimLock) p.dir = nd;
    const sp = 64 * p.speed * (1 + .09 * p.boots) * (p.haste > 0 ? 1.35 : 1) * (p.slow > 0 ? .55 : 1) * (p.blocking ? .55 : p.aimLock ? .8 : 1) * ((p.charge > .12 || p.sCharge > .12) ? CHG.slow : 1);
    const ox = p.x, oy = p.y;
    moveEnt(p, mx * sp * dt, my * sp * dt, 5);
    // lane assist: in a corridor, ease onto the lane centre so you never snag on a wall edge
    if (!p.ai) {
      if (mx && !my) { const off = (Math.floor(p.y / TS) * TS + 8) - p.y, ty0 = Math.floor(p.y / TS), cx0 = Math.floor(p.x / TS); if (Math.abs(off) > .05 && Math.abs(off) <= 4 && (solidT(cx0, ty0 - 1) || solidT(cx0, ty0 + 1))) { const st = Math.sign(off) * Math.min(Math.abs(off), sp * dt * .6); if (!blocked(p.x, p.y + st, 5)) p.y += st; } }
      else if (my && !mx) { const off = (Math.floor(p.x / TS) * TS + 8) - p.x, tx0 = Math.floor(p.x / TS), cy0 = Math.floor(p.y / TS); if (Math.abs(off) > .05 && Math.abs(off) <= 4 && (solidT(tx0 - 1, cy0) || solidT(tx0 + 1, cy0))) { const st = Math.sign(off) * Math.min(Math.abs(off), sp * dt * .6); if (!blocked(p.x + st, p.y, 5)) p.x += st; } }
    }
    p.anim += dt; if (p.opening && (Math.abs(p.x - ox) + Math.abs(p.y - oy) > .5)) p.opening = null;
  } else p.anim = 0;
  if (p.ai) {
  if (ctl.attack && !p.attackHeld) p.atkBuf = .16; p.attackHeld = ctl.attack;
  if (canAct && !p.blocking && (ctl.attack || p.atkBuf > 0)) { const cb = p.counter > 0 && p.cd <= 0; if (cb) p.power++; const r = doAttack(p); if (cb) { p.power--; if (r === true) { p.counter = 0; floatText(p.x, p.y - 14, 'COUNTER!', 2); } } if (r !== undefined) p.atkBuf = 0; }
    aiSpecial(p, dt);
  } else combatInput(p, ctl, canAct, dt);
  if (canAct && ctl.swap) cycleWeapon(p, ctl.swap);
  if (canAct && ctl.interact) interact(p);
  if (p.opening) { p.opening.t -= dt; if (p.opening.t <= 0) { openChest(p, p.opening.c); p.opening = null; } }
  // tile interactions
  const px = tx(p), py = ty(p), t = tileAt(px, py);
  if (t === T.PIT) { hurt(p, 2, p.x, p.y, null, 'void'); p.x = p.safeX; p.y = p.safeY; p.inv = Math.max(p.inv, 1); if (p.hp <= 0 && p.alive) killPlayer(p, null, 'void'); }
  else if (!G.haz[idx(px, py)]) { p.safeX = px * TS + 8; p.safeY = py * TS + 8; }
  if (t === T.EXIT && G.exitOpen && Math.abs(p.x - (px * TS + 8)) < 6 && Math.abs(p.y - (py * TS + 8)) < 6) tryEscape(p);
  if (p.key === 'gold' || true) { const ax = px + DX[p.dir], ay = py + DY[p.dir]; if (p.key === 'gold' && tileAt(ax, ay) === T.DOOR && (ctl.mx || ctl.my)) { setTile(ax, ay, T.FLOOR); p.key = null; sfx('unlock'); announce('THE VAULT IS OPEN!', 2.5); G.fx.push({ k: 'dust', x: ax * TS + 8, y: ay * TS + 8, t: .4 }); } }
  for (const s of G.W.secrets) if (!s.found && s.x === px && s.y === py) { s.found = true; addScore(p, 500, true); p.stats.secrets++; announce('SECRET CHAMBER FOUND!', 2); }
  if (p.magnet > 0) for (const it of G.items) { if (!MAGNETIC[it.type]) continue; const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy); if (d < 72 && d > 1) { it.x += dx / d * 150 * dt; it.y += dy / d * 150 * dt; } }
  for (let i = G.items.length - 1; i >= 0; i--) { const it = G.items[i]; if (Math.abs(it.x - p.x) < 9 && Math.abs(it.y - p.y) < 9 && collect(p, it)) G.items.splice(i, 1); }
}
function tryEscape(p) {
  if (G.mode === 'key' && p.key !== 'mystic') { if (!p.warnedKey) { floatText(p.x, p.y - 14, 'NEED MYSTIC KEY', 2); p.warnedKey = 1; setTimeout(() => p.warnedKey = 0, 2000); } return; }
  p.escaped = true; addScore(p, 1000, true); sfx('win'); announce(PNAME(p) + ' ESCAPED!', 2.5);
  if (G.mode === 'key') G.winner = p;
}
function interact(p) {
  let best = null, bd = 99;
  for (const c of G.W.chests) if (c.state === 0) { const d = Math.hypot(c.x * TS + 8 - p.x, c.y * TS + 8 - p.y); if (d < 18 && d < bd) { bd = d; best = c; } }
  if (best) { p.opening = { c: best, t: p.chestT }; sfx('menu'); return; }
  const ax = tx(p) + DX[p.dir], ay = ty(p) + DY[p.dir];
  if (tileAt(ax, ay) === T.SPAWN) { const s = G.W.spawners.find(s => s.x === ax && s.y === ay); if (s && !s.sealed) { s.sealed = true; s.state = 'sealed'; addScore(p, 150, true); sfx('unlock'); floatText(p.x, p.y - 14, 'SEALED', 2); } }
}

function dirTo(x, y, a, b) { if (a === x) return b < y ? 0 : 2; return a > x ? 1 : 3; }
function lineClear(x0, y0, x1, y1) { if (x0 === x1) { const s = Math.sign(y1 - y0); for (let y = y0 + s; y !== y1; y += s) if (solidT(x0, y)) return false; return true; } if (y0 === y1) { const s = Math.sign(x1 - x0); for (let x = x0 + s; x !== x1; x += s) if (solidT(x, y0)) return false; return true; } return false; }

// ---------- spawners (monster entrances) ----------
function updateSpawners(dt) {
  for (const s of G.W.spawners) {
    if (s.sealed) continue;
    s.t -= dt;
    if (s.t > 0) continue;
    if (s.state === 'dormant') { if (!canSpawnMore()) { s.t = 3; continue; } s.state = 'warning'; s.t = 1.5; sfx('warn'); }
    else if (s.state === 'warning') { s.state = 'spawning'; s.t = .6; }
    else if (s.state === 'spawning') { spawnFromSpawner(s); s.state = 'cooldown'; s.t = G.frenzy ? 6 : 10 + Math.random() * 6; }
    else { s.state = 'dormant'; s.t = G.frenzy ? 3 + Math.random() * 5 : 8 + Math.random() * 14; }
  }
}

// ---------- traps ----------
function trapStep(tr, dt) {
  const cfg = TRAPCFG[tr.type]; if (!cfg) return;
  const hot = tr.hot ? .4 : 1;
  tr.t -= dt; if (tr.t > 0) return;
  if (tr.s === undefined) tr.s = 'dormant';
  if (tr.s === 'dormant') { tr.s = 'warning'; tr.t = cfg.warn; }
  else if (tr.s === 'warning') {
    tr.s = 'active'; tr.t = cfg.act;
    if (tr.type === 'arrow') { G.projs.push({ x: tr.x * TS + 8 + DX[tr.dir] * 8, y: tr.y * TS + 8 + DY[tr.dir] * 8, vx: DX[tr.dir] * 140, vy: DY[tr.dir] * 140, dmg: 2, own: null, team: 'e', kind: 'arrow', rng: 14 * TS, brk: 0 }); sfx('shoot'); }
    if (tr.type === 'gate') { setTile(tr.x, tr.y, T.GATEC); sfx('gate'); entsInTile(tr.x, tr.y, e => { hurt(e, 4, tr.x * TS + 8, tr.y * TS + 8, null, 'void'); if (!e.isPlayer) { } else if (e.alive) { const d = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, b]) => !solidT(tr.x + a, tr.y + b)); if (d) { e.x = (tr.x + d[0]) * TS + 8; e.y = (tr.y + d[1]) * TS + 8; } } }); }
  }
  else if (tr.s === 'active') { tr.s = 'recover'; tr.t = cfg.rec; if (tr.type === 'gate') setTile(tr.x, tr.y, T.GATEO); }
  else { tr.s = 'dormant'; tr.t = cfg.dorm * hot * (.85 + Math.random() * .3); }
}
function updateTraps(dt) {
  for (const tr of G.W.traps) {
    if (tr.type === 'fall') {
      if (tr.s === undefined) tr.s = 'solid';
      if (tr.s === 'solid') { for (const p of G.players) if (p.alive && !p.escaped && tx(p) === tr.x && ty(p) === tr.y) { tr.s = 'cracking'; tr.t = .9; sfx('spike'); } for (const e of G.enemies) if (e.sz >= 2 && tx(e) === tr.x && ty(e) === tr.y) { tr.s = 'cracking'; tr.t = .9; } }
      else if (tr.s === 'cracking') { tr.t -= dt; if (tr.t <= 0) { tr.s = 'gone'; tr.t = 9; setTile(tr.x, tr.y, T.PIT); sfx('boom'); G.fx.push({ k: 'dust', x: tr.x * TS + 8, y: tr.y * TS + 8, t: .4 }); } }
      else if (tr.s === 'gone') { tr.t -= dt; if (tr.t <= 0) { tr.s = 'solid'; setTile(tr.x, tr.y, T.FLOOR); } }
      continue;
    }
    if (tr.s === undefined) { tr.s = 'dormant'; }
    trapStep(tr, dt);
    if (tr.s === 'active') {
      if (tr.type === 'spike') entsInTile(tr.x, tr.y, e => hurt(e, 2, tr.x * TS + 8, tr.y * TS + 8, null, 'spike'));
      else if (tr.type === 'vent') { entsInTile(tr.x, tr.y, e => hurt(e, 1, 0, 0, null, 'fire')); for (let d = 0; d < 4; d++) { const x = tr.x + DX[d], y = tr.y + DY[d]; if (!solidT(x, y)) entsInTile(x, y, e => hurt(e, 1, 0, 0, null, 'fire')); } }
    }
  }
  // hazard map for AI
  G.haz.fill(0);
  for (const tr of G.W.traps) {
    if (tr.type === 'spike' && (tr.s === 'warning' || tr.s === 'active')) G.haz[idx(tr.x, tr.y)] = 1;
    else if (tr.type === 'vent' && (tr.s === 'warning' || tr.s === 'active')) { G.haz[idx(tr.x, tr.y)] = 1; for (let d = 0; d < 4; d++) G.haz[idx(tr.x + DX[d], tr.y + DY[d])] = 1; }
    else if (tr.type === 'fall' && tr.s !== 'solid') G.haz[idx(tr.x, tr.y)] = 1;
    else if (tr.type === 'fall') G.haz[idx(tr.x, tr.y)] = 2; // avoid, but passable
  }
  for (const f of G.fires) G.haz[idx(f.tx, f.ty)] = 1;
  for (const o of G.orbs) for (let d = -2; d <= 2; d++) { if (tx_ok(o.tx + d, o.ty)) G.haz[idx(o.tx + d, o.ty)] = 1; if (tx_ok(o.tx, o.ty + d)) G.haz[idx(o.tx, o.ty + d)] = 1; }
}
const tx_ok = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

// ---------- projectiles, fires, orbs ----------
function updateProjs(dt) {
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const q = G.projs[i];
    if (q.home) { let best = null, bd = 80; const pick = o => { const d = Math.hypot(o.x - q.x, o.y - q.y); if (d < bd) { bd = d; best = o; } }; for (const e of G.enemies) pick(e); for (const o of G.players) if (o !== q.own && o.alive && !o.escaped) pick(o);
      if (best) { const sp = Math.hypot(q.vx, q.vy), a = Math.atan2(best.y - q.y, best.x - q.x), ca = Math.atan2(q.vy, q.vx); let da = ((a - ca + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; da = Math.max(-q.home * dt, Math.min(q.home * dt, da)); q.vx = Math.cos(ca + da) * sp; q.vy = Math.sin(ca + da) * sp; } }
    const sx = q.vx * dt, sy = q.vy * dt;
    q.x += sx; q.y += sy; q.rng -= Math.abs(sx) + Math.abs(sy);
    let dead = q.rng <= 0;
    const x = Math.floor(q.x / TS), y = Math.floor(q.y / TS), t = tileAt(x, y);
    if (SOLID[t]) {
      if (t === T.CRATE || t === T.BARREL) breakTile(x, y, q.own); else if (t === T.CRACK && q.brk >= 2) breakTile(x, y, q.own);
      dead = true; if (q.kind === 'ice') G.fx.push({ k: 'spark', x: q.x, y: q.y, t: .15 });
    }
    if (!dead) {
      if (q.team === 'p') for (const e of G.enemies.slice()) if (Math.abs(e.x - q.x) < e.hw + 3 && Math.abs(e.y - q.y) < e.hw + 3) { hurt(e, q.dmg, q.x - q.vx, q.y - q.vy, q.own, q.kind, q.frz); dead = true; break; }
      if (!dead) for (const p of G.players) {
        if (p === q.own || !p.alive || p.escaped) continue;
        if (Math.abs(p.x - q.x) < 7 && Math.abs(p.y - q.y) < 7) {
          if (p.blocking && p.parryW > 0 && q.kind !== 'fire' && isFront(p, q.x, q.y)) { q.vx = -q.vx; q.vy = -q.vy; q.own = p; q.team = 'p'; q.dmg += 1; p.parryW = 0; p.counter = 1.6; sfx('block'); floatText(p.x, p.y - 14, 'REFLECT!', 2); G.fx.push({ k: 'ring', x: q.x, y: q.y, t: .35 }); break; }
          hurt(p, q.dmg, q.x - q.vx, q.y - q.vy, q.own, q.kind, q.frz); dead = true; break; }
      }
    }
    if (dead) G.projs.splice(i, 1);
  }
}
function updateFires(dt) {
  for (let i = G.fires.length - 1; i >= 0; i--) {
    const f = G.fires[i];
    if (f.delay > 0) { f.delay -= dt; continue; }
    f.t -= dt;
    entsInTile(f.tx, f.ty, e => { if (e !== f.own) hurt(e, 1, f.tx * TS + 8, f.ty * TS + 8, f.own, 'fire'); });
    for (let d = 0; d < 4; d++) { const t = tileAt(f.tx + DX[d], f.ty + DY[d]); if (t === T.CRATE) breakTile(f.tx + DX[d], f.ty + DY[d], f.own); }
    if (f.t <= 0) G.fires.splice(i, 1);
  }
}
function updateOrbs(dt) {
  for (let i = G.orbs.length - 1; i >= 0; i--) { const o = G.orbs[i]; o.t -= dt; if (o.t <= 0) { G.orbs.splice(i, 1); blast(o.tx, o.ty, o.len, o.dmg, o.own, false); } }
}

// ---------- Mystic Drops + Dungeon Director ----------
function dropPool(near) {
  const pool = [];
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    if (G.t[idx(x, y)] !== T.FLOOR) continue; if (G.W.traps.some(t => t.x === x && t.y === y)) continue; if (G.W.chests.some(c => c.x === x && c.y === y)) continue;
    if (STARTS.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 4)) continue;
    if (near && Math.abs(x - 23) + Math.abs(y - 16) > 12) continue;
    pool.push([x, y]);
  }
  return pool;
}
function dropContent(kind) {
  const pick = a => mrand.pick(a);
  switch (kind) {
    case 'supply': return [pick(['arrows', 'heart', 'crystal']), pick(['arrows', 'heart', 'crystal'])];
    case 'weapon': return ['w:' + pick(WPICKS)];
    case 'treasure': { const r = ['gold', 'gold', 'gem', 'gem']; if (mrand.chance(.2)) r.push('relic'); return r; }
    case 'armor': return ['shieldrune', 'shieldrune'];
    case 'legendary': return ['w:' + pick(['lightning', 'orb', 'crossbow']), 'power', 'range'];
    case 'key': return ['key:gold'];
    case 'mystic': return ['key:mystic'];
    case 'cursed': return ['cursed'];
    case 'divine': return ['divine'];
    case 'mystery': return dropContent(pick(['supply', 'weapon', 'treasure', 'armor', 'legendary', 'cursed', 'divine']));
    default: return ['gold'];
  }
}
function addDrop(kind, near, warn) {
  const pool = dropPool(near); if (!pool.length) return;
  const [x, y] = mrand.pick(pool);
  G.drops.push({ tx: x, ty: y, t: warn || 3, ph: 0, kind, content: kind === 'royal' ? null : dropContent(kind) }); sfx('warn');
}
function updateDrops(dt) {
  for (let i = G.drops.length - 1; i >= 0; i--) {
    const d = G.drops[i]; d.t -= dt;
    if (d.ph === 0 && d.t <= 0) { d.ph = 1; d.t = .6; sfx('drop'); }
    else if (d.ph === 1 && d.t <= 0) {
      if (d.kind === 'royal') G.W.chests.push({ x: d.tx, y: d.ty, state: 0, kind: 'royal' });
      else for (const c of d.content) { if (c.startsWith('key:')) tileItem('key', d.tx, d.ty).k = c.slice(4); else tileItem(c, d.tx, d.ty, d.content.length > 1); }
      G.fx.push({ k: 'boom', x: d.tx * TS + 8, y: d.ty * TS + 8, t: .3 }); G.drops.splice(i, 1);
    }
  }
}
function buildSchedule() {
  const j = (n, a) => n + (mrand.next() - .5) * 2 * (a || 6);
  const s = [
    [j(18), 'drop', 'supply'], [j(38), 'drop', 'weapon'], [j(58), 'awake'], [j(78), 'drop', 'treasure'], [j(100), 'goldkey'],
    [j(128), 'event', mrand.pick(['storm', 'burning'])], [j(152), 'drop', 'mystery'], [j(176), 'guardian'], [j(198), 'drop', 'legendary'],
    [j(222), 'drop', 'royal'], [j(240, 2), 'final'], [j(262), 'drop', 'divine'], [j(100), 'drop', 'armor']
  ];
  if (G.mode === 'key') s.push([j(40, 4), 'mystickey']);
  return s.sort((a, b) => a[0] - b[0]);
}
function directorEvent(e) {
  switch (e[1]) {
    case 'drop': addDrop(e[2], false); if (e[2] !== 'royal') announce('MYSTIC DROP INCOMING!', 2); else announce('A ROYAL CHEST APPROACHES!', 2.5); break;
    case 'awake': announce('THE DEAD HAVE AWAKENED!', 3); for (const s of G.W.spawners) if (!s.sealed) { s.state = 'dormant'; s.t = Math.random() * 1.5; } break;
    case 'goldkey': announce('A GOLDEN KEY HAS APPEARED!', 3); addDrop('key', true, 3); break;
    case 'mystickey': announce('THE MYSTIC KEY HAS FALLEN!', 3); addDrop('mystic', true, 3); break;
    case 'event':
      if (e[2] === 'storm') { announce('TREASURE STORM!', 3); for (let i = 0; i < 8; i++) addDrop(mrand.chance(.4) ? 'treasure' : 'supply', false, 2 + i * .35); }
      else { announce('THE DUNGEON IS BURNING!', 3); G.burn = 25; for (const t of G.W.traps) if (t.type === 'vent') t.hot = true; }
      break;
    case 'guardian': spawnGuardian(); break;
    case 'final': announce('THE FINAL MINUTE!', 3.5); G.frenzy = true; for (const s of G.W.spawners) if (!s.sealed && s.state === 'dormant') s.t = Math.random() * 3; if (G.mode === 'rush') { G.exitOpen = true; G.redrawAll(); setTimeout(() => announce('THE EXIT IS OPEN!', 2.5), 3600); } break;
  }
}
function updateDirector(dt) {
  while (G.sched.length && G.time >= G.sched[0][0]) directorEvent(G.sched.shift());
  if (G.burn > 0) { G.burn -= dt; G.burnT -= dt; if (G.burnT <= 0) { G.burnT = 1.6; const pl = dropPool(false); if (pl.length) { const [x, y] = mrand.pick(pl); G.fires.push({ tx: x, ty: y, t: 3, delay: 1.0, own: null }); } if (G.burn <= 0) for (const t of G.W.traps) t.hot = false; } }
  G.extraDropT -= dt; if (G.extraDropT <= 0 && G.time > 15) { G.extraDropT = 26 + mrand.next() * 16; addDrop(mrand.pick(['supply', 'treasure', 'weapon', 'supply', 'mystery']), false); }
  // keep a minimum population
  G.popT -= dt; if (G.popT <= 0) { G.popT = 6; if (G.enemies.length < 5) { const s = G.W.spawners.filter(s => !s.sealed && s.state === 'dormant'); if (s.length) mrand.pick(s).t = 0; } }
}

// ---------- AI warriors ----------
function aiPass(p) {
  const canCrack = p.weapons.some(w => WEAPONS[w].brk >= 2);
  return (x, y) => {
    const t = tileAt(x, y);
    if (t === T.WALL || t === T.SPAWN || t === T.ARROW || t === T.GATEC || t === T.PIT) return false;
    if (t === T.CRACK) return canCrack; if (t === T.DOOR) return p.key === 'gold';
    if (G.haz[idx(x, y)] >= 1) return false;
    return true;
  };
}
function hasWeapon(p, id) { return p.weapons.indexOf(id); }
function aiSelectWeapon(p, far, needCrack) {
  const score = w => { const W = WEAPONS[w]; if (needCrack) return W.brk >= 2 ? 10 : -1; let s = 1; if (W.ammo && p.ammo < W.ammo) return -1; if (W.mana && p.mana < W.mana) return -1; if (far) { s = W.ammo || W.mana ? 5 : 0; if (w === 'lightning') s = 4; } else { s = (!W.ammo && !W.mana) ? (W.dmg >= 2 ? 6 : 5) : W.mana ? 3 : 2; } return s; };
  let bi = p.wi, bs = score(p.weapons[p.wi]); p.weapons.forEach((w, i) => { const s = score(w); if (s > bs) { bs = s; bi = i; } }); p.wi = bi;
}
function aiThink(p) {
  const x = tx(p), y = ty(p), pass = aiPass(p), B = bfs(x, y, pass, 70);
  let best = null, bs = 0;
  const reach = (gx, gy) => B.dist[idx(gx, gy)];
  const consider = (gx, gy, val, d2) => { const d = reach(gx, gy); if (d < 0) return; const s = val / (d + 4) * (.8 + Math.random() * .4); if (s > bs) { bs = s; best = { x: gx, y: gy, d, kind: d2 }; } };
  for (const it of G.items) {
    const gx = Math.floor(it.x / TS), gy = Math.floor(it.y / TS); let v = 0; const t = it.type;
    if (t === 'gold') v = 12; else if (t === 'gem') v = 40; else if (t === 'relic') v = 90; else if (t === 'heart') v = p.hp < p.maxhp ? 30 + (p.maxhp - p.hp) * 15 : 0;
    else if (t === 'arrows') v = p.ammo < 12 && (hasWeapon(p, 'bow') >= 0 || hasWeapon(p, 'crossbow') >= 0) ? 30 : 4; else if (t === 'crystal') v = p.mana < 50 ? 25 : 4;
    else if (t === 'boots') v = 22; else if (t === 'power' || t === 'range') v = 22; else if (t === 'shieldrune') v = 15; else if (t === 'divine') v = 45; else if (t === 'hourglass') v = 8; else if (t === 'haste' || t === 'frenzy' || t === 'magnet') v = 20;
    else if (t === 'key') v = it.k === 'mystic' ? (G.mode === 'key' ? 200 : 60) : 80; else if (t === 'cursed') v = 6;
    else if (t.startsWith('w:')) v = hasWeapon(p, t.slice(2)) >= 0 ? 6 : 38;
    if (v) consider(gx, gy, v, 'item');
  }
  for (const c of G.W.chests) if (c.state === 0) consider(c.x, c.y, 70, 'chest');
  for (const s of G.W.secrets) if (!s.found && p.weapons.some(w => WEAPONS[w].brk >= 2)) consider(s.x, s.y, 55, 'secret');
  if (p.key === 'gold') consider(VAULT.door.x, VAULT.door.y, 120, 'door');
  if (G.exitOpen && (G.mode !== 'key' || p.key === 'mystic')) { const left = G.dur + G.bonusTime - G.time; consider(G.W.exit.x, G.W.exit.y, G.mode === 'key' ? 600 : (left < 45 ? 260 : 25), 'exit'); }
  for (const e of G.enemies) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < 100) consider(tx(e), ty(e), e.elite ? 25 : 28 * p.aiSkill, 'fight'); }
  for (const q of G.players) if (q !== p && q.alive && !q.escaped) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 140 && p.hp >= 5) consider(tx(q), ty(q), 38 * p.aiSkill, 'fight'); }
  if (p.hp <= 3) { /* flee: add heart interest already weighted */ }
  p.aiGoal = best;
  p.aiPath = null;
  if (best) {
    const path = []; let c = idx(best.x, best.y);
    while (c >= 0 && c !== idx(x, y)) { path.push([c % MW, (c / MW) | 0]); c = B.par[c]; }
    path.reverse(); p.aiPath = path;
  }
}
function aiControl(p, dt) {
  const ctl = { mx: 0, my: 0, attack: false, block: false, swap: 0, interact: false };
  p.aiT -= dt; if (p.aiT <= 0) { p.aiT = .3 + Math.random() * .2; aiThink(p); }
  const px = tx(p), py = ty(p);
  // stuck detection
  p.stuckT += dt; if (p.stuckT > 1.2) { if (Math.abs(p.x - p.lastX) + Math.abs(p.y - p.lastY) < 3) { p.aiT = 0; p.wander = .6; } p.lastX = p.x; p.lastY = p.y; p.stuckT = 0; }
  // combat: nearest aligned target
  let tgt = null, td = 1e9, tIsEnemy = false;
  const wid = p.weapons[p.wi], W = WEAPONS[wid];
  const considerT = (e, isE) => {
    const ex = tx(e), ey = ty(e); let d = null;
    if (ex === px && Math.abs(ey - py) <= 8 && lineClear(px, py, ex, ey)) d = Math.abs(ey - py); else if (ey === py && Math.abs(ex - px) <= 8 && lineClear(px, py, ex, ey)) d = Math.abs(ex - px); else if (Math.hypot(e.x - p.x, e.y - p.y) < 22) d = 1;
    if (d !== null && d < td) { td = d; tgt = e; tIsEnemy = isE; }
  };
  for (const e of G.enemies) considerT(e, true);
  if (p.aiSkill > .5) for (const q of G.players) if (q !== p && q.alive && !q.escaped) considerT(q, false);
  if (tgt) {
    const dxp = tgt.x - p.x, dyp = tgt.y - p.y;
    p.dir = Math.abs(dxp) > Math.abs(dyp) ? (dxp > 0 ? 1 : 3) : (dyp > 0 ? 2 : 0);
    aiSelectWeapon(p, td > 1.5, false);
    const ww = WEAPONS[p.weapons[p.wi]];
    if (td <= 1.6 || ww.ammo || ww.mana) { if (Math.random() < .5 + .5 * p.aiSkill) ctl.attack = true; }
    if (td > 1 && !ww.ammo && !ww.mana) { /* approach via path */ } else if (td <= 2 && !tIsEnemy === false && p.hp <= 3) { }
    if (p.hp <= 5 && td <= 2 && Math.random() < .02) p.aiBlockT = .5;
  }
  // block incoming projectiles
  for (const q of G.projs) if (q.own !== p) { const dx = q.x - p.x, dy = q.y - p.y; if (Math.hypot(dx, dy) < 50 && ((Math.abs(dx) < 8 && q.vy * dy < 0) || (Math.abs(dy) < 8 && q.vx * dx < 0))) { if (Math.random() < .03 * p.aiSkill + .01) p.aiBlockT = .5; p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); } }
  if (p.aiBlockT > 0) { p.aiBlockT -= dt; ctl.block = true; ctl.attack = false; }
  // navigation
  if (p.aiPath && p.aiPath.length) {
    let [nx, ny] = p.aiPath[0];
    if (nx === px && ny === py) { p.aiPath.shift(); if (p.aiPath.length) [nx, ny] = p.aiPath[0]; else { nx = null; } }
    if (nx !== null) {
      const t = tileAt(nx, ny);
      if (t === T.CRATE || t === T.BARREL || t === T.CRACK) {
        const d = nx > px ? 1 : nx < px ? 3 : ny > py ? 2 : 0; p.dir = d; aiSelectWeapon(p, false, t === T.CRACK);
        if (WEAPONS[p.weapons[p.wi]].brk >= (t === T.CRACK ? 2 : 1)) ctl.attack = true;
      } else if (G.haz[idx(nx, ny)] === 1) { /* wait for hazard to pass */ }
      else if (!ctl.block) {
        const cx = nx * TS + 8, cy = ny * TS + 8, dx = cx - p.x, dy = cy - p.y;
        if (nx !== px) { if (Math.abs(dy) > 2) ctl.my = Math.sign(dy); else ctl.mx = Math.sign(dx) || 1; }
        else { if (Math.abs(dx) > 2) ctl.mx = Math.sign(dx); else ctl.my = Math.sign(dy) || 1; }
      }
    }
    // chest / spawner interaction when at goal
    const g = p.aiGoal;
    if (g && g.kind === 'chest' && Math.hypot(g.x * TS + 8 - p.x, g.y * TS + 8 - p.y) < 14 && !p.opening) ctl.interact = true;
  } else if (p.aiGoal && p.aiGoal.kind === 'chest') { if (!p.opening) ctl.interact = true; }
  else { // idle wander
    if (!p.wander || p.wander <= 0) { p.wdir = Math.floor(Math.random() * 4); p.wander = .7 + Math.random(); } p.wander -= dt;
    const d = p.wdir; if (!solidT(px + DX[d], py + DY[d]) && !G.haz[idx(px + DX[d], py + DY[d])]) { ctl.mx = DX[d]; ctl.my = DY[d]; }
  }
  if (p.aiGoal && p.aiGoal.kind === 'secret' && p.aiPath && p.aiPath.length <= 1) { }
  if (p.opening) { ctl.mx = ctl.my = 0; }
  if (Math.random() < .004) aiSelectWeapon(p, false, false);
  return ctl;
}

// ---------- new game / update ----------
function newGame(o) {
  const seed = o.seed >>> 0 || ((Math.random() * 4294967295) >>> 0);
  const W = genWorld(seed);
  const world = WORLDS[o.world || 0];
  G = {
    seed, W, t: W.t, world, worldIdx: o.world || 0, pal: world.pal, mode: o.mode || 'rush', time: 0, dur: 300, bonusTime: 0, players: [], enemies: [], items: [], projs: [], fx: [], fires: [], orbs: [], drops: [],
    banner: null, exitOpen: false, over: false, winner: null, df: [null, null, null, null], dfT: 0, haz: new Uint8Array(MW * MH), frenzy: false, burn: 0, burnT: 0, extraDropT: 30, popT: 3,
    shake: 0, pcolors: o.pcolors !== false, paused: false, endT: 0, auto: !!o.auto
  };
  G.exitOpen = G.mode === 'key';
  // players
  const used = [o.cls]; const aiCls = []; while (aiCls.length < 3) { const c = Math.floor(Math.random() * CLASSES.length); if (c !== o.cls && !aiCls.includes(c)) aiCls.push(c); }
  for (let i = 0; i < 4; i++) { const cls = i === 0 ? o.cls : aiCls[i - 1]; G.players.push(makePlayer(i, cls, i === 0 ? o.cos : Math.floor(Math.random() * 4), i !== 0 || !!o.auto)); }
  G.quest = !!(o.quest && GameModes.quest.progression && QuestSession.cur);   // Arcade never reads a character profile
  if (G.quest) { const pr = QuestSession.cur.p, me = G.players[0]; me.maxhp = me.hp = Experience.maxhp(pr.level); }
  G.W.traps.forEach(t => { t.s = t.type === 'fall' ? 'solid' : 'dormant'; if (t.type !== 'fall') t.t = (t.t || 0) + 1; });
  for (const it of W.items) tileItem(it.type, it.x, it.y);
  // initial monsters
  populate();
  G.sched = buildSchedule();
  G.redrawAll = () => { };
  return G;
}
function computeFields() {
  for (let i = 0; i < 4; i++) { const p = G.players[i]; if (p && p.alive && !p.escaped) G.df[i] = bfs(tx(p), ty(p), (x, y) => !solidT(x, y), 24); else G.df[i] = null; }
}
function updateGame(dt) {
  if (G.over) { G.endT += dt; return; }
  if (G.stop > 0) { G.stop -= dt; return; }
  G.time += dt;
  const left = G.dur + G.bonusTime - G.time;
  G.dfT -= dt; if (G.dfT <= 0) { G.dfT = .25; computeFields(); }
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  G.shake = Math.max(0, G.shake - dt);
  updateDirector(dt); updateTraps(dt); updateSpawners(dt);
  for (const p of G.players) updatePlayer(p, dt);
  for (const e of G.enemies.slice()) updateEnemy(e, dt);
  updateProjs(dt); updateFires(dt); updateOrbs(dt); updateDrops(dt);
  for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.t -= dt; if (f.k === 'text') f.y -= 14 * dt; if (f.t <= 0) G.fx.splice(i, 1); }
  // end conditions
  const alive = G.players.filter(p => p.alive && !p.escaped);
  const inPlay = G.players.filter(p => !p.out && !p.escaped);
  if (G.winner) endGame();
  else if (left <= 0) endGame();
  else if (G.mode === 'last' && G.players.filter(p => !p.out).length <= 1) endGame();
  else if (inPlay.length === 0) endGame();
}
function endGame() {
  if (G.over) return; G.over = true; G.endT = 0;
  const arr = G.players.slice();
  if (G.mode === 'last') { const surv = arr.filter(p => !p.out); if (surv.length === 1) { surv[0].score += 1000; } }
  arr.sort((a, b) => b.score - a.score);
  G.winner = G.winner || arr[0]; G.ranking = arr; sfx('win');
}
