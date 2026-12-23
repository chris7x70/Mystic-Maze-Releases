'use strict';
// ===== Combat Engine 2.0: one engine for all 16 kits (data in abilities.js) =====
//   A  tap = normal attack,  hold + release = charged attack          (never costs mana)
//   X  tap = magic,          hold + release = charged magic / ULTIMATE while awakened
//   B  class defense         Y interact        L/R swap class attack <-> found equipment

const kitOf = p => KITS[p.cls];
let atkSerial = 0;

// ---------- which ability a button means right now ----------
function equipOf(p) { return p.wi > 0 && p.weapons[p.wi] ? EQUIP[p.weapons[p.wi]] : null; }
function abilityFor(p, slot) {
  const k = kitOf(p);
  if (p.aw) return k[{ normal: 'aNormal', charged: 'aCharged', magic: 'aMagic', cmagic: 'ult' }[slot]];
  const e = equipOf(p);
  if (e && (slot === 'normal' || slot === 'charged')) return e.ab;
  return k[slot];
}
function chargeTime(p, btn) {
  if (btn === 'attack') { if (!p.aw && equipOf(p)) return 1; return abilityFor(p, 'charged').ch; }
  return abilityFor(p, 'cmagic').ch;
}

// ---------- targets: monsters, rival warriors, rival summons ----------
function hostiles(own) {
  const out = G.enemies.slice();
  for (const q of G.players) if (q !== own && q.alive && !q.escaped && !allied(own, q)) out.push(q);
  for (const m of G.minions) if (m.own !== own && m.hp > 0) out.push(m);
  return out;
}
const hwOf = e => e.isPlayer ? 5 : (e.hw || 5);
const overTile = (e, x, y) => { const h = hwOf(e) - 1; return e.x + h > x * TS && e.x - h < (x + 1) * TS && e.y + h > y * TS && e.y - h < (y + 1) * TS; };
function sightClear(x0, y0, x1, y1) { // tile centres; solid architecture blocks
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 3;
  for (let i = 1; i < n; i++) { const x = Math.floor(x0 + .5 + (x1 - x0) * i / n), y = Math.floor(y0 + .5 + (y1 - y0) * i / n); if ((x !== x0 || y !== y0) && (x !== x1 || y !== y1) && solidT(x, y)) return false; }
  return true;
}
const BREAKABLE = t => t === T.CRATE || t === T.BARREL || t === T.CRACK;
function strikeTile(x, y, ab, own) { // architecture: crates/barrels break from any attack, cracked masonry needs a heavy one
  const t = tileAt(x, y);
  if (t === T.CRATE || t === T.BARREL) breakTile(x, y, own);
  else if (t === T.CRACK && (ab.brk || 1) * (ab.sd || 1) >= 2) breakTile(x, y, own);
}

// ---------- one activation hits each target at most once ----------
function newAtk(p, ab) {
  let d = ab.d;
  if (p.power && (ab.cat === 'normal' || ab.cat === 'charged')) d += p.power * 2;
  return { n: ++atkSerial, own: p, ab, d: Math.min(capFor(ab.slot), d), hit: new Set(), healed: 0 };
}
function strike(atk, e, sx, sy, amount) {
  const own = atk.own, ab = atk.ab;
  if (e === own || atk.hit.has(e)) return false;
  atk.hit.add(e);
  const d = amount === undefined ? atk.d : amount;
  if (e.minion) { e.hp -= d; e.flash = .15; G.fx.push({ k: 'hit', x: e.x, y: e.y, t: .18 }); return true; }
  const wasAlive = e.isPlayer ? e.alive : true, st = ab.st || {};
  const ok = hurt(e, d, sx, sy, own, ab.fire ? 'fire' : ab.kind || ((ab.brk || 1) >= 2 ? 'heavy' : 'melee'), 0, { hp: true, cat: ab.cat, ab });
  if (!ok) return false;
  G.lastHit = { dmg: d, id: ab.id, t: G.time };
  if ((typeof DISP === 'undefined' || DISP.dnum !== 0) && d >= 1) G.fx.push({ k: 'text', x: e.x + (Math.random() - .5) * 8, y: e.y - 16, str: String(Math.round(d)), col: 2, t: .7 });   // damage numbers
  const dead = e.isPlayer ? (wasAlive && !e.alive) : G.enemies.indexOf(e) < 0;
  if (!dead) { applyStatus(e, st); if (ab.kb) knockback(e, sx, sy, ab.kb); }
  else if (ab.drain && atk.healed < ab.drain && own.alive) { const h = Math.min(ab.drain - atk.healed, 10); atk.healed += h; own.hp = Math.min(own.maxhp, own.hp + h); floatText(own.x, own.y - 14, '+' + h, 2); }
  if (e.isPlayer && e.alive && (ab.cat === 'charged' || ab.cat === 'magic' && ab.ch)) dislodgeStone(e, own);
  return true;
}
function applyStatus(e, st) {
  if (!st) return;
  const hard = st.freeze || st.stun || st.root;
  if (e.isPlayer && e.aw) return;
  if (e.isPlayer) {
    if (hard && !(e.ccRes > 0)) {
      if (st.freeze) e.frozen = Math.max(e.frozen, Math.min(1, st.freeze));
      if (st.stun) e.frozen = Math.max(e.frozen, Math.min(.5, st.stun));
      if (st.root) e.root = Math.max(e.root, Math.min(1, st.root));
      e.ccRes = Math.max(e.frozen, e.root) + CFG.ccResist; interruptCharge(e);
    }
    if (st.chill) e.chill = Math.max(e.chill, st.chill);
    if (st.curse) e.chill = Math.max(e.chill, Math.min(3, st.curse));
  } else {
    if (st.freeze && !e.b.freezeImm) e.frz = Math.max(e.frz, st.freeze);
    if (st.stun) e.stun = Math.max(e.stun || 0, st.stun);
    if (st.root) e.root = Math.max(e.root || 0, st.root);
    if ((st.chill || st.curse) && !e.b.slowImm) e.chill = Math.max(e.chill || 0, st.chill || st.curse);
  }
}
function knockback(e, sx, sy, tiles) {
  const dx = e.x - sx, dy = e.y - sy, hx = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0, hy = hx ? 0 : Math.sign(dy);
  if (e.isPlayer) {
    if (e.aw || e.stance || (e.blocking && kitOf(e).def.noKb)) return;
    for (let i = 0; i < tiles * 4; i++) moveEnt(e, hx * 4, hy * 4, 5);   // may shove a warrior onto a trap or into a pit
  } else if (e.b && e.sz < 2) {
    for (let i = 0; i < tiles; i++) { const x = e.ttx + hx, y = e.tty + hy; if (!monsterCanEnter(e, x, y)) break; e.ttx = x; e.tty = y; e.x = x * TS + 8; e.y = y * TS + 8; }
  }
}

