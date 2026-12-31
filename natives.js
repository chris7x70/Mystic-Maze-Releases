'use strict';
// ===== Native monsters (Smart Monsters phase 5), two that belong to each of the 17 worlds =====
// Each grows through five levels like the others. A level 1 or 2 only uses its ordinary attack; specials are warned of.
Object.assign(BEST, {
  magmacrawler: { name: 'MAGMA CRAWLER', hp: 3, atk: 1, spd: 2.2, tier: 2, pts: 125, sz: 1, hw: 6, idle: 'wander', act: 'chase', det: 6, at: 'claw', spawn: 'hole', fireImm: 1 },
  hellhound: { name: 'HELLHOUND', hp: 3, atk: 1, spd: 4.2, tier: 3, pts: 175, sz: 1, hw: 6, idle: 'guard', R: 6, act: 'intercept', det: 8, at: 'lunge', spawn: 'cave', fireImm: 1, leash: 12 },
  frostwraith: { name: 'FROST WRAITH', hp: 3, atk: 1, spd: 2.6, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 8, at: 'proj', pk: 'water', spawn: 'coffin', fly: 1, freezeImm: 1, poisonImm: 1, fireWeak: 1 },
  crystalbeetle: { name: 'CRYSTAL BEETLE', hp: 3, atk: 1, spd: 2.4, tier: 2, pts: 125, sz: 1, hw: 6, idle: 'wander', act: 'chase', det: 5, at: 'bite', spawn: 'egg', heavyWeak: 1 },
  treant: { name: 'TREANT', hp: 7, atk: 2, spd: 1.4, tier: 4, pts: 400, sz: 2, hw: 7, idle: 'guard', R: 5, act: 'chase', det: 5, at: 'slam', spawn: 'statue', fireWeak: 1, poisonImm: 1, leash: 8 },
  bloodcrow: { name: 'BLOOD CROW', hp: 1, atk: 1, spd: 4.4, tier: 1, pts: 40, sz: 1, hw: 4, idle: 'wander', act: 'chase', det: 7, at: 'bite', spawn: 'cave', fly: 1, erratic: .35 },
  cryptcrawler: { name: 'CRYPT CRAWLER', hp: 3, atk: 1, spd: 2.6, tier: 2, pts: 125, sz: 1, hw: 6, idle: 'ambush', act: 'chase', det: 4, at: 'claw', spawn: 'coffin', fireWeak: 1 },
  bonehound: { name: 'BONE HOUND', hp: 2, atk: 1, spd: 4.3, tier: 2, pts: 125, sz: 1, hw: 6, idle: 'guard', R: 6, act: 'intercept', det: 8, at: 'lunge', spawn: 'cellar', poisonImm: 1, leash: 12 },
  giantcrab: { name: 'GIANT CRAB', hp: 4, atk: 1, spd: 2, tier: 3, pts: 175, sz: 1, hw: 6, idle: 'guard', R: 5, act: 'chase', det: 5, at: 'claw', spawn: 'water', heavyWeak: 1, leash: 8 },
  corsair: { name: 'UNDEAD CORSAIR', hp: 3, atk: 1, spd: 2.8, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 7, at: 'sword', spawn: 'door', poisonImm: 1 },
  giantscarab: { name: 'GIANT SCARAB', hp: 3, atk: 1, spd: 2.5, tier: 2, pts: 125, sz: 1, hw: 6, idle: 'wander', act: 'chase', det: 5, at: 'bite', spawn: 'hole', fireWeak: 1 },
  jackal: { name: 'JACKAL GUARDIAN', hp: 7, atk: 2, spd: 2.1, tier: 4, pts: 400, sz: 2, hw: 7, idle: 'guard', R: 5, act: 'chase', det: 6, at: 'slam', spawn: 'statue', poisonImm: 1, leash: 9 },
  cavecrawler: { name: 'CAVE CRAWLER', hp: 4, atk: 1, spd: 2.3, tier: 3, pts: 175, sz: 1, hw: 6, idle: 'wander', act: 'chase', det: 5, at: 'claw', spawn: 'cave' },
  goblinsapper: { name: 'GOBLIN SAPPER', hp: 2, atk: 1, spd: 3.1, tier: 2, pts: 125, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 6, at: 'sword', spawn: 'cellar' },
  firedrake: { name: 'FIRE DRAKE', hp: 6, atk: 2, spd: 2.3, tier: 4, pts: 450, sz: 2, hw: 7, idle: 'guard', R: 5, act: 'chase', det: 6, at: 'slam', spawn: 'cave', fireImm: 1, leash: 9 },
  dragonwhelp: { name: 'DRAGON WHELP', hp: 2, atk: 1, spd: 3.4, tier: 2, pts: 125, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 8, at: 'proj', pk: 'ball', spawn: 'portal', fly: 1, fireImm: 1 },
  plaguetoad: { name: 'PLAGUE TOAD', hp: 5, atk: 1, spd: 1.8, tier: 3, pts: 200, sz: 1, hw: 6, idle: 'wander', act: 'chase', det: 5, at: 'lunge', spawn: 'water', poisonImm: 1, poisonHit: 1 },
  giantleech: { name: 'GIANT LEECH', hp: 2, atk: 1, spd: 1.9, tier: 1, pts: 50, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 5, at: 'bite', spawn: 'water', poisonImm: 1, fireWeak: 1 },
  possessedarmor: { name: 'POSSESSED ARMOR', hp: 7, atk: 2, spd: 1.9, tier: 4, pts: 400, sz: 1, hw: 6, idle: 'guard', R: 5, act: 'chase', det: 6, at: 'sword', spawn: 'statue', projRes: 1, poisonImm: 1, leash: 9 },
  bloodhound: { name: 'BLOOD HOUND', hp: 3, atk: 1, spd: 4.1, tier: 2, pts: 150, sz: 1, hw: 6, idle: 'wander', act: 'intercept', det: 9, at: 'lunge', spawn: 'cellar' },
  electriceel: { name: 'ELECTRIC EEL', hp: 3, atk: 1, spd: 2.8, tier: 2, pts: 150, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 7, at: 'proj', pk: 'bolt', spawn: 'water' },
  tentaclehorror: { name: 'TENTACLE HORROR', hp: 8, atk: 2, spd: 1.2, tier: 4, pts: 450, sz: 2, hw: 7, idle: 'guard', R: 4, act: 'chase', det: 5, at: 'slam', spawn: 'water', leash: 7 },
  spellbook: { name: 'LIVING SPELLBOOK', hp: 3, atk: 1, spd: 2.2, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 8, at: 'proj', pk: 'bolt', spawn: 'portal', fly: 1, fireWeak: 1, poisonImm: 1 },
  familiar: { name: 'ARCANE FAMILIAR', hp: 2, atk: 1, spd: 3.5, tier: 2, pts: 125, sz: 1, hw: 4, idle: 'wander', act: 'ranged', det: 8, at: 'proj', pk: 'bolt', spawn: 'portal', fly: 1 },
  clockwork: { name: 'CLOCKWORK SENTINEL', hp: 7, atk: 2, spd: 1.8, tier: 4, pts: 400, sz: 1, hw: 6, idle: 'guard', R: 5, act: 'chase', det: 6, at: 'sword', spawn: 'statue', projRes: 1, poisonImm: 1, leash: 9 },
  ironhound: { name: 'IRON HOUND', hp: 4, atk: 1, spd: 3.6, tier: 3, pts: 200, sz: 1, hw: 6, idle: 'guard', R: 6, act: 'intercept', det: 8, at: 'lunge', spawn: 'door', poisonImm: 1, leash: 12 },
  centipede: { name: 'CAVE CENTIPEDE', hp: 3, atk: 1, spd: 3.6, tier: 2, pts: 125, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 5, at: 'lunge', spawn: 'hole', poisonHit: 1 },
  broodweaver: { name: 'BROOD WEAVER', hp: 6, atk: 2, spd: 1.7, tier: 4, pts: 400, sz: 2, hw: 7, idle: 'guard', R: 5, act: 'chase', det: 5, at: 'slam', spawn: 'egg', slowHit: 1, fireWeak: 1, leash: 8 },
  sunsentinel: { name: 'SUN SENTINEL', hp: 7, atk: 2, spd: 1.8, tier: 4, pts: 400, sz: 1, hw: 6, idle: 'guard', R: 5, act: 'chase', det: 6, at: 'slam', spawn: 'statue', fireImm: 1, leash: 9 },
  moonguardian: { name: 'MOON GUARDIAN', hp: 4, atk: 1, spd: 2.6, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'ranged', det: 8, at: 'proj', pk: 'bolt', spawn: 'portal', freezeImm: 1 },
  cursedpuppet: { name: 'CURSED PUPPET', hp: 3, atk: 1, spd: 2.4, tier: 2, pts: 125, sz: 1, hw: 5, idle: 'ambush', act: 'chase', det: 5, at: 'claw', spawn: 'cellar', fireWeak: 1, poisonImm: 1 },
  jester: { name: 'JESTER DEMON', hp: 4, atk: 1, spd: 3, tier: 3, pts: 200, sz: 1, hw: 5, idle: 'wander', act: 'chase', det: 7, at: 'claw', spawn: 'portal', fireImm: 1 },
  shadowstalker: { name: 'SHADOW STALKER', hp: 4, atk: 1, spd: 3.2, tier: 3, pts: 250, sz: 1, hw: 5, idle: 'wander', act: 'intercept', det: 8, at: 'claw', spawn: 'portal', poisonImm: 1 },
  voideye: { name: 'VOID EYE', hp: 7, atk: 2, spd: 1.4, tier: 4, pts: 450, sz: 2, hw: 7, idle: 'wander', act: 'ranged', det: 9, at: 'proj', pk: 'bolt', spawn: 'portal', fly: 1, poisonImm: 1 }
});
Object.assign(UNDEAD, { frostwraith: 1, bonehound: 1, corsair: 1 });
for (const [w, list, ids] of [[0, 'p', ['magmacrawler', 'hellhound']], [1, 'p', ['frostwraith', 'crystalbeetle']], [2, 'p', ['bloodcrow']], [2, 'e', ['treant']],
  [3, 'p', ['cryptcrawler', 'bonehound']], [4, 'p', ['giantcrab', 'corsair']], [5, 'p', ['giantscarab']], [5, 'e', ['jackal']],
  [6, 'p', ['cavecrawler', 'goblinsapper']], [7, 'p', ['dragonwhelp']], [7, 'e', ['firedrake']], [8, 'p', ['plaguetoad', 'giantleech']],
  [9, 'p', ['bloodhound']], [9, 'e', ['possessedarmor']], [10, 'p', ['electriceel']], [10, 'e', ['tentaclehorror']], [11, 'p', ['spellbook', 'familiar']],
  [12, 'p', ['ironhound']], [12, 'e', ['clockwork']], [13, 'p', ['centipede']], [13, 'e', ['broodweaver']], [14, 'p', ['moonguardian']], [14, 'e', ['sunsentinel']],
  [15, 'p', ['cursedpuppet', 'jester']], [16, 'p', ['shadowstalker']], [16, 'e', ['voideye']]]) WPOP[w][list].push(...ids);
