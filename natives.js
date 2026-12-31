'use strict';
// ===== Native monsters (Smart Monsters phase 5), first batch: two that belong to each of the first three worlds =====
// Each grows through five levels like the others. A level 1 or 2 only uses its ordinary attack; specials are warned of.
Object.assign(BEST, {
  magmacrawler: { name: 'MAGMA CRAWLER', hp: 3, atk: 1, spd: 2.2, tier: 2, pts: 125, sz: 1, hw: 6, idle: 'wander', act: 'chase', det: 6, at: 'claw', spawn: 'hole', fireImm: 1 },
  hellhound: { name: 'HELLHOUND', hp: 3, atk: 1, spd: 4.2, tier: 3, pts: 175, sz: 1, hw: 6, idle: 'guard', R: 6, act: 'intercept', det: 8, at: 'lunge', spawn: 'cave', fireImm: 1, leash: 12 },
  frostwraith: { name: 'FROST WRAITH', hp: 3, atk: 1, spd: 2.6, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 8, at: 'proj', pk: 'water', spawn: 'coffin', fly: 1, freezeImm: 1, poisonImm: 1, fireWeak: 1 },
  crystalbeetle: { name: 'CRYSTAL BEETLE', hp: 3, atk: 1, spd: 2.4, tier: 2, pts: 125, sz: 1, hw: 6, idle: 'wander', act: 'chase', det: 5, at: 'bite', spawn: 'egg', heavyWeak: 1 },
  treant: { name: 'TREANT', hp: 7, atk: 2, spd: 1.4, tier: 4, pts: 400, sz: 2, hw: 7, idle: 'guard', R: 5, act: 'chase', det: 5, at: 'slam', spawn: 'statue', fireWeak: 1, poisonImm: 1, leash: 8 },
  bloodcrow: { name: 'BLOOD CROW', hp: 1, atk: 1, spd: 4.4, tier: 1, pts: 40, sz: 1, hw: 4, idle: 'wander', act: 'chase', det: 7, at: 'bite', spawn: 'cave', fly: 1, erratic: .35 }
});
UNDEAD.frostwraith = 1;
for (const [w, list, ids] of [[0, 'p', ['magmacrawler', 'hellhound']], [1, 'p', ['frostwraith', 'crystalbeetle']], [2, 'p', ['bloodcrow']], [2, 'e', ['treant']]]) WPOP[w][list].push(...ids);
Object.assign(VOICE, { hellhound: 'mon_wolf', treant: 'mon_wolf', frostwraith: 'mon_ghost', bloodcrow: 'mon_bat' });

