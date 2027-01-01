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
const MODES = [{ id: 'key', name: 'MYSTIC KEY', desc: 'HUNT THE GUARDIANS, BREAK THREE SEALS, ESCAPE' }, { id: 'last', name: 'LAST MAN STANDING', desc: 'NO RESPAWNS. THE ARENA CLOSES IN.' }, { id: 'rush', name: 'TREASURE RUSH', desc: 'FIND KEYS. RAID THREE VAULTS. ONLY BANKED TREASURE WINS.' }, { id: 'hunt', name: 'MONSTER HUNTER', desc: 'HUNT FOR BOUNTY. CATCH MYSTIC MONSTERS. THE APPRAISAL DECIDES.' },
  { id: 'siege', name: 'DUNGEON SIEGE', desc: 'BREAK THE PORTALS. SURVIVE THE GUARDIANS. DEFEAT THE BOSS.' }, { id: 'survival', name: 'SURVIVAL', desc: 'FIVE WAVES. ALL FOUR ON ONE SIDE.' }, { id: 'relic', name: 'RELIC ROYALE', desc: 'RAISE ALTARS, COMMAND THE DUNGEON' },
  { id: 'jail', name: 'PRISON BREAK', desc: 'FREE THREE PRISONERS. LEAD THEM OUT. FIRST TO ESCAPE WINS.' }];
const TRAPCFG = { spike: { dorm: 1.7, warn: .6, act: .8, rec: .3 }, vent: { dorm: 3.2, warn: .9, act: 1.6, rec: .5 }, arrow: { dorm: 2.6, warn: .7, act: .12, rec: .2 }, gate: { dorm: 3.6, warn: .9, act: 2.0, rec: .3 } };

let G = null;
const idx = (x, y) => y * MW + x;
const tileAt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? T.WALL : G.t[y * MW + x];
const solidT = (x, y) => SOLID[tileAt(x, y)] === 1;
const tx = e => Math.floor(e.x / TS), ty = e => Math.floor(e.y / TS);
const shutT = (x, y) => solidT(x, y) || tileAt(x, y) === T.PIT;   // nobody walks here: a wall, or a hole in the floor (shots and sight pass over a hole)
const blocked = (x, y, hw) => shutT(Math.floor((x - hw) / TS), Math.floor((y - hw) / TS)) || shutT(Math.floor((x + hw - .01) / TS), Math.floor((y - hw) / TS)) || shutT(Math.floor((x - hw) / TS), Math.floor((y + hw - .01) / TS)) || shutT(Math.floor((x + hw - .01) / TS), Math.floor((y + hw - .01) / TS));

function moveEnt(e, dx, dy, hw) {
  if (dx) {
    if (!blocked(e.x + dx, e.y, hw)) e.x += dx;
    else { const cy = Math.floor(e.y / TS) * TS + 8, off = cy - e.y, nt = Math.floor((e.x + Math.sign(dx) * (hw + 1)) / TS); if (Math.abs(off) > .01 && Math.abs(off) <= 8 && !shutT(nt, Math.floor(e.y / TS))) { const st = Math.sign(off) * Math.min(Math.abs(off), Math.abs(dx)); if (!blocked(e.x, e.y + st, hw)) e.y += st; } }
  }
  if (dy) {
    if (!blocked(e.x, e.y + dy, hw)) e.y += dy;
    else { const cx = Math.floor(e.x / TS) * TS + 8, off = cx - e.x, nt = Math.floor((e.y + Math.sign(dy) * (hw + 1)) / TS); if (Math.abs(off) > .01 && Math.abs(off) <= 8 && !shutT(Math.floor(e.x / TS), nt)) { const st = Math.sign(off) * Math.min(Math.abs(off), Math.abs(dy)); if (!blocked(e.x + st, e.y, hw)) e.x += st; } }
  }
}
const openT = (x, y) => !solidT(x, y);   // the commonest question by far, so a search answers it by itself
let bfsQ = null;   // one waiting line for all searches: twelve warriors ask many times a second
function bfs(sx, sy, pass, maxD) {
  const W = MW, H = MH, N = W * H, dist = new Int16Array(N).fill(-1), par = new Int16Array(N).fill(-1), q = bfsQ && bfsQ.length === N ? bfsQ : new Int16Array(N); bfsQ = null;   // a search inside a search gets its own
  let h = 0, tl = 0; q[tl++] = sy * W + sx; dist[sy * W + sx] = 0; const t = pass === openT ? G.t : null;
  while (h < tl) {
    const c = q[h++], dd = dist[c]; if (maxD && dd >= maxD) continue; const cx = c % W, cy = (c / W) | 0;
    for (let d = 0; d < 4; d++) { const nx = cx + DX[d], ny = cy + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx; if (dist[n] >= 0 || (t ? SOLID[t[n]] === 1 : !pass(nx, ny))) continue; dist[n] = dd + 1; par[n] = c; q[tl++] = n; }
  }
  bfsQ = q; return { dist, par };
}

