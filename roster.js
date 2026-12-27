'use strict';
// ===== Roster expansion: 12 more warriors (gear sprites), 9 new weapons + icons, 3 new power-ups =====
Object.assign(WEAPONS, {
  cutlass: { name: 'CUTLASS', cd: .3, dmg: 1, brk: 1 },
  twin: { name: 'TWIN DAGGERS', cd: .18, dmg: 1, brk: 1 },
  hammer: { name: 'WAR HAMMER', cd: .62, dmg: 2, brk: 2 },
  pick: { name: 'MINING HAMMER', cd: .62, dmg: 2, brk: 3 },
  darksword: { name: 'CURSED BLADE', cd: .4, dmg: 2, brk: 1 },
  flask: { name: 'ALCHEMY FLASK', cd: 1.0, mana: 22, range: 3, brk: 1 },
  bone: { name: 'BONE STAFF', cd: .8, dmg: 1, mana: 18, spd: 115, range: 7, brk: 1 },
  thorn: { name: 'THORN STAFF', cd: .7, dmg: 1, mana: 20, spd: 150, range: 6, brk: 1 },
  wand: { name: 'ENCHANTED WAND', cd: .5, dmg: 1, mana: 14, spd: 160, range: 7, brk: 1 },
  sunsteel: { name: 'SUNSTEEL SWORD', cd: .34, dmg: 1, brk: 1 },
  moonthorn: { name: 'MOONTHORN BOW', cd: .42, dmg: 1, spd: 175, range: 9, brk: 1 }
});
// now and then a chest holds one of the Legendary finds instead. Never in Survival, a hunt or the training room
const RELIC = { chance: .1, ids: ['sunsteel', 'moonthorn'] };
// the rest of the rare arms: [the common weapon it grows from, name, uses, what its charged blow gains]
const RARE_ARMS = {
  silvershard: ['dagger', 'SILVERSHARD', 10, { kb: 1 }], thundermaul: ['axe', 'THUNDERMAUL AXE', 6, { st: { stun: .4 } }], siegebolt: ['crossbow', 'SIEGEBOLT', 4, { pierce: 4 }],
  forkheaven: ['lightning', 'FORK OF HEAVEN', 4, { st: { stun: .3 } }], cinderbrand: ['fire', 'CINDERBRAND STAFF', 4, { burnTiles: 2.5 }], glacier: ['ice', 'GLACIER ROD', 6, { lanes: 3 }],
  voidpearl: ['orb', 'VOID PEARL', 3, { rad: 3 }], saltfang: ['cutlass', 'SALTFANG', 8, { g: 'cleave' }], silktwins: ['twin', 'SILKEN TWINS', 10, { g: 'cleave' }],
  gravesong: ['hammer', 'GRAVESONG HAMMER', 6, { st: { stun: .6 } }], deepore: ['pick', 'DEEPORE PICK', 7, { sd: 3 }], bloodglass: ['darksword', 'BLOODGLASS BLADE', 6, { g: 'cleave' }],
  phial: ['flask', 'PHARAOHS PHIAL', 5, { rad: 2 }], ivory: ['bone', 'IVORY CROOK', 6, { pierce: 3 }], mirebloom: ['thorn', 'MIREBLOOM STAFF', 6, { st: { root: .5 } }],
  prism: ['wand', 'CARNIVAL PRISM', 7, { lanes: 3 }]
};
for (const [id, [base, name]] of Object.entries(RARE_ARMS)) { WEAPONS[id] = Object.assign({}, WEAPONS[base], { name }); RELIC.ids.push(id); }
const relicPick = w => !Maximum.survival() && !G.hunt && !G.lab && mrand.chance(RELIC.chance) ? mrand.pick(RELIC.ids) : w;
WPICKS.push('cutlass', 'twin', 'hammer', 'pick', 'darksword', 'flask', 'bone', 'thorn', 'wand');

