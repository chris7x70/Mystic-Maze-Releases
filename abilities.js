'use strict';
// ===== Ability registry: every number for the 16 warriors lives here =====
// Damage in HP (5 hearts = 100), ranges in tiles, times in seconds, projectile speed in tiles/sec.
// Geometry (g): melee cleave beam proj burst throw field dash mines chain summon
const CFG = {
  hp: 100, mana: 100, guard: 100, manaRegen: 2, guardRegen: 15, guardDelay: 1, hitGrace: .25,
  chargeSlow: .65, perfectWindow: .15, perfectMul: .25, guardBack: 1.25, ccResist: 1.5,
  stanceCost: .45, stanceRed: .65, guardMul: { normal: 1, charged: 1.5, magic: 1.75, ult: 2.5 },
  directCap: 40,
  awCap: { aNormal: 40, aCharged: 65, aMagic: 55, ult: 80 },   // awakened damage limits per activation
  stones: { start: 1, initial: 2, need: 3, max: 8, dropMin: 35, dropMax: 55, lossCd: 4, ownerLock: 1, chest: .2, crate: .03 },
  awaken: { time: 15, speed: 1.15, warn: 3, fear: 9 }   // fear: tiles at which rivals and monsters run
};

// compact constructors: A(id, name, geometry, damage, range, extra)
const A = (id, n, g, d, r, x) => Object.assign({ id, n, g, d, r }, x || {});
const P = (id, n, d, r, spd, kind, x) => A(id, n, 'proj', d, r, Object.assign({ spd, kind }, x || {}));
const BM = (id, n, d, r, x) => A(id, n, 'beam', d, r, x);
const ML = (id, n, d, r, x) => A(id, n, 'melee', d, r, x);
const CL = (id, n, d, r, x) => A(id, n, 'cleave', d, r, x);
const BU = (id, n, d, r, x) => A(id, n, 'burst', d, r, x);
const DS = (id, n, d, r, x) => A(id, n, 'dash', d, r, x);
const FD = (id, n, d, rad, x) => A(id, n, 'field', d, 0, Object.assign({ rad, dur: 3 }, x || {}));

