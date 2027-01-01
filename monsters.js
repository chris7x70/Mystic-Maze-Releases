'use strict';
// ===== The Monster Bestiary: 24 monsters, 8 reusable behaviors, 3-phase attacks, threat budget =====
// Fields: hp, atk (1 => 1 half-heart, 2 => 3 half-hearts), spd (tiles/sec), tier 1-5, pts, sz (1=16px,2=32px,3=48px), hw (collision half-width),
// idle/act = behavior while unaware/aware (wander guard ambush scavenge | chase intercept ranged charge flee), det = detection (path tiles),
// at = attack type, spawn = emerging structure, plus special-defense flags.
const BEST = {
  bat: { name: 'BAT', hp: 1, atk: 1, spd: 4.2, tier: 1, pts: 25, sz: 1, hw: 4, idle: 'wander', act: 'chase', det: 6, at: 'bite', spawn: 'cave', fly: 1, erratic: .45 },
  skeleton: { name: 'SKELETON', hp: 2, atk: 1, spd: 2.6, tier: 2, pts: 100, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 7, at: 'sword', spawn: 'door', poisonImm: 1, loot: 'weapon' },
  wolf: { name: 'WOLF', hp: 3, atk: 1, spd: 4.5, tier: 3, pts: 150, sz: 1, hw: 6, idle: 'guard', R: 6, act: 'intercept', det: 9, at: 'lunge', spawn: 'cave', leash: 12 },
  mummy: { name: 'MUMMY', hp: 3, atk: 1, spd: 1.8, tier: 2, pts: 125, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 8, lose: 16, at: 'claw', spawn: 'coffin', poisonImm: 1, fireWeak: 1 },
  dragon: { name: 'DRAGON', hp: 16, atk: 2, spd: 1.7, tier: 5, pts: 1000, sz: 3, hw: 9, idle: 'guard', R: 4, act: 'chase', det: 7, at: 'breath', spawn: 'cave', fireImm: 1, armor: 1, leash: 6, loot: 'hoard' },
  ghost: { name: 'GHOST', hp: 2, atk: 1, spd: 2.8, tier: 2, pts: 100, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 8, contact: 1, phase: 1, spawn: 'coffin', fly: 1 },
  spider: { name: 'SPIDER', hp: 2, atk: 1, spd: 3.2, tier: 2, pts: 100, sz: 1, hw: 5, idle: 'ambush', act: 'chase', det: 4, at: 'bite', spawn: 'egg', slowHit: 1, fireWeak: 1 },
  gremlin: { name: 'GREMLIN', hp: 2, atk: 1, spd: 3.8, tier: 2, pts: 100, sz: 1, hw: 5, idle: 'scavenge', act: 'flee', det: 5, at: 'claw', spawn: 'cellar', thief: 1 },
  snake: { name: 'SNAKE', hp: 1, atk: 1, spd: 3.5, tier: 1, pts: 50, sz: 1, hw: 3, idle: 'wander', act: 'chase', det: 4, at: 'lunge', spawn: 'hole', poisonHit: 1, poisonImm: 1 },
  zombie: { name: 'ZOMBIE', hp: 3, atk: 1, spd: 1.6, tier: 2, pts: 100, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 6, at: 'claw', spawn: 'cellar', poisonImm: 1 },
  blob: { name: 'BLOB', hp: 1, atk: 1, spd: 1.5, tier: 1, pts: 25, sz: 1, hw: 5, idle: 'wander', act: 'wander', det: 0, contact: 1, pauses: 1, spawn: 'water', poisonImm: 1 },
  yeti: { name: 'YETI', hp: 6, atk: 2, spd: 2.2, tier: 4, pts: 400, sz: 2, hw: 7, idle: 'guard', R: 5, act: 'chase', det: 6, at: 'punch', spawn: 'cave', freezeImm: 1, fireWeak: 1, leash: 9, loot: 'crystal' },
  gargoyle: { name: 'GARGOYLE', hp: 5, atk: 1, spd: 3, tier: 4, pts: 300, sz: 2, hw: 7, idle: 'ambush', act: 'chase', det: 4, at: 'claw', spawn: 'statue', dormantRes: 1 },
  vampire: { name: 'VAMPIRE', hp: 4, atk: 1, spd: 3.6, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 9, at: 'bite', spawn: 'coffin', drain: 1, fleeHurt: 1 },
  imp: { name: 'IMP', hp: 2, atk: 1, spd: 3.4, tier: 2, pts: 100, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 8, at: 'proj', pk: 'ball', spawn: 'portal', fireImm: 1 },
  goblin: { name: 'GOBLIN', hp: 2, atk: 1, spd: 3.2, tier: 2, pts: 75, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 5, at: 'sword', spawn: 'door' },
  troll: { name: 'TROLL', hp: 6, atk: 2, spd: 1.8, tier: 4, pts: 350, sz: 2, hw: 7, idle: 'wander', act: 'chase', det: 5, at: 'slam', spawn: 'cave', regen: 1, smash: 1 },
  minotaur: { name: 'MINOTAUR', hp: 6, atk: 2, spd: 2.4, tier: 4, pts: 400, sz: 1, hw: 6, idle: 'guard', R: 6, act: 'charge', det: 8, at: 'charge', spawn: 'door', leash: 10 },
  rat: { name: 'GIANT RAT', hp: 1, atk: 1, spd: 3.6, tier: 1, pts: 25, sz: 1, hw: 3, idle: 'wander', act: 'chase', det: 3, at: 'bite', spawn: 'hole', erratic: .35 },
  scorpion: { name: 'SCORPION', hp: 3, atk: 1, spd: 2.8, tier: 3, pts: 150, sz: 1, hw: 5, idle: 'guard', R: 4, act: 'chase', det: 4, at: 'tail', spawn: 'hole', poisonHit: 1, poisonImm: 1, frontArmor: 1, leash: 7 },
  warlock: { name: 'WARLOCK', hp: 3, atk: 1, spd: 2, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 9, at: 'proj', pk: 'bolt', spawn: 'portal', shieldCycle: 1, loot: 'mana' },
  serpent: { name: 'SEA SERPENT', hp: 4, atk: 1, spd: 3.5, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 6, at: 'proj', pk: 'water', spawn: 'water' },
  golem: { name: 'STONE GOLEM', hp: 8, atk: 2, spd: 1.3, tier: 4, pts: 500, sz: 2, hw: 7, idle: 'guard', R: 5, act: 'chase', det: 5, at: 'slam', spawn: 'statue', projRes: 1, heavyWeak: 1, leash: 8 },
  reaper: { name: 'THE REAPER', hp: 12, atk: 2, spd: 3.5, tier: 5, pts: 750, sz: 1, hw: 6, idle: 'wander', act: 'chase', det: 14, at: 'scythe', spawn: 'portal', phase: 1, slowImm: 1, poisonImm: 1 }
};
const ATKT = { bite: { w: .25, r: .6 }, sword: { w: .35, r: .8 }, claw: { w: .3, r: .7 }, lunge: { w: .4, r: .8 }, proj: { w: .5, r: 1 }, punch: { w: .75, r: 1.5 }, charge: { w: .8, r: 1.5 }, slam: { w: 1, r: 2 }, breath: { w: 1.25, r: 2.5 }, scythe: { w: .9, r: 1.4 }, tail: { w: .45, r: 1 } };
const UNDEAD = { skeleton: 1, zombie: 1, ghost: 1, mummy: 1, vampire: 1, reaper: 1 };
const TIERTHREAT = [0, 1, 2, 4, 8, 16], LOOTCH = [0, .10, .20, .35, .75, 1];
// per-world population: p = primary inhabitants, e = elites, b = boss
const WPOP = [
  { p: ['skeleton', 'imp', 'blob', 'gremlin'], e: ['minotaur'], b: 'dragon' }, { p: ['bat', 'skeleton', 'wolf'], e: ['yeti', 'golem'] },
  { p: ['spider', 'wolf', 'ghost', 'snake'], e: ['troll'] }, { p: ['skeleton', 'zombie', 'ghost', 'bat'], e: ['reaper'] },
  { p: ['rat', 'gremlin', 'zombie', 'snake'], e: ['serpent'] }, { p: ['mummy', 'snake', 'scorpion'], e: ['golem'] },
  { p: ['goblin', 'gremlin', 'rat', 'spider'], e: ['troll'] }, { p: ['imp', 'blob', 'skeleton', 'wolf'], e: ['minotaur'], b: 'dragon' },
  { p: ['blob', 'snake', 'spider', 'zombie'], e: ['serpent'] }, { p: ['vampire', 'bat', 'skeleton', 'ghost'], e: ['gargoyle'] },
  { p: ['serpent', 'zombie', 'blob'], e: ['serpent'] }, { p: ['imp', 'warlock', 'ghost', 'gremlin'], e: ['warlock'] },
  { p: ['skeleton', 'goblin', 'rat'], e: ['golem'] }, { p: ['spider', 'snake', 'scorpion', 'rat'], e: ['spider'] },
  { p: ['ghost', 'warlock', 'gargoyle'], e: ['golem'] }, { p: ['gremlin', 'imp', 'ghost', 'zombie'], e: ['troll'] }, { p: ['ghost', 'warlock', 'gargoyle'], e: ['reaper'] }
];

