'use strict';
// ===== Combat Engine 2.0: one engine for all 16 kits (data in abilities.js) =====
//   A  tap = normal attack,  hold + release = charged attack          (never costs mana)
//   X  tap = magic,          hold + release = charged magic / ULTIMATE while awakened
//   B  class defense         Y interact        L/R swap class attack <-> found equipment

const kitOf = p => KITS[p.cls];
let atkSerial = 0;

// ---------- which ability a button means right now ----------
function equipOf(p) { return p.wi > 0 && p.weapons[p.wi] ? EQUIP[p.weapons[p.wi]] : null; }
// ---------- what Power Runes make of an attack ----------
// Pure: takes an attack from the registry (or a found weapon's charged one) and a rank, returns its own copy with the damage against
// monsters (dm) and rivals (dr), the most it may do (cap), its reach and the class upgrades. Nothing in the registry is ever changed.
const empowered = new Map();
function empower(ab, rank) {
  let row = empowered.get(ab); if (!row) empowered.set(ab, row = []); if (row[rank]) return row[rank];
  const W = CFG.power, o = row[rank] = Object.assign({}, ab, { rank }), awake = AWAKE_OF[ab.slot], half = awake ? .5 : 1, cap = o.cap = W.cap[ab.slot] || W.cap.normal;
  const grow = pct => Math.floor((ab.d * (100 + pct * half * rank) + 50) / 100);   // once, half a point rounds up
  o.dm = grow(W.mon); o.dr = grow(W.pvp);
  const swing = g => g === 'melee' || g === 'cleave', shot = g => g === 'proj' || g === 'beam', round = g => g === 'burst' || g === 'mines' || g === 'chain' || g === 'field';
  if (swing(ab.g)) o.r += (rank >= 2 ? 1 : 0) + (rank >= 5 && ab.cat === 'charged' && !FAST_BLADE[ab.id] ? 1 : 0);
  else if (shot(ab.g)) o.r += W.shot[rank];
  else if (ab.g === 'throw') o.r += (rank >= 2 ? 1 : 0) + (rank >= 5 ? 1 : 0);
  else if (ab.g === 'dash' && rank >= 2) o.tip = 1;          // the blade reaches farther, the warrior does not move farther
  else if (round(ab.g) && rank >= 4) o.arms = 1;
  if (ab.g === 'proj') o.fat = W.fat[rank];
  if (awake) {   // awakening never makes an attack weaker than it was a moment before
    const k = KITS[ab.kit], same = empower(k[awake], rank); o.dm = Math.max(o.dm, same.dm); o.dr = Math.max(o.dr, same.dr);
    if (awake === 'normal') {
      const c = empower(k.charged, rank); o.dm = Math.max(o.dm, c.dm); o.dr = Math.max(o.dr, c.dr);
      if (swing(o.g) && swing(c.g) || shot(o.g) && shot(c.g) || o.g === 'throw' && c.g === 'throw') o.r = Math.max(o.r, c.r);
      if (o.g === 'dash' && c.g === 'dash') { o.tip = Math.max(o.tip || 0, c.tip || 0); if (c.tipM) o.tipM = c.tipM; }
    }
  } else if (ab.kit !== undefined) for (const [at, slots, add] of POWER_UP[ab.kit]) if (rank >= at && slots.includes(ab.slot)) for (const k in add) {
    if (k === 'pierce') o.pierce = (o.pierce || 1) + 1; else if (k === 'arms' && o.arms) o.corners = 1; else o[k] = add[k];   // already has its four tips: fill in beside them
  }
  o.dm = Math.min(cap[0], o.dm); o.dr = Math.min(cap[1], o.dr);
  return o;
}
// the rules from before the runes
function legacyAttack(p, ab, slot) {
  const o = Object.assign({}, ab.slot === 'equip' && slot === 'charged' ? chargedEquip(ab) : ab), blow = o.cat === 'normal' || o.cat === 'charged';
  if (p.power && blow) o.d += p.power * 2;
  if (p.rangeB && (o.g === 'proj' && blow)) o.r += p.rangeB; else if (p.rangeB && o.g === 'melee' && o.r > 1) o.r++;
  return o;
}
function abilityFor(p, slot) { const ab = bareAbility(p, slot); return p.tl ? Legends.shape(p, ab) : ab; }   // learned skills give a warrior attacks of their own
function bareAbility(p, slot) {
  if (!G.runes) return plainAbility(p, slot);
  const e = !p.aw && slot === 'charged' && equipOf(p); return empower(e ? e.big : plainAbility(p, slot), powerOf(p));
}
function plainAbility(p, slot) {
  const k = kitOf(p);
  if (p.aw) return k[{ normal: 'aNormal', charged: 'aCharged', magic: 'aMagic', cmagic: 'ult' }[slot]];
  const e = equipOf(p);
  if (e && (slot === 'normal' || slot === 'charged')) return e.ab;
  return k[slot];
}
function chargeTime(p, btn) {
  const quick = typeof MysticArms !== 'undefined' ? MysticArms.quicken(p) : 1;
  if (btn === 'attack') { if (!p.aw && equipOf(p)) return equipOf(p).mystic !== undefined ? equipOf(p).big.ch : quick; return abilityFor(p, 'charged').ch * (p.rg ? Rare.charge(p) : 1) * quick; }
  return abilityFor(p, 'cmagic').ch * quick;
}

