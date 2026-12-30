'use strict';
// ===== The Path of Legends: three skill branches per warrior =====
// Rules only: everything here also runs without a screen. The pictures and the Training Grounds are in legends-art.js.
// A warrior carries skills (p.tl) only in the Endless Expedition: arm() puts them there. Every other mode never sees them.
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
const LASTING = { dmg: 1, dr: 1, hp: 1, regen: 1, guard: 1, speed: 1, aw: 1, life: 1, chest: 1, uses: 1, env: 1, res: 1 };   // simply added to what the warrior is; everything else acts at its own moment
const NOSKILL = [], SHAPED = new WeakMap(), RING8 = [0, 4, 1, 5, 2, 6, 3, 7];
// the moments a conditional skill waits for: p the warrior, e the foe
const WHEN = {
  avenge: p => Legends.party().some(q => q !== p && !q.alive && !q.escaped && q.id < 3), far: (p, e) => Math.hypot(e.x - p.x, e.y - p.y) >= 4 * TS - 4, near: (p, e) => Math.hypot(e.x - p.x, e.y - p.y) <= 2 * TS + 8,
  big: (p, e) => !!(e.boss || e.guardian || e.sz >= 2), armored: (p, e) => !!(e.b && (e.b.armor || e.b.frontArmor || e.b.projRes) || e.fortT > 0 || e.guardUp > 0), held: (p, e) => e.stun > 0 || e.frz > 0 || e.root > 0 || e.chill > 0, back: (p, e) => e.dir >= 0 && e.dir < 4 && DX[e.dir] * (p.x - e.x) + DY[e.dir] * (p.y - e.y) < 0,
  pack: p => Legends.near(p, 4).length > 0 || G.minions.some(m => m.own === p && Math.hypot(m.x - p.x, m.y - p.y) <= 4 * TS), mana: p => p.mana >= 60, rich: p => p.richT > 0, hurt: p => p.hp < p.maxhp * .5, crowd: p => Legends.foes(p, 3).length >= 3,
  undead: (p, e) => !!UNDEAD[e.id], weak: (p, e) => e.hp < e.maxhp * .35, sick: (p, e) => !!(e.wound || e.holyB)
};
const SAFER = { crowd: p => Legends.foes(p, 3).length >= 3, charging: p => p.charge > .12 || p.sCharge > .12, alone: p => !Legends.near(p, 4).length };

