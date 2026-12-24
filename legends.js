'use strict';
// ===== The Path of Legends: three skill branches per warrior =====
// Rules only: everything here also runs without a screen. The pictures and the Training Grounds are in legends-art.js.
// A warrior carries skills (p.tl) only in the Endless Expedition and the Haunted Crypt: arm() puts them there. Every other mode never sees them.
//
// One skill: id, n (name), say (one line), fx (which effect below), v (its strength at rank 1, 2, 3), txt (what a strength means), demo (the little scene)
const LEGENDS = { points: 50, every: 2, ranks: 3, refund: 20, most: 1.6, least: .4, rows: [0, 1, 1, 2, 3, 3, 4, 5, 5, 6], gate: [0, 1, 3, 5, 8, 11, 15], needs: [[], [0], [0], [1, 2], [3], [3], [4, 5], [6], [6], [7, 8]] };
const tpct = v => Math.round(v * 100) + '%';
const TREES = {
  5: [
    { n: 'CRUSADER', skills: [
      { id: 'heavy', n: 'HEAVY HAMMER', say: 'A HEAVIER HEAD ON THE HAMMER', fx: 'melee', v: [.05, .1, .15], txt: v => '+' + tpct(v) + ' WEAPON DAMAGE', demo: { hit: 1 } },
      { id: 'smite', n: 'SMITE', say: 'THE DEAD FEAR THE LIGHT', fx: 'undead', v: [.08, .16, .25], txt: v => '+' + tpct(v) + ' DAMAGE TO UNDEAD', demo: { hit: 1, holy: 1 } },
      { id: 'crush', n: 'CRUSHING BLOW', say: 'CHARGED BLOWS SEND FOES FLYING', fx: 'kb', v: [1, 2, 2], txt: (v, r) => 'CHARGED BLOWS PUSH ' + v + ' FARTHER' + (r === 3 ? ' AND STUN' : ''), demo: { hit: 1, push: 1 } },
      { id: 'steel', n: 'SACRED STEEL', say: 'THE HAMMER REACHES FARTHER', fx: 'reach', v: [1, 2, 3], txt: v => ['CHARGED BLOWS REACH 1 TILE FARTHER', 'EVERY BLOW REACHES 1 TILE FARTHER', 'AND STRIKES BESIDE ITS TIP'][v - 1], demo: { hit: 1, long: 1 } },
      { id: 'fury', n: 'RIGHTEOUS FURY', say: 'EACH HIT SPEEDS THE NEXT', fx: 'haste', v: [.08, .15, .22], txt: v => tpct(v) + ' FASTER FOR 2 SEC AFTER A HIT', demo: { hit: 3 } },
      { id: 'wave', n: 'SHOCKWAVE', say: 'CHARGED BLOWS SPLIT THE GROUND', fx: 'wave', v: [[2, .3], [3, .4], [4, .5]], txt: v => 'A WAVE OF ' + v[0] + ' TILES, ' + tpct(v[1]) + ' DAMAGE', demo: { hit: 1, wave: 1 } },
      { id: 'fire', n: 'DIVINE FIRE', say: 'THE HAMMER SETS FOES ALIGHT', fx: 'burn', v: [3, 5, 7], txt: v => v + ' DAMAGE A SECOND FOR 3 SEC', demo: { hit: 1, burn: 1 } },
      { id: 'exec', n: 'EXECUTION', say: 'NO MERCY FOR THE WOUNDED', fx: 'low', v: [.12, .22, .35], txt: v => '+' + tpct(v) + ' DAMAGE BELOW 35% HEALTH', demo: { hit: 1, low: 1 } },
      { id: 'echo', n: 'HEAVENLY HAMMER', say: 'A SPECTRAL HAMMER FOLLOWS', fx: 'echo', v: [.25, .35, .45], txt: v => 'CHARGED BLOWS STRIKE AGAIN FOR ' + tpct(v), demo: { hit: 1, echo: 1 } },
      { id: 'wrath', n: 'WRATH OF HEAVEN', say: 'PILLARS OF HOLY LIGHT', fx: 'pillars', v: [1, 2, 3], txt: v => 'CHARGED BLOWS CALL ' + v + (v > 1 ? ' PILLARS' : ' PILLAR') + ' OF LIGHT', demo: { hit: 1, pillars: 1 } }
    ] },
    { n: 'DIVINE GUARDIAN', skills: [
      { id: 'armor', n: 'REINFORCED ARMOR', say: 'PLATE UPON PLATE', fx: 'dr', v: [.03, .06, .1], txt: v => tpct(v) + ' LESS HARM', demo: { hurt: 1 } },
      { id: 'tower', n: 'TOWER SHIELD', say: 'A SHIELD THAT DOES NOT TIRE', fx: 'block', v: [.12, .24, .36], txt: v => 'BLOCKING COSTS ' + tpct(v) + ' LESS GUARD', demo: { guard: 1, arrow: 1 } },
      { id: 'fort', n: 'FORTITUDE', say: 'A STRONGER HEART', fx: 'hp', v: [20, 40, 60], txt: v => '+' + v / 20 + (v > 20 ? ' HEARTS' : ' HEART'), demo: { hearts: 1 } },
      { id: 'steady', n: 'STEADFAST', say: 'NOTHING MOVES YOU', fx: 'steady', v: [.4, .7, 1], txt: v => v >= 1 ? 'YOU CANNOT BE PUSHED' : 'PUSHED ' + tpct(v) + ' LESS', demo: { hurt: 1, steady: 1 } },
      { id: 'bash', n: 'SHIELD BASH', say: 'LET GO OF GUARD TO STRIKE', fx: 'bash', v: [10, 16, 22], txt: v => v + ' DAMAGE WHEN YOU LOWER THE SHIELD', demo: { guard: 1, bash: 1 } },
      { id: 'mirror', n: 'DIVINE REFLECTION', say: 'ARROWS FLY HOME', fx: 'reflect', v: [.35, .65, 1], txt: v => tpct(v) + ' OF BLOCKED SHOTS FLY BACK', demo: { guard: 1, arrow: 1, back: 1 } },
      { id: 'sanct', n: 'SANCTUARY', say: 'FRIENDS NEAR YOU ARE SAFER', fx: 'aura', v: [.08, .14, .2], txt: v => 'COMPANIONS NEAR YOU TAKE ' + tpct(v) + ' LESS', demo: { ally: 1, aura: 1 } },
      { id: 'stand', n: 'LAST STAND', say: 'STRONGEST WHEN IT IS DARKEST', fx: 'stand', v: [.15, .25, .35], txt: v => tpct(v) + ' LESS HARM BELOW 35% HEALTH', demo: { hurt: 1, last: 1 } },
      { id: 'angel', n: 'GUARDIAN ANGEL', say: 'ONCE PER EXPEDITION', fx: 'angel', v: [.2, .4, .6], txt: v => 'A FATAL BLOW LEAVES YOU ' + tpct(v) + ' HEALTH', demo: { angel: 1 } },
      { id: 'dome', n: 'DIVINE FORTRESS', say: 'YOUR GUARD COVERS THE FELLOWSHIP', fx: 'dome', v: [2, 3, 4], txt: v => 'YOUR SHIELD TAKES BLOWS WITHIN ' + v + ' TILES', demo: { guard: 1, ally: 1, dome: 1 } }
    ] },
    { n: 'HEALER', skills: [
      { id: 'medit', n: 'MEDITATION', say: 'A QUIET MIND', fx: 'regen', v: [.6, 1.2, 2], txt: v => '+' + v + ' MANA A SECOND', demo: { mana: 1 } },
      { id: 'heart', n: 'BLESSED HEART', say: 'HEARTS DO MORE FOR YOU', fx: 'heart', v: [5, 10, 15], txt: v => 'HEARTS HEAL ' + v + ' MORE', demo: { pickup: 1 } },
      { id: 'rest', n: 'RESTORATION', say: 'WOUNDS CLOSE WHEN ALL IS CALM', fx: 'rest', v: [[1, .6], [1.5, .8], [2, 1]], txt: v => 'HEAL ' + v[0] + ' A SECOND, UP TO ' + tpct(v[1]), demo: { rest: 1 } },
      { id: 'pulse', n: 'HEALING PULSE', say: 'HOLY PULSE MENDS FRIENDS', fx: 'pulse', v: [10, 16, 24], txt: v => 'HOLY PULSE HEALS COMPANIONS ' + v, demo: { ally: 1, pulse: 1 } },
      { id: 'pure', n: 'PURIFICATION', say: 'HOLY PULSE WASHES EVIL AWAY', fx: 'cleanse', v: [1, 2, 3], txt: v => ['CURES YOUR POISON, ICE AND ROOTS', 'CURES YOUR COMPANIONS TOO', 'AND GUARDS AGAINST MORE FOR 3 SEC'][v - 1], demo: { ally: 1, pulse: 1, pure: 1 } },
      { id: 'share', n: 'SHARED BLESSING', say: 'ONE HEART FOR EVERYONE', fx: 'share', v: [.4, .7, 1], txt: v => 'COMPANIONS GET ' + tpct(v) + ' OF YOUR HEARTS', demo: { ally: 1, pickup: 1 } },
      { id: 'ground', n: 'SACRED GROUND', say: 'DIVINE JUDGMENT HALLOWS THE FLOOR', fx: 'ground', v: [[4, 3], [5, 4], [6, 5]], txt: v => 'HEALS ' + v[1] + ' A SECOND FOR ' + v[0] + ' SEC', demo: { ally: 1, ground: 1 } },
      { id: 'redeem', n: 'REDEMPTION', say: 'BACK ON YOUR FEET', fx: 'revive', v: [.25, .45, .6], txt: v => 'REVIVE COMPANIONS ' + tpct(v) + ' FASTER', demo: { fallen: 1 } },
      { id: 'miracle', n: 'MIRACLE', say: 'SOMETIMES, DEATH LOOKS AWAY', fx: 'miracle', v: [.12, .2, .3], txt: v => tpct(v) + ' CHANCE TO SAVE A DYING COMPANION', demo: { ally: 1, angel: 1 } },
      { id: 'raise', n: 'RESURRECTION', say: 'ONCE PER EXPEDITION', fx: 'raise', v: [.4, .6, .8], txt: v => 'A FALLEN COMPANION RISES WITH ' + tpct(v), demo: { fallen: 1, ray: 1 } }
    ] }
  ]
};
const LASTING = { dr: 1, hp: 1, regen: 1 };   // simply added to what the warrior is; everything else acts at its own moment