// ---------- geometry ----------
function diagTiles(x, y, len, d) { // a wedge along a diagonal: the corner tile plus the two tiles beside it, never cutting a wall corner
  const ax = DX[d], ay = DY[d], out = [[x, y]], wall = [];
  for (let i = 1; i <= len; i++) {
    const px = x + ax * (i - 1), py = y + ay * (i - 1), H = [px + ax, py], V = [px, py + ay], D = [px + ax, py + ay];
    const sh = solidT(H[0], H[1]), sv = solidT(V[0], V[1]);
    if (!sh) out.push(H); else wall.push(H);
    if (!sv) out.push(V); else wall.push(V);
    if (sh && sv) break;
    if (solidT(D[0], D[1])) { wall.push(D); break; }
    out.push(D);
  }
  return { tiles: out, wall };
}
function frontTiles(p, len, wide, d0) {
  const d = d0 === undefined ? aimOf(p) : d0; if (d >= 4) return diagTiles(tx(p), ty(p), len, d);
  const x = tx(p), y = ty(p), lx = -DY[d], ly = DX[d], out = [[x, y]], wall = [];
  for (let i = 1; i <= len; i++) {
    const cx = x + DX[d] * i, cy = y + DY[d] * i;
    if (solidT(cx, cy)) { wall.push([cx, cy]); break; }
    out.push([cx, cy]);
    if (wide) for (const s of [-1, 1]) { const sx = cx + lx * s, sy = cy + ly * s; if (!solidT(sx, sy)) out.push([sx, sy]); else wall.push([sx, sy]); }
  }
  if (wide) for (const s of [-1, 1]) { const sx = x + lx * s, sy = y + ly * s; if (!solidT(sx, sy)) out.push([sx, sy]); }
  return { tiles: out, wall };
}
function areaTiles(cx, cy, rad, walls) { // Manhattan radius, never through solid architecture
  const out = [];
  for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) {
    if (Math.abs(i) + Math.abs(j) > rad) continue;
    const x = cx + i, y = cy + j; if (!sightClear(cx, cy, x, y)) continue;
    if (solidT(x, y)) { if (walls) walls.push([x, y]); continue; }
    out.push([x, y]);
  }
  return out;
}
function hitArea(atk, tiles, sx, sy) {
  for (const e of hostiles(atk.own)) if (tiles.some(([x, y]) => overTile(e, x, y))) strike(atk, e, sx, sy);
}
function lineTiles(x, y, d, len) {
  const tiles = []; let wall = null;
  for (let i = 1; i <= len; i++) {
    const a = x + DX[d] * i, b = y + DY[d] * i;
    if (solidT(a, b)) { wall = [a, b]; break; }
    if (d >= 4 && solidT(a - DX[d], b) && solidT(a, b - DY[d])) { wall = [a - DX[d], b]; break; }   // a diagonal never slips between two wall corners
    tiles.push([a, b]);
  }
  return { tiles, wall };
}
const dirsOf = (p, ab) => ab.dirs === 4 ? [0, 1, 2, 3] : [aimOf(p)];
function laneStarts(p, ab, d) { // parallel lanes: only lanes that are not walled off from the caster
  const x = tx(p), y = ty(p); if ((ab.lanes || 1) === 1) return [[x, y]];
  const lx = -DY[d], ly = DX[d]; return [[x, y]].concat([-1, 1].filter(s => !solidT(x + lx * s, y + ly * s)).map(s => [x + lx * s, y + ly * s]));
}