// ---------- sprites (16x16 base; 2x / 3x for large and giant) ----------
D.m_bat = D.flyer; D.m_skeleton = D.walker;
D.m_wolf = (g, o) => { const f = o.f; g.r(1, 2, 6, 10, 5); g.r(2, 2, 6, 10, 1); g.r(1, 11, 4, 4, 5); g.r(2, 12, 4, 3, 3); g.p(1, 11, 3); g.p(1, 14, 3); g.p(0, 13, 5); g.r(1, 0, 5, 3, 2); g.r(2, 3, 11, 2, 3 + f); g.r(2, 9, 11, 2, 4 - f); g.r(2, 5, 11, 2, 4 - f); g.r(2, 7, 11, 2, 3 + f); };
D.m_mummy = (g, o) => { const f = o.f; g.r(2, 5, 1, 6, 5); g.r(0, 5, 3, 6, 1); g.p(0, 6, 2); g.p(0, 9, 2); g.r(2, 4, 6, 8, 6); g.r(0, 4, 8, 8, 1); g.r(0, 4, 10, 8, 1); g.r(2, 2, 6, 2, 6); g.r(2, 12, 6, 2, 6); g.r(2, 5, 12, 2, 3 - f); g.r(2, 9, 12, 2, 2 + f); };
D.m_dragon = (g, o) => { const f = o.f; g.r(1, 4, 6, 8, 7); g.r(2, 6, 8, 4, 4); g.r(1, 5, 1, 6, 5); g.r(2, 6, 4, 4, 3); g.p(0, 7, 5); g.p(0, 8, 5); g.p(2, 6, 3); g.p(2, 9, 3); g.r(2, 4, 0, 1, 2); g.r(2, 11, 0, 1, 2); g.r(2, 0, 4 + f, 4, 6); g.r(2, 12, 4 + f, 4, 6); g.r(1, 0, 5 + f, 2, 2); g.r(1, 14, 5 + f, 2, 2); g.r(1, 6, 13, 4, 3); g.r(1, 7, 15, 2, 1); g.r(2, 4, 13, 2, 2); g.r(2, 10, 13, 2, 2); };
D.m_ghost = (g, o) => { const f = o.f; g.r(2, 4, 2, 8, 10); g.r(2, 5, 1, 6, 1); g.r(0, 6, 5, 2, 3); g.r(0, 9, 5, 2, 3); g.r(0, 7, 9, 2, 2); for (let i = 0; i < 4; i++) g.r(0, 4 + i * 2 + f, 12, 1, 1 + (i + f) % 2); g.r(2, 4, 12, 1, 2 - f); g.r(2, 11, 12, 1, 1 + f); g.r(2, 2, 7, 2, 2); g.r(2, 12, 7, 2, 2); };
D.m_spider = (g, o) => { const f = o.f; g.r(1, 5, 6, 6, 6); g.r(1, 6, 3, 4, 3); g.p(2, 7, 4); g.p(2, 8, 4); g.r(2, 7, 8, 2, 2); for (let i = 0; i < 4; i++) { const y = 3 + i * 2 + (i % 2) * f; g.r(2, 1, y, 4, 1); g.r(2, 11, y, 4, 1); g.p(2, 1, y + 1); g.p(2, 14, y + 1); } };
D.m_gremlin = (g, o) => { const f = o.f; g.r(2, 4, 3, 8, 5); g.r(2, 2, 4, 2, 3); g.r(2, 12, 4, 2, 3); g.p(0, 6, 5); g.p(0, 9, 5); g.r(0, 6, 7, 4, 1); g.r(1, 5, 8, 6, 4); g.r(2, 3, 8, 2, 3); g.r(2, 11, 8, 2, 3); g.r(1, 5, 12, 2, 3 - f); g.r(1, 9, 12, 2, 2 + f); };
D.m_snake = (g, o) => { g.r(2, 3, 11, 10, 2); g.r(2, 3, 7, 2, 6); g.r(2, 3, 7, 8, 2); g.r(2, 9, 4, 2, 5); g.r(2, 9, 4, 4, 2); g.r(1, 11, 2, 3, 3); g.p(0, 12, 3); g.p(2, 14, 3); if (o.f) g.p(2, 15, 3); g.p(1, 5, 11); g.p(1, 8, 11); g.p(1, 6, 8); };
D.m_zombie = (g, o) => { const f = o.f; g.r(2, 5, 2, 6, 5); g.p(0, 6, 4); g.p(0, 9, 4); g.r(0, 7, 6, 2, 1); g.r(1, 4, 7, 8, 5); g.p(0, 6, 9); g.p(0, 9, 10); g.r(2, 2, 7, 2, 5); g.r(2, 12, 7, 2, 5); g.r(1, 5, 12, 2, 3 - f); g.r(1, 9, 12, 2, 2 + f); };
D.m_blob = (g, o) => { const s = o.f; g.r(1, 3, 8 - s, 10, 6 + s); g.r(1, 4, 6 - s, 8, 3); g.r(1, 5, 5 - s, 6, 1); g.r(0, 6, 8 - s, 2, 2); g.r(0, 9, 8 - s, 2, 2); g.p(2, 5, 6 - s); g.p(2, 6, 7 - s); g.r(0, 7, 11, 2, 1); };
D.m_yeti = (g, o) => { const f = o.f; g.r(2, 3, 4, 10, 8); g.r(1, 3, 6, 10, 1); g.r(1, 3, 9, 10, 1); g.r(2, 4, 0, 8, 6); g.r(0, 5, 2, 6, 3); g.p(2, 6, 3); g.p(2, 9, 3); g.r(2, 0, 4, 3, 8); g.r(2, 13, 4, 3, 8); g.r(0, 0, 11, 3, 1); g.r(0, 13, 11, 3, 1); g.r(2, 3, 12, 4, 3 - f); g.r(2, 9, 12, 4, 2 + f); };
D.m_gargoyle = (g, o) => { g.r(1, 0, 3, 4, 8); g.r(1, 12, 3, 4, 8); g.r(2, 4, 5, 8, 9); g.r(2, 5, 1, 6, 5); g.p(2, 4, 0); g.p(2, 11, 0); g.p(0, 6, 3); g.p(0, 9, 3); g.r(0, 7, 5, 2, 1); g.r(2, 3, 13, 2, 2); g.r(2, 11, 13, 2, 2); g.r(1, 6, 8, 4, 1); };
D.m_vampire = (g, o) => { const f = o.f; g.r(1, 3, 5, 10, 9); g.r(2, 3, 5, 2, 3); g.r(2, 11, 5, 2, 3); g.r(2, 6, 1, 4, 5); g.r(0, 6, 1, 4, 1); g.p(1, 7, 3); g.p(1, 8, 3); g.p(0, 7, 5); g.p(0, 8, 5); g.r(0, 6, 6, 4, 6); g.r(2, 7, 7, 2, 4); g.r(2, 5, 13, 2, 2 - f + 1); g.r(2, 9, 13, 2, 1 + f + 1); };
D.m_imp = (g, o) => { const f = o.f; g.r(1, 1, 5 + f, 3, 3); g.r(1, 12, 5 + f, 3, 3); g.p(2, 5, 1); g.p(2, 10, 1); g.r(2, 5, 2, 6, 4); g.p(0, 6, 3); g.p(0, 9, 3); g.r(1, 6, 6, 4, 4); g.r(2, 10, 9, 1, 3); g.r(2, 11, 11, 2, 1); g.r(1, 5, 10, 2, 3 - f); g.r(1, 9, 10, 2, 2 + f); };
D.m_goblin = (g, o) => { const f = o.f; g.r(2, 2, 3, 2, 2); g.r(2, 12, 3, 2, 2); g.r(2, 4, 2, 8, 5); g.p(1, 8, 5); g.p(0, 6, 3); g.p(0, 9, 3); g.r(1, 5, 7, 6, 5); g.r(2, 12, 4, 2, 8); g.r(1, 11, 3, 4, 3); g.r(2, 5, 12, 2, 3 - f); g.r(2, 9, 12, 2, 2 + f); };
D.m_troll = (g, o) => { const f = o.f; g.r(1, 2, 5, 12, 9); g.r(2, 5, 7, 6, 4); g.r(2, 5, 1, 6, 5); g.p(0, 6, 3); g.p(0, 9, 3); g.p(2, 6, 5); g.p(2, 9, 5); g.r(2, 14, 2, 2, 10); g.r(1, 13, 1, 4, 3); g.r(1, 0, 6, 2, 6); g.r(1, 3, 13, 4, 3 - f); g.r(1, 9, 13, 4, 2 + f); };
D.m_minotaur = (g, o) => { const f = o.f; g.r(2, 1, 2, 2, 2); g.r(2, 13, 2, 2, 2); g.r(2, 3, 1, 2, 2); g.r(2, 11, 1, 2, 2); g.r(2, 5, 2, 6, 4); g.r(1, 6, 5, 4, 3); g.p(0, 7, 6); g.p(0, 8, 6); g.p(0, 6, 3); g.p(0, 9, 3); g.r(1, 3, 7, 10, 6); g.r(2, 13, 4, 1, 9); g.r(2, 11, 3, 3, 3); g.r(2, 4, 13, 3, 3 - f); g.r(2, 9, 13, 3, 2 + f); };
D.m_rat = (g, o) => { const f = o.f; g.r(1, 4, 8, 7, 4); g.r(2, 10, 8, 3, 3); g.p(2, 10, 7); g.p(2, 12, 7); g.p(0, 12, 9); g.r(2, 0, 10 - f, 4, 1); g.r(2, 5, 12, 1, 1 + f); g.r(2, 9, 12, 1, 2 - f); };
D.m_scorpion = (g, o) => { const f = o.f; g.r(1, 5, 7, 6, 5); g.r(2, 2, 3, 3, 3); g.r(2, 11, 3, 3, 3); g.r(2, 3, 6, 2, 2); g.r(2, 11, 6, 2, 2); g.p(0, 6, 8); g.p(0, 9, 8); g.r(2, 7, 12, 2, 3); g.r(2, 6, 14 - f, 4, 2); g.p(1, 5, 13); for (let i = 0; i < 3; i++) { g.p(2, 4, 8 + i * 2); g.p(2, 11, 8 + i * 2); } };
D.m_warlock = (g, o) => { g.r(1, 5, 0, 6, 2); g.r(1, 4, 2, 8, 1); g.r(0, 5, 3, 6, 3); g.p(2, 6, 4); g.p(2, 9, 4); g.r(1, 3, 6, 10, 8); g.r(2, 6, 6, 4, 2); g.r(2, 7, 8, 2, 1); g.r(2, 14, 3, 1, 10); if (o.f) g.r(2, 13, 1, 3, 2); else g.r(2, 14, 1, 1, 2); };
D.m_serpent = (g, o) => { const f = o.f; g.r(2, 0, 9, 5, 2); g.r(2, 4, 7, 5, 2); g.r(2, 8, 9, 5, 2); g.r(2, 12, 7, 3, 2); g.r(2, 11, 3, 4, 5); g.r(1, 10, 2, 1, 5); g.r(1, 15, 2 + f, 1, 4); g.p(0, 13, 4); g.p(0, 14, 4); g.r(1, 1, 11, 2, 2); };
D.m_golem = (g, o) => { const f = o.f; g.r(1, 2, 4, 12, 10); g.r(2, 3, 5, 10, 2); g.r(2, 5, 0, 6, 4); g.r(0, 6, 2, 1, 1); g.r(0, 9, 2, 1, 1); g.p(0, 5, 8); g.p(0, 6, 9); g.p(0, 10, 11); g.r(2, 0, 6, 3, 5); g.r(2, 13, 6, 3, 5); g.r(1, 3, 14 - f, 4, 2); g.r(1, 9, 13 + f, 4, 3 - f); };
D.m_reaper = (g, o) => { const f = o.f; g.r(1, 4, 1, 8, 6); g.r(0, 5, 3, 6, 3); g.p(2, 6, 4); g.p(2, 9, 4); g.r(1, 3, 7, 10, 7); for (let i = 0; i < 5; i++) g.p(0, 3 + i * 2 + f, 14); g.r(2, 14, 0, 1, 14); g.r(2, 10, 0, 5, 1); g.r(2, 10, 1, 2, 2); g.r(2, 5, 8, 6, 1); };