Object.assign(VOICE, { hellhound: 'mon_wolf', treant: 'mon_wolf', frostwraith: 'mon_ghost', bloodcrow: 'mon_bat', bonehound: 'mon_wolf', corsair: 'mon_skeleton', jackal: 'mon_wolf', firedrake: 'mon_dragon', dragonwhelp: 'mon_dragon', giantleech: 'mon_blob', plaguetoad: 'mon_blob', bloodhound: 'mon_wolf', possessedarmor: 'mon_skeleton', tentaclehorror: 'mon_blob', familiar: 'mon_bat', ironhound: 'mon_wolf', voideye: 'mon_ghost', shadowstalker: 'mon_ghost', sunsentinel: 'mon_dragon' });

// ---------- sprites: 0 dark, 1 mid, 2 light ----------
D.m_magmacrawler = (g, o) => { const f = o.f; g.r(1, 3, 6, 10, 6); g.r(1, 5, 5, 6, 1); g.r(2, 5, 7, 1, 4); g.r(2, 8, 6, 1, 3); g.r(2, 10, 8, 1, 4); g.r(2, 6, 9, 2, 1); g.r(1, 6, 2, 4, 3); g.p(2, 6, 3); g.p(2, 9, 3); for (let i = 0; i < 3; i++) { const y = 7 + i * 2 + (i + f) % 2; g.r(2, 1, y, 2, 1); g.r(2, 13, y, 2, 1); } g.r(1, 5, 12, 6, 2); g.p(2, 7 + f, 14); };
D.m_hellhound = (g, o) => { const f = o.f; g.r(1, 3, 7, 9, 5); g.r(1, 10, 4, 5, 5); g.r(2, 10, 2, 1, 2); g.r(2, 14, 2, 1, 2); g.p(2, 12, 5); g.p(2, 14, 8); g.p(0, 11, 8); g.r(2, 1, 4 + f, 2, 4); g.p(2, 3, 3 + f); g.r(2, 4, 5, 2, 2); g.r(2, 7, 6 - f, 2, 2); g.r(1, 3, 12, 2, 3 - f); g.r(1, 6, 12, 2, 2 + f); g.r(1, 9, 12, 2, 3 - f); g.r(1, 12, 9, 2, 5 + f); };
D.m_frostwraith = (g, o) => { const f = o.f; g.r(2, 5, 1, 6, 6); g.r(0, 6, 3, 4, 3); g.p(2, 6, 4); g.p(2, 9, 4); g.r(1, 3, 7, 10, 4); g.r(2, 7, 7, 2, 5); g.r(2, 1, 7 + f, 2, 1); g.r(2, 13, 7 + f, 2, 1); g.p(2, 1, 8 + f); g.p(2, 14, 8 + f); for (let i = 0; i < 4; i++) g.r(1, 3 + i * 3, 11, 1, 2 + (i + f) % 2 * 2); g.p(2, 2, 2 + f); g.p(2, 13, 3 - f); };
D.m_crystalbeetle = (g, o) => { const f = o.f; g.r(1, 3, 6, 10, 7); g.r(1, 4, 13, 8, 1); g.r(2, 7, 7, 2, 7); g.r(2, 4, 3, 2, 4); g.r(2, 7, 1, 2, 5); g.r(2, 10, 3, 2, 4); g.p(2, 4, 8); g.p(2, 11, 10); g.r(1, 5, 14, 6, 2); g.p(0, 6, 14); g.p(0, 9, 14); for (let i = 0; i < 3; i++) { const y = 7 + i * 3 + (i + f) % 2 - 1; g.r(2, 1, y, 2, 1); g.r(2, 13, y, 2, 1); } };
D.m_treant = (g, o) => { const f = o.f; g.r(1, 2, 0, 12, 5); g.r(1, 0, 2, 16, 3); g.p(2, 3, 1); g.p(2, 7, 0); g.p(2, 12, 2); g.p(2, 1, 3); g.r(2, 5, 4, 6, 9); g.r(0, 6, 6, 1, 2); g.r(0, 9, 6, 1, 2); g.r(0, 6, 10, 4, 1); g.p(1, 7, 5); g.p(1, 8, 11); g.r(2, 1, 7 + f, 4, 2); g.r(2, 11, 8 - f, 4, 2); g.r(2, 1, 9 + f, 1, 3); g.r(2, 14, 10 - f, 1, 3); g.r(2, 3, 13, 3, 3 - f); g.r(2, 10, 13, 3, 2 + f); };
D.m_bloodcrow = (g, o) => { const f = o.f; g.r(1, 6, 5, 4, 7); g.r(1, 6, 3, 4, 3); g.p(2, 7, 4); g.p(2, 9, 4); g.r(2, 7, 6, 2, 1); g.p(2, 8, 7); if (f) { g.r(1, 1, 8, 5, 3); g.r(1, 10, 8, 5, 3); g.p(2, 1, 11); g.p(2, 14, 11); } else { g.r(1, 1, 4, 5, 3); g.r(1, 10, 4, 5, 3); g.p(2, 1, 3); g.p(2, 14, 3); } g.r(1, 7, 12, 2, 2); g.p(2, 6, 14); g.p(2, 9, 14); };

