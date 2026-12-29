'use strict';
// ===== The Apothecary: potions bought at the Keep, carried one kind per warrior, drunk at most once in each trial (docs/APOTHECARY.md) =====
// Quest only: a match has potions only when Apothecary.stage() has been called for it (G.potions).
const POTION = { max: 5, hold: .5, low: .35, rivalsFrom: 2 };
const POTIONS = [
  { id: 'heal', n: 'HEALING DRAUGHT', short: 'HEALING', price: 60, say: 'RESTORES 40% OF FULL HEALTH.' },
  { id: 'mana', n: 'MANA TONIC', short: 'MANA', price: 50, say: 'RESTORES 40 MANA.' },
  { id: 'purge', n: 'PURGE VIAL', short: 'PURGE', price: 60, say: 'CLEARS POISON, ICE AND ROOTS, AND GUARDS AGAINST THEM FOR 4 SECONDS.' },
  { id: 'swift', n: 'SWIFTFOOT', short: 'SWIFTFOOT', price: 80, say: '20% FASTER FOR 8 SECONDS.' },
  { id: 'stone', n: 'STONESKIN', short: 'STONESKIN', price: 110, say: '25% LESS HARM FOR 8 SECONDS. NEVER PAST 50% IN ALL.' },
  { id: 'phoenix', n: 'PHOENIX DRAUGHT', short: 'PHOENIX', price: 320, say: 'CARRIED, NOT DRUNK. THE WARRIOR RISES ONCE AT 30% HEALTH. ONE WORKS EACH EXPEDITION.' }
];
const potionById = id => POTIONS.find(q => q.id === id);
const Apothecary = {
  have: (F, id) => (F.potions && F.potions[id]) || 0,
  carried: (F, cls) => (F.flasks && F.flasks[cls]) || null,
  can: (F, id) => !!potionById(id) && Apothecary.have(F, id) < POTION.max && F.bank >= potionById(id).price,
  buy(p, id) {
    const F = p.fw; if (!Apothecary.can(F, id)) return false;
    F.bank -= potionById(id).price; p.gold = F.bank; (F.potions || (F.potions = {}))[id] = Apothecary.have(F, id) + 1; SaveManager.save(); return true;
  },
  // a warrior takes up one kind, or puts it away if they already carry it
  carry(p, cls, id) {
    const F = p.fw, B = F.flasks || (F.flasks = {}); if (!potionById(id)) return false;
    if (B[cls] === id) delete B[cls]; else if (Apothecary.have(F, id)) B[cls] = id; else return false;
    SaveManager.save(); return true;
  },
  // as a trial begins: your warriors take their flasks, and from the second expedition every rival carries a healing draught
  stage(G, p) {
    const F = p.fw; G.potions = true;
    G.players.forEach((q, i) => {
      // in a one-warrior trial only the first is yours; in a full trial, your whole side
      q.mine = G.champ ? i === 0 : q.team === 0;
      q.flask = null; q.drank = false; q.sipT = 0; q.swiftT = 0; q.stoneT = 0; q.purgeT = 0;
      if (q.mine) { const id = Apothecary.carried(F, q.cls); if (id && Apothecary.have(F, id)) { q.flask = id; floatText(q.x, q.y - 16, potionById(id).short, 2); } }
      else if ((G.champ || G.teams) && F.exp >= POTION.rivalsFrom) q.flask = 'heal';
    });
  },
  // taken from the shelf only as it is used; a rival's costs nobody
  spend(q) {
    if (!q.mine) return true; const F = Expedition.hero.fw, n = Apothecary.have(F, q.flask); if (!n) return false;
    F.potions[q.flask] = n - 1; SaveManager.save(); return true;
  },
  afflicted: q => q.poison > 0 || q.slow > 0 || q.chill > 0 || q.root > 0 || q.frozen > 0,
  useful: q => q.flask === 'heal' ? q.hp < q.maxhp : q.flask === 'mana' ? q.mana < 100 : q.flask === 'purge' ? Apothecary.afflicted(q) : q.flask !== 'phoenix',
  cleanse(q) { q.poison = 0; q.slow = 0; q.chill = 0; q.root = 0; q.frozen = 0; },
  drink(q) {
    if (!q.flask || q.drank || !q.alive || q.escaped || !Apothecary.useful(q) || !Apothecary.spend(q)) return false;
    q.drank = true;
    switch (q.flask) {
      case 'heal': q.hp = Math.min(q.maxhp, q.hp + Math.round(q.maxhp * .4)); break;
      case 'mana': q.mana = Math.min(100, q.mana + 40); break;
      case 'purge': Apothecary.cleanse(q); q.purgeT = 4; break;
      case 'swift': q.swiftT = 8; break;
      case 'stone': q.stoneT = 8; break;
    }
    floatText(q.x, q.y - 16, potionById(q.flask).short + '!', 2); G.fx.push({ k: 'ring', x: q.x, y: q.y, t: .35 }); sfx('heart'); return true;
  },
  // when a warrior not in your hands reaches for the flask
  wants(q) {
    if (q.flask === 'heal') return q.hp < q.maxhp * POTION.low;
    if (q.flask === 'purge') return Apothecary.afflicted(q);
    return G.enemies.some(e => (e.boss || e.guardian) && !e.decoy) && (q.flask !== 'mana' || q.mana < 40);
  },
  // once a frame for each warrior on their feet. `held` is the use button, for the one in a player's hands
  tick(q, held, dt) {
    q.swiftT = Math.max(0, (q.swiftT || 0) - dt); q.stoneT = Math.max(0, (q.stoneT || 0) - dt);
    if (q.purgeT > 0) { q.purgeT -= dt; Apothecary.cleanse(q); }
    if (!q.flask || q.drank) return;
    if (q.ai) { if (Apothecary.wants(q)) Apothecary.drink(q); return; }
    // only with nothing else to use: not while opening, aiming a crystal or reaching for a weapon
    const free = held && !q.opening && !(q.aimT > 0) && !(typeof MysticArms !== 'undefined' && MysticArms.near(q));
    q.sipT = free ? (q.sipT || 0) + dt : 0;
    if (q.sipT >= POTION.hold) { q.sipT = 0; Apothecary.drink(q); }
  },
  // the Phoenix Draught: asked as a warrior falls. It cannot save anyone from a pit or a crushing gate
  rise(q, kind) {
    if (q.flask !== 'phoenix' || q.drank || !q.mine || kind === 'void') return false;
    const R = Expedition.hero.fw.run; if (!R || R.phoenix || !Apothecary.spend(q)) return false;
    q.drank = true; R.phoenix = 1; SaveManager.save(); q.hp = Math.round(q.maxhp * .3); q.inv = 2.5; Apothecary.cleanse(q);
    floatText(q.x, q.y - 16, 'PHOENIX!', 2); G.fx.push({ k: 'ring', x: q.x, y: q.y, t: .5 }); sfx('heart'); return true;
  },
  // how much Stoneskin may take off a blow, given what is already worn
  skin: q => q.stoneT > 0 ? Math.max(0, Math.min(.25, 1 - .5 / (1 - Math.min(.5, q.dr || 0)))) : 0
};
