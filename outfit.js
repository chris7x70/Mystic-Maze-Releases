'use strict';
// ===== Quick outfitting: put on what was just bought, or dress a warrior from the vault in one press =====
const OUTFITS = [
  ['balanced', 'BALANCED', 'A LITTLE OF EVERYTHING', { dmg: 1, dr: 1, hp: 1, regen: 1, speed: 1, guard: .6, aw: .6, life: .6, chest: .3, uses: .6, env: .4, res: .6 }],
  ['attack', 'MAX ATTACK', 'HIT AS HARD AS YOU CAN', { dmg: 8, life: 1, aw: .5 }],
  ['defense', 'MAX DEFENSE', 'ARMOR, HEALTH AND GUARD', { dr: 6, hp: 5, guard: 3, res: 2, env: 1 }],
  ['magic', 'MAX MAGIC', 'MANA, SPELLS AND AWAKENING', { regen: 6, aw: 4, uses: 3, res: 1 }],
  ['speed', 'MAX SPEED', 'QUICKEST ON YOUR FEET', { speed: 10, chest: .5 }]
];
const Outfit = {
  cursed: g => !!g && CURSED.some(u => u.id === String(g.id).split('.')[1]),
  score(L, style) {
    if (L.filter(Outfit.cursed).length > 1) return -1e9;
    const W = OUTFITS.find(o => o[0] === style)[3], out = Equip.lasting(L, Mods.blank()); let n = 0;
    for (const k in MODS.most) n += (W[k] || 0) * Math.min(MODS.most[k], out[k] || 0) / MODS.most[k];
    for (const g of L) {   // the effects of the moment, and then the finer piece when all else is level
      for (const K of g.K || []) n += style === 'balanced' || style === 'attack' && K[0] === 'dmg' || style === 'magic' && K[0] === 'mana' || style === 'defense' && /hurt|block|guard/.test(K[0]) ? .12 : .01;
      n += (Equip.rarity(g) ? GEARRANK.indexOf(Equip.rarity(g)) + 1 : 1) * .004 + (g.lv || 0) * .0001;
    }
    return n;
  },
  // the best eight from what this warrior wears and what lies in the vault. Others keep what they have on
  plan(p, cls, style) {
    const m = Fellow.entry(p, cls), best = {}; for (const s of SLOTS) { const g = gearById(m.gear[s]); if (g) best[s] = g; }
    const pool = p.fw.inv.map(gearById).filter(g => g && Fellow.fits(g, cls)), L = () => SLOTS.map(s => best[s]).filter(Boolean);
    for (let pass = 0; pass < 3; pass++) for (const s of SLOTS) {
      let at = best[s], top = Outfit.score(L(), style);
      for (const g of pool.filter(g => g.slot === s)) { best[s] = g; const v = Outfit.score(L(), style); if (v > top + 1e-9) { top = v; at = g; } }
      if (at) best[s] = at; else delete best[s];
    }
    return best;
  },
  changes(p, cls, style) { const best = Outfit.plan(p, cls, style), m = Fellow.entry(p, cls); return SLOTS.filter(s => best[s] && best[s].id !== m.gear[s]).map(s => best[s]); },
  apply(p, cls, style) {
    const L = Outfit.changes(p, cls, style).sort((a, b) => Outfit.cursed(a) - Outfit.cursed(b)); let n = 0;
    for (const g of L) { const i = p.fw.inv.indexOf(g.id); if (i >= 0 && Fellow.equip(p, cls, i)) n++; }
    return n;
  }
};
