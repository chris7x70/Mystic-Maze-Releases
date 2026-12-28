'use strict';
// ===== The other Fellowships, named and armed by the same Forge as the player's =====
// p.fw.houses remembers them. One met before may come back, with the same name, arms and record.
const HOUSE = { back: .35, most: 24 };
// what each of the twelve ways of fighting likes to call itself
const HOUSE_THEMES = {
  iron: ['honor', 'war', 'royalty'], storm: ['storm', 'war', 'adventure'], frost: ['frost', 'honor', 'earth'], void: ['void', 'mysticism', 'celestial'],
  hunt: ['beasts', 'nature', 'adventure'], thorn: ['nature', 'blood', 'vengeance'], shadow: ['shadow', 'madness', 'death'], hollow: ['death', 'void', 'vengeance'],
  gold: ['fortune', 'ocean', 'royalty'], lantern: ['shadow', 'ancient', 'mysticism'], watch: ['honor', 'brotherhood', 'divinity'], ash: ['fire', 'chaos', 'ancient']
};
const Houses = {
  // a name and arms nobody on this board already has
  make(base, taken) {
    const theme = HOUSE_THEMES[base] || ['war', 'honor', 'fire'];
    for (let k = 0; ; k++) {
      const seed = 1 + mrand.int(0, 2000000000), r = ForgeNames.rng(seed), bag = theme.slice(), n = r() < .7 ? 2 : 3, fam = [];
      while (fam.length < n) fam.push(bag.splice(Math.floor(r() * bag.length), 1)[0]);
      const L = ForgeNames.suggest({ families: fam, seed }), c = L[Math.floor(r() * Math.min(L.length, 8))]; if (!c) continue;
      const her = Heraldry.suggest(fam, c.text);
      if (k < 20 && taken.some(t => t.name === c.text || t.her.palette === her.palette || t.her.first === her.first)) continue;
      return { uid: ForgeStore.uid(), base, name: ForgeNames.identity(c), her };
    }
  },
  // rows from Teams.rivals() are given their identities. F: the player's own campaign
  dress(F, rows) {
    const L = F.houses || (F.houses = []), mine = { name: F.name, her: ForgeStore.arms(F) }, taken = [mine];
    for (const r of rows) {
      const known = L.filter(h => h.base === r.id && !taken.some(t => t.name === h.name.display || t.her.palette === h.her.palette));
      let h = known.length && mrand.chance(HOUSE.back) ? mrand.pick(known) : null;
      if (!h) { h = Houses.make(r.id, taken); L.push(h); }
      h.seen = F.exp; taken.push({ name: h.name.display, her: h.her });
      const rec = F.rivals && F.rivals[h.uid];
      r.key = h.uid; r.name = h.name.display; r.her = Heraldry.clean(h.her); r.rec = rec ? Object.assign({}, rec) : undefined;
      for (const m of r.who) m.cos = rec ? Math.min(3, 1 + (rec.met >> 1)) : 0;
    }
    // the longest unseen are forgotten first
    while (L.length > HOUSE.most) { let at = 0; L.forEach((h, i) => { if (h.seen < L[at].seen) at = i; }); const [gone] = L.splice(at, 1); if (F.rivals) delete F.rivals[gone.uid]; }
    return rows;
  }
};