D.m_cryptcrawler = (g, o) => { const f = o.f; g.r(1, 4, 5, 8, 8); g.r(1, 5, 3, 6, 2); g.p(2, 6, 4); g.p(2, 9, 4); g.r(2, 5, 7, 6, 1); g.r(2, 5, 9, 6, 1); g.r(2, 5, 11, 6, 1); g.r(2, 1, 3 + f, 2, 2); g.r(2, 13, 4 - f, 2, 2); g.r(2, 2, 5 + f, 2, 2); g.r(2, 12, 6 - f, 2, 2); g.r(1, 1, 10 - f, 3, 2); g.r(1, 12, 9 + f, 3, 2); g.r(1, 5, 13, 2, 2); g.r(1, 9, 13, 2, 2); };
D.m_bonehound = (g, o) => { const f = o.f; g.r(2, 10, 4, 5, 4); g.p(0, 13, 5); g.p(2, 10, 3); g.p(2, 14, 8); g.p(2, 12, 8); g.r(2, 3, 8, 8, 1); for (let i = 4; i < 10; i += 2) g.r(1, i, 9, 1, 3); g.r(2, 1, 5 + f, 1, 4); g.p(2, 2, 8); g.r(2, 3, 12, 1, 4 - f); g.r(2, 5, 12, 1, 3 + f); g.r(2, 9, 12, 1, 4 - f); g.r(2, 11, 9, 1, 6 + f); };
D.m_giantcrab = (g, o) => { const f = o.f; g.r(1, 3, 7, 10, 5); g.r(1, 4, 6, 8, 1); g.r(2, 5, 3, 1, 3); g.r(2, 10, 3, 1, 3); g.p(0, 5, 3); g.p(0, 10, 3); g.r(2, 0, 2 + f, 3, 4); g.r(0, 1, 2 + f, 1, 2); g.r(2, 13, 3 - f, 3, 4); g.r(0, 14, 3 - f, 1, 2); g.r(1, 2, 6, 2, 2); g.r(1, 12, 6, 2, 2); g.r(2, 5, 9, 6, 1); for (const x of [3, 5, 10, 12]) g.r(2, x, 12, 1, 2 + (x + f) % 2); };
D.m_corsair = (g, o) => { const f = o.f; g.r(1, 3, 1, 9, 3); g.r(1, 2, 3, 11, 1); g.p(2, 7, 2); g.r(2, 5, 4, 5, 4); g.p(0, 6, 5); g.p(0, 9, 5); g.r(0, 6, 7, 3, 1); g.r(1, 4, 8, 7, 5); g.r(2, 4, 11, 7, 1); g.r(2, 13, 2 + f, 1, 7); g.r(2, 14, 1 + f, 1, 3); g.r(1, 12, 9 + f, 3, 1); g.r(2, 2, 8, 2, 4); g.r(2, 5, 13, 2, 3 - f); g.r(1, 8, 13, 2, 2 + f); };
D.m_giantscarab = (g, o) => { const f = o.f; g.r(1, 4, 6, 8, 8); g.r(1, 3, 8, 10, 4); g.r(0, 7, 8, 2, 6); g.r(2, 5, 4, 6, 2); g.r(2, 3, 2, 2, 3); g.r(2, 11, 2, 2, 3); g.p(0, 6, 4); g.p(0, 9, 4); g.p(2, 5, 9); g.p(2, 10, 9); for (let i = 0; i < 3; i++) { const y = 6 + i * 3 + (i + f) % 2; g.r(2, 1, y, 2, 1); g.r(2, 13, y, 2, 1); } };
D.m_jackal = (g, o) => { const f = o.f; g.r(1, 4, 0, 2, 5); g.r(1, 9, 0, 2, 5); g.r(1, 4, 3, 7, 4); g.r(1, 6, 7, 3, 2); g.p(2, 5, 4); g.p(2, 9, 4); g.r(2, 3, 8, 9, 2); g.r(1, 4, 10, 7, 2); g.r(2, 3, 12, 9, 1); g.r(2, 13, 2 + f, 1, 12); g.r(2, 14, 2 + f, 2, 2); g.r(2, 15, 4 + f, 1, 2); g.r(2, 1, 8, 2, 5); g.r(1, 4, 13, 2, 3 - f); g.r(1, 9, 13, 2, 2 + f); };

D.m_cavecrawler = (g, o) => { const f = o.f; g.r(1, 3, 6, 10, 7); g.r(1, 5, 4, 6, 2); g.r(2, 4, 5, 2, 2); g.r(2, 8, 3, 2, 2); g.r(2, 11, 6, 2, 2); g.p(2, 6, 9); g.p(2, 9, 9); g.r(0, 6, 11, 4, 1); for (const [x, s] of [[1, 0], [13, 1], [3, 1], [11, 0]]) g.r(1, x, 11 + (f + s) % 2, 2, 4 - (f + s) % 2); g.r(2, 1, 15, 2, 1); g.r(2, 13, 15, 2, 1); };
D.m_goblinsapper = (g, o) => { const f = o.f; g.r(1, 4, 3, 8, 4); g.r(1, 1, 4, 3, 2); g.r(1, 12, 4, 3, 2); g.p(0, 6, 5); g.p(0, 9, 5); g.r(2, 4, 1, 8, 2); g.p(2, 7, 0); g.r(1, 5, 7, 6, 5); g.r(2, 5, 9, 6, 1); g.r(2, 11, 8, 4, 4); g.r(0, 12, 9, 2, 2); g.p(2, 14, 6 + f); g.p(2, 13, 7); g.r(1, 5, 12, 2, 3 - f); g.r(1, 9, 12, 2, 2 + f); };
D.m_firedrake = (g, o) => { const f = o.f; g.r(2, 0, 2 + f, 4, 2); g.r(2, 12, 2 + f, 4, 2); g.r(1, 1, 4 + f, 4, 5); g.r(1, 11, 4 + f, 4, 5); g.r(1, 5, 1, 6, 5); g.p(2, 6, 3); g.p(2, 9, 3); g.r(2, 5, 0, 1, 2); g.r(2, 10, 0, 1, 2); g.r(1, 4, 6, 8, 7); g.r(2, 6, 7, 4, 5); g.r(1, 4, 13, 3, 2 + f); g.r(1, 9, 13, 3, 3 - f); g.r(1, 12, 12, 3, 1); g.p(2, 15, 11); };
D.m_dragonwhelp = (g, o) => { const f = o.f; g.r(1, 5, 4, 6, 6); g.p(2, 6, 6); g.p(2, 9, 6); g.p(2, 5, 3); g.p(2, 10, 3); g.r(0, 7, 8, 2, 1); g.r(1, 6, 10, 4, 3); g.r(2, 7, 10, 2, 2); g.r(1, 8, 13, 3, 1); g.p(2, 11, 12); g.r(2, 1, 4 + f * 4, 4, 2); g.r(2, 11, 4 + f * 4, 4, 2); g.r(1, 3, 6 + f * 2, 2, 2); g.r(1, 11, 6 + f * 2, 2, 2); };
D.m_plaguetoad = (g, o) => { const f = o.f; g.r(1, 2, 7 - f, 12, 6); g.r(1, 3, 5 - f, 3, 2); g.r(1, 10, 5 - f, 3, 2); g.p(2, 4, 5 - f); g.p(2, 11, 5 - f); g.r(0, 4, 10 - f, 8, 1); g.r(2, 5, 11 - f, 6, 2); g.p(2, 3, 8 - f); g.p(2, 12, 9 - f); g.p(2, 8, 7 - f); g.r(1, 0, 11, 3, 2); g.r(1, 13, 11, 3, 2); g.r(1, 1, 13, 3, 2); g.r(1, 12, 13, 3, 2); };
D.m_giantleech = (g, o) => { const f = o.f; g.r(1, 5, 2, 6, 4); g.r(2, 6, 3, 4, 2); g.r(0, 7, 3, 2, 2); g.r(1, 4 + f, 6, 7, 3); g.r(1, 5 - f, 9, 7, 3); g.r(1, 6 + f, 12, 5, 2); g.r(1, 8, 14, 3, 1); g.r(2, 5 + f, 7, 5, 1); g.r(2, 6 - f, 10, 5, 1); };