const NEWCLASS = [
  { name: 'BARBARIAN', start: ['axe'], hint: 'STRENGTH', adv: 'SMASHES CRACKED WALLS', brkB: 1, shield: 110 },
  { name: 'PALADIN', start: ['hammer'], hint: 'PROTECTION', adv: 'UNDEAD SLAYER + SHIELD', shield: 140, undead: 1 },
  { name: 'NECROMANCER', start: ['bone'], hint: 'DARK MAGIC', adv: 'SOUL MANA ON KILLS', regen: 5, soul: 15 },
  { name: 'ALCHEMIST', start: ['flask'], hint: 'TRAPS', adv: 'LONGER POWER-UPS', buffMul: 1.4, regen: 5 },
  { name: 'DRUID', start: ['thorn'], hint: 'NATURE', adv: 'SLOWS WEAR OFF FAST', slowDecay: 1.5, regen: 5 },
  { name: 'PIRATE', start: ['cutlass'], hint: 'TREASURE', adv: 'LOOT COMPASS + GOLD', goldB: 5, chest: .65, compass: 1, speed: 1.04 },
  { name: 'FROSTGUARD', start: ['ice'], hint: 'ICE MAGIC', adv: 'FROST RESIST', coldRes: .45, shield: 115 },
  { name: 'PYROMANCER', start: ['fire'], hint: 'FIRE MAGIC', adv: 'FIRE RESIST', fireRes: .6, regen: 5 },
  { name: 'ASSASSIN', start: ['twin'], hint: 'STEALTH', adv: 'BACKSTAB +1 DAMAGE', speed: 1.15, backstab: 1 },
  { name: 'DWARF', start: ['pick'], hint: 'DESTRUCTION', adv: 'BLAST PROOF + DIGS', shield: 140, blastRes: 1, speed: .93 },
  { name: 'SORCERESS', start: ['wand'], hint: 'ENCHANTMENT', adv: 'LONGER BLESSINGS', buffMul: 1.35, regen: 6 },
  { name: 'DARK KNIGHT', start: ['darksword'], hint: 'DARKNESS', adv: 'ELITE SLAYER', elite: 1, shield: 120 }
];
NEWCLASS.forEach((c, i) => { c.ready = 1; CLASSES[4 + i] = c; });
COSTUMES.push(['HIGHLAND WARRIOR', 'VIKING RAIDER', 'GLADIATOR', 'BEAST SLAYER'], ['HOLY GUARDIAN', 'TEMPLE CHAMPION', 'ANGELIC SENTINEL', 'FALLEN PALADIN'],
  ['GRAVEKEEPER', 'PLAGUE DOCTOR', 'LICH KING', 'GRIM REAPER'], ['APPRENTICE ALCHEMIST', 'ROYAL CHEMIST', 'MAD SCIENTIST', 'PLAGUE BREWER'],
  ['FOREST GUARDIAN', 'ELDER DRUID', 'MUSHROOM KEEPER', 'SPIRIT OF THE WILD'], ['PIRATE CAPTAIN', 'BUCCANEER', 'GHOST PIRATE', 'ROYAL PRIVATEER'],
  ['FROST KNIGHT', 'NORTHERN GUARDIAN', 'ICE MONARCH', 'FROZEN REVENANT'], ['FLAME KEEPER', 'VOLCANIC MAGE', 'PHOENIX PRIEST', 'INFERNAL WARLOCK'],
  ['SHADOW ASSASSIN', 'DESERT ASSASSIN', 'NIGHTBLADE', 'PHANTOM'], ['IRON MINER', 'MOUNTAIN KING', 'MASTER BLACKSMITH', 'RUNIC GUARDIAN'],
  ['ENCHANTRESS', 'WOODLAND WITCH', 'MOON PRIESTESS', 'DARK ORACLE'], ['BLACK KNIGHT', 'DEATH KNIGHT', 'DEMON LORD', 'VOID EMPEROR']);

