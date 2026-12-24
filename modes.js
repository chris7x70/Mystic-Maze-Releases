'use strict';
// ===== The eight core modes: maze profile, setup, rules, scoring and CPU goals for each =====
const BOUNTY = { rat: 10, bat: 10, blob: 10, skeleton: 20, zombie: 20, gremlin: 20, wolf: 30, spider: 30, snake: 30, mummy: 50, ghost: 50, gargoyle: 50, vampire: 80, warlock: 80, yeti: 80, troll: 120, golem: 120, minotaur: 120, dragon: 200, reaper: 200 };
const PORTALKINDS = [{ name: 'UNDEAD', ids: ['skeleton', 'zombie', 'ghost'] }, { name: 'BEAST', ids: ['wolf', 'spider', 'bat'] }, { name: 'INFERNAL', ids: ['imp', 'blob'] }, { name: 'ARCANE', ids: ['warlock', 'imp', 'ghost'] }];
BEST.portal = { name: 'PORTAL', hp: 22, atk: 0, spd: 0, tier: 3, pts: 500, sz: 1, hw: 7, det: 0, idle: 'wander', act: 'wander', at: null, spawn: 'cellar', portal: 1, slowImm: 1, freezeImm: 1 };

// ---------- maze profiles: only ever open walls, add breakable things or add doorways, so nothing becomes unreachable ----------
function shapeWorld(W, mode, seed) {
  if (!mode) return;
  const r = new RNG(((seed ^ 0x5bd1e995) + mode.length * 7919 + mode.charCodeAt(0)) >>> 0), t = W.t, I = (x, y) => y * MW + x;
  const vaultZone = (x, y) => x >= 19 && x <= 27 && y >= 11 && y <= 19;
  const inside = (x, y) => x > 0 && y > 0 && x < MW - 1 && y < MH - 1 && !vaultZone(x, y);
  const carve = (cx, cy, rx, ry) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) if (inside(x, y) && (t[I(x, y)] === T.WALL || t[I(x, y)] === T.CRACK) && !W.secrets.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) <= 1)) t[I(x, y)] = T.FLOOR; };
  // walls that separate two corridors
  const between = () => { const out = []; for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) if (t[I(x, y)] === T.WALL && !vaultZone(x, y) && ((t[I(x - 1, y)] === T.FLOOR && t[I(x + 1, y)] === T.FLOOR) || (t[I(x, y - 1)] === T.FLOOR && t[I(x, y + 1)] === T.FLOOR))) out.push([x, y]); return r.shuffle(out); };
  const open = (frac, type) => { const w = between(); for (let i = 0; i < w.length * frac; i++) t[I(w[i][0], w[i][1])] = type; };
  const floors = () => { const out = []; for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (t[I(x, y)] === T.FLOOR && !vaultZone(x, y) && STARTS.every(s => Math.abs(s.x - x) + Math.abs(s.y - y) > 7) && !W.traps.some(q => q.x === x && q.y === y) && !W.chests.some(c => c.x === x && c.y === y)) out.push([x, y]); return r.shuffle(out); };
  const loot = (type, n) => { const f = floors(); for (let i = 0; i < n && i < f.length; i++) W.items.push({ type, x: f[i][0], y: f[i][1] }); };
  // an objective chamber is cleared completely: whatever stood there (doorway, arrow slit, closet) goes
  const clear = (cx, cy, rad) => {
    for (let y = cy - rad; y <= cy + rad; y++) for (let x = cx - rad; x <= cx + rad; x++) if (inside(x, y)) t[I(x, y)] = T.FLOOR;
    const out = q => Math.abs(q.x - cx) > rad || Math.abs(q.y - cy) > rad;
    W.spawners = W.spawners.filter(out); W.traps = W.traps.filter(out); W.secrets = W.secrets.filter(out); W.chests = W.chests.filter(out);
  };
  const chamber = (cx, cy, rad) => { clear(cx, cy, rad); W.chambers.push([cx, cy]); W.items = W.items.filter(it => Math.abs(it.x - cx) + Math.abs(it.y - cy) > 1); };
  W.chambers = [];
  switch (mode) {
    case 'key': open(.08, T.CRACK); open(.04, T.FLOOR); for (const [x, y] of sealSpots(r)) chamber(x, y, 1); break;   // shortcuts, many routes, a pillar in three chambers
    case 'last': open(.14, T.FLOOR); W.items = W.items.filter(it => it.type !== 'gold' || r.next() < .4); break;   // open combat lanes, lean loot
    case 'rush': open(.05, T.CRACK); loot('gold', 35); loot('gem', 10);
      { const f = floors(); for (let i = 0; i < 4 && i < f.length; i++) W.chests.push({ x: f[i][0], y: f[i][1], state: 0, kind: 'normal' }); }
      W.shrines = [[12, 9], [34, 9], [12, 23], [34, 23]]; for (const [x, y] of W.shrines) chamber(x, y, 1); break;
    case 'hunt': for (const [x, y] of [[11, 7], [35, 7], [11, 25], [35, 25], [23, 5], [23, 24]]) carve(x, y, 3, 2); W.items = W.items.filter(it => it.type !== 'gold' || r.next() < .4); break;
    case 'boss': carve(23, 24, 9, 4); for (const [x, y] of [[18, 22], [28, 22], [18, 26], [28, 26]]) if (t[I(x, y)] === T.FLOOR && !W.traps.some(q => q.x === x && q.y === y) && !W.chests.some(c => c.x === x && c.y === y)) t[I(x, y)] = T.WALL; break;
    case 'survival': loot('heart', 8); loot('crystal', 4); loot('arrows', 4); break;
    case 'relic': for (const [x, y] of [[7, 15], [39, 15], [23, 5], [13, 25], [33, 7]]) chamber(x, y, 2); clear(23, 21, 1); W.shrine = [23, 21]; break;
    case 'portal': for (const [x, y] of [[23, 5], [7, 16], [39, 16], [23, 25]]) chamber(x, y, 2); break;
  }
  // the chest, item and secret lists must still point at open floor
  W.drops = W.drops.filter(([x, y]) => t[I(x, y)] === T.FLOOR); W.torches = W.torches.filter(q => t[I(q.x, q.y)] === T.WALL);
  W.items = W.items.filter(it => t[I(it.x, it.y)] === T.FLOOR);
}