// kit order: normal, charged, magic, cmagic, then awakened normal, charged, magic, ultimate
// speed = tiles/sec; def: t = block | brace | barrier | mirror | evade | armor | bark
const KITS = [
  { name: 'KNIGHT', speed: 4.1, ai: 'melee', def: { t: 'block', n: 'SHIELD BLOCK', cost: 20 },
    normal: ML('sword_slash', 'SWORD SLASH', 16, 1, { cd: 0.5 }),
    charged: CL('power_slash', 'POWER SLASH', 30, 2, { ch: 1.05, cd: 0.72, kb: 1, brk: 2 }),
    magic: P('sword_beam', 'SWORD BEAM', 24, 6, 18, 'swordbeam', { mp: 20, cd: 0.99 }),
    cmagic: P('royal_cross', 'ROYAL CROSS', 35, 6, 18, 'swordbeam', { mp: 40, ch: 1.45, cd: 1.26, dirs: 4 }),
    form: 'ROYAL SOVEREIGN', look: ['crown', 'wings'],
    aNormal: CL('royal_cleave', 'ROYAL CLEAVE', 30,2,{cd:.5}),
    aCharged: CL('kings_cleave', "KING'S CLEAVE", 55,3,{ch:.8,cd:.72,kb:1,brk:2}),
    aMagic: P('divine_beam', 'DIVINE SWORD BEAM', 45,10,18,'swordbeam',{mp:25,cd:.99}),
    ult: BM('judgment_king', 'JUDGMENT OF THE KING', 75,12,{ch:1.3,cd:1.35,dirs:4,kb:2,brk:2}) },

  { name: 'RANGER', speed: 4.2, ai: 'ranged', def: { t: 'evade', n: 'EVASIVE STEP', cost: 20 },
    normal: P('quick_arrow', 'QUICK ARROW', 13, 10, 20, 'arrow', { cd: .65 }),
    charged: P('piercing_arrow', 'PIERCING ARROW', 26, 14, 24, 'bolt', { ch: 1.2, cd: .95, pierce: 3 }),
    magic: P('triple_shot', 'TRIPLE SHOT', 19, 8, 20, 'arrow', { mp: 20, cd: 1, lanes: 3 }),
    cmagic: P('arrow_barrage', 'ARROW BARRAGE', 33, 10, 20, 'arrow', { mp: 40, ch: 1.4, cd: 1.4, lanes: 3, waves: 2 }),
    form: 'SPIRIT HUNTER', look: ['antlers', 'cloak'],
    aNormal: P('spirit_arrow', 'SPIRIT ARROW', 26,14,22,'arrow',{cd:.65,pierce:3}),
    aCharged: P('hunters_lance', "HUNTER'S LANCE", 50,18,24,'bolt',{ch:.8,cd:.95,pierce:6}),
    aMagic: P('spirit_volley', 'SPIRIT VOLLEY', 40,12,20,'arrow',{mp:25,cd:1,lanes:3}),
    ult: P('arrowstorm', 'WRATH OF THE WILD', 65,14,20,'arrow',{ch:1.2,cd:1.4,lanes:3,waves:3,pierce:9}) },

  { name: 'WIZARD', speed: 3.8, ai: 'ranged', def: { t: 'barrier', n: 'ARCANE BARRIER', cost: 30 },
    normal: P('arcane_bolt', 'ARCANE BOLT', 12, 7, 14, 'ball', { cd: .65 }),
    charged: P('greater_bolt', 'GREATER BOLT', 27, 10, 14, 'ball', { ch: 1.1, cd: .95, big: 1 }),
    magic: BM('lightning_bolt', 'LIGHTNING BOLT', 26, 10, { mp: 20, cd: 1.2 }),
    cmagic: BM('thunder_cross', 'THUNDER CROSS', 35, 8, { mp: 45, ch: 1.5, cd: 1.5, dirs: 4 }),
    form: 'ARCANE TITAN', look: ['hat', 'runes'],
    aNormal: P('chain_bolt', 'GREATER ARCANE BOLT', 27,10,14,'ball',{cd:.65,big:1}),
    aCharged: P('titan_bolt', 'TITAN BOLT', 55,14,14,'ball',{ch:.9,cd:.95,big:1,chain:2}),
    aMagic: BM('titan_lightning', 'TITAN LIGHTNING', 45,12,{mp:25,cd:1.2}),
    ult: BM('thunderstorm', 'THUNDERSTORM', 70,14,{ch:1.4,cd:1.6,dirs:4,st:{stun:.5}}) },

  { name: 'ROGUE', speed: 4.5, ai: 'melee', def: { t: 'evade', n: 'BACKSTEP', cost: 15 },
    normal: ML('quick_stab', 'QUICK STAB', 10, 1, { cd: 0.37 }),
    charged: DS('lunging_stab', 'LUNGING STAB', 21, 2, { ch: .85, cd: 0.64 }),
    magic: P('throwing_knives', 'THROWING KNIVES', 16, 6, 20, 'arrow', { mp: 15, cd: 0.9 }),
    cmagic: BU('blade_dance', 'BLADE DANCE', 26, 2, { mp: 35, ch: 1.1, cd: 1.27 }),
    form: 'PHANTOM KING', look: ['hood', 'echo'],
    aNormal: DS('phantom_stab', 'PHANTOM LUNGE', 21,2,{cd:.37}),
    aCharged: DS('phantom_lunge', 'PHANTOM ASSAULT', 42,4,{ch:.6,cd:.64}),
    aMagic: P('phantom_knives', 'PHANTOM KNIVES', 32,9,20,'arrow',{mp:20,cd:.9,lanes:3}),
    ult: BM('phantom_army', 'BLADE TEMPEST', 65,8,{ch:1,cd:1.27,dirs:4,ghost:1}) },

  { name: 'BARBARIAN', speed: 3.9, ai: 'melee', def: { t: 'brace', n: 'AXE BRACE', cost: 20, red: .75 },
    normal: ML('axe_chop', 'AXE CHOP', 24, 1, { cd: 0.79 }),
    charged: CL('cleaving_axe', 'CLEAVING AXE', 40, 2, { ch: 1.4, cd: 0.97, kb: 1, brk: 2, sd: 2 }),
    magic: BU('whirlwind', 'WHIRLWIND', 31, 1, { mp: 25, cd: 1.1 }),
    cmagic: BU('earthbreaker', 'EARTHBREAKER', 40, 2, { mp: 45, ch: 1.7, cd: 1.54, brk: 2 }),
    form: 'WAR TITAN', look: ['horns', 'pauldrons'],
    aNormal: CL('titan_axe', 'TITAN AXE', 40,2,{cd:.79}),
    aCharged: CL('titanic_cleave', 'TITANIC CLEAVE', 65,3,{ch:1,cd:.97,kb:1,brk:2,sd:2}),
    aMagic: BU('titan_whirlwind', 'TITAN WHIRLWIND', 50,2,{mp:30,cd:1.1}),
    ult: BU('worldbreaker', 'WORLDBREAKER', 80,4,{ch:1.6,cd:1.58,brk:2,sd:2,kb:1}) },

  { name: 'PALADIN', speed: 3.95, ai: 'melee', def: { t: 'block', n: 'TOWER SHIELD', cost: 15, noKb: 1 },
    normal: ML('hammer_strike', 'HAMMER STRIKE', 19, 1, { cd: .62 }),
    charged: ML('judgment_hammer', 'JUDGMENT HAMMER', 31, 2, { ch: 1.05, cd: .85, kb: 2, brk: 2 }),
    magic: BU('holy_pulse', 'HOLY PULSE', 21, 2, { mp: 25, cd: 1.2 }),
    cmagic: BU('divine_judgment', 'DIVINE JUDGMENT', 31, 3, { mp: 45, ch: 1.5, cd: 1.5 }),
    form: 'DIVINE SENTINEL', look: ['halo', 'wings'],
    aNormal: ML('holy_hammer', 'HOLY HAMMER', 31,2,{cd:.7,kb:1}),
    aCharged: ML('divine_hammer', 'DIVINE HAMMER', 55,3,{ch:.9,cd:.95,kb:2,brk:2}),
    aMagic: BU('sacred_pulse', 'SACRED PULSE', 42,3,{mp:30,cd:1.2}),
    ult: BU('heavens_judgment', "HEAVEN'S JUDGMENT", 70,4,{ch:1.4,cd:1.6,heal:20}) },

  { name: 'NECROMANCER', speed: 3.8, ai: 'ranged', def: { t: 'armor', n: 'BONE ARMOR', cost: 25 },
    normal: P('bone_dart', 'BONE DART', 11, 6, 16, 'skull', { cd: 0.66 }),
    charged: P('bone_spear', 'BONE SPEAR', 19, 10, 16, 'bolt', { ch: 1.1, cd: 1.01, pierce: 3 }),
    magic: A('raise_skeleton', 'RAISE SKELETON', 'summon', 9, 0, { mp: 22, cd: 1.3, count: 1, life: 9, max: 3 }),
    cmagic: A('army_dead', 'ARMY OF THE DEAD', 'summon', 9, 0, { mp: 42, ch: 1.5, cd: 1.68, count: 3, life: 10, max: 3 }),
    form: 'LORD OF THE DEAD', look: ['crown', 'cloak'],
    aNormal: P('death_bolt', 'BONE LANCE', 19,10,16,'skull',{cd:.73,pierce:3}),
    aCharged: P('bone_lance', 'DEATH SPEAR', 45,14,16,'bolt',{ch:.8,cd:1.01,pierce:6}),
    aMagic: A('raise_undead', 'RAISE UNDEAD', 'summon',10,0,{mp:30,cd:1.46,count:2,life:8,max:4}),
    ult: A('undead_legion', 'UNDEAD LEGION', 'summon',12,0,{ch:1.5,cd:1.68,count:6,life:8,max:6}) },

  { name: 'ALCHEMIST', speed: 4.0, ai: 'trap', def: { t: 'evade', n: 'SMOKE ESCAPE', cost: 25 },
    normal: A('acid_flask', 'ACID FLASK', 'throw', 15, 4, { cd: .75, rad: 0 }),
    charged: A('explosive_flask', 'EXPLOSIVE FLASK', 'throw', 30, 5, { ch: 1.15, cd: 1, rad: 1, brk: 2 }),
    magic: A('potion_mine', 'POTION MINE', 'mines', 28, 1, { mp: 20, cd: 1, count: 1, max: 3 }),
    cmagic: A('chain_reaction', 'CHAIN REACTION', 'mines', 36, 1, { mp: 40, ch: 1.45, cd: 1.5, count: 3, max: 3 }),
    form: 'MASTER OF CHAOS', look: ['goggles', 'flames'],
    aNormal: A('chaos_flask', 'EXPLOSIVE FLASK', 'throw',30,5,{cd:.75,rad:1}),
    aCharged: A('chaos_bomb', 'CHAOS BOMB', 'throw',55,6,{ch:.9,cd:1,rad:2,brk:2}),
    aMagic: A('chaos_mine', 'CHAOS MINES', 'mines',45,2,{mp:25,cd:1,count:1,max:3}),
    ult: A('chain_catastrophe', 'CHAIN CATASTROPHE', 'chain',70,10,{ch:1.3,cd:1.5,rad:1,count:5,brk:2}) },

  { name: 'DRUID', speed: 4.0, ai: 'ranged', def: { t: 'bark', n: 'BARKSKIN', cost: 25, red: .6 },
    normal: P('thorn_shot', 'THORN SHOT', 14, 5, 16, 'thorn', { cd: 0.56 }),
    charged: P('bramble_spear', 'BRAMBLE SPEAR', 28, 8, 16, 'thorn', { ch: 1.05, cd: 0.79, pierce: 3, st: { chill: 1 }, big: 1 }),
    magic: FD('entangle', 'ENTANGLING ROOTS', 18, 1, { mp: 20, cd: 1.02, place: 5, dur: 1, st: { root: 1 } }),
    cmagic: FD('wild_growth', 'WILD GROWTH', 33, 2, { mp: 40, ch: 1.4, cd: 1.3, place: 5, st: { chill: .8 } }),
    form: 'ANCIENT GUARDIAN', look: ['antlers', 'pauldrons'],
    aNormal: P('ancient_thorn', 'BRAMBLE SPEAR', 28,8,16,'thorn',{cd:.56,big:1,pierce:3,st:{chill:1}}),
    aCharged: P('ancient_spear', 'ANCIENT SPEAR', 50,12,16,'thorn',{ch:.8,cd:.79,pierce:6,st:{root:.6},big:1}),
    aMagic: FD('ancient_roots', 'ANCIENT ROOTS', 40,2,{mp:25,cd:1.02,place:5,dur:1.5,st:{root:1}}),
    ult: FD('natures_wrath', "NATURE'S WRATH", 70,4,{ch:1.3,cd:1.3,dur:3,st:{root:1,chill:2}}) },

  { name: 'PIRATE', speed: 4.1, ai: 'melee', def: { t: 'block', n: 'CUTLASS PARRY', cost: 20 },
    normal: ML('cutlass', 'CUTLASS SLASH', 14, 1, { cd: .5 }),
    charged: DS('boarding_strike', 'BOARDING STRIKE', 24, 2, { ch: 1, cd: .8 }),
    magic: P('cannon_shot', 'CANNON SHOT', 25, 9, 10, 'cannon', { mp: 25, cd: 1.4, kb: 1, brk: 2 }),
    cmagic: P('broadside', 'BROADSIDE', 32, 12, 10, 'cannon', { mp: 45, ch: 1.6, cd: 1.6, lanes: 3, brk: 2 }),
    form: 'GHOST ADMIRAL', look: ['hat', 'echo'],
    aNormal: DS('spectral_cutlass', 'BOARDING STRIKE', 24,2,{cd:.5}),
    aCharged: DS('ghost_boarding', 'GHOST BOARDING', 48,4,{ch:.7,cd:.8}),
    aMagic: P('spectral_cannon', 'SPECTRAL CANNON', 48,12,10,'cannon',{mp:30,cd:1.4,kb:1,brk:2}),
    ult: P('ghost_armada', 'GHOST ARMADA', 75,14,10,'cannon',{ch:1.5,cd:1.7,lanes:3,waves:2,brk:2,pierce:9}) },

  { name: 'FROSTGUARD', speed: 3.8, ai: 'ranged', def: { t: 'armor', n: 'ICE ARMOR', cost: 25 },
    normal: P('ice_shard', 'ICE SHARD', 14, 6, 13, 'ice', { cd: 0.64 }),
    charged: P('glacial_spear', 'GLACIAL SPEAR', 30, 9, 16, 'ice', { ch: 1.2, cd: 0.87, pierce: 3, st: { chill: 1.5 }, big: 1 }),
    magic: P('freeze_bolt', 'FREEZE BOLT', 21, 7, 13, 'ice', { mp: 20, cd: 1.1, st: { freeze: .6 }, big: 1 }),
    cmagic: FD('blizzard', 'BLIZZARD', 35, 3, { mp: 45, ch: 1.55, cd: 1.38, st: { chill: 1 } }),
    form: 'FROZEN TITAN', look: ['horns', 'runes'],
    aNormal: P('frost_lance', 'GLACIAL SPEAR', 30,9,16,'ice',{cd:.64,pierce:3,st:{chill:1.5},big:1}),
    aCharged: P('glacial_lance', 'GLACIAL LANCE', 55,13,16,'ice',{ch:.9,cd:.87,pierce:6,st:{freeze:1},big:1}),
    aMagic: P('deep_freeze', 'DEEP FREEZE', 40,10,16,'ice',{mp:25,cd:1.1,st:{freeze:1},big:1}),
    ult: BU('absolute_zero', 'ABSOLUTE ZERO', 70,4,{ch:1.4,cd:1.47,st:{freeze:1}}) },

  { name: 'PYROMANCER', speed: 4.0, ai: 'ranged', def: { t: 'block', n: 'FLAME SHIELD', cost: 25 },
    normal: P('ember', 'EMBER', 12, 6, 12, 'ball', { cd: .65, fire: 1 }),
    charged: P('greater_ember', 'GREATER EMBER', 26, 8, 12, 'ball', { ch: 1.15, cd: .95, rad: 1, fire: 1, big: 1 }),
    magic: P('fireball', 'FIREBALL', 24, 7, 12, 'ball', { mp: 20, cd: 1.2, rad: 1, fire: 1, big: 1 }),
    cmagic: BM('inferno_cross', 'INFERNO CROSS', 28, 7, { mp: 45, ch: 1.5, cd: 1.5, dirs: 4, fire: 1, burnTiles: 2, burnD: 6 }),
    form: 'PHOENIX LORD', look: ['flames', 'wings'],
    aNormal: P('phoenix_ember', 'GREATER EMBER', 26,8,12,'ball',{cd:.65,fire:1,rad:1,big:1}),
    aCharged: P('phoenix_burst', 'PHOENIX BURST', 55,10,12,'ball',{ch:.9,cd:.95,rad:2,fire:1,big:1}),
    aMagic: P('phoenix_fireball', 'PHOENIX FIREBALL', 45,12,12,'ball',{mp:25,cd:1.2,rad:1,fire:1,big:1}),
    ult: BM('phoenix_inferno', 'PHOENIX INFERNO', 70,12,{ch:1.4,cd:1.6,dirs:4,fire:1,burnTiles:2,burnD:10}) },

  { name: 'ASSASSIN', speed: 4.4, ai: 'melee', def: { t: 'evade', n: 'SHADOW STEP', cost: 20, side: 1 },
    normal: ML('twin_blade', 'TWIN BLADE STRIKE', 9, 1, { cd: 0.34 }),
    charged: DS('shadow_lunge', 'SHADOW LUNGE', 21, 3, { ch: .8, cd: 0.78 }),
    magic: DS('phantom_strike', 'PHANTOM STRIKE', 21, 4, { mp: 20, cd: 1.23 }),
    cmagic: DS('death_mark', 'DEATH MARK', 31, 6, { mp: 40, ch: 1.2, cd: 1.57 }),
    form: 'SHADOW REAPER', look: ['hood', 'cloak'],
    aNormal: DS('reaper_blades', 'SHADOW LUNGE', 21,3,{cd:.34}),
    aCharged: DS('reaper_lunge', 'REAPER LUNGE', 45,5,{ch:.6,cd:.78}),
    aMagic: DS('shadow_hunt', 'SHADOW HUNT', 42,6,{mp:25,cd:1.23}),
    ult: DS('shadow_execution', 'SHADOW EXECUTION', 75,8,{ch:1,cd:1.57}) },

  { name: 'DWARF', speed: 3.85, ai: 'melee', def: { t: 'brace', n: 'IRON BRACE', cost: 20, red: .85, noKb: 1 },
    normal: ML('hammer_bash', 'HAMMER BASH', 19, 1, { cd: .74, brk: 2 }),
    charged: ML('stonebreaker', 'STONEBREAKER', 33, 2, { ch: 1.2, cd: 1.05, brk: 2, sd: 2 }),
    magic: P('ground_tremor', 'GROUND TREMOR', 26, 5, 10, 'quake', { mp: 25, cd: 1.35, pierce: 9, brk: 2 }),
    cmagic: BU('earthquake', 'EARTHQUAKE', 36, 3, { mp: 45, ch: 1.75, cd: 1.75, brk: 2 }),
    form: 'RUNIC COLOSSUS', look: ['pauldrons', 'runes'],
    aNormal: ML('runic_hammer', 'STONEBREAKER', 33,2,{cd:.85,brk:2}),
    aCharged: ML('colossal_strike', 'COLOSSAL STRIKE', 60,3,{ch:1,cd:1.15,brk:2,sd:2}),
    aMagic: P('runic_tremor', 'RUNIC TREMOR', 48,10,10,'quake',{mp:30,cd:1.35,pierce:9,brk:2}),
    ult: BU('mountainfall', 'MOUNTAINFALL', 80,4,{ch:1.7,cd:1.8,brk:2,sd:2}) },

  { name: 'SORCERESS', speed: 4.1, ai: 'ranged', def: { t: 'mirror', n: 'MIRROR WARD', cost: 25 },
    normal: P('energy_orb', 'ENERGY ORB', 14, 7, 14, 'ball', { cd: .6 }),
    charged: P('greater_orb', 'GREATER ORB', 27, 10, 14, 'ball', { ch: 1.1, cd: .9, big: 1 }),
    magic: P('curse_bolt', 'CURSE BOLT', 20, 8, 14, 'skull', { mp: 20, cd: 1, st: { curse: 1.5 } }),
    cmagic: FD('arcane_storm', 'ARCANE STORM', 35, 2, { mp: 40, ch: 1.45, cd: 1.4, place: 5 }),
    form: 'CELESTIAL QUEEN', look: ['crown', 'halo'],
    aNormal: P('astral_orb', 'GREATER ASTRAL ORB', 27,10,14,'ball',{cd:.6,home:2.5,big:1}),
    aCharged: P('astral_comet', 'ASTRAL COMET', 55,14,14,'ball',{ch:.8,cd:.9,big:1,rad:2}),
    aMagic: P('astral_curse', 'ASTRAL CURSE', 40,12,14,'skull',{mp:25,cd:1,st:{curse:2}}),
    ult: FD('celestial_storm', 'CELESTIAL STORM', 75,4,{ch:1.3,cd:1.5,dur:3}) },

  { name: 'DARK KNIGHT', speed: 3.9, ai: 'melee', def: { t: 'block', n: 'DARK SHIELD', cost: 20 },
    normal: ML('dark_blade', 'DARK BLADE', 18, 1, { cd: .75 }),
    charged: CL('cursed_cleave', 'CURSED CLEAVE', 31, 2, { ch: 1.3, cd: 1, brk: 2 }),
    magic: P('shadow_wave', 'SHADOW WAVE', 25, 7, 14, 'wave', { mp: 25, cd: 1.25, pierce: 9 }),
    cmagic: BU('soul_reaper', 'SOUL REAPER', 35, 2, { mp: 45, ch: 1.55, cd: 1.6, drain: 10 }),
    form: 'DREAD EMPEROR', look: ['horns', 'cloak'],
    aNormal: CL('emperors_blade', "EMPEROR'S BLADE", 31,2,{cd:.75}),
    aCharged: CL('dread_cleave', 'DREAD CLEAVE', 60,3,{ch:1,cd:1,brk:2}),
    aMagic: P('dread_wave', 'DREAD WAVE', 45,12,14,'wave',{mp:30,cd:1.25,pierce:9}),
    ult: BU('soul_devourer', 'SOUL DEVOURER', 75,4,{ch:1.4,cd:1.6,drain:20}) }
];