// ---------- warrior gear (drawn over the shared body; d: 0 back, 1 side (faces right), 2 front) ----------
function drawGear(g, d, cls) {
  const F = d === 2, S = d === 1, B = d === 0;
  switch (cls) {
    case 4: // barbarian: horned helm, fur shoulders, belt
      g.r(1, 4, 2, 8, 2);
      if (S) { g.r(2, 7, 0, 2, 3); g.p(2, 9, 0); } else { g.r(2, 3, 1, 2, 3); g.r(2, 11, 1, 2, 3); g.p(2, 2, 0); g.p(2, 13, 0); }
      if (F) g.r(1, 6, 7, 4, 3); if (S) g.r(1, 8, 7, 2, 3);
      if (S) g.r(2, 6, 7, 4, 2); else { g.r(2, 2, 7, 3, 2); g.r(2, 11, 7, 3, 2); }
      g.r(0, 4, 11, 8, 1); break;
    case 5: // paladin: halo, visored helm, cross
      g.r(2, 4, 2, 8, 4); g.r(1, 4, 2, 8, 1); g.r(2, 4, 0, 8, 1); g.p(2, 3, 1); g.p(2, 12, 1);
      if (F) g.r(0, 5, 4, 6, 1); if (S) g.r(0, 8, 4, 3, 1);
      if (!B) { g.r(2, 7, 8, 2, 4); g.r(2, 5, 9, 6, 1); }
      if (!S) { g.r(2, 2, 7, 3, 2); g.r(2, 11, 7, 3, 2); } break;
    case 6: // necromancer: hood, skull face, ribs
      g.r(1, 4, 1, 8, 2); g.r(1, 6, 0, 4, 1);
      if (B) g.r(1, 4, 1, 8, 7); else if (S) { g.r(1, 4, 1, 3, 7); } else { g.r(1, 4, 3, 1, 5); g.r(1, 11, 3, 1, 5); }
      if (F) { g.r(0, 6, 4, 2, 2); g.r(0, 9, 4, 2, 2); g.p(0, 8, 6); g.r(0, 6, 7, 4, 1); g.r(2, 6, 9, 4, 1); g.r(2, 6, 11, 4, 1); }
      if (S) { g.r(0, 9, 4, 2, 2); g.r(0, 8, 7, 3, 1); } break;
    case 7: // alchemist: frizzy hair, goggles, apron, bottle
      g.r(1, 4, 1, 8, 3); g.p(1, 3, 2); g.p(1, 12, 2); g.p(1, 5, 0); g.p(1, 9, 0);
      if (F) { g.r(2, 5, 4, 6, 2); g.r(0, 6, 4, 2, 2); g.r(0, 9, 4, 2, 2); g.r(2, 5, 9, 6, 4); g.p(0, 6, 11); g.r(2, 12, 9, 2, 3); g.p(1, 12, 9); }
      if (S) { g.r(2, 8, 4, 3, 2); g.r(0, 9, 4, 2, 2); g.r(1, 5, 4, 3, 1); g.r(2, 6, 9, 4, 4); }
      if (B) { g.r(1, 5, 4, 6, 1); g.r(2, 12, 9, 2, 3); } break;
    case 8: // druid: antlers, leafy shawl, beard
      g.r(1, 4, 2, 8, 2);
      if (S) { g.r(2, 6, 0, 1, 3); g.r(2, 9, 0, 1, 3); g.p(2, 10, 0); g.p(2, 5, 0); } else { g.r(2, 4, 0, 1, 3); g.r(2, 2, 1, 2, 1); g.p(2, 2, 0); g.r(2, 11, 0, 1, 3); g.r(2, 12, 1, 2, 1); g.p(2, 13, 0); }
      if (F) g.r(1, 6, 7, 4, 3);
      g.r(1, 3, 7, 10, 3); g.p(2, 4, 9); g.p(2, 6, 9); g.p(2, 9, 9); g.p(2, 11, 9); g.p(0, 5, 8); g.p(0, 10, 8); break;
    case 9: // pirate: tricorn with skull, eyepatch, coat
      g.r(1, 3, 2, 10, 2); g.r(1, 5, 0, 6, 2); g.r(2, 2, 4, 12, 1);
      if (F) { g.r(2, 7, 1, 2, 1); g.r(0, 9, 5, 2, 2); g.r(0, 5, 5, 6, 1); g.r(2, 4, 8, 1, 5); g.r(2, 11, 8, 1, 5); g.p(2, 7, 10); g.p(2, 8, 12); }
      if (S) { g.r(0, 9, 5, 2, 2); g.r(2, 6, 8, 1, 5); } break;
    case 10: // frostguard: ice helm, spikes, crystal shards
      g.r(2, 4, 2, 8, 4); g.r(1, 4, 2, 8, 1); g.p(2, 5, 1); g.p(2, 7, 0); g.p(2, 9, 0); g.p(2, 10, 1);
      if (F) { g.r(0, 5, 4, 6, 2); g.p(2, 6, 5); g.p(2, 9, 5); g.r(2, 6, 9, 4, 1); g.p(2, 8, 10); }
      if (S) { g.r(0, 8, 4, 3, 2); g.p(2, 9, 5); }
      if (!S) { g.r(2, 2, 6, 2, 3); g.p(2, 1, 5); g.r(2, 12, 6, 2, 3); g.p(2, 14, 5); } break;
    case 11: // pyromancer: flame hair, mask, ember robe
      g.r(1, 4, 2, 8, 2); g.r(2, 5, 0, 2, 3); g.r(2, 9, 0, 2, 3); g.r(2, 7, 1, 2, 2); g.p(2, 6, 0);
      if (F) { g.r(1, 5, 6, 6, 2); g.p(2, 6, 5); g.p(2, 9, 5); g.r(2, 7, 9, 2, 2); }
      if (S) { g.r(1, 8, 6, 3, 2); g.p(2, 9, 5); }
      g.r(2, 4, 12, 8, 1); break;
    case 12: // assassin: hood, face mask, scarf, twin blades
      g.r(1, 4, 1, 8, 2);
      if (B) g.r(1, 4, 1, 8, 7); else { g.r(1, 4, 3, 1, 5); g.r(1, 11, 3, 1, 5); }
      if (F) { g.r(1, 5, 5, 6, 3); g.r(2, 6, 5, 4, 1); } if (S) { g.r(1, 8, 5, 3, 3); g.p(2, 9, 5); }
      if (!F) { g.r(1, 2, 6, 3, 2); g.r(1, 1, 8, 2, 4); }
      g.r(2, 3, 12, 1, 3); g.r(2, 12, 12, 1, 3); break;
    case 13: // dwarf: iron helm, huge beard, pickaxe on back
      g.r(2, 4, 2, 8, 3); g.r(1, 4, 2, 8, 1); g.r(2, 7, 0, 2, 2);
      if (B) g.r(1, 4, 2, 8, 5);
      if (F) { g.r(1, 7, 4, 2, 3); g.r(1, 5, 7, 6, 4); g.r(2, 7, 11, 2, 2); }
      if (S) { g.r(1, 8, 7, 3, 4); g.r(1, 8, 4, 2, 1); }
      if (!F) { g.r(2, 12, 3, 1, 9); g.r(2, 10, 2, 5, 1); } break;
    case 14: // sorceress: long hair, tiara, star
      g.r(1, 4, 2, 8, 2); g.r(2, 5, 2, 6, 1); g.r(2, 7, 0, 2, 2);
      if (F) { g.r(1, 3, 3, 2, 9); g.r(1, 11, 3, 2, 9); g.p(0, 7, 2); }
      if (B) g.r(1, 3, 2, 10, 10);
      if (S) g.r(1, 4, 3, 4, 9); break;
    default: // 15 dark knight: horned black helm, glowing eyes, spiked pauldrons
      g.r(1, 4, 2, 8, 5); g.r(0, 4, 2, 8, 1); g.r(2, 3, 0, 2, 3); g.r(2, 11, 0, 2, 3); g.p(2, 2, 0); g.p(2, 13, 0);
      if (F) { g.r(0, 5, 4, 6, 2); g.p(2, 6, 5); g.p(2, 9, 5); } if (S) { g.r(0, 8, 4, 3, 2); g.p(2, 9, 5); }
      if (!S) { g.r(2, 2, 7, 3, 2); g.p(2, 2, 6); g.r(2, 11, 7, 3, 2); g.p(2, 13, 6); }
      if (B) g.r(0, 3, 9, 10, 5);
  }
}

