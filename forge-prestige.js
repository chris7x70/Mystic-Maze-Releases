'use strict';
// ===== Prestige: words and arms that are earned, and the Fellowship's lasting record. Nothing here makes anybody stronger =====
// Counts that older campaigns never kept start at the day the Forge first saw them. Nothing is guessed.
const Prestige = (() => {
  // a campaign that kept its old name is counted all the same. Only looking (kept) never writes
  const kept = F => ((F.identity || {}).records) || {};
  const rec = F => { const id = ForgeStore.check(F) || ForgeStore.hold(F); if (!id) return null; const r = id.records; if (!r.since) Object.assign(r, { since: new Date().toISOString(), stagesWon: 0, gold: 0, seconds: 0, deathless: 0, bossWorlds: {}, tries: 0 }); return r; };
  const owned = F => (F.inv || []).concat(...Object.values(F.roster || {}).map(q => Object.values(q.gear || {}))).map(id => gearById(id)).filter(Boolean);
  const meta = () => SaveManager.data.meta;
  const count = {
    done: F => F.total.done,
    bosses: F => Object.keys(kept(F).bossWorlds || {}).length,
    weapons: () => Object.keys(meta().mystics || {}).length,
    rares: F => Object.values((F.rare || {}).trophy || {}).reduce((a, b) => a + b, 0),
    crystals: () => typeof Collection === 'undefined' || !meta().hunt ? 0 : Collection.stats().pure,
    stages: F => kept(F).stagesWon || 0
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
    ['deathless', 'FINISH AN EXPEDITION WITHOUT A DEATH', 'THE WORD IMMORTAL', F => [kept(F).deathless || 0, 1]],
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
  function close(p, R, win, rank) {
    const F = p.fw, r = rec(F); if (!r) return [];
    const before = new Set((F.identity.unlocks.deeds) || []); r.tries++;
    if (win && R.whole && !R.deaths) r.deathless = 1;
    if (rank && (!r.bestPlace || rank < r.bestPlace)) r.bestPlace = rank;
    return open(p).filter(k => !before.has(k)).map(k => { const d = DEEDS.find(q => q[0] === k); return 'UNLOCKED: ' + d[2]; });
  }
  // what each deed wins, drawn on plain arms
  const plain = { shield: 0, banner: 0, pattern: 0, palette: 5, border: 0, crest: 0, first: 'SHIELD', second: null, third: null };
  function art(key) {
    const word = FORGE_PRIZES.find(w => w[3] === key); if (word) return { kind: 'seal', her: { ...plain, first: ForgeWords.family(word[0]).emblem } };
    const at = (L, f) => L.findIndex(f), b = at(HER.borders, q => q[2] === key), c = at(HER.crests, q => q[2] === key), n = at(HER.banners, q => Array.isArray(q) && q[1] === key);
    if (b >= 0) return { kind: 'seal', her: { ...plain, border: b } };
    if (c >= 0) return { kind: 'seal', her: { ...plain, crest: c } };
    if (n >= 0) return { kind: 'banner', her: { ...plain, banner: n } };
    return { kind: 'seal', her: { ...plain, first: 'GEM' } };
  }
  // every deed, as the best of the saved Fellowships has it
  function gallery() {
    const saved = [0, 1, 2].map(i => Characters.get(i)).filter(p => p && p.fw && p.fw.total), got = saved.map(p => open(p));
    return DEEDS.map(([key, what, reward, at]) => { const on = got.some(L => L.includes(key)), far = saved.map(p => at(p.fw)).sort((a, b) => b[0] - a[0])[0]; return { key, what, reward, on, have: far ? far[0] : 0, need: far ? far[1] : at({ total: { done: 0 } })[1] }; });
  }
  return { DEEDS, art, gallery, open, stage, close, rec, count, progress: (p, key) => DEEDS.find(d => d[0] === key)[3](p.fw) };
})();
