'use strict';
// ===== The Endless Expedition: campaign data (Fellowship, skills, equipment, gold, history). No drawing here. =====
const FNAMES = ['THE CRIMSON BROTHERHOOD', 'THE LANTERN COMPANY', 'THE IRON OATH', 'THE MOONLIT PACT', 'THE LAST VANGUARD', 'THE GOLDEN COMPASS', 'THE WARDENS OF DUSK', 'THE FREE BLADES'];
// one skill branch per warrior (5 ranks, 1 skill point each). Each rank adds the next effect in its list.
const BRANCH = ['SWORDSMANSHIP', 'ARCHERY', 'LIGHTNING', 'DAGGERS', 'BERSERKER', 'JUDGMENT', 'SUMMONING', 'EXPLOSIVES', 'NATURE', 'CUTLASS', 'ICE MAGIC', 'FIREBALLS', 'PRECISION', 'SMITHING', 'ENCHANTMENT', 'CURSED BLADE'];
const SKILLFX = [
  [{ guard: 25 }, { dmg: .1 }, { hp: 20 }, { dmg: .1 }, { dr: .1 }], [{ speed: .05 }, { dmg: .1 }, { uses: 6 }, { dmg: .1 }, { speed: .05 }],
  [{ regen: 1.5 }, { dmg: .1 }, { regen: 1.5 }, { dmg: .1 }, { aw: 4 }], [{ speed: .05 }, { chest: .3 }, { dmg: .1 }, { life: 4 }, { dmg: .15 }],
  [{ hp: 20 }, { dmg: .1 }, { life: 4 }, { dmg: .15 }, { aw: 4 }], [{ hp: 20 }, { guard: 25 }, { dmg: .1 }, { life: 4 }, { dr: .12 }],
  [{ regen: 1.5 }, { life: 4 }, { dmg: .1 }, { regen: 1.5 }, { aw: 5 }], [{ uses: 6 }, { dmg: .1 }, { regen: 1 }, { dmg: .15 }, { dr: .1 }],
  [{ regen: 1.5 }, { hp: 20 }, { life: 4 }, { dr: .1 }, { aw: 4 }], [{ dmg: .1 }, { chest: .3 }, { speed: .05 }, { dmg: .1 }, { life: 5 }],
  [{ regen: 1.5 }, { dr: .08 }, { dmg: .1 }, { guard: 25 }, { dmg: .15 }], [{ dmg: .1 }, { regen: 1.5 }, { dmg: .1 }, { uses: 6 }, { dmg: .15 }],
  [{ speed: .05 }, { dmg: .15 }, { speed: .05 }, { life: 4 }, { dmg: .15 }], [{ guard: 25 }, { hp: 20 }, { dr: .1 }, { dmg: .1 }, { dmg: .15 }],
  [{ regen: 1.5 }, { dmg: .1 }, { regen: 1.5 }, { uses: 6 }, { aw: 5 }], [{ dmg: .1 }, { life: 5 }, { hp: 20 }, { dmg: .1 }, { life: 5 }]
];
const FXR = v => Math.round(v * 10) / 10, FXP = v => FXR(v * 100) + '%';
const FXNAME = { dmg: v => '+' + FXP(v) + ' DAMAGE', dr: v => FXP(v) + ' LESS HARM', hp: v => v % 20 ? (v > 0 ? '+' : '') + v + ' HEALTH' : '+' + v / 20 + (v > 20 ? ' HEARTS' : ' HEART'), regen: v => '+' + FXR(v) + ' MANA A SECOND', speed: v => '+' + FXP(v) + ' SPEED', guard: v => '+' + v + ' GUARD', aw: v => '+' + FXR(v) + 'S AWAKENING', life: v => 'KILLS HEAL ' + FXR(v), env: v => FXP(v) + ' LESS HARM FROM TRAPS AND FIRE', res: v => FXP(v) + ' SHORTER ICE, ROOTS AND POISON', chest: v => 'FASTER CHESTS', uses: v => '+' + v + ' PICKUP USES' };
const fxText = fx => Object.entries(fx).map(([k, v]) => FXNAME[k](v)).join(', ');
// equipment: three slots. tier I..VI (common .. mystic)
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const GEAR = [];
const gear = (id, name, slot, tier, price, fx) => GEAR.push({ id, name, slot, tier, price, fx });
gear('w1', 'IRON EDGE', 'weapon', 1, 120, { dmg: .06 }); gear('w2', 'REINFORCED EDGE', 'weapon', 2, 300, { dmg: .12 }); gear('w3', "GUARDIAN'S BANE", 'weapon', 3, 650, { dmg: .18 });
gear('w4', 'BLOODDRINKER', 'weapon', 4, 1200, { dmg: .18, life: 6 }); gear('w5', 'CURSED SWORD', 'weapon', 4, 900, { dmg: .4, hp: -20 }); gear('w6', 'DAWNBRINGER', 'weapon', 6, 3000, { dmg: .35, life: 6 });
gear('a1', 'LEATHER COAT', 'armor', 1, 120, { dr: .05 }); gear('a2', 'CHAIN MAIL', 'armor', 2, 320, { dr: .1 }); gear('a3', 'KNIGHT PLATE', 'armor', 3, 700, { dr: .15, guard: 20 });
gear('a4', 'SWIFT BOOTS PLATE', 'armor', 4, 1100, { dr: .1, speed: .1 }); gear('a5', 'CELESTIAL PLATE', 'armor', 5, 2400, { dr: .22, hp: 20 });
gear('m1', 'MANA BEAD', 'amulet', 1, 150, { regen: 1.5 }); gear('m2', 'HEART CHARM', 'amulet', 2, 340, { hp: 20 }); gear('m3', 'THIEF RING', 'amulet', 2, 340, { chest: .35 });
gear('m4', 'MOON AMULET', 'amulet', 3, 700, { aw: 3, regen: 1 }); gear('m5', 'QUIVER STONE', 'amulet', 3, 600, { uses: 10 }); gear('m6', 'MYSTIC EYE', 'amulet', 5, 2200, { aw: 5, dmg: .1 });
// once found in the large Haunted Crypt (taken out in 8.6): kept so that saves which hold them still work
const realmGear = (id, name, slot, tier, fx) => GEAR.push({ id, name, slot, tier, price: 0, fx, realm: 3 });
realmGear('c1', 'GRAVEWARDEN BLADE', 'weapon', 4, { dmg: .22, guard: 25 }); realmGear('c2', 'REAPERS EDGE', 'weapon', 5, { dmg: .3, life: 5 }); realmGear('c3', 'BONE MAIL', 'armor', 4, { dr: .18, regen: 1 });
realmGear('c4', 'SHROUD OF THE PALE', 'armor', 5, { dr: .16, speed: .12 }); realmGear('c5', 'CORPSE CANDLE', 'amulet', 4, { life: 5, regen: 2 }); realmGear('c6', 'MOURNERS RING', 'amulet', 5, { dmg: .12, aw: 4, hp: 20 });
// one personal quest per warrior, rewarding a legendary of their own
const GOALS = [
  ['KNIGHT', 'HOLD THE LINE: CLEAR 8 STAGES', 'stages', 8, "THE OATHKEEPER", 'weapon', { dmg: .25, guard: 40 }], ['RANGER', 'THE LONG HUNT: 60 KILLS', 'kills', 60, 'WINDSONG BOW', 'weapon', { dmg: .25, uses: 10 }],
  ['WIZARD', 'LOST PAGES: CLEAR 8 STAGES', 'stages', 8, 'THE SPELLBOOK', 'amulet', { regen: 4, dmg: .1 }], ['ROGUE', 'THE BIG SCORE: EARN 800 GOLD', 'gold', 800, 'SHADOW CLOAK', 'armor', { speed: .12, dr: .15 }],
  ['BARBARIAN', 'BLOOD DEBT: 80 KILLS', 'kills', 80, 'WORLDSPLITTER', 'weapon', { dmg: .4 }], ['PALADIN', 'FALLEN GUARDIANS: DEFEAT 2 BOSSES', 'bosses', 2, 'AEGIS OF DAWN', 'armor', { dr: .25, hp: 20 }],
  ['NECROMANCER', 'SOULS OF KINGS: 80 KILLS', 'kills', 80, 'SOUL LANTERN', 'amulet', { life: 8, aw: 3 }], ['ALCHEMIST', 'THE GREAT WORK: EARN 600 GOLD', 'gold', 600, "PHILOSOPHER'S STONE", 'amulet', { regen: 3, hp: 20 }],
  ['DRUID', 'THE OLD GROVE: CLEAR 8 STAGES', 'stages', 8, 'LIVING BARK', 'armor', { dr: .2, life: 5 }], ['PIRATE', 'SUNKEN FLEET: EARN 900 GOLD', 'gold', 900, "CAPTAIN'S CUTLASS", 'weapon', { dmg: .25, chest: .4 }],
  ['FROSTGUARD', 'THE LONG WINTER: DEFEAT 2 BOSSES', 'bosses', 2, 'GLACIER HEART', 'armor', { dr: .22, regen: 2 }], ['PYROMANCER', 'THE FIRST FLAME: 70 KILLS', 'kills', 70, 'PHOENIX FEATHER', 'amulet', { dmg: .2, hp: 20 }],
  ['ASSASSIN', 'THREE MARKS: DEFEAT 3 BOSSES', 'bosses', 3, 'NIGHTFANG', 'weapon', { dmg: .35, speed: .08 }], ['DWARF', 'THE MYSTIC FORGE: EARN 700 GOLD', 'gold', 700, 'FORGEPLATE', 'armor', { dr: .25, guard: 40 }],
  ['SORCERESS', 'THE BROKEN SPELL: CLEAR 10 STAGES', 'stages', 10, 'STAR CIRCLET', 'amulet', { aw: 5, regen: 2 }], ['DARK KNIGHT', 'THE CURSE: DEFEAT 2 BOSSES', 'bosses', 2, 'CURSEBREAKER', 'weapon', { dmg: .3, life: 8 }]
];
GOALS.forEach((g, i) => GEAR.push({ id: 'L' + i, name: g[4], slot: g[5], tier: 6, price: 0, fx: g[6], only: i }));
const OLDGEAR = new Map(GEAR.map(g => [g.id, g])), gearById = id => OLDGEAR.get(id) || Equip.read(id);