const capFor = slot => CFG.awCap[slot] || CFG.directCap;
// Charging slows you in the thick of it, so it has to pay: against monsters a charged blow is worth four taps of the same warrior.
// Against rival warriors it gains far less, so nobody is felled from full health by two of them. A found weapon's charge takes `weapon`.
const CHARGE = { taps: 4, magic: 2, weapon: 2.5, rival: 1.3, rank: .05 };
for (const k of KITS) { k.charged.pay = k.aCharged.pay = Math.max(1, Math.round(CHARGE.taps * k.normal.d / k.charged.d * 20) / 20); k.cmagic.pay = Math.max(1, Math.round(CHARGE.magic * k.magic.d / k.cmagic.d * 20) / 20); }
const SLOTCAT = { normal: 'normal', charged: 'charged', magic: 'magic', cmagic: 'magic', aNormal: 'normal', aCharged: 'charged', aMagic: 'magic', ult: 'ult' };

// ---------- found equipment: limited uses, then the warrior's own attack returns ----------
const EQUIP = {
  sword: { uses: 14, ab: ML('eq_sword', 'SWORD', 18, 1, { cd: .45 }) },
  dagger: { uses: 18, ab: ML('eq_dagger', 'DAGGER', 13, 1, { cd: .28 }) },
  cutlass: { uses: 14, ab: ML('eq_cutlass', 'CUTLASS', 17, 1, { cd: .45 }) },
  twin: { uses: 18, ab: ML('eq_twin', 'TWIN DAGGERS', 13, 1, { cd: .26 }) },
  darksword: { uses: 10, ab: ML('eq_dark', 'CURSED BLADE', 22, 1, { cd: .6 }) },
  axe: { uses: 10, ab: CL('eq_axe', 'BATTLE AXE', 22, 1, { cd: .85, brk: 2 }) },
  hammer: { uses: 10, ab: ML('eq_hammer', 'WAR HAMMER', 24, 1, { cd: .85, brk: 2, st: { stun: .3 } }) },
  pick: { uses: 12, ab: ML('eq_pick', 'MINING HAMMER', 22, 1, { cd: .8, brk: 2, sd: 2 }) },
  bow: { uses: 12, ammo: 1, ab: P('eq_bow', 'BOW', 14, 10, 20, 'arrow', { cd: .5 }) },
  crossbow: { uses: 8, ammo: 1, ab: P('eq_xbow', 'CROSSBOW', 26, 12, 24, 'bolt', { cd: 1, pierce: 2, brk: 2 }) },
  lightning: { uses: 6, ab: BM('eq_lightning', 'LIGHTNING STAFF', 20, 4, { cd: 1.1, dirs: 4 }) },
  fire: { uses: 6, ab: BM('eq_fire', 'FIRE STAFF', 18, 4, { cd: .95, fire: 1, burnTiles: 1.5, burnD: 6 }) },
  ice: { uses: 10, ab: P('eq_ice', 'ICE STAFF', 14, 8, 13, 'ice', { cd: .8, st: { chill: 1.5 } }) },
  orb: { uses: 4, ab: A('eq_orb', 'MAGIC ORB', 'throw', 30, 3, { cd: 1.4, rad: 2, brk: 2 }) },
  flask: { uses: 8, ab: A('eq_flask', 'ALCHEMY FLASK', 'throw', 18, 4, { cd: .9, rad: 1 }) },
  bone: { uses: 10, ab: P('eq_bone', 'BONE STAFF', 15, 7, 16, 'skull', { cd: .75, home: 4 }) },
  thorn: { uses: 10, ab: P('eq_thorn', 'THORN STAFF', 14, 6, 16, 'thorn', { cd: .65, lanes: 3 }) },
  wand: { uses: 12, ab: P('eq_wand', 'ENCHANTED WAND', 13, 7, 14, 'ball', { cd: .5, home: 2.5 }) },
  // Legendary finds: the common weapon's tap, a charge of their own that costs one use, and a signature that rests 6 seconds
  sunsteel: { uses: 8, rare: 'sword', ab: ML('eq_sunsteel', 'SUNSTEEL SWORD', 18, 1, { cd: .45 }) },
  moonthorn: { uses: 7, rare: 'bow', ab: P('eq_moonthorn', 'MOONTHORN BOW', 14, 10, 20, 'arrow', { cd: .5 }) }
};

