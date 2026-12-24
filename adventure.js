'use strict';
// ===== The Adventure: one long scrolling dungeon. Exploration, puzzles, sealed fights, sanctuaries, the backpack, saving. =====
// Saved in the campaign as p.fw.adv. The save is written at a sanctuary (or after a fall). Leaving in between returns you to the last sanctuary
// exactly as you left it; falling keeps the doors you opened but costs everything you carried.
const RELICS = [['SILVER CHALICE', 60], ['SAINTS FINGER', 80], ['BLACK PEARL', 110], ['GOLDEN MASK', 140], ['BURIAL CROWN', 190]];
const DIFFS = [{ name: 'GENTLE', hp: .7, gold: .8 }, { name: 'NORMAL', hp: 1, gold: 1 }, { name: 'DEADLY', hp: 1.4, gold: 1.5 }];
const BULK = { boss: [1.5, 2.1, 2.8], keeper: [2, 3, 4] };   // gentle, normal, deadly. Three warriors fight these together: measured with tools/sim-adventure.js
const Adventure = {
  // ---------- the campaign side ----------
  offer(p) { const r = new RNG((p.fw.total.done * 977 + (p.fw.advs || 0) * 131 + p.cls * 17 + 5) >>> 0); return r.shuffle(Object.keys(CONTRACTS)).slice(0, 3); },
  begin(p, contract, diff) {
    const F = p.fw, seed = 1 + mrand.int(0, 99999999), free = CLASSES.map((c, i) => i).filter(i => i !== p.cls && !F.comps.includes(i) && !F.recruited.includes(i));
    F.adv = { seed, contract, diff, name: AdvGen.names(seed), at: 0, done: [], keys: [], shards: 0, seen: '', time: 0, gold: 0, items: 0, xp: 0, kills: 0, falls: 0, captive: free.length ? mrand.pick(free) : -1 };
    SaveManager.save(); Adventure.play(p);
  },
  play(p) { Expedition.hero = p; startMatch({ cls: p.cls, cos: p.cos, world: 3, mode: 'rush', adv: p.fw.adv }); },

  // called by newGame() once the maze exists
  setup(G, R) {
    const p = Expedition.hero, A = G.adv = G.W.A; Object.assign(A, { run: R, done: new Set(R.done), keys: new Set(R.keys), gold: 0, pack: [], xp: 0, kills: 0, goldSum: 0, relics: 0, bosses: 0, haul0: 0, enc: null, fallT: 0, winT: 0, inSanct: -1, healT: 0, seeT: 0, mobT: 0, clock: R.time, msg: '', msgT: 0, reg: 0, lit: {}, order: {}, block: {} });
    G.stage = { type: 'adventure', mods: [], world: 3 }; G.coop = true; G.me = 0; G.order = 0; G.dur = 1e9; G.goal = { have: 0, need: 1 }; G.stageGold = 0; G.haul = 0; G.killed = 0; G.sched = []; G.budget = 60; G.stoneT = 1e9; G.spdMul = 1; G.hpMul = 1; G.exitOpen = false;
    G.seen = Adventure.unpack(R.seen);
    const at = A.regions[R.at].main; Adventure.muster(G, p, at);
    for (const g of A.regions.map(q => q.gate).filter(Boolean)) if (A.done.has(g.id)) G.t[idx(g.x, g.y)] = T.FLOOR;
    for (const d of A.doors) if (A.done.has(d.id)) G.t[idx(d.x, d.y)] = T.FLOOR;
    for (const s of A.sites) if (s.k === 'stones') Adventure.setStones(s, A.done.has(s.id));
    for (const c of G.W.chests) if (A.done.has(c.id)) c.state = 2;
    for (const s of G.W.secrets) if (G.W.chests.some(c => c.x === s.x && c.y === s.y && c.state)) { s.found = true; }
    for (const l of A.loot) if (!A.done.has(l.id)) { const it = tileItem(G.runes && l.type === 'range' ? 'power' : l.type, l.x, l.y); it.lid = l.id; if (l.q) it.q = l.q; }
    for (const s of A.sites) if (A.done.has(s.id)) { if (s.k === 'flame') Adventure.quench(s); else if (s.k === 'short') G.t[idx(s.mx, s.my)] = T.FLOOR; else if (s.k === 'calm') Adventure.calm(s); }
    A.bellT = 0; A.inSanct = R.at;
    G.stageKill = (e, owner) => {
      A.kills++; G.killed++; if (e.mob) A.done.add(e.mob); const xp = QCFG.tierXP[Math.min(5, e.tier)] || 6; if (!e.summoned) { A.xp += xp; G.stageXp = A.xp; if (e.tier >= 3) A.gold += e.tier * 5; }
      if (owner && owner.isPlayer && owner.alive && owner.life) owner.hp = Math.min(owner.maxhp, owner.hp + owner.life);
      if (e.legend) { A.done.add('contract'); Adventure.fulfilled(); A.gold += 120; Adventure.drop(e.x, e.y, { k: 'gear', id: Adventure.rollGear(true) }); }
      if (e.portal) { A.done.add(e.site); const left = A.sites.filter(s => s.k === 'portal' && s.reg === e.reg && !A.done.has(s.id)).length; if (!left) Adventure.open(A.regions[e.reg].gate, 'THE LAST PORTAL FALLS. THE WAY IS OPEN!'); else Adventure.say('ONE PORTAL REMAINS'); }
    };
    announce(R.time ? R.name : 'YOU ENTER ' + R.name, 3.5);
  },
  muster(G, p, site) {
    const party = Fellow.party(p); G.players = [];
    party.forEach((cls, i) => { const q = makePlayer(i, cls, i === 0 ? p.cos : 0, i !== 0); q.team = 0; q.aiSkill = .95; Adventure.arm(p, q); q.hp = q.maxhp; G.players.push(q); });
    while (G.players.length < 4) { const i = G.players.length, q = makePlayer(i, 0, 0, true); q.team = 1; q.alive = false; q.out = true; G.players.push(q); }
    Adventure.stand(G.players, site);
  },
  // what the campaign gives this warrior. Also run again after changing gear at a sanctuary
  arm(p, q) {
    const c = CLASSES[q.cls], b = Fellow.bonus(p, q.cls), k = q.maxhp ? q.hp / q.maxhp : 1;
    q.maxhp = Fellow.maxhp(p, q.cls); q.hp = Math.max(1, Math.round(q.maxhp * k)); q.dmgMul = 1 + b.dmg; q.dr = b.dr; q.regen = (c.regen || 4) + b.regen; q.speed = (c.speed || 1) * (1 + b.speed); q.shieldMax = (c.shield || 100) + b.guard; q.shieldE = q.shieldMax; q.awPlus = b.aw; q.life = b.life; q.chestT = Math.max(.25, (c.chest || .85) - b.chest); q.useBonus = b.uses; Legends.arm(p, q);
  },
  stand(ps, s) { ps.slice(0, 3).forEach((q, i) => { q.x = q.px = q.safeX = (s.mx + [0, -1, 1][i]) * TS + 8; q.y = q.py = q.safeY = (s.my + 1) * TS + 8; q.dir = 0; q.aiPath = null; q.plan = null; }); },

  // ---------- every step ----------
  lead: () => G.players[G.me],
  regionAt(y) { const A = G.adv; for (const r of A.regions) if (y >= r.y0 - 1 && y <= r.y1) return r; return A.regions[0]; },
  inside: (s, x, y) => x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1,
  far: (x, y, l) => Math.abs(x - tx(l)) > 48 || Math.abs(y - ty(l)) > 32,
  awake(e) { const l = G.players[G.me]; return Math.abs(e.x - l.x) < 48 * TS && Math.abs(e.y - l.y) < 32 * TS; },
  tick(dt) {
    const A = G.adv, party = G.players.slice(0, 3); A.clock += dt; A.msgT = Math.max(0, A.msgT - dt); A.healT = Math.max(0, A.healT - dt);
    for (const p of party) p.revived = 0;   // here a friend can always bring you back
    const alive = party.filter(p => p.alive); Expedition.care(dt, party, alive);
    if (G.haul !== A.haul0) { A.gold += Math.max(0, G.haul - A.haul0) * 5; A.haul0 = G.haul; } G.stageGold = A.gold;
    if (A.winT > 0) { A.winT -= dt; if (A.winT <= 0) Adventure.finish(true); return; }
    if (A.fallT > 0) { A.fallT -= dt; if (A.fallT <= 0) Adventure.rise(); return; }
    if (!alive.length) { A.fallT = 3; announce('THE FELLOWSHIP HAS FALLEN', 3); sfx('die'); return; }
    const p = Adventure.lead(), x = tx(p), y = ty(p), reg = Adventure.regionAt(y);
    if (reg.i !== A.reg) { A.reg = reg.i; if (!A.done.has('r' + reg.i)) { A.done.add('r' + reg.i); announce(reg.name, 2.5); } }
    if (reg.main && Adventure.inside(reg.main, x, y) && CHAL[reg.k] && !A.done.has('n' + reg.i)) { A.done.add('n' + reg.i); announce(CHAL[reg.k].name, 2.5); }
    A.seeT -= dt; if (A.seeT <= 0) { A.seeT = .15; for (const q of alive) Adventure.look(tx(q), ty(q)); }
    A.mobT -= dt; if (A.mobT <= 0) { A.mobT = .25; Adventure.wake(x, y, reg); }
    if (reg.k === 'sanct' && Adventure.inside(reg.main, x, y)) { if (A.inSanct !== reg.i) { A.inSanct = reg.i; Adventure.bank(reg); } else if ((A.gold || A.pack.length) && !(A.bankT > G.time)) { A.bankT = G.time + 1; Adventure.commit(true); } } else A.inSanct = -1;
    Adventure.seals(p, x, y, reg, dt); Adventure.push(p, x, y, reg, dt); Adventure.doors(p, x, y);
    if (reg.k === 'plates' && !A.done.has(reg.main.id)) { const m = reg.main, on = m.plates.filter(([a, b]) => alive.some(q => tx(q) === a && ty(q) === b)).length; if (on > (m.on || 0)) sfx('gate'); m.on = on; if (on === m.plates.length) Adventure.solve(m, 'THE SCALES BALANCE. THE WAY IS OPEN!'); }
  },
  say(t) { const p = Adventure.lead(), A = G.adv; if (A.msgT > 0 && A.msg === t) return; A.msg = t; A.msgT = 1.6; floatText(p.x, p.y - 16, t, 2); },
  open(g, text) { const A = G.adv; if (A.done.has(g.id)) return; A.done.add(g.id); setTile(g.x, g.y, T.FLOOR); if (G.redrawTile) G.redrawTile(g.x, g.y); G.fx.push({ k: 'dust', x: g.x * TS + 8, y: g.y * TS + 8, t: .4 }); sfx('door'); G.shake = .2; if (text) announce(text, 3); },
  solve(s, text) { const A = G.adv; if (A.done.has(s.id)) return; A.done.add(s.id); A.xp += 40; sfx('secret'); if (s.north) Adventure.open(s.north, text); else announce(text, 3); },
  fulfilled() { const A = G.adv, i = A.plan.last - 1; announce(CONTRACTS[A.run.contract].done, 3.5); A.done.add('contract'); A.done.add(A.regions[i].gate.id); const g = A.regions[i].gate; setTile(g.x, g.y, T.FLOOR); sfx('unlock'); },

  // ---------- what the party can see: the map draws itself as you explore ----------
  look(x, y) {
    const S = G.seen, show = (a, b) => { if (a < 0 || b < 0 || a >= MW || b >= MH) return; const i = idx(a, b); if (!S[i]) { S[i] = 1; if (G.redrawTile) G.redrawTile(a, b); } };
    const q = [[x, y, 0]], been = new Set([idx(x, y)]);
    for (let h = 0; h < q.length; h++) { const [a, b, d] = q[h]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) show(a + i, b + j); if (d >= 8) continue; for (let k = 0; k < 4; k++) { const nx = a + DX[k], ny = b + DY[k], i = idx(nx, ny), t = tileAt(nx, ny); if (been.has(i) || (SOLID[t] && t !== T.POST && t !== T.BLOCK && t !== T.CRATE && t !== T.BARREL)) continue; been.add(i); q.push([nx, ny, d + 1]); } }
  },
  pack6: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_',
  zip(S) { let o = ''; for (let i = 0; i < S.length; i += 6) { let v = 0; for (let k = 0; k < 6; k++) if (S[i + k]) v |= 1 << k; o += Adventure.pack6[v]; } return o; },
  unpack(s) { const S = new Uint8Array(MW * MH); for (let c = 0; c < s.length; c++) { const v = Adventure.pack6.indexOf(s[c]); for (let k = 0; k < 6; k++) if (v >> k & 1) S[c * 6 + k] = 1; } return S; },

  // ---------- monsters appear as you come near, never next to you ----------
  crowd: () => 1,   // how many living people play: more of them means more to fight. Fixed when a fight begins, so nobody who joins changes it
  toughness(reg) { return DIFFS[G.adv.run.diff].hp * (1 + .06 * reg) * (1 + .08 * Math.min(10, Expedition.hero.fw.advs || 0)); },
  wake(x, y, reg) {
    const A = G.adv;
    // those left far behind go back to their place, so they never use up the room for the ones ahead
    G.enemies = G.enemies.filter(e => { if (!e.mob || Math.abs(tx(e) - x) + Math.abs(ty(e) - y) < 45) return true; const m = A.mobs.find(q => q.n === e.mob); if (m) m.up = false; return false; });
    const full = G.enemies.length > 24;
    for (const m of A.mobs) {
      if (m.up || A.done.has(m.n) || (full && !m.site)) continue; const d = Math.abs(m.x - x) + Math.abs(m.y - y); if (d > 24 || d < (m.site ? 3 : 6) || m.y > reg.y1 || m.y < reg.y0) continue;
      if (solidT(m.x, m.y)) { A.done.add(m.n); continue; }
      G.hpMul = Adventure.toughness(reg.i); const e = spawnEnemy(m.id, m.x, m.y, !!m.elite); if (!e) continue; m.up = true; e.mob = m.n; e.site = m.site; e.reg = reg.i;
      if (m.legend) { e.legend = true; e.guardian = true; e.hp = e.maxhp = Math.round(e.maxhp * 1.6); }
      if (m.portal) { e.portal = 1; e.aware = true; e.st = 'move'; e.hx = e.x; e.hy = e.y; e.spawnT = 4; }
    }
  },

  // ---------- sealed fights: the tomb, the gatekeeper, the boss, curses and guarded treasure ----------
  seals(p, x, y, reg, dt) {
    const A = G.adv, m = reg.main;
    if (A.enc) {
      const E = A.enc; E.t += dt; if (E.curse) for (const q of G.players) q.mana = Math.min(q.mana, 15);
      E.foes = E.foes.filter(e => G.enemies.includes(e)); if (E.foes.length || E.t < .8) return;
      if (E.wave < E.waves.length) { Adventure.nextWave(); return; }
      A.enc = null; for (const s of E.shut) setTile(s.x, s.y, s.was); E.win(); return;
    }
    if (!m || !Adventure.inside(m, x, y) || y > m.y1 - 1 || A.done.has(m.id)) return;
    const f = Adventure.fight(m); if (f) Adventure.seal(m, ...f);
  },
  // who waits in this room and what winning brings: [waves, warning, victory, rules]. Also used to rebuild a fight that was saved half way
  fight(s) {
    const A = G.adv;
    if (s.k === 'ambush') { const deep = s.reg / A.plan.last, w = n => ({ ids: deep < .5 ? ['skeleton', 'zombie', 'bat'] : ['ghost', 'zombie', 'vampire', 'skeleton'], n }); return [[w(4), w(5), ...(A.run.diff ? [w(6)] : [])], 'THE TOMB SEALS BEHIND YOU!', () => { Adventure.solve(s, 'THE DEAD LIE STILL. THE WAY IS OPEN!'); Adventure.spill(s, 1); }]; }
    if (s.k === 'keeper') return [[{ keeper: s.boss }], KEEPERS[s.boss][1] + ' AWAKENS!', () => { Adventure.solve(s, 'THE GATEKEEPER HAS FALLEN!'); Adventure.spill(s, 2); }];
    if (s.k === 'boss') return [[{ boss: 1 }], null, () => { A.done.add(s.id); A.bosses++; A.winT = 5; Adventure.spill(s, 3); if (A.run.contract === 'bell') { for (const e of G.enemies) G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .5 }); G.enemies = []; } announce(A.run.contract === 'bell' ? 'THE BELL OF ASH IS SILENT!' : 'THE CRYPT IS FREE!', 4); }];
    if (s.k === 'curse') return [[{ ids: ['ghost', 'skeleton', 'zombie'], n: 4 }, { ids: ['ghost', 'vampire', 'zombie'], n: 5 }], 'YOUR MAGIC FADES. SURVIVE!', () => { A.done.add(s.id); announce('THE CURSE IS BROKEN!', 2.5); Adventure.drop(s.mx * TS + 8, (s.my + 1) * TS + 8, { k: 'gear', id: Adventure.rollGear(true) }); Adventure.spill(s, 2); A.xp += 60; }, { curse: 1 }];
    if (s.k === 'relic') return [[{ ids: ['skeleton', 'zombie'], n: 4 }, { ids: ['skeleton', 'ghost', 'vampire'], n: 5 }], 'THE KINGS GUARD RISES!', () => { A.done.add(s.id); Adventure.fulfilled(); A.xp += 80; Adventure.spill(s, 2); }];
    return null;
  },
  seal(s, waves, text, win, o) {
    const A = G.adv, shut = [s.south].map(q => ({ x: q.x, y: q.y, was: tileAt(q.x, q.y) })), p = Adventure.lead();
    for (const q of G.players.slice(0, 3)) if (!Adventure.inside(s, tx(q), ty(q))) { q.x = q.px = q.safeX = p.x; q.y = q.py = q.safeY = p.y; q.aiPath = null; }   // nobody is left outside
    for (const q of shut) setTile(q.x, q.y, T.SEAL); sfx('gate'); for (let y = s.y0 - 1; y <= s.y1 + 1; y++) for (let x = s.x0 - 1; x <= s.x1 + 1; x++) { G.seen[idx(x, y)] = 1; if (G.redrawTile) G.redrawTile(x, y); }   // the whole room is lit: you see what you face
    G.enemies = G.enemies.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < 20 * TS || !e.mob || (A.mobs.find(m => m.n === e.mob).up = false));
    A.enc = Object.assign({ s, waves, crowd: Adventure.crowd(), wave: 0, foes: [], t: 0, shut, win }, o || {}); if (text) announce(text, 2.5); Adventure.nextWave();
  },
  nextWave() {
    const A = G.adv, E = A.enc, s = E.s, w = E.waves[E.wave++], p = Adventure.lead(); E.t = 0; G.hpMul = Adventure.toughness(s.reg) * (1 + .1 * ((E.crowd || 1) - 1));
    const spots = []; for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) if (tileAt(x, y) === T.FLOOR && Math.abs(x - tx(p)) + Math.abs(y - ty(p)) > 3) spots.push([x, y]); mrand.shuffle(spots);
    if (w.boss) { G.hpMul *= BULK.boss[A.run.diff]; const e = spawnBoss(3, s.mx, s.y0 + 2, false); if (e) E.foes.push(e); return; }
    if (w.keeper !== undefined) { G.hpMul *= BULK.keeper[A.run.diff] * (A.done.has('bells') ? .6 : 1); const e = spawnEnemy(KEEPERS[w.keeper][0], s.mx, s.y0 + 1, true); if (e) { e.guardian = true; e.aware = true; e.st = 'move'; E.foes.push(e); } return; }
    for (let i = 0; i < w.n + (E.crowd || 1) - 1 && spots.length; i++) { const [x, y] = spots.pop(), e = spawnEnemy(mrand.pick(w.ids), x, y, false); if (e) { e.aware = true; e.st = 'move'; E.foes.push(e); } }
    if (E.wave > 1) announce('WAVE ' + E.wave + ' OF ' + E.waves.length, 1.6);
  },

  // ---------- doors and pushing stones ----------
  doors(p, x, y) {
    if (!p.wantX && !p.wantY) return; const A = G.adv, a = x + DX[p.dir], b = y + DY[p.dir], t = tileAt(a, b); if (t !== T.DOOR && t !== T.SEAL) return;
    const d = A.doors.find(q => q.x === a && q.y === b);
    if (d) { if (A.keys.has(d.key)) { A.keys.delete(d.key); if (d.twin) A.done.add('spent'); Adventure.open(d, d.name ? d.name + ' IS OPEN!' : d.label === 'SILVER KEY' ? 'THE VAULT IS OPEN!' : 'THE ANCIENT DOOR OPENS!'); } else if (!(p.lockT > G.time)) { p.lockT = G.time + 1.6; sfx('locked'); Adventure.say(d.twin && A.done.has('spent') ? 'THE KEY IS SPENT' : 'NEEDS THE ' + d.label); } }
    else if (!(p.lockT > G.time)) { p.lockT = G.time + 1.6; sfx('locked'); Adventure.say(A.enc ? 'SEALED' : A.sites.some(s => s.k === 'short' && s.mx === a && s.my === b) ? 'IT OPENS FROM THE OTHER SIDE' : a === A.regions[A.plan.last - 1].gate.x && b === A.regions[A.plan.last - 1].gate.y ? 'FULFIL YOUR CONTRACT FIRST' : 'SEALED BY MAGIC'); }
  },
  push(p, x, y, reg, dt) {
    const A = G.adv, m = reg.main; if (reg.k !== 'stones' || A.done.has(m.id)) return; const d = p.dir, a = x + DX[d], b = y + DY[d];
    if (!(DX[d] ? Math.sign(p.wantX || 0) === DX[d] : Math.sign(p.wantY || 0) === DY[d]) || tileAt(a, b) !== T.BLOCK) { A.pushT = 0; return; }
    A.pushT = (A.pushT || 0) + dt; if (A.pushT < .28) return; A.pushT = 0; Adventure.shove(m, a, b, d);
  },
  shove(m, a, b, d) {
    const c = a + DX[d], e = b + DY[d]; if (!Adventure.inside(m, c, e) || tileAt(c, e) !== T.FLOOR) { Adventure.say('IT WILL NOT MOVE'); return false; }
    const i = m.now.findIndex(q => q[0] === a && q[1] === b); if (i < 0) return false; const p = Adventure.lead();
    for (const q of G.players.slice(0, 3)) if (q !== p && tx(q) === c && ty(q) === e) { q.x = q.px = p.x; q.y = q.py = p.y; q.aiPath = null; }   // a companion steps out of the way
    m.now[i] = [c, e]; setTile(a, b, T.FLOOR); setTile(c, e, T.BLOCK); sfx('gate'); G.fx.push({ k: 'dust', x: a * TS + 8, y: b * TS + 8, t: .25 });
    if (m.goals.every(([gx, gy]) => tileAt(gx, gy) === T.BLOCK)) Adventure.solve(m, 'THE STONES SETTLE. THE WAY IS OPEN!'); return true;
  },
  setStones(s, solved) { for (const [x, y] of s.now || s.boxes) setTile(x, y, T.FLOOR); s.now = (solved ? s.goals : s.boxes).map(q => q.slice()); for (const [x, y] of s.now) setTile(x, y, T.BLOCK); },
  // a lever that makes the next hall safe to walk; the flames of a crossing stay
  calm(s) { const q = G.adv.regions[s.reg + 1]; G.W.traps = G.W.traps.filter(t => !(t.y >= q.y0 && t.y <= q.y1 && !t.flame && (t.type === 'spike' || t.type === 'vent'))); },
  // two bells in the right order weaken the gatekeeper. In the throne room a bell breaks the blow the Reaper is raising
  ring(o, s) {
    const A = G.adv, X = o.x * TS + 8, Y = o.y * TS + 8; G.fx.push({ k: 'dust', x: X, y: Y, t: .4 }); sfx('unlock'); G.shake = Math.max(G.shake, .15);
    if (o.n < 0) { const e = G.enemies.find(e => e.boss && !e.decoy && e.st === 'warn'); if (!e) { A.bellT = A.clock + 4; Adventure.say('RING IT WHEN HE RAISES HIS SCYTHE'); return; } A.bellT = A.clock + 14; e.move = null; e.tele = null; e.st = 'recover'; e.stT = 2.6; e.cdB = 3; announce('THE BELL BREAKS HIS BLOW!', 2); return; }
    const L = A.lit.bells || (A.lit.bells = []); if (L.includes(o.n)) return; L.push(o.n);
    if (A.toll[L.length - 1] !== o.n) { A.lit.bells = []; Adventure.say('A FALSE NOTE. THE BELLS FALL SILENT'); sfx('denied'); return; }
    if (L.length === 2) { A.done.add('bells'); A.xp += 40; announce('THE BELLS AGREE. THE GATEKEEPER WEAKENS!', 3); sfx('secret'); } else Adventure.say('THE ' + o.glyph + ' BELL SINGS');
  },
  quench(s) { G.W.traps = G.W.traps.filter(t => t.flame !== s.id); },

  // ---------- the USE button ----------
  near(p) { let best = null, bd = 27; for (const o of G.adv.objs) { const d = Math.hypot(o.x * TS + 8 - p.x, o.y * TS + 8 - p.y); if (d < bd && Adventure.verb(o)) { bd = d; best = o; } } return best; },
  site: id => G.adv.sites.find(s => s.id === id),
  verb(o) {
    const A = G.adv, D = A.done.has(o.site);
    switch (o.k) { case 'altar': return !G.online ? 'REST' : G.me === 0 && !A.done.has('contract') && Adventure.site(o.site).reg === A.plan.last - 1 ? 'OPEN THE LAST GATE' : ''; case 'mural': return 'READ'; case 'brazier': return D ? '' : (A.lit[o.site] || []).includes(o.n) ? (Adventure.site(o.site).variant === 'pattern' ? 'DOUSE' : '') : 'LIGHT'; case 'bell': return o.n < 0 ? (A.enc && A.enc.s.k === 'boss' && !(A.bellT > A.clock) ? 'RING' : '') : A.done.has('bells') || (A.lit.bells || []).includes(o.n) || A.sites.some(s => s.k === 'keeper' && A.done.has(s.id)) ? '' : 'RING'; case 'lever': return D ? '' : o.does === 'stones' ? 'RESET' : 'PULL'; case 'curse': return D || A.enc ? '' : 'ACCEPT THE CURSE'; case 'pedestal': return D || A.enc ? '' : 'TAKE'; case 'cage': return D ? '' : 'OPEN'; } return '';
  },
  interact(p) {
    const A = G.adv, o = Adventure.near(p); if (!o || p.ai) return false; const s = Adventure.site(o.site);
    if (o.k === 'altar') Adventure.openAltar();
    else if (o.k === 'mural') { A.done.add('read' + o.site); Adventure.page(() => ({ title: 'AN OLD INSCRIPTION', info: s.clue, rows: [['CONTINUE', 'THE INSCRIPTION IS KEPT WITH YOUR MAP', Adventure.close]] })); }
    else if (o.k === 'brazier') Adventure.light(s, o.n);
    else if (o.k === 'bell') Adventure.ring(o, s);
    else if (o.k === 'lever' && o.does === 'short') { A.done.add(s.id); setTile(s.mx, s.my, T.FLOOR); sfx('door'); announce('A SHORTER WAY OPENS', 2.5); }
    else if (o.k === 'lever' && o.does === 'calm') { A.done.add(s.id); Adventure.calm(s); sfx('unlock'); announce('SOMEWHERE AHEAD, TRAPS FALL STILL', 2.5); }
    else if (o.k === 'lever') { sfx('unlock'); if (o.does === 'stones') { Adventure.setStones(s); for (const q of G.players.slice(0, 3)) if (solidT(tx(q), ty(q))) { q.x = q.px = (s.south.x) * TS + 8; q.y = q.py = s.y1 * TS + 8; } Adventure.say('THE STONES RETURN'); } else { Adventure.quench(s); Adventure.solve(s, 'THE FLAMES DIE'); } }
    else if (o.k === 'curse' || o.k === 'pedestal') Adventure.seal(s, ...Adventure.fight(s));
    else if (o.k === 'cage') { if (G.enemies.some(e => e.site === s.id) || A.mobs.some(m => m.site === s.id && !A.done.has(m.n))) { Adventure.say('THE JAILERS STILL STAND'); sfx('locked'); } else { A.done.add(s.id); setTile(o.x, o.y, T.FLOOR); o.gone = true; Adventure.fulfilled(); A.xp += 80; if (A.run.captive >= 0) floatText(o.x * TS + 8, o.y * TS, 'THE ' + CLASSES[A.run.captive].name + ' IS FREE!', 2); } }
    return true;
  },
  light(s, n) {
    const A = G.adv, L = A.lit[s.id] || (A.lit[s.id] = []); sfx('fire');
    if (s.variant === 'order') {
      if (L.includes(n)) return; L.push(n);
      if (s.answer[L.length - 1] !== n) { A.lit[s.id] = []; Adventure.say('THE FLAMES GO OUT'); sfx('denied'); G.hpMul = Adventure.toughness(s.reg); for (let i = 0; i < 2; i++) { const e = spawnEnemy('bat', s.x0 + mrand.int(1, s.x1 - s.x0 - 1), s.y1 - 1, false); if (e) { e.aware = true; e.st = 'move'; } } return; }
      if (L.length === s.answer.length) Adventure.solve(s, 'THE FLAMES REMEMBER. THE WAY IS OPEN!');
    } else { const i = L.indexOf(n); if (i >= 0) L.splice(i, 1); else L.push(n); if (L.slice().sort((a, b) => a - b).join() === s.answer.join()) Adventure.solve(s, 'THE FLAMES REMEMBER. THE WAY IS OPEN!'); }
  },
  // plates: when the leader holds one, the companions walk to the others
  allyGoal(p, B) {
    const A = G.adv, l = Adventure.lead(), r = Adventure.regionAt(ty(l)); if (r.k !== 'plates' || A.done.has(r.main.id)) return null;
    const on = ([a, b], q) => tx(q) === a && ty(q) === b; if (!r.main.plates.some(q => on(q, l))) return null;
    const rest = r.main.plates.filter(q => !on(q, l)), team = G.players.slice(0, 3).filter(q => q !== l && q.alive), k = rest[team.indexOf(p)]; return k && B.dist[idx(k[0], k[1])] >= 0 ? k : null;
  },

  // ---------- treasure ----------
  rollGear(rare) { const mine = GEAR.filter(g => g.realm === 3), p = Expedition.hero; return Math.random() < (rare ? .6 : .18) ? mrand.pick(mine).id : Fellow.loot(p, !!rare); },
  drop(x, y, q) { const it = spawnItem('quest', x + (Math.random() - .5) * 10, y + (Math.random() - .5) * 10); it.q = q; return it; },
  spill(s, n) { for (let i = 0; i < n * 4; i++) tileItem('gold', s.mx, s.my + 1, true); for (let i = 0; i < n; i++) tileItem('gem', s.mx, s.my + 1, true); for (let i = 0; i < 2; i++) tileItem('heart', s.mx, s.my + 1, true); if (n > 1) Adventure.drop(s.mx * TS + 8, (s.my + 1) * TS + 8, { k: 'gear', id: Adventure.rollGear(n > 2) }); },
  openChest(p, c) {
    if (c.state) return; const A = G.adv; c.state = 2; A.done.add(c.id); addScore(p, 100, true); p.stats.chests++; sfx('chest'); const X = c.x * TS + 8, Y = c.y * TS + 8, r = Math.random(), rel = () => { const [name, gold] = mrand.pick(RELICS); Adventure.drop(X, Y, { k: 'relic', name, gold }); };
    for (let i = 0; i < 3; i++) tileItem('gold', c.x, c.y, true);
    if (c.kind === 'arms') Adventure.drop(X, Y, { k: 'gear', id: Adventure.rollGear(true) });
    else if (c.kind === 'hoard') { rel(); rel(); for (let i = 0; i < 6; i++) tileItem('gold', c.x, c.y, true); }
    else if (c.kind === 'rich') { Adventure.drop(X, Y, { k: 'gear', id: Adventure.rollGear(true) }); rel(); tileItem('gem', c.x, c.y, true); }
    else if (c.kind === 'secret') { rel(); tileItem('gem', c.x, c.y, true); tileItem('stone', c.x, c.y, true); }
    else if (r < .34) Adventure.drop(X, Y, { k: 'gear', id: Adventure.rollGear(false) }); else if (r < .6) rel(); else if (r < .8) { tileItem('heart', c.x, c.y, true); tileItem('crystal', c.x, c.y, true); } else tileItem(mrand.pick(['power', G.runes ? 'power' : 'range', 'boots', 'haste', 'frenzy', 'stone']), c.x, c.y, true);
  },
  label: q => q.k === 'gear' ? gearById(q.id).name : q.k === 'relic' ? q.name : q.label,
  pickup(p, it) {
    const A = G.adv, q = it.q, say = t => floatText(p.x, p.y - 14, t, 2);
    if (q.k === 'key') { A.keys.add(q.key); sfx('key'); announce('YOU FOUND THE ' + q.label + '!', 2.2); return true; }
    if (q.k === 'shard') { A.shards = (A.shards || A.run.shards) + 1; sfx('stone2'); if (A.shards >= 3) Adventure.fulfilled(); else announce('SHARD ' + A.shards + ' OF 3', 2.2); return true; }
    if (it.wait > G.time) return false;
    if (A.pack.length >= ADV.pack) { if (!p.ai && !(A.fullT > G.time)) { A.fullT = G.time + 2; say('BACKPACK FULL'); sfx('denied'); } return false; }
    A.pack.push(q); sfx('pick'); say(Adventure.label(q)); return true;
  },
  sprite(it) { const q = it.q, pal = G.pal; if (q.k === 'key') return Spr.get('key', pal, { k: q.label === 'SILVER KEY' ? 'gold' : 'mystic' }); if (q.k === 'shard') return Spr.get('mstone', pal, { f: Math.floor(G.time * 7) % 4 }); if (q.k === 'relic') return Spr.get('relic', pal); const g = gearById(q.id), s = g ? g.slot : 'armor'; return s === 'weapon' ? Spr.get('wicon', pal, { w: 'sword' }) : s === 'armor' ? Spr.get('rune', pal, { k: 'shield' }) : Spr.get('gem', pal); },

  // ---------- sanctuaries: everything carried becomes yours, wounds close, the road is saved ----------
  bank(reg) {
    const A = G.adv, had = A.pack.length, gold = A.gold, first = reg.i !== A.run.at || !A.run.time;
    for (const q of G.players.slice(0, 3)) { if (!q.alive) { q.alive = true; q.out = false; q.hp = 1; q.x = q.px = Adventure.lead().x; q.y = q.py = Adventure.lead().y; } if (A.healT <= 0) { q.hp = Math.min(q.maxhp, q.hp + Math.round(q.maxhp * (first ? .7 : .35))); q.mana = 100; } } A.healT = 60;
    A.run.at = reg.i; Adventure.commit(true); sfx('heart'); announce(gold || had ? 'SANCTUARY: ' + gold + ' GOLD, ' + had + ' ITEMS SECURED' : 'SANCTUARY: PROGRESS SAVED', 3);
  },
  // keep = the treasure is safe; otherwise it is lost. Either way the dungeon remembers what you opened
  commit(keep) {
    const A = G.adv, R = A.run, p = Expedition.hero, F = p.fw;
    for (const l of A.loot) if (!A.done.has(l.id) && !G.items.some(i => i.lid === l.id)) A.done.add(l.id);
    let gold = Math.round(A.gold * DIFFS[R.diff].gold);
    if (keep) { for (const q of A.pack) if (q.k === 'relic') gold += q.gold; else { F.inv.push(q.id); R.items++; if (gearById(q.id).tier >= 5) F.total.legend++; } F.bank += gold; p.gold = F.bank; R.gold += gold; } else gold = 0;
    const levels = []; Fellow.party(p).forEach((cls, i) => { const m = Fellow.entry(p, cls), up = Experience.add(m, A.xp); if (up.length) levels.push(CLASSES[cls].name + ' ' + m.level); m.kills += A.kills; m.gold += gold; m.bosses += A.bosses; const g = GOALS[cls]; if (!m.goal && m[g[2]] >= g[3]) { m.goal = 1; F.inv.push('L' + cls); F.total.legend++; (R.goals || (R.goals = [])).push(g[4]); } const q = G.players[i]; if (up.length && q) Adventure.arm(p, q); });
    const hm = Fellow.entry(p, p.cls); p.level = hm.level; p.xp = hm.xp; p.sp = hm.sp; p.stats.kills += A.kills; F.total.kills += A.kills;
    R.xp += A.xp; R.kills += A.kills; R.time = Math.round(A.clock); R.shards = A.shards || R.shards; R.done = [...A.done]; R.keys = [...A.keys]; R.seen = Adventure.zip(G.seen);
    A.gold = 0; A.pack = []; A.xp = 0; A.kills = 0; A.bosses = 0; if (levels.length) { R.levels = (R.levels || []).concat(levels); Adventure.say('LEVEL UP: ' + levels.join(', ')); } SaveManager.save();
  },
  // everyone fell: wake at the last sanctuary without the treasure
  rise() {
    const A = G.adv, lost = A.pack.length, gold = A.gold; A.run.falls++;
    if (A.enc) { for (const s of A.enc.shut) setTile(s.x, s.y, s.was); A.enc = null; }
    Adventure.commit(false); G.enemies = []; G.projs = []; G.fires = []; G.orbs = []; G.minions = []; G.fields = []; G.mines = []; G.acts = []; G.warns = []; G.wards = []; Legends.sweep(); for (const m of A.mobs) m.up = false; A.lit = {}; G.haul = A.haul0 = 0;
    for (const s of A.sites) if (s.k === 'stones' && !A.done.has(s.id)) Adventure.setStones(s);
    for (const q of G.players.slice(0, 3)) { Object.assign(q, { alive: true, out: false, hp: q.maxhp, mana: 100, inv: 2.5, frozen: 0, poison: 0, slow: 0, chill: 0, root: 0, shieldE: q.shieldMax, shieldBreak: 0, stones: 0, revT: 0 }); }
    if (G.me !== 0) Expedition.take(0); Adventure.stand(G.players, A.regions[A.run.at].main); A.inSanct = A.run.at; announce(lost || gold ? 'LOST: ' + gold + ' GOLD, ' + lost + ' ITEMS' : 'YOU WAKE AT THE SANCTUARY', 3.5);
  },
  finish(win) {
    const A = G.adv, R = A.run, p = Expedition.hero, F = p.fw, recruited = [], won = win ? Math.round(400 * DIFFS[R.diff].gold) : 0;
    if (win) { for (const it of G.items) if (it.type === 'quest' && (it.q.k === 'gear' || it.q.k === 'relic') && Math.hypot(it.x - Adventure.lead().x, it.y - Adventure.lead().y) < 14 * TS) A.pack.push(it.q); A.gold += won; A.xp += 200; }   // the last treasure needs no room in the pack
    Adventure.commit(true);
    if (win) { F.advs = (F.advs || 0) + 1; F.total.done++; for (const c of F.comps.concat(R.contract === 'rescue' && R.captive >= 0 ? [R.captive] : [])) if (!F.recruited.includes(c)) { F.recruited.push(c); recruited.push(CLASSES[c].name); } }
    F.hall.unshift({ n: 0, adv: 1, name: R.name, contract: R.contract, win, stages: 0, score: R.gold, kills: R.kills, falls: R.falls, time: R.time, party: Fellow.party(p).slice(), worlds: [3] }); F.hall.length = Math.min(F.hall.length, 20);
    G.report = { adv: 1, win, world: 3, why: 'YOU TURNED BACK', score: R.kills * 10 + R.gold, gold: R.gold, xp: R.xp, kills: R.kills, levels: [...new Set(R.levels || [])].slice(-6), loot: [], goals: R.goals || [], recruited, done: true, kept: R.gold, lootCount: R.items };
    F.adv = null; SaveManager.save(); A.paging = false; G.over = true; G.endT = 0; G.winner = G.players[0]; G.ranking = G.players.slice(); if (win) sfx('win'); else openReport();
  },

  // ---------- what to do now ----------
  objective() {
    const A = G.adv, r = A.regions[A.reg], C = CHAL[r.k], R = A.run, met = A.done.has('contract');
    if (A.enc) return A.enc.waves[0].boss ? 'DEFEAT THE GRIM REAPER' : 'SURVIVE';
    if (r.k === 'boss') return 'DEFEAT THE GRIM REAPER';
    if (r.k === 'sanct') return r.i === A.plan.last - 1 && !met ? CONTRACTS[R.contract].tip : r.i === A.plan.last - 1 ? 'THE REAPER WAITS TO THE NORTH' : 'REST AT THE ALTAR, THEN GO NORTH';
    if (C.gate === 'open' ? A.done.has('r' + (r.i + 1)) : A.done.has(r.gate.id) || (r.alt && A.done.has('r' + (r.i + 1)))) return 'THE WAY NORTH IS OPEN';
    if (r.k === 'key' && A.keys.has('crypt' + r.i)) return 'OPEN THE ANCIENT DOOR'; const door = r.k === 'key' && A.doors.find(d => d.key === 'crypt' + r.i); if (door) return 'FIND THE ' + door.label; return r.alt ? C.tip + ', OR ' + (r.alt.k === 'bridge' ? 'DARE THE BRIDGE' : 'DARE THE FLAMES') : C.tip;
  },
  // arrows at the screen edge: only for things you have already seen
  marks() { const A = G.adv, r = A.regions[A.reg], out = [], g = r.gate; if (g && G.seen[idx(g.x, g.y)] && !A.enc) out.push([g.x, g.y]); for (const it of G.items) if (it.type === 'quest' && (it.q.k === 'key' || it.q.k === 'shard') && G.seen[idx(Math.floor(it.x / TS), Math.floor(it.y / TS))]) out.push([Math.floor(it.x / TS), Math.floor(it.y / TS)]); return out; },

  // ---------- pages: pack, altar, inscription, map ----------
  paging: () => (U.screen === 'camp' || U.screen === 'advmap') && !!G && !!G.adv && !!G.adv.paging,
  page(make) { G.adv.paging = true; openPage(make, Adventure.close); },
  close() { const p = Expedition.hero; for (const q of G.players.slice(0, 3)) Adventure.arm(p, q); G.adv.paging = false; U.screen = 'game'; sfx('menu'); },
  leave() { G.adv.paging = false; G.over = true; openKeep(U.qSlot); },
  packPage() {
    const A = G.adv, at = U.camp ? U.camp.cur : 0, held = A.pack[at];
    return { title: 'BACKPACK  ' + A.pack.length + ' OF ' + ADV.pack, side: (s, y) => held && held.k === 'gear' ? itemSide(gearById(held.id), 'NOT YET SECURED')(s, y) : held ? sideText(s, held.name + ' - WORTH ' + held.gold + ' GOLD AT A SANCTUARY', y + 60, s.l, 6) : emptySide(s, y),
      info: ['CARRIED: ' + A.gold + ' GOLD.  SECURED: ' + A.run.gold + ' GOLD, ' + A.run.items + ' ITEMS', 'REACH A SANCTUARY TO KEEP WHAT YOU CARRY'],
      rows: A.pack.map((q, i) => [(U.dropAsk === i ? 'DROP IT?  ' : '') + Adventure.label(q), q.k === 'gear' ? fxText(gearById(q.id).fx) : 'TREASURE, ' + q.gold + ' GOLD', () => { if (U.dropAsk !== i) { U.dropAsk = i; sfx('menu'); return; } U.dropAsk = -1; A.pack.splice(i, 1); const l = Adventure.lead(), it = Adventure.drop(l.x, l.y, q); it.wait = G.time + 4; sfx('menu'); }]).concat([['CONTINUE', '', Adventure.close]]) };
  },
  openAltar() { U.retreat = 0; Adventure.page(Adventure.altarPage); },
  altarPage() {
    const A = G.adv, R = A.run;
    return { title: 'MYSTIC SANCTUARY', info: [R.name, 'SECURED: ' + R.gold + ' GOLD, ' + R.items + ' ITEMS.  THE ROAD IS SAVED HERE.'], rows: [['CONTINUE', Adventure.objective(), Adventure.close], ['CHANGE EQUIPMENT', 'EVERYTHING YOU SECURED IS IN YOUR VAULT', () => sub(armoryPage)], ['MAP', '', Adventure.openMap], ['SAVE AND REST', 'RETURN LATER, RIGHT HERE', () => { G.adv.paging = false; G.over = true; Adventure.commit(true); U.screen = 'title'; sfx('ok'); }],
      [U.retreat ? 'PRESS A AGAIN TO GO HOME' : 'RETREAT TO MYSTIC KEEP', 'KEEP YOUR TREASURE, BUT THE ADVENTURE ENDS', () => { if (!U.retreat) { U.retreat = 1; sfx('menu'); return; } U.retreat = 0; Adventure.finish(false); }]] };
  },
  pauseRows() {
    return [['RESUME', () => { U.screen = 'game'; }], ['MAP', Adventure.openMap], ['BACKPACK  ' + G.adv.pack.length + '/' + ADV.pack, () => { U.dropAsk = -1; Adventure.page(Adventure.packPage); }], ['SWITCH WARRIOR', () => { Expedition.switchNext(); U.screen = 'game'; }], ['ORDERS: ' + ORDERS[G.order], () => Expedition.order()], ['SETTINGS', openPauseSettings], ['HUD: ' + hudName(), toggleHud],
      ['LAST SANCTUARY', () => { if (!U.quitAll) { U.quitAll = 1; return; } U.quitAll = 0; Adventure.leave(); }]].map((r, i) => i === 7 && U.quitAll ? ['LOSE CARRIED? PRESS A', r[1]] : i === 7 ? ['LEAVE QUEST', r[1]] : r);
  },
  updatePause() {
    const rows = Adventure.pauseRows(), n = rows.length, d = menuNav(); if (d) { U.pauseCur = (U.pauseCur + d + n) % n; U.quitAll = 0; sfx('menu'); }
    if (Input.pressed('start') || Input.pressed('block')) { U.quitAll = 0; U.screen = 'game'; return; } if (Input.pressed('attack')) { sfx('ok'); rows[Math.min(U.pauseCur, n - 1)][1](); }
  },
  openMap() { const A = G.adv; A.mapFrom = U.screen; A.paging = true; U.screen = 'advmap'; sfx('page'); },
  updateMap() { if (['attack', 'block', 'start', 'select'].some(b => Input.pressed(b))) { if (G.adv.mapFrom === 'camp') U.screen = 'camp'; else { G.adv.paging = false; U.screen = 'game'; } sfx('menu'); } },

  // ---------- the road back in: shown at the keep while an adventure is under way ----------
  roadPage() {
    const p = hero(), R = p.fw.adv; if (!R) return { title: 'ADVENTURE', info: [''], rows: [['BACK', '', () => openKeep(U.qSlot)]] };
    const s = R.time | 0;
    return { title: 'THE HAUNTED CRYPT', info: [R.name, CONTRACTS[R.contract].name + ': ' + CONTRACTS[R.contract].desc, 'TIME ' + Math.floor(s / 60) + ' MIN   SECURED ' + R.gold + ' GOLD, ' + R.items + ' ITEMS   FALLS ' + R.falls], rows: [['CONTINUE THE ADVENTURE', 'FROM THE LAST SANCTUARY', () => Adventure.play(p)], ['SAVE AND REST', 'RETURN LATER, RIGHT HERE', () => { U.screen = 'title'; sfx('ok'); }],
      [U.abandon ? 'PRESS A AGAIN TO END IT' : 'RETREAT TO MYSTIC KEEP', 'KEEP WHAT YOU SECURED. NO COMPLETION REWARD.', () => { if (!U.abandon) { U.abandon = 1; sfx('menu'); return; } U.abandon = 0; const F = p.fw; F.hall.unshift({ n: 0, adv: 1, name: R.name, contract: R.contract, win: false, stages: 0, score: R.gold, kills: R.kills, falls: R.falls, time: R.time, party: Fellow.party(p).slice(), worlds: [3] }); F.hall.length = Math.min(F.hall.length, 20); F.adv = null; SaveManager.save(); openKeep(U.qSlot); }]] };
  },
  boardPage() {
    const p = hero(), d = U.advDiff === undefined ? 1 : U.advDiff;
    return { title: 'THE HAUNTED CRYPT', info: ['ONE LONG DUNGEON, DIFFERENT EVERY TIME.', 'WHAT BRINGS YOU HERE?', 'PARTY: ' + Fellow.party(p).map(cname).join(', ')], rows: Adventure.offer(p).map(c => [CONTRACTS[c].name, CONTRACTS[c].desc, () => Adventure.begin(p, c, d)]).concat([['DIFFICULTY: ' + DIFFS[d].name, 'MONSTERS ' + Math.round(DIFFS[d].hp * 100) + '% HEALTH, ' + Math.round(DIFFS[d].gold * 100) + '% GOLD', () => { U.advDiff = (d + 1) % 3; sfx('menu'); }], backRow()]) };
  },
  hallLine: h => [h.name, (h.win ? 'CONQUERED' : 'TURNED BACK') + ' IN ' + Math.round(h.time / 60) + ' MIN   ' + h.score + ' GOLD   ' + h.kills + ' KILLS   ' + h.falls + ' FALLS'],

  // ---------- drawing ----------
  drawGround(see) {
    const A = G.adv, pal = G.pal, fl = Math.floor(G.time * 6) % 2, r = rectF, me = Adventure.lead();
    for (const s of A.sites) {
      if (s.k === 'plates') s.plates.forEach(([x, y]) => { if (!see(x, y)) return; const on = A.done.has(s.id) || G.players.some(q => q.alive && tx(q) === x && ty(q) === y); r(pal[on ? 2 : 1], x * TS + 1, y * TS + 1, 14, 14); r(pal[0], x * TS + 3, y * TS + 3, 10, 10); r(pal[on ? 2 : 1], x * TS + 5, y * TS + 5, 6, 6); });
      else if (s.k === 'stones') s.goals.forEach(([x, y]) => { if (!see(x, y)) return; const X = x * TS, Y = y * TS, full = tileAt(x, y) === T.BLOCK; if (full) { r(pal[2], X + 6, Y + 6, 4, 4); return; } for (const [a, b] of [[2, 2], [10, 2], [2, 10], [10, 10]]) r(pal[2], X + a, Y + b, 4, 4); r(pal[0], X + 4, Y + 4, 8, 8); r(pal[fl ? 2 : 1], X + 7, Y + 7, 2, 2); });
    }
    for (const o of A.objs) {
      if (o.gone || !see(o.x, o.y) || (o.k === 'cage' && A.done.has(o.site))) continue; const X = o.x * TS, Y = o.y * TS, D = A.done.has(o.site), lit = D ? (Adventure.site(o.site).answer || []).includes(o.n) : (A.lit[o.site] || []).includes(o.n);
      if (o.k === 'altar') { r(pal[2], X - 2, Y + 4, 20, 4); r(pal[1], X, Y + 8, 16, 8); r(pal[2], X + 6, Y - 8 + fl, 4, 8); r(pal[2], X + 4, Y - 5 + fl, 8, 3); }
      else if (o.k === 'mural') { r(pal[2], X, Y, 16, 16); r(pal[0], X + 2, Y + 2, 12, 12); for (let i = 0; i < 3; i++) r(pal[2], X + 4, Y + 4 + i * 3, 8 - i % 2 * 3, 1); }
      else if (o.k === 'brazier') { r(pal[1], X + 3, Y + 8, 10, 4); r(pal[1], X + 6, Y + 12, 4, 4); if (lit) ctx.drawImage(Spr.get('fireT', pal, { f: fl }), X, Y - 6); else r(pal[2], X + 4, Y + 7, 8, 1); T2(o.glyph, X + 8, Y + 18, lit ? 2 : 1, 1, pal, 'c'); }
      else if (o.k === 'bell') { const w = o.n < 0 ? A.bellT > A.clock : (A.lit.bells || []).includes(o.n) || A.done.has('bells'), sw = w ? fl : 0; r(pal[1], X + 1, Y - 5, 14, 2); r(pal[1], X + 1, Y - 5, 2, 20); r(pal[1], X + 13, Y - 5, 2, 20); r(pal[2], X + 6 + sw, Y - 2, 4, 3); r(pal[2], X + 5 + sw, Y + 1, 6, 5); r(pal[2], X + 4 + sw, Y + 6, 8, 2); r(pal[w ? 2 : 1], X + 7 + sw, Y + 8, 2, 2); if (o.n >= 0) T2(o.glyph, X + 8, Y + 18, w ? 2 : 1, 1, pal, 'c'); }
      else if (o.k === 'lever') { r(pal[1], X + 3, Y + 11, 10, 4); r(pal[2], X + (D ? 9 : 5), Y + 3, 2, 9); r(pal[2], X + (D ? 8 : 4), Y + 1, 4, 4); }
      else if (o.k === 'curse') { r(pal[1], X + 1, Y + 9, 14, 6); r(pal[2], X + 3, Y + 7, 10, 2); if (!D) { r(pal[2], X + 5, Y - 3 - fl, 6, 6); r(pal[0], X + 6, Y - 1 - fl, 1, 2); r(pal[0], X + 9, Y - 1 - fl, 1, 2); } }
      else if (o.k === 'pedestal') { r(pal[1], X + 1, Y + 9, 14, 6); r(pal[2], X, Y + 8, 16, 2); if (!D) ctx.drawImage(Spr.get('rune', pal, { k: 'shield' }), X, Y - 8 - fl); }
      else if (o.k === 'cage') { if (A.run.captive >= 0) ctx.drawImage(Spr.get('warrior', [pal[0], pal[1], pal[2]], { cls: A.run.captive, cos: 0, dir: 2, frame: 0 }), X, Y); for (let i = 0; i < 5; i++) r(pal[2], X - 1 + i * 4, Y - 2, 1, 19); r(pal[2], X - 1, Y - 3, 17, 2); r(pal[2], X - 1, Y + 16, 17, 2); }
    }
    // the thing in reach says what USE will do
    const o = me.alive && Adventure.near(me); if (o) { const v = 'USE: ' + Adventure.verb(o), w = textW(v, 1); r(pal[0], o.x * TS + 8 - w / 2 - 3, o.y * TS - 18, w + 6, 11); T2(v, o.x * TS + 8, o.y * TS - 16, 2, 1, pal, 'c'); }
    const A_ = A.enc; if (A_ && A_.curse && fl) for (const q of G.players.slice(0, 3)) if (q.alive) r(pal[2], q.x - 1, q.y - 15, 3, 2);
  },
  clockText: () => { const s = Math.floor(G.adv.clock); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  drawCard(x, y) {
    const A = G.adv, pal = G.pal; hudBox(x, y, 300, 50, pal);
    for (let i = 0; i < ADV.pack; i++) { const X = x + 10 + i * 22, q = A.pack[i]; hudBox(X, y + 6, 20, 20, pal, !!q); if (q) ctx.drawImage(Adventure.sprite({ q }), X + 2, y + 8); }
    T2('CARRIED ' + A.gold + ' GOLD', x + 10, y + 31, 2, 1, pal); T2('SECURED ' + A.run.gold, x + 10, y + 40, 1, 1, pal);
    if (A.keys.size) { ctx.drawImage(Spr.get('key', pal, { k: 'gold' }), x + 140, y + 30); T2('x' + A.keys.size, x + 158, y + 36, 2, 1, pal); }
    if (G.online) return;   // battle orders are not part of co-op yet
    rectF(pal[1], x + 204, y + 6, 1, 38); T2('ORDER', x + 252, y + 6, 1, 1, pal, 'c'); orderPix(ORDERS[G.order], x + 244, y + 16, 2, (a, b, w, h) => rectF(pal[2], a, b, w, h)); T2(ORDERS[G.order], x + 252, y + 36, 2, 1, pal, 'c');
  },
  drawMap() {
    const A = G.adv, R = A.run, s = shades(3), pal = G.pal, k = 2, ox = 320, oy = 52, fl = Math.floor(U.menuT * 4) % 2, dot = (x, y, c, n) => rectF(c, ox + x * k - (n >> 1), oy + y * k - (n >> 1), n + k, n + k);
    ctx.drawImage(backdrop(3), 0, 0); banner(R.name, 6, s, 2); panel(ox - 10, oy - 8, MW * k + 20, MH * k + 14, s); rectF('#000', ox, oy, MW * k, MH * k);
    if (A.mapT !== A.done.size + Math.floor(U.menuT * 2)) { A.mapT = A.done.size + Math.floor(U.menuT * 2); const c = A.mapC || (A.mapC = document.createElement('canvas')); c.width = MW; c.height = MH; const g = c.getContext('2d'); for (let i = 0; i < G.seen.length; i++) if (G.seen[i]) { const t = G.t[i]; g.fillStyle = t === T.DOOR || t === T.SEAL ? pal[2] : t === T.PIT ? '#000' : SOLID[t] && t !== T.CRATE && t !== T.BARREL && t !== T.BLOCK && t !== T.POST ? s.stone : s.m; g.fillRect(i % MW, (i / MW) | 0, 1, 1); } }
    ctx.imageSmoothingEnabled = false; ctx.drawImage(A.mapC, ox, oy, MW * k, MH * k); const seen = (x, y) => G.seen[idx(x, y)];
    for (const o of A.objs) if (o.k === 'altar' && seen(o.x, o.y)) { dot(o.x, o.y, s.gold, 6); dot(o.x, o.y, '#000', 2); } for (const c of G.W.chests) if (!c.state && seen(c.x, c.y)) dot(c.x, c.y, s.gold, 2);
    for (const [x, y] of Adventure.marks()) if (fl) dot(x, y, s.l, 4); G.players.slice(0, 3).forEach((q, i) => { if (q.alive || fl) dot(tx(q), ty(q), PCOL[i], i === G.me ? 6 : 3); });
    const col = (x, L) => { let y = 70; L.forEach(([h, v]) => { T2(h, x, y, s.gold, 2, s.pal, 'c'); const W = wrap(v, 262).slice(0, 7); W.forEach((l, i) => T2(l, x, y + 20 + i * 18, s.l, 2, s.pal, 'c')); y += 34 + W.length * 18; }); };
    panel(16, 52, 284, 440, s); panel(468, 52, 284, 440, s);
    col(158, [['YOUR CONTRACT', CONTRACTS[R.contract].desc], [A.done.has('contract') ? 'FULFILLED' : 'NOT YET DONE', R.contract === 'shards' ? (A.shards || R.shards || 0) + ' OF 3 SHARDS' : A.done.has('contract') ? CONTRACTS[R.contract].done : CONTRACTS[R.contract].tip], ['NOW', Adventure.objective()], ['TIME', Adventure.clockText() + '   FALLS ' + R.falls]]);
    const clue = A.regions[A.reg].main, keys = [...A.keys].map(q => (A.doors.find(d => d.key === q) || { label: 'KEY' }).label);
    col(610, [['CARRIED', A.gold + ' GOLD, ' + A.pack.length + ' OF ' + ADV.pack + ' ITEMS'], ['SECURED', R.gold + ' GOLD, ' + R.items + ' ITEMS'], ['KEYRING', keys.join(', ') || 'EMPTY'], ...(clue && clue.clue && A.done.has('read' + clue.id) ? [['INSCRIPTION', clue.clue.join(' ')]] : [])]);
    T2('ANY BUTTON: BACK', 610, 470, s.dim, 2, s.pal, 'c');
  }
};
// a carved stone that can be pushed
D.block = g => { g.r(1, 1, 1, 14, 14); g.r(2, 1, 1, 14, 2); g.r(2, 1, 1, 2, 14); g.r(0, 4, 5, 8, 7); g.r(2, 6, 6, 4, 5); g.r(1, 7, 7, 2, 3); };
