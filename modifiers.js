'use strict';
// ===== One set of limits for everything that makes a warrior stronger: level, skills, equipment, sets =====
// Skills and equipment speak the same language (legends.js): lasting strengths that are added up, and effects that wait for their moment.
// Whatever they add, it passes through here, so nothing multiplies out of hand, heals without end, refills mana for ever or sets itself off.
const MODS = {
  // the most a warrior can gain altogether, wherever it comes from
  most: { dmg: .6, dr: .5, hp: 120, regen: 8, speed: .3, guard: 120, aw: 12, life: 12, chest: .6, uses: 24, env: .5, res: .6 },
  single: { steady: 1, reflect: 1, revive: .65, share: 1, heart: 30, haste: .3, aura: .25, stand: .4, block: .5, thornsV: 30 },   // effects that count once: the shares add up to this
  harm: .25,        // at least this much of a blow always lands, whatever armor and skills say together
  pace: .6, draw: .5, cost: .5,   // the shortest rest between blows, the shortest charge, the cheapest spell: parts of the usual
  heal: [.4, .08],  // healing by skills and equipment: a warrior can take this part of full health at once, then this much a second
  mana: [40, 10],   // mana won by hits and kills: at once, then a second
  extra: 1.5        // all the added blows of one attack together, in parts of that attack
};
const Mods = {
  blank: () => { const o = {}; for (const k in MODS.most) o[k] = 0; return o; },
  add(out, fx) { for (const k in fx) out[k] = (out[k] || 0) + fx[k]; return out; },
  limit(out) { for (const k in MODS.most) out[k] = Math.min(MODS.most[k], out[k] || 0); return out; },
  // strength worn and strength of the moment are added to each other, never multiplied
  power: (worn, k) => worn > 1 ? (worn + k - 1) / worn : k,
  // the least part of a blow that skills must let through, given the armor
  floor: (dr, least) => Math.min(1, Math.max(least, MODS.harm / (1 - (dr || 0)))),
  // a purse that fills with time: gives what it can
  draw(p, key, n, size, rate) { const P = p.purse || (p.purse = {}), now = G ? G.time : 0; let o = P[key]; if (!o || o.g !== G) o = P[key] = { g: G, t: now, left: size }; o.left = Math.min(size, o.left + Math.max(0, now - o.t) * rate); o.t = now; const got = Math.min(n, o.left); o.left -= got; return got; },
  heal: (p, n) => Mods.draw(p, 'heal', n, p.maxhp * MODS.heal[0], p.maxhp * MODS.heal[1]),
  mana(p, n) { const got = Mods.draw(p, 'mana', n, MODS.mana[0], MODS.mana[1]); p.mana = Math.min(100, p.mana + got); return got; },
  // what is left for one more added blow of this attack
  extra(atk, part) {
    const p = atk.own, n = atk.cast || atk.n; if (!p || !n) return part; const M = p.extras || (p.extras = new Map()); if (M.g !== G) { M.clear(); M.g = G; }
    if (M.size > 12 && !M.has(n)) M.delete(M.keys().next().value); const left = M.has(n) ? M.get(n) : MODS.extra, got = Math.min(part, left); M.set(n, left - got); return Math.max(.05, got);
  }
};