// ---------- tiles ----------
// the floor gives way: whoever stands there is set down beside the hole, unharmed, and nothing is lost in it
const HOLE_T = 9, HOLE_END = 1.3;
function openHole(x, y) {
  const X = x * TS + 8, Y = y * TS + 8, ways = [0, 1, 2, 3].filter(d => !shutT(x + DX[d], y + DY[d])); setTile(x, y, T.PIT);
  for (const p of G.players) if (p.alive && !p.escaped && Math.abs(p.x - X) < 13 && Math.abs(p.y - Y) < 13) {
    let best = null, bs = 1e9; for (const d of ways) for (const mid of [0, 1]) { const a = DX[d] ? X + DX[d] * 13 : mid ? X : p.x, b = DY[d] ? Y + DY[d] * 13 : mid ? Y : p.y, s = Math.hypot(a - p.x, b - p.y) - (d === p.dir ? 5 : 0); if (s < bs && !blocked(a, b, 5)) { bs = s; best = [a, b]; } }
    if (best) { p.x = best[0]; p.y = best[1]; G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .3 }); } else rescue(p); p.safeX = tx(p) * TS + 8; p.safeY = ty(p) * TS + 8;
  }
  for (const e of G.enemies.concat(G.minions)) if (e.ttx === x && e.tty === y) stepOut(e);
  for (const it of G.items) if (tx(it) === x && ty(it) === y) { const s = ways.length ? [x + DX[ways[0]], y + DY[ways[0]]] : nearestOpen(x, y); if (s) { it.x = s[0] * TS + 8; it.y = s[1] * TS + 8; } }
}
// a monster or a summoned friend walks off a hole that opened under it; the big ones stand across it
function stepOut(e) {
  if (e.sz >= 2 || e.phasing || e.b && e.b.fly) return false; const d = [0, 1, 2, 3].find(d => !shutT(e.ttx + DX[d], e.tty + DY[d])); if (d === undefined) return false;
  e.ttx += DX[d]; e.tty += DY[d]; return true;
}
function setTile(x, y, v) { G.t[idx(x, y)] = v; if (G.redrawTile) G.redrawTile(x, y); }
function announce(text, t) { G.banner = { text, t: t || 3 }; sfx('alarm'); }
function floatText(x, y, str, col) { G.fx.push({ k: 'text', x, y, str, col: col === undefined ? 2 : col, t: .9 }); }
function spawnItem(type, x, y, extra) { if (G.rush) type = Vaults.mint(type); if (G.royale && type === 'relic') type = 'gem'; if (type === 'hourglass' && !Hour.allowed()) type = 'crystal'; const it = Object.assign({ type, x, y, bob: Math.random() * 6 }, extra || {}); G.items.push(it); return it; }
const canRefill = () => G.players.some(p => { const e = p.alive && p.weapons[1] && EQUIP[p.weapons[1]]; return e && e.ammo && p.uses < e.uses * 2; });
// runes lying about: in the whole arena, or near this spot in an adventure
const looseRunes = (x, y) => G.items.filter(i => i.type === 'power' && (!G.adv || Math.abs(i.x / TS - x) + Math.abs(i.y / TS - y) < 24)).length;
// ---------- scarcity: how much of the maze's power is left in it ----------
// G.lean is the share of Mystic Stones, Power Runes and power-ups that appear: LEAN.arcade, or the quest difficulty's own. 1 is the old plenty
const LEAN = { arcade: .75, thin: { power: 1, haste: 1, frenzy: 1, magnet: 1, shieldrune: 1, divine: 1, boots: 1 } };
const lean = () => G.lean === undefined ? 1 : G.lean;
const spare = () => lean() >= 1 || mrand.next() < G.lean;   // one more piece of power may appear
const scarce = t => LEAN.thin[t] && !spare() ? 'gold' : t;
const stoneRoom = () => 4 + Math.round(4 * lean());
// once the maze is laid out: take away what it can spare. The runes by the starting corners are the last to go
function thinPower() {
  if (lean() >= 1) return;
  for (const t of Object.keys(LEAN.thin).concat('stone')) { const all = G.items.filter(i => i.type === t), keep = t === 'stone' ? Math.floor(all.length * G.lean + .01) : Math.ceil(all.length * G.lean - .01);
    if (keep < all.length) { const gone = new Set(all.slice(keep)); G.items = G.items.filter(i => !gone.has(i)); } }
}
function tileItem(type, tx_, ty_, jitter) { if (type === 'power' && G.runes && looseRunes(tx_, ty_) >= CFG.power.loose) type = 'crystal'; return spawnItem(type, tx_ * TS + 8 + (jitter ? (mrand.next() - .5) * 6 : 0), ty_ * TS + 8 + (jitter ? (mrand.next() - .5) * 6 : 0)); }
const WPICKS = ['sword', 'axe', 'bow', 'crossbow', 'lightning', 'fire', 'ice', 'orb', 'dagger'];
function lootDrop(x, y, big) {
  const r = mrand.next(), tx_ = Math.floor(x / TS), ty_ = Math.floor(y / TS);
  if (big) { tileItem(scarce(mrand.pick(['gem', 'heart', 'arrows', 'crystal', 'boots', 'power', 'haste', 'frenzy', 'magnet'])), tx_, ty_); return; }
  if (r < .45) tileItem('gold', tx_, ty_); else if (r < .6) tileItem(G.runes && r < .55 ? scarce('power') : 'arrows', tx_, ty_); else if (r < .72) tileItem('heart', tx_, ty_); else if (r < .82) tileItem('crystal', tx_, ty_); else if (r < .9) tileItem('gem', tx_, ty_);
}
function breakTile(x, y, own) {
  const t = tileAt(x, y);
  if (t === T.CRATE || t === T.BARREL || t === T.CRACK) {
    setTile(x, y, T.FLOOR); sfx(t === T.CRACK ? 'wall_break' : 'crate');
    G.fx.push({ k: 'dust', x: x * TS + 8, y: y * TS + 8, t: .35 });
    if (t === T.BARREL) { blast(x, y, 1, 2, own, true); }
    else if (t === T.CRATE) { if (own && own.rg) Rare.crate(own); if (canStone() && mrand.chance(CFG.stones.crate * lean())) placeStone(x * TS + 8, y * TS + 8); else if (mrand.chance(.38)) lootDrop(x * TS + 8, y * TS + 8); if (G.brk) Breakout.chance(x * TS + 8, y * TS + 8, BRK.crate); if (G.rush) Vaults.source(() => false, x * TS + 8, y * TS + 8, RUSH.keyCrate); if (G.jail) Jail.chance(x * TS + 8, y * TS + 8, JAIL.keyCrate); if (G.hunt) Hunter.spill(x * TS + 8, y * TS + 8, HUNT.crate); }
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
const LEGACY_HP = [0, 20, 30, 50, 70];   // old 1..4 damage units (monsters, traps) on the 100 HP scale
// opt = {hp: true, cat} for warrior abilities (dmg already in HP)
const allied = (a, b) => !!(G && (G.coop || G.friendly) && a && b && a.isPlayer && b.isPlayer && a !== b && a.team === b.team);
function hurt(t, dmg, sx, sy, owner, kind, freeze, opt) {
  if (allied(owner, t)) return false;
  if (t.minion) { hitMinion(t, opt && opt.hp ? dmg : dmg * 12); return true; }
  if (t.isPlayer) {
    if (!t.alive || t.escaped) return false;
    if (t.aw) { if (kind === 'void' && !owner) rescue(t); return false; }   // awakened: nothing can harm or interrupt
    if (kind === 'void' && !owner && G.adv) { if (t.inv > 0 && t.fell > 0) { rescue(t); return false; } t.hp -= 25; t.inv = 1; t.fell = 1; t.flash = .25; if (t.hp <= 0) killPlayer(t, null, kind); rescue(t); return true; }   // an adventure forgives a fall: it hurts and sets you back
    if (kind === 'void' && !owner) { t.hp = 0; killPlayer(t, null, kind); return true; }   // a crushing gate: nothing saves you
    const env = !owner && (kind === 'fire' || kind === 'spike' || kind === 'blast');
    if (t.dodge > 0 && t.rg && !env && owner) Rare.did(t, 'evade', owner);
    if (t.sh > 0 || t.dodge > 0 || (env ? t.envCd > 0 : t.inv > 0)) return false;
    let d = opt && opt.hp ? dmg : LEGACY_HP[Math.min(4, Math.max(1, Math.round(dmg)))];
    if (opt && opt.cap) d = Math.min(opt.cap, Math.round(d * (opt.mul || 1)));
    if (!env) { const held = t.rg && (t.blocking || t.armor > 0), full = d; d = defend(t, d, sx, sy, owner, (opt && opt.cat) || 'normal'); if (held && d < full) Rare.blocked(t, kind); if (d <= 0) { t.inv = Math.max(t.inv, .2); return false; } }
    if (owner && owner.dmgMul && !(opt && opt.cap)) d = Math.round(d * owner.dmgMul); if (G.teams) d = Math.max(1, Math.round(d * (owner && owner.isPlayer ? TEAMS.duel : 1) / TEAMS.guard));
    if (env && t.envDr) d = Math.max(1, Math.round(d * (1 - t.envDr))); if (t.dr) d = Math.max(1, Math.round(d * (1 - t.dr))); if (G.legend) { d = Legends.taken(t, d, env); if (d <= 0) { t.inv = Math.max(t.inv, CFG.hitGrace); return false; } }
    if (t.rg) d = Rare.taken(t, d, env, owner, kind, sx, sy);
    if (G.ease && t.ours && !(owner && owner.isPlayer)) d = Math.max(1, Math.round(d * G.ease.harm));
    if (G.royale && !G.stage) d = Math.max(1, Math.round(d / ROYALE.tough[G.teams ? 'war' : 'free']));
    if (G.house && G.house.id === 'tough') d = Math.max(1, Math.round(d / 2));
    t.hp -= d; if (env) t.envCd = .7; else t.inv = CFG.hitGrace; t.flash = .25; t.opening = null; interruptCharge(t); t.stats.hurt++; sfx('hurt'); if (!t.ai && t.id === 0) Input.rumble(120 + d * 6, .8, .5);
    if (freeze) applyStatus(t, { freeze: Math.min(1, freeze) }, owner);
    if (t.hp <= 0) killPlayer(t, owner, kind); if (t.tl && t.alive) Legends.struck(t, d, env, owner, sx, sy);
    return true;
  }
  return hurtMonster(t, opt && opt.hp ? dmg : dmg * 12, sx, sy, owner, kind, freeze, opt);
}
function addScore(p, n, label) { if (!p || !p.isPlayer) return; p.score += n; if (label) floatText(p.x, p.y - 14, '+' + n, 2); }
function killPlayer(p, owner, kind) {
  if (G.legend && Legends.spared(p, kind)) return;
  p.alive = false; p.hp = 0; p.stats.deaths++; if (G.runes) clearGuard(p); { const k = owner && owner.isPlayer ? "warrior" : kind || "other"; (G.causes || (G.causes = {}))[k] = (G.causes[k] || 0) + 1; } endAwaken(p, true); for (; p.stones > 0; p.stones--) placeStone(p.x, p.y, p); sfx('die'); if (G.quest && p.id === 0) QuestSession.onDeath(p); p.opening = null;
  G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .5 }); if (typeof Finale !== 'undefined') Finale.fell(p.x, p.y); if (typeof Fallen !== 'undefined') Fallen.fall(p);
  if (owner && owner.isPlayer && owner !== p) { addScore(owner, 300, true); owner.stats.kills++; }
  if (G.rush) Vaults.fallen(p); if (G.hunt) Hunter.fallen(p); if (G.jail) Jail.fallen(p);
  p.gateT = 0; if (p.key) { if (G.seals && p.key === 'mystic') Seals.drop(p.x, p.y); else if (p.key === 'jail') Vaults.drop('key', p.x, p.y, { k: 'jail' }); else spawnItem('key', p.x, p.y, { k: p.key }); p.key = null; floatText(p.x, p.y - 14, 'KEY DROPPED', 2); }
  if (typeof MysticArms !== 'undefined') MysticArms.fall(p);
  if (p.weapons.length > 1) { if (mrand.chance(.7) && !(EQUIP[p.weapons[1]] || {}).rare) spawnItem('w:' + p.weapons[1], p.x + 4, p.y); dropEquip(p); }   // a Legendary find is not handed back
  if (G.runes) losePower(p);
  if (G.rules && G.rules.death) G.rules.death(p);
  if (G.mode === 'last' || G.mode === 'survival') { p.out = true; p.outT = G.time; if (G.teams && !G.stage) Teams.lost(p, owner); } else if (G.lms) Stand.fallen(p, owner); else if (G.brk) Breakout.captured(p, owner); else if (G.teams) Teams.fallen(p, owner); else p.respawnT = 4;
  if (G.siege) Siege.spent(p);
}
// falling costs the larger half of your power; from rank 2 on, one rune lies where you fell for anyone to take
function losePower(p) {
  const r = powerOf(p); p.power = r >> 1; if (r < 2 || looseRunes(tx(p), ty(p)) >= CFG.power.loose || !spare()) return;
  const safe = (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT && !G.W.traps.some(t => t.x === x && t.y === y) && !(G.haz[idx(x, y)] >= 1);
  let spot = null; for (const [x, y] of [[tx(p), ty(p)], [Math.floor(p.safeX / TS), Math.floor(p.safeY / TS)]]) if (!spot) { if (safe(x, y)) spot = [x, y]; else if (!solidT(x, y)) { const R = bfs(x, y, (a, b) => !solidT(a, b), 8); let bd = 99; for (let b = Math.max(1, y - 8); b < Math.min(MH - 1, y + 9); b++) for (let a = Math.max(1, x - 8); a < Math.min(MW - 1, x + 9); a++) { const d = R.dist[idx(a, b)]; if (d >= 0 && d < bd && safe(a, b)) { bd = d; spot = [a, b]; } } } }
  if (!spot) return; tileItem('power', spot[0], spot[1]).lockT = .4; floatText(p.x, p.y - 22, 'POWER RUNE DROPPED', 2);
}
// arrows nobody wants turn into runes; every 20 seconds the maze grows back towards four runes within reach
function updateRunes(dt) {
  const W = CFG.power;
  for (const it of G.items) if (it.type === 'arrows') { if (!it.due) it.due = G.time + W.arrowT / lean(); if (G.time >= it.due && looseRunes(it.x / TS, it.y / TS) < W.loose) { it.type = 'power'; G.fx.push({ k: 'ring', x: it.x, y: it.y, t: .35 }); } }
  if (G.lab || G.bossFight || G.frenzy) return;
  G.runeT = (G.runeT === undefined ? W.checkT / lean() : G.runeT) - dt; if (G.runeT > 0) return; G.runeT = W.checkT / lean();
  const here = G.players.filter(p => p.alive && !p.escaped && !p.out); if (!here.some(p => powerOf(p) < W.max)) return;
  const reach = here.filter(p => !G.adv || p.team === 0).map(p => bfs(tx(p), ty(p), (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT, G.adv ? 22 : 200).dist), can = (x, y) => reach.some(d => d[idx(x, y)] >= 0);
  const have = G.items.filter(i => i.type === 'power' && can(Math.floor(i.x / TS), Math.floor(i.y / TS))).length; let n = Math.min(W.wave, Math.round(W.want * lean()) - have, W.loose - looseRunes(tx(here[0]), ty(here[0]))); if (n <= 0) return;
  const taken = new Set(G.items.map(i => idx(Math.floor(i.x / TS), Math.floor(i.y / TS))));
  const pool = dropPool(false).filter(([x, y]) => can(x, y) && !taken.has(idx(x, y)) && !(G.haz[idx(x, y)] > 0) && G.players.every(p => !p.alive || Math.abs(tx(p) - x) + Math.abs(ty(p) - y) > 5) && !G.W.spawners.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 3) && !G.fields.some(f => f.tiles.some(t => t[0] === x && t[1] === y)));
  for (; n > 0 && pool.length; n--) { const [x, y] = pool.splice(mrand.int(0, pool.length - 1), 1)[0]; tileItem('power', x, y); G.fx.push({ k: 'ring', x: x * TS + 8, y: y * TS + 8, t: .35 }); }
}
// back from a fall with little power: a rune waits a few steps away, unless one already does. It is taken from the next wave, so dying never adds runes to the maze
function homeRune(p) {
  if (!G.runes || G.adv || G.lab || G.bossFight || G.frenzy || powerOf(p) > 1 || looseRunes(tx(p), ty(p)) >= CFG.power.loose || !spare()) return;
  const [lo, hi] = CFG.power.home, D = bfs(tx(p), ty(p), (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT, 14).dist, at = i => D[idx(Math.floor(i.x / TS), Math.floor(i.y / TS))];
  if (G.items.some(i => i.type === 'power' && at(i) >= 0 && at(i) <= hi)) return;
  const busy = new Set(G.items.map(i => idx(Math.floor(i.x / TS), Math.floor(i.y / TS))).concat(G.W.traps.map(t => idx(t.x, t.y)), G.W.chests.map(c => idx(c.x, c.y)))), spots = [];
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const i = idx(x, y); if (D[i] >= 2 && G.t[i] === T.FLOOR && !busy.has(i) && !(G.haz[i] > 0) && !G.fields.some(f => f.tiles.some(t => t[0] === x && t[1] === y)) && G.players.every(q => q === p || !q.alive || Math.abs(tx(q) - x) + Math.abs(ty(q) - y) > 4)) spots.push([x, y, D[i]]); }
  const good = spots.filter(s => s[2] >= lo && s[2] <= hi), L = good.length ? good : spots; if (!L.length) return;
  const [x, y] = mrand.pick(L); tileItem('power', x, y); G.fx.push({ k: 'ring', x: x * TS + 8, y: y * TS + 8, t: .35 });
  G.runeT = Math.min(CFG.power.checkT * 2, (G.runeT === undefined ? CFG.power.checkT : G.runeT) + CFG.power.checkT / CFG.power.wave);
}
function takeRune(p) {
  const r = powerOf(p); if (r >= CFG.power.max) return Maximum.spare(p);   // walk on: it stays for whoever needs it
  p.power = r + 1; p.powT = .8; const top = p.power >= CFG.power.max, up = powerUpAt(p, p.power); sfx(top ? 'rune_max' : 'rune' + p.power); G.stats.runes = (G.stats.runes || 0) + 1;
  floatText(p.x, p.y - 14, top ? 'MAX POWER!' : CFG.power.names[p.power], 2); if (up && !p.aw && (!p.ai || G.stage)) floatText(p.x, p.y - 24, up[3], 2); if (top) Maximum.reached(p); if (top && !p.ai && !Maximum.survival()) floatText(p.x, p.y - 34, 'HOLD LONGER: ' + Maximum.move(p).n, 2);
  G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 }); if (!p.ai) Input.rumble(80 + p.power * 40, .3 + p.power * .1, .5); return true;
}
function respawn(p) {
  const s = STARTS[p.id % 4]; p.x = s.x * TS + 8; p.y = s.y * TS + 8; p.alive = true; p.hp = G.royale && !G.stage ? p.maxhp : Math.min(p.maxhp, 60); p.inv = 2; p.dir = 2; p.frozen = 0;
  if (G.teams) Teams.back(p); else if (G.stage && p.team === 0) {   // a fallen fellowship member rises beside the leader (or the nearest living friend), not back at the start
    const lead = G.players[G.me]; let near = lead && lead !== p && lead.alive && !lead.escaped ? lead : null, nd = 1e9;
    if (!near) for (const q of G.players) if (q !== p && q.team === 0 && q.alive && !q.escaped) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < nd) { nd = d; near = q; } }
    if (near) { p.x = near.x; p.y = near.y; G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 }); }
  }
  const c = CLASSES[p.cls]; p.weapons = c.start.slice(); p.wi = 0; p.mana = 60; p.uses = 0; p.hex = 0; p.vnm = 0; p.poison = 0; p.slow = 0; p.chill = 0; p.root = 0; p.armor = 0; p.bark = 0; p.stoneCd = 0; p.key = null; p.shieldE = p.shieldMax; p.safeX = p.x; p.safeY = p.y;
  homeRune(p);
}