// ---------- components ----------
function shootAbility(p, atk, ab, d, lx, ly) {
  const spd = ab.spd * TS * DSP[d];
  G.projs.push({ x: lx * TS + 8 + DX[d] * 6 * DSP[d], y: ly * TS + 8 + DY[d] * 6 * DSP[d], vx: DX[d] * spd, vy: DY[d] * spd, a: atk, own: p, team: 'p', kind: ab.kind,
    rng: (ab.r + (p.rangeB && (ab.cat === 'normal' || ab.cat === 'charged') ? p.rangeB : 0)) * TS, pierce: ab.pierce || 1, big: ab.big, home: ab.home, sx: p.x, sy: p.y });
}
function explodeAt(atk, x, y, rad) {
  const walls = [], tiles = areaTiles(x, y, rad, walls);
  for (const [a, b] of tiles) G.fx.push({ k: 'boom', x: a * TS + 8, y: b * TS + 8, t: .3 });
  for (const [a, b] of walls) strikeTile(a, b, atk.ab, atk.own);
  hitArea(atk, tiles, x * TS + 8, y * TS + 8); sfx('boom'); G.shake = Math.max(G.shake, .12);
}
function addField(p, ab, tiles, total, dur, st) {
  const interval = .5, ticks = Math.max(1, Math.round(dur / interval));
  G.fields.push({ own: p, ab: Object.assign({}, ab, { st, kb: 0 }), tiles, t: dur, next: ab.g === 'field' ? .35 : .5, interval, per: Math.max(1, Math.ceil(total / ticks)), budget: total, done: new Map(), fire: !!ab.fire });
}
const COMP = {
  melee(p, ab, atk) {
    const r = ab.r + (ab.r > 1 && p.rangeB ? 1 : 0), f = frontTiles(p, r, false);
    for (const [x, y] of f.wall) strikeTile(x, y, ab, p);
    for (const [x, y] of f.tiles) strikeTile(x, y, ab, p);
    hitArea(atk, f.tiles, p.x, p.y);
    swingFx(p, p.weapons[p.wi], p.atkDur); if (r > 1) G.fx.push({ k: 'zone', tiles: f.tiles.slice(1), t: .12 }); lunge(p, 2); sfx('swing');
  },
  cleave(p, ab, atk) {
    const f = frontTiles(p, ab.r, true);
    for (const [x, y] of f.wall) strikeTile(x, y, ab, p);
    hitArea(atk, f.tiles, p.x, p.y);
    swingFx(p, p.weapons[p.wi], p.atkDur); G.fx.push({ k: 'zone', tiles: f.tiles.slice(1), t: .15 }); lunge(p, 1); sfx('swing');
  },
  proj(p, ab, atk) {
    const fire = () => { if (!p.alive) return; for (const d of dirsOf(p, ab)) for (const [x, y] of laneStarts(p, ab, d)) shootAbility(p, atk, ab, d, x, y); sfx(ab.kind === 'arrow' || ab.kind === 'bolt' ? 'arrow' : ab.kind === 'ice' ? 'ice' : ab.kind === 'cannon' ? 'cannon' : ab.fire ? 'fireball' : 'shoot'); };
    fire(); // later volleys share the activation, so one target is never hit twice for one button press
    for (let w = 1; w < (ab.waves || 1); w++) G.acts.push({ t: w * .22, fn: fire });
  },
  beam(p, ab, atk) {
    const x = tx(p), y = ty(p), all = [];
    for (const d of dirsOf(p, ab)) for (const [sx, sy] of laneStarts(p, ab, d)) {
      const L = lineTiles(sx, sy, d, ab.r); if (L.wall) strikeTile(L.wall[0], L.wall[1], ab, p);
      all.push(...L.tiles);
      G.fx.push(ab.fire ? { k: 'flame', tiles: L.tiles, t: .45 } : { k: 'bolt', tiles: L.tiles, d, ox: sx, oy: sy, t: .25 });
    }
    hitArea(atk, all.concat([[x, y]]), p.x, p.y);
    if (ab.ghost) for (const d of dirsOf(p, ab)) G.fx.push({ k: 'ghost', x: p.x, y: p.y, d, len: lineTiles(x, y, d, ab.r).tiles.length, own: p, t: .45, dur: .45 });
    if (ab.burnTiles) addField(p, ab, all, ab.burnD, ab.burnTiles);
    sfx(ab.fire ? 'fireball' : 'lightning'); G.shake = Math.max(G.shake, .1);
  },
  burst(p, ab, atk) {
    const walls = [], tiles = areaTiles(tx(p), ty(p), ab.r, walls);
    for (const [x, y] of walls) strikeTile(x, y, ab, p);
    hitArea(atk, tiles, p.x, p.y);
    G.fx.push({ k: 'zone', tiles, t: .25 }, { k: 'ring', x: p.x, y: p.y, t: .35 }); sfx(ab.st && ab.st.freeze ? 'ice' : 'boom'); G.shake = Math.max(G.shake, .12);
    if (ab.heal) { p.hp = Math.min(p.maxhp, p.hp + ab.heal); floatText(p.x, p.y - 14, '+' + ab.heal, 2); sfx('heart'); }
  },
  throw(p, ab, atk) {
    const L = lineTiles(tx(p), ty(p), aimOf(p), ab.r), end = L.tiles.length ? L.tiles[L.tiles.length - 1] : [tx(p), ty(p)];
    let spot = end; for (const [x, y] of L.tiles) if (hostiles(p).some(e => overTile(e, x, y))) { spot = [x, y]; break; }
    G.fx.push({ k: 'lob', x0: p.x, y0: p.y, x1: spot[0] * TS + 8, y1: spot[1] * TS + 8, t: .3, dur: .3 }); sfx('swing');
    G.warns.push({ tiles: areaTiles(spot[0], spot[1], ab.rad), t: .3 });
    G.acts.push({ t: .3, fn: () => { if (L.wall && spot === end) strikeTile(L.wall[0], L.wall[1], ab, p); explodeAt(atk, spot[0], spot[1], ab.rad); } });
  },
  field(p, ab, atk) {
    let x = tx(p), y = ty(p);
    if (ab.place) { const L = lineTiles(x, y, aimOf(p), ab.place); let pick = L.tiles.find(([a, b]) => hostiles(p).some(e => overTile(e, a, b))) || L.tiles[L.tiles.length - 1]; if (pick) { x = pick[0]; y = pick[1]; } }
    const tiles = areaTiles(x, y, ab.rad);
    G.warns.push({ tiles, t: .35 }); addField(p, ab, tiles, atk.d, ab.dur, ab.st);
    sfx(ab.st && ab.st.root ? 'poison' : ab.st && ab.st.chill ? 'ice' : 'zap');
  },
  dash(p, ab, atk) {
    const ad = aimOf(p), fx = DX[ad] * DSP[ad], fy = DY[ad] * DSP[ad], dist = ab.r * TS; let moved = 0;
    sfx('swing'); p.dodge = Math.max(p.dodge, .2);
    while (moved < dist) {
      const nx = Math.floor((p.x + fx * 7) / TS), ny = Math.floor((p.y + fy * 7) / TS); if (tileAt(nx, ny) === T.PIT) break;  // never dash into fatal terrain
      const ox = p.x, oy = p.y; moveEnt(p, fx * 4, fy * 4, 5); if (Math.abs(p.x - ox) + Math.abs(p.y - oy) < .5) { strikeTile(nx, ny, ab, p); break; }
      moved += 4;
      for (const e of hostiles(p)) if (Math.abs(e.x - p.x) < 8 + hwOf(e) && Math.abs(e.y - p.y) < 8 + hwOf(e)) strike(atk, e, p.x - fx * 8, p.y - fy * 8);
      if (moved % 16 === 0) G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .25 });
    }
    hitArea(atk, frontTiles(p, 1, false).tiles, p.x - fx * 8, p.y - fy * 8);
    p.safeX = tx(p) * TS + 8; p.safeY = ty(p) * TS + 8;
  },
  mines(p, ab, atk) {
    const x = tx(p), y = ty(p), d = aimOf(p), spots = [];
    const free = (a, b) => !solidT(a, b) && tileAt(a, b) !== T.PIT && !G.mines.some(m => m.tx === a && m.ty === b) && !spots.some(s => s[0] === a && s[1] === b);
    const L = lineTiles(x, y, d, ab.count);
    for (const [a, b] of L.tiles.concat([[x + DY[d], y + DX[d]], [x - DY[d], y - DX[d]], [x, y]])) { if (spots.length >= ab.count) break; if (free(a, b)) spots.push([a, b]); }
    for (const [a, b] of spots) {
      const mine = G.mines.filter(m => m.own === p); if (mine.length >= ab.max) G.mines.splice(G.mines.indexOf(mine[0]), 1);
      G.mines.push({ tx: a, ty: b, own: p, ab, arm: .75, life: 8 });
    }
    sfx('menu');
  },
  chain(p, ab, atk) { // linked explosion sites marching ahead, each warned before it goes off
    const L = lineTiles(tx(p), ty(p), aimOf(p), ab.r), sites = [];
    for (let i = 1; i < L.tiles.length && sites.length < ab.count; i += 2) sites.push(L.tiles[i]);
    if (!sites.length) sites.push(L.tiles[0] || [tx(p), ty(p)]);
    sites.forEach(([x, y], i) => { const t = .45 + i * .2; G.warns.push({ tiles: areaTiles(x, y, ab.rad), t }); G.acts.push({ t, fn: () => explodeAt(atk, x, y, ab.rad) }); });
  },
  summon(p, ab) {
    const spots = areaTiles(tx(p), ty(p), 2).filter(([a, b]) => tileAt(a, b) !== T.PIT && (a !== tx(p) || b !== ty(p)));
    for (let i = 0; i < ab.count; i++) {
      const mine = G.minions.filter(m => m.own === p); if (mine.length >= ab.max) G.minions.splice(G.minions.indexOf(mine[0]), 1);
      const s = spots.length ? spots[(i * 3) % spots.length] : [tx(p), ty(p)], x = s[0] * TS + 8, y = s[1] * TS + 8;
      G.minions.push({ minion: true, own: p, x, y, ttx: s[0], tty: s[1], hp: 20, dmg: ab.d, life: ab.life, cd: .5, think: 0, flash: 0, hw: 5, path: null });
      G.fx.push({ k: 'dust', x, y, t: .4 });
    }
    sfx('summon');
  }
};