// ---------- weapon icons ----------
(function () {
  const ln = (g, x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) g.p(c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)); };
  const ICON = {
    cutlass: g => { ln(g, 4, 12, 12, 4, 2); ln(g, 5, 12, 13, 5, 2); g.r(2, 11, 3, 3, 2); ln(g, 2, 14, 5, 11, 1); g.r(1, 3, 10, 4, 2); },
    twin: g => { ln(g, 3, 12, 9, 4, 2); ln(g, 12, 12, 6, 4, 2); g.r(1, 2, 11, 3, 2); g.r(1, 11, 11, 3, 2); },
    hammer: g => { ln(g, 4, 14, 11, 6, 1); ln(g, 5, 14, 12, 6, 1); g.r(2, 8, 1, 7, 5); g.r(1, 9, 2, 5, 1); g.r(0, 8, 5, 7, 1); },
    pick: g => { ln(g, 4, 14, 11, 6, 1); ln(g, 5, 14, 12, 6, 1); g.r(2, 7, 2, 8, 2); g.r(2, 6, 3, 2, 3); g.r(2, 14, 3, 2, 3); g.r(1, 10, 4, 2, 1); },
    darksword: g => { ln(g, 3, 12, 12, 3, 2); ln(g, 4, 12, 13, 3, 2); ln(g, 5, 12, 13, 4, 2); g.r(1, 2, 9, 6, 2); g.p(2, 2, 8); g.p(2, 7, 8); g.p(0, 8, 7); g.p(0, 10, 5); g.p(0, 6, 9); },
    flask: g => { g.r(2, 6, 2, 4, 3); g.r(2, 4, 6, 8, 8); g.r(1, 5, 8, 6, 5); g.p(0, 6, 10); g.p(0, 9, 9); g.r(1, 6, 1, 4, 1); g.p(2, 7, 0); },
    bone: g => { ln(g, 4, 14, 10, 7, 1); ln(g, 5, 14, 11, 7, 1); g.r(2, 8, 0, 6, 5); g.r(2, 9, 5, 4, 2); g.p(0, 9, 2); g.p(0, 12, 2); g.p(0, 10, 4); g.p(0, 11, 4); },
    thorn: g => { ln(g, 4, 14, 11, 5, 1); ln(g, 5, 14, 12, 5, 1); g.r(2, 10, 1, 3, 5); g.p(2, 8, 2); g.p(2, 14, 3); g.p(2, 11, 0); g.p(2, 9, 5); g.p(2, 13, 6); g.p(1, 12, 7); },
    sunsteel: g => { ln(g, 4, 11, 12, 3, 2); ln(g, 5, 12, 13, 4, 2); ln(g, 4, 12, 12, 4, 3); ln(g, 2, 9, 7, 14, 2); ln(g, 2, 14, 4, 12, 1); g.p(2, 3, 2); g.p(2, 2, 3); g.p(2, 3, 3); g.p(2, 4, 3); g.p(2, 3, 4); },
    moonthorn: g => { for (let y = 1; y < 15; y++) { const x = 4 + Math.round(6 * Math.sin((y - 1) / 13 * Math.PI)); g.p(2, x, y); g.p(3, x + 1, y); } ln(g, 4, 1, 4, 14, 1); ln(g, 2, 8, 13, 8, 2); g.p(2, 12, 6); g.p(2, 12, 10); g.p(3, 13, 3); g.p(3, 13, 12); },
    wand: g => { ln(g, 4, 14, 10, 8, 1); ln(g, 5, 14, 11, 8, 1); g.r(2, 11, 1, 1, 6); g.r(2, 9, 3, 5, 1); g.p(2, 10, 2); g.p(2, 12, 4); g.p(0, 11, 3); }
  };
  // a rare arm is drawn as the weapon it grows from, with a glint on it
  const base = D.wicon; D.wicon = (g, o) => { const R = RARE_ARMS[o.w]; if (R) { D.wicon(g, Object.assign({}, o, { w: R[0] })); g.p(2, 2, 1); g.p(2, 1, 2); g.p(2, 2, 2); g.p(2, 3, 2); g.p(2, 2, 3); } else if (ICON[o.w]) ICON[o.w](g); else base(g, o); };
})();

