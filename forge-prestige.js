'use strict';
// ===== Prestige: words and arms that are earned, and the Fellowship's lasting record. Nothing here makes anybody stronger =====
// Counts that older campaigns never kept start at the day the Forge first saw them. Nothing is guessed.
const Prestige = (() => {
  const rec = F => { const id = ForgeStore.check(F); if (!id) return null; const r = id.records; if (!r.since) Object.assign(r, { since: new Date().toISOString(), stagesWon: 0, gold: 0, seconds: 0, deathless: 0, bossWorlds: {}, tries: 0 }); return r; };
  const owned = F => (F.inv || []).concat(...Object.values(F.roster || {}).map(q => Object.values(q.gear || {}))).map(id => gearById(id)).filter(Boolean);
  const meta = () => SaveManager.data.meta;
  const count = {
    done: F => F.total.done,
    bosses: F => Object.keys((rec(F) || {}).bossWorlds || {}).length,
    weapons: () => Object.keys(meta().mystics || {}).length,
    rares: F => Object.values((F.rare || {}).trophy || {}).reduce((a, b) => a + b, 0),
    crystals: () => typeof Collection === 'undefined' || !meta().hunt ? 0 : Collection.stats().pure,
    stages: F => (rec(F) || {}).stagesWon || 0
  };
  // id, what is asked, what it opens, how far along
  const DEEDS = [
    ['first', 'COMPLETE AN EXPEDITION', 'THE WORD CHAMPIONS', F => [count.done(F), 1]],
    ['five', 'COMPLETE 5 EXPEDITIONS', 'THE VETERAN BORDER', F => [count.done(F), 5]],
    ['ten', 'COMPLETE 10 EXPEDITIONS', 'THE WORD UNBROKEN', F => [count.done(F), 10]],
    ['bosses', 'DEFEAT EVERY WORLD\'S BOSS', 'THE WORD CONQUERORS', F => [count.bosses(F), 17]],
    ['arsenal', 'FIND ALL 17 MYSTIC WEAPONS', 'THE MYSTIC ARSENAL CREST', F => [count.weapons(), 17]],
    ['hunters', 'DEFEAT 100 RARE MONSTERS', 'THE HUNTERS CREST', F => [count.rares(F), 100]],
    ['crystals', 'CAPTURE 50 PURE CRYSTALS', 'THE CRYSTAL SYMBOL', F => [count.crystals(), 50]],
    ['deathless', 'FINISH AN EXPEDITION WITHOUT A DEATH', 'THE WORD IMMORTAL', F => [(rec(F) || {}).deathless || 0, 1]],
    ['stages', 'WIN 100 STAGES', 'THE WARLORD BANNER', F => [count.stages(F), 100]],
    ['ancient', 'HOLD ANCIENT EQUIPMENT', 'THE ANCIENT CROWN BORDER', F => [owned(F).some(g => g.rar === 6) ? 1 : 0, 1]],
    ['fifty', 'COMPLETE 50 EXPEDITIONS', 'THE WORD ETERNAL', F => [count.done(F), 50]],
    ['hundred', 'COMPLETE 100 EXPEDITIONS', 'THE LEGEND CREST', F => [count.done(F), 100]]
  ];
  // what is open to this Fellowship. Once earned it stays, even if the gear that earned it is sold
  function open(p) {
    const F = p && p.fw; if (!F || !F.total) return [];
    const id = ForgeStore.check(F), had = new Set(id && id.unlocks.deeds || []);
    for (const [key, , , at] of DEEDS) { const [a, b] = at(F); if (a >= b) had.add(key); }
    if (id) id.unlocks.deeds = [...had];
    return [...had];
  }
  // after every stage of an expedition. won: it was the Fellowship's
  function stage(p, won, gold) {
    const F = p.fw, R = F.run, r = rec(F); if (!r || !R) return;
    if (R.deaths === undefined) { R.deaths = 0; R.whole = R.stage === 0; }
    R.deaths += G.players.filter(q => q.team === 0).reduce((n, q) => n + (q.stats.deaths || 0), 0);
    if (won) r.stagesWon++; r.gold += gold || 0; r.seconds += Math.round(G.time || 0);
    if (G.siege && G.bossDown) r.bossWorlds[G.worldIdx] = 1;
  }
  // the expedition is over. Returns what has newly opened
  function close(p, R, win) {
    const F = p.fw, r = rec(F); if (!r) return [];
    const before = new Set((F.identity.unlocks.deeds) || []); r.tries++;
    if (win && R.whole && !R.deaths) r.deathless = 1;
    return open(p).filter(k => !before.has(k)).map(k => { const d = DEEDS.find(q => q[0] === k); return 'UNLOCKED: ' + d[2]; });
  }
  return { DEEDS, open, stage, close, rec, count, progress: (p, key) => DEEDS.find(d => d[0] === key)[3](p.fw) };
})();
