'use strict';
// ===== The Endless Expedition: eight stages, objectives, companion AI, switching warriors =====
const STAGES = 8;
const OBJ = {
  treasure: { name: 'TREASURE HUNT', tip: 'GRAB TREASURE AND OPEN CHESTS', dur: 200 },
  key: { name: 'MYSTIC KEY', tip: 'FIND THE KEY, THEN THE EXIT', dur: 220 },
  hunt: { name: 'MONSTER HUNT', tip: 'DESTROY THE MONSTERS', dur: 200 },
  survive: { name: 'SURVIVAL', tip: 'STAY ALIVE UNTIL TIME RUNS OUT', dur: 80 },
  guardian: { name: 'GUARDIAN BATTLE', tip: 'DEFEAT THE GUARDIAN', dur: 210 },
  relic: { name: 'RELIC RECOVERY', tip: 'RECOVER THE THREE SACRED RELICS', dur: 250 },
  portals: { name: 'PORTAL SIEGE', tip: 'FACE EACH MONSTER DOORWAY AND PRESS USE', dur: 220 },
  horde: { name: 'THE HORDE', tip: 'BREAK THE MONSTER INVASION', dur: 220 },
  king: { name: 'KING OF THE MAZE', tip: 'HOLD THE MARKED GROUND', dur: 210 },
  goblin: { name: 'TREASURE GOBLIN', tip: 'CATCH THE THIEF BEFORE HE TIRES OF YOU', dur: 150 },
  champion: { name: 'RIVAL CHAMPION', tip: 'DEFEAT THE RIVAL WARRIOR', dur: 200 },
  escape: { name: 'DUNGEON ESCAPE', tip: 'THE DUNGEON IS COLLAPSING: REACH THE EXIT', dur: 100 },
  awaken: { name: 'MYSTIC AWAKENING', tip: 'GATHER THREE STONES AND AWAKEN', dur: 210 },
  cursed: { name: 'CURSED MAZE', tip: 'HUNT THE MONSTERS UNDER A CURSE', dur: 210 },
  boss: { name: 'FINAL BOSS', tip: 'DEFEAT THE LORD OF THIS WORLD', dur: 300 }
};
const CURSES = { burning: 'THE DUNGEON BURNS', swift: 'MONSTERS ARE SWIFT', famine: 'NO HEARTS APPEAR', swarm: 'MORE MONSTERS', tough: 'MONSTERS ARE TOUGHER' };
const ORDERS = ['FOLLOW', 'ATTACK', 'DEFEND', 'HOLD'];
const Expedition = {
  // the route: stage 4 is always a Guardian, stage 8 the boss, the rest are drawn at random
  plan(exp) {
    const pool = Object.keys(OBJ).filter(k => k !== 'boss' && k !== 'guardian'), easy = ['treasure', 'hunt', 'relic', 'key'], worlds = mrand.shuffle(WORLDS.map((w, i) => i)), route = [];
    let first = mrand.pick(easy); pool.splice(pool.indexOf(first), 1);
    for (let n = 0; n < STAGES; n++) {
      const type = n === 0 ? first : n === 3 ? 'guardian' : n === STAGES - 1 ? 'boss' : pool.splice(mrand.int(0, pool.length - 1), 1)[0];
      const mods = []; if (type === 'cursed' || (exp >= 3 && n >= 2 && mrand.chance(Math.min(.6, .1 * exp)))) mods.push(mrand.pick(Object.keys(CURSES)));
      route.push({ type, world: worlds[n], seed: 1 + mrand.int(0, 999999), mods });
    }
    return route;
  },
  begin(p) {
    const F = p.fw, party = [p.cls, ...F.comps];
    F.run = { stage: 0, comps: F.comps.slice(), route: Expedition.plan(F.exp), hp: party.map(() => 1), gold: 0, loot: [], score: 0, kills: 0, log: [] };
    SaveManager.save();
  },
  // start the current stage of a saved run
  play(p) {
    const R = p.fw.run, S = R.route[R.stage];
    Expedition.hero = p;
    startMatch({ cls: p.cls, cos: p.cos, world: S.world, mode: S.type === 'key' ? 'key' : 'rush', seed: S.seed, dur: undefined, stage: S });
  },
  // called by newGame() once the maze exists: swap in the party and set the objective
  setup(G, S) {
    const p = Expedition.hero, F = p.fw, R = F.run, n = R.stage, exp = F.exp, party = Fellow.party(p), O = OBJ[S.type];
    G.stage = S; G.coop = true; G.me = 0; G.order = 0; G.dur = O.dur; G.exitOpen = false; G.haul = 0; G.killed = 0; G.zone = 0; G.stageGold = 0;
    G.hpMul = 1 + .07 * n + .1 * (exp - 1) + (S.mods.includes('tough') ? .4 : 0);
    G.spdMul = 1 + Math.min(.25, .02 * (exp - 1)) + (S.mods.includes('swift') ? .2 : 0);
    G.budgetBase = Math.min(70, 30 + 2 * n + 3 * (exp - 1) + (S.mods.includes('swarm') ? 16 : 0));
    G.players = [];
    party.forEach((cls, i) => {
      const b = Fellow.bonus(p, cls), q = makePlayer(i, cls, i === 0 ? p.cos : 0, i !== 0);
      q.team = 0; q.maxhp = Fellow.maxhp(p, cls); q.hp = Math.max(1, Math.round(q.maxhp * R.hp[i])); q.dmgMul = 1 + b.dmg; q.dr = b.dr; q.regen += b.regen; q.speed *= 1 + b.speed; q.shieldMax += b.guard; q.shieldE = q.shieldMax; q.awPlus = b.aw; q.life = b.life; q.chestT = Math.max(.25, q.chestT - b.chest); q.useBonus = b.uses; q.aiSkill = .95;
      q.x = q.safeX = (STARTS[0].x + (i === 2 ? 0 : i)) * TS + 8; q.y = q.safeY = (STARTS[0].y + (i === 2 ? 1 : 0)) * TS + 8;
      G.players.push(q);
    });
    while (G.players.length < 4) { const i = G.players.length, q = makePlayer(i, mrand.int(0, 15), mrand.int(0, 3), true); q.team = 1; q.alive = false; q.out = true; G.players.push(q); }
    G.enemies.length = 0; populate(); G.budget = G.budgetBase;
    // only the events that suit an expedition
    G.sched = [[14, 'drop', 'supply'], [30, 'drop', 'weapon'], [62, 'drop', 'armor'], [95, 'drop', 'mystery'], [140, 'drop', 'legendary']];
    const far = () => { const reach = bfs(STARTS[0].x, STARTS[0].y, (x, y) => !solidT(x, y) || tileAt(x, y) === T.CRATE || tileAt(x, y) === T.BARREL); const pool = dropPool(false).filter(([x, y]) => reach.dist[idx(x, y)] > 18); return pool.length ? mrand.pick(pool) : mrand.pick(dropPool(false)); };
    const Q = G.goal = { have: 0, need: 1 };
    switch (S.type) {
      case 'treasure': Q.need = 18 + 3 * n; break;
      case 'hunt': case 'cursed': Q.need = 10 + n + Math.min(8, exp); break;
      case 'horde': Q.need = 18 + 2 * n + Math.min(12, exp * 2); G.frenzy = true; G.budget += 12; break;
      case 'survive': Q.need = O.dur; break;
      case 'relic': Q.need = 3; G.items = G.items.filter(i => i.type !== 'relic'); G.relics = 0; for (let i = 0; i < 3; i++) { const [x, y] = far(); tileItem('relic', x, y); } break;
      case 'portals': { for (const s of G.W.spawners) s.sealed = false; Q.need = Math.min(5, G.W.spawners.length); break; }
      case 'king': { const [x, y] = far(); G.kingAt = [x, y]; Q.need = 20; break; }
      case 'goblin': { const [x, y] = far(), e = spawnEnemy('gremlin', x, y, true); if (e) { e.quarry = true; e.aware = true; e.st = 'move'; e.hp = e.maxhp = Math.round(e.maxhp * (3 + n * .4)); e.spd *= .85; } break; }
      case 'champion': { const q = G.players[3], s = STARTS[3]; q.alive = true; q.out = false; q.maxhp = q.hp = Math.round(220 * G.hpMul); q.x = q.safeX = s.x * TS + 8; q.y = q.safeY = s.y * TS + 8; q.aiSkill = .9; q.dmgMul = .8; break; }
      case 'escape': G.exitOpen = true; G.burn = O.dur; G.burnT = 3; break;
      case 'key': G.exitOpen = true; G.sched.push([8, 'mystickey']); break;
      case 'guardian': G.plainGuardian = true; G.sched.push([6, 'guardian']); break;
      case 'awaken': for (let i = 0; i < 4; i++) { const [x, y] = far(); tileItem('stone', x, y); } break;
      case 'boss': { const [x, y] = far(); spawnBoss(S.world, x, y, false); G.bossDown = 0; break; }
    }
    if (S.mods.includes('burning')) { G.burn = O.dur; G.burnT = 6; }
    G.sched.sort((a, b) => a[0] - b[0]);
    G.stageKill = (e, owner) => {
      G.killed++; if (e.quarry) G.goal.have = 1;
      const xp = QCFG.tierXP[Math.min(5, e.tier)] || 6; G.stageXp = (G.stageXp || 0) + (e.summoned ? 0 : xp);
      if (owner && owner.isPlayer && owner.team === 0 && owner.alive) { if (owner.life) owner.hp = Math.min(owner.maxhp, owner.hp + owner.life); }
      if (e.tier >= 3 && !e.summoned) G.stageGold += e.tier * 4;
    };
    announce('STAGE ' + (n + 1) + ': ' + O.name, 3.5);
  },
  // runs after every simulation step of a stage
  tick(dt) {
    const S = G.stage, Q = G.goal, party = G.players.filter(p => p.team === 0), alive = party.filter(p => p.alive && !p.escaped);
    for (const p of party) if (!p.alive) { p.out = true; p.respawnT = 0; }   // the fallen sit out the rest of the stage
    if (!G.players[G.me].alive && alive.length) Expedition.take(G.players.indexOf(alive[0]));
    // a companion never walks off with the key: it passes to whoever you control
    for (const p of party) if (p.key && p !== G.players[G.me] && G.players[G.me].alive && !G.players[G.me].key) { G.players[G.me].key = p.key; p.key = null; }
    if (S.mods.includes('famine')) G.items = G.items.filter(i => i.type !== 'heart');
    switch (S.type) {
      case 'treasure': Q.have = G.haul; break;
      case 'hunt': case 'cursed': case 'horde': Q.have = G.killed; break;
      case 'survive': Q.have = Math.floor(G.time); G.waveT = (G.waveT || 6) - dt; if (G.waveT <= 0) { G.waveT = 9; G.budget += 4; for (const s of G.W.spawners) if (!s.sealed && s.state === 'dormant' && Math.random() < .6) s.t = 0; } break;
      case 'relic': Q.have = G.relics; break;
      case 'portals': Q.have = G.W.spawners.filter(s => s.sealed).length; break;
      case 'king': { const [x, y] = G.kingAt; if (alive.some(p => Math.abs(tx(p) - x) <= 2 && Math.abs(ty(p) - y) <= 2)) G.zone += dt; Q.have = Math.floor(G.zone); break; }
      case 'guardian': if (G.spawnedGuard && !G.enemies.some(e => e.guardian)) Q.have = 1; if (G.enemies.some(e => e.guardian)) G.spawnedGuard = true; break;
      case 'champion': Q.have = G.players[3].alive ? 0 : 1; if (!G.players[3].alive) G.players[3].respawnT = 0; break;
      case 'awaken': Q.have = G.stats.awakenings ? 1 : 0; if (!G.stats.awakenings && canStone() && !G.items.some(i => i.type === 'stone') && !G.drops.some(d => d.kind === 'stone')) addDrop('stone', true); break;
      case 'key': case 'escape': if (G.winner || party.some(p => p.escaped)) Q.have = 1; break;
      case 'boss': Q.have = G.bossDown ? 1 : 0; break;
    }
    const timeUp = G.dur + G.bonusTime - G.time <= 0;
    if (Q.have >= Q.need || (S.type === 'survive' && timeUp && alive.length)) Expedition.finish(true);
    else if (!alive.length && !party.some(p => p.escaped)) Expedition.finish(false, 'THE FELLOWSHIP HAS FALLEN');
    else if (timeUp) Expedition.finish(false, 'TIME HAS RUN OUT');
  },
  // hand control to another living member of the party
  take(i) {
    const q = G.players[i]; if (!q || q.team !== 0 || !q.alive || i === G.me) return false;
    const old = G.players[G.me]; old.holdX = tx(old); old.holdY = ty(old); old.ai = true; old.plan = null; old.aiPath = null; old.aiT = 0; old.holdT = 0;
    q.ai = false; q.plan = null; q.aiPath = null; G.me = i; G.holdAt = null; floatText(q.x, q.y - 20, CLASSES[q.cls].name, 2); sfx('menu'); return true;
  },
  switchNext() { for (let k = 1; k < 3; k++) if (Expedition.take((G.me + k) % 3)) return; },
  order() { G.order = (G.order + 1) % ORDERS.length; for (const p of G.players) if (p.ai && p.team === 0) { p.holdX = tx(p); p.holdY = ty(p); p.aiT = 0; } floatText(G.players[G.me].x, G.players[G.me].y - 20, ORDERS[G.order] + '!', 2); },
  finish(win, why) {
    if (G.over) return; G.over = true; G.endT = 0; G.stageWin = win; G.why = why || '';
    G.winner = G.players[win ? G.me : 3]; G.ranking = G.players.slice(); sfx(win ? 'win' : 'die');
    const p = Expedition.hero, F = p.fw, R = F.run, S = G.stage, n = R.stage, party = G.players.slice(0, 3);
    const score = party.reduce((a, q) => a + q.score, 0), gold = Math.floor(score / 40) + G.stageGold + (win ? 30 + 12 * n : 0), xp = (G.stageXp || 0) + (win ? 40 + 15 * n : 0);
    const rep = G.report = { win, stage: n + 1, type: S.type, world: S.world, score, gold, xp, kills: G.killed, levels: [], loot: [], recruited: [], goals: [], done: false };
    R.score += score; R.gold += gold; R.kills += G.killed; F.total.kills += G.killed; R.log.push({ world: S.world, type: S.type, win, score });
    Fellow.party(p).forEach((cls, i) => {
      const m = Fellow.entry(p, cls), up = Experience.add(m, xp); if (up.length) rep.levels.push(CLASSES[cls].name + ' ' + m.level);
      m.kills += G.killed; m.gold += gold; if (win) { m.stages++; if (S.type === 'boss') m.bosses++; }
      R.hp[i] = party[i].alive ? Math.min(1, party[i].hp / party[i].maxhp + .35) : .4;
      const g = GOALS[cls]; if (!m.goal && m[g[2]] >= g[3]) { m.goal = 1; F.inv.push('L' + cls); F.total.legend++; rep.goals.push(g[4]); }
    });
    const hm = Fellow.entry(p, p.cls); p.level = hm.level; p.xp = hm.xp; p.sp = hm.sp; p.stats.kills += G.killed; p.stats.matches++;
    if (win && (S.type === 'boss' || S.type === 'guardian' || Math.random() < .25)) { const id = Fellow.loot(p, S.type === 'boss'); R.loot.push(id); rep.loot.push(gearById(id).name); }
    if (win) R.stage++;
    if (!win || R.stage >= STAGES) Expedition.close(win, rep);
    SaveManager.save();
  },
  // the expedition is over, won or lost
  close(win, rep) {
    const p = Expedition.hero, F = p.fw, R = F.run; if (!R) return;
    const kept = win ? R.gold : Math.floor(R.gold * .25);
    F.bank += kept; p.gold = F.bank;
    if (win) { F.inv.push(...R.loot); for (const id of R.loot) if (gearById(id).tier >= 5) F.total.legend++; for (const c of R.comps) if (!F.recruited.includes(c)) { F.recruited.push(c); rep.recruited.push(CLASSES[c].name); } F.total.done++; F.exp++; }
    F.total.score += R.score; F.total.best = Math.max(F.total.best, R.score);
    F.hall.unshift({ n: win ? F.exp - 1 : F.exp, win, stages: R.stage, score: R.score, party: [p.cls, ...R.comps], worlds: R.log.map(l => l.world) }); F.hall.length = Math.min(F.hall.length, 20);
    rep.done = true; rep.kept = kept; rep.lost = R.gold - kept; rep.lootCount = win ? R.loot.length : 0;
    F.run = null; SaveManager.save();
  }
};
// ---------- companion AI: what each order means ----------
function allyThink(p) {
  const x = tx(p), y = ty(p), lead = G.players[G.me], lx = tx(lead), ly = ty(lead), order = ORDERS[G.order], pass = aiPass(p);
  const B = bfs(x, y, pass, 2000);
  const foes = [...G.enemies, ...G.players.filter(q => q.team !== 0 && q.alive)];
  const nearTo = (cx, cy, r) => { let best = null, bd = 1e9; for (const e of foes) { if (Math.abs(tx(e) - cx) + Math.abs(ty(e) - cy) > r) continue; const d = B.dist[idx(tx(e), ty(e))]; if (d >= 0 && d < bd) { bd = d; best = e; } } return best; };
  let goal = null, kind = 'follow';
  const ranged = BEST && kitOf(p) && abilityFor(p, 'normal').g !== 'melee';
  if (order === 'HOLD') { const hx = p.holdX === undefined ? x : p.holdX, hy = p.holdY === undefined ? y : p.holdY; const e = nearTo(hx, hy, 3); goal = e ? [tx(e), ty(e)] : [hx, hy]; }
  else {
    const reach = order === 'ATTACK' ? 14 : order === 'DEFEND' ? 6 : 4, e = order === 'ATTACK' ? nearTo(x, y, reach) : nearTo(lx, ly, reach);
    const far = Math.abs(x - lx) + Math.abs(y - ly);
    // a companion who cannot keep up (traps, locked ways) regroups with the leader after a few seconds
    if (far > 12 || (far > 3 && B.dist[idx(lx, ly)] < 0)) { if (p.lostAt === undefined) p.lostAt = G.time; else if (G.time - p.lostAt > 6) { G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .4 }); p.x = p.px = p.safeX = lead.x; p.y = p.py = p.safeY = lead.y; p.lostAt = undefined; p.aiPath = []; p.aiGoal = { x: lx, y: ly, kind: 'follow' }; return; } } else p.lostAt = undefined;
    if (e && (order === 'ATTACK' || far < 10)) { goal = [tx(e), ty(e)]; kind = 'fight'; if (ranged && Math.abs(tx(e) - x) + Math.abs(ty(e) - y) <= 3 && (tx(e) === x || ty(e) === y)) goal = [x, y]; }
    else if (far > (order === 'DEFEND' ? 1 : 2)) goal = [lx, ly];
    // hurt companions pick up hearts that are close by
    if (p.hp < p.maxhp * .6) for (const it of G.items) if (it.type === 'heart') { const gx = Math.floor(it.x / TS), gy = Math.floor(it.y / TS), d = B.dist[idx(gx, gy)]; if (d >= 0 && d < 8) { goal = [gx, gy]; break; } }
  }
  p.aiGoal = goal ? { x: goal[0], y: goal[1], kind } : { x, y, kind: 'follow' }; p.aiPath = [];
  let c = idx(p.aiGoal.x, p.aiGoal.y); if (B.dist[c] < 0) return;
  while (c >= 0 && c !== idx(x, y)) { p.aiPath.push([c % MW, (c / MW) | 0]); c = B.par[c]; }
  p.aiPath.reverse();
}