D.m_possessedarmor = (g, o) => { const f = o.f; g.r(1, 5, 1, 6, 5); g.r(0, 6, 3, 4, 1); g.p(2, 6, 3); g.p(2, 9, 3); g.r(2, 7, 0, 2, 2); g.r(2, 2, 6, 4, 2); g.r(2, 10, 6, 4, 2); g.r(1, 4, 7, 8, 5); g.r(2, 7, 7, 2, 4); g.r(1, 2, 8, 2, 3); g.r(2, 14, 2 + f, 1, 10); g.r(1, 13, 10 + f, 3, 1); g.r(1, 4, 13, 3, 3 - f); g.r(1, 9, 13, 3, 2 + f); };
D.m_bloodhound = (g, o) => { const f = o.f; g.r(1, 2, 7, 9, 5); g.r(1, 9, 5, 5, 5); g.r(1, 8, 6, 2, 5); g.p(2, 12, 6); g.r(2, 13, 8, 3, 2); g.p(0, 15, 8); g.r(2, 14, 10, 1, 2 + f); g.r(1, 0, 5 + f, 2, 3); g.r(2, 3, 9, 6, 1); g.r(1, 2, 12, 2, 3 - f); g.r(1, 5, 12, 2, 2 + f); g.r(1, 8, 12, 2, 3 - f); g.r(1, 11, 10, 2, 4 + f); };
D.m_electriceel = (g, o) => { const f = o.f; g.r(1, 1, 11, 4, 3); g.r(1, 4, 9, 3, 3); g.r(1, 6, 11, 4, 3); g.r(1, 9, 8, 3, 4); g.r(1, 8, 3, 6, 5); g.p(2, 12, 4); g.r(0, 11, 6, 3, 1); for (const [x, y] of [[2, 12], [5, 10], [7, 12], [10, 9]]) g.p(2, x, y); g.r(2, 3 + f, 3, 2, 1); g.r(2, 4 + f, 4, 2, 1); g.r(2, 3 + f, 5, 2, 1); g.p(2, 15, 1 + f); g.p(2, 0, 9 - f); };
D.m_tentaclehorror = (g, o) => { const f = o.f; g.r(1, 4, 1, 8, 8); g.r(1, 3, 3, 10, 5); g.r(2, 5, 4, 2, 2); g.r(2, 9, 4, 2, 2); g.p(0, 6, 5); g.p(0, 9, 5); g.r(0, 6, 7, 4, 1); for (const [x, s] of [[1, 0], [4, 1], [7, 0], [10, 1], [13, 0]]) { const k = (f + s) % 2; g.r(1, x, 9, 2, 3); g.r(1, x + (k ? 1 : -1), 11, 2, 3); g.r(2, x + (k ? 0 : 1), 14, 1, 2); } g.r(1, 0, 4 + f, 2, 4); g.r(1, 14, 5 - f, 2, 4); g.p(2, 0, 3 + f); g.p(2, 15, 4 - f); };
D.m_spellbook = (g, o) => { const f = o.f; g.r(1, 1, 3 + f, 14, 10); g.r(2, 2, 4 + f, 5, 8); g.r(2, 9, 4 + f, 5, 8); g.r(0, 7, 4 + f, 2, 8); for (let i = 0; i < 3; i++) { g.r(1, 3, 5 + i * 2 + f, 3, 1); g.r(1, 10, 5 + i * 2 + f, 3, 1); } g.p(0, 5, 13 + f); g.p(2, 3, 1 + f); g.p(2, 12, 0 + f); g.p(2, 8, 2 - f); };
D.m_familiar = (g, o) => { const f = o.f; g.r(1, 5, 5, 6, 6); g.r(1, 4, 3, 2, 3); g.r(1, 10, 3, 2, 3); g.r(2, 6, 7, 1, 2); g.r(2, 9, 7, 1, 2); g.r(1, 6, 11, 4, 2); g.r(1, 7, 13, 2, 1); g.r(2, 6, 1 + f, 4, 1); g.p(2, 5, 2 + f); g.p(2, 10, 2 + f); g.r(2, 1, 6 + f * 2, 3, 1); g.r(2, 12, 6 + f * 2, 3, 1); g.p(2, 2, 12 - f); g.p(2, 13, 11 + f); };