// ---------- execute one ability: resources are spent only here ----------
function useAbility(p, slot) {
  if (p.cd > 0 || p.frozen > 0 || !p.alive) return undefined;   // busy: keep it buffered
  const ab = abilityFor(p, slot === 'charged' && !p.aw && equipOf(p) ? 'normal' : slot), eq = !p.aw && equipOf(p) && ab.slot === 'equip';
  if (ab.mp && p.mana < ab.mp) return reject(p, 'NEED ' + ab.mp + ' MANA');
  if (ab.cat === 'ult') {
    if (!p.aw) return false;
    if (p.aw.used) return reject(p, 'ULTIMATE USED');
    p.aw.used = true;   // once per transformation; it never shortens the timer
  }
  let use = ab;
  if (eq) {
    if (slot === 'charged') use = Object.assign({}, ab, { d: Math.min(CFG.directCap, Math.round(ab.d * 1.5)), cd: ab.cd * 1.3, r: ab.r + 1, cat: 'charged', ch: 1 });
  }
  p.mana -= use.mp || 0;
  p.cd = use.cd / (p.frenzy > 0 ? 1.4 : 1);
  p.atkDur = Math.min(.26, Math.max(.14, use.cd * .5)); p.atkT = p.atkDur; p.atkW = p.weapons[p.wi]; p.flip ^= 1; p.stats.attacks++;
  if (use.g === 'melee' && p.blocking === false) assistFace(p, 22);
  const atk = newAtk(p, use);
  if (use.cat === 'ult') {
    sfx('ult'); floatText(p.x, p.y - 18, use.n, 2); G.stop = Math.max(G.stop || 0, .12); G.shake = Math.max(G.shake, .25);
    if (!p.ai) Input.rumble(400, 1, 1); G.stats.ults++;
  } else if (use.cat === 'magic' || use.cat === 'charged') { if (slot !== 'magic') floatText(p.x, p.y - 16, use.n, 2); if (!p.ai) Input.rumble(90, .4, .5); }
  COMP[use.g](p, use, atk);
  if (eq) { p.uses -= slot === 'charged' ? 2 : 1; if (p.uses <= 0) dropEquip(p, true); }
  return true;
}
function reject(p, msg) { if (!p.ai) { floatText(p.x, p.y - 14, msg, 2); sfx('nomana'); } return false; }
function dropEquip(p, spent) {
  if (p.weapons.length > 1) { const w = p.weapons.pop(); p.wi = 0; p.uses = 0; if (spent && !p.ai) floatText(p.x, p.y - 14, WEAPONS[w].name + ' SPENT', 2); }
}
function giveEquip(p, w) {
  const e = EQUIP[w]; if (!e) return;
  p.weapons[1] = w; p.wi = 1; p.uses = e.uses + (p.useBonus || 0);
}