// ---------- spawning / populations ----------
function monsterThreat() { let t = 0; for (const e of G.enemies) if (e.my === undefined && !(e.lord >= 0)) t += TIERTHREAT[e.tier] * (e.lv ? SMART.cost[e.lv] : 1); return t; }   // Mystic Monsters and armies are not part of the maze's own threat
// big monsters fit any corridor, so they only need an open tile to appear on
function nearestOpen(x, y) {
  for (let r = 0; r < 8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = x + i, b = y + j; if (!solidT(a, b) && tileAt(a, b) !== T.PIT) return [a, b]; }
  return null;
}
function spawnEnemy(id, x, y, elite) {
  const B = BEST[id]; if (!B) return null; let sx = x, sy = y;
  if (G.eliteRate && !B.portal && !B.boss && Math.random() < G.eliteRate) elite = true;
  if (B.sz >= 2) { const w = nearestOpen(x, y); if (!w) return null; sx = w[0]; sy = w[1]; } else if (solidT(x, y)) return null;
  const hp = B.hp * (elite ? 3 : 1) * 12;   // same HP scale as warriors
  const e = {
    id, b: B, x: sx * TS + 8, y: sy * TS + 8, ttx: sx, tty: sy, home: { x: sx, y: sy }, hp, maxhp: hp, spd: B.spd * 16 * (.95 + Math.random() * .1), dmg: B.atk >= 2 ? 3 : 1, pts: B.pts * (elite ? 3 : 1), hw: B.hw, sz: B.sz,
    tier: Math.min(5, B.tier + (elite ? 1 : 0)), elite: !!elite, st: B.idle === 'ambush' ? 'dormant' : 'move', stT: 0, stun: 0, frz: 0, flash: 0, hc: {}, f: 0, ft: 0, dir: 2, cdA: 1 + Math.random(), cdC: 0, aware: false, loot: [],
    noHurt: 0, shT: 2 + Math.random() * 3, shield: 0, fleeT: 0, fled: 0, phasing: false, phT: 2 + Math.random() * 4, pauseT: 0, drained: 0, tele: null, dashSteps: 0, dashHit: false, guardian: false
  };
  if (G.hpMul) { e.hp = e.maxhp = Math.round(e.maxhp * G.hpMul); e.spd *= G.spdMul || 1; }
  G.enemies.push(e); G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .3 }); if (G.smart) Smart.born(e); return e;
}
function worldPop() { return WPOP[G.worldIdx] || WPOP[0]; }
function poolByTier(t) {
  const wp = worldPop(), all = wp.p.concat(wp.e);
  let c = all.filter(id => BEST[id].tier === t); if (c.length) return c;
  c = all.filter(id => Math.abs(BEST[id].tier - t) === 1); if (c.length) return c;
  return all;
}
function pickEnemyType() { // used by spawners: weighted toward low tiers, constrained by the threat budget and the spawner's structure
  return null;
}
function spawnFromSpawner(s) {
  const wp = worldPop(), room = G.budget - monsterThreat(), late = G.time > 80 || G.frenzy;
  let c = wp.p.concat(late ? wp.e : []).filter(id => TIERTHREAT[BEST[id].tier] <= room);
  const match = c.filter(id => BEST[id].spawn === s.style); if (match.length) c = match;
  if (!c.length) return false;
  const w = c.map(id => [0, 5, 4, 2, 1, 0][BEST[id].tier] || 1), tot = w.reduce((a, b) => a + b, 0); let r = Math.random() * tot, pick = c[0];
  for (let i = 0; i < c.length; i++) { r -= w[i]; if (r <= 0) { pick = c[i]; break; } }
  return !!spawnEnemy(pick, s.x + DX[s.dir], s.y + DY[s.dir], false);
}
const crowdOf = () => G.house && G.house.crowd || 1;   // Custom Match: a horde, or a quiet maze
function canSpawnMore() { return (G.hunt ? Hunter.foes() : G.royale ? Royale.wild() : G.enemies.length) < (G.teams && (G.stage || G.royale) ? ROYALE.war.wild : G.frenzy ? 24 : 18) * crowdOf() && monsterThreat() < G.budget * crowdOf(); }
function populate() {
  G.budget = 36; const wp = worldPop();
  for (const s of G.W.spawners) { const id = mrand.pick(wp.p.concat(wp.e)); s.style = BEST[id].spawn; }
  const plan = [], crowd = crowdOf(); if (wp.b) plan.push(wp.b);
  const need = { 1: 6, 2: 5, 3: 3, 4: 1 }; for (const t of [4, 3, 2, 1]) for (let i = 0; i < Math.round(need[t] * crowd); i++) plan.push(mrand.pick(poolByTier(t)));
  let thr = 0;
  for (const id of plan) {
    const cost = TIERTHREAT[BEST[id].tier]; if (thr + cost > G.budget * crowd) continue;
    const pl = dropPool(false).filter(q => STARTS.every(s => Math.abs(s.x - q[0]) + Math.abs(s.y - q[1]) > 12)); if (!pl.length) break;
    const q = mrand.pick(pl); if (spawnEnemy(id, q[0], q[1], false)) thr += cost;
  }
}
function spawnGuardian() {
  // Quick Match gets the world's named boss; an expedition asks for an ordinary Guardian with G.plainGuardian
  if (!G.plainGuardian) { const pl = dropPool(false).filter(([x, y]) => G.players.every(p => Math.abs(tx(p) - x) + Math.abs(ty(p) - y) > 8)); if (pl.length) { const [x, y] = mrand.pick(pl); if (spawnBoss(G.worldIdx, x, y, true)) return; } }
  const wp = worldPop(), id = wp.b || mrand.pick(wp.e), B = BEST[id], elite = B.tier < 4;
  const sp = G.W.spawners.filter(s => !s.sealed); const s = sp.length ? mrand.pick(sp) : null; let q = s ? [s.x + DX[s.dir], s.y + DY[s.dir]] : mrand.pick(dropPool(false));
  const e = spawnEnemy(id, q[0], q[1], elite); if (e) { e.guardian = true; e.aware = true; e.st = 'move'; G.budget += TIERTHREAT[e.tier]; announce('A GUARDIAN HAS ENTERED: ' + (elite ? 'ELITE ' : '') + B.name + '!', 3.5); }
}