D.m_clockwork = (g, o) => { const f = o.f; g.r(1, 5, 1, 6, 5); g.r(2, 6, 3, 4, 1); g.r(0, 7, 3, 2, 1); g.p(2, 7 + f, 0); g.r(2, 7, 6, 2, 1); g.r(1, 4, 7, 8, 6); g.r(2, 6, 8, 4, 4); g.r(0, 7, 9, 2, 2); g.r(2, 1, 8, 3, 1); g.r(2, 12, 8, 3, 1); g.r(2, f ? 0 : 1, f ? 8 : 6, f ? 4 : 2, f ? 1 : 5); g.r(2, f ? 12 : 13, f ? 8 : 6, f ? 4 : 2, f ? 1 : 5); g.r(1, 5, 13, 2, 3); g.r(1, 9, 13, 2, 3); };
D.m_ironhound = (g, o) => { const f = o.f; g.r(1, 2, 6, 10, 6); g.r(1, 9, 3, 6, 6); g.r(2, 9, 3, 6, 1); g.r(2, 10, 1, 1, 2); g.r(2, 13, 1, 1, 2); g.r(0, 12, 5, 2, 1); g.r(2, 3, 6, 1, 6); g.r(2, 6, 6, 1, 6); g.r(2, 11, 8, 4, 1); g.r(2, 0, 5 + f, 2, 2); g.r(1, 2, 12, 3, 3 - f); g.r(1, 8, 12, 3, 2 + f); g.r(2, 2, 14 - f, 3, 1); };
D.m_centipede = (g, o) => { const f = o.f; for (let i = 0; i < 5; i++) { const x = 1 + i * 2, y = 9 + (i + f) % 2; g.r(1, x, y - 2, 3, 4); g.p(2, x + 1, y - 1); g.r(2, x, y + 2 + (i + f) % 2, 1, 2); g.r(2, x, y - 4, 1, 2); } g.r(1, 11, 4, 5, 6); g.p(2, 12, 6); g.p(2, 14, 6); g.r(2, 12, 2 + f, 1, 2); g.r(2, 15, 2 + f, 1, 2); };
D.m_broodweaver = (g, o) => { const f = o.f; g.r(1, 4, 2, 8, 8); g.r(1, 3, 4, 10, 4); g.r(2, 7, 3, 2, 6); g.r(2, 6, 4, 4, 1); g.r(1, 5, 10, 6, 3); g.p(2, 6, 11); g.p(2, 9, 11); g.p(2, 7, 11); g.p(2, 8, 11); g.r(2, 6, 13, 1, 2); g.r(2, 9, 13, 1, 2); for (let i = 0; i < 4; i++) { const k = (i + f) % 2; g.r(1, 1, 3 + i * 3 - k, 3, 1); g.r(1, 12, 3 + i * 3 - k, 3, 1); g.r(2, 0, 4 + i * 3 - k, 1, 2); g.r(2, 15, 4 + i * 3 - k, 1, 2); } };
D.m_sunsentinel = (g, o) => { const f = o.f; for (const [x, y] of [[7, 0], [3, 1], [11, 1], [2, 4], [12, 4]]) g.r(2, x, y + f, 2, 1); g.r(2, 5, 2, 6, 5); g.r(0, 6, 4, 1, 1); g.r(0, 9, 4, 1, 1); g.r(1, 3, 7, 10, 6); g.r(2, 6, 8, 4, 3); g.r(2, 14, 4 + f, 1, 10); g.r(2, 13, 3 + f, 3, 3); g.r(1, 4, 13, 3, 3 - f); g.r(1, 9, 13, 3, 2 + f); };
D.m_moonguardian = (g, o) => { const f = o.f; g.r(2, 3, 0 + f, 2, 1); g.r(2, 2, 1 + f, 2, 4); g.r(2, 3, 5 + f, 3, 1); g.r(1, 6, 2, 5, 5); g.p(2, 7, 4); g.p(2, 9, 4); g.r(1, 4, 7, 9, 7); g.r(2, 8, 7, 1, 7); g.r(2, 13, 8 - f, 1, 7); g.r(2, 12, 7 - f, 3, 1); g.r(1, 3, 14, 11, 1); };
D.m_cursedpuppet = (g, o) => { const f = o.f; g.r(2, 3, 0, 1, 6 + f); g.r(2, 12, 0, 1, 7 - f); g.r(1, 5, 2 + f, 6, 5); g.p(0, 6, 4 + f); g.p(0, 9, 4 + f); g.r(2, 7, 5 + f, 2, 1); g.r(1, 6, 7 + f, 4, 5); g.r(2, 2, 6 + f, 4, 2); g.r(2, 10, 8 - f, 4, 2); g.r(1, 5, 12, 2, 4 - f); g.r(1, 9, 12, 2, 3 + f); };
D.m_jester = (g, o) => { const f = o.f; g.r(1, 2, 2, 4, 3); g.r(1, 10, 2, 4, 3); g.r(1, 6, 1, 4, 3); g.p(2, 1, 5 + f); g.p(2, 14, 5 - f); g.p(2, 8, 0); g.r(2, 5, 4, 6, 5); g.p(0, 6, 6); g.p(0, 9, 6); g.r(0, 6, 8, 4, 1); g.r(1, 4, 9, 8, 4); g.r(2, 6, 9, 2, 4); g.p(2, 2, 9 - f * 3); g.p(2, 13, 6 + f * 3); g.r(1, 4, 13, 3, 3 - f); g.r(1, 9, 13, 3, 2 + f); };
D.m_shadowstalker = (g, o) => { const f = o.f; g.r(1, 6, 1, 4, 4); g.p(2, 6, 3); g.p(2, 9, 3); g.r(1, 4, 5, 8, 6); g.r(0, 6, 6, 4, 4); g.r(1, 1, 6 + f, 3, 2); g.r(1, 12, 7 - f, 3, 2); g.p(2, 0, 8 + f); g.p(2, 0, 10 + f); g.p(2, 15, 9 - f); g.p(2, 15, 11 - f); for (let i = 0; i < 4; i++) g.r(1, 3 + i * 3, 11, 2, 2 + (i + f) % 2 * 2); };
D.m_voideye = (g, o) => { const f = o.f; g.r(1, 4, 2, 8, 12); g.r(1, 2, 4, 12, 8); g.r(2, 4, 5, 8, 6); g.r(1, 6 + f, 6, 4, 4); g.r(0, 7 + f, 7, 2, 2); g.p(2, 8 + f, 7); for (const [x, y] of [[1, 1], [14, 1], [0, 8], [15, 8], [2, 14], [13, 14], [8, 0]]) g.r(2, x, y + ((x + f) % 2), 1, 1); };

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
  },
  cryptcrawler: {
    mood: 'AMBUSHER', moves: ['CLAW', 'FEELS YOUR STEPS', 'TOMB ROT', 'DIGS IN', 'BURROWING AMBUSH'],
    sight: e => e.lv >= 2 ? 3 : 0,
    act: c => c.five && c.man >= 2 && c.man <= 8 && c.go('burrow', c.around(c.px, c.py, 1), 1.2, 10),
    release(e, tiles) { const [x, y] = tiles[Math.floor(tiles.length / 2)]; if (monsterCanEnter(e, x, y)) Smart.place(e, x, y); },
    bit(e, p) { if (e.lv >= 3) p.poison = Math.max(p.poison, 3 * (1 - (p.res || 0))); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 2.5; e.cdG = 11; e.sm = null; e.tele = null; e.st = 'move'; floatText(e.x, e.y - 18, 'DIGS IN', 2); } }
  },
  bonehound: {
    mood: 'PACK HUNTER', moves: ['BITE', 'CUTS YOU OFF', 'RATTLING HOWL', 'KNITS ITS BONES', 'SPECTRAL BITE'],
    act(c) {
      if (c.five && c.lined(1, 4)) return c.go('spectral', c.line(c.dir, 4), .8, 7);
      return c.man <= 7 && G.enemies.some(o => o !== c.e && (o.id === 'bonehound' || o.id === 'skeleton') && Math.abs(o.x - c.e.x) + Math.abs(o.y - c.e.y) < 8 * TS) && c.go('rattle', [[c.x, c.y]], .7, 11);
    },
    release(e) { if (e.sm2 === 'rattle') for (const o of G.enemies) if ((o.id === 'bonehound' || o.id === 'skeleton') && o.lv && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 8 * TS) { o.hasteT = 3; o.aware = true; } },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !e.knit) { e.knit = 1; e.mend = 4; floatText(e.x, e.y - 18, 'BONES KNIT', 2); } }
  },
  giantcrab: {
    mood: 'TERRITORIAL', moves: ['PINCH', 'HARD SHELL', 'CLAW SNAP', 'TUCKS IN', 'CRUSHING CLAW'],
    act(c) {
      if (c.five && c.cheb <= 2 && c.man <= 3) { const d = c.dir, L = []; for (const [a, b] of c.line(d, 2)) { L.push([a, b]); for (const s of [1, -1]) if (c.open(a - DY[d] * s, b + DX[d] * s)) L.push([a - DY[d] * s, b + DX[d] * s]); } return c.go('crush', L, 1, 8); }
      return c.cheb <= 1 && c.go('snap', c.around(c.x, c.y, 1), .8, 6);
    },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 3; e.cdG = 12; e.sm = null; e.tele = null; e.st = 'move'; floatText(e.x, e.y - 18, 'TUCKS IN', 2); } },
    soak: (e, dmg, kind, sx, sy) => e.lv >= 2 && kind !== 'heavy' && sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) > 0 ? Math.ceil(dmg / 2) : dmg
  },
  corsair: {
    mood: 'OPPORTUNISTIC', moves: ['CUTLASS', 'BOARDING RUSH', 'THROWN BOMB', 'DRINKS ITS GROG', 'POWDER KEGS'],
    act(c) {
      if (c.five && c.man <= 7) { const L = c.cross(0); for (const [ox, oy] of [[0, 0], [2, 2], [-2, -2], [2, -2], [-2, 2]].filter((q, i) => !i || Math.random() < .5)) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (c.open(c.px + ox + a, c.py + oy + b)) L.push([c.px + ox + a, c.py + oy + b]); return c.go('kegs', L, 1.4, 11); }
      return c.man >= 2 && c.man <= 6 && c.go('bomb', c.around(c.px, c.py, 1), 1.2, 7);
    },
    struck(e) { if (e.lv >= 2 && !(e.cdD > 0)) { e.hasteT = 1.5; e.cdD = 6; } if (e.lv >= 4 && e.hp < e.maxhp * .4 && !e.drunk) { e.drunk = 1; e.mend = 4; floatText(e.x, e.y - 18, 'GROG', 2); } }
  },
  giantscarab: {
    mood: 'SCAVENGER', moves: ['NIP', 'CARAPACE', 'SAND SPRAY', 'BURROWS AWAY', 'SCARAB SWARM'],
    act(c) {
      if (c.five && !c.e.called && c.man <= 8) return c.go('scarabs', [[c.x, c.y]], .8, 8);
      return c.lined(1, 3) && c.go('sand', c.line(c.dir, 3), .6, 6);
    },
    release(e) {
      if (e.sm2 !== 'scarabs') return; e.called = 1;
      for (let i = 0; i < 2 && monsterThreat() < G.budget; i++) { const n = spawnEnemy('giantscarab', e.ttx, e.tty, false); if (!n) break; if (n.lv) Smart.set(n, 1); n.summoned = true; n.called = 1; n.aware = true; n.st = 'move'; n.loot = []; n.pts = Math.round(n.pts / 3); n.hp = n.maxhp = Math.round(n.maxhp / 2); }
    },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !e.dug) { e.dug = 1; Smart.move(e, 3, 6); e.st = 'move'; e.sm = null; e.tele = null; } },
    soak: (e, dmg, kind) => e.lv >= 2 && (kind === 'arrow' || kind === 'bolt') ? Math.max(0, dmg - 8) : dmg
  },
  jackal: {
    mood: 'TERRITORIAL', moves: ['KHOPESH', 'GUARDS THE TOMB', 'CRESCENT CUT', 'JUDGEMENT', 'SANDSTORM SLASH'],
    act(c) {
      const d = c.dir;
      if (c.five && c.lined(1, 6)) { const L = []; for (const [a, b] of c.line(d, 6)) { L.push([a, b]); for (const s of [1, -1]) if (c.open(a - DY[d] * s, b + DX[d] * s)) L.push([a - DY[d] * s, b + DX[d] * s]); } return c.go('sandslash', L, 1.3, 10); }
      return c.cheb <= 1 && c.go('cut', c.around(c.x, c.y, 1), .8, 5);
    },
    release(e, tiles) { if (e.sm2 === 'sandslash') for (const [a, b] of tiles) Smart.patch('smoke', a, b, 2.5); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.hasteT = 3; e.cdG = 10; floatText(e.x, e.y - 18, 'JUDGEMENT', 2); } },
    soak: (e, dmg, kind) => e.lv >= 2 && kind !== 'heavy' && Math.abs(e.ttx - e.home.x) + Math.abs(e.tty - e.home.y) <= 4 ? Math.ceil(dmg * .8) : dmg
  },
  cavecrawler: {
    mood: 'TERRITORIAL', moves: ['CLAW', 'FEELS THE TREMORS', 'STONE SPIT', 'ROCKY HIDE', 'STALACTITE RAIN'],
    sight: e => e.lv >= 2 ? 3 : 0,
    act(c) {
      if (c.five && c.man <= 7) { const pool = c.around(c.px, c.py, 2).filter(([a, b]) => a !== c.px || b !== c.py), L = [[c.px, c.py]]; while (L.length < 7 && pool.length) L.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return c.go('stalactites', L, 1.3, 9); }
      return c.lined(2, 4) && c.go('stonespit', c.line(c.dir, 4), .6, 6);
    },
    soak: (e, dmg, kind) => e.lv >= 4 && (kind === 'arrow' || kind === 'bolt') ? Math.max(0, dmg - 8) : dmg
  },
  goblinsapper: {
    mood: 'OPPORTUNISTIC', moves: ['KNIFE', 'RUNS WHEN HURT', 'LAYS A CHARGE', 'SMOKE AND RUN', 'CHAIN OF CHARGES'],
    act(c) {
      if (c.five && c.man <= 7) { const L = [[c.px, c.py]]; for (let d = 0; d < 4; d++) if (c.open(c.px + DX[d] * 2, c.py + DY[d] * 2)) L.push([c.px + DX[d] * 2, c.py + DY[d] * 2]); return c.go('chaincharge', L, .5, 9); }
      return c.man <= 4 && c.go('fuse', [[c.x, c.y]].concat([0, 1, 2, 3].map(d => [c.x + DX[d], c.y + DY[d]]).filter(([a, b]) => c.open(a, b))), .5, 7);
    },
    // the charges lie blinking before they go off
    release(e, tiles) { for (const [a, b] of tiles) Smart.patch('fire', a, b, 1.2, 1.5); e.fleeT = 1.8; },
    struck(e) { if (e.lv >= 2 && e.hp < e.maxhp / 2 && !e.fled) { e.fled = 1; e.fleeT = 2; if (e.lv >= 4) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) Smart.patch('smoke', e.ttx + i, e.tty + j, 3); } }
  },
  firedrake: {
    mood: 'APEX PREDATOR', moves: ['CLAW', 'KEEN EYES', 'FLAME GOUT', 'DRAKE SCALES', 'TRIPLE FLAME BURST'],
    sight: e => e.lv >= 2 ? 3 : 0,
    act(c) {
      if (c.five && c.lined(1, 6)) { const d = c.dir, fx = DX[d], fy = DY[d], L = c.line(d, 6); for (const s of [1, -1]) for (let i = 1; i <= 5; i++) { const k = Math.ceil(i / 2), a = c.x + fx * i - fy * s * k, b = c.y + fy * i + fx * s * k; if (!c.open(a, b)) break; L.push([a, b]); } return c.go('triple', L, 1.2, 10); }
      return c.lined(1, 4) && c.go('gout', c.line(c.dir, 4), .8, 6);
    },
    release(e, tiles) { if (e.sm2 === 'triple') for (const [a, b] of tiles) if ((a + b) % 2) Smart.patch('fire', a, b, 2.5, .5); },
    soak: (e, dmg, kind) => e.lv >= 4 && (kind === 'arrow' || kind === 'bolt') ? Math.max(0, dmg - 8) : dmg
  },
  dragonwhelp: {
    mood: 'MISCHIEVOUS', moves: ['SPARK', 'KEEPS AWAY', 'FIRE BREATH', 'WHEELS AWAY', 'STRAFING DIVE'],
    act(c) {
      if (c.five && c.lined(2, 5)) return c.go('strafe', c.line(c.dir, 5), .8, 9);
      return c.lined(1, 3) && c.go('flamebreath', c.line(c.dir, 3), .6, 5);
    },
    release(e, tiles) { if (e.sm2 !== 'strafe') return; for (const [a, b] of tiles) Smart.patch('fire', a, b, 2, .5); const [x, y] = tiles[tiles.length - 1]; if (monsterCanEnter(e, x, y)) Smart.place(e, x, y); },
    struck(e) { if (e.lv >= 4 && !(e.cdD > 0)) { Smart.move(e, 3, 6); e.cdD = 7; e.st = 'move'; e.sm = null; e.tele = null; } }
  },
  plaguetoad: {
    mood: 'PASSIVE', moves: ['TOXIC HOP', 'THICK HIDE', 'TONGUE LASH', 'OOZES VENOM', 'POISON CLOUD'],
    act(c) {
      if (c.five && c.man <= 4) return c.go('cloud', c.around(c.x, c.y, 2), 1.1, 10);
      return c.lined(2, 4) && c.go('lash', c.line(c.dir, 4), .55, 5);
    },
    release(e, tiles) { if (e.sm2 === 'cloud') for (const [a, b] of tiles) Smart.patch('gas', a, b, 3.5, .4); },
    tick(e) { if (e.lv >= 4 && e.aware && !(e.cdW > 0)) { e.cdW = 2; Smart.patch('gas', e.ttx, e.tty, 2.5, .7); } },
    soak: (e, dmg, kind) => e.lv >= 2 && kind !== 'heavy' && kind !== 'fire' ? Math.ceil(dmg * .8) : dmg
  },
  giantleech: {
    mood: 'SCAVENGER', moves: ['LATCHING BITE', 'SMELLS BLOOD', 'DRINKS DEEP', 'CLOSES ITS WOUNDS', 'BLOOD GORGE'],
    sight: e => e.lv >= 2 ? 3 : 0,
    act: c => c.five && c.lined(1, 2) && c.go('gorge', c.line(c.dir, 2), .7, 7),
    bit(e) { if (e.lv >= 3) { e.hp = Math.min(e.maxhp, e.hp + 8); floatText(e.x, e.y - 12, '+HP', 2); } },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !e.closed) { e.closed = 1; e.mend = 3; } }
  },
  possessedarmor: {
    mood: 'TERRITORIAL', moves: ['SWORD', 'IRON PLATES', 'PHANTOM CUT', 'STANDS FIRM', 'PHANTOM BARRAGE'],
    act(c) {
      if (c.five && c.man <= 5) return c.go('swords', c.cross(4).filter(([a, b]) => Math.abs(a - c.x) + Math.abs(b - c.y) >= 1), 1.2, 10);
      return c.lined(1, 3) && c.go('phantom', c.line(c.dir, 3), .7, 6);
    },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 3; e.cdG = 12; e.sm = null; e.tele = null; e.st = 'move'; floatText(e.x, e.y - 18, 'STANDS FIRM', 2); } },
    soak: (e, dmg, kind, sx, sy) => e.lv >= 2 && kind !== 'heavy' && sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) > 0 ? Math.ceil(dmg * .7) : dmg
  },
  bloodhound: {
    mood: 'PACK HUNTER', moves: ['BITE', 'BLOOD SCENT', 'TEARING BITE', 'RUNS IT DOWN', 'BLOOD FRENZY'],
    sight: e => e.lv >= 2 ? 6 : 0,
    act: c => c.five && c.lined(2, 4) && c.go('frenzy', c.line(c.dir, 4), .6, 7),
    release(e, tiles) { const [x, y] = tiles[tiles.length - 1]; if (monsterCanEnter(e, x, y)) Smart.place(e, x, y); },
    bit(e, p) { if (e.lv >= 3) p.poison = Math.max(p.poison, 3 * (1 - (p.res || 0))); },
    tick(e) { if (e.lv >= 4 && e.aware && G.players.some(p => p.alive && !p.escaped && !p.aw && p.hp < p.maxhp * .5 && Math.abs(tx(p) - e.ttx) + Math.abs(ty(p) - e.tty) <= 8)) e.hasteT = Math.max(e.hasteT || 0, .2); }
  },
  electriceel: {
    mood: 'DEFENSIVE CASTER', moves: ['SPARK', 'KEEPS AWAY', 'SHOCK RING', 'SLIPS AWAY', 'CHAIN LIGHTNING'],
    act(c) {
      if (c.five && c.man <= 6 && lineClear(c.x, c.y, c.px, c.py)) { const L = c.around(c.px, c.py, 1); for (const q of G.players) if (q.alive && !q.escaped) { const a = tx(q), b = ty(q), d = Math.abs(a - c.px) + Math.abs(b - c.py); if (d > 0 && d <= 5) L.push(...c.around(a, b, 1)); } return c.go('chainbolt', L, 1.1, 9); }
      return c.cheb <= 2 && c.go('shock', c.around(c.x, c.y, 2).filter(([a, b]) => Math.max(Math.abs(a - c.x), Math.abs(b - c.y)) >= 1), .8, 6);
    },
    struck(e) { if (e.lv >= 4 && !(e.cdD > 0)) { Smart.move(e, 3, 6); e.cdD = 7; e.st = 'move'; e.sm = null; e.tele = null; } }
  },
  tentaclehorror: {
    mood: 'TERRITORIAL', moves: ['LASH', 'RUBBER HIDE', 'TENTACLE STRIKE', 'REGROWS', 'TENTACLE STORM'],
    act(c) {
      if (c.five && c.man <= 7) { const L = [[c.px, c.py]], pool = c.around(c.px, c.py, 3).filter(([a, b]) => a !== c.px || b !== c.py); while (L.length < 9 && pool.length) L.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return c.go('tstorm', L, 1.3, 10); }
      return c.lined(1, 4) && c.go('tentacle', c.line(c.dir, 4), .9, 6);
    },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp * .4 && !(e.cdG > 0)) { e.mend = 4; e.cdG = 15; floatText(e.x, e.y - 18, 'REGROWS', 2); } },
    soak: (e, dmg, kind) => e.lv >= 2 && (kind === 'melee' || kind === 'arrow') ? Math.ceil(dmg * .8) : dmg
  },
  spellbook: {
    mood: 'UNPREDICTABLE', moves: ['PAGE BOLT', 'KEEPS AWAY', 'WILD ELEMENT', 'SLAMS SHUT', 'TURNING PAGES'],
    act(c) {
      if (c.five && c.man <= 7) return c.go('pages', c.around(c.px, c.py, 2).filter(([a, b]) => (a + b) % 2 === (c.px + c.py) % 2), 1.2, 9);
      return c.man <= 6 && c.go(Math.random() < .5 ? 'flameword' : 'frostword', c.around(c.px, c.py, 1), 1, 7);
    },
    release(e, tiles) { if (e.sm2 === 'pages') for (const [a, b] of tiles) Smart.patch(Math.random() < .5 ? 'fire' : 'gas', a, b, 2.5, .6); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 2.5; e.cdG = 11; e.sm = null; e.tele = null; e.st = 'move'; floatText(e.x, e.y - 18, 'SLAMS SHUT', 2); } }
  },
  familiar: {
    mood: 'DEFENSIVE', moves: ['SPARK', 'KEEPS AWAY', 'LESSER WARD', 'BLINKS AWAY', 'GRAND WARD'],
    act(c) { const near = G.enemies.some(o => o !== c.e && o.lv && !(o.aegisT > 0) && Math.abs(o.x - c.e.x) + Math.abs(o.y - c.e.y) < (c.five ? 6 : 3) * TS); return near && c.go(c.five ? 'grandward' : 'ward', [[c.x, c.y]], .7, 9); },
    // it shields others, never itself
    release(e) { const R = (e.sm2 === 'grandward' ? 6 : 3) * TS; for (const o of G.enemies) if (o !== e && o.lv && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < R) { o.aegisT = 4; G.fx.push({ k: 'ring', x: o.x, y: o.y, t: .4 }); } },
    struck(e) { if (e.lv >= 4 && !(e.cdD > 0)) { Smart.move(e, 3, 6); e.cdD = 6; e.st = 'move'; e.sm = null; e.tele = null; } }
  },
  clockwork: {
    mood: 'TERRITORIAL', moves: ['BLADE ARM', 'BRASS PLATES', 'BLADE SWEEP', 'WINDS ITSELF UP', 'ROTATING BLADES'],
    act(c) {
      if (c.five && c.cheb <= 2) return c.go('spin', c.around(c.x, c.y, 2).filter(([a, b]) => a !== c.x || b !== c.y), 1.2, 9);
      return c.cheb <= 1 && c.go('bladesweep', c.around(c.x, c.y, 1), .8, 5);
    },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.hasteT = 3; e.cdG = 10; floatText(e.x, e.y - 18, 'WINDS UP', 2); } },
    soak: (e, dmg, kind, sx, sy) => e.lv >= 2 && kind !== 'heavy' && sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) > 0 ? Math.ceil(dmg * .7) : dmg
  },
  ironhound: {
    mood: 'PACK HUNTER', moves: ['BITE', 'IRON HIDE', 'HEAD BUTT', 'BRACES', 'ARMORED RUSH'],
    act(c) { return c.five && c.lined(2, 6) ? c.go('ironrush', c.line(c.dir, 6), .8, 8) : c.lined(1, 2) && c.go('butt', c.line(c.dir, 2), .55, 5); },
    release(e, tiles) { if (e.sm2 !== 'ironrush') return; const [x, y] = tiles[tiles.length - 1]; if (monsterCanEnter(e, x, y)) Smart.place(e, x, y); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 2; e.cdG = 10; e.sm = null; e.tele = null; e.st = 'move'; floatText(e.x, e.y - 18, 'BRACES', 2); } },
    soak: (e, dmg, kind) => e.lv >= 2 && (kind === 'arrow' || kind === 'bolt') ? Math.max(0, dmg - 8) : dmg
  },
  centipede: {
    mood: 'AMBUSHER', moves: ['BITE', 'MANY EARS', 'VENOM FANGS', 'CURLS UP', 'DOUBLE LUNGE'],
    sight: e => e.lv >= 2 ? 3 : 0,
    act: c => c.five && c.lined(1, 3) && c.go('skitter', c.line(c.dir, 3), .6, 7),
    // the lunge comes twice, warned each time
    release(e, tiles) { if (e.twice) { e.twice = 0; return; } e.twice = 1; e.sm = 'skitter'; e.tele = tiles; e.st = 'warn'; e.stT = .5; },
    bit(e, p) { if (e.lv >= 3) p.poison = Math.max(p.poison, 4 * (1 - (p.res || 0))); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 2; e.cdG = 10; e.sm = null; e.tele = null; e.twice = 0; e.st = 'move'; floatText(e.x, e.y - 18, 'CURLS UP', 2); } }
  },
  broodweaver: {
    mood: 'TERRITORIAL', moves: ['BITE', 'TRAILS SILK', 'SILK SHOT', 'GUARDS THE NEST', 'SPIDER SUMMONS'],
    act(c) {
      if (c.five && !c.e.called && c.man <= 8) return c.go('brood', [[c.x, c.y]], .9, 8);
      return c.lined(1, 5) && c.go('silk', c.line(c.dir, 5), .7, 6);
    },
    release(e, tiles) {
      if (e.sm2 === 'silk') { for (const [a, b] of tiles) Smart.web(a, b, 4); return; }
      e.called = 1;
      for (let i = 0; i < 2 && monsterThreat() < G.budget; i++) { const n = spawnEnemy('spider', e.ttx, e.tty, false); if (!n) break; if (n.lv) Smart.set(n, 1); n.summoned = true; n.aware = true; n.st = 'move'; n.loot = []; n.pts = Math.round(n.pts / 3); }
    },
    tick(e) { if (e.lv >= 2 && e.aware && !(e.cdW > 0)) { e.cdW = 2.5; Smart.web(e.ttx, e.tty, 4); } },
    soak: (e, dmg, kind) => e.lv >= 4 && kind !== 'fire' && Math.abs(e.ttx - e.home.x) + Math.abs(e.tty - e.home.y) <= 4 ? Math.ceil(dmg * .8) : dmg
  },
  sunsentinel: {
    mood: 'TERRITORIAL', moves: ['SUN MACE', 'WARDED', 'SUN FLARE', 'BASKS', 'RADIANT BEAM'],
    act(c) { return c.five && c.lined(2, 9) ? c.go('beam', c.line(c.dir, 9), 1.2, 8) : c.cheb <= 1 && c.go('flare', c.around(c.x, c.y, 1), .8, 6); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp * .4 && !(e.cdG > 0)) { e.mend = 4; e.cdG = 15; floatText(e.x, e.y - 18, 'BASKS', 2); } },
    soak: (e, dmg, kind) => e.lv >= 2 && kind === 'bolt' ? Math.max(0, dmg - 10) : dmg
  },
  moonguardian: {
    mood: 'DEFENSIVE CASTER', moves: ['MOON BOLT', 'KEEPS AWAY', 'CRESCENT ARC', 'FADES', 'LUNAR CRESCENTS'],
    act(c) {
      if (c.five && c.man <= 6) { const L = []; for (const sx of [1, -1]) for (const sy of [1, -1]) for (let i = 1; i <= 5 && c.open(c.x + sx * i, c.y + sy * i); i++) L.push([c.x + sx * i, c.y + sy * i]); L.push(...c.around(c.px, c.py, 1)); return c.go('crescents', L, 1.2, 9); }
      const d = c.dir; return c.lined(1, 3) && c.go('arc', c.line(d, 3).flatMap(([a, b]) => [[a, b], ...[1, -1].filter(s => c.open(a - DY[d] * s, b + DX[d] * s)).map(s => [a - DY[d] * s, b + DX[d] * s])]), .8, 6);
    },
    struck(e) { if (e.lv >= 4 && !(e.cdD > 0)) { Smart.move(e, 3, 6); e.cdD = 7; e.st = 'move'; e.sm = null; e.tele = null; } }
  },
  cursedpuppet: {
    mood: 'UNPREDICTABLE', moves: ['SCRATCH', 'JERKS AWAKE', 'STRING SNARE', 'GOES LIMP', 'WILD DASH'],
    sight: e => e.lv >= 2 ? 3 : 0,
    act(c) {
      if (c.five && c.man <= 6) { const d = c.straight && Math.random() < .6 ? c.dir : Math.floor(Math.random() * 4), L = c.line(d, 5); c.e.dir = d; return !!L.length && c.go('jerk', L, .7, 6); }
      return c.lined(1, 3) && c.go('snare', c.line(c.dir, 3), .6, 5);
    },
    release(e, tiles) { if (e.sm2 !== 'jerk') return; const [x, y] = tiles[tiles.length - 1]; if (monsterCanEnter(e, x, y)) Smart.place(e, x, y); },
    struck(e) { if (e.lv >= 4 && e.hp < e.maxhp / 2 && !e.limp) { e.limp = 1; e.mistT = 1.2; floatText(e.x, e.y - 18, 'GOES LIMP', 2); } }
  },
  jester: {
    mood: 'MISCHIEVOUS', moves: ['CLAW', 'PRANCES', 'JUGGLED FIRE', 'VANISHING ACT', 'HALL OF MIRRORS'],
    act(c) {
      if (c.five && !c.e.called && c.man <= 7) return c.go('mirrors', [[c.x, c.y]], .7, 8);
      if (c.man > 6) return false; const L = [[c.px, c.py]], pool = c.around(c.px, c.py, 2).filter(([a, b]) => a !== c.px || b !== c.py); while (L.length < 3 && pool.length) L.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return c.go('juggle', L, 1, 6);
    },
    // the reflections look like it, fall to any blow and are worth nothing
    release(e) {
      if (e.sm2 !== 'mirrors') return; e.called = 1;
      for (let i = 0; i < 2; i++) { const n = spawnEnemy('jester', e.ttx, e.tty, false); if (!n) break; delete n.lv; n.decoy = 1; n.summoned = true; n.tier = 1; n.hp = n.maxhp = 1; n.pts = 0; n.loot = []; n.aware = true; n.st = 'move'; Smart.move(n, 2, 6); }
      Smart.move(e, 2, 6);
    },
    struck(e) { if (e.lv >= 2 && !(e.cdG > 0)) { e.hasteT = 1.5; e.cdG = 5; } if (e.lv >= 4 && !(e.cdD > 0)) { Smart.move(e, 3, 6); e.cdD = 8; e.st = 'move'; e.sm = null; e.tele = null; } }
  },
  shadowstalker: {
    mood: 'AMBUSHER', moves: ['CLAW', 'HUNTS IN THE DARK', 'SHADOW CUT', 'MELTS AWAY', 'SHADOW STEP'],
    sight: e => e.lv >= 2 ? 4 : 0,
    act(c) { return c.five && c.man >= 2 && c.man <= 7 ? c.go('shadowstep', c.around(c.px, c.py, 1), 1, 8) : c.lined(1, 2) && c.go('shadowcut', c.line(c.dir, 2), .55, 5); },
    release(e, tiles) { if (e.sm2 !== 'shadowstep') return; const [x, y] = tiles[Math.floor(tiles.length / 2)]; if (monsterCanEnter(e, x, y)) Smart.place(e, x, y); },
    struck(e) { if (e.lv >= 4 && !(e.cdG > 0)) { e.mistT = 1; e.cdG = 8; floatText(e.x, e.y - 18, 'MELTS AWAY', 2); } }
  },
  voideye: {
    mood: 'APEX PREDATOR', moves: ['VOID BOLT', 'KEEPS AWAY', 'THE GAZE', 'BLINKS', 'GRAVITY PULSE'],
    act(c) {
      if (c.five && c.cheb <= 3) return c.go('pulse', c.around(c.x, c.y, 3).filter(([a, b]) => Math.max(Math.abs(a - c.x), Math.abs(b - c.y)) >= 2), 1.3, 10);
      return c.lined(2, 7) && c.go('gaze', c.line(c.dir, 7), .8, 6);
    },
    // whoever the pulse catches is dragged a step toward the eye
    release(e, tiles) {
      if (e.sm2 !== 'pulse') return;
      for (const p of G.players) { if (!p.alive || p.escaped || p.aw || p.sh > 0 || p.stance || ours(p, e) || !tiles.some(([a, b]) => tx(p) === a && ty(p) === b)) continue; const dx = e.ttx - tx(p), dy = e.tty - ty(p), x = tx(p) + (Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0), y = ty(p) + (Math.abs(dx) >= Math.abs(dy) ? 0 : Math.sign(dy)); if (!solidT(x, y) && tileAt(x, y) !== T.PIT) { p.x = x * TS + 8; p.y = y * TS + 8; } }
    },
    struck(e) { if (e.lv >= 4 && !(e.cdD > 0)) { Smart.move(e, 3, 6); e.cdD = 9; e.st = 'move'; e.sm = null; e.tele = null; } }
  }
};
if (typeof SMART !== 'undefined') {
  for (const id in NATIVES) SMART.who[id] = { mood: NATIVES[id].mood, moves: NATIVES[id].moves };
  Object.assign(STRIKES, { erupt: { dmg: 2 }, firecharge: { dmg: 2 }, rime: { dmg: 1, slow: 3 }, frostwave: { dmg: 2, slow: 3 }, shards: { dmg: 1 }, shardstorm: { dmg: 2 }, root: { dmg: 1, slow: 3 }, entangle: { dmg: 1, slow: 2 }, crowdive: { dmg: 1 },
    burrow: { dmg: 2 }, spectral: { dmg: 2, hex: 3 }, snap: { dmg: 1, slow: 2 }, crush: { dmg: 2, slow: 2, push: 2 }, bomb: { dmg: 2 }, kegs: { dmg: 2 }, sand: { dmg: 1, slow: 2 }, cut: { dmg: 1 }, sandslash: { dmg: 2, slow: 2 },
    stonespit: { dmg: 1, slow: 2 }, stalactites: { dmg: 2 }, gout: { dmg: 2 }, triple: { dmg: 2 }, flamebreath: { dmg: 1 }, strafe: { dmg: 2 }, lash: { dmg: 1, slow: 2 }, gorge: { dmg: 2, drink: 1 },
    swords: { dmg: 2 }, phantom: { dmg: 2 }, frenzy: { dmg: 2, drink: 1 }, chainbolt: { dmg: 2 }, shock: { dmg: 1, slow: 2 }, tstorm: { dmg: 2, slow: 2 }, tentacle: { dmg: 2, slow: 2 }, pages: { dmg: 1 }, flameword: { dmg: 2 }, frostword: { dmg: 1, slow: 3 },
    spin: { dmg: 2 }, bladesweep: { dmg: 1 }, ironrush: { dmg: 2, push: 2 }, butt: { dmg: 1, push: 1 }, skitter: { dmg: 1 }, silk: { dmg: 1, slow: 3 }, flare: { dmg: 1 }, beam: { dmg: 2 }, crescents: { dmg: 2 }, arc: { dmg: 1 }, jerk: { dmg: 2 }, snare: { dmg: 1, slow: 3 }, juggle: { dmg: 2 }, shadowstep: { dmg: 2 }, shadowcut: { dmg: 2 }, pulse: { dmg: 1 }, gaze: { dmg: 2, hex: 3 } });
  Object.assign(SHOUTS, { erupt: 'ERUPTION', firecharge: 'FLAMING CHARGE', rime: 'RIME BURST', frostwave: 'FREEZING WAVE', shards: 'SHARD SPRAY', shardstorm: 'SHARD STORM', root: 'GRASPING ROOT', entangle: 'ENTANGLEMENT', shriek: 'SHRIEK', crowdive: 'MURDER DIVE',
    burrow: 'BURROWING AMBUSH', spectral: 'SPECTRAL BITE', rattle: 'RATTLING HOWL', snap: 'CLAW SNAP', crush: 'CRUSHING CLAW', bomb: 'BOMB', kegs: 'POWDER KEGS', sand: 'SAND SPRAY', scarabs: 'SCARAB SWARM', cut: 'CRESCENT CUT', sandslash: 'SANDSTORM SLASH',
    stonespit: 'STONE SPIT', stalactites: 'STALACTITE RAIN', fuse: 'LIT FUSE', chaincharge: 'CHAIN OF CHARGES', gout: 'FLAME GOUT', triple: 'TRIPLE FLAME BURST', flamebreath: 'FIRE BREATH', strafe: 'STRAFING DIVE', lash: 'TONGUE LASH', cloud: 'POISON CLOUD', gorge: 'BLOOD GORGE',
    swords: 'PHANTOM BARRAGE', phantom: 'PHANTOM CUT', frenzy: 'BLOOD FRENZY', chainbolt: 'CHAIN LIGHTNING', shock: 'SHOCK RING', tstorm: 'TENTACLE STORM', tentacle: 'TENTACLE STRIKE', pages: 'TURNING PAGES', flameword: 'WORD OF FLAME', frostword: 'WORD OF FROST', ward: 'LESSER WARD', grandward: 'GRAND WARD',
    spin: 'ROTATING BLADES', bladesweep: 'BLADE SWEEP', ironrush: 'ARMORED RUSH', butt: 'HEAD BUTT', skitter: 'LUNGE', silk: 'SILK SHOT', brood: 'SPIDER SUMMONS', flare: 'SUN FLARE', beam: 'RADIANT BEAM', crescents: 'LUNAR CRESCENTS', arc: 'CRESCENT ARC', jerk: 'WILD DASH', snare: 'STRING SNARE', juggle: 'JUGGLED FIRE', mirrors: 'HALL OF MIRRORS', shadowstep: 'SHADOW STEP', shadowcut: 'SHADOW CUT', pulse: 'GRAVITY PULSE', gaze: 'THE GAZE' });
}