// ---------- validation: refuse to run with a broken definition ----------
const GEOMS = { melee: 1, cleave: 1, beam: 1, proj: 1, burst: 1, throw: 1, field: 1, dash: 1, mines: 1, chain: 1, summon: 1 };
function validateKits(kits) {
  const bad = [];
  if (kits.length !== 16) bad.push('expected 16 kits, got ' + kits.length);
  kits.forEach((k, i) => {
    const err = m => bad.push((k.name || i) + ': ' + m);
    if (!(k.speed > 0)) err('speed');
    if (!k.def || !(k.def.cost > 0)) err('defense');
    if (!k.form) err('form');
    for (const slot in SLOTCAT) {
      const a = k[slot]; if (!a) { err('missing ' + slot); continue; }
      if (!a.id || !GEOMS[a.g]) err(slot + ' id/geometry');
      if (!(a.d > 0) || !(a.cd > 0) || !(a.r >= 0)) err(slot + ' damage/range/recovery');
      if (a.d > capFor(slot)) err(slot + ' over damage cap');
      const cat = SLOTCAT[slot];
      if ((cat === 'normal' || cat === 'charged' || cat === 'ult') && a.mp) err(slot + ' must cost no mana');
      if (cat === 'magic' && !(a.mp > 0)) err(slot + ' needs a mana cost');
      if ((slot === 'charged' || slot === 'cmagic' || slot === 'aCharged' || slot === 'ult') && !(a.ch > 0)) err(slot + ' charge time');
      if (a.g === 'proj' && !(a.spd > 0)) err(slot + ' speed');
    }
  });
  return bad;
}
// ---------- Power Runes: one rank per warrior, 0 to 5, for as long as they stay alive ----------
// The switch: false plays by the rules from before the runes (a little damage, a little range, both for good), kept for comparison.
const RULESET = { power: true };
CFG.power = {
  max: 5, mon: 10, pvp: 6,                 // percent more damage per rank against monsters / against warriors and their summons
  shot: [0, 1, 1, 2, 2, 3],                // more tiles for projectiles and beams
  fat: [0, 0, 1, 1, 2, 2],                 // projectiles hit wider: pixels on each side, on top of 3
  size: [1, 1.15, 1.3, 1.45, 1.6, 1.8],    // how large the weapon is drawn
  names: ['BASE', 'EMPOWERED', 'ENHANCED', 'SUPERIOR', 'EXALTED', 'MAX POWER'],
  cap: { normal: [60, 52], aNormal: [60, 52], aCharged: [85, 75], aMagic: [75, 65], ult: [100, 90] },   // the most one attack may do to one target: monster, rival
  carry: 2, loose: 10,                     // ranks a survivor keeps between quest stages; most runes lying about
  home: [4, 8],                            // a warrior who returns with rank 0 or 1 finds a rune this many steps away
  arrowT: 15, checkT: 20, want: 4, wave: 2 // arrows left lying become runes; how often, up to how many and how many at once runes are added
};
// two upgrades per warrior: [rank, attacks, what is added, words for the player]. Only for the warrior's own weapon, never while awakened
const POWER_UP = [
  [[3, ['charged'], { shoulder: 1 }, 'WIDER POWER SLASH'], [5, ['magic'], { pierce: 1 }, 'SWORD BEAM PIERCES']],
  [[3, ['charged'], { pierce: 1 }, 'DEEPER PIERCING'], [5, ['normal'], { pierce: 1 }, 'ARROWS PASS THROUGH']],
  [[3, ['charged'], { arc: 1 }, 'GREATER BOLT ARCS'], [5, ['normal'], { arc: 1 }, 'EVERY BOLT ARCS']],
  [[3, ['charged'], { tipM: 2 }, 'LUNGE REACHES BEYOND'], [5, ['charged'], { flank: 1 }, 'LANDING CUTS BOTH SIDES']],
  [[3, ['charged'], { layer: 1 }, 'AXE SMASHES DEEPER'], [5, ['charged'], { front: 1 }, 'AXE SHOCK FRONT']],
  [[3, ['charged'], { kbM: 1 }, 'HEAVIER HAMMER'], [5, ['magic'], { arms: 1 }, 'HOLY PULSE EXPANDS']],
  [[3, ['charged'], { pierce: 1 }, 'DEEPER BONE SPEAR'], [5, ['magic', 'cmagic'], { guard: 1 }, 'SHIELDED SKELETONS']],
  [[3, ['charged'], { fwd: 1 }, 'SPLASH REACHES ON'], [5, ['charged'], { side: 1 }, 'SPLASH SPREADS WIDE']],
  [[3, ['charged'], { thorns: 1 }, 'SPEAR SPROUTS THORNS'], [5, ['magic'], { arms: 1 }, 'WIDER ROOTS']],
  [[3, ['charged'], { flank: 1 }, 'BOARDING CUTS BOTH SIDES'], [5, ['magic'], { kbM: 1 }, 'HEAVIER CANNONBALLS']],
  [[3, ['charged'], { pierce: 1 }, 'DEEPER GLACIAL SPEAR'], [5, ['normal'], { chips: 1 }, 'ICE SPLINTERS']],
  [[3, ['charged'], { fwd: 1 }, 'EMBER BURSTS BEHIND'], [5, ['magic'], { arms: 1 }, 'GREATER FIREBALL']],
  [[3, ['charged'], { tipM: 2 }, 'SHADOW REACHES BEYOND'], [5, ['normal', 'charged'], { blade: 1 }, 'SPECTRAL BACKSTAB']],
  [[3, ['charged'], { rock: 1 }, 'SHATTERS ROCK BESIDE'], [5, ['magic'], { aside: 1 }, 'TREMOR THROWS ASIDE']],
  [[3, ['charged'], { ric: 1 }, 'GREATER ORB RICOCHETS'], [5, ['normal'], { ric: 1 }, 'EVERY ORB RICOCHETS']],
  [[3, ['charged'], { dark: 1 }, 'CLEAVE CASTS SHADOW'], [5, ['magic'], { echo: 1 }, 'SECOND SHADOW FRONT']]
];
const FAST_BLADE = { quick_stab: 1, twin_blade: 1, eq_dagger: 1, eq_twin: 1, eq_silvershard: 1, eq_silktwins: 1 };   // fast blades never grow a second tile
const AWAKE_OF = { aNormal: 'normal', aCharged: 'charged', aMagic: 'magic', ult: 'cmagic' };
const powerOf = p => G && G.runes ? Math.max(0, Math.min(CFG.power.max, p && p.power || 0)) : 0;
const powerUpAt = (p, rank) => POWER_UP[p.cls].find(u => u[0] === rank);
// ranks gathered under the older rules count once, up to the maximum
function migratePower(p) { p.power = Math.min(CFG.power.max, (p.power || 0) + (p.rangeB || 0)); p.rangeB = 0; return p; }