// ---------- weapons ----------
function assistFace(p, reach) {
  if (p.blocking || p.ai || p.aimLock) return;
  let best = null, bd = 1e9;
  const test = o => { if (allied(p, o)) return; const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy); if (d > reach || d >= bd) return; bd = d; best = [dx, dy]; };
  for (const e of G.enemies) test(e); for (const q of G.players) if (q !== p && q.alive && !q.escaped) test(q);
  if (!best) return;
  const [dx, dy] = best, fwd = DX[p.dir] * dx + DY[p.dir] * dy, lat = Math.abs(-DY[p.dir] * dx + DX[p.dir] * dy);
  if (fwd > 0 && lat <= 9) return;
  p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
}
function swingFx(p, wid, t, len, wide) { G.fx.push({ k: 'slash', x: p.x, y: p.y, d: aimOf(p), t, dur: t, w: wid, flip: p.flip, pw: powerOf(p), len: len || 1, wide, cls: p.wi > 0 && !p.aw ? -1 : p.cls }); }
function lunge(p, n) { const d = aimOf(p); moveEnt(p, DX[d] * DSP[d] * n, DY[d] * DSP[d] * n, 5); }
function cycleWeapon(p, d) { if (p.weapons.length > 1) { p.wi = (p.wi + d + p.weapons.length) % p.weapons.length; sfx('menu'); if (!p.ai) floatText(p.x, p.y - 14, WEAPONS[p.weapons[p.wi]].name, 2); } }

// ---------- pickups ----------
function collect(p, it) {
  const t = it.type;
  if (t === 'quest') return Adventure.pickup(p, it);
  if (p.tl && (t === 'gold' || t === 'gem')) Legends.treasure(p);
  if (t === 'gold') { if (p.rg) Rare.gold(p); addScore(p, 10, !G.rush); p.stats.gold++; G.haul += 1; sfx('gold'); return true; }
  if (t === 'gem') { addScore(p, 50, !G.rush); p.stats.gems++; G.haul += 3; sfx('gem'); return true; }
  if (t === 'relic') { G.haul += 8; G.relics++; addScore(p, 750, true); announce(PNAME(p) + ' TOOK THE RELIC!', 2.5); sfx('chest'); return true; }
  if (t === 'stone') return takeStone(p, it);
  if (t === 'artifact') return Royale.take(p);
  if (t === 'heart') { if (G.legend) return Legends.heart(p); if (p.hp >= p.maxhp) return false; p.hp = Math.min(p.maxhp, p.hp + Math.round(20 * (p.vnm > 0 ? .5 : 1) * (p.rg ? Rare.famine(p) : 1))); if (p.rg && typeof Echoes !== 'undefined') Echoes.heart(p); sfx('heart'); floatText(p.x, p.y - 14, '+HEART', 2); return true; }
  if (t === 'boots') { if (p.boots >= 3) { addScore(p, 20); return true; } p.boots++; sfx('pick'); floatText(p.x, p.y - 14, 'SPEED UP', 2); return true; }
  if (t === 'arrows') { const eq = p.weapons[1] && EQUIP[p.weapons[1]]; if (!eq || !eq.ammo || p.uses >= eq.uses * 2) return false; p.uses += 8; sfx('pick'); floatText(p.x, p.y - 14, '+ARROWS', 2); return true; }
  if (t === 'mcrystal') return !!G.hunt && Hunter.take(p);
  if (t === 'crystal') { if (p.mana >= 100) return false; p.mana = Math.min(100, p.mana + 50 * (p.rg ? Rare.crystal(p) : 1)); sfx('pick'); floatText(p.x, p.y - 14, '+MANA', 2); return true; }
  if (G.runes && (t === 'power' || t === 'range')) return it.lockT > 0 ? false : takeRune(p);   // 'range' only lies in dungeons drawn before the two were joined
  if (t === 'power') { if (p.power >= 2) { addScore(p, 30); return true; } p.power++; sfx('pick'); floatText(p.x, p.y - 14, 'POWER UP', 2); return true; }
  if (t === 'range') { if (p.rangeB >= 2) { addScore(p, 30); return true; } p.rangeB++; sfx('pick'); floatText(p.x, p.y - 14, 'RANGE UP', 2); return true; }
  if (t === 'shieldrune') { p.sh = 8; sfx('pick'); floatText(p.x, p.y - 14, 'PROTECTED', 2); return true; }
  if (t === 'divine') { p.sh = 10; p.haste = 10; sfx('chest'); floatText(p.x, p.y - 14, 'DIVINE BLESSING', 2); return true; }
  if (t === 'hourglass') { if (G.mode === 'last' || G.lms) { addScore(p, 20); return true; } Hour.taken(p, it); return true; }
  if (t === 'key') { if (it.lockT > G.time) return false; if (G.brk && it.k === 'jail') return Breakout.take(p); if (p.key === 'gold' && it.k === 'mystic' && G.seals) { tileItem('key', tx(p), ty(p)).k = 'gold'; p.key = null; } if (p.key) return false; p.key = it.k; sfx('key'); if (it.k === 'mystic' && G.seals) Seals.taken(p); floatText(p.x, p.y - 14, (it.k === 'mystic' ? 'MYSTIC KEY' : it.k === 'jail' ? 'PRISON KEY' : 'GOLDEN KEY'), 2); return true; }
  if (t === 'cursed') { sfx('warn'); announce('IT WAS CURSED!', 2); for (let i = 0; i < 3; i++) spawnEnemy(mrand.pick(worldPop().p), tx(p) + mrand.int(-1, 1), ty(p) + mrand.int(-1, 1), false); p.slow = 4; return true; }
  if (t === 'mw') return false;   // taken up by standing on it, in Mystics
  if (t === 'pu') return MysticArms.take(p, it);
  if (t.startsWith('w:') && typeof MysticArms !== 'undefined' && MysticArms.held(p)) return false;
  if (t.startsWith('w:')) { const w = t.slice(2); sfx('pick'); giveEquip(p, w); floatText(p.x, p.y - 14, WEAPONS[w].name, 2); return true; }
  return false;
}
function PNAME(p) { return G.teams || G.champ ? CLASSES[p.cls].name : 'P' + (p.id + 1); }
function openChest(p, c) {
  if (p.tl && !(G.adv && c.state)) Legends.opened(p, c);
  if (G.adv) return Adventure.openChest(p, c);
  if (p.rg) Rare.chest(p);
  c.state = 2; addScore(p, G.royale ? 25 : 250, !G.rush); p.stats.chests++; sfx('chest'); G.haul += 4; if (G.rush) Vaults.chest(p, c); Hour.chest(c); if (G.jail) Jail.chance(c.x * TS + 8, c.y * TS + 8, JAIL.keyChest); if (G.brk) Breakout.chance(c.x * TS + 8, c.y * TS + 8, BRK.chest); if (G.hunt) Hunter.spill(c.x * TS + 8, c.y * TS + 8, HUNT.chest); if (Royale.opened(c)) return;
  const cx = c.x, cy = c.y; if (c.kind !== 'royal' && c.kind !== 'secret' && typeof MysticArms !== 'undefined') MysticArms.chance(cx * TS + 8, cy * TS + 8);
  if (canStone() && (c.kind === 'secret' || mrand.chance(CFG.stones.chest * lean()))) tileItem('stone', cx, cy, true);
  const put = (type, n) => { for (let i = 0; i < (n || 1); i++) tileItem(scarce(type), cx, cy, true); };
  if (c.kind === 'royal') { put('w:' + mrand.pick(['lightning', 'orb', 'crossbow', 'fire']), 1); put('power'); put(G.runes ? 'crystal' : 'range'); put('gem', 2); put('heart'); }
  else if (c.kind === 'secret') { put('gem', 3); put('w:' + relicPick(mrand.pick(WPICKS))); put('gold', 2); }
  else {
    const r = mrand.next();
    if (r < .3) put('gold', 4); else if (r < .5) put('w:' + relicPick(mrand.pick(WPICKS))); else if (r < .65) put('gem', 2); else if (r < .8) { put('heart'); put(G.runes && !canRefill() ? 'power' : 'arrows'); put('crystal'); } else if (r < .92) put(mrand.pick(['power', G.runes ? 'power' : 'range', 'boots', 'shieldrune', 'haste', 'frenzy', 'magnet'])); else put('hourglass');
  }
}