// ---------- new power-up sprites ----------
D.haste = g => { g.r(2, 6, 1, 4, 2); g.r(2, 4, 4, 8, 9); g.r(1, 5, 6, 6, 6); g.r(1, 6, 0, 4, 1); g.r(0, 8, 6, 2, 2); g.r(0, 7, 8, 2, 2); g.r(0, 6, 10, 2, 1); g.p(2, 1, 8); g.p(2, 2, 9); g.p(2, 1, 11); };
D.frenzy = g => { g.r(2, 7, 1, 2, 3); g.r(2, 5, 4, 6, 3); g.r(2, 4, 7, 8, 6); g.r(1, 5, 8, 6, 5); g.r(1, 6, 5, 4, 3); g.r(0, 7, 10, 2, 3); g.r(0, 7, 7, 2, 2); g.p(2, 3, 5); g.p(2, 12, 4); g.p(2, 13, 8); };
D.magnet = g => { g.r(2, 3, 2, 4, 10); g.r(2, 9, 2, 4, 10); g.r(2, 3, 10, 10, 3); g.r(1, 3, 2, 4, 3); g.r(1, 9, 2, 4, 3); g.r(0, 5, 4, 1, 6); g.r(0, 10, 4, 1, 6); g.p(2, 1, 1); g.p(2, 14, 1); g.p(2, 0, 3); g.p(2, 15, 3); };