const Legends = {
  has: cls => !!TREES[cls],
  find(cls, id) { for (const [b, B] of TREES[cls].entries()) { const i = B.skills.findIndex(s => s.id === id); if (i >= 0) return { b, i, s: B.skills[i] }; } return null; },
  // points come from the level alone. Whoever trained under the old rules never has fewer than they had spent
  points: m => Math.min(LEGENDS.points, Math.max(Math.floor(m.level / LEGENDS.every), Math.min(5, m.rank | 0))),
  spent: m => Object.values(m.tree || {}).reduce((a, r) => a + r, 0),
  free: m => Math.max(0, Legends.points(m) - Legends.spent(m)),
  waiting(p, cls) { const m = Fellow.entry(p, cls); return Legends.has(cls) ? Legends.free(m) : m.rank < 5 ? Math.min(m.sp, 5 - m.rank) : 0; },   // points that can be spent now, old branch or new
  inBranch: (m, cls, b) => TREES[cls][b].skills.reduce((a, s) => a + ((m.tree || {})[s.id] || 0), 0),
  // why a skill cannot be learned now; '' when it can
  why(m, cls, id) {
    const f = Legends.find(cls, id); if (!f) return 'UNKNOWN'; const T_ = m.tree || {}, S = TREES[cls][f.b].skills, need = LEGENDS.needs[f.i], gate = LEGENDS.gate[LEGENDS.rows[f.i]];
    if ((T_[id] || 0) >= LEGENDS.ranks) return 'MASTERED';
    if (need.length && !need.some(k => T_[S[k].id] > 0)) return 'NEEDS ' + need.map(k => S[k].n).join(' OR ');
    if (Legends.inBranch(m, cls, f.b) < gate) return 'NEEDS ' + gate + ' POINTS IN ' + TREES[cls][f.b].n;
    return Legends.free(m) > 0 ? '' : Legends.spent(m) >= LEGENDS.points ? 'ALL ' + LEGENDS.points + ' POINTS SPENT' : 'NEXT POINT AT LEVEL ' + Legends.nextAt(m);
  },
  nextAt: m => Math.min(QCFG.maxLevel, (Legends.spent(m) + 1) * LEGENDS.every),
  learn(p, cls, id) { const m = Fellow.entry(p, cls); Legends.clean(m, cls); if (Legends.why(m, cls, id)) return false; m.tree = Object.assign({}, m.tree, { [id]: ((m.tree || {})[id] || 0) + 1 }); SaveManager.save(); return true; },
  cost: m => Legends.spent(m) * LEGENDS.refund,
  reset(p, cls) { const m = Fellow.entry(p, cls), c = Legends.cost(m); if (!c || p.fw.bank < c) return false; p.fw.bank -= c; p.gold = p.fw.bank; m.tree = {}; SaveManager.save(); return true; },
  // a tree from a file, a code or the cloud: keep only what could really have been learned, in an order that allows it
  clean(m, cls) {
    const want = m.tree; if (!want) return m; const ok = {}, look = { level: m.level, rank: m.rank, tree: ok }; if (typeof want !== 'object' || Array.isArray(want)) { m.tree = {}; return m; }
    for (let go = true; go;) { go = false; for (const B of TREES[cls]) for (const s of B.skills) { const r = Number.isInteger(want[s.id]) ? Math.min(LEGENDS.ranks, want[s.id]) : 0; while ((ok[s.id] || 0) < r && !Legends.why(look, cls, s.id)) { ok[s.id] = (ok[s.id] || 0) + 1; go = true; } } }
    if (Object.keys(want).length !== Object.keys(ok).length || Object.keys(ok).some(k => ok[k] !== want[k])) m.tree = ok; return m;
  },
  // what the skills are worth: { effect: strength } of everything learned
  worth(m, cls) { const out = {}; if (!Legends.has(cls) || !m.tree) return out; Legends.clean(m, cls); for (const B of TREES[cls]) for (const s of B.skills) { const r = m.tree[s.id]; if (r) { out[s.fx] = s.v[r - 1]; if (s.fx === 'kb') out.kbStun = r >= 3; } } return out; },
  bonus(m, cls, out) { const w = Legends.worth(m, cls); for (const k in LASTING) if (w[k]) out[k] += w[k]; return out; },

  // ---------- in the maze ----------
  arm(p, q) { const w = Legends.worth(Fellow.entry(p, q.cls), q.cls); for (const k in LASTING) delete w[k]; delete q.tl; if (Object.keys(w).length) { q.tl = w; G.legend = true; } else if (G.legend) G.legend = G.players.some(o => o.tl); },
  party: () => G.players.filter(q => q.team === 0),
  near: (p, tiles) => Legends.party().filter(q => q !== p && q.alive && !q.escaped && Math.hypot(q.x - p.x, q.y - p.y) <= tiles * TS),
  run: () => G.adv ? G.adv.run : Expedition.hero && Expedition.hero.fw.run,
  // true the first time in this expedition
  once(p, what) { const R = Legends.run(); if (!R) return false; const k = p.cls + what; if (R.once && R.once[k]) return false; R.once = Object.assign({}, R.once, { [k]: 1 }); return true; },
  mend(q, n, say) { if (!q.alive || q.hp >= q.maxhp || !(n > 0)) return false; q.hp = Math.min(q.maxhp, q.hp + n); if (say) floatText(q.x, q.y - 14, '+' + Math.round(n), 2); return true; },
  glow(q) { G.fx.push({ k: 'el', x: q.x, y: q.y, c: 5, r: 3, t: .35, d: .35 }); },

  // --- attacking ---
  shape(p, ab) { // a copy of the attack with a longer reach and a harder push
    const w = p.tl, blow = ab.cat === 'normal' || ab.cat === 'charged'; if (!blow || ab.g !== 'melee' || ab.slot === 'equip') return ab; const o = Object.assign({}, ab), big = ab.cat === 'charged';
    if (w.reach && (big || w.reach >= 2)) o.r += 1; if (w.kb && big) { o.kb = (o.kb || 0) + w.kb; if (w.kbStun) o.st = Object.assign({}, o.st, { stun: .5 }); } return o;
  },
  // how much harder this blow lands on this foe
  power(p, atk, e) {
    if (e.isPlayer || e.minion || atk.U) return 1; const w = p.tl, c = atk.ab.cat; let k = 1;
    if (w.melee && (c === 'normal' || c === 'charged')) k += w.melee; if (w.undead && UNDEAD[e.id]) k += w.undead; if (w.low && e.hp < e.maxhp * .35) k += w.low;
    return Math.min(LEGENDS.most, k);
  },
  extra: (atk, part, more) => Object.assign(childAtk(atk, part, Object.assign({ skill: 1 }, more)), { hit: new Set(), U: undefined }),   // a blow a skill adds. It never sets off another skill
  landed(p, atk, e) {
    if (atk.ab.skill || atk.ab.guard_ || atk.U || e.isPlayer || e.minion) return; const c = atk.ab.cat; if (c !== 'normal' && c !== 'charged') return;
    if (p.tl.haste) p.furyT = 2; if (p.tl.burn && G.enemies.includes(e) && !e.b.fireImm) e.holyB = { t: 3, n: 1, d: p.tl.burn, own: p };
  },
  pace(p, ab) { return p.furyT > 0 && p.tl.haste && (ab.cat === 'normal' || ab.cat === 'charged') ? 1 - p.tl.haste : 1; },
  // everything that follows a swing or a spell
  swung(p, slot, ab, atk) {
    const w = p.tl, x = tx(p), y = ty(p), d = aimOf(p), later = (t, fn) => { const g = G; G.acts.push({ t, fn: () => { if (G === g) fn(); } }); };
    if (ab.g === 'melee' && ab.slot !== 'equip' && (ab.cat === 'normal' || ab.cat === 'charged')) {
      const f = frontTiles(p, ab.r, false).tiles, tip = f[f.length - 1];
      if (w.reach >= 3 && f.length > 1) { const L = [1, -1].map(s => [tip[0] - DY[d] * s, tip[1] + DX[d] * s]).filter(([a, b]) => !solidT(a, b)); hitArea(atk, L, p.x, p.y); if (L.length) G.fx.push({ k: 'zone', tiles: L, t: .12 }); }
      if (ab.cat === 'charged') {
        if (w.wave) { const L = lineTiles(tip[0], tip[1], d, w.wave[0]).tiles; if (L.length) later(.12, () => { const a = childAtk(atk, w.wave[1], { skill: 1 }); hitArea(a, L, tip[0] * TS + 8, tip[1] * TS + 8, true); G.fx.push({ k: 'crk', tiles: L, d, c: 5, w: 'bolt', t: .6, d_: .6 }); sfx('slam'); }); }
        if (w.echo) { const X = p.x, Y = p.y; later(.38, () => { hitArea(Legends.extra(atk, w.echo), f, X, Y, true); G.fx.push({ k: 'slash', x: X, y: Y, d, t: .24, dur: .24, w: 'hammer', flip: 1, pw: 5, len: ab.r, cls: 5 }, { k: 'zone', tiles: f.slice(1), t: .2 }); sfx('swing'); }); }
        if (w.pillars && !(p.wrathT > 0)) {
          const L = G.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 5.5 * TS && sightClear(x, y, tx(e), ty(e))).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, w.pillars).map(e => [tx(e), ty(e)]);
          if (L.length) { p.wrathT = 3; G.warns.push({ tiles: L, t: .5 }); later(.5, () => { const a = Legends.extra(atk, .4); hitArea(a, L, p.x, p.y, true); for (const [a_, b_] of L) G.fx.push({ k: 'splat', x: a_ * TS + 8, y: b_ * TS + 8, c: 5, w: 'light', t: .55, d: .55 }, { k: 'wv', x: a_ * TS + 8, y: b_ * TS + 8, r: 1, c: 5, t: .35, d: .35 }); sfx('heart'); }); }
        }
      }
    }
    if (slot === 'magic' && (w.pulse || w.cleanse)) {
      const L = Legends.near(p, 3); if (w.pulse) for (const q of L) if (Legends.mend(q, w.pulse, 1)) Legends.glow(q);
      if (w.cleanse) for (const q of w.cleanse >= 2 ? [p].concat(L) : [p]) { q.poison = q.slow = q.chill = q.root = q.frozen = 0; if (w.cleanse >= 3) q.ccRes = Math.max(q.ccRes || 0, 3); }
    }
    if (slot === 'cmagic' && ab.cat !== 'ult' && w.ground) { (G.holy || (G.holy = [])).push({ x: x * TS + 8, y: y * TS + 8, t: w.ground[0], d: w.ground[0], n: 1, v: w.ground[1] }); sfx('heart'); }
  },

  // --- being struck ---
  taken(t, d) {
    let k = 1; if (t.tl && t.tl.stand && t.hp < t.maxhp * .35) k *= 1 - t.tl.stand;
    if (t.team === 0) { let a = 0; for (const q of G.players) if (q !== t && q.tl && q.tl.aura && q.alive && !q.escaped && allied(q, t) && Math.hypot(q.x - t.x, q.y - t.y) <= 2.5 * TS) a = Math.max(a, q.tl.aura); k *= 1 - a; }
    return k < 1 ? Math.max(1, Math.round(d * Math.max(LEGENDS.least, k))) : d;
  },
  // asked at the moment of death: true when somebody is spared
  spared(t, kind) {
    if (t.team !== 0 || G.over) return false; let hp = 0, say = '';
    if (t.tl && t.tl.angel && Legends.once(t, 'angel')) { hp = t.tl.angel; say = 'GUARDIAN ANGEL'; }
    else if (!(t.miraT > G.time)) { const by = G.players.find(q => q !== t && q.tl && q.tl.miracle && q.alive && !q.escaped && allied(q, t)); if (by) { t.miraT = G.time + 30; if (Math.random() < by.tl.miracle) { hp = .25; say = 'A MIRACLE'; } } }   // one throw of the dice every half minute
    if (!hp) return false;
    t.alive = true; t.hp = Math.max(1, Math.round(t.maxhp * hp)); t.inv = Math.max(t.inv, 2); t.envCd = 1.5; t.poison = 0; t.frozen = 0; if (kind === 'void') rescue(t);
    G.fx.push({ k: 'ring', x: t.x, y: t.y, t: .35 }, { k: 'splat', x: t.x, y: t.y, c: 5, w: 'light', t: .8, d: .8 }); floatText(t.x, t.y - 18, say + '!', 2); sfx('perfect_block'); return true;
  },
  push: (t, n) => t.tl && t.tl.steady ? Math.round(n * (1 - t.tl.steady)) : n,
  release(p) { // the shield comes down on whoever stands in front of it
    if (!p.tl.bash || p.bashT > 0 || p.frozen > 0) return; const L = frontTiles(p, 1, false).tiles, n = p.tl.bash; if (!hostiles(p).some(e => L.some(([a, b]) => overTile(e, a, b)))) return; p.bashT = 1.5;
    const ab = { id: 'shield_bash', n: 'SHIELD BASH', g: 'melee', d: n, r: 1, cat: 'normal', slot: 'normal', rank: 0, kb: 1, cap: [40, 30], skill: 1, st: { stun: .3 } };
    hitArea({ n: ++atkSerial, own: p, ab, d: n, dm: n, dr: Math.round(n * .6), mul: p.dmgMul || 1, dir: p.dir, hit: new Set(), healed: 0 }, L, p.x, p.y); G.fx.push({ k: 'zone', tiles: L, t: .15 }, { k: 'wv', x: p.x + DX[p.dir] * 10, y: p.y + DY[p.dir] * 10, r: 1, c: 5, t: .25, d: .25 }); lunge(p, 1); sfx('slam');
  },
  covers: (p, t) => !!(p.tl && p.tl.dome && Math.hypot(p.x - t.x, p.y - t.y) <= p.tl.dome * TS),

  // --- hearts and friends ---
  // a heart touched by someone with these skills. False: nobody here needs it
  heart(p) {
    const n = 20 + (p.tl.heart || 0), L = p.tl.share ? Legends.near(p, 8).filter(q => q.hp < q.maxhp) : []; if (p.hp >= p.maxhp && !L.length) return false;
    Legends.mend(p, n, 1); for (const q of L) if (Legends.mend(q, n * p.tl.share, 1)) Legends.glow(q); sfx('heart'); return true;
  },
  reviveT: q => 2 * (1 - (q && q.tl && q.tl.revive || 0)),

  // --- as time passes, once per warrior and once for the maze ---
  timers(p, dt) {
    for (const k of ['furyT', 'wrathT', 'bashT', 'mercyT']) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
    if (p.tl.rest && p.alive) { p.calmT = p.hp < (p.calmHp || 0) || G.enemies.some(e => e.aware && Math.hypot(e.x - p.x, e.y - p.y) < 6 * TS) ? 0 : (p.calmT || 0) + dt; if (p.calmT > 4 && p.hp < p.maxhp * p.tl.rest[1]) p.hp = Math.min(p.maxhp * p.tl.rest[1], p.hp + p.tl.rest[0] * dt); p.calmHp = p.hp; }
    // a companion with Healing Pulse looks after the others
    if (p.ai && p.tl.pulse && !p.aw && !(p.mercyT > 0) && p.alive && p.mana >= 25 && p.cd <= 0 && p.frozen <= 0 && !p.blocking && Legends.near(p, 3).some(q => q.hp < q.maxhp * .6)) { p.mercyT = 4; useAbility(p, 'magic'); }
  },
  world(dt) {
    for (const e of G.enemies.slice()) if (e.holyB) { const b = e.holyB; b.t -= dt; b.n -= dt; if (b.n <= 0) { b.n += 1; hurt(e, b.d, e.x, e.y, b.own, 'holy', 0, { hp: true, cat: 'normal', cap: b.d }); G.fx.push({ k: 'spark', x: e.x, y: e.y - 4, t: .15 }); } if (b.t <= 0) e.holyB = null; }
    if (G.holy) { for (const h of G.holy) { h.t -= dt; h.n -= dt; if (h.n <= 0) { h.n += 1; for (const q of Legends.party()) if (q.alive && !q.escaped && Math.hypot(q.x - h.x, q.y - h.y) <= 2.3 * TS) Legends.mend(q, h.v, 1); } } G.holy = G.holy.filter(h => h.t > 0); }
    for (const q of Legends.party()) {
      if (q.alive || q.escaped) { q.downT = 0; continue; } q.downT = (q.downT || 0) + dt; if (q.downT < 2.5) continue;
      const by = G.players.find(o => o !== q && o.tl && o.tl.raise && o.alive && !o.escaped && o.team === 0); if (!by || !Legends.once(by, 'raise')) continue;
      q.x = q.px = q.safeX = by.x; q.y = q.py = q.safeY = by.y; Expedition.raise(q, by.tl.raise, 'RESURRECTED!'); G.fx.push({ k: 'splat', x: q.x, y: q.y, c: 5, w: 'light', t: .9, d: .9 }, { k: 'wv', x: q.x, y: q.y, r: 2, c: 5, t: .6, d: .6 }); announce(CLASSES[q.cls].name + ' RISES AGAIN!', 2.5);
    }
  }
};
