'use strict';
// ============================================================================
// QUEST MODE FOUNDATION  (Phase A)
//   - GameModes: data-driven rules, so Arcade and Quest share one engine
//   - SaveManager: versioned, checksummed, power-loss-safe saves with backup + migration
//   - Characters: persistent warrior profiles (3 slots)
//   - Experience: configurable XP curve, skill points, anti-farming
// Quest progression NEVER affects Arcade matches: newGame() only reads a profile when the mode says so.
// ============================================================================
const GameModes = {
  arcade: { id: 'arcade', progression: false, persistent: false },   // equal starting conditions
  quest: { id: 'quest', progression: true, persistent: true }
};

const QCFG = {
  maxLevel: 100,                                 // the Path of Legends: 50 skill points, one every two levels
  xpCurve: lvl => Math.round(40 * Math.pow(lvl, 1.08)),   // XP needed to go from lvl -> lvl+1
  spPerLevel: 1, spBonusEvery: 5,                // +1 skill point per level, +1 extra at every 5th
  hpBase: 10, hpPerStep: 2, hpStepEvery: 6,      // +1 heart every 6 levels (5 -> 10 hearts at 30); no damage inflation
  tierXP: [0, 6, 12, 25, 60, 150],               // XP by monster tier 1..5
  decayAfter: 15, decayMul: .5, sessionCap: 900, // anti-farming: repeat kills fade, hard cap per session
  deathGoldLoss: .10,                            // % of unbanked gold lost on death
  costumeLevels: [1, 5, 15, 30],                 // level needed for costume I..IV
  slots: 3
};

const SaveManager = (() => {
  const KEY = 'mm_quest', TMP = 'mm_quest_tmp', BAK = 'mm_quest_bak', VERSION = 2;
  const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: k => { try { localStorage.removeItem(k); } catch (e) { } } };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const blank = () => ({ ver: VERSION, rev: 0, slots: [null, null, null], meta: { costumes: {}, bestiary: {} } });
  // ---- migrations: each takes version n data and returns n+1 ----
  const MIG = {
    1: d => { d.meta = d.meta || { costumes: {}, bestiary: {} }; d.slots = (d.slots || []).map(p => p && Object.assign({ gold: 0, bank: 0, inv: [], equip: {}, learned: [], quest: {}, stats: {} }, p)); d.ver = 2; return d; }
  };
  const migrate = d => { while (d.ver < VERSION) { const m = MIG[d.ver]; if (!m) return null; d = m(d); } return d; };
  const validProfile = p => p && typeof p === 'object' && typeof p.id === 'string' && Number.isInteger(p.cls) && p.cls >= 0 && p.cls < 16 &&
    Number.isInteger(p.level) && p.level >= 1 && p.level <= 999 && Number.isFinite(p.xp) && p.xp >= 0 && Number.isFinite(p.gold) && p.gold >= 0;
  const validate = d => { if (!d || typeof d !== 'object' || !Number.isInteger(d.ver) || !Array.isArray(d.slots)) return null; d = migrate(d); if (!d) return null; d.slots = d.slots.slice(0, QCFG.slots); while (d.slots.length < QCFG.slots) d.slots.push(null); d.slots = d.slots.map(p => validProfile(p) ? p : null); d.rev = Number.isInteger(d.rev) ? d.rev : 0; d.meta = d.meta || { costumes: {}, bestiary: {} }; return d; };
  const parse = raw => { if (!raw) return null; try { const w = JSON.parse(raw); if (!w || typeof w.body !== 'string' || hash(w.body) !== w.sum) return null; return validate(JSON.parse(w.body)); } catch (e) { return null; } };
  const pack = d => { const body = JSON.stringify(d); return JSON.stringify({ sum: hash(body), body }); };
  let data = null, lastErr = '';
  function load() {
    // the newest valid copy wins; a half-written file fails its checksum and is ignored
    const c = [parse(LS.get(KEY)), parse(LS.get(TMP)), parse(LS.get(BAK))].filter(Boolean).sort((a, b) => b.rev - a.rev);
    data = c[0] || blank(); return data;
  }
  function save() {
    if (!data) load(); data.rev++; data.ver = VERSION;
    const s = pack(data), old = LS.get(KEY);
    if (!LS.set(TMP, s)) { lastErr = 'SAVE FAILED'; return false; }          // 1: complete copy first
    if (old && parse(old)) LS.set(BAK, old);                                  // 2: keep previous good save
    if (!LS.set(KEY, s)) { lastErr = 'SAVE FAILED'; return false; }          // 3: swap in
    lastErr = ''; return true;   // TMP stays as a second full copy of the newest save
  }
  return { load, save, get data() { return data || load(); }, get err() { return lastErr; }, _hash: hash, _pack: pack, _parse: parse, KEY, TMP, BAK, VERSION };
})();