// ---------- shared pieces (the expedition uses these too) ----------
function placePortals(G) {
  const wp = worldPop(), here = wp.p.concat(wp.e);
  const kinds = PORTALKINDS.slice().sort((a, b) => b.ids.filter(i => here.includes(i)).length - a.ids.filter(i => here.includes(i)).length);
  G.W.chambers.forEach(([x, y], i) => { const e = spawnEnemy('portal', x, y, false); if (!e) return; e.portal = 1 + PORTALKINDS.indexOf(kinds[i % 4]); e.aware = true; e.st = 'move'; e.hx = e.x; e.hy = e.y; e.spawnT = 3 + i; e.pts = 500; });
  G.budget += 24;
}
function updatePortal(e, dt) {
  e.x = e.hx; e.y = e.hy; e.spawnT -= dt; if (e.spawnT > 0) return;
  const left = G.enemies.filter(m => m.portal).length; e.spawnT = 4 + left;   // the survivors grow fiercer
  if (!canSpawnMore()) return;
  const spots = [0, 1, 2, 3].map(d => [tx(e) + DX[d], ty(e) + DY[d]]).filter(([a, b]) => !solidT(a, b)); if (!spots.length) return;
  const [a, b] = mrand.pick(spots), m = spawnEnemy(mrand.pick(PORTALKINDS[e.portal - 1].ids), a, b, false); if (m) { m.aware = true; m.st = 'move'; }
}
function drawPortal(e) {
  const pal = G.pal, x = Math.round(e.x), y = Math.round(e.y), f = Math.floor(G.time * 8) % 3, hit = e.flash > 0;
  // a tall stone arch around a swirling door, far larger than any floor object
  rectF(pal[2], x - 15, y - 14, 30, 30); rectF(pal[0], x - 13, y - 12, 26, 28); rectF(pal[2], x - 11, y - 18, 22, 6);
  for (let k = 0; k < 4; k++) { const s = 11 - k * 3; rectF(pal[hit ? 2 : (k + f) % 3], x - s, y - s + 2, s * 2, s * 2); }
  rectF(pal[0], x - 16, y - 27, 32, 7); rectF(pal[2], x - 15, y - 26, Math.max(1, Math.round(30 * e.hp / e.maxhp)), 5);
}
// a bouncing downward arrow: "go here"
function beacon(x, y) {
  const pal = G.pal, up = Math.round(Math.sin(G.time * 6) * 3), top = y - 30 + up;
  rectF(pal[0], x - 8, top - 2, 16, 14);
  for (let i = 0; i < 5; i++) rectF(pal[2], x - 6 + i, top + 4 + i, 12 - i * 2, 2); rectF(pal[2], x - 2, top, 4, 5);
}
function placeRelics(G, n) {
  G.items = G.items.filter(i => i.type !== 'relic'); G.relics = 0;
  const spots = G.W.chambers.slice(); for (let i = spots.length - 1; i > 0; i--) { const j = mrand.int(0, i); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  for (const [x, y] of spots.slice(0, n)) tileItem('artifact', x, y);
}
// carrying to the shrine; dropped when the carrier falls
function updateRelics(G) {
  const [sx, sy] = G.W.shrine;
  for (const p of G.players) {
    if (!p.relic) continue;
    if (!p.alive) { spawnItem('artifact', p.safeX || p.x, p.safeY || p.y); p.relic = 0; continue; }
    if (Math.abs(tx(p) - sx) <= 1 && Math.abs(ty(p) - sy) <= 1) { p.relic = 0; G.relics = (G.relics || 0) + 1; p.delivered = (p.delivered || 0) + 1; addScore(p, 500, true); G.haul += 8; sfx('chest'); announce(PNAME(p) + ' SECURED A RELIC!', 2.5); }
  }
}
function wakeAround(p, range) { for (const e of G.enemies) if (!e.portal && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) < range * TS) { e.aware = true; if (e.st === 'dormant') e.st = 'move'; } }