// ---------- sprites: 0 dark, 1 mid, 2 light ----------
D.m_magmacrawler = (g, o) => { const f = o.f; g.r(1, 3, 6, 10, 6); g.r(1, 5, 5, 6, 1); g.r(2, 5, 7, 1, 4); g.r(2, 8, 6, 1, 3); g.r(2, 10, 8, 1, 4); g.r(2, 6, 9, 2, 1); g.r(1, 6, 2, 4, 3); g.p(2, 6, 3); g.p(2, 9, 3); for (let i = 0; i < 3; i++) { const y = 7 + i * 2 + (i + f) % 2; g.r(2, 1, y, 2, 1); g.r(2, 13, y, 2, 1); } g.r(1, 5, 12, 6, 2); g.p(2, 7 + f, 14); };
D.m_hellhound = (g, o) => { const f = o.f; g.r(1, 3, 7, 9, 5); g.r(1, 10, 4, 5, 5); g.r(2, 10, 2, 1, 2); g.r(2, 14, 2, 1, 2); g.p(2, 12, 5); g.p(2, 14, 8); g.p(0, 11, 8); g.r(2, 1, 4 + f, 2, 4); g.p(2, 3, 3 + f); g.r(2, 4, 5, 2, 2); g.r(2, 7, 6 - f, 2, 2); g.r(1, 3, 12, 2, 3 - f); g.r(1, 6, 12, 2, 2 + f); g.r(1, 9, 12, 2, 3 - f); g.r(1, 12, 9, 2, 5 + f); };
D.m_frostwraith = (g, o) => { const f = o.f; g.r(2, 5, 1, 6, 6); g.r(0, 6, 3, 4, 3); g.p(2, 6, 4); g.p(2, 9, 4); g.r(1, 3, 7, 10, 4); g.r(2, 7, 7, 2, 5); g.r(2, 1, 7 + f, 2, 1); g.r(2, 13, 7 + f, 2, 1); g.p(2, 1, 8 + f); g.p(2, 14, 8 + f); for (let i = 0; i < 4; i++) g.r(1, 3 + i * 3, 11, 1, 2 + (i + f) % 2 * 2); g.p(2, 2, 2 + f); g.p(2, 13, 3 - f); };
D.m_crystalbeetle = (g, o) => { const f = o.f; g.r(1, 3, 6, 10, 7); g.r(1, 4, 13, 8, 1); g.r(2, 7, 7, 2, 7); g.r(2, 4, 3, 2, 4); g.r(2, 7, 1, 2, 5); g.r(2, 10, 3, 2, 4); g.p(2, 4, 8); g.p(2, 11, 10); g.r(1, 5, 14, 6, 2); g.p(0, 6, 14); g.p(0, 9, 14); for (let i = 0; i < 3; i++) { const y = 7 + i * 3 + (i + f) % 2 - 1; g.r(2, 1, y, 2, 1); g.r(2, 13, y, 2, 1); } };
D.m_treant = (g, o) => { const f = o.f; g.r(1, 2, 0, 12, 5); g.r(1, 0, 2, 16, 3); g.p(2, 3, 1); g.p(2, 7, 0); g.p(2, 12, 2); g.p(2, 1, 3); g.r(2, 5, 4, 6, 9); g.r(0, 6, 6, 1, 2); g.r(0, 9, 6, 1, 2); g.r(0, 6, 10, 4, 1); g.p(1, 7, 5); g.p(1, 8, 11); g.r(2, 1, 7 + f, 4, 2); g.r(2, 11, 8 - f, 4, 2); g.r(2, 1, 9 + f, 1, 3); g.r(2, 14, 10 - f, 1, 3); g.r(2, 3, 13, 3, 3 - f); g.r(2, 10, 13, 3, 2 + f); };
D.m_bloodcrow = (g, o) => { const f = o.f; g.r(1, 6, 5, 4, 7); g.r(1, 6, 3, 4, 3); g.p(2, 7, 4); g.p(2, 9, 4); g.r(2, 7, 6, 2, 1); g.p(2, 8, 7); if (f) { g.r(1, 1, 8, 5, 3); g.r(1, 10, 8, 5, 3); g.p(2, 1, 11); g.p(2, 14, 11); } else { g.r(1, 1, 4, 5, 3); g.r(1, 10, 4, 5, 3); g.p(2, 1, 3); g.p(2, 14, 3); } g.r(1, 7, 12, 2, 2); g.p(2, 6, 14); g.p(2, 9, 14); };