// ---------- defense ----------
const HOLD_DEF = { block: 1, brace: 1, barrier: 1, mirror: 1 };
function defendPress(p, ctl) { // returns true while a held guard is up
  const def = kitOf(p).def, cost = def.cost;
  const down = ctl.block && p.frozen <= 0 && p.shieldBreak <= 0 && p.shieldE > 0, fresh = down && !p.blockWas;
  p.blockWas = !!ctl.block;
  if (fresh) p.parryW = p.noParry > 0 ? 0 : CFG.perfectWindow;
  if (HOLD_DEF[def.t] || p.stance) { if (!down && p.blocking) p.noParry = .4; return down; }   // a stance turns any kit's guard into a held one
  if (!fresh) return false;
  if (p.shieldE < cost) { reject(p, 'GUARD TOO LOW'); return false; }
  p.shieldE -= cost; p.guardT = CFG.guardDelay; p.noParry = .4; interruptCharge(p);
  if (def.t === 'armor') { p.armor = 2; sfx('block'); }
  else if (def.t === 'bark') { p.bark = 1; sfx('block'); }
  else { // evade: one tile back (or sideways) over safe ground only
    const back = (p.dir + 2) % 4, tries = def.side ? [back, (p.dir + 1) % 4, (p.dir + 3) % 4] : [back];
    if (def.side && (ctl.mx || ctl.my)) { const want = dirTo(0, 0, Math.sign(ctl.mx), Math.sign(ctl.my)); if (want !== p.dir) tries.unshift(want); }
    for (const d of tries) {
      let moved = 0; while (moved < TS && tileAt(Math.floor((p.x + DX[d] * 7) / TS), Math.floor((p.y + DY[d] * 7) / TS)) !== T.PIT) { const ox = p.x, oy = p.y; moveEnt(p, DX[d] * 4, DY[d] * 4, 5); if (Math.abs(p.x - ox) + Math.abs(p.y - oy) < .5) break; moved += 4; }
      if (moved >= 8) break;
    }
    p.dodge = .25; G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .25 }); sfx('swing');
  }
  return false;
}
// called from hurt(): returns the damage that gets through (0 = fully stopped)
function defend(t, dmg, sx, sy, owner, cat) {
  const def = kitOf(t).def, mul = CFG.guardMul[cat] || 1, perfect = t.parryW > 0;
  if (t.armor > 0) { t.armor = 0; sfx('block'); floatText(t.x, t.y - 14, 'ABSORBED', 2); return 0; }
  if (t.bark > 0 && !t.stance) return Math.ceil(dmg * (1 - def.red));
  if (!t.blocking || t.shieldE <= 0) return dmg;
  const st = !!t.stance, hx = sx - t.x, hy = sy - t.y, front = st ? DX[t.dir] * hx + DY[t.dir] * hy > -.35 * Math.hypot(hx, hy) : isFront(t, sx, sy);   // a stance covers a wider arc
  if (def.t !== 'barrier' && !front) return dmg;
  if (def.t === 'mirror' && (cat === 'normal' || cat === 'charged') && owner && Math.hypot(sx - t.x, sy - t.y) < 14) return dmg;  // ward stops projectiles and magic, not blades
  t.shieldE -= def.cost * mul * (perfect ? CFG.perfectMul : 1) * (st ? CFG.stanceCost : 1); t.guardT = CFG.guardDelay;
  sfx(perfect ? 'perfect_block' : 'block'); if (!t.ai) Input.rumble(60, .1, .6);
  G.fx.push({ k: 'spark', x: t.x + DX[t.dir] * 8, y: t.y + DY[t.dir] * 8, t: .15 });
  if (perfect) floatText(t.x, t.y - 14, 'PERFECT', 2);
  if (t.shieldE <= 0) { t.shieldE = 0; t.shieldBreak = 2.2; t.blocking = false; t.frozen = Math.max(t.frozen, .5); interruptCharge(t); sfx('guard_break'); floatText(t.x, t.y - 12, 'GUARD BREAK', 2); dislodgeStone(t, owner); }
  if (st) { if (!HOLD_DEF[def.t]) return Math.ceil(dmg * (1 - CFG.stanceRed)); return def.t === 'brace' ? Math.ceil(dmg * (1 - Math.max(def.red, .92))) : 0; }
  return def.t === 'brace' ? Math.ceil(dmg * (1 - def.red)) : 0;
}