// ---------- mode rules ----------
const noEvents = kinds => { G.sched = G.sched.filter(e => !kinds.includes(e[1])); };
const bossOfMode = () => G.enemies.find(e => e.boss && !e.decoy);
const tileNear = (x, y, min) => { const reach = bfs(STARTS[0].x, STARTS[0].y, (a, b) => !solidT(a, b) || tileAt(a, b) === T.CRATE || tileAt(a, b) === T.BARREL); const pool = dropPool(false).filter(([a, b]) => reach.dist[idx(a, b)] >= 0 && Math.abs(a - x) + Math.abs(b - y) <= min); return pool.length ? mrand.pick(pool) : mrand.pick(dropPool(false)); };
const RULES = {
  rush: {
    setup() { for (let i = 0; i < 3; i++) { const [x, y] = mrand.pick(dropPool(false)); spawnEnemy('gremlin', x, y, false); } for (const p of G.players) p.banked = 0; },
    tick() { for (const p of G.players) if (p.alive && p.score > p.banked && G.W.shrines.some(([x, y]) => tx(p) === x && ty(p) === y)) { p.banked = p.score; sfx('unlock'); floatText(p.x, p.y - 14, 'BANKED', 2); } },
    death(p) { const lost = Math.floor(Math.max(0, p.score - (p.banked || 0)) * .3); if (lost) { p.score -= lost; floatText(p.x, p.y - 24, '-' + lost, 1); } },
    ai(p, consider) { if (p.score - (p.banked || 0) > 600) for (const [x, y] of G.W.shrines) consider(x, y, 140, 'item'); },
    hud: () => { const p = me(); return 'SCORE ' + p.score + '   BANKED ' + (p.banked || 0); }
  },
  key: { setup() { noEvents(['guardian']); Seals.setup(); }, kill(e, owner) { Seals.fallen(e, owner); }, hurt(e) { Seals.hurt(e); }, tick(g, dt) { Seals.tick(dt); return false; }, hud: () => Seals.line(me()) },
  last: {
    setup() { noEvents(['guardian']); G.phase = 0; G.zoneT = 1; },
    // the arena closes in as the clock runs
    tick(g, dt) {
      const k = G.time / G.dur;
      const steps = [[.3, () => { announce('THE MONSTERS STIR!', 2.5); G.budget += 16; G.frenzy = true; }], [.5, () => { announce('THE TRAPS AWAKEN!', 2.5); for (const tr of G.W.traps) tr.hot = true; }], [.6, () => spawnGuardian()], [.8, () => announce('THE OUTER HALLS ARE COLLAPSING!', 3)], [.9, () => announce('SUDDEN DEATH!', 3)]];
      while (G.phase < steps.length && k >= steps[G.phase][0]) steps[G.phase++][1]();
      if (k < .8) return false;
      G.zoneT -= dt; if (G.zoneT <= 0) { G.zoneT = 1; const z = arenaZone(); for (const p of G.players) if (p.alive && !p.aw && (Math.abs(tx(p) - 23) > z[0] || Math.abs(ty(p) - 16) > z[1])) { p.hp -= k >= .9 ? 16 : 9; p.flash = .2; sfx('hurt'); if (p.hp <= 0) killPlayer(p, null, 'fire'); } }
      return false;
    },
    ai(p, consider) { if (G.time / G.dur < .72) return; const z = arenaZone(); if (Math.abs(tx(p) - 23) > z[0] - 2 || Math.abs(ty(p) - 16) > z[1] - 2) for (const [x, y] of [[23, 20], [18, 16], [28, 16], [23, 9]]) consider(x, y, 3000, 'item'); },
    hud: () => { const n = G.players.filter(p => !p.out).length, k = G.time / G.dur; return n + ' LEFT   ' + (k < .8 ? 'ARENA CLOSES IN ' + clock(G.dur * .8 - G.time) : k < .9 ? 'SUDDEN DEATH IN ' + clock(G.dur * .9 - G.time) : 'SUDDEN DEATH'); }
  },
  hunt: {
    ms: 'BOUNTY',
    setup() { noEvents(['guardian']); G.budget += 24; G.players.forEach(p => { p.ms = 0; p.streak = 0; p.streakT = 0; }); G.waveT = 5; },
    tick(g, dt) {
      for (const p of G.players) if (p.streakT > 0) { p.streakT -= dt; if (p.streakT <= 0) p.streak = 0; }
      G.waveT -= dt; if (G.waveT <= 0) { G.waveT = 7; G.budget = Math.min(84, G.budget + 2); for (const s of G.W.spawners) if (!s.sealed && s.state === 'dormant' && Math.random() < .5) s.t = 0; }
      return false;
    },
    kill(e, owner) {
      const value = e.boss ? 1000 : (BOUNTY[e.id] || [10, 10, 20, 50, 80, 200][Math.min(5, e.tier)]) * (e.elite ? 2 : 1);
      if (owner && owner.isPlayer) { owner.streak++; owner.streakT = 5; }
      share(e, value, p => p === owner ? (p.streak >= 10 ? 2 : p.streak >= 5 ? 1.5 : p.streak >= 3 ? 1.25 : 1) : 1, owner);
    },
    ai(p, consider) { for (const e of G.enemies) consider(tx(e), ty(e), 60, 'fight'); },
    hud: () => { const p = me(); return 'BOUNTY ' + p.ms + '   STREAK ' + p.streak + '   X' + (p.streak >= 10 ? 2 : p.streak >= 5 ? 1.5 : p.streak >= 3 ? 1.25 : 1); }
  },
  boss: {
    ms: 'DAMAGE',
    setup() {
      noEvents(['guardian', 'final', 'mystickey', 'goldkey']); G.players.forEach(p => p.ms = 0);
      const [x, y] = tileNear(23, 24, 5); spawnBoss(G.worldIdx, x, y, false); const b = bossOfMode(); if (b) { b.hp = b.maxhp = Math.round(b.maxhp * 2.4); } G.bossDown = 0;
    },
    tick() { if (G.bossDown) return true; if (G.dur + G.bonusTime - G.time <= 0) G.lost = true; return false; },
    hurt(e, owner, dmg) { if (e.boss && !e.decoy) owner.ms += dmg; },
    kill(e, owner) { if (!owner || !owner.isPlayer) return; owner.ms += e.boss && !e.decoy ? Math.round(e.maxhp * .1) : 10; },
    ai(p, consider) { const b = bossOfMode(); if (b) consider(tx(b), ty(b), p.hp > p.maxhp * .35 ? 320 : 40, 'fight'); },
    hud: () => { const b = bossOfMode(); return 'YOUR DAMAGE ' + me().ms + (b && b.hp < b.maxhp / 2 ? '   PHASE 2' : '   PHASE 1'); }
  },
  survival: {
    coop: true,
    setup() { noEvents(['guardian', 'final', 'mystickey', 'goldkey', 'awake']); G.friendly = true; G.players.forEach(p => p.team = 0); G.wave = 0; G.budget = 0; G.enemies.length = 0; },
    tick() {
      const len = G.dur / 5, w = Math.min(5, 1 + Math.floor(G.time / len)), into = G.time - (w - 1) * len;
      if (w !== G.wave && G.time > 3) {
        G.wave = w; announce(w === 5 ? 'FINAL WAVE!' : 'WAVE ' + w, 2.5); G.budget = 14 + 8 * w; G.frenzy = w >= 3;
        for (const p of G.players) if (p.out) { respawn(p); p.out = false; p.hp = Math.round(p.maxhp / 2); }
        const wp = worldPop(), pool = [...wp.p, ...(w >= 3 ? wp.e : [])].filter(id => BEST[id].tier <= w + 1);
        for (let i = 0; i < 2 + w; i++) { const sp = mrand.pick(G.W.spawners), m = spawnEnemy(mrand.pick(pool.length ? pool : wp.p), sp.x + DX[sp.dir], sp.y + DY[sp.dir], w >= 4 && i === 0); if (m) { m.aware = true; m.st = 'move'; } }
        if (w === 4) for (const tr of G.W.traps) tr.hot = true;
        if (w === 5) spawnGuardian();
      }
      if (into > len * .8 && w < 5 && G.budget) { G.budget = 0; announce('CATCH YOUR BREATH', 2); addDrop('supply', true); addDrop('supply', false); }
      if (!G.players.some(p => !p.out)) { G.lost = true; return true; }
      const standing = !!bossOfMode() || G.enemies.some(e => e.guardian);
      if (w === 5 && into > 8 && !standing) return true;
      if (w === 5 && standing && G.dur + G.bonusTime - G.time <= .1) { if (!G.overtime) { G.overtime = true; G.bonusTime += 90; announce('OVERTIME! FINISH IT!', 3); } else { G.lost = true; return true; } }
      return false;
    },
    ai(p, consider) { for (const e of G.enemies) consider(tx(e), ty(e), e.boss ? 120 : 45, 'fight'); },
    hud: () => { const len = G.dur / 5, w = Math.max(1, G.wave), alive = G.players.filter(p => p.alive).length; return (G.overtime ? 'OVERTIME ' + clock(G.dur + G.bonusTime - G.time) : 'WAVE ' + w + '/5') + '   ALIVE ' + alive + '/4' + (w < 5 ? '   NEXT ' + clock(w * len - G.time) : G.overtime ? '' : '   BOSS'); }
  },
  relic: {
    ms: 'RELICS',
    setup() { noEvents(['guardian', 'final', 'mystickey']); G.players.forEach(p => { p.ms = 0; p.relic = 0; p.delivered = 0; }); placeRelics(G, 5); G.wakeT = 1; },
    tick(g, dt) {
      updateRelics(G); for (const p of G.players) p.ms = p.delivered;
      G.wakeT -= dt; if (G.wakeT <= 0) { G.wakeT = 1; for (const p of G.players) if (p.relic) wakeAround(p, 9); }
      if (!G.warden && G.players.some(p => p.delivered >= 2)) { G.warden = true; G.plainGuardian = true; spawnGuardian(); }
      return G.players.some(p => p.delivered >= 3);
    },
    ai(p, consider) {
      if (p.relic) { consider(G.W.shrine[0], G.W.shrine[1], 4000, 'item'); return; }
      for (const it of G.items) if (it.type === 'artifact') consider(Math.floor(it.x / TS), Math.floor(it.y / TS), 500, 'item');
      for (const q of G.players) if (q !== p && q.alive && q.relic) consider(tx(q), ty(q), 220, 'fight');
    },
    hud: () => { const p = me(); return 'SECURED ' + p.delivered + '/3   ' + (p.relic ? 'CARRY IT TO THE SHRINE' : 'FIND A RELIC'); }
  },
  portal: {
    ms: 'SIEGE',
    setup() { noEvents(['guardian', 'final', 'mystickey']); G.players.forEach(p => p.ms = 0); placePortals(G); },
    tick() { return !G.enemies.some(e => e.portal); },
    hurt(e, owner, dmg) { if (e.portal) owner.ms += dmg; },
    kill(e, owner) { if (!owner || !owner.isPlayer) return; if (e.portal) { owner.ms += 200; announce(PNAME(owner) + ' DESTROYED A PORTAL!', 2.5); } else owner.ms += 10; },
    ai(p, consider) { for (const e of G.enemies) if (e.portal) consider(tx(e), ty(e), 320, 'fight'); },
    hud: () => { const l = G.enemies.filter(e => e.portal); return 'PORTALS ' + l.length + ' LEFT   ' + l.map(e => Math.ceil(100 * e.hp / e.maxhp) + '%').join('  '); }
  }
};
const me = () => G.players[G.me || 0];
const clock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// bounty is shared by how much of the damage each warrior did
function share(e, value, mult, owner) {
  const by = e.by || (owner && owner.isPlayer ? { [owner.id]: 1 } : {}), total = Object.values(by).reduce((a, b) => a + b, 0);
  for (const id in by) { const p = G.players[id], got = Math.round(value * by[id] / total * mult(p)); p.ms += got; if (got > 0) floatText(p.x, p.y - 24, '+' + got, 2); }
}
const arenaZone = () => { const k = clamp((G.time / G.dur - .8) / .2, 0, 1); return [Math.round(24 - 19 * k), Math.round(17 - 12 * k)]; };
function setupMode(G) { G.rules = RULES[G.mode]; if (!G.rules) return; G.ms = G.rules.ms || null; if (G.rules.setup) G.rules.setup(); }

