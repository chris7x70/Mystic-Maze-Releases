'use strict';
// ===== Quick outfitting: put on what was just bought, or dress a warrior from the vault in one press =====
const OUTFITS = [
  // name, ATK weight, DEF weight (ratings.js says what goes into each)
  ['balanced', 'BALANCE', 'ATK AND DEF TOGETHER', [1, 1]],
  ['attack', 'MAX ATK', 'AN OFFENSIVE WARRIOR', [1, .12]],
  ['defense', 'MAX DEF', 'A DEFENSIVE WARRIOR', [.12, 1]]
];
const Outfit = {
  cursed: g => !!g && CURSED.some(u => u.id === String(g.id).split('.')[1]),
  // skills: what the warrior has without gear, so that nothing is chosen for strength already past a limit
  score(L, style, skills) {
    if (L.filter(Outfit.cursed).length > 1) return -1e9;
    const W = OUTFITS.find(o => o[0] === style)[3], out = Equip.lasting(L, Mods.blank()); if (skills) Mods.add(out, skills); Mods.limit(out);
    const part = k => out[k] / MODS.most[k];
    let n = 10 * (W[0] * (part('dmg') + part('regen') + part('speed') + part('aw')) / 4 + W[1] * (Math.min(1, out.hp / 220) + part('dr') + part('guard')) / 3);
    n += .1 * (part('life') + part('env') + part('res') + part('chest') + part('uses'));   // not in either number, but worth having
    for (const g of L) {   // the effects of the moment, and then the finer piece when all else is level
      for (const K of g.K || []) n += style === 'balanced' || style === 'attack' && /^(dmg|cd|draw|crit)$/.test(K[0]) || style === 'defense' && /hurt|block|guard|dodge|thorns/.test(K[0]) ? .12 : .01;
      n += (Equip.rarity(g) ? GEARRANK.indexOf(Equip.rarity(g)) + 1 : 1) * .004 + (g.lv || 0) * .0001;
    }
    return n;
  },
  // the best eight from what this warrior wears and what lies in the vault. Others keep what they have on
  plan(p, cls, style) {
    const m = Fellow.entry(p, cls), best = {}, kept = m.gear; m.gear = {}; const skills = Fellow.bonus(p, cls); m.gear = kept; for (const s of SLOTS) { const g = gearById(m.gear[s]); if (g) best[s] = g; }
    const pool = p.fw.inv.map(gearById).filter(g => g && Fellow.fits(g, cls)), L = () => SLOTS.map(s => best[s]).filter(Boolean);
    for (let pass = 0; pass < 3; pass++) for (const s of SLOTS) {
      let at = best[s], top = Outfit.score(L(), style, skills);
      for (const g of pool.filter(g => g.slot === s)) { best[s] = g; const v = Outfit.score(L(), style, skills); if (v > top + 1e-9) { top = v; at = g; } }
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
