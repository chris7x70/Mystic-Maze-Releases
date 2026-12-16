'use strict';
// ===== Ability registry: every number for the 16 warriors lives here =====
// Damage in HP (5 hearts = 100), ranges in tiles, times in seconds, projectile speed in tiles/sec.
// Geometry (g): melee cleave beam proj burst throw field dash mines chain summon
const CFG = {
  hp: 100, mana: 100, guard: 100, manaRegen: 2, guardRegen: 15, guardDelay: 1, hitGrace: .25,
  chargeSlow: .65, perfectWindow: .15, perfectMul: .25, ccResist: 1.5,
  guardMul: { normal: 1, charged: 1.5, magic: 1.75, ult: 2.5 },
  directCap: 40,
  stones: { start: 1, initial: 2, need: 3, max: 8, dropMin: 35, dropMax: 55, lossCd: 4, ownerLock: 1, chest: .2, crate: .03 },
  awaken: { time: 15, energy: 100, ultCost: 60, speed: 1.1, guardMul: .75, protect: .5 }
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
    form: 'CELESTIAL KING', look: ['crown', 'wings'],
    aNormal: CL('royal_cleave', 'ROYAL CLEAVE', 22, 2, { cd: 0.5 }),
    aCharged: CL('kings_cleave', "KING'S CLEAVE", 39, 3, { ch: 1.05, cd: 0.72, kb: 1, brk: 2 }),
    aMagic: P('divine_beam', 'DIVINE SWORD BEAM', 33, 9, 18, 'swordbeam', { mp: 25, cd: 0.99 }),
    ult: BM('judgment_king', 'JUDGMENT OF THE KING', 40, 10, { ch: 1.3, cd: 1.35, dirs: 4, kb: 2, sd: 2 }) },

  { name: 'RANGER', speed: 4.2, ai: 'ranged', def: { t: 'evade', n: 'EVASIVE STEP', cost: 20 },
    normal: P('quick_arrow', 'QUICK ARROW', 13, 10, 20, 'arrow', { cd: .65 }),
    charged: P('piercing_arrow', 'PIERCING ARROW', 26, 14, 24, 'bolt', { ch: 1.2, cd: .95, pierce: 3 }),
    magic: P('triple_shot', 'TRIPLE SHOT', 19, 8, 20, 'arrow', { mp: 20, cd: 1, lanes: 3 }),
    cmagic: P('arrow_barrage', 'ARROW BARRAGE', 33, 10, 20, 'arrow', { mp: 40, ch: 1.4, cd: 1.4, lanes: 3, waves: 2 }),
    form: 'WILD HUNT', look: ['antlers', 'cloak'],
    aNormal: P('spirit_arrow', 'SPIRIT ARROW', 18, 12, 22, 'arrow', { cd: .65 }),
    aCharged: P('hunters_lance', "HUNTER'S LANCE", 36, 16, 24, 'bolt', { ch: 1.2, cd: .95, pierce: 6 }),
    aMagic: P('spirit_volley', 'SPIRIT VOLLEY', 27, 12, 20, 'arrow', { mp: 25, cd: 1, lanes: 3 }),
    ult: P('arrowstorm', 'ARROWSTORM', 39, 14, 20, 'arrow', { ch: 1.2, cd: 1.4, lanes: 3, waves: 3, pierce: 9 }) },

  { name: 'WIZARD', speed: 3.8, ai: 'ranged', def: { t: 'barrier', n: 'ARCANE BARRIER', cost: 30 },
    normal: P('arcane_bolt', 'ARCANE BOLT', 12, 7, 14, 'ball', { cd: .65 }),
    charged: P('greater_bolt', 'GREATER BOLT', 27, 10, 14, 'ball', { ch: 1.1, cd: .95, big: 1 }),
    magic: BM('lightning_bolt', 'LIGHTNING BOLT', 26, 10, { mp: 20, cd: 1.2 }),
    cmagic: BM('thunder_cross', 'THUNDER CROSS', 35, 8, { mp: 45, ch: 1.5, cd: 1.5, dirs: 4 }),
    form: 'ARCANE TITAN', look: ['hat', 'runes'],
    aNormal: P('chain_bolt', 'CHAIN BOLT', 18, 9, 14, 'ball', { cd: .65, chain: 2 }),
    aCharged: P('titan_bolt', 'TITAN BOLT', 35, 12, 14, 'ball', { ch: 1.1, cd: .95, big: 1 }),
    aMagic: BM('titan_lightning', 'TITAN LIGHTNING', 33, 12, { mp: 25, cd: 1.2 }),
    ult: BM('thunderstorm', 'THUNDERSTORM', 40, 12, { ch: 1.4, cd: 1.6, dirs: 4, st: { stun: .5 } }) },

  { name: 'ROGUE', speed: 4.5, ai: 'melee', def: { t: 'evade', n: 'BACKSTEP', cost: 15 },
    normal: ML('quick_stab', 'QUICK STAB', 10, 1, { cd: 0.37 }),
    charged: DS('lunging_stab', 'LUNGING STAB', 21, 2, { ch: .85, cd: 0.64 }),
    magic: P('throwing_knives', 'THROWING KNIVES', 16, 6, 20, 'arrow', { mp: 15, cd: 0.9 }),
    cmagic: BU('blade_dance', 'BLADE DANCE', 26, 2, { mp: 35, ch: 1.1, cd: 1.27 }),
    form: 'PHANTOM THIEF', look: ['hood', 'echo'],
    aNormal: ML('phantom_stab', 'PHANTOM STAB', 14, 1, { cd: 0.37 }),
    aCharged: DS('phantom_lunge', 'PHANTOM LUNGE', 28, 3, { ch: .85, cd: 0.64 }),
    aMagic: P('phantom_knives', 'PHANTOM KNIVES', 22, 9, 20, 'arrow', { mp: 20, cd: 0.9 }),
    ult: BU('phantom_army', 'PHANTOM ARMY', 32, 3, { ch: 1, cd: 1.27 }) },

  { name: 'BARBARIAN', speed: 3.9, ai: 'melee', def: { t: 'brace', n: 'AXE BRACE', cost: 20, red: .75 },
    normal: ML('axe_chop', 'AXE CHOP', 24, 1, { cd: 0.79 }),
    charged: CL('cleaving_axe', 'CLEAVING AXE', 40, 2, { ch: 1.4, cd: 0.97, kb: 1, brk: 2, sd: 2 }),
    magic: BU('whirlwind', 'WHIRLWIND', 31, 1, { mp: 25, cd: 1.1 }),
    cmagic: BU('earthbreaker', 'EARTHBREAKER', 40, 2, { mp: 45, ch: 1.7, cd: 1.54, brk: 2 }),
    form: 'TITAN BERSERKER', look: ['horns', 'pauldrons'],
    aNormal: CL('titan_axe', 'TITAN AXE', 31, 2, { cd: 0.79 }),
    aCharged: CL('titanic_cleave', 'TITANIC CLEAVE', 40, 3, { ch: 1.4, cd: 0.97, kb: 1, brk: 2, sd: 2 }),
    aMagic: BU('titan_whirlwind', 'TITAN WHIRLWIND', 40, 2, { mp: 30, cd: 1.1 }),
    ult: BU('worldbreaker', 'WORLDBREAKER', 40, 3, { ch: 1.6, cd: 1.58, brk: 2, sd: 2, kb: 1 }) },

  { name: 'PALADIN', speed: 3.7, ai: 'melee', def: { t: 'block', n: 'TOWER SHIELD', cost: 15, noKb: 1 },
    normal: ML('hammer_strike', 'HAMMER STRIKE', 17, 1, { cd: .7 }),
    charged: ML('judgment_hammer', 'JUDGMENT HAMMER', 31, 2, { ch: 1.2, cd: .95, kb: 2, brk: 2 }),
    magic: BU('holy_pulse', 'HOLY PULSE', 21, 2, { mp: 25, cd: 1.2 }),
    cmagic: BU('divine_judgment', 'DIVINE JUDGMENT', 31, 3, { mp: 45, ch: 1.5, cd: 1.5 }),
    form: 'DIVINE SENTINEL', look: ['halo', 'wings'],
    aNormal: ML('holy_hammer', 'HOLY HAMMER', 23, 2, { cd: .7 }),
    aCharged: ML('divine_hammer', 'DIVINE HAMMER', 38, 3, { ch: 1.2, cd: .95, kb: 2, brk: 2 }),
    aMagic: BU('sacred_pulse', 'SACRED PULSE', 29, 3, { mp: 30, cd: 1.2 }),
    ult: BU('heavens_judgment', "HEAVEN'S JUDGMENT", 35, 4, { ch: 1.4, cd: 1.6, heal: 15 }) },

  { name: 'NECROMANCER', speed: 3.8, ai: 'ranged', def: { t: 'armor', n: 'BONE ARMOR', cost: 25 },
    normal: P('bone_dart', 'BONE DART', 9, 6, 16, 'skull', { cd: 0.73 }),
    charged: P('bone_spear', 'BONE SPEAR', 19, 10, 16, 'bolt', { ch: 1.1, cd: 1.01, pierce: 3 }),
    magic: A('raise_skeleton', 'RAISE SKELETON', 'summon', 6, 0, { mp: 25, cd: 1.46, count: 1, life: 7, max: 3 }),
    cmagic: A('army_dead', 'ARMY OF THE DEAD', 'summon', 6, 0, { mp: 45, ch: 1.65, cd: 1.68, count: 3, life: 8, max: 3 }),
    form: 'LORD OF THE DEAD', look: ['crown', 'cloak'],
    aNormal: P('death_bolt', 'DEATH BOLT', 13, 8, 16, 'skull', { cd: 0.73 }),
    aCharged: P('bone_lance', 'BONE LANCE', 25, 12, 16, 'bolt', { ch: 1.1, cd: 1.01, pierce: 6 }),
    aMagic: A('raise_undead', 'RAISE UNDEAD', 'summon', 6, 0, { mp: 30, cd: 1.46, count: 2, life: 7, max: 3 }),
    ult: A('undead_legion', 'UNDEAD LEGION', 'summon', 6, 0, { ch: 1.5, cd: 1.68, count: 5, life: 5, max: 5 }) },

  { name: 'ALCHEMIST', speed: 4.0, ai: 'trap', def: { t: 'evade', n: 'SMOKE ESCAPE', cost: 25 },
    normal: A('acid_flask', 'ACID FLASK', 'throw', 15, 4, { cd: .75, rad: 0 }),
    charged: A('explosive_flask', 'EXPLOSIVE FLASK', 'throw', 30, 5, { ch: 1.15, cd: 1, rad: 1, brk: 2 }),
    magic: A('potion_mine', 'POTION MINE', 'mines', 28, 1, { mp: 20, cd: 1, count: 1, max: 3 }),
    cmagic: A('chain_reaction', 'CHAIN REACTION', 'mines', 36, 1, { mp: 40, ch: 1.45, cd: 1.5, count: 3, max: 3 }),
    form: 'CHAOS ALCHEMIST', look: ['goggles', 'flames'],
    aNormal: A('chaos_flask', 'CHAOS FLASK', 'throw', 21, 5, { cd: .75, rad: 0 }),
    aCharged: A('chaos_bomb', 'CHAOS BOMB', 'throw', 39, 5, { ch: 1.15, cd: 1, rad: 2, brk: 2 }),
    aMagic: A('chaos_mine', 'CHAOS MINE', 'mines', 38, 2, { mp: 25, cd: 1, count: 1, max: 3 }),
    ult: A('chain_catastrophe', 'CHAIN CATASTROPHE', 'chain', 40, 8, { ch: 1.3, cd: 1.5, rad: 1, count: 4, brk: 2 }) },

  { name: 'DRUID', speed: 4.0, ai: 'ranged', def: { t: 'bark', n: 'BARKSKIN', cost: 25, red: .6 },
    normal: P('thorn_shot', 'THORN SHOT', 14, 5, 16, 'thorn', { cd: 0.56 }),
    charged: P('bramble_spear', 'BRAMBLE SPEAR', 28, 8, 16, 'thorn', { ch: 1.05, cd: 0.79, pierce: 3, st: { chill: 1 }, big: 1 }),
    magic: FD('entangle', 'ENTANGLING ROOTS', 18, 1, { mp: 20, cd: 1.02, place: 5, dur: 1, st: { root: 1 } }),
    cmagic: FD('wild_growth', 'WILD GROWTH', 33, 2, { mp: 40, ch: 1.4, cd: 1.3, place: 5, st: { chill: .8 } }),
    form: 'ANCIENT GUARDIAN', look: ['antlers', 'pauldrons'],
    aNormal: P('ancient_thorn', 'ANCIENT THORN', 20, 7, 16, 'thorn', { cd: 0.56, big: 1 }),
    aCharged: P('ancient_spear', 'ANCIENT SPEAR', 38, 10, 16, 'thorn', { ch: 1.05, cd: 0.79, pierce: 4, st: { chill: 1.5 }, big: 1 }),
    aMagic: FD('ancient_roots', 'ANCIENT ROOTS', 28, 2, { mp: 25, cd: 1.02, place: 5, dur: 1.5, st: { root: 1 } }),
    ult: FD('natures_wrath', "NATURE'S WRATH", 40, 3, { ch: 1.3, cd: 1.3, st: { root: 1, chill: 2 } }) },

  { name: 'PIRATE', speed: 4.1, ai: 'melee', def: { t: 'block', n: 'CUTLASS PARRY', cost: 20 },
    normal: ML('cutlass', 'CUTLASS SLASH', 14, 1, { cd: .5 }),
    charged: DS('boarding_strike', 'BOARDING STRIKE', 24, 2, { ch: 1, cd: .8 }),
    magic: P('cannon_shot', 'CANNON SHOT', 25, 9, 10, 'cannon', { mp: 25, cd: 1.4, kb: 1, brk: 2 }),
    cmagic: P('broadside', 'BROADSIDE', 32, 12, 10, 'cannon', { mp: 45, ch: 1.6, cd: 1.6, lanes: 3, brk: 2 }),
    form: 'PHANTOM CAPTAIN', look: ['hat', 'echo'],
    aNormal: CL('spectral_cutlass', 'SPECTRAL CUTLASS', 19, 2, { cd: .5 }),
    aCharged: DS('ghost_boarding', 'GHOST BOARDING', 32, 3, { ch: 1, cd: .8 }),
    aMagic: P('spectral_cannon', 'SPECTRAL CANNON', 32, 12, 10, 'cannon', { mp: 30, cd: 1.4, kb: 1, brk: 2 }),
    ult: P('ghost_armada', 'GHOST ARMADA', 36, 14, 10, 'cannon', { ch: 1.5, cd: 1.7, lanes: 3, waves: 2, brk: 2, pierce: 9 }) },

  { name: 'FROSTGUARD', speed: 3.8, ai: 'ranged', def: { t: 'armor', n: 'ICE ARMOR', cost: 25 },
    normal: P('ice_shard', 'ICE SHARD', 14, 6, 13, 'ice', { cd: 0.64 }),
    charged: P('glacial_spear', 'GLACIAL SPEAR', 30, 9, 16, 'ice', { ch: 1.2, cd: 0.87, pierce: 3, st: { chill: 1.5 }, big: 1 }),
    magic: P('freeze_bolt', 'FREEZE BOLT', 21, 7, 13, 'ice', { mp: 20, cd: 1.1, st: { freeze: .6 }, big: 1 }),
    cmagic: FD('blizzard', 'BLIZZARD', 35, 3, { mp: 45, ch: 1.55, cd: 1.38, st: { chill: 1 } }),
    form: 'FROZEN TITAN', look: ['horns', 'runes'],
    aNormal: P('frost_lance', 'FROST LANCE', 20, 8, 13, 'ice', { cd: 0.64 }),
    aCharged: P('glacial_lance', 'GLACIAL LANCE', 40, 12, 16, 'ice', { ch: 1.2, cd: 0.87, pierce: 6, st: { chill: 1.5 }, big: 1 }),
    aMagic: P('deep_freeze', 'DEEP FREEZE', 29, 10, 16, 'ice', { mp: 25, cd: 1.1, st: { freeze: 1 }, big: 1 }),
    ult: BU('absolute_zero', 'ABSOLUTE ZERO', 40, 4, { ch: 1.4, cd: 1.47, st: { freeze: 1 } }) },

  { name: 'PYROMANCER', speed: 4.0, ai: 'ranged', def: { t: 'block', n: 'FLAME SHIELD', cost: 25 },
    normal: P('ember', 'EMBER', 12, 6, 12, 'ball', { cd: .65, fire: 1 }),
    charged: P('greater_ember', 'GREATER EMBER', 26, 8, 12, 'ball', { ch: 1.15, cd: .95, rad: 1, fire: 1, big: 1 }),
    magic: P('fireball', 'FIREBALL', 24, 7, 12, 'ball', { mp: 20, cd: 1.2, rad: 1, fire: 1, big: 1 }),
    cmagic: BM('inferno_cross', 'INFERNO CROSS', 28, 7, { mp: 45, ch: 1.5, cd: 1.5, dirs: 4, fire: 1, burnTiles: 2, burnD: 6 }),
    form: 'PHOENIX LORD', look: ['flames', 'wings'],
    aNormal: P('phoenix_ember', 'PHOENIX EMBER', 17, 8, 12, 'ball', { cd: .65, fire: 1 }),
    aCharged: P('phoenix_burst', 'PHOENIX BURST', 33, 8, 12, 'ball', { ch: 1.15, cd: .95, rad: 2, fire: 1, big: 1 }),
    aMagic: P('phoenix_fireball', 'PHOENIX FIREBALL', 32, 10, 12, 'ball', { mp: 25, cd: 1.2, rad: 1, fire: 1, big: 1 }),
    ult: BM('phoenix_inferno', 'PHOENIX INFERNO', 32, 10, { ch: 1.4, cd: 1.6, dirs: 4, fire: 1, burnTiles: 3, burnD: 6 }) },

  { name: 'ASSASSIN', speed: 4.4, ai: 'melee', def: { t: 'evade', n: 'SHADOW STEP', cost: 20, side: 1 },
    normal: ML('twin_blade', 'TWIN BLADE STRIKE', 9, 1, { cd: 0.34 }),
    charged: DS('shadow_lunge', 'SHADOW LUNGE', 21, 3, { ch: .8, cd: 0.78 }),
    magic: DS('phantom_strike', 'PHANTOM STRIKE', 21, 4, { mp: 20, cd: 1.23 }),
    cmagic: DS('death_mark', 'DEATH MARK', 31, 6, { mp: 40, ch: 1.2, cd: 1.57 }),
    form: 'SHADOW REAPER', look: ['hood', 'cloak'],
    aNormal: ML('reaper_blades', 'REAPER BLADES', 13, 1, { cd: 0.34 }),
    aCharged: DS('reaper_lunge', 'REAPER LUNGE', 28, 4, { ch: .8, cd: 0.78 }),
    aMagic: DS('shadow_hunt', 'SHADOW HUNT', 28, 6, { mp: 25, cd: 1.23 }),
    ult: DS('shadow_execution', 'SHADOW EXECUTION', 36, 8, { ch: 1, cd: 1.57 }) },

  { name: 'DWARF', speed: 3.6, ai: 'melee', def: { t: 'brace', n: 'IRON BRACE', cost: 20, red: .85, noKb: 1 },
    normal: ML('hammer_bash', 'HAMMER BASH', 18, 1, { cd: .85, brk: 2 }),
    charged: ML('stonebreaker', 'STONEBREAKER', 33, 2, { ch: 1.4, cd: 1.15, brk: 2, sd: 2 }),
    magic: P('ground_tremor', 'GROUND TREMOR', 26, 5, 10, 'quake', { mp: 25, cd: 1.35, pierce: 9, brk: 2 }),
    cmagic: BU('earthquake', 'EARTHQUAKE', 36, 3, { mp: 45, ch: 1.75, cd: 1.75, brk: 2 }),
    form: 'RUNIC COLOSSUS', look: ['pauldrons', 'runes'],
    aNormal: ML('runic_hammer', 'RUNIC HAMMER', 24, 2, { cd: .85, brk: 2 }),
    aCharged: ML('colossal_strike', 'COLOSSAL STRIKE', 38, 3, { ch: 1.4, cd: 1.15, brk: 2, sd: 2 }),
    aMagic: P('runic_tremor', 'RUNIC TREMOR', 34, 8, 10, 'quake', { mp: 30, cd: 1.35, pierce: 9, brk: 2 }),
    ult: BU('mountainfall', 'MOUNTAINFALL', 38, 4, { ch: 1.7, cd: 1.8, brk: 2, sd: 2 }) },

  { name: 'SORCERESS', speed: 4.1, ai: 'ranged', def: { t: 'mirror', n: 'MIRROR WARD', cost: 25 },
    normal: P('energy_orb', 'ENERGY ORB', 14, 7, 14, 'ball', { cd: .6 }),
    charged: P('greater_orb', 'GREATER ORB', 27, 10, 14, 'ball', { ch: 1.1, cd: .9, big: 1 }),
    magic: P('curse_bolt', 'CURSE BOLT', 20, 8, 14, 'skull', { mp: 20, cd: 1, st: { curse: 1.5 } }),
    cmagic: FD('arcane_storm', 'ARCANE STORM', 35, 2, { mp: 40, ch: 1.45, cd: 1.4, place: 5 }),
    form: 'ASTRAL EMPRESS', look: ['crown', 'halo'],
    aNormal: P('astral_orb', 'ASTRAL ORB', 19, 9, 14, 'ball', { cd: .6, home: 2.5 }),
    aCharged: P('astral_comet', 'ASTRAL COMET', 37, 12, 14, 'ball', { ch: 1.1, cd: .9, big: 1, rad: 1 }),
    aMagic: P('astral_curse', 'ASTRAL CURSE', 28, 10, 14, 'skull', { mp: 25, cd: 1, st: { curse: 2 } }),
    ult: FD('celestial_storm', 'CELESTIAL STORM', 40, 4, { ch: 1.3, cd: 1.5, dur: 4 }) },

  { name: 'DARK KNIGHT', speed: 3.9, ai: 'melee', def: { t: 'block', n: 'DARK SHIELD', cost: 20 },
    normal: ML('dark_blade', 'DARK BLADE', 18, 1, { cd: .75 }),
    charged: CL('cursed_cleave', 'CURSED CLEAVE', 31, 2, { ch: 1.3, cd: 1, brk: 2 }),
    magic: P('shadow_wave', 'SHADOW WAVE', 25, 7, 14, 'wave', { mp: 25, cd: 1.25, pierce: 9 }),
    cmagic: BU('soul_reaper', 'SOUL REAPER', 35, 2, { mp: 45, ch: 1.55, cd: 1.6, drain: 10 }),
    form: 'DREAD EMPEROR', look: ['horns', 'cloak'],
    aNormal: CL('emperors_blade', "EMPEROR'S BLADE", 23, 2, { cd: .75 }),
    aCharged: CL('dread_cleave', 'DREAD CLEAVE', 39, 3, { ch: 1.3, cd: 1, brk: 2 }),
    aMagic: P('dread_wave', 'DREAD WAVE', 33, 10, 14, 'wave', { mp: 30, cd: 1.25, pierce: 9 }),
    ult: BU('soul_devourer', 'SOUL DEVOURER', 39, 3, { ch: 1.4, cd: 1.6, drain: 20 }) }
];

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
  wand: { uses: 12, ab: P('eq_wand', 'ENCHANTED WAND', 13, 7, 14, 'ball', { cd: .5, home: 2.5 }) }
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
      if (a.d > CFG.directCap) err(slot + ' over damage cap');
      const cat = SLOTCAT[slot];
      if ((cat === 'normal' || cat === 'charged' || cat === 'ult') && a.mp) err(slot + ' must cost no mana');
      if (cat === 'magic' && !(a.mp > 0)) err(slot + ' needs a mana cost');
      if ((slot === 'charged' || slot === 'cmagic' || slot === 'aCharged' || slot === 'ult') && !(a.ch > 0)) err(slot + ' charge time');
      if (a.g === 'proj' && !(a.spd > 0)) err(slot + ' speed');
    }
  });
  return bad;
}
const KIT_ERRORS = validateKits(KITS);
if (KIT_ERRORS.length) throw new Error('Ability registry invalid: ' + KIT_ERRORS.join('; '));
for (const k of KITS) for (const slot in SLOTCAT) { k[slot].cat = SLOTCAT[slot]; k[slot].slot = slot; }
for (const id in EQUIP) { EQUIP[id].ab.cat = 'normal'; EQUIP[id].ab.slot = 'equip'; EQUIP[id].ab.wid = id; }

// ---------- class cards: same resources for everyone, differences come from the kits ----------
CLASSES.forEach((c, i) => {
  const k = KITS[i];
  c.speed = k.speed / 4; c.shield = CFG.guard; c.regen = CFG.manaRegen;
  delete c.ammo; delete c.coldRes; delete c.fireRes; delete c.blastRes; delete c.backstab; delete c.elite; delete c.brkB; delete c.slowDecay; delete c.buffMul;
  if (i === 3) c.chest = .64;
  c.adv = k.form + ' / ' + k.def.n;
});