const Fellow = {
  member: () => ({ level: 1, xp: 0, sp: 0, rank: 0, gear: {}, kills: 0, bosses: 0, stages: 0, gold: 0, goal: 0 }),
  create(p, name, comps) {
    p.fw = { name, comps: comps.slice(), roster: {}, recruited: [], exp: 1, run: null, bank: p.gold || 0, inv: [], hall: [], total: { score: 0, kills: 0, best: 0, done: 0, legend: 0 } };
    const hero = Object.assign(Fellow.member(), { level: p.level, xp: p.xp, sp: p.sp });
    p.fw.roster[p.cls] = hero; for (const c of comps) Fellow.entry(p, c);
    SaveManager.save(); return p.fw;
  },
  entry(p, cls) { return p.fw.roster[cls] || (p.fw.roster[cls] = Fellow.member()); },
  party: p => [p.cls, ...(p.fw.run ? p.fw.run.comps : p.fw.comps)],
  // every bonus a warrior carries into a stage
  bonus(p, cls, slot, item) {   // with slot and item: as if that were worn there
    const m = Fellow.entry(p, cls), out = Mods.blank();
    const add = fx => { for (const k in fx) out[k] += fx[k]; };
    if (Legends.has(cls)) Legends.bonus(m, cls, out); else for (let i = 0; i < m.rank; i++) add(SKILLFX[cls][i]);   // three branches, or the single one of before
    return Mods.limit(Equip.lasting(Equip.worn(m, slot, item), out));
  },
  maxhp(p, cls) { return Math.max(60, Math.min(200, Experience.maxhp(Fellow.entry(p, cls).level) * 10) + Fellow.bonus(p, cls).hp); },
  train(p, cls) { const m = Fellow.entry(p, cls); if (Legends.has(cls) || m.rank >= 5 || m.sp < 1) return false; m.sp--; m.rank++; SaveManager.save(); return true; },
  buy(p, id) { const g = gearById(id), F = p.fw; if (!g || F.run || F.bank < g.price || !Fellow.stock(p).some(o => o.id === id)) return false; F.bank -= g.price; F.inv.push(id); if (g.tier >= 5) F.total.legend++; SaveManager.save(); return true; },
  // potions were sold in 9.59 to 9.61 and then taken out of the game: what was never drunk is paid back, once
  refundPotions(p) {
    const F = p.fw; if (!F.potions && !F.flasks) return 0;
    const paid = { heal: 60, mana: 50, purge: 60, swift: 80, stone: 110, phoenix: 320 }; let gold = 0;
    for (const id in F.potions || {}) gold += (paid[id] || 0) * Math.max(0, Math.min(5, F.potions[id] | 0));
    F.bank += gold; p.gold = F.bank; delete F.potions; delete F.flasks; SaveManager.save(); return gold;
  },
  sell(p, i) { const F = p.fw, g = gearById(F.inv[i]); if (!g || (F.locks || []).includes(F.inv[i])) return; F.bank += Fellow.value(g); F.inv.splice(i, 1); SaveManager.save(); },
  // move an item from the vault onto a warrior; whatever was in that slot goes back
  equip(p, cls, i) { const F = p.fw, g = gearById(F.inv[i]), m = Fellow.entry(p, cls); if (!g || !Fellow.fits(g, cls)) return false; F.inv.splice(i, 1); if (m.gear[g.slot]) F.inv.push(m.gear[g.slot]);
    const cursed = id => !!id && CURSED.some(u => u.id === String(id).split('.')[1]); if (cursed(g.id)) for (const s in m.gear) if (s !== g.slot && cursed(m.gear[s])) { F.inv.push(m.gear[s]); delete m.gear[s]; }   // one curse at a time
    m.gear[g.slot] = g.id; SaveManager.save(); return true; },
  value: g => Math.floor((g.price || 1000) / (g.fresh ? 4 : 3)),
  fits: (g, cls) => !!g && (g.only === undefined || g.only === cls),
  unequip(p, cls, slot) { const m = Fellow.entry(p, cls); if (m.gear[slot]) { p.fw.inv.push(m.gear[slot]); delete m.gear[slot]; SaveManager.save(); } },
  // what the merchant has on the shelf changes with every expedition
  stock(p) {
    const F = p.fw, key = F.exp + ':' + p.cls + ':' + Fellow.party(p).join('-'); if (Fellow.shelf && Fellow.shelf.key === key && Fellow.shelf.F === F) return Fellow.shelf.list;
    const r = new RNG(1009 * (F.exp + 1) + p.cls), lv = Equip.level(p), most = F.exp >= 5 ? 3 : F.exp >= 2 ? 2 : 1, list = []; for (let i = 0; i < 8; i++) list.push(gearById(Equip.find(r, lv, F.exp, { least: i > 5 ? 1 : 0, most })));
    // and never fewer than two for any place, so that looking for a helmet finds helmets
    // (relics begin at rare, so the first expedition's shelf has none: they are found)
    for (const slot of SLOTS) { const least = slot === 'relic' ? 2 : 0; if (most < least) continue; for (let tries = 0; tries < 400 && list.filter(g => g.slot === slot).length < 2; tries++) { const g = gearById(Equip.find(r, lv, F.exp, { most, least })); if (g.slot === slot) list.push(g); } }
    list.sort((a, b) => a.price - b.price); Fellow.shelf = { key, F, list }; return list;
  },
  // found on the way. big: from a boss or a rich chest, never common
  loot(p, big) { return Equip.find({ next: Math.random, int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick: L => L[Math.floor(Math.random() * L.length)] }, Equip.level(p), p.fw.exp + (big ? 3 : 0), { least: big ? 1 : 0, party: Fellow.party(p) }); }
};