// ---------- voices ----------
const VOICE = { bat: 'mon_bat', skeleton: 'mon_skeleton', wolf: 'mon_wolf', yeti: 'mon_wolf', minotaur: 'mon_wolf', troll: 'mon_wolf', dragon: 'mon_dragon', ghost: 'mon_ghost', reaper: 'mon_ghost', vampire: 'mon_ghost', blob: 'mon_blob' };
const voiceOf = e => typeof CRIES !== 'undefined' && CRIES[e.id] ? 'v_' + e.id : VOICE[e.id] || 'mon_default';
// wounded or falling, in its own voice (nothing where the voices are not loaded)
const cry = (e, how) => { if (typeof CRIES !== 'undefined' && CRIES[e.id]) sfx(how + e.id); };

// ---------- damage and death ----------
function hurtMonster(e, dmg, sx, sy, owner, kind, freeze, opt) {
  const B = e.b; if (e.gone || e.my !== undefined && !(owner && owner.isPlayer) || e.altar && !(owner && owner.isPlayer) || ours(owner, e)) return false;   // taken by a crystal; or a Mystic or an altar, which only a warrior can harm; or your own army
  const many = opt && opt.many;   // the blows of one Ultimate share an allowance of their own, so the pause between burns does not swallow them
  if (e.hc[kind] > 0 && !many) return false;
  if (opt && opt.cap) { dmg = Math.round(dmg * (opt.mul || 1)); if (owner && owner.isPlayer && owner.cl.undead && UNDEAD[e.id]) dmg = Math.round(dmg * 1.25); dmg = Math.min(opt.cap, dmg); }   // gear and calling first, then the limit, then whatever the monster is made of
  else if (owner && owner.dmgMul) dmg = Math.round(dmg * owner.dmgMul);
  if (e.boss) dmg = bossDamage(e, dmg, owner, kind);
  if (e.rare) { if (!owner || !owner.isPlayer) return false; dmg = Rare.soften(e, dmg, sx, sy); freeze = 0; if (owner.team === 0 && !owner.ai) e.human = true; }
  if (!many && (kind === 'fire' || kind === 'spike' || kind === 'vent')) e.hc[kind] = .5;
  let stunT = 0; if (kind === 'stun') { stunT = .6; kind = 'heavy'; }
  const asleep = e.st === 'dormant'; if (asleep) { e.st = 'move'; e.aware = true; }
  if (e.shield > 0) { sfx('block'); G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .15 }); return false; }
  if ((kind === 'fire') && B.fireImm) return false;
  if (kind === 'fire' && B.fireWeak) dmg += 24;
  if (B.dormantRes && asleep && !(e.lv < 2)) dmg = Math.max(0, dmg - 12);   // stone still: the blow that wakes it lands softer
  if ((kind === 'arrow' || kind === 'bolt') && B.projRes) dmg = Math.max(0, dmg - 8);
  if (kind === 'heavy' && B.heavyWeak) dmg += 12;
  if (B.armor && e.st !== 'recover') dmg = Math.max(6, dmg - 8);
  if (B.frontArmor && sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) > 0) dmg = Math.max(0, dmg - 8);
  const oc = owner && owner.isPlayer ? owner.cl : null;
  if (oc && oc.undead && UNDEAD[e.id] && !(opt && opt.cap)) dmg = Math.round(dmg * 1.25);
  if (e.lv) dmg = Smart.soak(e, dmg, sx, sy, kind, owner);
  if (dmg <= 0) { sfx('block'); return false; } if (e.my !== undefined) { dmg = Hunter.soften(e, dmg); if (dmg <= 0) return false; }
  if (stunT && !(e.lv && Smart.sturdy(e))) e.stun = Math.max(e.stun, stunT);
  if (opt && opt.hard !== undefined) dmg = Math.min(dmg, opt.hard);   // a Mystic Weapon: no weakness or bonus carries it past its limit
  if (owner && owner.isPlayer) { const got = Math.min(dmg, e.hp); (e.by || (e.by = {}))[owner.id] = (e.by[owner.id] || 0) + got; if (typeof BossLoot !== 'undefined') BossLoot.hit(e, owner, got); if (G.rules && G.rules.hurt) G.rules.hurt(e, owner, got); }
  G.fx.push({ k: 'hit', x: e.x, y: e.y, t: .18 }); if (dmg >= 24 || e.hp <= dmg) { G.stop = e.hp <= dmg ? .06 : .035; }
  e.hp -= dmg; e.flash = .15; e.noHurt = 0; sfx(kind === 'heavy' ? 'hammer' : kind === 'melee' && owner && owner.isPlayer ? 'sword_hit' : 'hit');
  if (freeze && !B.freezeImm && !B.slowImm) e.frz = Math.max(e.frz, freeze);
  if (B.fleeHurt && !(e.lv < 2) && !e.fled && e.hp <= e.maxhp / 2 && e.hp > 0) { e.fled = 1; e.fleeT = 3; }
  if (e.hp > 0 && !(e.cryT > G.time) && (e.my !== undefined || e.hp <= e.maxhp / 2)) { e.cryT = G.time + (e.boss ? 4 : 1.5); cry(e, 'vh_'); }
  if (e.hp <= 0) { if (!(e.lv && Smart.rises(e, kind, owner))) killEnemy(e, owner); } else if (e.my !== undefined) Hunter.struck(e, owner); else if (e.lv) Smart.struck(e, sx, sy);
  return true;
}
function killEnemy(e, owner) {
  const i = G.enemies.indexOf(e); if (i < 0) return; G.enemies.splice(i, 1); if (e.lv) { Smart.dying(e); if (owner && owner.isPlayer && !owner.ai) Smart.note(e, true); }
  if (G.quest && owner && owner.isPlayer && owner.id === 0) QuestSession.onKill(e);
  if (e.rare) return Rare.fallen(e, owner);
  if (owner && owner.rg) Rare.wages(owner, e);
  if (G.royale && Royale.fallen(e, owner)) { G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .4 }); return; }
  if (G.rules && G.rules.kill) G.rules.kill(e, owner); if (G.legend && owner && owner.tl) Legends.felled(owner, e);
  if (owner && owner.isPlayer) { addScore(owner, e.pts, true); owner.stats.kills++; if (owner.cl.soul) owner.mana = Math.min(100, owner.mana + owner.cl.soul); }
  G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .4 }); if (G.runes) freeSpirit(e, owner);
  const B = e.b, tX = Math.floor(e.x / TS), tY = Math.floor(e.y / TS);
  if (e.decoy) return;
  cry(e, 'vd_');
  if (typeof Finale !== 'undefined') { if (e.boss) Finale.bossDown(e); else Finale.fell(e.x, e.y); }
  if (e.boss) { announce(B.name + ' HAS FALLEN!', 3); G.bossDown = e.boss; for (const m of G.enemies) if (m.decoy) m.hp = 0; G.enemies = G.enemies.filter(m => !m.decoy); if (canStone()) placeStone(e.x, e.y); }
  if (typeof BossLoot !== 'undefined') BossLoot.fallen(e);
  if (e.elite && typeof MysticArms !== 'undefined') MysticArms.chance(e.x, e.y);
  if (typeof MonsterLoot !== 'undefined') MonsterLoot.fallen(e, owner);
  Hour.slain(e); if (G.stageKill) G.stageKill(e, owner); if (e.vg !== undefined) return;   // the guards of a vault carry nothing of their own
  for (const it of e.loot) spawnItem(it, e.x + (Math.random() - .5) * 8, e.y + (Math.random() - .5) * 8);
  if (B.loot === 'hoard') { for (let k = 0; k < 6; k++) tileItem('gold', tX, tY, true); for (let k = 0; k < 4; k++) tileItem('gem', tX, tY, true); tileItem('heart', tX, tY, true); }
  else if (mrand.chance(LOOTCH[e.tier])) {
    if (B.loot === 'weapon' && mrand.chance(.5)) tileItem('w:' + mrand.pick(['sword', 'axe', 'bow', 'dagger']), tX, tY);
    else if (B.loot === 'mana') tileItem('crystal', tX, tY); else if (B.loot === 'crystal') { tileItem('gem', tX, tY, true); tileItem('crystal', tX, tY, true); }
    else lootDrop(e.x, e.y, e.tier >= 4);
  }
  if (e.tier >= 4) { lootDrop(e.x, e.y, true); if ((e.elite || e.guardian) && canStone() && spare()) placeStone(e.x, e.y); }
  if (e.guardian && !e.boss) { if (!G.seals) announce(G.siege ? 'A GUARDIAN HAS FALLEN!' : 'THE GUARDIAN HAS FALLEN!', 2.5); G.budget = Math.max(36, G.budget - TIERTHREAT[e.tier]); }
}

