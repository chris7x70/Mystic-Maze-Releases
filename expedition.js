'use strict';
// ===== The Endless Expedition: six stages, objectives, companion AI, switching warriors =====
const STAGES = 6;   // each of the six signature modes once; the siege is always the finale
const SIX = ['treasure', 'escape', 'relic', 'hunt', 'key'];   // the first five, in a new order every time
const OBJ = {
  treasure: { family: 'rush', name: 'TREASURE RUSH', tip: 'RAID THE VAULTS, BANK IT TOGETHER', dur: 300 },
  key: { family: 'key', name: 'MYSTIC KEY', tip: 'HUNT GUARDIANS, BREAK THREE SEALS, ESCAPE', dur: 330 },
  hunt: { family: 'hunt', name: 'MONSTER HUNTER', tip: 'EARN BOUNTY AND CATCH A MYSTIC MONSTER', dur: 300 },
  survive: { family: 'survival', name: 'SURVIVAL', tip: 'STAY ALIVE UNTIL TIME RUNS OUT', dur: 80 },
  guardian: { family: 'boss', name: 'GUARDIAN BATTLE', tip: 'DEFEAT THE GUARDIAN', dur: 210 },
  relic: { family: 'relic', name: 'RELIC ROYALE', tip: 'FOUR FELLOWSHIPS, THREE ALTARS. FINISH IN THE TOP TWO', dur: 300 },
  siege: { family: 'siege', name: 'DUNGEON SIEGE', tip: 'BREAK PORTALS AND GATES, THEN FACE THE LORD', dur: 270 },
  horde: { family: 'survival', name: 'THE HORDE', tip: 'BREAK THE MONSTER INVASION', dur: 220 },
  king: { family: 'relic', name: 'KING OF THE MAZE', tip: 'HOLD THE MARKED GROUND', dur: 210 },
  goblin: { family: 'rush', name: 'TREASURE GOBLIN', tip: 'CATCH THE THIEF BEFORE HE TIRES OF YOU', dur: 150 },
  champion: { family: 'last', name: 'RIVAL CHAMPION', tip: 'DEFEAT THE RIVAL WARRIOR', dur: 200 },
  escape: { family: 'jail', name: 'PRISON BREAK', tip: 'FREE THREE PRISONERS AND LEAD THEM OUT', dur: 240 },
  awaken: { family: 'hunt', name: 'MYSTIC AWAKENING', tip: 'GATHER THREE STONES AND AWAKEN', dur: 210 },
  cursed: { family: 'hunt', name: 'CURSED MAZE', tip: 'HUNT THE MONSTERS UNDER A CURSE', dur: 210 },
  boss: { family: 'boss', name: 'FINAL BOSS', tip: 'DEFEAT THE LORD OF THIS WORLD', dur: 300 }
};
Object.defineProperty(OBJ, 'portals', { value: OBJ.siege, enumerable: false });   // a road drawn before 9.6 may still name the old Portal Siege
// the family of the two fights that are no Arcade mode of their own any more
const FAMILY = id => MODES.find(m => m.id === id) || { id, name: 'BOSS BATTLE' };
// the adventure (adventure.js) shares the stage screens and companion orders. Not one of the six stages
// championship only, and kept off the list the Classic road and the tests walk through
Object.defineProperty(OBJ, 'last', { value: { family: 'last', name: 'LAST MAN STANDING', tip: 'ONE LIFE EACH. THE LAST FELLOWSHIP WINS', dur: 240 }, enumerable: false });
Object.defineProperty(OBJ, 'toc', { value: { family: 'last', name: 'TRIAL OF CHAMPIONS', tip: 'ONE FINAL BATTLE', dur: 110 }, enumerable: false });
Object.defineProperty(OBJ, 'adventure', { value: { family: 'adventure', name: 'THE HAUNTED CRYPT', tip: 'FIND THE WAY NORTH' }, enumerable: false });
const CURSES = { burning: 'THE DUNGEON BURNS', swift: 'MONSTERS ARE SWIFT', famine: 'NO HEARTS APPEAR', swarm: 'MORE MONSTERS', tough: 'MONSTERS ARE TOUGHER', elite: 'ELITE INVASION', nomagic: 'MAGIC IS FADING', storm: 'A MYSTIC STORM', golden: 'GOLDEN MAZE: DOUBLE GOLD' };
const RISE = [1, 1.1, 1.25, 1.4, 1.6, 1.85], RISE8 = [1, 1.1, 1.2, 1.35, 1.4, 1.55, 1.7, 1.85];   // how hard each stage presses; the second list is for a road of eight stages begun before 9.8
// what an expedition is called: the number is all that counts, and it never ends
const RANKS = ['ADVENTURER', 'VETERAN', 'CHAMPION', 'HEROIC', 'LEGENDARY', 'MYTHIC', 'ASCENDANT'], rankOf = exp => RANKS[clamp(exp, 1, RANKS.length) - 1];
// a rival warrior in Relic Royale: health as a share of your party's, damage and skill. The first stage, more for each stage, the most it can be, more for each expedition
// how hard the Quest is. HARD is the game as it was tuned before there was a choice. rival: health, damage and wits taken from theirs;
// foes: monsters' health and numbers; lord: the boss's health; harm: what monsters and traps do to your side
const QUESTLEVELS = [
  { n: 'EASY', say: 'FOR NEWCOMERS', rival: { hp: .7, dmg: .6, wits: .3 }, foes: .75, harm: .6, lord: .45, lean: .75 },
  { n: 'MEDIUM', say: 'A FAIR FIGHT', rival: { hp: .85, dmg: .8, wits: .15 }, foes: .9, harm: .8, lord: .8, lean: .65 },
  { n: 'HARD', say: 'NO MERCY', rival: { hp: 1, dmg: 1, wits: 0 }, foes: 1, harm: 1, lord: 1, lean: .55 }
];
const questLevel = F => QUESTLEVELS[F && QUESTLEVELS[F.diff] ? F.diff : 0];
const WARBAND = { hp: [.88, .04, 1.25, .05], dmg: [.88, .035, 1.3, .06], skill: [.6, .05], old: .02 };
const GOALUP = .04, GOALMAX = .32;   // each further expedition asks a little more of every goal that is counted in points
const ORDERS = ['FOLLOW', 'ATTACK', 'DEFEND', 'CAREFUL', 'HOLD'];
const ORDER_TIP = { FOLLOW: 'STAY CLOSE, FIGHT WHAT COMES', ATTACK: 'HUNT FOES DOWN, FIGHT HARD', DEFEND: 'GUARD YOU, BLOCK OFTEN', CAREFUL: 'AVOID TRAPS, KEEP DISTANCE', HOLD: 'STAND GROUND HERE' };
const WAR_ORDER = { FOLLOW: 'EACH TAKES THE TASK THAT IS NEEDED', ATTACK: 'RAID THE RIVAL ALTARS', DEFEND: 'GUARD OUR ALTARS', CAREFUL: 'SEEK RELICS', HOLD: 'STAND GROUND HERE' };   // in Relic Royale
// how each order tunes a companion: eagerness to strike, chance to raise a guard, whether it dodges and avoids traps
const ORDER_TUNE = { FOLLOW: { aggr: 1, block: .07, dodge: .5 }, ATTACK: { aggr: 1.5, block: .03, dodge: .3 }, DEFEND: { aggr: 1, block: .16, dodge: .6 }, CAREFUL: { aggr: .85, block: .22, dodge: 1, traps: 1, kite: 1 }, HOLD: { aggr: 1, block: .1, dodge: .6 } };
const Expedition = {
  // the road: every mode exactly once, the first five in any order, the siege at the end. A curse may lie on a stage from the third expedition on
  plan(exp) {
    const worlds = mrand.shuffle(WORLDS.map((w, i) => i)), kinds = [...mrand.shuffle(SIX.slice()), 'siege'];
    return kinds.map((type, n) => ({ type, world: worlds[n], seed: 1 + mrand.int(0, 999999), mods: exp >= 3 && n >= 2 && mrand.chance(Math.min(.6, .1 * exp)) ? [mrand.pick(Object.keys(CURSES))] : [] }));
  },
  long: R => R && R.route ? R.route.length : STAGES,   // a road of eight stages that was begun earlier is walked to its end
  // the points a stage asks for, 0 when it is not about points
  aim(type, n, exp) { const L = type === 'treasure' ? RUSH.goal : type === 'hunt' ? HUNT.goal : null; return L ? Math.round(L[Math.min(n, L.length - 1)] * (1 + Math.min(GOALMAX, GOALUP * ((exp || 1) - 1))) / 100) * 100 : 0; },
  begin(p) {
    const F = p.fw, party = [p.cls, ...F.comps];
    F.run = { stage: 0, comps: F.comps.slice(), route: Expedition.plan(F.exp), hp: party.map(() => 1), gold: 0, loot: [], score: 0, kills: 0, log: [] };
    if (typeof Rating !== 'undefined') F.run.rated = party.map(c => { const r = Rating.warrior(p, c); return [c, r.atk, r.def]; });
    SaveManager.save();
  },
  // start the current stage of a saved run
  play(p) {
    const R = p.fw.run, S = R.route[R.stage];
    Expedition.hero = p;
    startMatch({ cls: p.cls, cos: p.cos, world: S.world, mode: S.type === 'key' ? 'key' : 'rush', seed: S.seed, dur: undefined, stage: S });
  },
  // a warrior of the party as they are today: level, bonuses, equipment, health and power carried from before
  outfit(p, q, i) {
    const R = p.fw.run, b = Fellow.bonus(p, q.cls);
    q.maxhp = Fellow.maxhp(p, q.cls); q.hp = Math.max(1, Math.round(q.maxhp * R.hp[i])); q.dmgMul = 1 + b.dmg; q.dr = b.dr; q.regen += b.regen; q.speed *= 1 + b.speed; q.shieldMax += b.guard; q.shieldE = q.shieldMax; q.awPlus = b.aw; q.life = b.life; q.chestT = Math.max(.25, q.chestT - b.chest); q.useBonus = b.uses; q.envDr = b.env; q.res = b.res; Legends.arm(p, q); Equip.begin(q); if (G.runes && R.power) q.power = Math.min(CFG.power.carry, R.power[i] || 0);   // a little of the last stage's power comes along
  },
  // called by newGame() once the maze exists: swap in the party and set the objective
  setup(G, S) {
    const p = Expedition.hero, F = p.fw, R = F.run, n = R.stage, exp = F.exp, party = Fellow.party(p), O = OBJ[S.type], rise = (Expedition.long(R) > STAGES ? RISE8 : RISE)[n] || 1.85;
    G.stage = S; G.coop = true; G.me = 0; G.order = 0; G.dur = O.dur; G.exitOpen = false; G.haul = 0; G.killed = 0; G.zone = 0; G.stageGold = 0;
    G.hpMul = 1.3 * (1 + (rise - 1) * .6 + .1 * (exp - 1) + (S.mods.includes('tough') ? .4 : 0));   // 1.3: since auto lock-on blows land about twice as often, so monsters take more of them
    G.spdMul = 1 + Math.min(.25, .02 * (exp - 1)) + (S.mods.includes('swift') ? .2 : 0);
    G.budgetBase = Math.min(70, Math.round(30 * rise) + 3 * (exp - 1) + (S.mods.includes('swarm') ? 16 : 0));
    G.ease = questLevel(F); G.hpMul *= G.ease.foes; G.budgetBase = Math.round(G.budgetBase * G.ease.foes);
    G.players = [];
    party.forEach((cls, i) => {
      const q = makePlayer(i, cls, i === 0 ? p.cos : 0, i !== 0);
      q.team = 0; q.ours = true; Expedition.outfit(p, q, i); q.aiSkill = .95;
      q.x = q.safeX = (STARTS[0].x + (i === 2 ? 0 : i)) * TS + 8; q.y = q.safeY = (STARTS[0].y + (i === 2 ? 1 : 0)) * TS + 8;
      G.players.push(q);
    });
    while (G.players.length < 4) { const i = G.players.length, q = makePlayer(i, mrand.int(0, 15), mrand.int(0, 3), true); q.team = 1; q.alive = false; q.out = true; G.players.push(q); }
    G.enemies.length = 0; populate(); G.budget = G.budgetBase;
    // only the events that suit an expedition
    G.sched = [[14, 'drop', 'supply'], [30, 'drop', 'weapon'], [62, 'drop', 'armor'], [95, 'drop', 'mystery'], [140, 'drop', 'legendary']];
    const far = () => { const reach = bfs(STARTS[0].x, STARTS[0].y, (x, y) => !solidT(x, y) || tileAt(x, y) === T.CRATE || tileAt(x, y) === T.BARREL); const pool = dropPool(false).filter(([x, y]) => reach.dist[idx(x, y)] > 18); return pool.length ? mrand.pick(pool) : mrand.pick(dropPool(false)); };
    const Q = G.goal = { have: 0, need: 1, n };
    switch (S.type) {
      case 'treasure': Q.need = Expedition.aim('treasure', n, exp); Vaults.setup(); break;
      case 'hunt': Q.need = Expedition.aim('hunt', n, exp); G.rules = RULES.hunt; G.ms = 'BOUNTY'; RULES.hunt.setup(); break;
      case 'cursed': Q.need = 10 + n + Math.min(8, exp); break;
      case 'horde': Q.need = 18 + 2 * n + Math.min(12, exp * 2); G.frenzy = true; G.budget += 12; break;
      case 'survive': Q.need = O.dur; break;
      case 'relic': Expedition.war(party, n, exp); G.ms = 'DOMINION'; Royale.setup(); break;
      case 'portals': case 'siege': Q.need = SIEGE.portals + SIEGE.gates + 1; G.rules = RULES.siege; G.ms = 'SIEGE'; Siege.setup(); break;
      case 'king': { const [x, y] = far(); G.kingAt = [x, y]; Q.need = 20; break; }
      case 'goblin': { const [x, y] = far(), e = spawnEnemy('gremlin', x, y, true); if (e) { e.quarry = true; e.aware = true; e.st = 'move'; e.hp = e.maxhp = Math.round(e.maxhp * (3 + n * .4)); e.spd *= .85; } break; }
      case 'champion': { const q = G.players[3], s = STARTS[3]; q.alive = true; q.out = false; q.maxhp = q.hp = Math.round(220 * G.hpMul); q.x = q.safeX = s.x * TS + 8; q.y = q.safeY = s.y * TS + 8; q.aiSkill = .9; q.dmgMul = .8; break; }
      case 'escape': if (R.champ) { Q.need = 3; Expedition.war(party, n, exp); G.ms = 'ESCAPED'; Breakout.setup(); } else { Q.need = JAIL.need; Jail.setup(true); } break;
      case 'key': Seals.setup(n < 3 ? 4 : 5); break;
      case 'guardian': G.plainGuardian = true; G.sched.push([6, 'guardian']); break;
      case 'awaken': for (let i = 0; i < 4; i++) { const [x, y] = far(); tileItem('stone', x, y); } break;
      case 'last': case 'toc': { Q.need = 1; Expedition.war(party, n, exp); G.ms = 'STANDING'; const C = R.champ, toc = S.type === 'toc', size = Champ.size(S);
        const squads = [0, 1, 2, 3].map(t => toc && !C.toc.includes(t) ? [] : t === 0 ? Champ.squad(R, S) : size === 3 ? [0, 1, 2] : C.rivals[t - 1].who.map((m, i) => [m.hp + Math.random() * .15, i]).sort((a, b) => b[0] - a[0]).slice(0, size).map(a => a[1]));
        Stand.setup(squads, toc); break; }
      case 'boss': { const [x, y] = far(); spawnBoss(S.world, x, y, false); G.bossDown = 0; break; }
    }
    if (S.mods.includes('elite')) G.eliteRate = .35;
    if (S.mods.includes('nomagic')) for (const q of G.players) q.regen *= .15;
    if (S.mods.includes('storm')) G.sched.push([10, 'drop', 'stone'], [45, 'drop', 'stone'], [80, 'drop', 'stone']);
    if (S.mods.includes('burning')) { G.burn = O.dur; G.burnT = 6; }
    G.sched.sort((a, b) => a[0] - b[0]);
    G.stageKill = (e, owner) => {
      if (G.seals) Seals.fallen(e, owner); if (G.rush) Vaults.slain(e); if (G.jail) Jail.slain(e); if (G.brk) Breakout.slain(e);
      G.killed++; if (e.quarry) G.goal.have = 1;
      const xp = QCFG.tierXP[Math.min(5, e.tier)] || 6; G.stageXp = (G.stageXp || 0) + (e.summoned ? 0 : xp);
      if (owner && owner.isPlayer && owner.team === 0 && owner.alive) { if (owner.life) Legends.mend(owner, owner.life); }
      if (e.tier >= 3 && !e.summoned) G.stageGold += e.tier * 4;
    };
    announce('STAGE ' + (n + 1) + ': ' + O.name, 3.5);
  },
  // three rival Fellowships take the other corners. They grow with your own, and with every stage and expedition
  war(party, n, exp) {
    const mine = G.players.slice(0, 3), W = WARBAND, avg = mine.reduce((a, q) => a + q.maxhp, 0) / 3; const R = Expedition.hero.fw.run; G.championship = !!R.champ; Teams.form([{ name: Expedition.hero.fw.name || 'YOUR FELLOWSHIP', her: typeof ForgeStore !== 'undefined' ? ForgeStore.arms(Expedition.hero.fw) : undefined, style: 'share', who: mine }, ...(R.champ ? Champ.lineup() : Teams.rivals(party, 3, Expedition.hero.fw.rivals))]);
    for (const q of G.players) if (q.team) { Expedition.arm(q, avg, n, exp, (G.teams[q.team].rec || {}).met); if (R.champ) q.hp = Math.max(1, Math.round(q.maxhp * R.champ.rivals[q.team - 1].who[q.no].hp)); }   // in a championship they carry their wounds too
  },
  // how strong a rival warrior is at this point of the road, from the average health of your three
  arm(q, avg, n, exp, met) { const W = WARBAND; q.maxhp = q.hp = Math.round(avg * Math.min(W.hp[2], W.hp[0] + W.hp[1] * n + W.hp[3] * (exp - 1))); q.dmgMul = Math.min(W.dmg[2], W.dmg[0] + W.dmg[1] * n + W.dmg[3] * (exp - 1)); q.aiSkill = Math.min(.95, W.skill[0] + W.skill[1] * n + W.skill[1] * (exp - 1) + W.old * Math.min(6, met || 0));
    const L = questLevel(Expedition.hero && Expedition.hero.fw).rival; q.maxhp = q.hp = Math.round(q.maxhp * L.hp); q.dmgMul *= L.dmg; q.aiSkill = Math.max(.25, q.aiSkill - L.wits); },
  // back on their feet
  raise(p, hp, say) {
    p.revT = 0; p.revNeed = 0; p.alive = true; p.out = false; p.hp = Math.round(p.maxhp * hp); p.mana = 50; p.inv = 2.5; p.frozen = 0; p.poison = 0; p.slow = 0; p.chill = 0; p.root = 0; p.shieldE = p.shieldMax; p.shieldBreak = 0; p.plan = null; p.aiPath = null; p.aiT = 0;
    G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 }); floatText(p.x, p.y - 16, say, 2); sfx('heart');
  },
  // the fallen, their revival, and who holds the controls: shared with the adventure
  care(dt, party, alive) {
    if (!G.teams) for (const p of party) if (!p.alive) { p.out = true; p.respawnT = 0; }   // the fallen sit out the rest of the stage... unless a friend stands beside them
    if (!G.teams) for (const p of party) if (!p.alive && !p.escaped && (p.revived || 0) < 1) {
      let near = null; for (const q of alive) if (Math.hypot(q.x - p.x, q.y - p.y) < 22 && (!near || Legends.reviveT(q) < Legends.reviveT(near))) near = q; if (G.legend && near) p.revNeed = Legends.reviveT(near);
      p.revT = near ? (p.revT || 0) + dt : Math.max(0, (p.revT || 0) - dt * 2);
      if (p.revT >= (p.revNeed || 2)) { p.revived = (p.revived || 0) + 1; Expedition.raise(p, .4, 'REVIVED!'); }
    }
    if (!G.players[G.me].alive) { const q = alive.find(a => !a.friend); if (q) Expedition.take(G.players.indexOf(q)); }
  },
  // runs after every simulation step of a stage
  tick(dt) {
    const S = G.stage, Q = G.goal, party = G.players.filter(p => p.team === 0), alive = party.filter(p => p.alive && !p.escaped);
    Expedition.care(dt, party, alive);
    if (typeof Rare !== 'undefined') Rare.tick(dt);
    // a companion never walks off with the key: it passes to whoever you control
    if (!G.rush && !G.jail) for (const p of party) { const L = G.players[G.me]; if (p.key && p !== L && !p.friend && L.alive && !L.escaped && (!L.key || G.seals && p.key === 'mystic')) { const mine = L.key; L.key = p.key; p.key = mine || null; } }
    if (S.mods.includes('famine')) G.items = G.items.filter(i => i.type !== 'heart');
    switch (S.type) {
      case 'treasure': Vaults.tick(dt); Q.have = Vaults.banked(); if (Q.have >= Q.need && !G.rush.met) { G.rush.met = true; sfx('win'); announce('GOAL MET! KEEP LOOTING OR FINISH IN THE MENU', 4); } break;
      case 'hunt': RULES.hunt.tick(G, dt); Q.have = Hunter.shared(); if (Hunter.caught() && !G.hunt.met) { G.hunt.met = true; announce('A CRYSTAL IS SECURED. KEEP HUNTING, OR FINISH IN THE MENU', 4); } break;
      case 'cursed': case 'horde': Q.have = G.killed; break;
      case 'survive': Q.have = Math.floor(G.time); G.waveT = (G.waveT || 6) - dt; if (G.waveT <= 0) { G.waveT = 9; G.budget += 4; for (const s of G.W.spawners) if (!s.sealed && s.state === 'dormant' && Math.random() < .6) s.t = 0; } break;
      case 'relic': Royale.tick(dt); break;
      case 'portals': case 'siege': Siege.tick(dt); G.lost = false; Q.have = G.siege.down + (G.siege.born && G.bossDown ? 1 : 0); break;
      case 'king': { const [x, y] = G.kingAt; if (alive.some(p => Math.abs(tx(p) - x) <= 2 && Math.abs(ty(p) - y) <= 2)) G.zone += dt; Q.have = Math.floor(G.zone); break; }
      case 'guardian': if (G.spawnedGuard && !G.enemies.some(e => e.guardian)) Q.have = 1; if (G.enemies.some(e => e.guardian)) G.spawnedGuard = true; break;
      case 'champion': Q.have = G.players[3].alive ? 0 : 1; if (!G.players[3].alive) G.players[3].respawnT = 0; break;
      case 'awaken': Q.have = G.stats.awakenings ? 1 : 0; if (!G.stats.awakenings && canStone() && !G.items.some(i => i.type === 'stone') && !G.drops.some(d => d.kind === 'stone')) addDrop('stone', true); break;
      case 'key': Seals.tick(dt); if (party.some(p => p.escaped)) Q.have = 1; break;
      case 'escape': if (G.brk) { Breakout.tick(dt); Q.have = G.brk.gone[0]; } else { Jail.tick(dt); Q.have = G.jail.saved; } break;
      case 'last': case 'toc': Stand.tick(dt); Q.have = Stand.left() <= 1 && Stand.living(0).length ? 1 : 0; break;
      case 'boss': Q.have = G.bossDown ? 1 : 0; break;
    }
    const timeUp = G.dur + G.bonusTime - G.time <= 0;
    if (G.lms) { if (Stand.over() || timeUp) { Stand.rank(); const at = G.teams[0].place; G.place = at; Expedition.finish(at <= (G.lms.toc ? 1 : 2), 'FINISHED ' + ORDINAL[at] + ' OF ' + (G.lms.toc ? Expedition.hero.fw.run.champ.toc.length : 4)); } }
    else if (G.brk) { if (Breakout.over() || timeUp) { Breakout.settle(); const at = G.teams[0].place; G.place = at; Expedition.finish(!!G.brk.fin[0] && at <= TEAMS.top, G.brk.fin[0] ? 'FINISHED ' + ORDINAL[at] + ' OF 4' : G.brk.gone[0] + ' OF 3 GOT OUT. FINISHED ' + ORDINAL[at] + ' OF 4'); } }
    else if (G.teams) { if (timeUp || Teams.gone(0)) { Teams.rank(); const at = G.teams[0].place, gone = !timeUp; G.place = at; Expedition.finish(!gone && at <= TEAMS.top, gone ? 'YOUR FELLOWSHIP HAS NO LIVES LEFT' : 'FINISHED ' + ORDINAL[at] + ' OF ' + G.teams.length); } }   // no points to reach: only the others to beat
    else if (G.hunt && alive.length && (timeUp || G.finishNow && G.hunt.met)) { Hunter.rank(); const sum = Hunter.appraised(), ok = Hunter.caught() > 0 && sum >= Q.need; Q.sum = sum; Expedition.finish(ok, ok ? '' : Hunter.caught() ? 'THE APPRAISAL FELL SHORT: ' + sum + ' OF ' + Q.need : 'NO MYSTIC MONSTER WAS CAUGHT'); }
    else if (G.hunt && alive.length) return;   // what the crystals are worth is not known before the end, so nothing ends early
    else if (G.rush ? G.rush.met && alive.length && (timeUp || G.finishNow) : Q.have >= Q.need || (S.type === 'survive' && timeUp && alive.length)) Expedition.finish(true);
    else if (!alive.length && !party.some(p => p.escaped)) Expedition.finish(false, 'THE FELLOWSHIP HAS FALLEN');
    else if (timeUp) Expedition.finish(false, 'TIME HAS RUN OUT');
  },
  // hand control to another living member of the party
  take(i) {
    const q = G.players[i]; if (!q || q.team !== 0 || !q.alive || q.escaped || i === G.me || q.friend) return false;
    const old = G.players[G.me]; old.holdX = tx(old); old.holdY = ty(old); old.ai = true; old.plan = null; old.aiPath = null; old.aiT = 0; old.holdT = 0;
    q.ai = false; q.plan = null; q.aiPath = null; G.me = i; G.holdAt = null; floatText(q.x, q.y - 20, CLASSES[q.cls].name, 2); sfx('menu'); return true;
  },
  switchNext() { for (let k = 1; k < 3; k++) if (Expedition.take((G.me + k) % 3)) return; },
  switchPrev() { for (let k = 1; k < 3; k++) if (Expedition.take((G.me + 3 - k) % 3)) return; },
  order(dir) { G.order = (G.order + (dir || 1) + ORDERS.length) % ORDERS.length; G.orderT = 2.2; for (const p of G.players) if (p.ai && p.team === 0) { p.holdX = tx(p); p.holdY = ty(p); p.aiT = 0; } floatText(G.players[G.me].x, G.players[G.me].y - 20, ORDERS[G.order] + '!', 2); if (G.royale && G.teams) { G.royalePlan.side && (G.royalePlan.side[0].t = 0); announce(ORDERS[G.order] + ': ' + WAR_ORDER[ORDERS[G.order]], 1.8); } },
  finish(win, why) {
    if (G.over) return; G.over = true; G.endT = 0; G.stageWin = win; G.why = why || ''; if (G.hunt) { Hunter.rank(); Hunter.keep(); }   // caught is caught, even when the stage is lost
    G.winner = G.players[win ? G.me : 3]; G.ranking = G.players.slice(); sfx(win ? 'win' : 'die');
    if (typeof Rare !== 'undefined') Rare.stageOver();
    if (typeof Echoes !== 'undefined') Echoes.stageOver();
    const p = Expedition.hero, F = p.fw, R = F.run, S = G.stage, n = R.stage, party = G.players.slice(0, 3);
    if (typeof Records !== 'undefined') { if (R.secs === undefined && R.stage > 0) R.untimed = true; Records.stage(F, R); }
    if (typeof Prestige !== 'undefined') Prestige.stage(p, win, G.stageGold);
    const score = party.reduce((a, q) => a + q.score, 0), plain = (Math.floor(score / 40) + G.stageGold + (win ? 30 + 12 * n : 0)) * (S.mods.includes('golden') ? 2 : 1), gold = plain + (win && G.rush ? Math.round(plain * Vaults.extra(G.goal)) : win && G.hunt ? Math.round(plain * Hunter.extra(G.goal.sum || 0, G.goal.need)) : win && G.teams && G.place === 1 ? Math.round(plain * TEAMS.crown[0]) : 0), xp = Math.round(((G.stageXp || 0) + (win ? 40 + 15 * n : 0)) * (win && G.teams && G.place === 1 ? TEAMS.crown[1] : 1));
    const rep = G.report = { win, stage: n + 1, type: S.type, world: S.world, score, gold, xp, kills: G.killed, levels: [], loot: [], recruited: [], goals: [], done: false }; if (G.teams) { rep.place = G.place; Teams.remember(F); }
    const row = R.champ && Champ.record(R.champ, S.type, Champ.places()); if (row) R.champ.rivals.forEach((r, k) => r.who.forEach((m, i) => { m.hp = Champ.mend(m.hp, G.players.find(q => q.team === k + 1 && q.no === i && !q.benched)); }));
    if (typeof Secrets !== 'undefined' && win) { for (const n of Secrets.stageWon(S.world, F.exp * 10 + R.stage)) rep.loot.push(n);
      if (!R.royal && G.players.some(q => q.rg && SECRET_SETS[3][1].every(w => q.rg.has('cache' + String(w).padStart(2, '0'))))) { R.royal = true; gold += 20; } }
    R.score += score; if (win && G.players.some(q => q.rg && q.rg.has('tithe'))) gold = Math.round(gold * 1.15); R.gold += gold; R.kills += G.killed; F.total.kills += G.killed; R.log.push({ world: S.world, type: S.type, win, score });
    Fellow.party(p).forEach((cls, i) => {
      const m = Fellow.entry(p, cls), sat = !!party[i].benched, up = Experience.add(m, sat ? Math.round(xp * CHAMP.share) : xp); if (up.length) rep.levels.push(CLASSES[cls].name + ' ' + m.level);
      m.kills += G.killed; m.gold += gold; if (win && !sat) { m.stages++; if (S.type === 'boss' || G.siege) m.bosses++; }
      R.hp[i] = sat ? Math.min(1, R.hp[i] + CHAMP.rest) : party[i].alive ? Math.min(1, party[i].hp / party[i].maxhp + .35) : .4; (R.power || (R.power = []))[i] = win && party[i].alive ? Math.min(CFG.power.carry, powerOf(party[i])) : 0;
      const g = GOALS[cls]; if (!m.goal && m[g[2]] >= g[3]) { m.goal = 1; F.inv.push('L' + cls); F.total.legend++; rep.goals.push(g[4]); }
    });
    const hm = Fellow.entry(p, p.cls); p.level = hm.level; p.xp = hm.xp; p.sp = hm.sp; p.stats.kills += G.killed; p.stats.matches++;
    if (win) { const big = S.type === 'boss' || S.type === 'guardian' || !!G.siege; for (let i = big ? 2 : Math.random() < .6 ? 1 : 0; i > 0; i--) { const id = Fellow.loot(p, big); R.loot.push(id); rep.loot.push(gearById(id).name); } }   // two pieces from a boss or a Guardian
    if (win) for (let i = 0; i < (G.stageFind || 0); i++) { const id = Fellow.loot(p, false); R.loot.push(id); rep.loot.push(gearById(id).name); }   // carried by a Guardian of the seals
    if (win && G.teams && G.place === 1) { const id = Fellow.loot(p, true); R.loot.push(id); rep.loot.push(gearById(id).name); }   // the winner's prize: always something, and more often something rare
    if (win && G.rush && G.rush.best >= 0) { const id = Vaults.prize(p, G.rush.best); R.loot.push(id); rep.loot.push(gearById(id).name); }   // from the best chest the Fellowship opened
    if (row) return Champ.after(p, rep, row);   // a championship goes on, win or lose
    R.tally = party.map((q, i) => ((R.tally || [])[i] || 0) + q.score); if (typeof Standings !== 'undefined') Standings.snap(p, rep);
    if (win) R.stage++;
    if (!win || R.stage >= Expedition.long(R)) Expedition.close(win, rep);
    SaveManager.save();
  },
  // one expedition won in five brings a ward for someone who walked it, one in ten a cursed piece. Never one already held
  bonus(F, R, roll = Math.random(), pick = Math.random()) {
    if (roll >= .3) return null;
    const held = new Set(F.inv.concat(...Object.values(F.roster).map(m => Object.values(m.gear || {}))).map(id => String(id).split('.')[1]));
    const party = [Expedition.hero.cls].concat(R.comps), L = (roll < .2 ? WARDS.filter(u => party.includes(u.only)) : CURSED).filter(u => !held.has(u.id));
    return L.length ? ['u', L[Math.floor(pick * L.length)].id, Equip.level(Expedition.hero), (1 + Math.floor(Math.random() * 2e9)).toString(36)].join('.') : null;
  },
  // the expedition is over, won or lost
  close(win, rep) {
    const p = Expedition.hero, F = p.fw, R = F.run; if (!R) return;
    const last = R.champ && R.stage >= Expedition.long(R) ? Champ.verdict(R) : null; if (last) { win = last.win; rep.win = win; rep.rank = last.rank; }   // a championship walked to its end is judged by the table
    if (win) { const id = Expedition.bonus(F, R); if (id) { R.loot.push(id); if (rep.loot) rep.loot.push(gearById(id).name); } }
    if (win) { const id = Fellow.loot(p, true); R.loot.push(id); if (rep.loot) rep.loot.push(gearById(id).name); R.gold += rep.crown = 60 + 40 * F.exp; }   // coming home is worth something of its own, more each time
    const kept = last ? Math.floor(R.gold * last.share) : win ? R.gold : Math.floor(R.gold * .25);
    F.bank += kept; p.gold = F.bank;
    if (win) { F.inv.push(...R.loot); for (const id of R.loot) if (gearById(id).tier >= 5) F.total.legend++; for (const c of R.comps) if (!F.recruited.includes(c)) { F.recruited.push(c); rep.recruited.push(CLASSES[c].name); } F.total.done++; F.exp++; }
    const saved = !win && last ? R.loot.map(gearById).sort((a, b) => b.tier - a.tier).slice(0, last.items).map(g => g.id) : []; F.inv.push(...saved);   // a fair finish keeps the best of what was found
    if (typeof Echoes !== 'undefined') for (const n of Echoes.close(p, R, win)) if (rep.loot) rep.loot.push(n);
    if (typeof Records !== 'undefined') { Records.close(F, R, win); Records.arms(F); }
    if (typeof Prestige !== 'undefined') for (const n of Prestige.close(p, R, win, last ? last.rank : 0)) { if (rep.loot) rep.loot.push(n); (rep.unlocked || (rep.unlocked = [])).push(n); }
    F.total.score += R.score; F.total.best = Math.max(F.total.best, R.score);
    F.hall.unshift({ n: win ? F.exp - 1 : F.exp, win, stages: R.stage, of: Expedition.long(R), score: R.score, party: [p.cls, ...R.comps], worlds: R.log.map(l => l.world), place: last ? last.rank : 0 }); F.hall.length = Math.min(F.hall.length, 20);
    rep.done = true; rep.kept = kept; rep.lost = R.gold - kept; rep.lootCount = win ? R.loot.length : saved.length;
    if (win && typeof Homecoming !== 'undefined') rep.recap = Homecoming.record(p, R, rep, kept);
    if (typeof Rating !== 'undefined' && R.rated) {   // how far the three have come since they set out
      const up = v => (v >= 0 ? '+' : '') + v.toFixed(1);
      rep.rated = R.rated.map(([c, atk, def]) => { const r = Rating.warrior(p, c); return Math.abs(r.atk - atk) + Math.abs(r.def - def) < .05 ? null : CLASSES[c].name + ' ATK ' + up(r.atk - atk) + ' DEF ' + up(r.def - def); }).filter(Boolean);
      Rating.record(p);
    }
    F.run = null; SaveManager.save();
  }
};
// ---------- companion AI: what each order means ----------
function allyThink(p) {
  const x = tx(p), y = ty(p), lead = G.players[G.me], lx = tx(lead), ly = ty(lead), order = Seals.order(lead, ORDERS[G.order]), T_ = ORDER_TUNE[order];
  p.aggr = T_.aggr; p.blockP = T_.block; p.dodgeP = T_.dodge;
  // careful companions treat every trap tile, and every lane an arrow trap watches, as a wall
  let pass = aiPass(p);
  if (T_.traps) {
    const bad = new Set();
    for (const tr of G.W.traps) {
      if (tr.type === 'gate') continue; bad.add(idx(tr.x, tr.y));
      if (tr.type === 'arrow') for (let k = 1; k < 10; k++) { const ax = tr.x + DX[tr.dir] * k, ay = tr.y + DY[tr.dir] * k; if (solidT(ax, ay)) break; bad.add(idx(ax, ay)); }
    }
    const base = pass; pass = (a, b) => base(a, b) && !bad.has(idx(a, b)) || (a === x && b === y);
  }
  const B = bfs(x, y, pass, G.adv ? 60 : 2000);
  if (G.adv) { const g = Adventure.allyGoal(p, B); if (g) { p.aiGoal = { x: g[0], y: g[1], kind: 'hold' };
    if (B.dist[idx(g[0], g[1])] <= 4) p.holdAt = undefined; else if (p.holdAt === undefined || G.time - p.holdSeen > 2) p.holdAt = G.time; p.holdSeen = G.time;
    const L = G.players[G.me]; if (p.holdAt !== undefined && G.time - p.holdAt > 8 && L && L.alive && L !== p && Math.hypot(L.x - p.x, L.y - p.y) > 5 * TS) { G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .4 }); p.x = p.px = p.safeX = L.x; p.y = p.py = p.safeY = L.y; p.holdAt = undefined; p.aiPath = []; p.aiT = 0; G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .4 }); return; }   // wanted on a plate but lost on the way: catch up with the leader
    p.aiPath = []; let c = idx(g[0], g[1]); while (c >= 0 && c !== idx(x, y)) { p.aiPath.push([c % MW, (c / MW) | 0]); c = B.par[c]; } p.aiPath.reverse(); return; } }
  const foes = [...G.enemies.filter(e => !ours(p, e)), ...G.players.filter(q => q.team !== 0 && q.alive)];
  if ((G.rush || G.hunt || G.jail || G.brk || G.lms || G.siege || G.royale) && order !== 'HOLD' && (order !== 'DEFEND' || G.teams)) { const g = (G.royale ? Royale : G.siege ? Siege : G.hunt ? Hunter : G.jail ? Jail : G.brk ? Breakout : G.lms ? Stand : Vaults).ally(p, B, foes); if (g) { p.lostAt = undefined; p.aiGoal = { x: g[0], y: g[1], kind: g[2] }; p.aiPath = []; let c = idx(g[0], g[1]); if (B.dist[c] < 0) return; while (c >= 0 && c !== idx(x, y)) { p.aiPath.push([c % MW, (c / MW) | 0]); c = B.par[c]; } p.aiPath.reverse(); return; } }
  const nearTo = (cx, cy, r) => { let best = null, bd = 1e9; for (const e of foes) { if (Math.abs(tx(e) - cx) + Math.abs(ty(e) - cy) > r) continue; const d = B.dist[idx(tx(e), ty(e))]; if (d >= 0 && d < bd) { bd = d; best = e; } } return best; };
  let goal = null, kind = 'follow';
  const ranged = BEST && kitOf(p) && abilityFor(p, 'normal').g !== 'melee';
  if (order === 'HOLD') { const hx = p.holdX === undefined ? x : p.holdX, hy = p.holdY === undefined ? y : p.holdY; const e = nearTo(hx, hy, 3); goal = e ? [tx(e), ty(e)] : [hx, hy]; }
  else {
    const reach = order === 'ATTACK' ? 14 : order === 'DEFEND' ? 6 : 4, e = order === 'ATTACK' ? nearTo(x, y, reach) : nearTo(lx, ly, reach);
    const far = Math.abs(x - lx) + Math.abs(y - ly);
    // a companion who cannot keep up (traps, locked ways) regroups with the leader after a few seconds
    if (far > 12 || (far > 3 && B.dist[idx(lx, ly)] < 0)) { if (p.lostAt === undefined) p.lostAt = G.time; else if (G.time - p.lostAt > 6) { G.fx.push({ k: 'dust', x: p.x, y: p.y, t: .4 }); p.x = p.px = p.safeX = lead.x; p.y = p.py = p.safeY = lead.y; p.lostAt = undefined; p.aiPath = []; p.aiGoal = { x: lx, y: ly, kind: 'follow' }; return; } } else p.lostAt = undefined;
    if (e && (order === 'ATTACK' || far < 10)) {
      goal = [tx(e), ty(e)]; kind = 'fight';
      // shooters, mages and throwers look for a firing spot: a clear straight or diagonal line, a few tiles back, close to the leader
      const ab0 = abilityFor(p, 'normal');
      if (ranged && (ab0.g === 'proj' || ab0.g === 'beam' || ab0.g === 'throw' || ab0.g === 'chain')) {
        const ex = tx(e), ey = ty(e), rng = Math.min(ab0.r || 5, 6); let bestS = 1e9;
        for (let b = 1; b < MH - 1; b++) for (let a = 1; a < MW - 1; a++) {
          const d = B.dist[idx(a, b)]; if (d < 0 || d > 7 || (G.haz[idx(a, b)])) continue;
          const dx = ex - a, dy = ey - b, ad = Math.max(Math.abs(dx), Math.abs(dy));
          if (!(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) || ad < 2 || ad > rng || !sightClear(a, b, ex, ey)) continue;
          const s = d * 1.2 + Math.abs(ad - 3) * .6 + (Math.abs(lx - a) + Math.abs(ly - b)) * .25 + (a === x && b === y ? -1.5 : 0);
          if (s < bestS) { bestS = s; goal = [a, b]; }
        }
      }
      if (order === 'DEFEND' && !(ranged && ab0.g !== 'melee' && ab0.g !== 'cleave')) {   // bodyguards plant themselves between the leader and the threat
        const ex = tx(e), ey = ty(e);
        if (Math.abs(ex - lx) + Math.abs(ey - ly) > 2) { const gx = lx + Math.sign(ex - lx), gy = ly + Math.sign(ey - ly), gi = idx(gx, gy); if (gx > 0 && gy > 0 && gx < MW && gy < MH && B.dist[gi] >= 0) goal = [gx, gy]; }
      }
      if (p.hp < p.maxhp * (order === 'ATTACK' ? .18 : .3) && order !== 'HOLD') { goal = [lx, ly]; kind = 'flee'; }   // badly hurt: fall back to the leader and only swat what blocks the way
    }
    else if (far > (order === 'DEFEND' ? 1 : 2)) goal = [lx, ly];
    // careful companions back away from anything that gets close, staying inside reach of the leader
    if (T_.kite && e && kind === 'fight') {
      const ex = tx(e), ey = ty(e), here = Math.abs(ex - x) + Math.abs(ey - y);
      if (here <= 2) { let bestS = -1e9; for (let b = 1; b < MH - 1; b++) for (let a = 1; a < MW - 1; a++) { const d = B.dist[idx(a, b)]; if (d < 1 || d > 4) continue; const s = (Math.abs(ex - a) + Math.abs(ey - b)) * 2 - d - Math.abs(lx - a) * .3 - Math.abs(ly - b) * .3; if (s > bestS) { bestS = s; goal = [a, b]; kind = 'follow'; } } }
    }
    // nobody left to fight: go and stand beside a fallen friend until they rise
    if (kind !== 'fight' && order !== 'HOLD') {
      let bd = 1e9; for (const q of G.players) if (q.team === 0 && !q.alive && !q.escaped && (q.revived || 0) < 1) { const d = B.dist[idx(tx(q), ty(q))]; if (d >= 0 && d < 16 && d < bd) { bd = d; goal = [tx(q), ty(q)]; kind = 'revive'; } }
    }
    // chests close to the party are worth the time when nothing threatens: companions open them
    if (kind !== 'fight' && kind !== 'revive' && order !== 'HOLD' && order !== 'CAREFUL' && !(G.seals && G.seals.act === 3)) {
      let bd = 7; for (const ch of G.W.chests) if (ch.state === 0) { const d = B.dist[idx(ch.x, ch.y)]; if (d >= 0 && d < bd && Math.abs(ch.x - lx) + Math.abs(ch.y - ly) < 10) { bd = d; goal = [ch.x, ch.y]; kind = 'chest'; } }
    }
    // pick up what lies close to the party: treasure always, hearts when hurt
    if (kind !== 'fight' && kind !== 'chest') {
      let bestV = 0;
      for (const it of G.items) {
        const t = it.type; const v = t === 'heart' ? (p.hp < p.maxhp * .7 ? 3 : 0) : (t === 'gold' || t === 'gem') ? 1 : (t === 'power' || t === 'range') && G.runes ? (wantsRune(p, it) ? 2.5 : 0) : (t === 'power' || t === 'range' || t === 'boots' || t === 'shieldrune' || t === 'divine') ? 1.5 : 0;
        if (!v) continue; const gx = Math.floor(it.x / TS), gy = Math.floor(it.y / TS), d = B.dist[idx(gx, gy)], lim = t === 'heart' ? 9 : order === 'HOLD' ? 0 : 5;
        if (d >= 0 && d < lim && Math.abs(gx - lx) + Math.abs(gy - ly) < 9 && v / (d + 2) > bestV) { bestV = v / (d + 2); goal = [gx, gy]; kind = 'item'; }
      }
    }
  }
  p.aiGoal = goal ? { x: goal[0], y: goal[1], kind } : { x, y, kind: 'follow' }; p.aiPath = [];
  let c = idx(p.aiGoal.x, p.aiGoal.y); if (B.dist[c] < 0) return;
  while (c >= 0 && c !== idx(x, y)) { p.aiPath.push([c % MW, (c / MW) | 0]); c = B.par[c]; }
  p.aiPath.reverse();
}
// ---------- battle order icons: eight-by-eight pictures, drawn by whatever canvas wants them ----------
const ORDER_ICON = {
  FOLLOW: ['........', '.#..#...', '..#..#..', '...#..#.', '....#..#', '...#..#.', '..#..#..', '.#..#...'],
  ATTACK: ['......##', '.....###', '....###.', '#..###..', '##.##...', '.###....', '#.##....', '##.#....'],
  DEFEND: ['.######.', '########', '##.##.##', '##.##.##', '########', '.######.', '..####..', '...##...'],
  CAREFUL: ['........', '..####..', '.#....#.', '#..##..#', '#..##..#', '.#....#.', '..####..', '........'],
  HOLD: ['........', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '........']
};
// put(x, y, w, h) fills one rectangle in the caller's colour
function orderPix(name, x, y, k, put) { const m = ORDER_ICON[name]; if (!m) return; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (m[j][i] === '#') put(x + i * k, y + j * k, k, k); }