// ---------- power-up pickups: haste / frenzy / magnet, class buff multipliers, pickup ring ----------
const BUFFTYPES = { shieldrune: 1, divine: 1, haste: 1, frenzy: 1, magnet: 1, power: 1, range: 1, boots: 1 };
const _collect = collect;
collect = function (p, it) {
  const t = it.type, m = p.cl.buffMul || 1, b = [p.sh, p.haste, p.frenzy, p.magnet];
  let ok;
  if (t === 'haste') { p.haste = 10; sfx('pick'); floatText(p.x, p.y - 14, 'HASTE', 2); ok = true; }
  else if (t === 'frenzy') { p.frenzy = 10; sfx('pick'); floatText(p.x, p.y - 14, 'FRENZY', 2); ok = true; }
  else if (t === 'magnet') { p.magnet = 14; sfx('pick'); floatText(p.x, p.y - 14, 'MAGNET', 2); ok = true; }
  else ok = _collect(p, it);
  if (ok) {
    if (m !== 1) { if (p.sh > b[0]) p.sh = b[0] + (p.sh - b[0]) * m; if (p.haste > b[1]) p.haste = b[1] + (p.haste - b[1]) * m; if (p.frenzy > b[2]) p.frenzy = b[2] + (p.frenzy - b[2]) * m; if (p.magnet > b[3]) p.magnet = b[3] + (p.magnet - b[3]) * m; }
    if (t === 'gold' && p.cl.goldB) addScore(p, p.cl.goldB);
    if (BUFFTYPES[t]) G.fx.push({ k: 'ring', x: p.x, y: p.y - 2, t: .35 });
  }
  return ok;
};