// ---------- Mystic Stones ----------
function stonesInPlay() {
  let n = G.items.filter(i => i.type === 'stone').length + G.drops.filter(d => d.kind === 'stone').length;
  for (const p of G.players) n += p.stones;
  return n;
}
const canStone = () => stonesInPlay() < CFG.stones.max;
function stoneTile(x, y) { // a safe tile a warrior can actually walk to from where the stone came loose
  const pass = (a, b) => !solidT(a, b) && tileAt(a, b) !== T.PIT;
  const R = bfs(x, y, pass, 5), near = [], far = [];
  for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
    const a = x + i, b = y + j; if (a < 1 || b < 1 || a >= MW - 1 || b >= MH - 1) continue;
    const d = R.dist[idx(a, b)]; if (d < 0 || !pass(a, b)) continue;
    if (G.W.traps.some(t => t.x === a && t.y === b)) continue;
    (d >= 2 && d <= 3 ? far : near).push([a, b]);
  }
  if (far.length) return mrand.pick(far);
  if (near.length) return mrand.pick(near);
  const pool = dropPool(false); return pool.length ? mrand.pick(pool) : [x, y];
}
function placeStone(px, py, from) {
  const [x, y] = stoneTile(Math.floor(px / TS), Math.floor(py / TS));
  const it = tileItem('stone', x, y); it.from = from; it.lockT = from ? CFG.stones.ownerLock : 0;
  G.fx.push({ k: 'lob', x0: px, y0: py, x1: it.x, y1: it.y, t: .35, dur: .35 });
  return it;
}
function dislodgeStone(victim, by) {
  if (victim.stones <= 0 || victim.stoneCd > 0 || victim.aw) return;
  victim.stones--; victim.stoneCd = CFG.stones.lossCd; placeStone(victim.x, victim.y, victim);
  sfx('stone_loss'); floatText(victim.x, victim.y - 16, 'STONE LOST', 2); G.stats.stolen++;
}
function takeStone(p, it) {
  if (p.aw || p.stones >= CFG.stones.need) return false;
  if (it && it.from === p && it.lockT > 0) return false;
  p.stones++; G.stats.stones++;
  if (p.stones >= CFG.stones.need) awaken(p);
  else { sfx(p.stones === 2 ? 'stone2' : 'stone'); floatText(p.x, p.y - 14, 'MYSTIC STONE ' + p.stones + '/' + CFG.stones.need, 2); if (p.stones === 2) announce('P' + (p.id + 1) + ' NEEDS ONE MORE STONE!', 2); }
  return true;
}
function awaken(p) {
  p.stones = 0; p.aw = { t: CFG.awaken.time + (p.awPlus || 0), used: false }; p.atkBuf = 0; p.spBuf = 0; cleanse(p);
  p.charge = 0; p.sCharge = 0; p.chLock = true; p.sLock = true;
  announce('P' + (p.id + 1) + ' AWAKENS: ' + kitOf(p).form + '!', 2.8); sfx('awaken'); G.shake = Math.max(G.shake, .3); G.stop = Math.max(G.stop || 0, .15);
  for (let i = 0; i < 3; i++) G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 - i * .08 });
  if (!p.ai) Input.rumble(500, .8, .8); G.stats.awakenings++;
}
function endAwaken(p, quiet) { if (!p.aw) return; p.aw = null; p.atkBuf = 0; p.spBuf = 0; p.charge = 0; p.sCharge = 0; p.chLock = true; p.sLock = true; if (!quiet) { sfx('aw_end'); floatText(p.x, p.y - 14, 'AWAKENING ENDS', 2); } }

// ---------- invincibility ----------
function cleanse(p) { p.poison = 0; p.slow = 0; p.chill = 0; p.frozen = 0; p.root = 0; p.ccRes = 0; if (p.shieldBreak > 0) { p.shieldBreak = 0; p.shieldE = p.shieldMax; } }
// an awakened warrior who meets a pit or a closing gate is set back on safe ground, unharmed
function rescue(p) {
  const ok = (x, y) => x > 0 && y > 0 && x < MW - 1 && y < MH - 1 && !solidT(x, y) && tileAt(x, y) !== T.PIT;
  let x = Math.floor(p.safeX / TS), y = Math.floor(p.safeY / TS);
  if (!ok(x, y)) {
    const cx = tx(p), cy = ty(p); let found = null;
    for (let r = 1; r < 12 && !found; r++) for (let j = -r; j <= r && !found; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) === r && ok(cx + i, cy + j)) { found = [cx + i, cy + j]; break; }
    if (found) [x, y] = found;
  }
  p.x = p.safeX = x * TS + 8; p.y = p.safeY = y * TS + 8; G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .4 });
}

// ---------- per-warrior timers ----------
function combatTimers(p, dt) {
  for (const k of ['dodge', 'armor', 'bark', 'root', 'chill', 'ccRes', 'stoneCd']) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
  if (p.aw) {
    cleanse(p);
    const before = p.aw.t; p.aw.t -= dt;
    if (p.aw.t > 0 && p.aw.t <= CFG.awaken.warn && Math.ceil(before) !== Math.ceil(p.aw.t)) sfx('aw_warn');   // 3, 2, 1
    if (p.aw.t <= 0) endAwaken(p);
  }
}