// ---------- players ----------
function makePlayer(i, cls, cos, ai) {
  const c = CLASSES[cls], s = STARTS[i % 4];
  return {
    isPlayer: true, id: i, ai, cls, cos, cl: c, coldRes: c.coldRes || 1, fireRes: c.fireRes || 0, frenzy: 0, magnet: 0, atkBuf: 0, atkDur: .2, atkW: null, flip: 0, attackHeld: false, x: s.x * TS + 8, y: s.y * TS + 8, dir: 2, hp: CFG.hp, maxhp: CFG.hp,
    stones: CFG.stones.start, aw: null, stoneCd: 0, uses: 0, envCd: 0, dodge: 0, armor: 0, bark: 0, root: 0, chill: 0, ccRes: 0, poison: 0, spBuf: 0, spLvl: 0, atkLvl: 0, charge: 0, sCharge: 0, spHeld: false, blockWas: false, parryW: 0, noParry: 0, plan: null, planGap: 0, score: 0, weapons: c.start.slice(), wi: 0,
    mana: CFG.mana, regen: c.regen || 4, speed: c.speed || 1, chestT: c.chest || .85, shieldMax: c.shield || 100, shieldE: c.shield || 100, shieldBreak: 0,
    boots: 0, power: 0, rangeB: 0, sh: 0, haste: 0, slow: 0, inv: 1.5, cd: 0, atkT: 0, flash: 0, frozen: 0, blocking: false, key: null, alive: true, out: false, escaped: false,
    respawnT: 0, anim: 0, opening: null, safeX: s.x * TS + 8, safeY: s.y * TS + 8, stats: { kills: 0, deaths: 0, gold: 0, gems: 0, chests: 0, secrets: 0, attacks: 0, hurt: 0 },
    aiT: Math.random() * .3, aiGoal: null, aiPath: null, stuckT: 0, lastX: 0, lastY: 0, aiBlockT: 0, aiSkill: .6 + Math.random() * .4
  };
}
function humanControl() {
  const [mx, my] = Input.vec();
  return { mx, my, attack: Input.down('attack'), block: Input.down('block'), swap: Input.pressed('nextw') ? 1 : Input.pressed('prevw') ? -1 : 0, spec: Input.down('swap'), alt: Input.down('alt'), interact: Input.pressed('interact'), use: Input.down('interact'), tgt: Input.down('tgt'), lockt: Input.pressed('lockt') };
}
// ---------- auto lock-on: the foe a warrior's blows, shots and guard turn to, at its exact angle ----------
// what each warrior is locked on to: tg the target now, pin one chosen by hand, at a CPU's aim. Kept apart from the warrior, so nothing is saved or sent
const LOCKS = new WeakMap(), lockOf = p => { let o = LOCKS.get(p); if (!o || o.g !== G) LOCKS.set(p, o = { g: G, tg: null, pin: null, v: 0, at: null }); return o; };
const standing = e => !!(e && (e.isPlayer ? e.alive && !e.escaped : e.hp > 0 && !e.gone));
const lockOn = p => !p.ai && !!(lockOf(p).pin || !p.lockOff && (typeof DISP === 'undefined' || DISP.alock !== 0));
function lockFoes(p, tiles) {
  const foes = [], R = (tiles || 7) * TS;
  for (const e of G.enemies) if (e.hp > 0 && e.st !== 'dormant' && !e.hidden && !e.portalClosed && !ours(p, e)) foes.push(e);
  for (const q of G.players) if (q !== p && q.alive && !q.escaped && !q.aw && !allied(p, q) && !(q.out) && !unseen(q)) foes.push(q);
  return foes.filter(e => { const d = Math.hypot(e.x - p.x, e.y - p.y); return d <= R && d >= 1 && sightClear(tx(p), ty(p), tx(e), ty(e)); }).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
}
function cycleTarget(p) {   // RT tap: pin the next foe in reach, nearest first
  const L = lockOf(p), f = lockFoes(p, 9); if (!f.length) { L.pin = null; return; }
  L.pin = f[(f.indexOf(L.pin) + 1) % f.length]; L.tg = L.pin; L.v = G.time + 1.5; sfx('menu');
}
// the best target within so many tiles: near, on the side the stick points to, and with a clear line. Stays with the one it has unless another is plainly better
function lockScan(p, tiles) {
  const L = lockOf(p), foes = lockFoes(p, Math.max(tiles, L.pin ? 9 : 0)), sm = Math.hypot(p.wantX || 0, p.wantY || 0), a = aimOf(p), ux = sm > .3 ? p.wantX / sm : DX[a] * DSP[a], uy = sm > .3 ? p.wantY / sm : DY[a] * DSP[a], w = sm > .3 ? 20 : 6; let best = null, bs = 1e9;
  if (L.pin && !standing(L.pin)) L.pin = null;
  for (const e of foes) {
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy); if (d > tiles * TS + hwOf(e) && L.pin !== e) continue;
    const s = d + (1 - (dx * ux + dy * uy) / d) * w - (L.tg === e ? 20 : 0) - (L.pin === e ? 1000 : 0) + (e.guardian || e.boss ? -6 : 0) + (d > 24 && !rayClear(p.x, p.y, e.x, e.y) ? 60 : 0) + (G.hunt && e.my !== undefined && Hunter.ready(e) ? 90 : 0);   // a Mystic that is ready to be caught is the last to be struck
    if (s < bs) { bs = s; best = e; }
  }
  L.tg = best; if (best) L.v = G.time + .6; return best;
}
function takeAim(p, tiles) { const e = lockScan(p, tiles); if (!e) return false; setAim(p, dirTo360(e.x - p.x, e.y - p.y)); p.aimLock = true; return true; }
// how far off a foe may be for this button: a sword does not turn to someone across the room, a bow does
function lockReach(p, slots) { let r = 0; for (const s of slots) { const ab = abilityFor(p, s), q = reachOf(ab); r = Math.max(r, ab.cat === 'ult' ? 6 : q.line, Math.min(7, q.around)); } return clamp(r + (r < 3 ? 1.5 : .5), 2.5, 10); }
const MAGNETIC = { gold: 1, gem: 1, heart: 1, arrows: 1, crystal: 1 };
function updatePlayer(p, dt) {
  if (!p.alive) { if (!p.out && p.respawnT > 0) { p.respawnT -= dt; if (p.respawnT <= 0) respawn(p); } return; }
  if (p.escaped) return;
  p.inv = Math.max(0, p.inv - dt); p.cd = Math.max(0, p.cd - dt); p.atkT = Math.max(0, p.atkT - dt); p.flash = Math.max(0, p.flash - dt); if (p.powT > 0) p.powT = Math.max(0, p.powT - dt); if (p.rangeB && G.runes) migratePower(p);
  p.frenzy = Math.max(0, p.frenzy - dt); p.magnet = Math.max(0, p.magnet - dt); p.atkBuf = Math.max(0, p.atkBuf - dt); if (p.cl.slowDecay && p.slow > 0) p.slow = Math.max(0, p.slow - dt * p.cl.slowDecay);
  p.sh = Math.max(0, p.sh - dt); p.haste = Math.max(0, p.haste - dt); p.slow = Math.max(0, p.slow - dt); p.frozen = Math.max(0, p.frozen - dt);
  if (p.vnm > 0) p.vnm -= dt; if (p.hex > 0) p.hex -= dt; else p.mana = Math.min(100, p.mana + p.regen * dt);   // a haunting or a curse stops mana coming back
  p.envCd = Math.max(0, p.envCd - dt); combatTimers(p, dt);
  if (p.poison > 0) { p.poison -= dt / (p.rg && p.rg.has('wild17') ? .65 : 1); p.poT = (p.poT || 0) + dt; if (p.poT >= 1) { p.poT = 0; if (p.sh <= 0) { const bite = G.house && G.house.id === 'tough' ? 1 : G.teams ? 2 : 3; p.hp -= G.ease && p.ours ? Math.max(1, Math.round(bite * G.ease.harm)) : bite; p.flash = .2; sfx('hurt'); if (p.hp <= 0) { killPlayer(p, null, 'poison'); return; } } } }
  if (p.shieldBreak > 0) { p.shieldBreak -= dt; if (p.shieldBreak <= 0) p.shieldE = p.shieldMax * .5; } else if (!p.blocking) { p.guardT = Math.max(0, (p.guardT || 0) - dt); if (!p.guardT) p.shieldE = Math.min(p.shieldMax, p.shieldE + 15 * dt * (p.rg ? Rare.mend(p) : 1)); }
  const ctl = p.ai ? aiControl(p, dt) : humanControl.call(p);
  if (!p.ai) useHand(p, ctl);
  const canAct = p.frozen <= 0 && !(p.ultT > 0);
  p.noParry = Math.max(0, p.noParry - dt); p.parryW = Math.max(0, p.parryW - dt);
  // Guard Stance: a pinned (locked-on) foe + defend held = a stronger guard that always faces the foe
  { const pin = lockOf(p).pin, was = p.stance; p.stance = !!(!p.ai && ctl.block && canAct && standing(pin) && p.shieldBreak <= 0 && p.shieldE > 0 && Math.hypot(pin.x - p.x, pin.y - p.y) <= 7 * TS);
    if (p.stance && !was) { floatText(p.x, p.y - 16, 'GUARD STANCE', 2); sfx('block'); } }
  if (ctl.block && canAct && lockOn(p)) takeAim(p, 5);   // a guard, a leap back or a sidestep reckons from the exact way to the nearest foe
  p.blocking = defendPress(p, ctl, dt);
  if (ctl.block && !heldDef(p)) { p.chLock = true; p.sLock = true; p.charge = 0; p.sCharge = 0; }
  // hold attack to lock aim: strafe and back-pedal without turning
  if (ctl.attack && canAct && !p.blocking && !p.ai) p.holdT = (p.holdT || 0) + dt; else p.holdT = 0;
  p.aimLock = p.holdT > .18;
  // target keys: R1 turns auto lock-on on/off; RT taps switch the target, holding RT stays on it
  if (!p.ai) {
    if (ctl.lockt) { p.lockOff = !p.lockOff; if (p.lockOff) lockOf(p).pin = null; floatText(p.x, p.y - 16, p.lockOff ? 'AUTO LOCK OFF' : 'AUTO LOCK ON', 2); sfx('menu'); }
    if (ctl.tgt) { p.tgtT = (p.tgtT || 0) + dt; if (p.tgtT > .25 && canAct && !p.blocking && takeAim(p, 9)) lockOf(p).pin = lockOf(p).tg; }
    else { if (p.tgtT > 0 && p.tgtT <= .25) cycleTarget(p); p.tgtT = 0; }
  }
  p.wantX = ctl.mx; p.wantY = ctl.my;
  // auto lock-on: any attack or magic button turns you to the best target in reach, at its exact angle, so you only have to position
  if (canAct && !p.blocking && lockOn(p)) { if (ctl.attack || ctl.spec) takeAim(p, lockReach(p, ctl.attack ? ['normal', 'charged'] : ['magic', 'cmagic'])); else if (!ctl.tgt) lockScan(p, 7); }
  let mx = ctl.mx, my = ctl.my;
  // with nobody to lock on to, the stick or keys point attacks and spells, at any angle (frozen while aim-lock or block is held)
  if ((mx || my) && canAct && !p.blocking && !p.aimLock && !p.ai) p.aim = stickDir(mx, my);
  if (!canAct || p.root > 0) { if (canAct && !p.blocking && (mx || my)) p.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 1 : 3) : (my > 0 ? 2 : 0); mx = my = 0; }
  if (p.blocking && G.runes && defOf(p).still) mx = my = 0;   // solid stone does not walk
  if (mx || my) {
    let nd = p.dir;
    const ax = Math.abs(mx), ay = Math.abs(my);
    if (mx && my) {
      // analog stick: follow the dominant axis; diagonal: turn onto the other axis, unless that way is walled
      const hd = mx > 0 ? 1 : 3, vd = my > 0 ? 2 : 0, curH = p.dir === 1 || p.dir === 3;
      if (Math.abs(ax - ay) > .3) { nd = ax > ay ? hd : vd; mx = DX[nd]; my = DY[nd]; }
      else {
        const openH = !blocked(p.x + DX[hd] * 2, p.y, 5), openV = !blocked(p.x, p.y + DY[vd] * 2, 5);
        if (openH !== openV) { nd = openH ? hd : vd; mx = DX[nd]; my = DY[nd]; }
        else { if (p.dir !== hd && p.dir !== vd) nd = curH ? vd : hd; mx = DX[hd]; my = DY[vd]; }
      }
    }
    else nd = my < 0 ? 0 : mx > 0 ? 1 : my > 0 ? 2 : 3;
    mx = Math.sign(mx); my = Math.sign(my);
    if (mx && my) { mx *= Math.SQRT1_2; my *= Math.SQRT1_2; }
    if (!p.blocking && !p.aimLock) p.dir = nd;
    const sp = 64 * p.speed * (1 + .09 * p.boots) * (p.haste > 0 ? 1.35 : 1) * (p.slow > 0 ? .55 : 1) * (p.chill > 0 ? .75 : 1) * (p.rg ? Rare.drag(p) : 1) * (G.ground ? Terrain.drag(p) : 1) * (p.aw ? CFG.awaken.speed : 1) * (underGuard(p, 'quick') ? 1.65 : 1) * (G.legend ? Legends.stride(p) : 1) * (p.blocking ? .55 : p.aimLock ? .8 : 1) * ((p.charge > .12 || p.sCharge > .12) ? CFG.chargeSlow : 1);
    const ox = p.x, oy = p.y;
    moveEnt(p, mx * sp * dt, my * sp * dt, 5);
    if (G.ground && !p.ai) Terrain.moved(p, mx, my, sp);   // computer warriors keep their footing
    // lane assist: in a corridor, ease onto the lane centre so you never snag on a wall edge
    if (!p.ai) {
      if (mx && !my) { const off = (Math.floor(p.y / TS) * TS + 8) - p.y, ty0 = Math.floor(p.y / TS), cx0 = Math.floor(p.x / TS); if (Math.abs(off) > .05 && Math.abs(off) <= 4 && (solidT(cx0, ty0 - 1) || solidT(cx0, ty0 + 1))) { const st = Math.sign(off) * Math.min(Math.abs(off), sp * dt * .6); if (!blocked(p.x, p.y + st, 5)) p.y += st; } }
      else if (my && !mx) { const off = (Math.floor(p.x / TS) * TS + 8) - p.x, tx0 = Math.floor(p.x / TS), cy0 = Math.floor(p.y / TS); if (Math.abs(off) > .05 && Math.abs(off) <= 4 && (solidT(tx0 - 1, cy0) || solidT(tx0 + 1, cy0))) { const st = Math.sign(off) * Math.min(Math.abs(off), sp * dt * .6); if (!blocked(p.x + st, p.y, 5)) p.x += st; } }
    }
    p.anim += dt; if (p.opening && (Math.abs(p.x - ox) + Math.abs(p.y - oy) > .5)) p.opening = null;
  } else { p.anim = 0; if (G.ground) Terrain.slide(p, dt); }
  combatInput(p, ctl, canAct, dt);
  if (canAct && ctl.swap && !(G.coop && !p.ai)) cycleWeapon(p, ctl.swap);
  p.useHeld = canAct && !!ctl.interact;
  if (G.hunt) Hunter.hand(p, ctl, canAct, dt); else if (canAct && ctl.interact && !(typeof MysticArms !== 'undefined' && MysticArms.near(p))) { if (!(G.surprise && typeof Surprise !== 'undefined' && Surprise.use(p)) && !(G.secret && Secrets.use(p)) && !(G.echo && Echoes.use(p))) interact(p); }
  if (p.opening && p.opening.c.seal !== undefined) Seals.turning(p); if (p.opening && p.opening.c.cell !== undefined) Jail.turning(p); if (p.opening && p.opening.c.brk !== undefined) Breakout.turning(p);
  if (p.opening) { p.opening.t -= dt; if (p.opening.t <= 0) { const c = p.opening.c; p.opening = null; if (c.seal !== undefined) Seals.turned(p, c.seal); else if (c.cell !== undefined) Jail.turned(p, c.cell); else if (c.brk !== undefined) Breakout.turned(p, c.brk); else openChest(p, c); } }
  // tile interactions
  const px = tx(p), py = ty(p), t = tileAt(px, py);
  if (t === T.PIT) { rescue(p); return; }   // never harmed: set back beside it
  else if (!G.haz[idx(px, py)]) { p.safeX = px * TS + 8; p.safeY = py * TS + 8; }
  if (G.seals) Seals.gate(p, dt); else if (G.jail) Jail.gate(p, dt); else if (G.brk) Breakout.gate(p, dt); else if (t === T.EXIT && G.exitOpen && Math.abs(p.x - (px * TS + 8)) < 6 && Math.abs(p.y - (py * TS + 8)) < 6) tryEscape(p);
  if (p.key === 'gold' || true) { const ax = px + DX[p.dir], ay = py + DY[p.dir]; if (p.key === 'gold' && tileAt(ax, ay) === T.DOOR && (ctl.mx || ctl.my)) { setTile(ax, ay, T.FLOOR); p.key = null; sfx('door'); announce('THE VAULT IS OPEN!', 2.5); G.fx.push({ k: 'dust', x: ax * TS + 8, y: ay * TS + 8, t: .4 }); } }
  if (!p.ai && p.key !== 'gold' && (ctl.mx || ctl.my) && !(p.lockT > G.time) && tileAt(px + DX[p.dir], py + DY[p.dir]) === T.DOOR && !G.adv) { p.lockT = G.time + 1.5; sfx('locked'); }      // rattling the vault door without its key
  for (const s of G.W.secrets) if (!s.found && s.x === px && s.y === py) { s.found = true; addScore(p, 500, true); p.stats.secrets++; announce('SECRET CHAMBER FOUND!', 2); sfx('secret'); }
  if (p.magnet > 0 && !(G.rush && Vaults.onBank(px, py))) for (const it of G.items) { if (!MAGNETIC[it.type]) continue; const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy); if (d < 72 && d > 1) { it.x += dx / d * 150 * dt; it.y += dy / d * 150 * dt; } }
  for (let i = G.items.length - 1; i >= 0; i--) { const it = G.items[i]; if (G.rush && Vaults.mine(it)) continue; if (Math.abs(it.x - p.x) < 9 && Math.abs(it.y - p.y) < 9 && collect(p, it)) G.items.splice(i, 1); }
}
function tryEscape(p) {
  if (G.mode === 'key' && p.key !== 'mystic') { if (!p.warnedKey) { floatText(p.x, p.y - 14, 'NEED MYSTIC KEY', 2); p.warnedKey = 1; setTimeout(() => p.warnedKey = 0, 2000); } return; }
  p.escaped = true; p.escT = G.time; addScore(p, 1000, true); sfx('win'); announce(PNAME(p) + ' ESCAPED!', 2.5);
  if (G.mode === 'key') G.winner = p;
}
// each weapon has its own button: main always swings the warrior's own, alternate always the picked-up one
function useHand(p, ctl) {
  if (ctl.alt && !p.aw && p.weapons.length > 1) { p.wi = 1; ctl.attack = true; }
  else if (ctl.attack) p.wi = 0;
}
function interact(p) {
  let best = null, bd = 99;
  for (const c of G.W.chests) if (c.state === 0) { const d = Math.hypot(c.x * TS + 8 - p.x, c.y * TS + 8 - p.y); if (d < 18 && d < bd) { bd = d; best = c; } }
  if (best) { p.opening = { c: best, t: p.chestT }; sfx('menu'); return; }
  if (G.adv) { Adventure.interact(p); return; }
  if (G.seals && Seals.use(p)) return;
  if (G.rush && Vaults.use(p)) return;
  if (G.jail && Jail.use(p)) return;
  if (G.brk && Breakout.use(p)) return;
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
    if (s.state === 'dormant') { if (!canSpawnMore()) { s.t = 3; continue; } s.state = 'warning'; s.t = 1.5; sfx('monster_spawn'); }
    else if (s.state === 'warning') { s.state = 'spawning'; s.t = .6; }
    else if (s.state === 'spawning') { spawnFromSpawner(s); s.state = 'cooldown'; s.t = (G.frenzy ? 6 : 10 + Math.random() * 6) / crowdOf(); }
    else { s.state = 'dormant'; s.t = (G.frenzy ? 3 + Math.random() * 5 : 8 + Math.random() * 14) / crowdOf(); }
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
    if (tr.type === 'gate') { setTile(tr.x, tr.y, T.GATEC); sfx('gate'); entsInTile(tr.x, tr.y, e => { hurt(e, 4, tr.x * TS + 8, tr.y * TS + 8, null, 'void'); if (!e.isPlayer) { } else if (e.alive) { const d = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, b]) => !shutT(tr.x + a, tr.y + b)); if (d) { e.x = (tr.x + d[0]) * TS + 8; e.y = (tr.y + d[1]) * TS + 8; } } }); }
  }
  else if (tr.s === 'active') { tr.s = 'recover'; tr.t = cfg.rec; if (tr.type === 'gate') setTile(tr.x, tr.y, T.GATEO); }
  else { tr.s = 'dormant'; tr.t = cfg.dorm * hot * (.85 + Math.random() * .3); }
}
function updateTraps(dt) {
  const lead = G.players[G.me];
  for (const tr of G.W.traps) {
    if (G.adv && Adventure.far(tr.x, tr.y, lead)) continue;   // in a large dungeon only the traps around the party run
    if (tr.type === 'fall') {
      if (tr.s === undefined) tr.s = 'solid';
      if (tr.s === 'solid') { for (const p of G.players) if (p.alive && !p.escaped && tx(p) === tr.x && ty(p) === tr.y) { tr.s = 'cracking'; tr.t = .9; sfx('spike'); } for (const e of G.enemies) if (e.sz >= 2 && tx(e) === tr.x && ty(e) === tr.y) { tr.s = 'cracking'; tr.t = .9; } }
      else if (tr.s === 'cracking') { tr.t -= dt; if (tr.t <= 0) { tr.s = 'gone'; tr.t = HOLE_T; openHole(tr.x, tr.y); sfx('collapse'); G.fx.push({ k: 'dust', x: tr.x * TS + 8, y: tr.y * TS + 8, t: .4 }); } }
      else if (tr.s === 'gone') { tr.t -= dt; if (tr.t <= 0) { tr.s = 'solid'; setTile(tr.x, tr.y, T.FLOOR); G.fx.push({ k: 'dust', x: tr.x * TS + 8, y: tr.y * TS + 8, t: .3 }); } }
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
  if (G.seals) Realms.danger();
}
const tx_ok = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

// ---------- projectiles, fires, orbs ----------
function updateProjs(dt) {
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const q = G.projs[i];
    if (q.home) { let best = null, bd = 80; const pick = o => { const d = Math.hypot(o.x - q.x, o.y - q.y); if (d < bd) { bd = d; best = o; } }; for (const e of G.enemies) if (!ours(q.own, e)) pick(e); for (const o of G.players) if (o !== q.own && o.alive && !o.escaped && !unseen(o) && !(G.runes && allied(q.own, o))) pick(o);
      if (best) { const sp = Math.hypot(q.vx, q.vy), a = Math.atan2(best.y - q.y, best.x - q.x), ca = Math.atan2(q.vy, q.vx); let da = ((a - ca + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; da = Math.max(-q.home * dt, Math.min(q.home * dt, da)); q.vx = Math.cos(ca + da) * sp; q.vy = Math.sin(ca + da) * sp; } }
    if (q.a) { if (!stepAbilityProj(q, dt)) G.projs.splice(i, 1); continue; }
    const sx = q.vx * dt, sy = q.vy * dt;
    q.x += sx; q.y += sy; q.rng -= Math.abs(sx) + Math.abs(sy);
    let dead = q.rng <= 0;
    const x = Math.floor(q.x / TS), y = Math.floor(q.y / TS), t = tileAt(x, y);
    if (SOLID[t]) {
      if (t === T.CRATE || t === T.BARREL) breakTile(x, y, q.own); else if (t === T.CRACK && q.brk >= 2) breakTile(x, y, q.own);
      dead = true; if (q.kind === 'ice') G.fx.push({ k: 'spark', x: q.x, y: q.y, t: .15 });
    }
    if (!dead) {
      if (q.team === 'p') for (const e of G.enemies.slice()) if (!ours(q.own, e) && Math.abs(e.x - q.x) < e.hw + 3 && Math.abs(e.y - q.y) < e.hw + 3) { hurt(e, q.dmg, q.x - q.vx, q.y - q.vy, q.own, q.kind, q.frz); dead = true; break; }
      if (G.royale && q.team === 'e') for (const e of G.enemies.slice()) if (Royale.feud(q, e) && Math.abs(e.x - q.x) < e.hw + 3 && Math.abs(e.y - q.y) < e.hw + 3) { Royale.claw(q, e, q.dmg); dead = true; break; }
      if (!dead) for (const p of G.players) {
        if (p === q.own || !p.alive || p.escaped || allied(q.own, p) || q.team === 'e' && ours(p, q)) continue;
        if (Math.abs(p.x - q.x) < 7 && Math.abs(p.y - q.y) < 7) {
          if (G.runes && !p.aw) { const g = guardShot(p, q); if (g === 1) break; if (g) { dead = true; break; } }
          if (!G.runes && p.blocking && p.parryW > 0 && q.kind !== 'fire' && kitOf(p).def.t === 'mirror' ) { q.vx = -q.vx; q.vy = -q.vy; q.own = p; q.team = 'p'; q.dmg += 1; p.parryW = 0; sfx('block'); floatText(p.x, p.y - 14, 'REFLECT!', 2); G.fx.push({ k: 'ring', x: q.x, y: q.y, t: .35 }); break; }
          hurt(p, q.dmg, q.x - q.vx, q.y - q.vy, q.own, q.kind, q.frz); if (q.team === 'e' && q.lord >= 0 && !p.alive) Royale.credit(q.lord, p); dead = true; break; }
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
    if (STARTS.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 4)) continue; if (G.W.keep && G.W.keep.has(idx(x, y))) continue;
    if (near && Math.abs(x - 23) + Math.abs(y - 16) > 12) continue;
    pool.push([x, y]);
  }
  return pool;
}
function dropContent(kind) {
  const pick = a => mrand.pick(a);
  switch (kind) {
    case 'supply': return [pick(['arrows', 'heart', 'crystal']), pick(['arrows', 'heart', 'crystal'])].map(t => t === 'arrows' && G.runes && !canRefill() ? scarce('power') : t);
    case 'weapon': return ['w:' + pick(WPICKS)];
    case 'treasure': { const r = ['gold', 'gold', 'gem', 'gem']; if (mrand.chance(.2)) r.push('relic'); return r; }
    case 'armor': return ['shieldrune', scarce('shieldrune')];
    case 'legendary': return ['w:' + pick(['lightning', 'orb', 'crossbow']), scarce('power'), G.runes ? 'crystal' : 'range'];
    case 'stone': return ['stone'];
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
  G.drops.push({ tx: x, ty: y, t: warn || 3, ph: 0, kind, content: kind === 'royal' ? null : dropContent(kind) }); sfx('drop_warn');
}
function updateDrops(dt) {
  for (let i = G.drops.length - 1; i >= 0; i--) {
    const d = G.drops[i]; d.t -= dt;
    if (d.ph === 0 && d.t <= 0) { d.ph = 1; d.t = .6; sfx('drop'); }
    else if (d.ph === 1 && d.t <= 0) {
      if (d.kind === 'royal') G.W.chests.push({ x: d.tx, y: d.ty, state: 0, kind: 'royal' });
      else for (const c of d.content) { if (c.startsWith('key:')) tileItem('key', d.tx, d.ty).k = c.slice(4); else tileItem(c, d.tx, d.ty, d.content.length > 1); }
      G.fx.push({ k: 'boom', x: d.tx * TS + 8, y: d.ty * TS + 8, t: .3 }); G.drops.splice(i, 1); sfx('drop_land');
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
  return s.sort((a, b) => a[0] - b[0]);
}
function directorEvent(e) {
  switch (e[1]) {
    case 'drop': addDrop(e[2], false); if (e[2] !== 'royal') announce('MYSTIC DROP INCOMING!', 2); else announce('A ROYAL CHEST APPROACHES!', 2.5); break;
    case 'awake': announce('THE DEAD HAVE AWAKENED!', 3); for (const s of G.W.spawners) if (!s.sealed) { s.state = 'dormant'; s.t = Math.random() * 1.5; } break;
    case 'goldkey': announce('A GOLDEN KEY HAS APPEARED!', 3); addDrop('key', true, 3); break;
    case 'event':
      if (e[2] === 'storm') { announce('TREASURE STORM!', 3); for (let i = 0; i < 8; i++) addDrop(mrand.chance(.4) ? 'treasure' : 'supply', false, 2 + i * .35); }
      else { announce('THE DUNGEON IS BURNING!', 3); G.burn = 25; for (const t of G.W.traps) if (t.type === 'vent') t.hot = true; }
      break;
    case 'guardian': spawnGuardian(); break;
    case 'final': announce('THE FINAL MINUTE!', 3.5); G.frenzy = true; for (const s of G.W.spawners) if (!s.sealed && s.state === 'dormant') s.t = Math.random() * 3; if (G.mode === 'rush' && !G.rush) { G.exitOpen = true; G.redrawAll(); setTimeout(() => announce('THE EXIT IS OPEN!', 2.5), 3600); } break;
  }
}
function updateDirector(dt) {
  while (G.sched.length && G.time >= G.sched[0][0]) directorEvent(G.sched.shift());
  if (G.burn > 0) { G.burn -= dt; G.burnT -= dt; if (G.burnT <= 0) { G.burnT = 1.6; const pl = dropPool(false); if (pl.length) { const [x, y] = mrand.pick(pl); G.fires.push({ tx: x, ty: y, t: 3, delay: 1.0, own: null }); } if (G.burn <= 0) for (const t of G.W.traps) t.hot = false; } }
  G.extraDropT -= dt; if (G.extraDropT <= 0 && G.time > 15) { G.extraDropT = 26 + mrand.next() * 16; addDrop(mrand.pick(['supply', 'treasure', 'weapon', 'supply', 'mystery']), false); }
  G.stoneT -= dt; if (G.stoneT <= 0) { G.stoneT = (CFG.stones.dropMin + mrand.next() * (CFG.stones.dropMax - CFG.stones.dropMin)) / lean(); if (canStone()) { addDrop('stone', mrand.chance(.5)); announce('MYSTIC STONE INCOMING!', 2.2); sfx('stone_fall'); } }
  // keep a minimum population
  G.popT -= dt; if (G.popT <= 0) { G.popT = 6; if ((G.hunt ? Hunter.foes() : G.royale ? Royale.wild() : G.enemies.length) < (G.teams && G.stage ? ROYALE.war.few : G.teams && G.royale ? ROYALE.war.few : 5)) { const s = G.W.spawners.filter(s => !s.sealed && s.state === 'dormant'); if (s.length) mrand.pick(s).t = 0; } }
}

// ---------- AI warriors ----------
function aiPass(p) {
  const canCrack = canBreakStone(p);
  return (x, y) => {
    const t = tileAt(x, y);
    if (G.mines.length && G.mines.some(m => m.tx === x && m.ty === y && m.own !== p && m.arm <= 0)) return false;
    if (t === T.WALL || t === T.SPAWN || t === T.ARROW || t === T.GATEC || t === T.PIT || t >= T.SEAL) return false;
    if (t === T.CRACK) return canCrack; if (t === T.DOOR) return p.key === 'gold';
    if (G.haz[idx(x, y)] >= 1) return false;
    return true;
  };
}
// companions leave a rune to a weaker friend who is close to it
const wantsRune = (p, it) => powerOf(p) < CFG.power.max && !(G.coop && G.players.some(q => q !== p && q.team === p.team && q.alive && !q.escaped && powerOf(q) < powerOf(p) && Math.abs(q.x - it.x) + Math.abs(q.y - it.y) < 10 * TS));
function hasWeapon(p, id) { return p.weapons.indexOf(id); }
function canBreakStone(p) { const a = abilityFor(p, 'charged'); return (a.brk || 1) * (a.sd || 1) >= 2; }
// run from awakened rivals: pick ground I reach before they do, far from them and out of their line
function aiFlee(p, pass) {
  const foes = G.players.filter(q => q !== p && q.aw && q.alive && !q.escaped && !allied(p, q));
  if (!foes.length) return false;
  const x = tx(p), y = ty(p), walk = (a, b) => !solidT(a, b) && tileAt(a, b) !== T.PIT;
  const F = foes.map(q => ({ q, R: bfs(tx(q), ty(q), walk, 40) }));
  const near = new Int16Array(MW * MH).fill(40); for (const f of F) { const D = f.R.dist; for (let i = 0; i < D.length; i++) if (D[i] >= 0 && D[i] < near[i]) near[i] = D[i]; } const threat = (a, b) => near[idx(a, b)];   // how soon the nearest of them could stand there
  const here = threat(x, y); if (here > CFG.awaken.fear) return false;
  const B = bfs(x, y, (a, b) => pass(a, b) && threat(a, b) > Math.min(2, here - 1), 16);
  let best = null, bs = -1e9;
  for (let b = 1; b < MH - 1; b++) for (let a = 1; a < MW - 1; a++) {
    const d = B.dist[idx(a, b)]; if (d < 0) continue;
    const t = threat(a, b), seen = F.some(f => (a === tx(f.q) || b === ty(f.q)) && sightClear(tx(f.q), ty(f.q), a, b));
    let exits = 0; for (let k = 0; k < 4; k++) if (walk(a + DX[k], b + DY[k])) exits++;
    const s = t - .35 * d - (seen ? 4 : 0) - (d >= t ? 8 : 0) + (exits > 1 ? 1.5 : -2);
    if (s > bs) { bs = s; best = { x: a, y: b, d, kind: 'flee' }; }
  }
  if (!best) return false;
  p.aiGoal = best; const path = []; let c = idx(best.x, best.y);
  while (c >= 0 && c !== idx(x, y)) { path.push([c % MW, (c / MW) | 0]); c = B.par[c]; }
  p.aiPath = path.reverse(); return true;
}
function aiThink(p) {
  const x = tx(p), y = ty(p), pass = aiPass(p);
  if (G.coop && p.team === 0) return allyThink(p);
  if (!p.aw && aiFlee(p, pass)) return;
  const B = bfs(x, y, pass, G.seals || G.rush || G.hunt || G.jail || G.brk || G.lms || G.siege || G.royale ? 220 : 70);
  let best = null, bs = 0;
  const reach = (gx, gy) => B.dist[idx(gx, gy)];
  const consider = (gx, gy, val, d2) => { const d = reach(gx, gy); if (d < 0) return; const s = val / (d + 4) * (.8 + Math.random() * .4); if (s > bs) { bs = s; best = { x: gx, y: gy, d, kind: d2 }; } };
  for (const it of G.items) {
    const gx = Math.floor(it.x / TS), gy = Math.floor(it.y / TS); let v = 0; const t = it.type;
    if (t === 'gold') v = 12; else if (t === 'gem') v = 40; else if (t === 'relic') v = 90; else if (t === 'heart') v = p.hp < p.maxhp ? 30 + (p.maxhp - p.hp) * 15 : 0;
    else if (t === 'stone') v = (p.aw || p.stones >= 3 || (it.from === p && it.lockT > 0)) ? 0 : 120 + p.stones * 90; else if (t === 'arrows') v = p.weapons[1] && EQUIP[p.weapons[1]].ammo ? 20 : 0; else if (t === 'crystal') v = p.mana < 50 ? 25 : 4;
    else if (t === 'boots') v = 22; else if (t === 'power' || t === 'range') v = !G.runes ? 22 : wantsRune(p, it) ? 70 : 0; else if (t === 'shieldrune') v = 15; else if (t === 'divine') v = 45; else if (t === 'hourglass') v = Hour.on() ? (G.dur + G.bonusTime - G.time < 60 ? 160 : 50) : 8; else if (t === 'haste' || t === 'frenzy' || t === 'magnet') v = 20;
    else if (t === 'key') v = it.k === 'mystic' ? 60 : p.key ? 0 : 80; else if (t === 'cursed') v = 6;
    else if (t === 'mw') v = p.aw || MysticArms.held(p) ? 0 : 130; else if (t === 'pu') v = it.k === 'reserve' && p.mana >= 100 ? 0 : 30;
    else if (t.startsWith('w:')) v = typeof MysticArms !== 'undefined' && MysticArms.held(p) ? 0 : hasWeapon(p, t.slice(2)) >= 0 ? 6 : 38;
    if (v) consider(gx, gy, v, 'item');
  }
  for (const c of G.W.chests) if (c.state === 0) consider(c.x, c.y, 70, 'chest');
  for (const s of G.W.secrets) if (!s.found && canBreakStone(p)) consider(s.x, s.y, 55, 'secret');
  if (p.key === 'gold') consider(VAULT.door.x, VAULT.door.y, 120, 'door');
  if (G.exitOpen && !G.seals && !G.jail && !G.brk) { const left = G.dur + G.bonusTime - G.time; consider(G.W.exit.x, G.W.exit.y, left < 45 ? 260 : 25, 'exit'); }
  for (const e of G.enemies) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < 100 && e.my === undefined && !e.altar && !ours(p, e)) consider(tx(e), ty(e), e.elite ? 25 : 28 * p.aiSkill, 'fight'); }
  for (const q of G.players) if (q !== p && q.alive && !q.escaped && !allied(p, q)) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (q.aw && !p.aw) continue;   // leave an awakened rival alone
    if (p.aw && !q.aw) consider(tx(q), ty(q), 320 * p.aiSkill, 'fight');   // hunt, whatever my health
    else if (!p.aw && (d < 140 || q.stones === 2) && p.hp >= 45) consider(tx(q), ty(q), (38 + (q.stones === 2 ? 70 : q.stones * 10)) * p.aiSkill, 'fight'); }
  if (G.seals) Seals.ai(p, consider, B); else if (G.rush) Vaults.ai(p, consider, B); else if (G.jail) Jail.ai(p, consider, B); else if (G.brk) Breakout.ai(p, consider, B); else if (G.lms) Stand.ai(p, consider, B); else if (G.teams && G.royale) Royale.wish(p, consider); else if (G.rules && G.rules.ai) G.rules.ai(p, consider);
  p.aiGoal = best;
  p.aiPath = null;
  if (best) {
    const path = []; let c = idx(best.x, best.y);
    while (c >= 0 && c !== idx(x, y)) { path.push([c % MW, (c / MW) | 0]); c = B.par[c]; }
    path.reverse(); p.aiPath = path;
  }
}
function aiControl(p, dt) {
  const ctl = { mx: 0, my: 0, attack: false, spec: false, block: false, swap: 0, interact: false };
  p.aiT -= dt; if (p.aiT <= 0) { p.aiT = .3 + Math.random() * .2; aiThink(p); }
  const px = tx(p), py = ty(p);
  // stuck detection
  p.stuckT += dt; if (p.stuckT > 1.2) { if (Math.abs(p.x - p.lastX) + Math.abs(p.y - p.lastY) < 3) { p.aiT = 0; p.wander = .6; } p.lastX = p.x; p.lastY = p.y; p.stuckT = 0; }
  // combat: hold the planned button, then release it (same rules as a human player)
  p.planGap = Math.max(0, p.planGap - dt);
  if (G.hunt && Hunter.aim(p, ctl, dt)) return ctl;
  if (p.plan) {
    const pl = p.plan; if (pl.tgt) { if (standing(pl.tgt)) { setAim(p, dirTo360(pl.tgt.x - p.x, pl.tgt.y - p.y)); lockOf(p).at = { e: pl.tgt, off: pl.off }; } } else if (pl.face !== undefined) { p.dir = pl.face; p.aim = pl.face; lockOf(p).at = null; }
    ctl[pl.btn] = true; pl.hold -= dt; if (pl.hold <= 0) { p.plan = null; p.planGap = .15 + (1 - p.aiSkill) * .6; }
  } else if (p.planGap <= 0 && p.cd <= .05 && !p.attackHeld && !p.spHeld) {
    let tgt = null, td = 1e9;
    const crew = p.aggr !== undefined && G.stage && p.team === 0, led = crew && G.players.find(q => !q.ai && q.alive && q.team === 0);   // companions: finish weak foes and back up the leader's target
    const look = e => { const d = Math.abs(tx(e) - px) + Math.abs(ty(e) - py) - (e.isPlayer ? 1 : 0) - (crew ? (e.hp < 15 ? 2 : 0) + (led && e === lockOf(led).tg ? 2 : 0) : 0) + (sightClear(px, py, tx(e), ty(e)) ? 0 : 5); if (d < td && d <= 14 && !(e.isPlayer && e.aw)) { td = d; tgt = e; } };   // nobody can hurt an awakened warrior
    for (const e of G.enemies) if ((!G.hunt || !Hunter.spare(p, e)) && !ours(p, e)) look(e);
    for (const q of G.players) if (q !== p && q.alive && !q.escaped && !allied(p, q) && !unseen(q)) look(q);
    if (p.aiGoal && p.aiGoal.kind === 'flee' && td > 2) tgt = null;   // running: only swat what is in the way
    if (tgt && (td > 3 || tgt.st === 'dormant') && p.aiPath && p.aiPath.length && [T.CRATE, T.BARREL, T.CRACK].includes(tileAt(p.aiPath[0][0], p.aiPath[0][1]))) tgt = null;   // something stands in the way: clear it before minding a foe who is not here yet
    if (tgt) { const c = aiChoose(p, tgt); if (G.hunt && c && Hunter.gentle(tgt) && (c.btn !== 'attack' || c.hold > .1)) p.planGap = .12; else if (c && (p.aw || Math.random() < (.35 + .5 * p.aiSkill) * (p.aggr || 1))) p.plan = c; else p.planGap = .2 / (p.aggr || 1); }
  }
  // defend against incoming shots and rivals winding up nearby
  let threat = null;
  const friendly = q => ours(p, q) && q.team === 'e' || allied(p, q.own);
  for (const q of G.projs) if (q.own !== p && !friendly(q)) { const dx = q.x - p.x, dy = q.y - p.y; const v = Math.hypot(q.vx, q.vy) || 1; if (Math.hypot(dx, dy) < 50 && q.vx * dx + q.vy * dy < 0 && Math.abs(dx * q.vy - dy * q.vx) / v < 9) threat = q; }
  if (!threat) for (const q of G.players) if (q !== p && q.alive && (q.charge > .5 || q.sCharge > .5) && !allied(p, q) && Math.hypot(q.x - p.x, q.y - p.y) < 40) threat = q;
  p.dodgeT = Math.max(0, (p.dodgeT || 0) - dt);
  if (threat && !threat.isPlayer && G.coop && p.team === 0 && p.dodgeT <= 0 && Math.random() < (p.dodgeP || 0) * .25) {
    // companions sidestep an incoming shot instead of standing in its lane
    const dx = threat.x - p.x, dy = threat.y - p.y, horiz = Math.abs(dy) < Math.abs(dx), opts = horiz ? [0, 2] : [1, 3];
    const free = opts.filter(d => !solidT(px + DX[d], py + DY[d]) && !G.haz[idx(px + DX[d], py + DY[d])]);
    if (free.length) { p.dodge = free[Math.floor(Math.random() * free.length)]; p.dodgeT = .6; p.dodgeFor = .22; }
  }
  if (threat && p.shieldE > (G.runes ? Math.max(25, DEFENSES[p.cls].cost || 0) : 25) && !(G.runes && p.gCd > 0) && Math.random() < (p.blockP !== undefined && G.coop && p.team === 0 ? p.blockP : .03 * p.aiSkill + .01)) { p.aiBlockT = .35; p.plan = null; setAim(p, dirTo360(threat.x - p.x, threat.y - p.y)); }
  if (unseen(p) && p.gd.t > 1) { ctl.attack = false; ctl.spec = false; p.plan = null; }   // use the smoke to get somewhere
  if (p.aiBlockT > 0) { p.aiBlockT -= dt; ctl.block = true; ctl.attack = false; ctl.spec = false; }
  // navigation
  if ((G.rush || G.hunt || G.jail || G.brk || G.royale) && !(p.aiPath && p.aiPath.length) && p.aiGoal && p.aiGoal.kind === 'item' && !ctl.block) Vaults.reach(p, ctl);
  if (p.aiPath && p.aiPath.length) {
    let [nx, ny] = p.aiPath[0];
    if (nx === px && ny === py) { p.aiPath.shift(); if (p.aiPath.length) [nx, ny] = p.aiPath[0]; else { nx = null; } }
    if (nx !== null) {
      const t = tileAt(nx, ny);
      if (t === T.CRATE || t === T.BARREL || t === T.CRACK) {
        const d = nx > px ? 1 : nx < px ? 3 : ny > py ? 2 : 0; p.dir = d;
        if (!p.plan && p.planGap <= 0 && p.cd <= .05 && !p.attackHeld) p.plan = { btn: 'attack', hold: t === T.CRACK ? chargeTime(p, 'attack') + .06 : .03, face: d };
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
  } else if (p.aiGoal && (p.aiGoal.kind === 'chest' || p.aiGoal.kind === 'seal')) { if (!p.opening) ctl.interact = true; }
  else if ((G.seals || G.jail || G.brk) && p.aiGoal && p.aiGoal.kind === 'exit') { const E = (G.seals || G.jail || G.brk).exit; if (E) { const dx = E.x * TS + 8 - p.x, dy = E.y * TS + 8 - p.y; if (Math.abs(dx) > 3) ctl.mx = Math.sign(dx); else if (Math.abs(dy) > 3) ctl.my = Math.sign(dy); } }   // stand still while the gate unlocks
  else if (p.aggr !== undefined && G.stage && p.team === 0 && p.aiGoal && p.aiGoal.kind !== 'secret') { /* companions hold their spot instead of pacing about */ }
  else { // idle wander
    if (!p.wander || p.wander <= 0) { p.wdir = Math.floor(Math.random() * 4); p.wander = .7 + Math.random(); } p.wander -= dt;
    const d = p.wdir; if (!solidT(px + DX[d], py + DY[d]) && !G.haz[idx(px + DX[d], py + DY[d])]) { ctl.mx = DX[d]; ctl.my = DY[d]; }
  }
  if (p.aiGoal && p.aiGoal.kind === 'secret' && p.aiPath && p.aiPath.length <= 1) { }
  if (p.dodgeFor > 0 && !ctl.block) { p.dodgeFor -= dt; ctl.mx = DX[p.dodge]; ctl.my = DY[p.dodge]; }
  if (p.opening || G.royale && Royale.waking(p)) { ctl.mx = ctl.my = 0; }
  if (p.weapons.length > 1 && p.wi === 0 && !p.aw && Math.random() < .02) ctl.swap = 1;
  return ctl;
}

// ---------- new game / update ----------
// Custom Match (9.85): one change to an Arcade match, said on screen. Anything but Normal keeps no best and posts no score
const HOUSE_RULES = [
  { id: 'normal', name: 'NORMAL' }, { id: 'tough', name: 'TOUGH WARRIORS', say: 'CUSTOM: WARRIORS TAKE HALF HARM' },
  { id: 'horde', name: 'MONSTER HORDE', say: 'CUSTOM: NEARLY TWICE THE MONSTERS', crowd: 1.8 }, { id: 'calm', name: 'FEW MONSTERS', say: 'CUSTOM: HALF THE MONSTERS', crowd: .5 },
  { id: 'notraps', name: 'NO TRAPS', say: 'CUSTOM: NO SPIKES, VENTS, GATES OR ARROWS' }
];
function newGame(o) {
  const sides = !!o.format && o.format !== 'free' && TEAMMODES.includes(o.mode); if (sides && o.mode === 'relic') o.war = true;   // Fellowships in Arcade
  const seed = o.seed >>> 0 || ((Math.random() * 4294967295) >>> 0);
  if (o.adv) setDims(ADV.w, AdvGen.height(o.adv.contract)); else setDims(AW, AH);
  const W = o.adv ? AdvGen.build(o.adv) : genWorld(seed);
  const runes = o.runes === undefined ? RULESET.power : !!o.runes;
  // the name of the maze's layout travels to a second device, which knows nothing of expedition stages
  const shape = o.shape !== undefined ? o.shape : o.stage ? (o.stage.type === 'treasure' ? 'vaults' : o.stage.type === 'relic' ? 'war' : OBJ[o.stage.type].family === 'jail' && typeof Champ !== 'undefined' && Champ.on() ? 'breakout' : OBJ[o.stage.type].family) : o.war ? 'war' : !o.lab && !o.bossFight && !o.quest && !o.plain && (o.mode || 'rush') === 'rush' ? 'vaults' : (o.lab || o.bossFight || o.quest) ? null : (o.mode || 'rush');
  if (!o.adv) shapeWorld(W, shape, seed);
  if (runes && !o.adv) placeRunes(W, (o.mode || 'rush') === 'survival' || !!(o.stage && OBJ[o.stage.type].family === 'survival'), seed);
  const world = WORLDS[o.world || 0];
  G = {
    seed, shape, W, runes, t: W.t, world, worldIdx: o.world || 0, pal: world.pal, mode: (o.lab || o.quest) ? 'rush' : o.mode || 'rush', time: 0, dur: 300, bonusTime: 0, players: [], enemies: [], items: [], projs: [], fx: [], fires: [], orbs: [], drops: [],
    banner: null, exitOpen: false, over: false, winner: null, df: [null, null, null, null], dfT: 0, haz: new Uint8Array(MW * MH), frenzy: false, burn: 0, burnT: 0, extraDropT: 30, popT: 3,
    shake: 0, pcolors: o.pcolors !== false, paused: false, endT: 0, auto: !!o.auto, lab: !!o.lab,
    house: o.quick && HOUSE_RULES.find(q => q.id === o.rules && q.id !== 'normal') || null,
    minions: [], fields: [], mines: [], acts: [], warns: [], wards: [], stoneT: CFG.stones.dropMin, stats: { stones: 0, stolen: 0, awakenings: 0, ults: 0 }
  };
  // players
  const used = [o.cls]; const aiCls = []; while (aiCls.length < 3) { const c = Math.floor(Math.random() * CLASSES.length); if (c !== o.cls && !aiCls.includes(c)) aiCls.push(c); }
  for (let i = 0; i < 4; i++) { const r = o.roster && o.roster[i], cls = r ? r.cls : i === 0 ? o.cls : aiCls[i - 1]; G.players.push(makePlayer(i, cls, r ? r.cos : i === 0 ? o.cos : Math.floor(Math.random() * 4), i !== 0 || !!o.auto)); }
  G.quest = !!(o.quest && GameModes.quest.progression && QuestSession.cur);   // Arcade never reads a character profile
  if (G.quest) { const pr = QuestSession.cur.p, me = G.players[0]; me.maxhp = me.hp = Experience.maxhp(pr.level) * 10; }
  if (G.house && G.house.id === 'notraps') W.traps.length = 0;
  G.W.traps.forEach(t => { t.s = t.type === 'fall' ? 'solid' : 'dormant'; if (t.type !== 'fall') t.t = (t.t || 0) + 1; });
  for (const it of W.items) tileItem(it.type, it.x, it.y);
  // initial monsters
  if (!o.adv) populate();
  if (!o.adv) { const reach = bfs(STARTS[0].x, STARTS[0].y, (x, y) => !solidT(x, y) || BREAKABLE(tileAt(x, y)) && tileAt(x, y) !== T.CRACK);
    const pool = dropPool(false).filter(([x, y]) => reach.dist[idx(x, y)] > 8);
    for (let i = 0; i < CFG.stones.initial && pool.length; i++) { const [x, y] = pool.splice(mrand.int(0, pool.length - 1), 1)[0]; tileItem('stone', x, y); } }
  G.sched = buildSchedule();
  G.quick = !!o.quick;
  if (o.dur) { G.dur = o.dur; G.sched = G.sched.map(e => [e[0] * o.dur / 300, ...e.slice(1)]); }   // events keep their place in a shorter or longer match
  if (o.skill !== null && o.skill !== undefined) for (const p of G.players) if (p.ai) p.aiSkill = o.skill + Math.random() * .12;
  G.redrawAll = () => { };
  if (o.adv) Adventure.setup(G, o.adv);
  if (o.stage) Expedition.setup(G, o.stage);
  if (o.bossFight) setupBossFight(G);
  if (sides) Teams.arcade(o);
  if (!o.stage && !o.adv && !o.bossFight && !o.lab && !o.quest && !o.plain) setupMode(G);
  if (o.champ) Champ.setup(G, o.champ);
  if (typeof Rare !== 'undefined') Rare.setup(o.stage);
  if (typeof Surprise !== 'undefined') Surprise.setup();
  if (typeof Secrets !== 'undefined') Secrets.setup(o.stage);
  if (typeof Echoes !== 'undefined') Echoes.setup(o.stage);
  // the trial of awakening is about the stones, so it keeps them all; labs and adventures are as they were
  G.lean = o.lab || o.adv || o.stage && o.stage.type === 'awaken' ? 1 : G.ease ? G.ease.lean : LEAN.arcade; thinPower();
  unstick();
  if (typeof Smart !== 'undefined') Smart.start();
  if (typeof Terrain !== 'undefined') Terrain.start(o);
  return G;
}
// pillars, cells and the like are built after the monsters are placed: nobody starts a match shut inside one
function unstick() {
  for (const e of G.enemies) {
    if (e.portal || e.altar || e.rare || !solidT(Math.floor(e.x / TS), Math.floor(e.y / TS))) continue;
    const w = nearestOpen(Math.floor(e.x / TS), Math.floor(e.y / TS)); if (!w) continue;
    e.ttx = w[0]; e.tty = w[1]; e.x = w[0] * TS + 8; e.y = w[1] * TS + 8; e.home = { x: w[0], y: w[1] };
  }
}
function computeFields() {
  // more than four warriors take turns, so that no single step has to look at everybody
  const N = G.players.length, k = N > 4 ? 3 : 1; G.dfN = ((G.dfN || 0) + 1) % k; if (k > 1) G.dfT = .25 / k;
  for (let i = G.dfN; i < N; i += k) { const p = G.players[i]; if (p && p.alive && !p.escaped) G.df[i] = bfs(tx(p), ty(p), openT, 24); else G.df[i] = null; }
}
function updateGame(dt) {
  if (typeof Finale !== 'undefined') Finale.tick(dt);
  if (typeof Fallen !== 'undefined') Fallen.tick(dt);   // a warrior's last moment is played out even after the end
  if (G.over) { G.endT += dt; return; }
  if (G.stop > 0) { G.stop -= dt; return; }
  G.time += dt;
  if (typeof MysticArms !== 'undefined') { if (G.mystic === undefined) MysticArms.init(); MysticArms.tick(dt); }
  if (G.surprise && typeof Surprise !== 'undefined') Surprise.tick(dt);
  if (G.secret && typeof Secrets !== 'undefined') Secrets.tick(dt);
  if (G.echo && typeof Echoes !== 'undefined') Echoes.tick(dt);
  const left = G.dur + G.bonusTime - G.time;
  if (left > 0 && left <= 10 && Math.ceil(left) !== Math.ceil(left + dt)) sfx('timer');      // the last ten seconds tick
  G.dfT -= dt; if (G.dfT <= 0) { G.dfT = .25; computeFields(); }
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  G.shake = Math.max(0, G.shake - dt);
  if (!G.adv) updateDirector(dt); updateTraps(dt); updateSpawners(dt);
  for (const p of G.players) updatePlayer(p, dt);
  for (const e of G.enemies.slice()) if (!G.adv || Adventure.awake(e)) updateEnemy(e, dt);
  if (G.smart) Smart.world(dt);
  if (G.ground) Terrain.tick();
  if (G.smart && typeof Ecology !== 'undefined') Ecology.tick(dt);
  updateCombat(dt); if (G.runes) updateRunes(dt); updateProjs(dt); updateFires(dt); updateOrbs(dt); updateDrops(dt);
  for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.t -= dt; if (f.k === 'text') f.y -= 14 * dt; if (f.t <= 0) G.fx.splice(i, 1); }
  // end conditions
  if (G.teams && !G.stage && !G.royale) TeamModes.tick(dt);
  if (G.adv) return Adventure.tick(dt);
  if (G.stage) return Expedition.tick(dt);
  if (G.bossFight) { const me = G.players[0]; if (G.bossDown || !me.alive) { me.respawnT = 0; G.winner = me.alive ? me : G.players[1]; return endGame(); } }
  if (G.rules && G.rules.tick && G.rules.tick(G, dt)) return endGame();
  const inPlay = G.players.filter(p => !p.out && !p.escaped);
  if (G.winner) endGame();
  else if (left <= 0) endGame();
  else if (G.mode === 'last' && (G.teams && !G.stage ? Teams.sidesLeft() : G.players.filter(p => !p.out).length) <= 1) endGame();
  else if (G.mode === 'survival' && G.teams && !G.stage && Teams.sidesLeft() <= 1) endGame();
  else if (inPlay.length === 0) endGame();
}
// objective modes: a round only has a winner when the objective was actually completed
function judge(arr) {
  const m = G.mode, by = k => arr.sort((a, b) => k(b) - k(a) || b.score - a.score);
  if (!['key', 'survival', 'siege', 'relic', 'hunt', 'jail'].includes(m)) return false;
  const failed = m === 'key' || m === 'jail' ? !G.players.some(p => p.escaped)
    : m === 'survival' ? !!G.lost || !G.players.some(p => p.alive) || G.wave < 5 || G.enemies.some(e => (e.guardian || e.boss) && !e.decoy)
    : m === 'siege' ? !G.bossDown : m === 'relic' ? !G.players.some(p => p.ms > 0) : false;
  G.failed = failed; if (failed && (m === 'survival' || m === 'siege')) G.lost = true;
  if (m === 'key') by(p => p.escaped ? 1e9 - p.escT : (p.seals || 0)); else if (m === 'jail') by(Jail.value); else if (G.ms) by(p => p.ms); else by(p => p.score);
  G.winner = failed ? null : arr[0]; G.ranking = arr; sfx(failed ? 'die' : 'win'); return true;
}
function endGame() {
  if (G.over) return; G.over = true; G.endT = 0;
  const arr = G.players.slice();
  if (G.teams && !G.stage) { if (G.rush) Vaults.rank(); if (G.hunt) { Hunter.rank(); Hunter.keep(); } return Teams.finish(); }
  if (G.rush && !G.stage) { Vaults.rank(); sfx('win'); return; }
  if (G.hunt && !G.stage) { Hunter.rank(); Hunter.keep(); sfx('win'); return; }
  if (!G.stage && !G.bossFight && judge(arr)) return;
  if (G.mode === 'last') { const surv = arr.filter(p => !p.out); if (surv.length === 1) { surv[0].score += 1000; } }
  if (G.ms) { arr.sort((a, b) => b.ms - a.ms || b.score - a.score); G.winner = G.lost ? null : arr[0]; G.ranking = arr; sfx(G.lost ? 'die' : 'win'); return; }
  if (G.lost) { arr.sort((a, b) => b.score - a.score); G.winner = null; G.ranking = arr; sfx('die'); return; }
  if (G.mode === 'last') {   // survival decides: escaped first (earliest out), then still alive (most health), then eliminated (outlasted longest). Score never decides.
    const rk = p => p.escaped ? 3e6 - p.escT : !p.out ? 2e6 + p.hp : 1e6 + (p.outT || 0);
    arr.sort((a, b) => rk(b) - rk(a) || b.score - a.score);
    if (!G.winner) G.winner = arr[0];
  } else arr.sort((a, b) => b.score - a.score);
  G.winner = G.winner || arr[0]; G.ranking = arr; sfx('win');
}