const Experience = {
  need: lvl => lvl >= QCFG.maxLevel ? Infinity : QCFG.xpCurve(lvl),
  maxhp: lvl => Math.min(20, QCFG.hpBase + QCFG.hpPerStep * Math.floor((lvl - 1) / QCFG.hpStepEvery)),
  spForLevel: lvl => QCFG.spPerLevel + (lvl % QCFG.spBonusEvery === 0 ? 1 : 0),
  // returns [levels gained]; xp is clamped at the level cap
  add(p, amt) {
    const gained = []; if (!(amt > 0)) return gained;
    p.xp += Math.floor(amt);
    while (p.level < QCFG.maxLevel && p.xp >= Experience.need(p.level)) { p.xp -= Experience.need(p.level); p.level++; p.sp += Experience.spForLevel(p.level); gained.push(p.level); }
    if (p.level >= QCFG.maxLevel) p.xp = Math.min(p.xp, 0);
    return gained;
  },
  unlockedCostumes: p => QCFG.costumeLevels.map((l, i) => p.level >= l && (i < 3 || (p.quest && p.quest.mastery)))
};

const Characters = {
  create(slot, cls, cos) {
    const d = SaveManager.data, p = {
      id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: CLASSES[cls].name, cls, cos: cos | 0, level: 1, xp: 0, sp: 0, spent: 0, gold: 0, bank: 0,
      learned: [], equip: {}, inv: [], quest: {}, stats: { kills: 0, deaths: 0, matches: 0, playtime: 0 }, created: Date.now()
    };
    d.slots[slot] = p; SaveManager.save(); return p;
  },
  remove(slot) { SaveManager.data.slots[slot] = null; return SaveManager.save(); },
  get: slot => SaveManager.data.slots[slot]
};

// ---------- a Quest session: only exists inside a Quest match ----------
const QuestSession = {
  cur: null,
  begin(slot) { const p = Characters.get(slot); if (!p) return null; this.cur = { slot, p, xp: 0, gold: 0, levels: [], kills: {}, lost: 0, done: false, startLevel: p.level, newMon: [] }; return this.cur; },
  xpFor(e, S) {
    const tier = (e.b && e.b.tier) || 1, key = e.b ? e.b.name : '?'; let x = QCFG.tierXP[Math.min(5, tier)] || 6;
    const n = S.kills[key] = (S.kills[key] || 0) + 1;
    if (n > QCFG.decayAfter) x = Math.max(1, Math.floor(x * QCFG.decayMul));   // farming the same monster pays half
    if (e.summoned || e.spawnedByPlayer) x = 0;                                  // player-made minions pay nothing
    return Math.max(0, Math.min(x, QCFG.sessionCap - S.xp));
  },
  onKill(e) {
    const S = this.cur; if (!S || S.done) return;
    const x = this.xpFor(e, S), key = e.b ? e.b.name : '?', best = SaveManager.data.meta.bestiary;
    const rec = best[key] || (best[key] = { seen: 0, kills: 0 }); if (!rec.kills) S.newMon.push(key); rec.kills++; rec.seen = Math.max(1, rec.seen);
    S.p.stats.kills++;
    if (x > 0) { S.xp += x; const g = Experience.add(S.p, x); if (g.length) { S.levels.push(...g); try { sfx('win'); announce('LEVEL ' + g[g.length - 1] + '!', 2.2); } catch (er) { } SaveManager.save(); } }
  },
  onDeath(pl) { const S = this.cur; if (!S || S.done) return; S.lost += Math.floor(Math.floor(pl.score / 25) * QCFG.deathGoldLoss); },
  finish(G) {
    const S = this.cur; if (!S || S.done) return S; S.done = true;
    const me = G.players[0]; S.gold = Math.max(0, Math.floor((me ? me.score : 0) / 25) - S.lost);
    S.p.gold += S.gold; S.p.stats.matches++; S.p.stats.deaths += me ? me.stats.deaths : 0;
    const m = SaveManager.data.meta.costumes; const c = Experience.unlockedCostumes(S.p).filter(Boolean).length; m[S.p.cls] = Math.max(m[S.p.cls] || 1, c);
    SaveManager.save(); return S;
  }
};

SaveManager.load();