const KIT_ERRORS = validateKits(KITS);
if (KIT_ERRORS.length) throw new Error('Ability registry invalid: ' + KIT_ERRORS.join('; '));
KITS.forEach((k, i) => { for (const slot in SLOTCAT) { k[slot].cat = SLOTCAT[slot]; k[slot].slot = slot; k[slot].kit = i; } });
// holding the button with a found weapon: half as much again, one tile farther, a longer recovery and two uses
const chargedEquip = ab => Object.assign({}, ab, { d: Math.min(CFG.directCap, Math.round(ab.d * 1.5)), cd: ab.cd * 1.3, r: ab.r + 1, cat: 'charged', ch: 1 });
for (const [id, [base, name, uses]] of Object.entries(RARE_ARMS)) EQUIP[id] = Object.assign({}, EQUIP[base], { uses, rare: base, ab: Object.assign({}, EQUIP[base].ab, { id: 'eq_' + id, n: name }) });
for (const id in EQUIP) { const a = EQUIP[id].ab; a.cat = 'normal'; a.slot = 'equip'; a.wid = id; EQUIP[id].big = chargedEquip(a); }
Object.assign(EQUIP.sunsteel.big, { g: 'cleave', r: 2 }); EQUIP.moonthorn.big.lanes = 3; for (const [id, q] of Object.entries(RARE_ARMS)) Object.assign(EQUIP[id].big, q[3]);   // a sweep two tiles deep; three arrows abreast

// ---------- class cards: same resources for everyone, differences come from the kits ----------
CLASSES.forEach((c, i) => {
  const k = KITS[i];
  c.speed = k.speed / 4; c.shield = CFG.guard; c.regen = CFG.manaRegen;
  delete c.ammo; delete c.coldRes; delete c.fireRes; delete c.blastRes; delete c.backstab; delete c.elite; delete c.brkB; delete c.slowDecay; delete c.buffMul;
  if (i === 3) c.chest = .64;
  c.adv = k.form + ' / ' + k.def.n;
});