// ---------- targets: monsters, rival warriors, rival summons ----------
function hostiles(own) {
  const out = G.royale ? G.enemies.filter(e => !ours(own, e)) : G.enemies.slice();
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
// a line may brush the corner of a wall by a hair (3 px) without being stopped by it
const grazes = (x, y, ux, uy) => !solidT(Math.floor((x - uy * 3) / TS), Math.floor((y + ux * 3) / TS)) || !solidT(Math.floor((x + uy * 3) / TS), Math.floor((y - ux * 3) / TS));
// would a shot fly from here to there? In pixels, at the exact angle
function rayClear(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d; let a = Math.floor(x0 / TS), b = Math.floor(y0 / TS);
  for (let i = 3; i < d; i += 3) { const X = x0 + ux * i, Y = y0 + uy * i, u = Math.floor(X / TS), v = Math.floor(Y / TS); if (u === a && v === b) continue; if (solidT(u, v)) { if (!grazes(X, Y, ux, uy)) return false; continue; } if (u !== a && v !== b && solidT(u, b) && solidT(a, v)) return false; a = u; b = v; }
  return true;
}
const BREAKABLE = t => t === T.CRATE || t === T.BARREL || t === T.CRACK;
function strikeTile(x, y, ab, own) { // architecture: crates/barrels break from any attack, cracked masonry needs a heavy one
  const t = tileAt(x, y);
  if (t === T.CRATE || t === T.BARREL || t === T.CRACK && (ab.brk || 1) * (ab.sd || 1) >= 2) { breakTile(x, y, own); if (own && own.tl) Legends.broke(own, ab, x, y); }
}

// ---------- one activation hits each target at most once ----------
function newAtk(p, ab) {
  const d = Math.min(capFor(ab.slot), ab.d);
  return { n: ++atkSerial, own: p, ab, d, dm: ab.dm === undefined ? d : ab.dm, dr: ab.dr === undefined ? d : ab.dr, mul: p.dmgMul || 1, dir: aimOf(p), hit: new Set(), healed: 0 };
}
const damageTo = (atk, e) => e.isPlayer || e.minion ? atk.dr : atk.dm;
// what follows from a hit is part of the same attack: it spares everyone hit already and never sets off anything itself
const PLAIN = { arc: 0, ric: 0, chips: 0, thorns: 0, blade: 0, echo: 0, chain: 0, rad: 0, arms: 0, fwd: 0, side: 0, kb: 0, kbM: 0, aside: 0, st: null, drain: 0, big: 0, home: 0 };
const childAtk = (atk, part, more) => Object.assign({}, atk, { ab: Object.assign({}, atk.ab, PLAIN, more), dm: Math.max(1, Math.floor(atk.dm * part + .5)), dr: Math.max(1, Math.floor(atk.dr * part + .5)) });
const ordinary = e => !e.isPlayer && !e.minion && !e.boss && !e.guardian && !e.portal && !(e.sz >= 2);
// the nearest monster this attack has not touched yet, in plain sight of a spot
function nextMonster(atk, from, reach) {
  let best = null, bd = reach * TS; for (const o of G.enemies) { const d = Math.hypot(o.x - from.x, o.y - from.y); if (o !== from && o.hp > 0 && !atk.hit.has(o) && !ours(atk.own, o) && d < bd && sightClear(tx(from), ty(from), tx(o), ty(o))) { bd = d; best = o; } }
  return best;
}
// a skeleton's shield takes one blow as heavy as an ordinary monster's (12) and breaks
function hitMinion(m, d) { if (m.guard > 0) { d = Math.max(0, d - m.guard); m.guard = 0; G.fx.push({ k: 'spark', x: m.x, y: m.y, t: .15 }); sfx('block'); } m.hp -= d; m.flash = .15; }
function strike(atk, e, sx, sy, amount) {
  const own = atk.own, ab = atk.ab;
  if (e === own || atk.hit.has(e)) return false;
  atk.hit.add(e);
  let d = amount === undefined ? damageTo(atk, e) : amount, left = atk.left;
  const hard = !!(atk.U && atk.U.hard), hpWas = e.hp;
  if (atk.U) { left = ultLeft(atk.U, e); if (hard && (e.altar || e.portal)) left = Math.min(left, 110 - (atk.U.out.get(e) || 0)); if (left <= 0) return false; d = Math.min(d, left); }   // a Mystic Weapon takes an altar or a portal only so far   // an Ultimate's many blows share one allowance
  const charged = ab.cat === 'charged', base = charged ? ab.pay || CHARGE.weapon : ab.slot === 'cmagic' && ab.pay || 1;   // and each Power Rune makes a charge count for a little more
  const pay = atk.U || !charged && base === 1 ? 1 : e.isPlayer ? (charged ? CHARGE.rival : 1) : base > 1 ? base * (1 + CHARGE.rank * powerOf(own)) : 1; if (pay !== 1) d = Math.round(d * pay);
  if (e.minion) { hitMinion(e, d); G.fx.push({ k: 'hit', x: e.x, y: e.y, t: .18 }); return true; }
  const wasAlive = e.isPlayer ? e.alive : true, st = ab.st || {}, k = (own && G.legend && (left === undefined || atk.full) ? Legends.power(own, atk, e) : 1) + (own && own.rg ? Rare.power(own, atk, e) : 0); if (k > 1 && atk.full && left !== undefined) left = Math.round(left * k); if (k > 1 && !ab.cap) d = Math.round(d * k);
  const ok = hurt(e, d, sx, sy, own, ab.fire ? 'fire' : ab.kind || ((ab.brk || 1) >= 2 ? 'heavy' : 'melee'), 0, ab.cap ? { hp: true, cat: ab.cat, ab, mul: (atk.mul || 1) * k, cap: left === undefined ? Math.round(ab.cap[e.isPlayer ? 1 : 0] * k * pay) : left, many: !!atk.U, hard: hard ? left : undefined } : { hp: true, cat: ab.cat, ab });
  if (!ok) return false;
  G.lastHit = { dmg: d, id: ab.id, t: G.time }; if (own && own.tl && !hard) Legends.landed(own, atk, e); if (own && own.rg && !hard) Rare.main(own, atk, e);
  if (atk.U) atk.U.out.set(e, (atk.U.out.get(e) || 0) + (hard ? Math.max(1, Math.min(left, hpWas - Math.max(0, e.hp))) : Math.min(left, Math.max(1, Math.round(d * (atk.mul || 1))))));
  if (ab.rank >= 3 && ab.kit !== undefined && !atk.U) G.fx.push({ k: 'el', x: e.x, y: e.y, c: ab.kit, r: ab.rank, t: .35, d: .35 });   // its element, from rank 3
  if ((typeof DISP === 'undefined' || DISP.dnum !== 0) && d >= 1) G.fx.push({ k: 'text', x: e.x + (Math.random() - .5) * 8, y: e.y - 16, str: String(Math.round(d)), col: 2, t: .7 });   // damage numbers
  const dead = e.isPlayer ? (wasAlive && !e.alive) : G.enemies.indexOf(e) < 0;
  if (!dead) { applyStatus(e, st); const kb = (ab.kb || 0) + (ab.kbM && ordinary(e) ? ab.kbM : 0); if (kb) knockback(e, sx, sy, kb); if (own && own.rg && ab.cat === 'charged') Rare.charged(own, e, sx, sy); if (ab.aside && ordinary(e)) knockAside(atk, e); }
  else if (ab.drain && atk.healed < ab.drain && own.alive) { const h = Math.min(ab.drain - atk.healed, 10); atk.healed += h; own.hp = Math.min(own.maxhp, own.hp + h); floatText(own.x, own.y - 14, '+' + h, 2); }
  if (e.isPlayer && e.alive && (ab.cat === 'charged' || ab.cat === 'magic' && ab.ch)) dislodgeStone(e, own);
  if (ab.blade && e.dir >= 0 && e.dir < 4 && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) < 0) { // struck from behind: a spectral blade flies on to one more monster
    const o = nextMonster(atk, e, 4); if (o) { G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: o.x, y1: o.y, t: .15 }, { k: 'slash', x: o.x - DX[atk.dir] * 12, y: o.y - DY[atk.dir] * 12, d: atk.dir, t: .2, dur: .2, w: 'dagger', flip: 1, pw: 0, len: 1, cls: -1 }); strike(childAtk(atk, .5), o, e.x, e.y); }
  }
  return true;
}
function applyStatus(e, st, src) {
  if (!st) return;
  const hard = st.freeze || st.stun || st.root;
  if (e.isPlayer && e.aw) return;
  if (e.isPlayer) {
    if (e.res) { const k = 1 - e.res; st = Object.assign({}, st); for (const w of ['freeze', 'stun', 'root', 'chill', 'curse']) if (st[w]) st[w] *= k; }   // worn against ice, roots and curses
    if (st.root && e.rg && !(e.ccRes > 0) && Rare.rooted(e, src, Math.min(1, st.root))) { st = Object.assign({}, st, { root: 0 }); if (!st.freeze && !st.stun) { if (st.chill) e.chill = Math.max(e.chill, st.chill); return; } }
    if (hard && !(e.ccRes > 0)) {
      if (st.freeze) e.frozen = Math.max(e.frozen, Math.min(1, st.freeze) * (e.rg ? Rare.frost(e, src) : 1));
      if (st.stun) e.frozen = Math.max(e.frozen, Math.min(.5, st.stun));
      if (st.root) e.root = Math.max(e.root, Math.min(1, st.root));
      e.ccRes = Math.max(e.frozen, e.root) + CFG.ccResist; interruptCharge(e);
    }
    if (st.chill) e.chill = Math.max(e.chill, st.chill);
    if (st.curse) e.chill = Math.max(e.chill, Math.min(3, st.curse) * (e.rg ? Rare.curse(e) : 1));
  } else {
    if (st.freeze && !e.b.freezeImm) e.frz = Math.max(e.frz, st.freeze);
    if (st.stun) e.stun = Math.max(e.stun || 0, st.stun);
    if (st.root) e.root = Math.max(e.root || 0, st.root);
    if ((st.chill || st.curse) && !e.b.slowImm) e.chill = Math.max(e.chill || 0, st.chill || st.curse);
  }
}
function knockAside(atk, e) {   // out of the way of the shot, to whichever side is open
  const lx = -DY[atk.dir], ly = DX[atk.dir], x = Math.floor(e.x / TS), y = Math.floor(e.y / TS), hx = Math.abs(lx) + .01 < Math.abs(ly) ? 0 : Math.sign(lx), hy = hx ? 0 : Math.sign(ly), s = !solidT(x + hx, y + hy) ? 1 : !solidT(x - hx, y - hy) ? -1 : 0;
  if (s) knockback(e, e.x - hx * s * 8, e.y - hy * s * 8, 1);
}
function knockback(e, sx, sy, tiles) {
  const dx = e.x - sx, dy = e.y - sy, hx = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0, hy = hx ? 0 : Math.sign(dy);
  if (e.rare) return;
  if (!e.isPlayer && e.lv && Smart.sturdy(e)) return;
  if (e.isPlayer) {
    if (e.aw || e.stance || (e.blocking && defOf(e).noKb)) return;
    const ox = e.x, oy = e.y;
    for (let i = 0, n = Math.ceil(Legends.push(e, tiles * 4) * (e.rg && typeof Echoes !== 'undefined' && Echoes.firm(e) ? .5 : 1)); i < n; i++) moveEnt(e, hx * 4, hy * 4, 5);   // may shove a warrior onto a trap or into a pit
    if (e.rg && (e.x !== ox || e.y !== oy)) Rare.shoved(e);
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
// a blow at any angle: every tile whose middle lies in a strip along it (three tiles broad when wide), measured from where the warrior really stands.
// Straight ahead and on the diagonals it covers just what the grid versions do
function bladeTiles(p, len, wide, d) {
  const cx = tx(p), cy = ty(p), ux = DX[d] * DSP[d], uy = DY[d] * DSP[d], R = Math.ceil(len) + 1, lim = len + .5 - .1 * Math.min(Math.abs(DX[d]), Math.abs(DY[d])), out = [], wall = [];
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    if (!i && !j) continue; const qx = cx + i + .5 - p.x / TS, qy = cy + j + .5 - p.y / TS, along = qx * ux + qy * uy, side = Math.abs(qx * uy - qy * ux);
    if (along < (wide ? -.2 : .3) || along * DSP[d] > lim || side > (wide ? 1.05 : .72) || !sightClear(cx, cy, cx + i, cy + j)) continue;
    (solidT(cx + i, cy + j) ? wall : out).push([cx + i, cy + j, along]);
  }
  const by = (a, b) => a[2] - b[2], cut = q => [q[0], q[1]]; return { tiles: [[cx, cy]].concat(out.sort(by).map(cut)), wall: wall.sort(by).map(cut) };
}
function frontTiles(p, len, wide, d0) {
  const d = d0 === undefined ? aimOf(p) : d0; if (d >= 8) return bladeTiles(p, len, wide, d); if (d >= 4) return diagTiles(tx(p), ty(p), len, d);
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
// the tiles beyond a swing of this length: what a swing one tile longer would add
function beyondTiles(p, len, wide) { const seen = new Set(frontTiles(p, len, wide).tiles.map(([x, y]) => idx(x, y))); return frontTiles(p, len + 1, wide).tiles.filter(([x, y]) => !seen.has(idx(x, y))); }
// the two tiles just outside the far edge of a wide swing; a wall beside the blade stops them
function shoulderTiles(p, len) {
  const d = aimOf(p), x = tx(p), y = ty(p), ax = DX[d], ay = DY[d], T0 = [x + ax * len, y + ay * len];
  if (d >= 8) { const near = frontTiles(p, len, true).tiles, has = (a, b) => near.some(q => q[0] === a && q[1] === b), k = DSP[d], e = [Math.round(x + ax * len), Math.round(y + ay * len)]; if (!has(e[0], e[1])) return []; return [1, -1].map(s => [Math.round(e[0] - ay * k * 2 * s), Math.round(e[1] + ax * k * 2 * s)]).filter(([a, b]) => !solidT(a, b) && !has(a, b) && sightClear(e[0], e[1], a, b)); }
  if (!frontTiles(p, len, true).tiles.some(([a, b]) => a === T0[0] && b === T0[1])) return [];
  const pairs = d >= 4 ? [[[T0[0], T0[1] - ay], [T0[0], T0[1] - 2 * ay]], [[T0[0] - ax, T0[1]], [T0[0] - 2 * ax, T0[1]]]] : [1, -1].map(s => [[T0[0] - ay * s, T0[1] + ax * s], [T0[0] - 2 * ay * s, T0[1] + 2 * ax * s]]);
  return pairs.filter(([a, b]) => !solidT(a[0], a[1]) && !solidT(b[0], b[1])).map(q => q[1]);
}
// the tiles to the left and right of where a warrior stands
function flankTiles(p) { const d = aimOf(p), x = tx(p), y = ty(p), out = []; for (const s of [1, -1]) { const lx = Math.round(-DY[d] * s), ly = Math.round(DX[d] * s); if (!solidT(x + lx, y + ly) && !(lx && ly && solidT(x + lx, y) && solidT(x, y + ly))) out.push([x + lx, y + ly]); } return out; }
// a round blast with the tips its rank or class adds: all four ways, onwards or to both sides
function blastTiles(ab, x, y, rad, dir, walls) {
  dir = near8(dir || 0); const out = areaTiles(x, y, rad, walls), ways = [];
  if (ab.arms) for (let d = 0; d < 4; d++) ways.push([DX[d], DY[d]]);
  if (ab.fwd) ways.push([DX[dir], DY[dir]]); if (ab.side) ways.push([-DY[dir], DX[dir]], [DY[dir], -DX[dir]]);
  const add = (a, b) => { if (!out.some(q => q[0] === a && q[1] === b)) out.push([a, b]); };
  for (const [dx, dy] of ways) {
    let i = 1, stop = null; for (; i <= rad + 1; i++) { const a = x + dx * i, b = y + dy * i; if (solidT(a, b)) { stop = [a, b]; break; } if (dx && dy && solidT(a - dx, b) && solidT(a, b - dy)) break; }
    if (i > rad + 1) add(x + dx * (rad + 1), y + dy * (rad + 1)); else if (i === rad + 1 && stop && walls) walls.push(stop);
    if (ab.corners && i > rad) { const a = x + dx * rad - dy, b = y + dy * rad + dx; if (!solidT(a, b)) add(a, b); }
  }
  return out;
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
function hitArea(atk, tiles, sx, sy, monsters) {
  for (const e of monsters ? G.enemies.filter(e => !ours(atk.own, e)) : hostiles(atk.own)) if (tiles.some(([x, y]) => overTile(e, x, y))) strike(atk, e, sx, sy);
}
// where a line at this angle starts, in tiles: the exact spot the warrior stands on, or the middle of the tile for the eight grid directions
const fromOf = (p, d) => d >= 8 ? [(p.x - 8) / TS, (p.y - 8) / TS] : [tx(p), ty(p)];
// every tile a line at any angle runs through, in order. spine: one tile for each step of the way
function rayTiles(x, y, d, len) {
  const ax = DX[d], ay = DY[d], ux = ax * DSP[d], uy = ay * DSP[d], tiles = [], spine = []; let wall = null, u = Math.floor(x + .5), v = Math.floor(y + .5);
  for (let i = 1, n = len * 8 + 4; i <= n; i++) {
    const X = x + .5 + ax * i / 8, Y = y + .5 + ay * i / 8, a = Math.floor(X), b = Math.floor(Y);
    if (a !== u || b !== v) {
      if (solidT(a, b)) { if (!grazes(X * TS, Y * TS, ux, uy)) { wall = [a, b]; break; } }
      else if (a !== u && b !== v && solidT(a, v) && solidT(u, b)) { wall = [a, v]; break; }
      else { u = a; v = b; tiles.push([a, b]); }
    }
    if (i % 8 === 0 && tiles.length && spine[spine.length - 1] !== tiles[tiles.length - 1]) spine.push(tiles[tiles.length - 1]);
  }
  return { tiles, wall, spine };
}
function lineTiles(x, y, d, len) {
  if (d >= 8) return rayTiles(x, y, d, len);
  const tiles = []; let wall = null;
  for (let i = 1; i <= len; i++) {
    const a = x + DX[d] * i, b = y + DY[d] * i;
    if (solidT(a, b)) { wall = [a, b]; break; }
    if (d >= 4 && solidT(a - DX[d], b) && solidT(a, b - DY[d])) { wall = [a - DX[d], b]; break; }   // a diagonal never slips between two wall corners
    tiles.push([a, b]);
  }
  return { tiles, wall, spine: tiles };
}
const dirsOf = (p, ab) => { const d = aimOf(p); return ab.dirs !== 4 ? [d] : d < 4 ? [0, 1, 2, 3] : [d, turnDir(d, 90), turnDir(d, 180), turnDir(d, 270)]; };   // four ways: one of them at the target
function laneStarts(p, ab, d) { // parallel lanes: only lanes that are not walled off from the caster
  const [x, y] = fromOf(p, d); if ((ab.lanes || 1) === 1) return [[x, y]];
  const k = d >= 8 ? DSP[d] : 1, lx = -DY[d] * k, ly = DX[d] * k; return [[x, y]].concat([-1, 1].filter(s => !solidT(Math.floor(x + lx * s + .5), Math.floor(y + ly * s + .5))).map(s => [x + lx * s, y + ly * s]));
}

// ---------- components ----------
function shootAbility(p, atk, ab, d, lx, ly) {
  const spd = ab.spd * TS * DSP[d];
  G.projs.push({ x: lx * TS + 8 + DX[d] * 6 * DSP[d], y: ly * TS + 8 + DY[d] * 6 * DSP[d], vx: DX[d] * spd, vy: DY[d] * spd, a: atk, own: p, team: 'p', kind: ab.kind,
    rng: ab.r * TS, eu: atk.U ? 0 : 1, pw: ab.rank || 0, fat: ab.fat || 0, cls: ab.kit === undefined ? -1 : ab.kit, pierce: ab.pierce || 1, big: ab.big, home: ab.home, sx: p.x, sy: p.y });
}
function explodeAt(atk, x, y, rad, dir) {
  const walls = [], tiles = blastTiles(atk.ab, x, y, rad, dir === undefined ? atk.dir : dir, walls);
  for (const [a, b] of tiles) G.fx.push({ k: 'boom', x: a * TS + 8, y: b * TS + 8, t: .3 });
  for (const [a, b] of walls) strikeTile(a, b, atk.ab, atk.own);
  hitArea(atk, tiles, x * TS + 8, y * TS + 8); sfx('boom'); G.shake = Math.max(G.shake, .12);
  if (isLegend(atk.ab)) legend(atk, x, y, dir === undefined ? atk.dir : dir);
}
function addField(p, ab, tiles, total, dur, st, atk) {   // with atk: a field of its own, as strong as its caster was. Without: what a fire leaves behind, the same at every rank
  const interval = .5, ticks = Math.max(1, Math.round(dur / interval));
  G.fields.push({ own: p, n: atk ? atk.n : 0, ab: Object.assign({}, ab, { st, kb: 0 }), tiles, t: dur, next: ab.g === 'field' ? .35 : .5, interval, ticks, dm: atk ? atk.dm : total, dr: atk ? atk.dr : total, mul: atk && ab.cap ? atk.mul : 0, out: new Map(), done: new Map(), fire: !!ab.fire });
}
const COMP = {
  melee(p, ab, atk) {
    const r = ab.r, f = frontTiles(p, r, false);
    for (const [x, y] of f.wall) strikeTile(x, y, ab, p);
    for (const [x, y] of f.tiles) strikeTile(x, y, ab, p);
    if (ab.rock) for (const [x, y] of f.tiles.slice(1)) for (const s of [1, -1]) strikeTile(Math.round(x - DY[aimOf(p)] * s), Math.round(y + DX[aimOf(p)] * s), ab, p);
    hitArea(atk, f.tiles, p.x, p.y);
    swingFx(p, p.weapons[p.wi], p.atkDur, r); if (r > 1) G.fx.push({ k: 'zone', tiles: f.tiles.slice(1), t: .12 }); lunge(p, 2); sfx('swing');
  },
  cleave(p, ab, atk) {
    const f = frontTiles(p, ab.r, true);
    if (ab.layer) { const d = near8(aimOf(p)); for (const [x, y] of f.wall) if (BREAKABLE(tileAt(x, y)) && BREAKABLE(tileAt(x + DX[d], y + DY[d]))) strikeTile(x + DX[d], y + DY[d], ab, p); }
    for (const [x, y] of f.wall) strikeTile(x, y, ab, p);
    const past = ab.front ? beyondTiles(p, ab.r, true) : ab.dark ? beyondTiles(p, ab.r, false).slice(-1) : null; if (ab.shoulder) f.tiles.push(...shoulderTiles(p, ab.r));
    hitArea(atk, f.tiles, p.x, p.y); if (past && past.length) { hitArea(atk, past, p.x, p.y, true); G.fx.push({ k: 'zone', tiles: past, t: .3 }); }
    swingFx(p, p.weapons[p.wi], p.atkDur, ab.r, 1); G.fx.push({ k: 'zone', tiles: f.tiles.slice(1), t: .15 }); lunge(p, 1); sfx('swing');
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
    if (ab.ghost) for (const d of dirsOf(p, ab)) G.fx.push({ k: 'ghost', x: p.x, y: p.y, d, len: lineTiles(...fromOf(p, d), d, ab.r).spine.length, own: p, t: .45, dur: .45 });
    if (ab.burnTiles) addField(p, ab, all, ab.burnD, ab.burnTiles);
    sfx(ab.fire ? 'fireball' : 'lightning'); G.shake = Math.max(G.shake, .1);
  },
  burst(p, ab, atk) {
    const walls = [], tiles = blastTiles(ab, tx(p), ty(p), ab.r, atk.dir, walls);
    for (const [x, y] of walls) strikeTile(x, y, ab, p);
    hitArea(atk, tiles, p.x, p.y);
    if (ab.r === 1) for (const e of hostiles(p)) if (Math.hypot(e.x - p.x, e.y - p.y) < TS + 2 && sightClear(tx(p), ty(p), tx(e), ty(e))) strike(atk, e, p.x, p.y);   // whoever stands shoulder to shoulder with you is hit, corners too
    G.fx.push({ k: 'zone', tiles, t: .25 }, { k: 'ring', x: p.x, y: p.y, t: .35 }); sfx(ab.st && ab.st.freeze ? 'ice' : 'boom'); G.shake = Math.max(G.shake, .12);
    if (ab.heal) { p.hp = Math.min(p.maxhp, p.hp + ab.heal); floatText(p.x, p.y - 14, '+' + ab.heal, 2); sfx('heart'); }
  },
  throw(p, ab, atk) {
    const L = lineTiles(...fromOf(p, aimOf(p)), aimOf(p), ab.r), end = L.tiles.length ? L.tiles[L.tiles.length - 1] : [tx(p), ty(p)];
    let spot = end; for (const [x, y] of L.tiles) if (hostiles(p).some(e => overTile(e, x, y))) { spot = [x, y]; break; }
    G.fx.push({ k: 'lob', x0: p.x, y0: p.y, x1: spot[0] * TS + 8, y1: spot[1] * TS + 8, t: .3, dur: .3 }); sfx('swing');
    G.warns.push({ tiles: blastTiles(ab, spot[0], spot[1], ab.rad, atk.dir), t: .3 });
    G.acts.push({ t: .3, fn: () => { if (L.wall && spot === end) strikeTile(L.wall[0], L.wall[1], ab, p); explodeAt(atk, spot[0], spot[1], ab.rad); } });
  },
  field(p, ab, atk) {
    let x = tx(p), y = ty(p);
    if (ab.place) { const L = lineTiles(...fromOf(p, aimOf(p)), aimOf(p), ab.place); let pick = L.tiles.find(([a, b]) => hostiles(p).some(e => overTile(e, a, b))) || L.tiles[L.tiles.length - 1]; if (pick) { x = pick[0]; y = pick[1]; } }
    const tiles = blastTiles(ab, x, y, ab.rad, atk.dir);
    G.warns.push({ tiles, t: .35 }); addField(p, ab, tiles, atk.d, ab.dur, ab.st, atk);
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
    const land = frontTiles(p, 1 + (ab.tip || 0), false).tiles, more = ab.flank ? flankTiles(p) : []; hitArea(atk, land.concat(more), p.x - fx * 8, p.y - fy * 8);
    if (ab.tipM) { const far = frontTiles(p, 1 + ab.tipM, false).tiles; hitArea(atk, far, p.x - fx * 8, p.y - fy * 8, true); more.push(...far.slice(2)); } else if (ab.tip) more.push(...land.slice(2));
    if (more.length) G.fx.push({ k: 'zone', tiles: more, t: .15 }); swingFx(p, p.weapons[p.wi], p.atkDur, 1 + Math.max(ab.tip || 0, ab.tipM || 0));
    p.safeX = tx(p) * TS + 8; p.safeY = ty(p) * TS + 8;
  },
  mines(p, ab, atk) {
    const x = tx(p), y = ty(p), d = aimOf(p), spots = [];
    const free = (a, b) => !solidT(a, b) && tileAt(a, b) !== T.PIT && !G.mines.some(m => m.tx === a && m.ty === b) && !spots.some(s => s[0] === a && s[1] === b);
    const L = lineTiles(...fromOf(p, d), d, ab.count), sx = Math.round(DY[d]), sy = Math.round(DX[d]);
    for (const [a, b] of L.spine.concat([[x + sx, y + sy], [x - sx, y - sy], [x, y]])) { if (spots.length >= ab.count) break; if (free(a, b)) spots.push([a, b]); }
    for (const [a, b] of spots) {
      const mine = G.mines.filter(m => m.own === p); if (mine.length >= ab.max) G.mines.splice(G.mines.indexOf(mine[0]), 1);
      G.mines.push({ tx: a, ty: b, own: p, ab, a: Object.assign({}, atk, { hit: new Set() }), arm: .75, life: 8 });
    }
    sfx('menu');
  },
  chain(p, ab, atk) { // linked explosion sites marching ahead, each warned before it goes off
    const L = lineTiles(...fromOf(p, aimOf(p)), aimOf(p), ab.r), sites = [];
    for (let i = 1; i < L.spine.length && sites.length < ab.count; i += 2) sites.push(L.spine[i]);
    if (!sites.length) sites.push(L.tiles[0] || [tx(p), ty(p)]);
    sites.forEach(([x, y], i) => { const t = .45 + i * .2; G.warns.push({ tiles: blastTiles(ab, x, y, ab.rad, atk.dir), t }); G.acts.push({ t, fn: () => explodeAt(atk, x, y, ab.rad) }); });
  },
  summon(p, ab, atk) {
    const spots = areaTiles(tx(p), ty(p), 2).filter(([a, b]) => tileAt(a, b) !== T.PIT && (a !== tx(p) || b !== ty(p)));
    for (let i = 0; i < ab.count; i++) {
      const mine = G.minions.filter(m => m.own === p); if (mine.length >= ab.max) G.minions.splice(G.minions.indexOf(mine[0]), 1);
      const s = spots.length ? spots[(i * 3) % spots.length] : [tx(p), ty(p)], x = s[0] * TS + 8, y = s[1] * TS + 8;
      G.minions.push({ minion: true, own: p, x, y, ttx: s[0], tty: s[1], hp: 20, dmg: ab.d, dm: atk.dm, dr: atk.dr, mul: atk.mul, cap: ab.cap, pw: ab.rank || 0, guard: ab.guard ? 12 : 0, life: ab.life, cd: .5, think: 0, flash: 0, hw: 5, path: null });
      G.fx.push({ k: 'dust', x, y, t: .4 });
    }
    sfx('summon');
  }
};

// ---------- execute one ability: resources are spent only here ----------
function useAbility(p, slot) {
  if (p.cd > 0 || p.frozen > 0 || !p.alive) return undefined;   // busy: keep it buffered
  if ((slot === 'normal' || slot === 'charged') && typeof MysticArms !== 'undefined' && MysticArms.inHand(p)) return MysticArms.use(p, slot);
  const ab = abilityFor(p, slot), eq = !p.aw && equipOf(p) && ab.slot === 'equip', relic = eq && equipOf(p).rare;
  const toll = ab.mp && p.rg ? Rare.tax(p, ab) : 0; if (ab.mp && p.mana < ab.mp + toll) return reject(p, 'NEED ' + (ab.mp + toll) + ' MANA');
  if (ab.cat === 'ult') {
    if (!p.aw) return false;
    if (p.aw.used) return reject(p, 'ULTIMATE USED');
    p.aw.used = true;   // once per transformation; it never shortens the timer
  }
  if (unseen(p)) { p.gd = null; if (p.tl) Legends.unveiled(p); floatText(p.x, p.y - 14, 'SEEN', 2); }   // striking gives you away
  if (p.ai) { const a = lockOf(p).at; lockOf(p).at = null; if (a && standing(a.e)) setAim(p, turnDir(dirTo360(a.e.x - p.x, a.e.y - p.y), a.off || 0)); }
  else if (lockOn(p)) takeAim(p, lockReach(p, [slot]));   // at the very moment of the blow, also when the button was only tapped
  let use = G.runes ? ab : legacyAttack(p, ab, slot);
  p.mana -= (use.mp || 0) + toll;
  p.cd = use.cd / (p.frenzy > 0 ? 1.4 : 1); if (G.legend) p.cd *= Legends.pace(p, use); if (p.rg) p.cd *= Rare.pace(p, eq ? 'equip' : slot);
  p.atkDur = Math.min(.26, Math.max(.14, use.cd * .5)); p.atkT = p.atkDur; p.atkW = p.weapons[p.wi]; p.flip ^= 1; p.stats.attacks++;
  if (use.g === 'melee' && p.blocking === false) assistFace(p, 22);
  const atk = newAtk(p, use);
  if (use.cat === 'ult' && G.runes) { castUlt(p, use, atk); return true; }
  if (use.cat === 'ult') {
    sfx('ult'); floatText(p.x, p.y - 18, use.n, 2); G.stop = Math.max(G.stop || 0, .12); G.shake = Math.max(G.shake, .25);
    if (!p.ai) Input.rumble(400, 1, 1); G.stats.ults++;
  } else if (use.cat === 'magic' || use.cat === 'charged') { if (slot !== 'magic') floatText(p.x, p.y - 16, use.n, 2); if (!p.ai) Input.rumble(90, .4, .5); }
  COMP[use.g](p, use, atk);
  if (p.tl) Legends.swung(p, slot, use, atk);
  if (isLegend(use) && use.g !== 'proj' && use.g !== 'throw') { const [a, b] = legendSpot(p, use); legend(atk, a, b, atk.dir); }
  if (eq) { p.uses -= slot === 'charged' && !relic ? 2 : 1; if (p.uses <= 0) dropEquip(p, true); }
  return true;
}
function reject(p, msg) { if (!p.ai) { floatText(p.x, p.y - 14, msg, 2); sfx('nomana'); } return false; }
function dropEquip(p, spent) {
  if (p.weapons.length > 1) { const w = p.weapons.pop(); p.wi = 0; p.uses = 0; if (spent && !p.ai) floatText(p.x, p.y - 14, WEAPONS[w].name + ' SPENT', 2); }
}
function giveEquip(p, w) {
  const e = EQUIP[w]; if (!e || typeof MysticArms !== 'undefined' && MysticArms.held(p)) return;   // a Mystic Weapon is never pushed out of the hand by an ordinary one
  p.weapons[1] = w; p.wi = 1; p.uses = e.uses + (p.useBonus || 0);
}

// ---------- defense ----------
const HOLD_DEF = { block: 1, brace: 1, barrier: 1, mirror: 1 };
function defendPress(p, ctl, dt) { // returns true while a held guard is up
  if (G.runes) return guardPress(p, ctl, dt);
  const def = kitOf(p).def, cost = def.cost;
  const down = ctl.block && p.frozen <= 0 && p.shieldBreak <= 0 && p.shieldE > 0, fresh = down && !p.blockWas;
  p.blockWas = !!ctl.block;
  if (fresh) p.parryW = p.noParry > 0 ? 0 : CFG.perfectWindow;
  if (HOLD_DEF[def.t] || p.stance) { if (!down && p.blocking) { p.noParry = .4; if (p.tl) Legends.release(p); } return down; }   // a stance turns any kit's guard into a held one
  if (!fresh) return false;
  if (p.shieldE < cost) { reject(p, 'GUARD TOO LOW'); return false; }
  p.shieldE -= cost; p.guardT = CFG.guardDelay; p.noParry = .4; interruptCharge(p);
  if (def.t === 'armor') { p.armor = 2; sfx('block'); }
  else if (def.t === 'bark') { p.bark = 1; sfx('block'); }
  else { // evade: one tile back (or sideways) over safe ground only
    const ad = aimOf(p), back = turnDir(ad, 180), tries = def.side ? [back, turnDir(ad, 90), turnDir(ad, 270)] : [back];
    if (def.side && (ctl.mx || ctl.my)) { const want = stickDir(ctl.mx, ctl.my); if (want !== ad) tries.unshift(want); }
    for (const d of tries) if (slide(p, d, 1) >= 8) break;
    p.dodge = .25; G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .25 }); sfx('swing');
  }
  return false;
}
// called from hurt(): returns the damage that gets through (0 = fully stopped)
// a quick step of so many tiles at any angle, over safe ground only. Returns how far it got
function slide(p, d, tiles) {
  const ux = DX[d] * DSP[d], uy = DY[d] * DSP[d]; let moved = 0; while (moved < tiles * TS) { const ox = p.x, oy = p.y; moveEnt(p, ux * 4, uy * 4, 5); if (Math.abs(p.x - ox) + Math.abs(p.y - oy) < .5) break; moved += 4; } return moved;
}
function faceBlow(t, hx, hy) { if (Math.hypot(hx, hy) > 2) setAim(t, dirTo360(hx, hy)); }   // a guard turns to whatever strikes it, at its exact angle
function defend(t, dmg, sx, sy, owner, cat) {
  if (G.runes) return guardAgainst(t, dmg, sx, sy, owner, cat);
  const def = kitOf(t).def, mul = CFG.guardMul[cat] || 1, perfect = t.parryW > 0;
  if (t.armor > 0) { t.armor = 0; sfx('block'); floatText(t.x, t.y - 14, 'ABSORBED', 2); return 0; }
  if (t.bark > 0 && !t.stance) return Math.ceil(dmg * (1 - def.red));
  if (!t.blocking || t.shieldE <= 0) return dmg;
  const st = !!t.stance, hx = sx - t.x, hy = sy - t.y, late = def.t !== 'barrier' && !st && !isFront(t, sx, sy);   // a guard works at any angle; caught from behind it costs more
  if (def.t === 'mirror' && (cat === 'normal' || cat === 'charged') && owner && Math.hypot(sx - t.x, sy - t.y) < 14) return dmg;  // ward stops projectiles and magic, not blades
  faceBlow(t, hx, hy); t.shieldE -= def.cost * mul * (late ? CFG.guardBack : 1) * (t.tl && t.tl.block ? 1 - t.tl.block : 1) * (perfect ? CFG.perfectMul : 1) * (st ? CFG.stanceCost : 1); t.guardT = CFG.guardDelay;
  sfx(perfect ? 'perfect_block' : 'block'); if (!t.ai) Input.rumble(60, .1, .6);
  G.fx.push({ k: 'spark', x: t.x + DX[aimOf(t)] * DSP[aimOf(t)] * 9, y: t.y + DY[aimOf(t)] * DSP[aimOf(t)] * 9, t: .15 });
  if (perfect) floatText(t.x, t.y - 14, 'PERFECT', 2);
  if (t.tl && t.shieldE > 0) Legends.blocked(t, owner, sx, sy);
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
const canStone = () => stonesInPlay() < Math.min(CFG.stones.max, stoneRoom());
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
  else { sfx(p.stones === 2 ? 'stone2' : 'stone'); floatText(p.x, p.y - 14, 'MYSTIC STONE ' + p.stones + '/' + CFG.stones.need, 2); if (p.stones === 2) announce(PNAME(p) + ' NEEDS ONE MORE STONE!', 2); }
  return true;
}
function awaken(p) {
  if (G.coop && p.team === 0) G.wakes = (G.wakes || 0) + 1;
  p.stones = 0; p.aw = { t: CFG.awaken.time + (p.awPlus || 0), used: false }; p.atkBuf = 0; p.spBuf = 0; cleanse(p);
  p.charge = 0; p.sCharge = 0; p.chLock = true; p.sLock = true;
  announce(PNAME(p) + ' AWAKENS: ' + kitOf(p).form + '!', 2.8); sfx('awaken'); G.shake = Math.max(G.shake, .3); G.stop = Math.max(G.stop || 0, .15);
  for (let i = 0; i < 3; i++) G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 - i * .08 });
  if (!p.ai) Input.rumble(500, .8, .8); G.stats.awakenings++;
}
function endAwaken(p, quiet) { if (!p.aw) return; p.aw = null; p.atkBuf = 0; p.spBuf = 0; p.charge = 0; p.sCharge = 0; p.chLock = true; p.sLock = true; if (!quiet) { sfx('aw_end'); floatText(p.x, p.y - 14, 'AWAKENING ENDS', 2); } }