// ---------- movement and behaviors ----------
// trolls and Guardians walk straight through crates and barrels
const smashes = e => e.b.smash && !(e.lv < 2) || e.guardian;
function monsterCanEnter(e, x, y) {
  if (x < 0 || y < 0 || x >= MW || y >= MH) return false; const B = e.b, t = tileAt(x, y), interior = x > 0 && y > 0 && x < MW - 1 && y < MH - 1;
  if (SOLID[t]) {
    if (e.phasing && interior && (t === T.WALL || t === T.CRACK || t === T.CRATE || t === T.BARREL)) return true;
    if (smashes(e) && (t === T.CRATE || t === T.BARREL)) return true; return false;
  }
  if (t === T.PIT && !B.fly && !e.phasing) return false;
  return true;
}
function targetInfo(e) {
  if (G.royale) return Royale.prey(e);
  let best = null; const x = e.ttx, y = e.tty;
  for (let i = 0; i < G.players.length; i++) {
    const p = G.players[i]; if (!p || !p.alive || p.escaped || unseen(p) || p.hideT > 0) continue; const df = G.df[i]; let d = df ? df.dist[idx(x, y)] : -1;
    const man = Math.abs(tx(p) - x) + Math.abs(ty(p) - y);
    if (d < 0) { if (e.phasing || e.b.phase) d = man; else d = e.guardian ? 999 + man : 999; }   // a Guardian still goes for whoever is closest
    const rank = e.lv ? d - Smart.appeal(e, p, i) : d; if (!best || rank < best.rank) best = { i, p, dist: d, man, rank };
  }
  return best;
}
function dirOf(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); }
function areaFor(e, kind, dir) {
  const x = e.ttx, y = e.tty, out = [], line = n => { for (let i = 1; i <= n; i++) { const a = x + DX[dir] * i, b = y + DY[dir] * i; if (solidT(a, b)) break; out.push([a, b]); } };
  switch (kind) {
    case 'bite': case 'sword': case 'claw': case 'punch': line(1); out.push([x, y]); break;
    case 'lunge': line(2); break; case 'tail': line(2); break; case 'proj': line(8); break; case 'breath': line(6); break; case 'charge': line(10); break;
    case 'slam': case 'scythe': for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!solidT(x + i, y + j)) out.push([x + i, y + j]); break;
  }
  return out;
}
function tryStartAttack(e, tg) {
  const B = e.b; if (!B.at || e.cdA > 0 || !tg) return false; const p = tg.p, px = tx(p), py = ty(p), x = e.ttx, y = e.tty;
  let dir;
  if (px === x && py !== y) dir = py < y ? 0 : 2; else if (py === y && px !== x) dir = px < x ? 3 : 1; else if (px === x && py === y) dir = e.dir;
  else if ((B.at === 'slam' || B.at === 'scythe') && Math.max(Math.abs(px - x), Math.abs(py - y)) <= 1) dir = dirOf(px - x, py - y); else return false;
  const area = areaFor(e, B.at, dir); if (!area.some(([a, b]) => a === px && b === py)) return false;
  if ((B.at === 'proj' || B.at === 'charge' || B.at === 'breath') && Math.abs(px - x) + Math.abs(py - y) < 2 && B.at !== 'breath') { /* too close for a shot: allow melee-ish */ }
  e.dir = dir; e.st = 'warn'; e.stT = ATKT[B.at].w; e.tele = area; e.x = x * TS + 8; e.y = y * TS + 8; return true;
}
// a monster's blow on a warrior; an army's lord is told when it was the last one
function maul(e, p, dmg) { G.striker = e.id; const r = hurt(p, dmg, e.x, e.y, null, 'melee'); G.striker = null; if (e.lord >= 0 && !p.alive) Royale.credit(e.lord, p); return r; }
function hitTiles(e, tiles, dmg) {
  const B = e.b; if (G.royale) for (const o of G.enemies.slice()) if (Royale.feud(e, o) && tiles.some(([a, b]) => overTile(o, a, b))) Royale.claw(e, o, dmg);
  for (const [a, b] of tiles) for (const p of G.players) if (p.alive && !p.escaped && tx(p) === a && ty(p) === b && !ours(p, e)) {
    if (maul(e, p, dmg)) {
      if (e.lv) Smart.bit(e, p);
      if (B.poisonHit) p.poison = Math.max(p.poison, 3 * (1 - (p.res || 0))); if (B.slowHit) p.slow = 2.5 * (1 - (p.res || 0));
      if (B.drain && !e.drained) { e.drained = 1; e.hp = Math.min(e.maxhp, e.hp + 12); floatText(e.x, e.y - 12, '+1', 2); }
      if (B.at === 'punch') { const nx = a + DX[e.dir], ny = b + DY[e.dir]; if (!solidT(nx, ny)) { p.x = nx * TS + 8; p.y = ny * TS + 8; } }
    }
  }
}
function resolveAttack(e) {
  const B = e.b, k = B.at, at = ATKT[k], warned = e.tele; e.tele = null; e.cdA = 1.2 + Math.random() * .8;
  if (k === 'proj') { G.projs.push({ x: e.x, y: e.y, vx: DX[e.dir] * 105, vy: DY[e.dir] * 105, dmg: e.dmg, own: null, lord: e.lord, team: 'e', kind: B.pk === 'bolt' ? 'bolt' : B.pk === 'water' ? 'ice' : 'ball', rng: 9 * TS, brk: 0 }); sfx('shoot'); e.st = 'recover'; e.stT = at.r; if (e.lv) Smart.after(e, warned); return; }
  if (k === 'lunge') { e.st = 'dash'; e.dashSteps = 2; e.dashSpd = e.spd * 2.6; e.dashHit = false; e.after = at.r; e.ttx = e.ttx; return; }
  if (k === 'charge') { e.st = 'dash'; e.dashSteps = 14; e.dashSpd = 96; e.dashHit = false; e.after = at.r; e.charge = true; sfx('rush'); return; }
  if (k === 'breath') { const tiles = warned || areaFor(e, 'breath', e.dir); G.fx.push({ k: 'flame', tiles, t: .6 }); sfx('fire'); hitTiles(e, tiles, e.dmg); for (const [a, b] of tiles) if (tileAt(a, b) === T.CRATE) breakTile(a, b, null); e.st = 'recover'; e.stT = at.r; if (e.lv) Smart.after(e, tiles); return; }
  if (k === 'slam') { G.shake = .25; sfx('slam'); }
  hitTiles(e, warned || areaFor(e, k, e.dir), e.dmg); sfx('swing');   // what was warned of is what is struck
  G.fx.push({ k: 'spark', x: e.x + DX[e.dir] * 12, y: e.y + DY[e.dir] * 12, t: .15 });
  e.st = 'recover'; e.stT = at.r; if (e.lv) Smart.after(e, warned);
}
function updateEnemy(e, dt) {
  const B = e.b;
  e.flash = Math.max(0, e.flash - dt); e.cdA = Math.max(0, e.cdA - dt); e.cdC = Math.max(0, e.cdC - dt); for (const k in e.hc) e.hc[k] -= dt;
  e.ft += dt; if (e.ft > .25) { e.ft = 0; e.f ^= 1; }
  if (e.portal) return updatePortal(e, dt);
  if (e.rare) return Rare.live(e, dt);
  if (e.boss) { e.cdB -= dt; if (e.shield > 0) e.shield = Math.max(0, e.shield - dt); }
  if (e.frz > 0) { e.frz -= dt; return; }
  if (e.stun > 0) { e.stun -= dt; return; }
  if (e.turnT > 0 && Legends.turned(e, dt)) return;
  if (e.chill > 0) e.chill -= dt;
  if (e.root > 0) e.root -= dt;
  e.noHurt += dt; if (B.regen && e.noHurt > 5 && e.hp < e.maxhp) { e.hp = Math.min(e.maxhp, e.hp + 12); e.noHurt = 3; }
  if (B.shieldCycle) { e.shT -= dt; if (e.shT <= 0) { e.shield = e.shield > 0 ? 0 : 2; e.shT = e.shield > 0 ? 2 : 4.5; } }
  if (B.phase && !(e.id === 'ghost' && e.lv < 2)) { e.phT -= dt; if (e.phT <= 0 && !(e.phasing && solidT(e.ttx, e.tty))) { e.phasing = !e.phasing; e.phT = e.phasing ? 2.5 : 4; } }
  if (e.phasing && !solidT(e.ttx, e.tty) && e.phT < 0) e.phasing = false;
  if (e.my !== undefined) return Hunter.live(e, dt);
  if (e.lv) Smart.tick(e, dt);
  e.fleeT = Math.max(0, e.fleeT - dt);
  // contact monsters (blob, ghost): touching hurts
  if (G.royale && B.contact && e.cdC <= 0) for (const o of G.enemies.slice()) if (Royale.feud(e, o) && Math.abs(o.x - e.x) < e.hw + o.hw + 2 && Math.abs(o.y - e.y) < e.hw + o.hw + 2) { Royale.claw(e, o, e.dmg); e.cdC = 1.4; break; }
  if (B.contact && e.cdC <= 0) for (const p of G.players) if (p.alive && !p.escaped && !ours(p, e) && Math.abs(p.x - e.x) < e.hw + 5 && Math.abs(p.y - e.y) < e.hw + 5) { if (maul(e, p, e.dmg)) e.cdC = 1; else e.cdC = .5; break; }
  if (e.st === 'warn') { e.stT -= dt; if (e.stT <= 0) { if (e.boss) bossRelease(e); else if (e.sm) Smart.release(e); else resolveAttack(e); } return; }
  if (e.st === 'recover') { e.stT -= dt; if (e.stT <= 0) e.st = 'move'; return; }
  if (e.pauseT > 0) { e.pauseT -= dt; return; }
  if (e.st === 'dormant') { const tg = targetInfo(e); if (tg && tg.dist <= (e.lv ? Smart.det(e) : B.det)) { e.st = 'move'; e.aware = true; G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .2 }); sfx(voiceOf(e)); } return; }
  const dashing = e.st === 'dash';
  const cx = e.ttx * TS + 8, cy = e.tty * TS + 8, dx = cx - e.x, dy = cy - e.y, dist = Math.hypot(dx, dy), sp = (e.root > 0 ? 0 : (dashing ? e.dashSpd : e.spd * (e.fleeT > 0 ? 1.6 : 1) * (G.frenzy ? 1.1 : 1) * (e.lv ? Smart.pace(e) : 1) * (G.ground ? Terrain.pace(e) : 1)) * (e.chill > 0 ? .75 : 1)), step = sp * dt;
  if (dist > step) { e.x += dx / dist * step; e.y += dy / dist * step; if (!dashing) e.dir = dirOf(dx, dy); if (dashing && !e.dashHit && G.royale) for (const o of G.enemies.slice()) if (Royale.feud(e, o) && Math.abs(o.x - e.x) < e.hw + o.hw && Math.abs(o.y - e.y) < e.hw + o.hw) { Royale.claw(e, o, e.dmg); e.dashHit = true; break; } if (dashing && !e.dashHit) for (const p of G.players) if (p.alive && !p.escaped && !ours(p, e) && Math.abs(p.x - e.x) < e.hw + 4 && Math.abs(p.y - e.y) < e.hw + 4) { if (maul(e, p, e.dmg)) { e.dashHit = true; if (e.lv) Smart.bit(e, p); if (B.poisonHit) p.poison = Math.max(p.poison, 3 * (1 - (p.res || 0))); } } }
  else {
    e.x = cx; e.y = cy;
    if (dashing) {
      e.dashSteps--; const nx = e.ttx + DX[e.dir], ny = e.tty + DY[e.dir];
      if (e.dashSteps > 0 && monsterCanEnter(e, nx, ny)) { e.ttx = nx; e.tty = ny; }
      else { if (e.charge && e.lv) Smart.charged(e); if (e.charge && e.dashSteps > 0) { e.stun = 1.5; G.shake = .2; sfx('boom'); G.fx.push({ k: 'dust', x: e.x + DX[e.dir] * 8, y: e.y + DY[e.dir] * 8, t: .35 }); } e.charge = false; e.st = 'recover'; e.stT = e.after || .8; }
      return;
    }
    if (tileAt(e.ttx, e.tty) === T.PIT && stepOut(e)) return;
    if (e.boss && bossThink(e)) return;
    chooseStep(e);
  }
}
// the brave (zombies, dragons, guardians, big and elite monsters) keep coming; the rest run
const fearless = e => e.guardian || e.elite || e.sz >= 2 || e.tier >= 4 || /zombie|mummy|golem|dragon/.test(e.id);
function fleeAwakened(e) {
  if (fearless(e)) return false;
  let df = null, bd = CFG.awaken.fear + 1;
  for (let i = 0; i < G.players.length; i++) { const p = G.players[i]; if (!p || !p.aw || !p.alive || p.escaped || !G.df[i] || ours(p, e)) continue; const d = G.df[i].dist[idx(e.ttx, e.tty)]; if (d >= 0 && d < bd) { bd = d; df = G.df[i].dist; } }
  if (!df) return false;
  let best = -1, bv = df[idx(e.ttx, e.tty)] - .5;
  for (let d = 0; d < 4; d++) { const x = e.ttx + DX[d], y = e.tty + DY[d]; if (!monsterCanEnter(e, x, y)) continue; const v = df[idx(x, y)] < 0 ? 99 : df[idx(x, y)]; if (v > bv) { bv = v; best = d; } }
  if (best >= 0) { e.dir = best; e.ttx += DX[best]; e.tty += DY[best]; }   // cornered monsters cower
  return true;
}
function chooseStep(e) {
  if (fleeAwakened(e)) return;
  if (e.lv && Smart.holds(e)) return;
  const B = e.b, x = e.ttx, y = e.tty, tg = targetInfo(e);
  if (tg) { const lim = e.aware ? (e.lv ? Smart.lose(e) : B.lose || B.det * 1.8) : e.lv ? Smart.det(e) : B.det; if (tg.dist <= lim && B.det > 0) { if (!e.aware && !(e.voT > G.time)) { e.voT = G.time + 8; sfx(voiceOf(e)); } e.aware = true; } else if (e.aware && tg.dist > (e.lv ? Math.max(Smart.lose(e), B.det * 2.2) : B.lose || B.det * 2.2)) e.aware = false; } else e.aware = false;
  if (tg && tg.sure || e.guardian && tg && !e.lurk) e.aware = true;
  if (e.lv && (e.aware || e.id === 'blob') && tg && Smart.act(e, tg)) return;
  if (e.aware && tg && tryStartAttack(e, tg)) return;
  const opts = []; for (let d = 0; d < 4; d++) if (monsterCanEnter(e, x + DX[d], y + DY[d])) opts.push(d);
  if (!opts.length || e.lv && Smart.settle(e, opts)) return;
  let mode = e.aware ? B.act : e.lurk || e.duty || e.vg !== undefined ? 'guard' : e.lv ? Smart.idle(e) : B.idle; if (e.lv) mode = Smart.mode(e, mode); if (e.fleeT > 0) mode = 'flee';
  else if (e.guardian && tg && mode === 'intercept' || tg && tg.sure && !tg.p.isPlayer && mode === 'intercept') mode = 'chase';
  // the shared paths only reach 24 tiles from a warrior; a Guardian maps the whole maze
  const cur = tg && tg.field ? tg.field : tg && e.guardian && !e.lurk ? bfs(tx(tg.p), ty(tg.p), (a, b) => monsterCanEnter(e, a, b)).dist : tg && tg.dist < 999 ? (G.df[tg.i] ? G.df[tg.i].dist : null) : null;
  const val = (d) => { const nx = x + DX[d], ny = y + DY[d]; if (e.phasing || B.phase && !cur) return Math.abs(tx(tg.p) - nx) + Math.abs(ty(tg.p) - ny); const v = cur ? cur[idx(nx, ny)] : -1; return v < 0 ? 999 : v; };
  const farFromHome = (d) => { const h = e.home; return Math.abs(x + DX[d] - h.x) + Math.abs(y + DY[d] - h.y); };
  let d = e.lv && mode !== 'flee' ? Smart.seek(e, tg) : -1; if (d >= 0 && opts.includes(d)) { e.dir = d; e.ttx = x + DX[d]; e.tty = y + DY[d]; return; } d = -1;
  const wander = () => { if (B.pauses && Math.random() < .3) { e.pauseT = .5 + Math.random() * .9; } const keep = opts.includes(e.dir) && Math.random() < (B.erratic ? 1 - B.erratic - .15 : .7); return keep ? e.dir : opts[Math.floor(Math.random() * opts.length)]; };
  const smashIf = (dd) => { const t = tileAt(x + DX[dd], y + DY[dd]); if (smashes(e) && (t === T.CRATE || t === T.BARREL)) breakTile(x + DX[dd], y + DY[dd], null); };
  switch (mode) {
    case 'ambush': case 'wander': case 'scavenge': {
      if (mode === 'scavenge' && e.loot.length < 3) { // gremlin: collect loose coins and supplies until its arms are full
        const loot = ['gold', 'gem', 'heart', 'arrows', 'crystal'];
        const pass = (a, b) => monsterCanEnter(e, a, b); const R = bfs(x, y, pass, 14); let bd = 99, bi = null;
        for (const it of G.items) { if (!loot.includes(it.type)) continue; const a = Math.floor(it.x / TS), b = Math.floor(it.y / TS), dd = R.dist[idx(a, b)]; if (dd >= 0 && dd < bd) { bd = dd; bi = [a, b, it]; } }
        if (bi) { if (bd === 0) { const k = G.items.indexOf(bi[2]); if (k >= 0) { G.items.splice(k, 1); e.loot.push(bi[2].type); Vaults.robbed(bi[2].type); } } else { let c = idx(bi[0], bi[1]); while (R.par[c] >= 0 && R.par[c] !== idx(x, y)) c = R.par[c]; const nx = c % MW, ny = (c / MW) | 0; d = dirOf(nx - x, ny - y); } }
      }
      if (d < 0) d = wander(); break;
    }
    case 'guard': { const R = B.R || 5; const inside = opts.filter(o => farFromHome(o) <= R); d = inside.length ? (inside.includes(e.dir) && Math.random() < .5 ? e.dir : inside[Math.floor(Math.random() * inside.length)]) : opts.reduce((a, b) => farFromHome(b) < farFromHome(a) ? b : a); break; }
    case 'flee': {
      let thr = tg && tg.dist <= 6; if (!thr) { d = wander(); break; }
      const cover = o => (val(o) >= 999 ? 50 : val(o)) + (e.id === 'gremlin' && e.lv >= 4 && x + DX[o] !== tx(tg.p) && y + DY[o] !== ty(tg.p) ? 1.5 : 0);
      d = opts.reduce((a, b) => cover(b) > cover(a) ? b : a); break;
    }
    case 'ranged': {
      if (tg.dist <= (e.lv ? Smart.shy(e) : 3)) d = opts.reduce((a, b) => { const va = val(a) >= 999 ? 50 : val(a), vb = val(b) >= 999 ? 50 : val(b); return vb > va ? b : a; });
      else { const aligned = opts.filter(o => { const nx = x + DX[o], ny = y + DY[o]; return (nx === tx(tg.p) || ny === ty(tg.p)); }); const pool = aligned.length && Math.random() < .6 ? aligned : opts; d = pool.reduce((a, b) => val(b) < val(a) ? b : a); }
      break;
    }
    case 'charge': {
      const lineP = tg && (tx(tg.p) === x || ty(tg.p) === y) && lineClear(x, y, tx(tg.p), ty(tg.p)) && tg.man <= B.det;
      if (lineP) { const dir0 = dirTo(x, y, tx(tg.p), ty(tg.p)); if (e.cdA <= 0 && monsterCanEnter(e, x + DX[dir0], y + DY[dir0])) { e.dir = dir0; e.st = 'warn'; e.stT = ATKT.charge.w; e.tele = areaFor(e, 'charge', dir0); return; } }
      if ((e.guardian || tg && tg.sure || e.lv >= 2 && e.aware) && tg) { d = opts.reduce((a, b) => val(b) < val(a) ? b : a); break; }
      const inside = opts.filter(o => farFromHome(o) <= (B.R || 6)); d = inside.length ? inside[Math.floor(Math.random() * inside.length)] : opts[0]; break;
    }
    case 'intercept': case 'chase': default: {
      if (B.erratic && Math.random() < B.erratic * .6) { d = wander(); break; }
      let choices = opts; if (e.lurk || e.vg !== undefined || B.leash && !e.guardian && !(tg && tg.sure)) { const ok = opts.filter(o => farFromHome(o) <= (e.lurk ? SEALS.leash : e.vg !== undefined ? RUSH.leash : B.leash)); choices = ok.length ? ok : [opts.reduce((a, b) => farFromHome(b) < farFromHome(a) ? b : a)]; }
      if (mode === 'intercept' && tg) { const [gx, gy] = e.lv ? Smart.goal(e, tg.p) : [tx(tg.p) + DX[tg.p.dir] * 2, ty(tg.p) + DY[tg.p.dir] * 2]; const good = choices.filter(o => val(o) <= val(choices.reduce((a, b) => val(b) < val(a) ? b : a)) + 1); d = good.reduce((a, b) => (Math.abs(x + DX[b] - gx) + Math.abs(y + DY[b] - gy)) < (Math.abs(x + DX[a] - gx) + Math.abs(y + DY[a] - gy)) ? b : a); }
      else d = choices.reduce((a, b) => val(b) < val(a) ? b : a);
    }
  }
  if (d < 0 || d === undefined) return;
  smashIf(d); e.dir = d; e.ttx = x + DX[d]; e.tty = y + DY[d];
}