// ---------- what a mode draws on the floor and under the clock ----------
function drawModeGround() {
  const W = G.W, pal = G.pal, on = Math.floor(G.time * 4) % 2, type = G.stage ? G.stage.type : G.mode;
  const ring = (cx, cy, r, c) => { rectF(c, cx - r, cy - r, r * 2, 3); rectF(c, cx - r, cy + r - 3, r * 2, 3); rectF(c, cx - r, cy - r, 3, r * 2); rectF(c, cx + r - 3, cy - r, 3, r * 2); };
  const shrine = (tx_, ty_) => { const x = tx_ * TS + 8, y = ty_ * TS + 8; rectF(pal[1], x - 20, y - 20, 40, 40); rectF(pal[0], x - 16, y - 16, 32, 32); ring(x, y, 24, pal[on ? 2 : 1]); rectF(pal[2], x - 3, y - 11, 6, 22); rectF(pal[2], x - 11, y - 3, 22, 6); };
  if (type === 'relic') { if (W.shrine) { shrine(...W.shrine); if (G.players.some(p => p.relic)) beacon(W.shrine[0] * TS + 8, W.shrine[1] * TS + 8); }
    for (const it of G.items) if (it.type === 'artifact') { const x = Math.round(it.x), y = Math.round(it.y); ring(x, y, on ? 14 : 12, pal[2]); ring(x, y, 9, pal[1]); beacon(x, y); } }
  if (type === 'rush' && W.shrines) for (const s of W.shrines) shrine(...s);
  if (G.seals) Seals.ground(); else if (type === 'escape') { const x = W.exit.x * TS + 8, y = W.exit.y * TS + 8; ring(x, y, on ? 18 : 15, pal[2]); Realms.gate(W.exit.x, W.exit.y, true); beacon(x, y - 14);
    for (const it of G.items) if (it.type === 'key' && it.k === 'mystic') { ring(Math.round(it.x), Math.round(it.y), 13, pal[2]); beacon(Math.round(it.x), Math.round(it.y)); }
    for (const p of G.players) if (p.alive && p.key === 'mystic') ring(Math.round(p.x), Math.round(p.y), 14, pal[on ? 2 : 1]); }
  if (G.mode === 'last' && !G.stage && G.time / G.dur >= .72) { const [zx, zy] = arenaZone(), x0 = (23 - zx) * TS, y0 = (16 - zy) * TS, w = (zx * 2 + 1) * TS, h = (zy * 2 + 1) * TS, c = pal[on ? 2 : 1]; rectF(c, x0, y0, w, 3); rectF(c, x0, y0 + h - 3, w, 3); rectF(c, x0, y0, 3, h); rectF(c, x0 + w - 3, y0, 3, h); }
}
function drawModeHUD() {
  if (G.seals) { if (!G.stage || hudFull()) Seals.hud(G.players[G.follow !== undefined ? G.follow : G.me || 0]); return; }
  if (G.stage || !G.rules || !G.rules.hud) return;
  const s = G.rules.hud(), w = textW(s, 2) + 12; rectF(G.pal[0], (VW - w) / 2, HUDH, w, 19); T2(s, VW / 2, HUDH + 3, 2, 2, G.pal, 'c');
}