// ---------- invincibility ----------
function cleanse(p) { p.hex = 0; p.vnm = 0; p.poison = 0; p.slow = 0; p.chill = 0; p.frozen = 0; p.root = 0; p.ccRes = 0; if (p.shieldBreak > 0) { p.shieldBreak = 0; p.shieldE = p.shieldMax; } }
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
  if (G.runes) guardTimers(p, dt); if (p.tl) Legends.timers(p, dt);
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
      if (!p[lock]) { const need = chargeTime(p, btn), before = p[charge]; p[charge] += dt; if (btn === 'attack' && before < need + MAXI.extra && p[charge] >= need + MAXI.extra && Maximum.can(p)) { sfx('ult_charge'); if (!p.ai) Input.rumble(90, .7, .7); } if (before < need && p[charge] >= need) { sfx(btn === 'attack' ? 'charge_n_full' : p.aw ? 'ult_charge' : 'charge_s_full'); if (!p.ai) Input.rumble(40, .1, .3); } else if (before < .2 && p[charge] >= .2) sfx(btn === 'attack' ? 'charge_n' : 'charge_s'); }
    } else if (p[held]) {
      if (!p[lock] && canAct) { p[lvl] = p[charge] >= chargeTime(p, btn) ? 1 : 0; if (btn === 'attack' && p[lvl] && Maximum.can(p) && (p.ai ? mrand.chance(.5) : p[charge] >= Maximum.need(p))) p[lvl] = 2; p[buf] = .25; }
      p[charge] = 0; p[lock] = false;
    }
    p[held] = ctl[btn];
    if (canAct && !p.blocking && p[buf] > 0) { let r = p[lvl] === 2 ? Maximum.unleash(p) : useAbility(p, p[lvl] ? fullSlot : tapSlot); if (r === false && p[lvl] === 2) r = useAbility(p, fullSlot); if (r !== undefined) p[buf] = 0; }
    if (p[buf] > 0) p[buf] -= dt;
  }
}
function interruptCharge(p) { if (p.charge > 0 || p.sCharge > 0) { p.charge = 0; p.sCharge = 0; p.chLock = true; p.sLock = true; } }