// ---------- drawing ----------
function drawEnemy(e) {
  if (e.portal) return drawPortal(e);
  if (e.rare) return Rare.draw(e);
  if (e.boss) return drawBossEnemy(e); if (e.my !== undefined) return Hunter.drawPrey(e);
  const B = e.b, pal0 = G.pal, c = ctx; let pal = e.lord >= 0 ? [pal0[0], lordCol(e.lord), pal0[2]] : G.royale ? [pal0[0], '#77747c', pal0[2]] : pal0; if (e.lord >= 0) Royale.mark(e);
  if (e.flash > 0) pal = [pal0[2], pal0[0], pal0[1]]; else if (e.frz > 0) pal = [pal0[0], pal0[2], pal0[2]]; else if (e.st === 'dormant' && B.dormantRes) pal = [pal0[0], pal0[1], pal0[1]];
  else if (e.shield > 0 && Math.floor(G.time * 12) % 2) pal = [pal0[0], pal0[2], pal0[2]];
  if (e.tele && e.st === 'warn') { const on = Math.floor(G.time * 14) % 2; for (const [a, b] of e.tele) { rectF(pal0[1], a * TS, b * TS, TS, 1); rectF(pal0[1], a * TS, b * TS + 15, TS, 1); rectF(pal0[1], a * TS, b * TS, 1, TS); rectF(pal0[1], a * TS + 15, b * TS, 1, TS); if (on) { rectF(pal0[1], a * TS + 3, b * TS + 3, 10, 10); } } }
  const id = (e.fleeT > 0 && B.fleeHurt) ? 'bat' : e.id, spr = Spr.get('m_' + id, pal, { f: e.f });
  const s = e.sz, sz = [16, 16, 20, 24][s], bob = B.fly ? Math.round(Math.sin(G.time * 10 + e.x) * 1) : 0; let sh = 0; if (e.st === 'warn') sh = Math.floor(G.time * 30) % 2 ? 1 : -1;
  const X = Math.round(e.x - sz / 2) + sh, Y = Math.round(e.y - sz / 2 - (s === 1 ? 1 : 0) + bob);
  if (e.dir === 3 && s === 1 && id !== 'ghost') blit(c, spr, X, Y, true); else c.drawImage(spr, X, Y, sz, sz);
  if (e.elite) c.drawImage(Spr.get('crown', pal0), X, Y - 2, sz, sz); if (e.bears) Royale.carried(e.x, Y - 11); if (e.sg) Seals.mark(e, Y);
  if (e.lv) Smart.mark(e, X, Y, sz, pal0);
  if (e.hp < e.maxhp || e.elite) { const w = Math.max(12, sz - 4); rectF(pal0[0], e.x - w / 2 - 1, Y - 4, w + 2, 4); rectF(pal0[2], e.x - w / 2, Y - 3, Math.max(1, Math.round(w * e.hp / e.maxhp)), 2); }
  if (e.st === 'warn') { rectF(pal0[2], e.x - 1, Y - 9, 3, 4); rectF(pal0[2], e.x - 1, Y - 4, 3, 2); }
  if (e.loot && e.loot.length) rectF(pal0[2], X + 1, Y + sz - 3, 3, 3);
}