// ---------- input: tap / hold / release, identical for humans and CPU ----------
function combatInput(p, ctl, canAct, dt) {
  const guard = p.blocking || !canAct;
  for (const [btn, held, charge, lock, buf, lvl, tapSlot, fullSlot] of [['attack', 'attackHeld', 'charge', 'chLock', 'atkBuf', 'atkLvl', 'normal', 'charged'], ['spec', 'spHeld', 'sCharge', 'sLock', 'spBuf', 'spLvl', 'magic', 'cmagic']]) {
    if (ctl[btn]) {
      if (!p[held]) { p[lock] = guard; p[charge] = 0; }
      if (guard) { p[charge] = 0; p[lock] = true; }
      if (!p[lock]) { const need = chargeTime(p, btn), before = p[charge]; p[charge] += dt; if (before < need && p[charge] >= need) { sfx(btn === 'attack' ? 'charge_n_full' : p.aw ? 'ult_charge' : 'charge_s_full'); if (!p.ai) Input.rumble(40, .1, .3); } else if (before < .2 && p[charge] >= .2) sfx(btn === 'attack' ? 'charge_n' : 'charge_s'); }
    } else if (p[held]) {
      if (!p[lock] && canAct) { p[lvl] = p[charge] >= chargeTime(p, btn) ? 1 : 0; p[buf] = .25; }
      p[charge] = 0; p[lock] = false;
    }
    p[held] = ctl[btn];
    if (canAct && !p.blocking && p[buf] > 0) { const r = useAbility(p, p[lvl] ? fullSlot : tapSlot); if (r !== undefined) p[buf] = 0; }
    if (p[buf] > 0) p[buf] -= dt;
  }
}
function interruptCharge(p) { if (p.charge > 0 || p.sCharge > 0) { p.charge = 0; p.sCharge = 0; p.chLock = true; p.sLock = true; } }

// ---------- world update: delayed blasts, fields, mines, summons ----------
function updateCombat(dt) {
  for (let i = G.acts.length - 1; i >= 0; i--) { const a = G.acts[i]; a.t -= dt; if (a.t <= 0) { G.acts.splice(i, 1); a.fn(); } }
  for (let i = G.warns.length - 1; i >= 0; i--) if ((G.warns[i].t -= dt) <= 0) G.warns.splice(i, 1);
  for (let i = G.fields.length - 1; i >= 0; i--) {
    const f = G.fields[i]; f.t -= dt; f.next -= dt;
    if (f.next <= 0) {
      f.next += f.interval;
      for (const e of hostiles(f.own)) {
        if (!f.tiles.some(([x, y]) => overTile(e, x, y))) continue;
        const had = f.done.get(e) || 0, amt = Math.min(f.per, f.budget - had); if (amt <= 0) continue;
        const tick = { n: ++atkSerial, own: f.own, ab: f.ab, d: amt, hit: new Set(), healed: 0 };
        if (strike(tick, e, e.x, e.y)) f.done.set(e, had + amt);
      }
    }
    for (const [x, y] of f.tiles) if (f.fire && tileAt(x, y) === T.BARREL) breakTile(x, y, f.own);
    if (f.t <= 0) G.fields.splice(i, 1);
  }
  for (let i = G.mines.length - 1; i >= 0; i--) {
    const m = G.mines[i]; m.life -= dt; if (m.arm > 0) { m.arm -= dt; continue; }
    const trig = hostiles(m.own).some(e => Math.abs(Math.floor(e.x / TS) - m.tx) + Math.abs(Math.floor(e.y / TS) - m.ty) <= 1);
    if (trig) { G.mines.splice(i, 1); explodeAt(newAtk(m.own, m.ab), m.tx, m.ty, Math.max(1, m.ab.r)); }
    else if (m.life <= 0) G.mines.splice(i, 1);
  }
  for (let i = G.minions.length - 1; i >= 0; i--) if (!updateMinion(G.minions[i], dt)) { const m = G.minions[i]; G.fx.push({ k: 'dust', x: m.x, y: m.y, t: .3 }); G.minions.splice(i, 1); }
  for (const it of G.items) if (it.lockT > 0) it.lockT -= dt;
}
function updateMinion(m, dt) {
  m.life -= dt; m.cd -= dt; m.think -= dt; m.flash = Math.max(0, m.flash - dt);
  if (m.hp <= 0 || m.life <= 0) return false;
  const cx = m.ttx * TS + 8, cy = m.tty * TS + 8, dx = cx - m.x, dy = cy - m.y, dist = Math.hypot(dx, dy), step = 2.8 * TS * dt;
  if (dist > step) { m.x += dx / dist * step; m.y += dy / dist * step; }
  else { m.x = cx; m.y = cy; }
  if (m.cd <= 0) for (const e of hostiles(m.own)) if (Math.abs(e.x - m.x) < 12 + hwOf(e) && Math.abs(e.y - m.y) < 12 + hwOf(e)) {
    if (e.minion) e.hp -= m.dmg; else hurt(e, m.dmg, m.x, m.y, m.own, 'melee', 0, { hp: true, cat: 'normal' });
    m.cd = 1.2; G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .12 }); break;
  }
  if (dist <= step && m.think <= 0) {
    m.think = .2;
    const pass = (a, b) => !solidT(a, b) && tileAt(a, b) !== T.PIT, R = bfs(m.ttx, m.tty, pass, 14);
    let best = null, bd = 99;
    for (const e of hostiles(m.own)) { const a = Math.floor(e.x / TS), b = Math.floor(e.y / TS), d = R.dist[idx(a, b)]; if (d >= 0 && d < bd) { bd = d; best = idx(a, b); } }
    if (best === null) { const o = m.own; if (o.alive && Math.abs(o.x - m.x) + Math.abs(o.y - m.y) > 40) { const d = R.dist[idx(tx(o), ty(o))]; if (d > 0) best = idx(tx(o), ty(o)); } }
    if (best !== null && bd > 0) { let c = best; while (R.par[c] >= 0 && R.par[c] !== idx(m.ttx, m.tty)) c = R.par[c]; m.ttx = c % MW; m.tty = (c / MW) | 0; }
  }
  return true;
}
// swept projectile step (called from updateProjs): never tunnels through thin targets
function stepAbilityProj(q, dt) {
  const n = Math.max(1, Math.ceil((Math.abs(q.vx) + Math.abs(q.vy)) * dt / 4)), atk = q.a, ab = atk.ab;
  for (let i = 0; i < n; i++) {
    const sx = q.vx * dt / n, sy = q.vy * dt / n; q.x += sx; q.y += sy; q.rng -= Math.abs(sx) + Math.abs(sy);
    const x = Math.floor(q.x / TS), y = Math.floor(q.y / TS);
    if (solidT(x, y)) { strikeTile(x, y, ab, q.own); if (ab.rad) explodeAt(atk, Math.floor((q.x - sx) / TS), Math.floor((q.y - sy) / TS), ab.rad); return false; }
    for (const e of hostiles(q.own)) {
      if (atk.hit.has(e) || Math.abs(e.x - q.x) >= hwOf(e) + 3 || Math.abs(e.y - q.y) >= hwOf(e) + 3) continue;
      if (e.isPlayer && !q.reflected && e.blocking && e.parryW > 0 && kitOf(e).def.t === 'mirror' && isFront(e, q.x, q.y)) { // Mirror Ward: one reflection only
        q.reflected = true; q.vx = -q.vx; q.vy = -q.vy; q.own = e; q.a = Object.assign({}, atk, { own: e, hit: new Set() }); e.parryW = 0; sfx('perfect_block'); floatText(e.x, e.y - 14, 'REFLECT!', 2); return true;
      }
      if (ab.rad) { explodeAt(atk, Math.floor(e.x / TS), Math.floor(e.y / TS), ab.rad); return false; }
      strike(atk, e, q.x - q.vx * .1, q.y - q.vy * .1);
      if (ab.chain) { let c = ab.chain; for (const o of hostiles(q.own)) if (c > 0 && !atk.hit.has(o) && Math.hypot(o.x - e.x, o.y - e.y) < 3 * TS && sightClear(tx(e), ty(e), tx(o), ty(o))) { strike(atk, o, e.x, e.y, Math.ceil(atk.d * .6)); G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: o.x, y1: o.y, t: .15 }); c--; } }
      if (--q.pierce <= 0) return false;
    }
    if (q.rng <= 0) { if (ab.rad) explodeAt(atk, x, y, ab.rad); return false; }
  }
  return true;
}