// ---------- what they learn ----------
// act: start a special (c.go warns of it). release: a special that is more than a strike. struck, bit, tick, soak: the rest
const NATIVES = {
  magmacrawler: {
    mood: 'TERRITORIAL', moves: ['MOLTEN CLAW', 'SENSES HEAT', 'LAVA TRAIL', 'HARDENED CRUST', 'ERUPTION'],
    act: c => c.five && c.man <= 4 && c.go('erupt', c.around(c.px, c.py, 1), 1.1, 9),
    release(e, tiles) { for (const [a, b] of tiles) if ((a + b) % 2) Smart.patch('fire', a, b, 2.5, .5); },
    tick(e) { if (e.lv >= 3 && e.aware && !(e.cdW > 0)) { e.cdW = 1.4; Smart.patch('fire', e.ttx, e.tty, 2.2, .7); } },
    soak: (e, dmg, kind) => e.lv >= 4 && (kind === 'arrow' || kind === 'bolt') ? Math.max(0, dmg - 6) : dmg
  },
  hellhound: {
    mood: 'PACK HUNTER', moves: ['BITE', 'CUTS YOU OFF', 'SCORCHING BITE', 'BLOOD UP', 'FLAMING CHARGE'],
    act: c => c.five && c.lined(2, 5) && c.go('firecharge', c.line(c.dir, 5), .7, 8),
    release(e, tiles) { for (const [a, b] of tiles) Smart.patch('fire', a, b, 2.5, .5); const [x, y] = tiles[tiles.length - 1]; if (monsterCanEnter(e, x, y)) Smart.place(e, x, y); },
    bit(e, p) { if (e.lv >= 3) Smart.patch('fire', tx(p), ty(p), 2.5, .6); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.hasteT = 3; e.cdG = 9; floatText(e.x, e.y - 18, 'BLOOD UP', 2); } }
  },
  frostwraith: {
    mood: 'DEFENSIVE CASTER', moves: ['ICE BOLT', 'KEEPS AWAY', 'RIME BURST', 'FADES', 'FREEZING WAVE'],
    act(c) {
      const d = c.dir;
      if (c.five && c.lined(1, 5)) { const L = []; for (const [a, b] of c.line(d, 5)) { L.push([a, b]); for (const s of [1, -1]) if (c.open(a - DY[d] * s, b + DX[d] * s)) L.push([a - DY[d] * s, b + DX[d] * s]); } return c.go('frostwave', L, 1.1, 9); }
      return c.man <= 6 && c.go('rime', c.around(c.px, c.py, 1), .9, 7);
    },
    struck(e) { if (e.lv >= 4 && !(e.cdD > 0)) { Smart.move(e, 3, 6); e.cdD = 7; e.st = 'move'; e.sm = null; e.tele = null; } }
  },
  crystalbeetle: {
    mood: 'DEFENSIVE', moves: ['PINCER', 'CRYSTAL SHELL', 'SHARD SPRAY', 'CURLS UP', 'SHARD STORM'],
    act(c) {
      if (c.five && c.cheb <= 3) { const L = c.cross(4); for (const sx of [1, -1]) for (const sy of [1, -1]) for (let i = 1; i <= 3 && c.open(c.x + sx * i, c.y + sy * i); i++) L.push([c.x + sx * i, c.y + sy * i]); return c.go('shardstorm', L, 1.2, 9); }
      return c.cheb <= 2 && c.go('shards', c.cross(2), .7, 6);
    },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 2.5; e.cdG = 11; e.sm = null; e.tele = null; e.st = 'move'; floatText(e.x, e.y - 18, 'CURLS UP', 2); } },
    soak: (e, dmg, kind) => e.lv >= 2 && (kind === 'arrow' || kind === 'bolt') ? Math.max(0, dmg - 8) : dmg
  },
  treant: {
    mood: 'TERRITORIAL', moves: ['BOUGH SLAM', 'DEEP ROOTS', 'GRASPING ROOT', 'DRINKS THE EARTH', 'ENTANGLEMENT'],
    act(c) {
      if (c.five && c.man <= 5) return c.go('entangle', c.around(c.px, c.py, 2).filter(([a, b]) => (a + b) % 2 === 0 || a === c.px && b === c.py), 1.2, 11);
      return c.man >= 2 && c.man <= 5 && c.go('root', [[c.px, c.py]].concat([0, 1, 2, 3].map(d => [c.px + DX[d], c.py + DY[d]]).filter(([a, b]) => c.open(a, b))), .9, 6);
    },
    release(e, tiles) { if (e.sm2 === 'entangle') for (const [a, b] of tiles) Smart.web(a, b, 6); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp * .4 && !(e.cdG > 0)) { e.mend = 4; e.cdG = 15; floatText(e.x, e.y - 18, 'DRINKS THE EARTH', 2); } },
    soak: (e, dmg, kind) => e.lv >= 2 && kind !== 'fire' && Math.abs(e.ttx - e.home.x) + Math.abs(e.tty - e.home.y) <= 4 ? Math.ceil(dmg * .8) : dmg
  },
  bloodcrow: {
    mood: 'PACK HUNTER', moves: ['PECK', 'DARTS AWAY', 'SHRIEK', 'DRINKS', 'MURDER DIVE'],
    act(c) {
      if (c.five && c.lined(2, 4)) return c.go('crowdive', c.line(c.dir, 4), .6, 7);
      return c.man <= 6 && G.enemies.some(o => o !== c.e && o.id === 'bloodcrow') && c.go('shriek', [[c.x, c.y]], .6, 10);
    },
    release(e, tiles) {
      if (e.sm2 === 'crowdive') { const [x, y] = tiles[tiles.length - 1]; if (monsterCanEnter(e, x, y)) Smart.place(e, x, y); return; }
      for (const o of G.enemies) if (o.id === 'bloodcrow' && o.lv && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 8 * TS) { o.hasteT = 3; o.aware = true; }
    },
    bit(e) { if (e.lv >= 4) e.hp = Math.min(e.maxhp, e.hp + 6); if (e.lv >= 2) e.fleeT = 1; }
  }
};
if (typeof SMART !== 'undefined') {
  for (const id in NATIVES) SMART.who[id] = { mood: NATIVES[id].mood, moves: NATIVES[id].moves };
  Object.assign(STRIKES, { erupt: { dmg: 2 }, firecharge: { dmg: 2 }, rime: { dmg: 1, slow: 3 }, frostwave: { dmg: 2, slow: 3 }, shards: { dmg: 1 }, shardstorm: { dmg: 2 }, root: { dmg: 1, slow: 3 }, entangle: { dmg: 1, slow: 2 }, crowdive: { dmg: 1 } });
  Object.assign(SHOUTS, { erupt: 'ERUPTION', firecharge: 'FLAMING CHARGE', rime: 'RIME BURST', frostwave: 'FREEZING WAVE', shards: 'SHARD SPRAY', shardstorm: 'SHARD STORM', root: 'GRASPING ROOT', entangle: 'ENTANGLEMENT', shriek: 'SHRIEK', crowdive: 'MURDER DIVE' });
}