function drawBossEnemy(e) {
  const pal0 = G.pal, c = ctx, flash = e.flash > 0 || (e.shield > 0 && Math.floor(G.time * 12) % 2), pal = flash ? [pal0[2], pal0[0], pal0[1]] : pal0;
  if (e.tele && e.st === 'warn') { const on = Math.floor(G.time * 14) % 2; for (const [a, b] of e.tele) { rectF(pal0[1], a * TS, b * TS, TS, 1); rectF(pal0[1], a * TS, b * TS + 15, TS, 1); rectF(pal0[1], a * TS, b * TS, 1, TS); rectF(pal0[1], a * TS + 15, b * TS, 1, TS); if (on) rectF(pal0[1], a * TS + 3, b * TS + 3, 10, 10); } }
  const sh = e.st === 'warn' && Math.floor(G.time * 30) % 2 ? 1 : 0, bob = Math.round(Math.sin(G.time * 3 + e.uid) || 0);
  c.drawImage(bossSprite(e.boss - 1, pal), Math.round(e.x - 12) + sh, Math.round(e.y - 16) + bob);
  if (e.st === 'warn') { rectF(pal0[2], e.x - 1, e.y - 24, 3, 4); rectF(pal0[2], e.x - 1, e.y - 19, 3, 2); }
}
