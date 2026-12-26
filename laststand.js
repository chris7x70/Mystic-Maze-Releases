'use strict';
// ===== Last Man Standing of a championship, and the Trial of Champions that settles a tie =====
// Fellowships on one board (teams.js): one life each, no respawns. A warrior who stays out of this trial is benched: not alive to the game.
// G.lms is what everyone may know.
const STAND = {
  hunt: 60, final: 150, toc: [20, 40],        // seconds: when the bloodshed begins, when the arena starts to close; in a Trial of Champions, both
  shut: 20, zone: [[24, 17], [4, 4]],         // the arena is at its smallest this long before the clock runs out; half sizes, open and closed
  burn: [8, 16], budget: 12, names: ['', 'CHAMPION\'S DUEL', 'DOUBLES', 'FELLOWSHIP WARFARE']
};
const Stand = {
  // squads: for each Fellowship, the places (0 to 2) of those who fight; an empty list stays out altogether
  setup(squads, toc) {
    G.teams.forEach((q, t) => { for (const p of Teams.crew(t)) if (!squads[t].includes(p.no)) Stand.bench(p); });
    const [hunt, final] = toc ? STAND.toc : [STAND.hunt, STAND.final];
    G.lms = { size: Math.max(...squads.map(s => s.length)), toc: !!toc, hunt, final, phase: 0, gone: [0, 0, 0, 0], alone: [0, 0, 0, 0], zoneT: 1, field: squads.map(s => s.length) };
    for (let t = 0; t < G.teams.length; t++) if (!squads[t].length) G.lms.gone[t] = -1;
    const mine = Teams.crew(0).find(p => p.no === squads[0][0]); G.players.forEach(p => { if (p.team === 0) p.ai = p !== mine; }); G.me = G.players.indexOf(mine);
    G.items = G.items.filter(i => i.type !== 'hourglass');
    if (toc) {   // nothing but the warriors: no monsters, nothing to pick up, nothing from the sky
      G.enemies.length = 0; G.items.length = 0; G.drops.length = 0; G.sched = []; G.budget = G.budgetBase = 0; G.popT = G.stoneT = 1e9; G.W.chests.length = 0; for (const s of G.W.spawners) s.sealed = true;
      for (const p of G.players) if (p.alive) { p.hp = p.maxhp; p.mana = 50; }
    }
    announce(toc ? 'TRIAL OF CHAMPIONS: ONE FINAL BATTLE' : 'ONE LIFE EACH. ' + STAND.names[G.lms.size], 4);
  },
  bench(p) { p.benched = true; p.alive = false; p.out = true; p.respawnT = 0; p.hp = 0; },

  // ---------- small questions ----------
  living: t => Teams.crew(t).filter(p => p.alive),
  left: () => G.teams.filter((q, t) => Stand.living(t).length).length,
  zone() { const L = G.lms, k = clamp((G.time - L.final) / Math.max(1, G.dur - STAND.shut - L.final), 0, 1), [a, b] = STAND.zone; return [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k)]; },
  outside(p, margin = 0) { const z = Stand.zone(); return Math.abs(tx(p) - 23) > z[0] - margin || Math.abs(ty(p) - 16) > z[1] - margin; },
  // called by killPlayer(): out for good
  fallen(p, owner) {
    const T_ = G.teams[p.team]; T_.fell++; p.out = true; p.outT = G.time; p.respawnT = 0;
    if (owner && owner.isPlayer && owner.team !== p.team) { const b = owner.beat || (owner.beat = {}); b[p.team] = (b[p.team] || 0) + 1; if (owner.team === 0) G.stageXp = (G.stageXp || 0) + 12; }
    if (!Stand.living(p.team).length && !G.lms.gone[p.team]) { G.lms.gone[p.team] = G.time || .01; announce(T_.name + (G.lms.size > 1 ? ' IS NO MORE!' : ' HAS FALLEN!'), 2.6); }
  },

  // ---------- every step ----------
  tick(dt) {
    const L = G.lms; if (G.over) return;
    if (L.phase < 1 && G.time >= L.hunt) { L.phase = 1; announce('THE BLOODSHED!', 2.6); sfx('collapse'); for (const tr of G.W.traps) tr.hot = true; if (!L.toc) { G.frenzy = true; G.budget += STAND.budget; } }
    if (L.phase < 2 && G.time >= L.final) { L.phase = 2; announce('THE FINAL STAND: THE ARENA CLOSES!', 3); sfx('warn'); G.shake = .5; }
    if (L.phase === 2 && (L.zoneT -= dt) <= 0) { L.zoneT = 1; const d = STAND.burn[G.dur - G.time < STAND.shut ? 1 : 0]; for (const p of G.players) if (p.alive && !p.aw && Stand.outside(p)) { p.hp -= d; p.flash = .2; sfx('hurt'); if (p.hp <= 0) killPlayer(p, null, 'fire'); } }
    for (let t = 0; t < G.teams.length; t++) {
      const n = Stand.living(t); G.teams[t].pts = n.length;
      if (n.length === 1 && L.field[t] > 1 && !L.alone[t]) { L.alone[t] = 1; announce('THE ' + CLASSES[n[0].cls].name + ' STANDS ALONE!', 3); sfx('secret'); G.fx.push({ k: 'ring', x: n[0].x, y: n[0].y, t: .35 }); }
    }
    Stand.rank();
  },
  // whoever still stands is ahead of whoever fell; among the fallen, later is better. Still standing when time runs out: more warriors, then more health
  rank() {
    const L = G.lms, n = t => Stand.living(t).length, hp = t => Stand.living(t).reduce((a, p) => a + p.hp / p.maxhp, 0), at = t => n(t) ? 1e9 : L.gone[t];
    const order = G.teams.map((q, t) => t).sort((a, b) => at(b) - at(a) || n(b) - n(a) || hp(b) - hp(a) || a - b); order.forEach((t, i) => { G.teams[t].place = i + 1; }); return order;
  },
  over: () => Stand.left() <= 1,

  // ---------- computer warriors ----------
  ai(p, consider, B) {
    if (G.lms.phase === 2 && Stand.outside(p, 2)) for (const [x, y] of [[23, 20], [18, 16], [28, 16], [23, 9]]) consider(x, y, 5000, 'item');
    for (const q of G.players) if (q !== p && q.alive && !allied(p, q) && !unseen(q)) { const d = B.dist[idx(tx(q), ty(q))]; if (d >= 0) consider(tx(q), ty(q), (G.lms.phase ? 900 : 300) * (p.hp < p.maxhp * .3 ? .25 : 1), 'fight'); }
    for (const c of G.W.chests) if (c.state === 0) consider(c.x, c.y, G.lms.phase ? 120 : 300, 'chest');
  },
  // companions come in from the edge first; otherwise their order stands
  ally(p, B) {
    if (G.lms.phase !== 2 || !Stand.outside(p, 2)) return null;
    let best = null, bd = 1e9; for (const [x, y] of [[23, 20], [18, 16], [28, 16], [23, 9]]) { const d = B.dist[idx(x, y)]; if (d >= 0 && d < bd) { bd = d; best = [x, y, 'item']; } } return best;
  },

  // ---------- on screen ----------
  ground() {
    if (G.lms.phase < 2 && G.time < G.lms.final - 10) return; const [zx, zy] = Stand.zone(), x0 = (23 - zx) * TS, y0 = (16 - zy) * TS, w = (zx * 2 + 1) * TS, h = (zy * 2 + 1) * TS, c = G.pal[Math.floor(G.time * 4) % 2 ? 2 : 1];
    rectF(c, x0, y0, w, 3); rectF(c, x0, y0 + h - 3, w, 3); rectF(c, x0, y0, 3, h); rectF(c, x0 + w - 3, y0, 3, h);
  },
  marks(me) { return G.players.filter(q => q.alive && q.team !== me.team && !unseen(q)).map(q => [q.x, q.y, colOf(q)]); },
  // under the clock: every Fellowship's fighters, the fallen crossed out; a last one standing flashes
  hud(p) {
    const pal = G.pal, L = G.lms, y = HUDH, w = 100, x0 = Math.round((VW - w * 4 - 130) / 2), flash = Math.floor(G.time * 5) % 2; rectF(pal[0], x0 - 4, y, w * 4 + 138, 21);
    G.teams.forEach((q, t) => { const x = x0 + t * w, c = PCOL[hueOf(t)]; if (t === p.team) rectF(pal[1], x, y + 2, w - 6, 17); const n = Stand.living(t).length; if (L.alone[t] && n && flash) rectF(pal[2], x + 1, y + 3, 15, 15); Teams.mark(t, x + 3, y + 5, 2, c);
      Teams.crew(t).filter(m => !m.benched).forEach((m, k) => { const X = x + 20 + k * 18; if (m.alive) { rectF(c, X, y + 5, 14, 11); rectF(pal[0], X + 2, y + 13, 10, 2); rectF(c, X + 2, y + 13, Math.max(1, Math.round(10 * m.hp / m.maxhp)), 2); } else { rectF(pal[1], X, y + 5, 14, 11); for (let j = 0; j < 9; j++) { rectF(c, X + 2 + j, y + 6 + j, 2, 1); rectF(c, X + 11 - j, y + 6 + j, 2, 1); } } }); });
    const next = L.phase === 0 ? 'BLOODSHED ' + clock(L.hunt - G.time) : L.phase === 1 ? 'ARENA CLOSES ' + clock(L.final - G.time) : 'FINAL STAND'; T2(next, x0 + w * 4 + 64, y + 7, L.phase === 2 && flash ? 1 : 2, 1, pal, 'c');
  },
  tip: () => G.lms.toc ? 'NOTHING BUT YOU AND YOUR RIVALS. STAY INSIDE THE CLOSING WALLS' : 'ONE LIFE EACH. THE LAST FELLOWSHIP WITH A WARRIOR STANDING WINS. KILLS DO NOT COUNT',
  guide(me) {
    const L = G.lms; if (L.phase === 2 && Stand.outside(me, 1)) return { k: 'in', t: 'GET INSIDE THE CLOSING WALLS', to: [23 * TS + 8, 16 * TS + 8] };
    if (L.phase === 0) { const c = Guide.closest(me, G.W.chests.filter(c => c.state === 0).map(c => [c.x * TS + 8, c.y * TS + 8])); return { k: 'arm', t: c ? 'ARM YOURSELF BEFORE THE BLOODSHED' : 'BE THE LAST FELLOWSHIP STANDING', to: c }; }
    return { k: 'stand', t: 'BE THE LAST FELLOWSHIP STANDING', to: Guide.closest(me, G.players.filter(q => q.alive && q.team !== me.team && !unseen(q)).map(q => [q.x, q.y])) };
  }
};