// ---------- CPU warriors: same buttons, same costs, no hidden bonuses ----------
function reachOf(ab) { // {line: tiles straight ahead, around: tiles in any direction}
  switch (ab.g) {
    case 'melee': return { line: ab.r, around: 0 };
    case 'cleave': return { line: ab.r, around: 1 };
    case 'burst': return { line: 0, around: ab.r };
    case 'field': return ab.place ? { line: ab.place, around: 0 } : { line: 0, around: ab.rad };
    case 'dash': return { line: ab.r, around: 0 };
    case 'mines': return { line: 2, around: 2 };
    case 'summon': return { line: 0, around: 8 };
    case 'chain': return { line: 8, around: 0 };
    default: return { line: ab.r, around: ab.dirs === 4 ? 0 : 0, any: ab.dirs === 4 };
  }
}
// pick something that would reach a target dx/dy tiles away; returns {btn, hold, face} or null
function aiChoose(p, t) {
  const dx = Math.floor(t.x / TS) - tx(p), dy = Math.floor(t.y / TS) - ty(p), man = Math.abs(dx) + Math.abs(dy);
  const straight = (dx === 0 || dy === 0) && sightClear(tx(p), ty(p), tx(p) + dx, ty(p) + dy), len = Math.abs(dx + dy);
  const face = dx || dy ? (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)) : p.dir;
  const diag = dx !== 0 && Math.abs(dx) === Math.abs(dy) && sightClear(tx(p), ty(p), tx(p) + dx, ty(p) + dy), doct = diag ? octOf(dx, dy) : face;
  const diagOK = ab => diag && (ab.g === 'proj' || ab.g === 'beam') && ab.dirs !== 4;   // shots and beams can run down a diagonal too
  const reaches = ab => { const r = reachOf(ab); return (straight && len <= Math.max(r.line, man <= 1 ? 1 : 0)) || (diagOK(ab) && Math.abs(dx) <= r.line) || (r.around && man <= r.around && sightClear(tx(p), ty(p), tx(p) + dx, ty(p) + dy)); };
  const opts = [];
  const add = (slot, btn, w) => { const ab = abilityFor(p, slot); if (ab.mp && p.mana < ab.mp) return; if (ab.cat === 'ult' && (!p.aw || p.aw.used)) return; if (ab.g === 'summon' && G.minions.filter(m => m.own === p).length >= ab.max) return; if (reaches(ab)) { const dg = !straight && diagOK(ab); opts.push({ btn, hold: slot === 'normal' || slot === 'magic' ? .03 : chargeTime(p, btn) + .06, w, face: dg ? (dx > 0 ? 1 : 3) : face, aim: dg ? doct : face }); } };
  add('normal', 'attack', 10);
  add('charged', 'attack', man > 1 ? 3 : 1.2);
  add('magic', 'spec', p.mana > 50 ? 5 : 2);
  add('cmagic', 'spec', p.aw ? 40 : (p.mana >= 70 ? 2.5 : .8));
  if (!opts.length) return null;
  let r = Math.random() * opts.reduce((s, o) => s + o.w, 0);
  for (const o of opts) { r -= o.w; if (r <= 0) return o; }
  return opts[0];
}