// ---------- world update: delayed blasts, fields, mines, summons ----------
function updateCombat(dt) {
  for (let i = G.acts.length - 1; i >= 0; i--) { const a = G.acts[i]; a.t -= dt; if (a.t <= 0) { G.acts.splice(i, 1); a.fn(); } }
  if (G.runes) updateGuards(dt); if (G.legend) Legends.world(dt);
  for (let i = G.warns.length - 1; i >= 0; i--) if ((G.warns[i].t -= dt) <= 0) G.warns.splice(i, 1);
  for (let i = G.fields.length - 1; i >= 0; i--) {
    const f = G.fields[i]; f.t -= dt; f.next -= dt;
    if (f.next <= 0) {
      f.next += f.interval;
      for (const e of hostiles(f.own)) {
        if (!f.tiles.some(([x, y]) => overTile(e, x, y))) continue;
        const all = e.isPlayer || e.minion ? f.dr : f.dm, had = f.done.get(e) || 0, amt = Math.min(Math.max(1, Math.ceil(all / f.ticks)), all - had); if (amt <= 0) continue;
        const tick = { n: ++atkSerial, own: f.own, ab: f.ab, d: amt, dm: amt, dr: amt, mul: f.mul, dir: 0, hit: new Set(), healed: 0, U: f.U }; if (!f.U && f.n) { tick.cast = f.n; tick.full = { dm: f.dm, dr: f.dr }; }
        if (f.mul) { const cap = f.ab.cap[e.isPlayer ? 1 : 0], out = f.out.get(e) || 0; tick.left = cap - out; if (tick.left <= 0) continue; if (strike(tick, e, e.x, e.y)) { f.done.set(e, had + amt); f.out.set(e, out + Math.min(tick.left, Math.round(amt * f.mul))); } }   // the limit is for the whole field, not for each tick
        else if (strike(tick, e, e.x, e.y)) f.done.set(e, had + amt);
      }
    }
    for (const [x, y] of f.tiles) if (f.fire && tileAt(x, y) === T.BARREL) breakTile(x, y, f.own);
    if (f.t <= 0) G.fields.splice(i, 1);
  }
  for (let i = G.mines.length - 1; i >= 0; i--) {
    const m = G.mines[i]; m.life -= dt; if (m.arm > 0) { m.arm -= dt; continue; }
    const trig = hostiles(m.own).some(e => Math.abs(Math.floor(e.x / TS) - m.tx) + Math.abs(Math.floor(e.y / TS) - m.ty) <= 1);
    if (trig) { G.mines.splice(i, 1); explodeAt(m.a, m.tx, m.ty, Math.max(1, m.ab.r)); if (m.own.tl) Legends.fused(m); }
    else if (m.life <= 0) G.mines.splice(i, 1);
  }
  for (let i = G.minions.length - 1; i >= 0; i--) if (!updateMinion(G.minions[i], dt)) { const m = G.minions[i]; if (m.own && m.own.tl && m.own.tl.worn) Equip.fallen(m); G.fx.push({ k: 'dust', x: m.x, y: m.y, t: .3 }); G.minions.splice(i, 1); }
  for (const it of G.items) if (it.lockT > 0) it.lockT -= dt;
}
function updateMinion(m, dt) {
  m.life -= dt; m.cd -= dt; m.think -= dt; m.flash = Math.max(0, m.flash - dt);
  if (m.hp <= 0 || m.life <= 0) return false;
  const cx = m.ttx * TS + 8, cy = m.tty * TS + 8, dx = cx - m.x, dy = cy - m.y, dist = Math.hypot(dx, dy), step = (m.spd || 2.8) * TS * dt;
  if (dist > step) { m.x += dx / dist * step; m.y += dy / dist * step; }
  else { m.x = cx; m.y = cy; }
  if (m.cd <= 0) for (const e of hostiles(m.own)) if (Math.abs(e.x - m.x) < 12 + hwOf(e) && Math.abs(e.y - m.y) < 12 + hwOf(e)) {
    if (e.minion) hitMinion(e, m.dr); else hurt(e, e.isPlayer ? m.dr : m.look ? Legends.bite(m, e) : m.dm, m.x, m.y, m.own, 'melee', 0, m.cap ? { hp: true, cat: 'normal', mul: m.mul, cap: m.cap[e.isPlayer ? 1 : 0] } : { hp: true, cat: 'normal' });
    m.cd = 1.2; if (m.look) Legends.bitten(m, e); if (m.march) Legends.marched(m, e); G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .12 }); break;
  }
  if (dist <= step && m.think <= 0) {
    m.think = .2;
    const pass = (a, b) => !solidT(a, b) && tileAt(a, b) !== T.PIT, R = bfs(m.ttx, m.tty, pass, 14);
    let best = null, bd = 99;
    for (const e of hostiles(m.own)) { if (unseen(e)) continue; const a = Math.floor(e.x / TS), b = Math.floor(e.y / TS), d = R.dist[idx(a, b)]; if (d >= 0 && d < bd) { bd = d; best = idx(a, b); } }
    if (best === null) { const o = m.own; if (o.alive && Math.abs(o.x - m.x) + Math.abs(o.y - m.y) > 40) { const d = R.dist[idx(tx(o), ty(o))]; if (d > 0) best = idx(tx(o), ty(o)); } }
    if (best !== null && bd > 0) { let c = best; while (R.par[c] >= 0 && R.par[c] !== idx(m.ttx, m.tty)) c = R.par[c]; m.ttx = c % MW; m.tty = (c / MW) | 0; }
  }
  return true;
}
const dirOfShot = q => dirOfDeg(degTo(q.vx, q.vy));   // the exact way it flies
function spark2(q, atk, x, y, vx, vy, rng) { G.projs.push({ x, y, vx, vy, a: atk, own: q.own, team: 'p', kind: atk.ab.kind, rng, pw: Math.min(2, q.pw || 0), fat: 0, cls: q.cls, pierce: 1, mon: 1, sx: x, sy: y }); }
// what a class adds when its shot finds a victim
function onShotHit(q, atk, e) {
  const ab = atk.ab;
  if (ab.arc) { const o = nextMonster(atk, e, 4); if (o) { G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: o.x, y1: o.y, t: .2 }); strike(childAtk(atk, .35), o, e.x, e.y); } }
  if (ab.ric) { const o = nextMonster(atk, e, 5); if (o) { const v = Math.hypot(q.vx, q.vy), h = Math.hypot(o.x - e.x, o.y - e.y) || 1; spark2(q, childAtk(atk, .35), e.x, e.y, (o.x - e.x) / h * v, (o.y - e.y) / h * v, 6 * TS); G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .15 }); } }
  if (ab.chips || ab.thorns) {
    const d = dirOfShot(q), c = childAtk(atk, .35);
    for (const s of [1, -1]) { const lx = -DY[d] * s, ly = DX[d] * s;
      if (ab.chips) spark2(q, c, e.x, e.y, lx * 12 * TS * DSP[d], ly * 12 * TS * DSP[d], 2 * TS);
      else { const a = Math.round(tx(e) + lx), b = Math.round(ty(e) + ly); if (!solidT(a, b) && sightClear(tx(e), ty(e), a, b)) { hitArea(c, [[a, b]], e.x, e.y, true); G.fx.push({ k: 'zone', tiles: [[a, b]], t: .25 }); } } }
  }
}
// swept projectile step (called from updateProjs): never tunnels through thin targets
function stepAbilityProj(q, dt) {
  const n = Math.max(1, Math.ceil((Math.abs(q.vx) + Math.abs(q.vy)) * dt / 4)), atk = q.a, ab = atk.ab;
  for (let i = 0; i < n; i++) {
    const sx = q.vx * dt / n, sy = q.vy * dt / n; const ox = Math.floor(q.x / TS), oy = Math.floor(q.y / TS); q.x += sx; q.y += sy; q.rng -= q.eu ? Math.hypot(sx, sy) : Math.abs(sx) + Math.abs(sy);
    const x = Math.floor(q.x / TS), y = Math.floor(q.y / TS), slant = sx && sy, v = slant ? Math.hypot(sx, sy) : 1;
    if (slant ? solidT(x, y) ? !grazes(q.x, q.y, sx / v, sy / v) : x !== ox && y !== oy && solidT(x, oy) && solidT(ox, y) : solidT(x, y)) { strikeTile(solidT(x, y) ? x : ox, y, ab, q.own); if (q.own && q.own.tl) Legends.walled(q.own, atk, Math.floor((q.x - sx) / TS), Math.floor((q.y - sy) / TS), dirOfShot(q)); if (isLegend(ab) && !ab.rad) legend(atk, Math.floor((q.x - sx) / TS), Math.floor((q.y - sy) / TS), dirOfShot(q)); if (ab.rad) explodeAt(atk, Math.floor((q.x - sx) / TS), Math.floor((q.y - sy) / TS), ab.rad, dirOfShot(q)); return false; }
    for (const e of q.mon ? G.enemies.filter(e => !ours(q.own, e)) : hostiles(q.own)) {
      const near = Math.max(Math.abs(e.x - q.x), Math.abs(e.y - q.y)) - hwOf(e) - 3; if (atk.hit.has(e) || near >= (q.fat || 0)) continue;
      if (near >= 0 && !sightClear(x, y, Math.floor(e.x / TS), Math.floor(e.y / TS))) continue;   // the wide edge of a shot does not reach around a wall
      if (G.runes && e.isPlayer && !e.aw) { const g = guardShot(e, q); if (g) return g === 1; }
      if (!G.runes && e.isPlayer && !q.reflected && e.blocking && e.parryW > 0 && kitOf(e).def.t === 'mirror') { // Mirror Ward: one reflection only
        q.reflected = true; q.vx = -q.vx; q.vy = -q.vy; q.own = e; q.a = Object.assign({}, atk, { own: e, hit: new Set(), ab: ab.rank ? Object.assign({}, ab, { arc: 0, ric: 0, chips: 0, thorns: 0, echo: 0, blade: 0 }) : ab }); q.a.dir = turnDir(atk.dir, 180);   // as strong as it was fired, never more
         e.parryW = 0; sfx('perfect_block'); floatText(e.x, e.y - 14, 'REFLECT!', 2); return true;
      }
      if (ab.rad) { explodeAt(atk, Math.floor(e.x / TS), Math.floor(e.y / TS), ab.rad, dirOfShot(q)); return false; }
      const hit = strike(atk, e, q.x - q.vx * .1, q.y - q.vy * .1); if (hit && !q.sprung && (ab.arc || ab.ric || ab.chips || ab.thorns)) { q.sprung = 1; onShotHit(q, atk, e); }
      if (hit && q.pierce <= 1 && isLegend(ab)) legend(atk, tx(e), ty(e), dirOfShot(q));
      if (ab.chain) { let c = ab.chain; for (const o of hostiles(q.own)) if (c > 0 && !atk.hit.has(o) && Math.hypot(o.x - e.x, o.y - e.y) < 3 * TS && sightClear(tx(e), ty(e), tx(o), ty(o))) { strike(atk, o, e.x, e.y, Math.ceil(damageTo(atk, o) * .6)); G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: o.x, y1: o.y, t: .15 }); c--; } }
      if (--q.pierce <= 0) return false;
    }
    if (q.rng <= 0) {
      if (isLegend(ab) && !ab.rad) legend(atk, x, y, dirOfShot(q));
      if (ab.rad) explodeAt(atk, x, y, ab.rad, dirOfShot(q));
      if (ab.echo) { const L = lineTiles(x, y, dirOfShot(q), 2).tiles; if (L.length) { hitArea(childAtk(atk, .5), L, q.x, q.y, true); G.fx.push({ k: 'zone', tiles: L, t: .3 }); } }   // a second front, one tile beyond where the first could still touch
      return false;
    }
  }
  return true;
}

