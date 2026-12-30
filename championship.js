'use strict';
// ===== The Fellowship Championship: four Fellowships, six trials, one champion =====
// A second kind of expedition. R = p.fw.run holds R.champ: the three rival Fellowships, who fights next, and every placing so far.
// Fellowship 0 is yours; 1 to 3 are the rivals, in the order of their corners and colors. A stage lost never ends the road.
// Relic Royale is fought with full Fellowships (Expedition). Every other trial is one champion from each, under the four-warrior rules of Arcade.
const CHAMP = { points: [3, 2, 1, 0], finale: [4, 2, 1, 0], keep: [1, .75, .5, .25], items: [99, 2, 1, 0], rest: .6, heal: .35, fell: .4, share: .25, gold: [[30, 12], [20, 8], [10, 4], [0, 0]] };
const Champ = {
  on: () => { const h = Expedition.hero; return !!(h && h.fw && h.fw.run && h.fw.run.champ); },
  MODE: { treasure: 'rush', key: 'key', hunt: 'hunt', escape: 'jail', siege: 'siege' },
  full: type => type === 'relic' || type === 'escape' || type === 'last' || type === 'toc',
  trials: ['treasure', 'key', 'hunt', 'escape', 'relic', 'last'],   // five of these, drawn anew each time, and the siege at the end
  size: S => S.type === 'toc' ? 1 : S.type === 'last' ? S.size || 3 : 3,
  // who of yours fights: everybody, or the one you chose and, in Doubles, the healthier of the other two
  squad(R, S) { const n = Champ.size(S), k = R.champ.pick; return n === 3 ? [0, 1, 2] : [k, ...[0, 1, 2].filter(i => i !== k).sort((a, b) => R.hp[b] - R.hp[a])].slice(0, n); },
  form: S => S.type === 'toc' ? 'ONE WARRIOR FROM EACH TIED FELLOWSHIP' : S.type === 'last' ? Champ.size(S) === 3 ? 'FELLOWSHIP WARFARE: TWELVE WARRIORS' : Champ.size(S) === 2 ? 'DOUBLES: TWO FROM EACH FELLOWSHIP' : 'CHAMPION\'S DUEL: ONE FROM EACH FELLOWSHIP' : Champ.full(S.type) ? 'FULL FELLOWSHIPS: TWELVE WARRIORS' : 'CHAMPION\'S TRIAL: ONE FROM EACH FELLOWSHIP',
  // a new championship: the rivals are chosen now and stay to the end; no curses, the rivals are the hazard
  begin(p) {
    Expedition.begin(p); const F = p.fw, R = F.run, draw = mrand.shuffle(Champ.trials.slice()); R.route.forEach((s, i) => { s.mods = []; if (i < R.route.length - 1) s.type = draw[i]; if (s.type === 'last') s.size = 1 + mrand.int(0, 2); });
    R.champ = { rivals: TeamHue.deal(TeamHue.mine(F), Champ.dress(F, Teams.rivals(Fellow.party(p), 3, F.rivals)).map(r => Object.assign(r, { hue: undefined }))).map(r => ({ id: r.id, key: r.key, her: r.her, name: r.name, hue: r.hue, style: r.style, who: r.who.map(m => ({ cls: m.cls, cos: m.cos, hp: 1 })) })), pick: 0, log: [] };
    SaveManager.save();
  },
  // a road set out on without rivals (the old classic kind) meets them at its next stage. What is behind it scored for nobody
  join(p) {
    const F = p.fw, R = F.run; if (!R || R.champ || !R.route.every((s, i) => i === R.route.length - 1 ? s.type === 'siege' : Champ.trials.includes(s.type))) return;
    R.route.forEach(s => { s.mods = []; if (s.type === 'last') s.size = s.size || 3; });
    R.champ = { rivals: TeamHue.deal(TeamHue.mine(F), Champ.dress(F, Teams.rivals(Fellow.party(p), 3, F.rivals)).map(r => Object.assign(r, { hue: undefined }))).map(r => ({ id: r.id, key: r.key, her: r.her, name: r.name, hue: r.hue, style: r.style, who: r.who.map(m => ({ cls: m.cls, cos: m.cos, hp: 1 })) })), pick: 0, log: R.log.map(l => ({ type: l.type, place: [1, 2, 3, 4], pts: [0, 0, 0, 0] })) };
    SaveManager.save();
  },
  dress: (F, rows) => typeof Houses === 'undefined' ? rows : Houses.dress(F, rows),
  // the rivals as Fellowships of twelve-warrior battles know them
  lineup() { const F = Expedition.hero.fw; return F.run.champ.rivals.map(r => ({ id: r.id, key: r.key, her: r.her, name: r.name, hue: r.hue, style: r.style, rec: F.rivals && F.rivals[r.key || r.id] ? Object.assign({}, F.rivals[r.key || r.id]) : undefined, who: r.who.map(m => ({ cls: m.cls, cos: m.cos })) })); },
  play(p) {
    const R = p.fw.run, S = R.route[R.stage], C = R.champ; Expedition.hero = p; TeamHue.deal(TeamHue.mine(p.fw), C.rivals);
    if (Champ.full(S.type)) return Expedition.play(p);
    // each rival decides from its own people alone: whoever is freshest, give or take
    const foes = C.rivals.map(r => r.who.map((m, i) => [m.hp + Math.random() * .15, i]).sort((a, b) => b[0] - a[0])[0][1]), cls = Fellow.party(p)[C.pick], cos = C.pick ? 0 : p.cos;
    startMatch({ cls, cos, world: S.world, mode: Champ.MODE[S.type], seed: S.seed, dur: undefined, champ: { foes }, roster: [{ cls, cos }, ...C.rivals.map((r, i) => r.who[foes[i]])] });
  },
  // called by newGame() once the Arcade round is laid out
  setup(G, c) {
    const p = Expedition.hero, F = p.fw, R = F.run, C = R.champ, avg = Fellow.party(p).reduce((a, cls) => a + Fellow.maxhp(p, cls), 0) / 3;
    G.champ = { who: [C.pick, ...c.foes], done: false, hue: [TeamHue.mine(F), ...C.rivals.map(r => r.hue)] }; G.me = 0; G.myHue = TeamHue.mine(F);
    Expedition.outfit(p, G.players[0], C.pick); G.players[0].ours = true;
    G.ease = questLevel(F); G.hpMul = (G.hpMul || 1) * G.ease.foes; G.spdMul = G.spdMul || 1; for (const e of G.enemies) e.hp = e.maxhp = Math.max(1, Math.round(e.maxhp * G.ease.foes));
    C.rivals.forEach((r, i) => { const q = G.players[i + 1], m = r.who[c.foes[i]]; Expedition.arm(q, avg, R.stage, F.exp, ((F.rivals || {})[r.key || r.id] || {}).met); q.hp = Math.max(1, Math.round(q.maxhp * m.hp)); q.band = r.name; });
    // on a road's first trial an old rival is named (in the battles of Fellowships the maze does that itself)
    if (!R.stage && !G.teams) { const old = C.rivals.map(r => ({ r, h: (F.rivals || {})[r.key || r.id] })).filter(q => q.h && q.h.met).sort((a, b) => b.h.behind - a.h.behind)[0]; if (old) announce(old.r.name + ' RETURNS!', 2.6); }
  },
  // who finished where, and whether they achieved anything at all: [yours, rival, rival, rival]
  places() {
    if (G.teams) return G.teams.map((t, i) => ({ place: t.place, ok: G.brk ? Breakout.scored(i) : G.lms ? true : t.pts > 0 }));
    const shared = G.rush ? G.rush.places : G.hunt ? G.hunt.places : null, L = G.ranking || G.players;
    const did = p => G.rush ? p.bank > 0 : G.hunt ? !!G.hunt.result && G.hunt.result.rows[p.id].total > 0 : G.siege ? !!G.bossDown && p.ms > 0 : G.seals ? !!p.escaped || p.seals > 0 : !!p.escaped || p.ms > 0 || p.freed > 0;
    return G.players.map(p => ({ place: shared ? shared[p.id] : L.indexOf(p) + 1, ok: !!did(p) }));
  },
  record(C, type, res) {
    const table = type === 'toc' ? [0, 0, 0, 0] : type === 'siege' ? CHAMP.finale : CHAMP.points, row = { type, place: res.map(r => r.place), pts: res.map(r => r.ok ? table[r.place - 1] : 0) };
    C.log.push(row); return row;
  },
  total: (C, t) => C.log.reduce((a, r) => a + r.pts[t], 0),
  // the table, best first: points, then most firsts, most seconds, the better place in the latest trial, then trials finished ahead of one another
  table(C) {
    const n = (t, k) => C.log.filter(r => r.place[t] === k && r.pts[t]).length, last = t => { const r = C.log[C.log.length - 1]; return !r ? 0 : r.pts[t] ? r.place[t] : 5; }, ahead = (a, b) => C.log.reduce((s, r) => s + Math.sign(r.pts[a] - r.pts[b]), 0);
    return [0, 1, 2, 3].sort((a, b) => (b === C.champion) - (a === C.champion) || Champ.total(C, b) - Champ.total(C, a) || n(b, 1) - n(a, 1) || n(b, 2) - n(a, 2) || last(a) - last(b) || ahead(b, a) || (a === 0 ? 1 : b === 0 ? -1 : a - b));
  },
  own: () => Expedition.hero && Expedition.hero.fw && Expedition.hero.fw.name || 'YOUR FELLOWSHIP',
  name: (C, t) => t ? C.rivals[t - 1].name : Champ.own(),
  short: (C, t) => (t ? C.rivals[t - 1].name : Champ.own()).replace(/^THE /, ''),
  // the end of the road. Coming home takes first place, and the lord of the last dungeon beaten
  verdict(R) {
    const C = R.champ, rank = Champ.table(C).indexOf(0) + 1, win = rank === 1 && !!C.lord, k = win ? 0 : Math.max(1, rank - 1);
    return { rank, win, share: CHAMP.keep[k], items: CHAMP.items[k] };
  },
  // health between trials. played: the warrior who fought, or null for somebody who rested
  mend: (hp, played) => !played ? Math.min(1, hp + CHAMP.rest) : played.alive || played.escaped ? Math.min(1, played.hp / played.maxhp + CHAMP.heal) : CHAMP.fell,
  // a champion's trial is over. forfeit: walked out of it
  finish(forfeit) {
    if (!G.champ || G.champ.done) return; G.champ.done = true; G.over = true;
    const p = Expedition.hero, F = p.fw, R = F.run, C = R.champ, S = R.route[R.stage], n = R.stage, pick = G.champ.who[0], me = G.players[0];
    const res = Champ.places(); if (forfeit) res[0] = { place: 4, ok: false };
    if (S.type === 'siege') C.lord = !!G.bossDown && !forfeit;
    const row = Champ.record(C, S.type, res), place = res[0].place, ok = res[0].ok, kills = me.stats.kills;
    const gold = ok ? Math.floor(me.score / 40) + CHAMP.gold[place - 1][0] + CHAMP.gold[place - 1][1] * n : 0, xp = Math.round((40 + 15 * n + 8 * kills) * (ok && place === 1 ? TEAMS.crown[1] : 1));
    const rep = G.report = { win: ok && place <= 2, stage: n + 1, type: S.type, world: S.world, score: me.score, gold, xp, kills, levels: [], loot: [], recruited: [], goals: [], done: false, place };
    if (typeof Prestige !== 'undefined') Prestige.stage(p, rep.win, gold);
    R.score += me.score; R.gold += gold; R.kills += kills; F.total.kills += kills; R.log.push({ world: S.world, type: S.type, win: rep.win, score: me.score });
    Fellow.party(p).forEach((cls, i) => {
      const m = Fellow.entry(p, cls), mine = i === pick, up = Experience.add(m, mine ? xp : Math.round(xp * CHAMP.share)); if (up.length) rep.levels.push(CLASSES[cls].name + ' ' + m.level);
      if (mine) { m.kills += kills; m.gold += gold; if (rep.win) { m.stages++; if (S.type === 'siege') m.bosses++; } }
      R.hp[i] = Champ.mend(R.hp[i], mine ? me : null); if (mine) (R.power || (R.power = []))[i] = me.alive || me.escaped ? Math.min(CFG.power.carry, powerOf(me)) : 0;
      const g = GOALS[cls]; if (!m.goal && m[g[2]] >= g[3]) { m.goal = 1; F.inv.push('L' + cls); F.total.legend++; rep.goals.push(g[4]); }
    });
    C.rivals.forEach((r, k) => r.who.forEach((m, i) => { m.hp = Champ.mend(m.hp, i === G.champ.who[k + 1] ? G.players[k + 1] : null); }));
    const hm = Fellow.entry(p, p.cls); p.level = hm.level; p.xp = hm.xp; p.sp = hm.sp; p.stats.kills += kills; p.stats.matches++;
    if (ok && (place === 1 || place === 2 && Math.random() < .6)) { const id = Fellow.loot(p, place === 1); R.loot.push(id); rep.loot.push(gearById(id).name); }
    C.pick = R.hp.indexOf(Math.max(...R.hp));
    Champ.after(p, rep, row);
  },
  // shared with the twelve-warrior stages: tell how it stands, then move on
  after(p, rep, row) {
    const R = p.fw.run, C = R.champ; if (R.route[R.stage].type === 'toc') C.champion = row.place.indexOf(1); rep.champ = { mine: row.pts[0], table: Champ.table(C).map(t => Champ.short(C, t) + ' ' + Champ.total(C, t)) };
    if (typeof Standings !== 'undefined') Standings.snap(p, rep);
    R.stage++; if (R.stage >= Expedition.long(R) && Champ.tied(R)) rep.champ.tie = true; if (R.stage >= Expedition.long(R)) { rep.champ.rank = Champ.table(C).indexOf(0) + 1; rep.champ.lord = !!C.lord; if (!rep.champ.tie) Teams.history(p.fw, C, Champ.table(C)); Expedition.close(false, rep); }
    SaveManager.save();
  },

  // the lord beaten and level on points at the top with somebody: one more fight, for those who are level
  tied(R) {
    const C = R.champ; if (!C.lord || C.toc) return false; const best = Math.max(...[0, 1, 2, 3].map(t => Champ.total(C, t))), L = [0, 1, 2, 3].filter(t => Champ.total(C, t) === best);
    if (L.length < 2 || !L.includes(0)) return false; C.toc = L; R.route.push({ type: 'toc', world: mrand.int(0, WORLDS.length - 1), seed: 1 + mrand.int(0, 999999), mods: [] }); return true;
  },

  // ---------- the road between two trials ----------
  // left and right: the buttons. up and down: who fights next
  pick(p, d) { const C = p.fw.run.champ; C.pick = (C.pick + d + 3) % 3; U.abandon = 0; sfx('menu'); },
  road(s, p, F, H) {
    const R = F.run, C = R.champ, S = R.route[R.stage], O = OBJ[S.type], full = Champ.full(S.type), party = Fellow.party(p), squad = Champ.squad(R, S), choose = Champ.size(S) < 3 || !full;
    panel(12, 84, 744, 78, s); journey(s, R.route, R.stage, 96);
    panel(12, 170, 300, 170, s); T2(WORLDS[S.world].name, 162, 180, s.gold, fitK(WORLDS[S.world].name, 280, 3), s.pal, 'c'); T2(O.name, 162, 212, s.l, fitK(O.name, 280, 2), s.pal, 'c');
    wrap(Champ.form(S), 276).forEach((l, i) => T2(l, 162, 236 + i * 14, s.gold, 1, s.pal, 'c'));
    wrap(S.type === 'toc' ? 'CHAMPIONSHIP TIED! SELECT YOUR WARRIOR. FULL HEALTH. ONE FINAL BATTLE' : S.type === 'last' ? 'ONE LIFE EACH. THE LAST FELLOWSHIP WITH A WARRIOR STANDING WINS' : S.type === 'relic' ? 'FOUR FELLOWSHIPS, THREE ALTARS. THE MOST DOMINION PLACES FIRST' : S.type === 'escape' ? 'TWO OF YOUR THREE ARE LOCKED UP. FREE THEM. ALL THREE MUST WALK OUT' : (MODES.find(m => m.id === Champ.MODE[S.type]) || O).desc || O.tip, 276).slice(0, 4).forEach((l, i) => T2(l, 162, 272 + i * 15, s.dim, 1, s.pal, 'c'));
    // the standings: every trial, then the sum
    panel(320, 170, 436, 170, s); T2('CHAMPIONSHIP', 332, 180, s.gold, 1, s.pal); for (let k = 0; k < 6; k++) T2(String(k + 1), 578 + k * 24, 180, k === R.stage ? s.l : s.dim, 1, s.pal, 'c'); T2('TOTAL', 744, 180, s.gold, 1, s.pal, 'r');
    Champ.table(C).forEach((t, i) => {
      const y = 196 + i * 34, hue = t ? C.rivals[t - 1].hue : TeamHue.mine(F); plate(328, y, 420, 30, t ? s.stone : s.l, s.lo); rectF(PCOL[hue], 332, y + 4, 5, 22); const her = t ? C.rivals[t - 1].her : typeof ForgeStore !== 'undefined' && ForgeStore.arms(Expedition.hero.fw); if (her) Heraldry.mark(her, 340, y + 4, 22); else rectF(PCOL[hue], 340, y + 9, 12, 12);
      const nm = Champ.name(C, t).replace(/^THE /, ''); T2(nm, 368, y + 8, t ? s.l : s.gold, fitK(nm, 200, 2), s.pal);
      for (let k = 0; k < 6; k++) T2(C.log[k] ? String(C.log[k].pts[t]) : '-', 578 + k * 24, y + 11, C.log[k] && C.log[k].pts[t] ? s.l : s.dim, 1, s.pal, 'c'); T2(String(Champ.total(C, t)), 740, y + 7, s.gold, 2, s.pal, 'r');
    });
    party.forEach((cl, i) => {
      const x = 12 + i * 250, fights = full && !choose || (full ? squad.includes(i) : C.pick === i), hp = S.type === 'toc' ? 1 : R.hp[i]; plate(x, 346, 244, 62, fights ? s.l : s.stone, fights ? s.lo : s.bg); warrior(KEEPPAL, cl, i ? 0 : p.cos, x + 32, 352, 46, fellowCol(Expedition.hero.fw));
      T2(cname(cl), x + 62, 353, s.l, fitK(cname(cl), 120, 2), s.pal); T2('LV ' + Fellow.entry(p, cl).level, x + 234, 355, s.dim, 1, s.pal, 'r'); T2(Math.round(Fellow.maxhp(p, cl) * hp) + ' / ' + Fellow.maxhp(p, cl) + ' HEALTH', x + 62, 372, hp > .5 ? s.dim : s.gold, 1, s.pal);
      T2(fights ? 'FIGHTS' : 'RESTS  +' + Math.round(CHAMP.rest * 100) + '%', x + 62, 388, fights ? s.gold : s.dim, 1, s.pal);
      if (choose) hit(x, 346, 244, 62, () => { C.pick = i; U.abandon = 0; sfx('menu'); });
    });
    const bs = [['BEGIN THE TRIAL', 12, 494], [U.abandon ? 'SURE? GIVE UP' : 'ABANDON', 514, 242]], acts = HQD.road.acts(p);
    bs.forEach(([l, x, w], i) => { button(x, 414, w, 56, s, H.rb === i, l, '', fitK(l, w - 24, 3)); hit(x, 414, w, 56, () => { H.rb = i; acts[i](); }); });
    T2(H.rb === 0 ? !choose ? 'Q OR PORTRAIT: SWITCH WARRIOR   MENU: GIVE ORDERS' : 'UP/DOWN OR TAP: CHOOSE WHO FIGHTS' : 'COUNTS AS A DEFEAT', 384, 478, s.dim, 1, s.pal, 'c');
    return !choose ? 'LEFT/RIGHT: CHOOSE   A: GO   B: SAVE AND REST' : 'UP/DOWN: CHAMPION   A: GO   B: SAVE AND REST';
  }
};