const LINK = new WeakMap(), linked = p => { let o = LINK.get(p); if (!o || o.g !== G) LINK.set(p, o = { g: G }); return o; };   // what a warrior's skills remember about foes: only in this maze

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
  worth(m, cls) { const out = {}; if (!Legends.has(cls) || !m.tree) return out; Legends.clean(m, cls); for (const B of TREES[cls]) for (const s of B.skills) { const r = m.tree[s.id]; if (!r) continue; if (s.fx) out[s.fx] = s.v[r - 1]; else { const K = out.K || (out.K = {}); (K[s.k] || (K[s.k] = [])).push({ id: s.id, on: s.on, v: s.v[r - 1] }); } if (s.fx === 'kb') out.kbStun = r >= 3; } return out; },
  bonus(m, cls, out) { const w = Legends.worth(m, cls); for (const k in LASTING) if (w[k]) out[k] += w[k]; return out; },

  // ---------- in the maze ----------
  arm(p, q) { const w = Equip.lend(p, q.cls, Legends.worth(Fellow.entry(p, q.cls), q.cls)); for (const k in LASTING) delete w[k]; delete q.tl; if (Object.keys(w).length) { q.tl = w; G.legend = true; } else if (G.legend) G.legend = G.players.some(o => o.tl); },
  party: () => G.players.filter(q => q.team === 0),
  near: (p, tiles) => Legends.party().filter(q => q !== p && q.alive && !q.escaped && Math.hypot(q.x - p.x, q.y - p.y) <= tiles * TS),
  run: () => G.adv ? G.adv.run : Expedition.hero && Expedition.hero.fw.run,
  // true the first time in this expedition
  once(p, what) { const R = Legends.run(); if (!R) return false; const k = p.cls + what; if (R.once && R.once[k]) return false; R.once = Object.assign({}, R.once, { [k]: 1 }); return true; },
  mend(q, n, say, free) { if (!q.alive || q.hp >= q.maxhp || !(n > 0)) return false; n = Math.min(n, q.maxhp - q.hp); if (!free && !((n = Mods.heal(q, n)) > 0)) return false; q.hp = Math.min(q.maxhp, q.hp + n); if (say) floatText(q.x, q.y - 14, '+' + Math.round(n), 2); return true; },
  glow(q) { G.fx.push({ k: 'el', x: q.x, y: q.y, c: 5, r: 3, t: .35, d: .35 }); },

  // --- attacking ---
  // which button an attack belongs to, and whether a skill speaks of it
  slotOf: ab => ab.slot === 'equip' ? ab.cat : AWAKE_OF[ab.slot] || ab.slot,
  fits(on, ab) { if (ab.cat === 'ult') return false; const s = Legends.slotOf(ab), blow = s === 'normal' || s === 'charged'; return on === s || on === 'all' || on === 'blow' && blow || on === 'spell' && !blow; },
  K: (p, k) => p.tl && p.tl.K && p.tl.K[k] || NOSKILL,
  shape(p, ab) { // a copy of the attack as this warrior has learned to use it. Made once for each set of skills
    let own = SHAPED.get(p.tl); if (!own) SHAPED.set(p.tl, own = new Map()); let o = own.get(ab); if (!o) own.set(ab, o = Legends.reshape(p, ab)); return o;
  },
  reshape(p, ab) {
    if (ab.slot === 'equip' || ab.cat === 'ult') return ab; const w = p.tl, o = Object.assign({}, ab), big = ab.cat === 'charged', K = k => Legends.K(p, k);
    if ((big || ab.cat === 'normal') && ab.g === 'melee') { if (w.reach && (big || w.reach >= 2)) o.r += 1; if (w.kb && big) { o.kb = (o.kb || 0) + w.kb; if (w.kbStun) o.st = Object.assign({}, o.st, { stun: .5 }); } }
    for (const q of K('mod')) for (const [on, add] of q.v) if (Legends.fits(on, ab)) for (const k in add) { if (k === 'st') o.st = Object.assign({}, o.st, add.st); else if (k === 'pierce') o.pierce = (o.pierce || 1) + add.pierce; else if (k === 'home') o.home = add.home; else o[k] = (o[k] || 0) + add[k]; }
    for (const q of K('cd')) if (Legends.fits(q.on, ab)) o.cd *= 1 - q.v;
    for (const q of K('cheap')) if (o.mp && Legends.fits(q.on, ab)) o.mp = Math.round(o.mp * (1 - q.v));
    for (const q of K('draw')) if (o.ch && Legends.slotOf(ab) === (q.on === 'attack' ? 'charged' : 'cmagic')) o.ch *= 1 - q.v;
    if (o.cd) o.cd = Math.max(o.cd, ab.cd * MODS.pace); if (o.ch) o.ch = Math.max(o.ch, ab.ch * MODS.draw); if (o.mp) o.mp = Math.max(o.mp, Math.round(ab.mp * MODS.cost));
    return o;
  },
  // how much harder this blow lands on this foe
  power(p, atk, e) {
    if (e.isPlayer || e.minion || atk.U) return 1; const w = p.tl || NOSKILL, c = atk.ab.cat; let k = 1;
    if (w.melee && (c === 'normal' || c === 'charged')) k += w.melee; if (w.undead && UNDEAD[e.id]) k += w.undead; if (w.low && e.hp < e.maxhp * .35) k += w.low;
    for (const q of Legends.K(p, 'dmg')) if (Legends.fits(q.on, atk.ab) && (!q.v.when || WHEN[q.v.when](p, e))) k += q.v.v;
    if (p.comboN > 0) for (const q of Legends.K(p, 'combo')) if (Legends.fits(q.on, atk.ab)) k += q.v * Math.min(5, p.comboN);
    if (p.ripT > 0 || p.ripN === (atk.cast || atk.n)) for (const q of Legends.K(p, 'riposte')) if (Legends.fits(q.on, atk.ab)) { k += q.v; p.ripT = 0; p.ripN = atk.cast || atk.n; }
    if (!atk.ab.skill) for (const q of Legends.K(p, 'crit')) if (Math.random() < q.v) { k += .5; floatText(e.x, e.y - 24, 'CRITICAL', 2); }
    if (p.team === 0) { k += Legends.lent(p, 'rally', 4); if (e.markT > G.time && e.markBy !== p && (!e.markR || Math.hypot(e.x - p.x, e.y - p.y) <= e.markR * TS)) k += e.markV; let f = 0; for (const g of G.flags || []) if (Math.hypot(g.x - p.x, g.y - p.y) <= 4 * TS) f = Math.max(f, g.b); k += f; }
    if (p.growN > 0) for (const q of Legends.K(p, 'grow')) k += Math.min(q.v.most, q.v.v * p.growN);
    return Mods.power(p.dmgMul || 1, Math.min(LEGENDS.most, k));
  },
  // the best a companion close by lends this warrior
  lent(t, k, tiles) { let b = 0; if (t.team === 0) for (const q of G.players) if (q !== t && q.tl && q.tl.K && q.tl.K[k] && q.alive && !q.escaped && allied(q, t) && Math.hypot(q.x - t.x, q.y - t.y) <= tiles * TS) b = Math.max(b, q.tl.K[k][0].v); return b; },
  foes: (p, tiles) => G.enemies.filter(e => e.hp > 0 && !ours(p, e) && Math.hypot(e.x - p.x, e.y - p.y) <= tiles * TS),
  // once for one press of a button; ready again after some seconds
  first(p, id, atk) { const D = p.did || (p.did = {}); if (D[id] === atk.n) return false; D[id] = atk.n; return true; },
  ready(p, id, wait) { const T_ = p.skT || (p.skT = {}); if (T_[id] > 0) return false; T_[id] = wait; return true; },
  extra: (atk, part, more) => Object.assign(childAtk(atk, Mods.extra(atk, part), Object.assign({ skill: 1 }, more)), { hit: new Set(), U: undefined }),   // a blow a skill adds. It never sets off another skill
  later(t, fn) { const g = G; G.acts.push({ t, fn: () => { if (G === g) fn(); } }); },
  // others near a foe and in its sight, the nearest first
  around: (e, n, tiles) => G.enemies.filter(o => o !== e && o.hp > 0 && !(o.lord >= 0 && o.lord === e.lord) && Math.hypot(o.x - e.x, o.y - e.y) <= tiles * TS && sightClear(tx(e), ty(e), tx(o), ty(o))).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, n),
  sicken(o, d, p) { if (G.enemies.includes(o)) o.wound = { t: 3, n: 1, d: Math.max(d, o.wound ? o.wound.d : 0), own: p }; },   // never adds up: the stronger one stays
  // pulled over open floor, tile by tile, until beside the spot. Only ordinary monsters
  drag(e, X, Y, n) {
    if (!ordinary(e)) return; for (let i = 0; i < n; i++) { const dx = X - e.x, dy = Y - e.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 1.5 * TS) return; const a = [Math.sign(dx), 0], b = [0, Math.abs(dy) < 8 ? 0 : Math.sign(dy)], s = (Math.abs(dx) >= Math.abs(dy) ? [a, b] : [b, a]).find(q => (q[0] || q[1]) && monsterCanEnter(e, e.ttx + q[0], e.tty + q[1])); if (!s) return; e.ttx += s[0]; e.tty += s[1]; e.x = e.ttx * TS + 8; e.y = e.tty * TS + 8; }
  },
  pounce: (id, a, b) => G.fx.push({ k: 'pounce', id, x0: a.x, y0: a.y, x1: b.x, y1: b.y, t: .3, d: .3 }),
  rays(a, x, y, dirs, r) { const all = []; for (const d of dirs) { const T_ = lineTiles(x, y, d, r).tiles; all.push(...T_); if (T_.length) G.fx.push({ k: 'bolt', tiles: T_, d, ox: x, oy: y, t: .3 }); } hitArea(a, all, x * TS + 8, y * TS + 8, true); },
  ring(a, x, y, rad, c, tiles) { const T_ = tiles || areaTiles(x, y, rad); hitArea(a, T_, x * TS + 8, y * TS + 8, true); G.fx.push({ k: 'wv', x: x * TS + 8, y: y * TS + 8, r: rad, c, t: .4, d: .4 }, { k: 'zone', tiles: T_, t: .2 }); },
  landed(p, atk, e) {
    if (atk.ab.skill || atk.ab.guard_ || atk.U || e.isPlayer || e.minion) return; if (atk.full) atk = Object.assign({}, atk, { n: atk.cast, dm: atk.full.dm, dr: atk.full.dr, left: undefined });   // one tick of a field: skills reckon with the whole spell
    if (p.tl.K) Legends.learned(p, atk, e); const c = atk.ab.cat; if (c !== 'normal' && c !== 'charged') return;
    if (p.tl.haste) p.furyT = 2; if (p.tl.burn && G.enemies.includes(e) && !e.b.fireImm) e.holyB = { t: 3, n: 1, d: p.tl.burn, own: p };
  },
  // what the newer trees do when a blow lands
  learned(p, atk, e) {
    const ab = atk.ab, K = k => Legends.K(p, k).filter(q => Legends.fits(q.on, ab)), alive = G.enemies.includes(e), whole = atk.left === undefined, was = { sick: WHEN.sick(p, e), held: WHEN.held(p, e) }, once = (q, ok) => ok !== false && (!q.v.need || was[q.v.need]) && Legends.first(p, q.id, atk), O = linked(p);
    if (K('combo').length) { p.comboT = 3; if (Legends.first(p, 'combo', atk)) p.comboN = Math.min(5, (p.comboN || 0) + 1); }
    for (const q of Legends.K(p, 'stride')) { p.strideT = 2; p.strideV = q.v; }
    for (const q of K('mark')) if (alive) { e.markT = G.time + 5; e.markV = q.v; e.markBy = p; e.markR = 0; }
    for (const q of K('quarry')) if (Legends.first(p, q.id, atk) && alive) { for (const o of G.enemies) if (o.markBy === p) o.markT = 0; e.markT = G.time + 4; e.markV = q.v; e.markBy = p; e.markR = 6; }   // one quarry at a time
    for (const q of K('crown')) if (Legends.first(p, q.id, atk)) { p.crownN = p.crownT > 0 ? p.crownN + 1 : 1; p.crownT = 3; if (p.crownN >= 3) { p.crownN = 0; const L = areaTiles(tx(p), ty(p), q.v.rad); hitArea(Legends.extra(atk, q.v.part), L, p.x, p.y, true); G.fx.push({ k: 'blades', x: p.x, y: p.y, r: q.v.rad, t: .45, d: .45 }, { k: 'zone', tiles: L, t: .15 }); sfx('swing'); } }
    for (const q of K('dot')) Legends.sicken(e, q.v, p);
    for (const q of K('manahit')) if (Legends.first(p, q.id, atk)) Mods.mana(p, q.v);
    for (const q of K('lifehit')) if (Legends.first(p, q.id, atk)) Legends.mend(p, q.v, 1);
    for (const q of K('steal')) if (!e.robbed && !e.summoned && Math.random() < q.v) { e.robbed = 1; Legends.coins(p, 3); }
    if (whole) for (const q of K('arc')) if (once(q)) { let from = e; for (let i = 0; i < q.v.n; i++) { const o = nextMonster(atk, from, q.v.reach || 4); if (!o) break; if (q.v.d) Legends.sicken(o, q.v.d, p); if (q.v.bird) Legends.pounce('bat', { x: from.x, y: from.y - 30 }, o); G.fx.push({ k: 'arc', x0: from.x, y0: from.y, x1: o.x, y1: o.y, t: .2 }); const a = childAtk(atk, q.v.part, { skill: 1 }), x = from.x, y = from.y; from = { x: o.x, y: o.y }; strike(a, o, x, y); } }
    if (whole) for (const q of K('blast')) if (once(q)) { const a = childAtk(atk, q.v.part, { skill: 1 }), x = tx(e), y = ty(e), L = areaTiles(x, y, q.v.rad); hitArea(a, L, e.x, e.y, true); G.fx.push({ k: 'zone', tiles: L, t: .2 }, { k: 'wv', x: e.x, y: e.y, r: q.v.rad, c: p.cls, t: .3, d: .3 }); sfx('boom'); }
    const ex = tx(e), ey = ty(e), hits = (q, list, id) => { const a = Legends.extra(atk, q.v.part); for (const o of list) { if (id) Legends.pounce(id, e, o); else G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: o.x, y1: o.y, t: .2 }); strike(a, o, e.x, e.y); } if (list.length) sfx('zap'); };
    for (const q of K('again')) if (alive && e.agN !== atk.n) { e.agN = atk.n; const a = Legends.extra(atk, q.v), X = p.x, Y = p.y; Legends.later(atk.ab.fire || atk.ab.kind === 'fire' ? .52 : .22, () => { if (!G.enemies.includes(e)) return; G.fx.push({ k: 'slash', x: e.x - DX[atk.dir] * 12, y: e.y - DY[atk.dir] * 12, d: atk.dir, t: .2, dur: .2, w: 'dagger', flip: 1, pw: 0, len: 1, cls: -1 }); strike(a, e, X, Y); }); }
    if (!alive) { for (const q of K('ferry')) if (once(q)) hits(q, Legends.around(e, q.v.n, 5), 'ghost'); for (const q of K('harvest')) if (once(q)) { Legends.ring(Legends.extra(atk, q.v.part), tx(p), ty(p), q.v.rad, p.cls); G.fx.push({ k: 'blades', x: p.x, y: p.y, r: q.v.rad, t: .45, d: .45 }); sfx('swing'); } }
    for (const q of K('infect')) if (once(q)) { for (const o of [e, ...Legends.around(e, 99, q.v.rad)]) Legends.sicken(o, q.v.d, p); G.fx.push({ k: 'wv', x: e.x, y: e.y, r: q.v.rad, c: p.cls, t: .5, d: .5 }); sfx('poison'); }
    for (const q of K('rays')) if (once(q)) { Legends.rays(Legends.extra(atk, q.v.part), ex, ey, RING8, q.v.r); sfx('boom'); }
    for (const q of K('well')) if (once(q)) { for (const o of Legends.around(e, 99, q.v.r)) Legends.drag(o, e.x, e.y, q.v.n); G.fx.push({ k: 'gather', x: e.x, y: e.y, c: p.cls, t: .5, d: .5 }); }
    for (const q of K('haul')) if (once(q)) { const a = Legends.extra(atk, q.v.part); Legends.later(.12, () => { for (const o of Legends.around(p, 99, q.v.r)) { G.fx.push({ k: 'arc', x0: p.x, y0: p.y, x1: o.x, y1: o.y, t: .2 }); Legends.drag(o, p.x, p.y, q.v.r); strike(a, o, p.x, p.y); } sfx('swing'); }); }   // to where the boarding ends
    for (const q of K('guns')) if (once(q)) { const a = Legends.extra(atk, q.v.part, { kind: 'cannon', r: q.v.r, pierce: 1 }), L = Legends.near(p, 8); for (const o of L) { const x = tx(o), y = ty(o), d = [0, 1, 2, 3].find(w => lineTiles(x, y, w, q.v.r).tiles.some(([a_, b]) => G.enemies.some(f => overTile(f, a_, b)))); shootAbility(p, a, a.ab, d === undefined ? o.dir % 4 : d, x, y); G.fx.push({ k: 'el', x: o.x, y: o.y, c: p.cls, r: 4, t: .35, d: .35 }); } if (L.length) sfx('cannon'); }
    for (const q of K('hunt')) if (once(q)) { const a = Legends.extra(atk, q.v.part), took = new Set(); for (const o of [p, ...Legends.near(p, 99)]) { const f = Legends.around(o, 99, q.v.r).find(z => !took.has(z)); if (f) { took.add(f); Legends.pounce('wolf', o, f); strike(a, f, o.x, o.y); } } if (took.size) sfx('swing'); }
    for (const q of K('thread')) { if (!O.thr || O.thr.n !== atk.n) O.thr = { n: atk.n, L: [] }; O.thr.L.push(e); if (O.thr.L.length === 2) { const a = Legends.extra(atk, q.v), T_ = O.thr.L, X = p.x, Y = p.y; Legends.later(.3, () => { for (const o of T_) if (G.enemies.includes(o)) { G.fx.push({ k: 'arc', x0: X, y0: Y, x1: o.x, y1: o.y, t: .2 }); strike(a, o, X, Y); } sfx('swing'); }); } }
    for (const q of Legends.K(p, 'ambush')) if (Legends.fits(q.on, ab) && p.ambT > 0 && p.leap) { p.ambT = 0; Legends.ring(Legends.extra(atk, q.v.part), p.leap[0], p.leap[1], q.v.rad, p.cls); sfx('swing'); }
    for (const q of K('turn')) if (once(q, alive && ordinary(e) && e.my === undefined)) { for (const o of G.enemies) if (o.turnBy === p) o.turnT = 0; e.turnT = q.v.t; e.turnBy = p; e.turnD = Math.max(1, Math.round(atk.dm * (atk.mul || 1) * q.v.part)); e.st = 'move'; e.tele = null; e.cdA = 0; floatText(e.x, e.y - 14, 'TURNED', 2); }
    for (const q of K('loom')) if (p.loomT > 0) { p.loomT = 0; hits(q, Legends.around(e, q.v.n, 4)); }
    for (const q of K('tithe')) if (p.hp < p.maxhp * q.v.at && Legends.ready(p, q.id, 2)) Legends.mend(p, q.v.n, 1);
    for (const q of K('feast')) { if (!O.feast || O.feast.n !== atk.n) O.feast = { n: atk.n, sum: 0 }; const h = Math.min(q.v.n, q.v.max - O.feast.sum); if (h > 0) { O.feast.sum += h; for (const o of [p, ...Legends.near(p, 4)]) Legends.mend(o, h, 1); } }
    for (const q of Legends.K(p, 'chain')) { const s = Legends.slotOf(ab); if (s === 'magic' && alive) { e.soulT = G.time + 5; e.soulBy = p; } else if (s === 'charged' && e.soulT > G.time && e.soulBy === p && once(q)) { const T_ = G.enemies.filter(o => o !== e && o.soulT > G.time && o.soulBy === p && Math.hypot(o.x - e.x, o.y - e.y) <= 6 * TS); hits(q, T_); for (const o of [e, ...T_]) o.soulT = 0; } }
    for (const q of Legends.K(p, 'engarde')) { const s = Legends.slotOf(ab); if (s === 'charged') e.gardT = G.time + 4; else if (s === 'normal' && e.gardT > G.time) { e.gardT = 0; Legends.rays(Legends.extra(atk, q.v.part), ex, ey, [atk.dir], q.v.r); sfx('swing'); } }
    for (const q of K('bank')) if (once(q)) { O.bank = Legends.extra(atk, q.v.part); p.bankT = 6; G.fx.push({ k: 'gather', x: p.x, y: p.y, c: p.cls, t: .5, d: .5 }); }
    if (p.tl.worn) Equip.landed(p, atk, e, alive, was);
  },
  pace(p, ab) { const blow = ab.cat === 'normal' || ab.cat === 'charged'; return (p.furyT > 0 && p.tl && p.tl.haste && blow ? 1 - p.tl.haste : 1) * (1 - Legends.lent(p, 'tempo', 4)); },
  stride: p => (1 + (p.strideT > 0 ? p.strideV : 0)) * (1 + Legends.lent(p, 'lead', 4)),
  // the floor an attack covers
  cover(p, ab) {
    const x = tx(p), y = ty(p); if (ab.g === 'melee' || ab.g === 'cleave') return frontTiles(p, ab.r, ab.g === 'cleave').tiles; if (ab.g === 'dash') return frontTiles(p, 1, false).tiles;
    return ab.g === 'burst' ? areaTiles(x, y, ab.r) : dirsOf(p, ab).flatMap(d => lineTiles(...fromOf(p, d), d, ab.r).tiles);
  },
  // what the newer trees add to a swing or a spell
  follow(p, slot, ab, atk, later) {
    const x = tx(p), y = ty(p), d = aimOf(p), X = p.x, Y = p.y, K = k => Legends.K(p, k).filter(q => Legends.fits(q.on, ab)), sign = (L, t) => G.fx.push({ k: 'zone', tiles: L, t: t || .2 }), mine = more => Object.assign({ skill: 1 }, more);
    p.hideT = 0;
    if (ab.mp) for (const q of K('free')) if (Math.random() < q.v) { p.mana = Math.min(100, p.mana + ab.mp); floatText(p.x, p.y - 24, 'NO MANA SPENT', 2); }
    for (const q of K('wave')) {
      const ways = ab.g === 'burst' ? [0, 1, 2, 3].map(w => [w, x + DX[w] * ab.r, y + DY[w] * ab.r]).filter(([w]) => lineTiles(x, y, w, ab.r).tiles.length === ab.r) : (L => { const e = L[L.length - 1] || [x, y]; return [[d, e[0], e[1]]]; })(lineTiles(...fromOf(p, d), d, ab.r).tiles), L = ways.map(([w, a, b]) => [w, lineTiles(a, b, w, q.v[0]).tiles]).filter(o => o[1].length);
      if (L.length) later(.12, () => { const a = childAtk(atk, q.v[1], { skill: 1 }); hitArea(a, L.flatMap(o => o[1]), X, Y, true); for (const [w, tiles] of L) G.fx.push({ k: 'crk', tiles, d: w, c: p.cls, w: p.cls === 4 || p.cls === 13 ? 'rock' : 'bolt', t: .6, d_: .6 }); sfx('slam'); });
    }
    for (const q of K('echo')) for (let i = 1, L = Legends.cover(p, ab), dirs = dirsOf(p, ab); i <= q.v.n; i++) later(.14 + .24 * i, () => {
      hitArea(Legends.extra(atk, q.v.part), L, X, Y, true); sign(L.slice(ab.g === 'burst' ? 0 : 1));
      if (ab.g === 'beam') { for (const w of dirs) G.fx.push({ k: 'bolt', tiles: lineTiles(x, y, w, ab.r).tiles, d: w, ox: x, oy: y, t: .25 }); sfx('lightning'); } else if (ab.g === 'burst') { G.fx.push({ k: 'wv', x: X, y: Y, r: ab.r, c: p.cls, t: .4, d: .4 }); sfx('slam'); } else { G.fx.push({ k: 'slash', x: X, y: Y, d, t: .24, dur: .24, w: p.weapons[0], flip: i & 1, pw: 5, len: ab.r, cls: p.cls }); sfx('swing'); }
    });
    if (ab.g === 'proj') for (const q of K('spread')) { const a = childAtk(atk, q.v.part, { skill: 1 }); for (const s of [45, -45]) shootAbility(p, a, a.ab, turnDir(d, s), x, y); }
    for (const q of K('star')) { const a = childAtk(atk, q.v.part, { skill: 1 }), all = []; for (const w of [45, 135, 225, 315].map(s => turnDir(d, s))) { const L = lineTiles(x, y, w, q.v.r || ab.r).tiles; all.push(...L); if (L.length) G.fx.push({ k: 'bolt', tiles: L, d: w, ox: x, oy: y, t: .25 }); } hitArea(a, all, X, Y, true); }
    for (const q of K('spin')) { const L = areaTiles(x, y, q.v.rad); later(.12, () => { hitArea(Legends.extra(atk, q.v.part), L, X, Y, true); sign(L); G.fx.push({ k: 'wv', x: X, y: Y, r: q.v.rad, c: p.cls, t: .3, d: .3 }); sfx('swing'); }); }
    for (const q of K('strike')) {
      const L = Legends.foes(p, 5.5).filter(e => sightClear(x, y, tx(e), ty(e))).sort((a, b) => Math.hypot(a.x - X, a.y - Y) - Math.hypot(b.x - X, b.y - Y)).slice(0, q.v.n).map(e => [tx(e), ty(e)]); if (!L.length || !Legends.ready(p, q.id, 3)) continue;
      G.warns.push({ tiles: L, t: .5 }); for (const [a, b] of L) if (q.v.w !== 'bolt') G.fx.push({ k: 'drop', x: a * TS + 8, y: b * TS + 8, c: p.cls, w: q.v.w === 'rock' ? 'ball' : q.v.w, t: .5, d: .5 });
      later(.5, () => { hitArea(Legends.extra(atk, q.v.part), L, X, Y, true); for (const [a, b] of L) G.fx.push({ k: 'splat', x: a * TS + 8, y: b * TS + 8, c: p.cls, w: q.v.w === 'rock' ? 'ball' : q.v.w, t: .45, d: .45 }); sfx(q.v.w === 'bolt' ? 'lightning' : q.v.w === 'rock' ? 'slam' : 'arrow'); });
    }
    for (const q of K('field')) { const a = Legends.extra(atk, q.v.part, { g: 'field', st: q.v.st }), L = areaTiles(x, y, q.v.rad); addField(p, a.ab, L, a.dm, q.v.dur, q.v.st, a); }
    for (const q of K('aid')) for (const o of Legends.near(p, 5)) Legends.mend(o, q.v, 1);
    for (const q of K('flag')) { G.flags = (G.flags || []).filter(f => f.own !== p); G.flags.push({ x: x * TS + 8, y: y * TS + 8, t: q.v.t, d: q.v.t, b: q.v.b, own: p }); sfx('warn'); }
    for (const q of K('standards')) { const a = Legends.extra(atk, q.v.part), L = Legends.near(p, 8); if (L.length) later(.16, () => { for (const o of L) if (o.alive && !o.escaped) { const u = tx(o), v = ty(o), all = [[u, v]]; for (const w of [0, 1, 2, 3]) { const T_ = lineTiles(u, v, w, q.v.r).tiles; all.push(...T_); if (T_.length) G.fx.push({ k: 'bolt', tiles: T_, d: w, ox: u, oy: v, t: .3 }); } hitArea(a, all, o.x, o.y, true); G.fx.push({ k: 'el', x: o.x, y: o.y, c: p.cls, r: 4, t: .35, d: .35 }); } sfx('lightning'); }); }   // one blow for all of them: no foe is struck twice
    for (const q of K('summon')) Legends.call(p, q.v);
    for (const q of K('cure')) { for (const o of [p, ...Legends.near(p, 5)]) { o.poison = o.slow = 0; if (q.v >= 2) o.chill = o.root = o.frozen = 0; if (q.v >= 3) o.ccRes = Math.max(o.ccRes || 0, 3); Legends.glow(o); } }
    for (const q of K('hallow')) { (G.holy || (G.holy = [])).push({ x: x * TS + 8, y: y * TS + 8, t: 5, d: 5, n: 1, v: q.v }); sfx('heart'); }
    for (const q of K('clinic')) { const seen = new Set(); for (const m of G.mines) if (m.own === p && m.a.n === atk.n) m.clinic = { n: q.v, seen }; }
    for (const q of K('march')) for (const m of G.minions) if (m.own === p && !m.look && m.life === ab.life) m.march = { t: G.time + q.v.t, part: q.v.part };
    for (const q of K('briar')) { const f = G.fields.find(o => o.own === p && o.n === atk.n); if (f) { const has = new Set(f.tiles.map(([a, b]) => idx(a, b))), R = []; for (const [a, b] of f.tiles) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = a + i, v = b + j; if (!has.has(idx(u, v)) && !solidT(u, v)) { has.add(idx(u, v)); R.push([u, v]); } } (G.snares || (G.snares = [])).push({ tiles: R, t: 4, c: p.cls, a: Legends.extra(atk, q.v.part, { st: { root: q.v.root } }) }); } }
    for (const q of K('roam')) { const f = G.fields.find(o => o.own === p && o.n === atk.n); if (f) { f.t += q.v.t; f.roam = { left: q.v.r, x, y }; } }
    for (const q of K('graft')) { p.graftT = q.v.t; p.graftV = q.v.part; if (Legends.ready(p, q.id, 15)) tileItem('heart', x, y, true); }
    for (const q of Legends.K(p, 'glyph')) {
      if (Legends.slotOf(ab) === 'charged') { const L = lineTiles(...fromOf(p, d), d, ab.r).tiles, [a, b] = L[L.length - 1] || [x, y]; G.glyphs = (G.glyphs || []).filter(o => o.own !== p); G.glyphs.push({ x: a, y: b, t: 6, own: p }); }
      else if (ab.mp) { const o = (G.glyphs || []).find(z => z.own === p); if (o) { G.glyphs = G.glyphs.filter(z => z !== o); const a = Legends.extra(atk, q.v.part); later(.15, () => { Legends.ring(a, o.x, o.y, q.v.rad, p.cls); G.fx.push({ k: 'splat', x: o.x * TS + 8, y: o.y * TS + 8, c: p.cls, w: 'rock', t: .45, d: .45 }); sfx('slam'); }); } }
    }
    if (ab.mp && p.bankT > 0) for (const q of Legends.K(p, 'bank')) { p.bankT = 0; const a = linked(p).bank, L = Legends.around(p, q.v.n, 5); if (a) for (const o of L) { G.fx.push({ k: 'arc', x0: X, y0: Y, x1: o.x, y1: o.y, t: .25 }); strike(a, o, X, Y); } }
    for (const q of K('chests')) G.W.chests.filter(c => c.state === 0 && c.kind === 'normal' && Math.hypot(c.x - x, c.y - y) <= q.v.r && sightClear(x, y, c.x, c.y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, q.v.n).forEach(c => openChest(p, c));   // never a royal or a hidden one
  },
  // friends that fight on their own: gone after a while, or a wolf that stays
  call(p, v, stays) {
    const x = tx(p), y = ty(p), S = areaTiles(x, y, 2).filter(([a, b]) => tileAt(a, b) !== T.PIT && (a !== x || b !== y)), k = 1 + .1 * powerOf(p); G.minions = G.minions.filter(m => m.own !== p || !m.look || !!m.stays !== !!stays);
    for (let i = 0; i < v.n; i++) { const s = S.length ? S[(i * 3) % S.length] : [x, y], X = s[0] * TS + 8, Y = s[1] * TS + 8, d = Math.round(v.d * k); G.minions.push({ minion: true, own: p, x: X, y: Y, ttx: s[0], tty: s[1], hp: stays ? 60 : 30, dmg: v.d, dm: d, dr: d, mul: p.dmgMul || 1, cap: [40, 30], pw: 0, guard: 0, life: stays ? 1e9 : v.life, cd: .5, think: 0, flash: 0, hw: 5, path: null, look: v.look, stays: stays ? 1 : 0, spd: 4 }); G.fx.push({ k: 'dust', x: X, y: Y, t: .4 }); }
    if (!stays) sfx('summon');
  },
  bite: (m, e) => Math.round(m.dm * (1 + (m.look === 'wolf' && e.hp < e.maxhp * .35 && Legends.K(m.own, 'petlow').length ? Legends.K(m.own, 'petlow')[0].v : 0))),
  bitten(m, e) { if (m.look !== 'wolf') return; const p = m.own, K = k => Legends.K(p, k)[0]; if (K('petfast')) m.cd /= 1 + K('petfast').v; if (K('petheal')) Legends.mend(p, K('petheal').v, 1); if (K('petslow') && !e.isPlayer && !e.minion) applyStatus(e, { chill: K('petslow').v }); },
  // everything that follows a swing or a spell
  swung(p, slot, ab, atk) {
    const w = p.tl, x = tx(p), y = ty(p), d = aimOf(p), later = (t, fn) => { const g = G; G.acts.push({ t, fn: () => { if (G === g) fn(); } }); };
    if (w.K && ab.slot !== 'equip' && ab.cat !== 'ult') Legends.follow(p, slot, ab, atk, later);
    if (ab.g === 'melee' && ab.slot !== 'equip' && (ab.cat === 'normal' || ab.cat === 'charged')) {
      const f = frontTiles(p, ab.r, false).tiles, tip = f[f.length - 1];
      if ((w.reach >= 3 || ab.tip) && f.length > 1) { const L = [1, -1].map(s => [Math.round(tip[0] - DY[d] * s), Math.round(tip[1] + DX[d] * s)]).filter(([a, b]) => !solidT(a, b)); hitArea(atk, L, p.x, p.y); if (L.length) G.fx.push({ k: 'zone', tiles: L, t: .12 }); }
      if (ab.cat === 'charged') {
        if (w.wave) { const L = lineTiles(tip[0], tip[1], d, w.wave[0]).tiles; if (L.length) later(.12, () => { const a = childAtk(atk, w.wave[1], { skill: 1 }); hitArea(a, L, tip[0] * TS + 8, tip[1] * TS + 8, true); G.fx.push({ k: 'crk', tiles: L, d, c: 5, w: 'bolt', t: .6, d_: .6 }); sfx('slam'); }); }
        if (w.echo) { const X = p.x, Y = p.y; later(.38, () => { hitArea(Legends.extra(atk, w.echo), f, X, Y, true); G.fx.push({ k: 'slash', x: X, y: Y, d, t: .24, dur: .24, w: 'hammer', flip: 1, pw: 5, len: ab.r, cls: 5 }, { k: 'zone', tiles: f.slice(1), t: .2 }); sfx('swing'); }); }
        if (w.pillars && !(p.wrathT > 0)) {
          const L = G.enemies.filter(e => e.hp > 0 && !ours(p, e) && Math.hypot(e.x - p.x, e.y - p.y) < 5.5 * TS && sightClear(x, y, tx(e), ty(e))).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, w.pillars).map(e => [tx(e), ty(e)]);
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
  taken(t, d, env) {
    let k = 1; if (t.tl && t.tl.K) {
      if (!env) for (const q of Legends.K(t, 'dodge')) if (Math.random() < q.v) { floatText(t.x, t.y - 14, 'MISSED', 2); G.fx.push({ k: 'dust', x: t.x, y: t.y, t: .25 }); sfx('swing'); return 0; }
      if (!env) for (const q of Legends.K(t, 'ward')) if (Legends.ready(t, q.id, q.v)) { floatText(t.x, t.y - 14, 'UNBROKEN', 2); G.fx.push({ k: 'ring', x: t.x, y: t.y, t: .35 }); sfx('perfect_block'); return 0; }
      for (const q of Legends.K(t, 'armor')) if (SAFER[q.on](t)) k *= 1 - q.v;
      if (G.striker && UNDEAD[G.striker]) for (const q of Legends.K(t, 'bane')) k *= 1 - q.v.v;
      for (const q of Legends.K(t, 'manashield')) { const n = Math.min(t.mana, Math.round(d * q.v)); if (n > 0) { t.mana -= n; d -= n; if (d <= 0) return 0; } }
    } if (t.tl && t.tl.stand && t.hp < t.maxhp * .35) k *= 1 - t.tl.stand;
    if (t.aegT > G.time) k *= 1 - t.aegV;
    if (t.team === 0) { let a = 0; for (const q of G.players) if (q !== t && Legends.K(q, 'canopy').length && q.alive && !q.escaped && allied(q, t) && (q.gd || q.blocking)) for (const o of Legends.K(q, 'canopy')) if (Math.hypot(q.x - t.x, q.y - t.y) <= o.v.r * TS) a = Math.max(a, o.v.b); for (const q of G.players) if (q !== t && q.tl && q.tl.aura && q.alive && !q.escaped && allied(q, t) && Math.hypot(q.x - t.x, q.y - t.y) <= 2.5 * TS) a = Math.max(a, q.tl.aura); for (const q of G.players) if (q !== t && q.alive && !q.escaped && allied(q, t)) for (const o of Legends.K(q, 'order')) if (Math.hypot(q.x - t.x, q.y - t.y) <= o.v.r * TS) a = Math.max(a, o.v.b); k *= 1 - a; }
    return k < 1 ? Math.max(1, Math.round(d * Math.max(Mods.floor(t.dr, LEGENDS.least), k))) : d;
  },
  // after a blow that hurt
  struck(t, d, env, owner, sx, sy) {
    for (const q of Legends.K(t, 'wind')) if (t.hp < t.maxhp * .35 && Legends.ready(t, q.id, 30)) { Legends.mend(t, q.v, 1); floatText(t.x, t.y - 24, Legends.find(t.cls, q.id) ? Legends.find(t.cls, q.id).s.n : 'SECOND WIND', 2); G.fx.push({ k: 'ring', x: t.x, y: t.y, t: .35 }); sfx('heart'); }
    if (env) return;
    for (const q of Legends.K(t, 'thorns')) { const by = strikerAt(owner, sx, sy); if (by && by !== t && Math.hypot(by.x - t.x, by.y - t.y) < 30) { strike(guardBlow(t, q.v, { skill: 1 }), by, t.x, t.y); G.fx.push({ k: 'el', x: by.x, y: by.y, c: t.cls, r: 3, t: .35, d: .35 }); } }
    for (const q of Legends.K(t, 'whenhit')) Legends.give(t, q.v);
  },
  give(p, v) { if (v.haste) p.haste = Math.max(p.haste, v.haste); if (v.mana) Mods.mana(p, v.mana); },
  // the guard took a blow
  blocked(t, by, sx, sy) {
    t.blk = (t.blk || 0) + 1; if (!t.tl.K) return; if (Legends.K(t, 'riposte').length) t.ripT = 3;
    for (const q of Legends.K(t, 'castle')) if ((t.castN = (t.castN || 0) + 1) >= 3) { t.castN = 0; const L = areaTiles(tx(t), ty(t), q.v.rad); hitArea(guardBlow(t, q.v.d, { skill: 1, kb: 1 }), L, t.x, t.y); G.fx.push({ k: 'keep', x: t.x, y: t.y, r: q.v.rad, t: .55, d: .55 }, { k: 'wv', x: t.x, y: t.y, r: q.v.rad, c: t.cls, t: .4, d: .4 }, { k: 'zone', tiles: L, t: .2 }); G.shake = Math.max(G.shake, .12); sfx('slam'); }
    for (const q of Legends.K(t, 'afterguard')) if (Legends.ready(t, q.id, 1.2)) Legends.after(t, q.v, t.x, t.y);
  },
  // a defense that is thrown rather than held
  cast(p, x, y) { if (!p.tl.K) return; p.leap = [Math.floor(x / TS), Math.floor(y / TS)]; p.ambT = unseen(p) ? 0 : 3; if (Legends.K(p, 'riposte').length) p.ripT = 4; for (const q of Legends.K(p, 'afterguard')) Legends.after(p, q.v, x, y); },
  after(p, v, x, y) {
    Legends.give(p, v); const a = Math.floor(x / TS), b = Math.floor(y / TS);
    if (v.d) { const L = areaTiles(a, b, v.rad); hitArea(guardBlow(p, v.d, { skill: 1, kb: v.kb || 0, st: v.stun ? { stun: v.stun } : null }), L, x, y); G.fx.push({ k: 'wv', x, y, r: v.rad, c: p.cls, t: .4, d: .4 }, { k: 'zone', tiles: L, t: .2 }); sfx(v.stun ? 'poison' : 'slam'); }
    if (v.shot) { const A_ = guardBlow(p, v.shot, { skill: 1, g: 'proj', kind: 'arrow', spd: 20, r: 9 }); shootAbility(p, A_, A_.ab, aimOf(p), ...fromOf(p, aimOf(p))); sfx('arrow'); }
    if (v.decoy) { p.hideT = v.decoy; G.wards.push({ k: 'decoy', own: p, x, y, dir: p.dir, t: v.decoy, d: v.decoy }); }
  },
  unveiled(p) { p.ambT = 3; },   // the smoke is broken by a blow
  // a thrown defense has run out
  ended(p, k) { for (const q of Legends.K(p, 'crows')) if (k === 'bark') { p.strideT = q.v.t; p.strideV = q.v.v; p.hideT = q.v.t; for (let i = 0; i < 6; i++) Legends.pounce('bat', p, { x: p.x + Math.cos(i * 1.05) * 46, y: p.y + Math.sin(i * 1.05) * 34 - 14 }); sfx('swing'); } },
  shattered(p) { for (const q of Legends.K(p, 'watch')) { const o = Legends.near(p, 5).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0]; if (o) { o.aegT = G.time + q.v.t; o.aegV = q.v.b; G.fx.push({ k: 'el', x: o.x, y: o.y, c: p.cls, r: 5, t: .5, d: .5 }); floatText(o.x, o.y - 14, 'ICE SHELL', 2); } } },
  gild(p) { for (const q of Legends.K(p, 'gild')) if (Legends.ready(p, q.id, 10)) { Legends.coins(p, q.v.gold); const o = [p, ...Legends.near(p, 6)].filter(z => z.hp < z.maxhp).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0]; if (o) Legends.mend(o, q.v.heal, 1); } },
  // a wall or a crate gave way
  broke(p, ab, x, y) {
    if (ab.skill) return; for (const q of Legends.K(p, 'breach')) if (Legends.fits(q.on, ab) && Legends.ready(p, q.id, 1)) Legends.later(.12, () => {
      const walls = [], T_ = areaTiles(x, y, q.v.rad, walls); for (const [a, b] of T_) G.fx.push({ k: 'boom', x: a * TS + 8, y: b * TS + 8, t: .3 }); for (const [a, b] of walls) if (BREAKABLE(tileAt(a, b))) breakTile(a, b, p);
      hitArea(guardBlow(p, q.v.d, { skill: 1, kb: 1 }), T_, x * TS + 8, y * TS + 8, true); sfx('boom'); G.shake = Math.max(G.shake, .15); });
  },
  // a shot that has struck somebody ends at a wall
  walled(p, atk, x, y, d) { if (atk.ab.skill || !atk.hit.size) return; for (const q of Legends.K(p, 'splinter')) if (Legends.fits(q.on, atk.ab) && Legends.first(p, q.id, atk)) { Legends.ring(Legends.extra(atk, q.v.part), x, y, q.v.rad, p.cls, areaTiles(x, y, q.v.rad).filter(([a, b]) => (a - x) * DX[d] + (b - y) * DY[d] <= 0)); sfx('arrow'); } },
  // one mine wakes another
  fused(m) {
    const p = m.own; for (const q of Legends.K(p, 'fuse')) { const o = G.mines.filter(z => z.own === p && Math.hypot(z.tx - m.tx, z.ty - m.ty) <= 4).sort((a, b) => Math.hypot(a.tx - m.tx, a.ty - m.ty) - Math.hypot(b.tx - m.tx, b.ty - m.ty))[0]; if (o) { const a = Legends.extra(o.a, q.v.part); G.fx.push({ k: 'arc', x0: m.tx * TS + 8, y0: m.ty * TS + 8, x1: o.tx * TS + 8, y1: o.ty * TS + 8, t: .2 }); Legends.later(.15, () => explodeAt(a, o.tx, o.ty, q.v.r)); } }
  },
  // a skeleton of a marching army strikes: the one beside its victim is struck too
  marched(m, e) { if (m.march.t < G.time || e.isPlayer || e.minion) return; const o = Legends.around(e, 1, 2)[0]; if (o) { const d = Math.max(1, Math.round(m.dm * m.march.part)); hurt(o, d, m.x, m.y, m.own, 'melee', 0, { hp: true, cat: 'normal', mul: m.mul, cap: 40 }); G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: o.x, y1: o.y, t: .15 }); } },
  // a monster under a curse fights its own kind
  turned(e, dt) {
    e.turnT -= dt; const o = Legends.around(e, 9, 4.5).find(z => !(z.turnT > 0)); if (!o) return true; const cx = e.ttx * TS + 8, cy = e.tty * TS + 8, dx = cx - e.x, dy = cy - e.y, far = Math.hypot(dx, dy), step = Math.max(40, e.spd || 0) * dt;
    if (far > step) { e.x += dx / far * step; e.y += dy / far * step; e.dir = dirOf(dx, dy); return true; } e.x = cx; e.y = cy;
    const u = o.x - e.x, v = o.y - e.y; if (Math.max(Math.abs(u), Math.abs(v)) < 1.5 * TS) { if (e.cdA <= 0) { e.cdA = .7; e.dir = dirOf(u, v); hurt(o, e.turnD, e.x, e.y, e.turnBy, 'turn', 0, { hp: true, cat: 'normal', cap: e.turnD }); G.fx.push({ k: 'spark', x: o.x, y: o.y, t: .15 }); sfx('swing'); } return true; }
    const w = (Math.abs(u) >= Math.abs(v) ? [[Math.sign(u), 0], [0, Math.sign(v)]] : [[0, Math.sign(v)], [Math.sign(u), 0]]).find(q => (q[0] || q[1]) && monsterCanEnter(e, e.ttx + q[0], e.tty + q[1])); if (w) { e.ttx += w[0]; e.tty += w[1]; } return true;
  },
  sweep() { G.flags = []; G.holy = []; G.snares = []; G.glyphs = []; },   // another floor
  felled(p, e) {
    if (e.decoy) return; if (p.tl.worn) Equip.felled(p, e); for (const q of Legends.K(p, 'kill')) Legends.give(p, q.v); for (const q of Legends.K(p, 'spoils')) for (const o of Legends.party()) if (!o.escaped) Legends.mend(o, q.v, 1);
    if (!e.summoned) for (const q of Legends.K(p, 'jackpot')) if (Math.random() < q.v) spawnItem('gem', e.x, e.y);
  },
  // gold for the Fellowship
  coins(p, n) { if (G.adv) G.adv.gold += n; else G.stageGold = (G.stageGold || 0) + n; floatText(p.x, p.y - 24, '+' + n + ' GOLD', 2); },
  treasure(p) { for (const q of Legends.K(p, 'gold')) Legends.coins(p, q.v); for (const q of Legends.K(p, 'sweet')) Legends.mend(p, q.v, 1); },
  opened(p, c) { p.richT = 15; for (const q of Legends.K(p, 'gift')) if (Math.random() < q.v) tileItem('heart', c.x, c.y, true); },
  // asked at the moment of death: true when somebody is spared
  spared(t, kind) {
    if (t.team !== 0 || G.over) return false; let hp = 0, say = '';
    if (t.tl && t.tl.angel && Legends.once(t, 'angel')) { hp = t.tl.angel; say = TREES[t.cls].flatMap(B => B.skills).find(s => s.fx === 'angel').n; }
    else if (!(t.miraT > G.time)) { const by = G.players.find(q => q !== t && q.tl && q.tl.miracle && q.alive && !q.escaped && allied(q, t)); if (by) { t.miraT = G.time + 30; if (Math.random() < by.tl.miracle) { hp = .25; say = 'A MIRACLE'; } } }   // one throw of the dice every half minute
    if (!hp) for (const q of Legends.K(t, 'phoenix')) if (Legends.once(t, 'phoenix')) { hp = q.v.hp; say = Legends.find(t.cls, q.id) ? Legends.find(t.cls, q.id).s.n : 'PHOENIX'; for (const o of Legends.near(t, 6)) Legends.mend(o, q.v.heal, 1); Legends.ring(guardBlow(t, 20, { skill: 1, kb: 1, fire: 1 }), tx(t), ty(t), 2, t.cls); }
    if (!hp) return false;
    t.alive = true; t.hp = Math.max(1, Math.round(t.maxhp * hp)); t.inv = Math.max(t.inv, 2); t.envCd = 1.5; t.poison = 0; t.frozen = 0; if (kind === 'void') rescue(t);
    G.fx.push({ k: 'ring', x: t.x, y: t.y, t: .35 }, { k: 'splat', x: t.x, y: t.y, c: 5, w: 'light', t: .8, d: .8 }); floatText(t.x, t.y - 18, say + '!', 2); sfx('perfect_block'); return true;
  },
  push: (t, n) => t.tl && t.tl.steady ? Math.round(n * (1 - t.tl.steady)) : n,
  release(p) { // the shield comes down on whoever stands in front of it
    const took = p.blk || 0; p.blk = 0;
    if (p.gSoul >= 4) for (const q of Legends.K(p, 'dread')) if (Legends.ready(p, q.id, 6)) { for (const e of Legends.foes(p, q.v.r)) if (ordinary(e) && !fearless(e)) { e.fleeT = Math.max(e.fleeT || 0, q.v.t); e.aware = true; } G.fx.push({ k: 'wv', x: p.x, y: p.y, r: q.v.r, c: p.cls, t: .6, d: .6 }); floatText(p.x, p.y - 26, 'KNEEL', 2); }
    if (took && !(p.frozen > 0)) for (const q of Legends.K(p, 'salvo')) if (Legends.ready(p, q.id, 1.5)) {
      const x = tx(p), y = ty(p), a = guardBlow(p, q.v.d, { skill: 1, kb: 1 }); if (q.v.w === 'axe') { Legends.rays(a, x, y, RING8, q.v.r); G.fx.push({ k: 'blades', x: p.x, y: p.y, r: q.v.r * .8, t: .45, d: .45 }); }
      else { const d = p.dir, all = []; for (const s of [-1, 0, 1]) { const u = x - DY[d] * s, v = y + DX[d] * s; if (solidT(u, v)) continue; const T_ = [[u, v], ...lineTiles(u, v, d, q.v.r).tiles], e = T_[T_.length - 1]; all.push(...T_); Legends.pounce('minotaur', { x: u * TS + 8, y: v * TS + 8 }, { x: e[0] * TS + 8, y: e[1] * TS + 8 }); } hitArea(a, all, p.x, p.y); G.fx.push({ k: 'zone', tiles: all, t: .25 }); }
      G.shake = Math.max(G.shake, .12); sfx('slam'); }
    if (took && !(p.frozen > 0)) for (const q of Legends.K(p, 'burstout')) if (Legends.ready(p, q.id, 1.5)) { const L = areaTiles(tx(p), ty(p), q.v.rad); if (q.v.w === 'bolt') for (const e of Legends.around(p, 9, q.v.rad)) G.fx.push({ k: 'arc', x0: p.x, y0: p.y, x1: e.x, y1: e.y, t: .3 }); hitArea(guardBlow(p, q.v.d, { skill: 1, kb: 1 }), L, p.x, p.y); G.fx.push({ k: 'wv', x: p.x, y: p.y, r: q.v.rad, c: p.cls, t: .4, d: .4 }, { k: 'zone', tiles: L, t: .2 }); G.shake = Math.max(G.shake, .12); sfx(q.v.w === 'bolt' ? 'lightning' : 'slam'); }
    if (!p.tl.bash || p.bashT > 0 || p.frozen > 0) return; const L = frontTiles(p, 1, false).tiles, n = p.tl.bash; if (!hostiles(p).some(e => L.some(([a, b]) => overTile(e, a, b)))) return; p.bashT = 1.5;
    const ab = { id: 'shield_bash', n: 'SHIELD BASH', g: 'melee', d: n, r: 1, cat: 'normal', slot: 'normal', rank: 0, kb: 1, cap: [40, 30], skill: 1, st: { stun: .3 } };
    hitArea({ n: ++atkSerial, own: p, ab, d: n, dm: n, dr: Math.round(n * .6), mul: p.dmgMul || 1, dir: p.dir, hit: new Set(), healed: 0 }, L, p.x, p.y); G.fx.push({ k: 'zone', tiles: L, t: .15 }, { k: 'wv', x: p.x + DX[p.dir] * 10, y: p.y + DY[p.dir] * 10, r: 1, c: 5, t: .25, d: .25 }); lunge(p, 1); sfx('slam');
  },
  covers: (p, t) => !!(p.tl && p.tl.dome && Math.hypot(p.x - t.x, p.y - t.y) <= p.tl.dome * TS),

  // --- hearts and friends ---
  // a heart touched by someone with these skills. False: nobody here needs it
  heart(p) {
    let part = p.tl && p.tl.share || 0; if (p.team === 0) for (const q of Legends.party()) if (q.graftT > 0 && q.alive) part = Math.max(part, q.graftV);   // the better of the two, never both
    const n = Math.round((20 + (p.tl && p.tl.heart || 0)) * (p.vnm > 0 ? .5 : 1) * (p.rg ? Rare.famine(p) : 1)), L = part ? Legends.near(p, 8).filter(q => q.hp < q.maxhp) : []; if (p.hp >= p.maxhp && !L.length) return false;
    if (Legends.K(p, 'noheart').length && !L.length) return false; if (!Legends.K(p, 'noheart').length) Legends.mend(p, n, 1, true); for (const q of L) if (Legends.mend(q, n * part, 1, true)) Legends.glow(q); sfx('heart'); return true;
  },
  reviveT: q => 2 * (1 - (q && q.tl && q.tl.revive || 0)),

  // --- as time passes, once per warrior and once for the maze ---
  timers(p, dt) {
    for (const k of ['furyT', 'wrathT', 'bashT', 'mercyT', 'comboT', 'strideT', 'ripT', 'hideT', 'richT', 'crownT', 'ambT', 'loomT', 'graftT', 'bankT']) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
    if (p.tl.rest && p.alive) { p.calmT = p.hp < (p.calmHp || 0) || G.enemies.some(e => e.aware && !ours(p, e) && Math.hypot(e.x - p.x, e.y - p.y) < 6 * TS) ? 0 : (p.calmT || 0) + dt; if (p.calmT > 4 && p.hp < p.maxhp * p.tl.rest[1]) p.hp = Math.min(p.maxhp * p.tl.rest[1], p.hp + p.tl.rest[0] * dt); p.calmHp = p.hp; }
    if (p.tl.K) Legends.tick(p, dt);
    // a companion with Healing Pulse looks after the others
    if (p.ai && (p.tl.pulse || Legends.K(p, 'aid').some(q => q.on === 'magic')) && !p.aw && !(p.mercyT > 0) && p.alive && p.mana >= 25 && p.cd <= 0 && p.frozen <= 0 && !p.blocking && Legends.near(p, 3).some(q => q.hp < q.maxhp * .6)) { p.mercyT = 4; useAbility(p, 'magic'); }
  },
  tick(p, dt) { // the newer trees, once per warrior
    for (const q of Legends.K(p, 'bear')) if (p.alive && underGuard(p, 'bark') && p.gd.d - p.gd.t < 3) for (const e of Legends.foes(p, 1.4)) if (!(e.bearT > G.time)) { e.bearT = G.time + 1; knockback(e, p.x, p.y, q.v); G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .15 }); }
    for (const k in p.skT || NOSKILL) if (p.skT[k] > 0) p.skT[k] -= dt; if (p.comboN && !(p.comboT > 0)) p.comboN = 0; if (!p.alive || p.escaped) return;
    for (const q of Legends.K(p, 'pet')) { const w = G.minions.find(m => m.own === p && m.stays); if (w) { p.petT = 8; if (Math.hypot(w.x - p.x, w.y - p.y) > 10 * TS) { w.x = p.x; w.y = p.y; w.ttx = tx(p); w.tty = ty(p); } } else if ((p.petT = (p.petT || 0) - dt) <= 0) { Legends.call(p, { n: 1, d: q.v, look: 'wolf' }, true); p.petT = 8; } }   // a fallen wolf is back in 8 seconds
    for (const q of Legends.K(p, 'sentry')) { const e = !(p.skT && p.skT[q.id] > 0) && nearFoe(p, 6); if (e && !e.minion && Legends.ready(p, q.id, q.v.every)) { G.fx.push({ k: q.v.w === 'bolt' ? 'splat' : 'drop', x: e.x, y: e.y, c: p.cls, w: q.v.w, t: .35, d: .35 }); strike(guardBlow(p, q.v.d, { skill: 1 }), e, p.x, p.y); sfx(q.v.w === 'bolt' ? 'zap' : 'arrow'); } }
    for (const q of Legends.K(p, 'burnaura')) { const L = Legends.foes(p, 1.6).filter(e => sightClear(tx(p), ty(p), tx(e), ty(e))); if (L.length && Legends.ready(p, q.id, 1)) { const a = guardBlow(p, q.v, { skill: 1 }); for (const e of L) { G.fx.push({ k: 'arc', x0: p.x, y0: p.y, x1: e.x, y1: e.y, t: .15 }); strike(a, e, p.x, p.y); } sfx('zap'); } }
    if (!(G.rush && Vaults.onBank(tx(p), ty(p)))) for (const q of Legends.K(p, 'pull')) for (const it of G.items) if (it.type === 'gold' || it.type === 'gem') { const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy); if (d < q.v * TS && d > 1) { it.x += dx / d * 120 * dt; it.y += dy / d * 120 * dt; } }
  },
  world(dt) {
    if (G.snares) { for (const s of G.snares) { s.t -= dt; hitArea(s.a, s.tiles, s.tiles[0] ? s.tiles[0][0] * TS + 8 : 0, s.tiles[0] ? s.tiles[0][1] * TS + 8 : 0, true); } G.snares = G.snares.filter(s => s.t > 0); }
    if (G.glyphs) { for (const g of G.glyphs) g.t -= dt; G.glyphs = G.glyphs.filter(g => g.t > 0); }
    for (const f of G.fields) if (f.roam && f.roam.left > 0 && f.own.alive) { const x = tx(f.own), y = ty(f.own); if (x !== f.roam.x || y !== f.roam.y) { f.roam.x = x; f.roam.y = y; f.roam.left--; f.tiles = blastTiles(f.ab, x, y, f.ab.rad, 0); } }
    for (const m of G.mines) if (m.clinic) for (const q of Legends.party()) if (q.alive && !q.escaped && !m.clinic.seen.has(q) && Math.hypot(q.x - m.tx * TS - 8, q.y - m.ty * TS - 8) < 1.8 * TS && Legends.mend(q, m.clinic.n, 1)) { m.clinic.seen.add(q); Legends.glow(q); }
    for (const e of G.enemies.slice()) if (e.wound) { const b = e.wound; b.t -= dt; b.n -= dt; if (b.n <= 0) { b.n += 1; hurt(e, b.d, e.x, e.y, b.own, 'wound', 0, { hp: true, cat: 'normal', cap: b.d }); G.fx.push({ k: 'spark', x: e.x, y: e.y - 4, t: .15 }); } if (b.t <= 0) e.wound = null; }
    if (G.flags) { for (const f of G.flags) f.t -= dt; G.flags = G.flags.filter(f => f.t > 0); }
    for (const e of G.enemies.slice()) if (e.holyB) { const b = e.holyB; b.t -= dt; b.n -= dt; if (b.n <= 0) { b.n += 1; hurt(e, b.d, e.x, e.y, b.own, 'holy', 0, { hp: true, cat: 'normal', cap: b.d }); G.fx.push({ k: 'spark', x: e.x, y: e.y - 4, t: .15 }); } if (b.t <= 0) e.holyB = null; }
    if (G.holy) { for (const h of G.holy) { h.t -= dt; h.n -= dt; if (h.n <= 0) { h.n += 1; for (const q of Legends.party()) if (q.alive && !q.escaped && Math.hypot(q.x - h.x, q.y - h.y) <= 2.3 * TS) Legends.mend(q, h.v, 1); } } G.holy = G.holy.filter(h => h.t > 0); }
    for (const q of Legends.party()) {
      if (q.alive || q.escaped) { q.downT = 0; continue; } q.downT = (q.downT || 0) + dt; if (q.downT < 2.5) continue;
      const by = G.players.find(o => o !== q && o.tl && o.tl.raise && o.alive && !o.escaped && o.team === 0); if (!by || !Legends.once(by, 'raise')) continue;
      q.x = q.px = q.safeX = by.x; q.y = q.py = q.safeY = by.y; Expedition.raise(q, by.tl.raise, 'RESURRECTED!'); G.fx.push({ k: 'splat', x: q.x, y: q.y, c: 5, w: 'light', t: .9, d: .9 }, { k: 'wv', x: q.x, y: q.y, r: 2, c: 5, t: .6, d: .6 }); announce(CLASSES[q.cls].name + ' RISES AGAIN!', 2.5);
    }
  }
};