// ---------- CPU warriors: same buttons, same costs, no hidden bonuses ----------
function reachOf(ab) { // {line: tiles straight ahead, around: tiles in any direction}
  switch (ab.g) {
    case 'melee': return { line: ab.r, around: 0 };
    case 'cleave': return { line: ab.r, around: 1 };
    case 'burst': return { line: ab.arms ? ab.r + 1 : 0, around: ab.r };
    case 'field': return ab.place ? { line: ab.place, around: 0 } : { line: ab.arms ? ab.rad + 1 : 0, around: ab.rad };
    case 'dash': return { line: ab.r + (ab.tip || 0), around: 0 };
    case 'mines': return { line: 2, around: 2 };
    case 'summon': return { line: 0, around: 8 };
    case 'chain': return { line: 8, around: 0 };
    default: return { line: ab.r, around: ab.dirs === 4 ? 0 : 0, any: ab.dirs === 4 };
  }
}
// pick something that would reach a target dx/dy tiles away; returns {btn, hold, face} or null
function aiChoose(p, t) {
  const dx = Math.floor(t.x / TS) - tx(p), dy = Math.floor(t.y / TS) - ty(p), man = Math.abs(dx) + Math.abs(dy);
  const cheb = Math.max(Math.abs(dx), Math.abs(dy)), far = Math.hypot(t.x - p.x, t.y - p.y) / TS, sight = sightClear(tx(p), ty(p), tx(p) + dx, ty(p) + dy), clear = sight && (cheb < 2 || rayClear(p.x, p.y, t.x, t.y));
  // any angle will do, as long as the way is clear: a blade counts tiles, a shot the true distance
  const reaches = ab => { const r = reachOf(ab); return clear && (ab.g === 'proj' ? far <= r.line + .4 : cheb <= Math.max(r.line, man <= 1 ? 1 : 0)) || (r.around && man <= r.around && sight); };
  const opts = [], off = cheb < 2 ? 0 : Math.round((Math.random() - .5) * 14 * (1.05 - (p.aiSkill || 0)));   // no CPU has a perfect hand
  const add = (slot, btn, w) => { const ab = abilityFor(p, slot); if (ab.mp && p.mana < ab.mp) return; if (ab.cat === 'ult' && (!p.aw || p.aw.used)) return; if (ab.g === 'summon' && G.minions.filter(m => m.own === p).length >= ab.max) return; if (reaches(ab)) opts.push({ btn, hold: slot === 'normal' || slot === 'magic' ? .03 : chargeTime(p, btn) + .06, w, tgt: t, off }); };
  add('normal', 'attack', 10);
  add('charged', 'attack', man > 1 ? 3 : 1.2);
  add('magic', 'spec', p.mana > 50 ? 5 : 2);
  add('cmagic', 'spec', p.aw ? 40 : (p.mana >= 70 ? 2.5 : .8));
  if (!opts.length) return null;
  let r = Math.random() * opts.reduce((s, o) => s + o.w, 0);
  for (const o of opts) { r -= o.w; if (r <= 0) return o; }
  return opts[0];
}
