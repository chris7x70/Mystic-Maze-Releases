'use strict';
// ===== ATK and DEF: two numbers out of ten for every warrior and every piece of gear (docs/EQUIPMENT.md) =====
// For reading only: nothing in a fight looks at them.
// A warrior's ATK is the average of damage, mana, speed and awakening; DEF of health, armor and guard. Each begins at what the
// warrior is born with, as Arcade plays them, and level, skills and gear lift it towards ten, as far as the game's own limits go.
// A piece of gear is scored by what it adds, against one benchmark for its place, so that a helmet is measured as a helmet.
const STATNAMES = [['damage', 'DAMAGE'], ['mana', 'MANA'], ['speed', 'SPEED'], ['awaken', 'AWAKEN'], ['health', 'HEALTH'], ['armor', 'ARMOR'], ['guard', 'GUARD']];
const Rating = (() => {
  const clip = v => v < 0 ? 0 : v > 1 ? 1 : v, lift = (born, part) => born + (10 - born) * clip(part);
  const mean = L => L.reduce((a, b) => a + b, 0) / L.length, round = v => Math.round(v * 10) / 10;

  // ---------- what a warrior is born with, from the numbers they really fight with ----------
  let RAW = null;
  function raw() {
    if (RAW) return RAW;
    const reach = a => 1 + .04 * Math.min(a.r, 10), dps = a => a.d / (a.cd + (a.ch || 0));
    const spread = a => 1 + (a.lanes ? (a.lanes - 1) * .25 : 0) + (a.dirs ? .5 : 0) + (a.rad || a.g === 'burst' || a.g === 'field' ? .3 : 0) + (a.pierce ? .15 : 0) + (a.count ? (a.count - 1) * .3 : 0) + (a.st ? .25 : 0);
    const DODGES = { bone: 3, ice: 1.8, bark: 1.2, smoke: 1.4, wind: 1.2 };   // blows one use of a defense that is not held turns aside
    const R = KITS.map((k, i) => {
      const D = DEFENSES[i], c = CLASSES[i];
      return [(dps(k.normal) * reach(k.normal) + dps(k.charged) * reach(k.charged)) / 2 + k.charged.d * .3,
        (k.magic.d * spread(k.magic) * 20 / k.magic.mp + k.cmagic.d * spread(k.cmagic) * 40 / k.cmagic.mp) / 2 + (k.magic.r + k.cmagic.r) * .8 + (c.regen || 4) * 1.5,
        k.speed * (c.speed || 1) + .35 * Math.min(3, 1 / k.normal.cd),
        D.hold ? D.red * 100 / D.hit + (D.all ? 2 : 0) + (D.noKb ? 1.5 : 0) : 100 / D.cost * (DODGES[D.k] || 1),   // blows stopped by a full guard bar, or slipped
        c.shield || 100];
    });
    const lo = R[0].map((_, j) => Math.min(...R.map(r => r[j]))), hi = R[0].map((_, j) => Math.max(...R.map(r => r[j])));
    return RAW = R.map(r => r.map((v, j) => (v - lo[j]) / (hi[j] - lo[j] || 1)));
  }

  // b: the sum Fellow.bonus keeps. hp: full health
  function sheet(cls, b, hp) {
    const [power, magic, speed, defense, shield] = raw()[cls];
    const s = {
      damage: lift(2 + 5.5 * power, b.dmg / MODS.most.dmg),
      mana: lift(2 + 5.5 * magic, b.regen / MODS.most.regen),
      speed: lift(2 + 5.5 * speed, b.speed / MODS.most.speed),
      awaken: lift(4, b.aw / MODS.most.aw),
      health: hp < 100 ? 4 * hp / 100 : lift(4, (hp - 100) / 220),
      armor: lift(2 + 4 * defense, b.dr / MODS.most.dr),
      guard: lift(2 + 3 * defense + 3 * shield, b.guard / MODS.most.guard)
    };
    const atk = mean([s.damage, s.mana, s.speed, s.awaken]), def = mean([s.health, s.armor, s.guard]);
    return { atk: round(atk), def: round(def), ovr: round((atk + def) / 2), stats: s };
  }
  const born = cls => sheet(cls, Mods.blank(), 100);

  // a developed warrior: level, skills, gear and sets, with the limits. With slot and item: as if that were worn there
  function warrior(p, cls, slot, item) {
    const b = Fellow.bonus(p, cls, slot, item), base = Math.min(200, Experience.maxhp(Fellow.entry(p, cls).level) * 10);
    return sheet(cls, b, Math.max(60, base + b.hp));
  }
  const fellowship = p => { const L = Fellow.party(p).map(c => warrior(p, c)); return { atk: round(mean(L.map(r => r.atk))), def: round(mean(L.map(r => r.def))) }; };
  // the highest any warrior of this Fellowship has stood, for the Hall of Legends
  function record(p) {
    const F = p.fw, best = F.best || (F.best = { atk: 0, atkBy: p.cls, def: 0, defBy: p.cls }); let news = false;
    for (const c of Fellow.party(p)) { const r = warrior(p, c); for (const k of ['atk', 'def']) if (r[k] > best[k]) { best[k] = r[k]; best[k + 'By'] = c; news = true; } }
    return news;
  }

  // ---------- a piece of gear ----------
  // points a unit of each is worth: about one point for what a common piece gives
  const ATK = { dmg: 20, regen: 1, speed: 25, aw: .5 }, DEF = { hp: .05, dr: 20, guard: .05, life: .5, res: 4, env: 3 };
  const KATK = { dmg: 20, cd: 20, draw: 10, crit: 14, cheap: 10, manahit: .5 }, KDEF = { dodge: 30, thorns: .15 };
  const ONE = { steady: 3, reflect: 2, heart: .06, stand: 2, block: 3 };
  function points(g) {
    let atk = 0, def = 0;
    for (const k in g.fx) { atk += (ATK[k] || 0) * g.fx[k]; def += (DEF[k] || 0) * g.fx[k]; }
    for (const [kind, , v] of g.K || []) {
      if (kind === 'noheart') { def -= 3; continue; }
      const when = v && typeof v === 'object', n = when ? v.v : v; if (typeof n !== 'number') continue;   // an ability with no number to weigh is shown, not scored
      atk += (KATK[kind] || 0) * n * (when && v.when ? .5 : 1); def += (KDEF[kind] || 0) * n * (when && v.when ? .5 : 1);   // what only works sometimes counts half
    }
    for (const k in g.one || {}) def += (ONE[k] || 0) * g.one[k];
    return { atk: Math.max(0, atk), def: Math.max(0, def) };
  }
  // the points a ten stands for, in each place
  const TOP = { weapon: 8, helmet: 6, armor: 5.5, gloves: 7.5, boots: 4.5, ring: 6.5, amulet: 5, relic: 9 };
  const out10 = (n, slot) => round(Math.min(10, 10 * Math.pow(n / TOP[slot], .7)));
  function item(g) {
    const q = points(g), atk = out10(q.atk, g.slot), def = out10(q.def, g.slot);
    return { atk, def, ovr: round((atk + def) / 2) };
  }
  // the seven behind the two, a few to a line
  function lines(r, per) { const L = STATNAMES.map(([id, n]) => n + ' ' + r.stats[id].toFixed(1)), out = []; for (let i = 0; i < L.length; i += per) out.push(L.slice(i, i + per).join('   ')); return out; }
  return { lines, born, warrior, fellowship, record, item, points, sheet, TOP };
})();
