'use strict';
// ===== Smart Monsters: levels, temperaments, and what a monster learns as it grows =====
// A monster's level is apart from its species: a level 5 bat is still a bat, only a cleverer one. e.lv is set only here, so a
// monster without one (bosses, rare and Mystic monsters, armies, portals) behaves exactly as it always has.
const SMART = {
  hp: [1, 1, 1.2, 1.45, 1.75, 2.1], cost: [1, 1, 1, 1.25, 1.5, 2], drop: [1, 1, 1.1, 1.3, 1.6, 2],
  odds: [[65, 28, 7, 0, 0], [35, 35, 22, 8, 0], [15, 25, 32, 22, 6]],   // levels 1 to 5 on Easy, Medium and Hard
  cap: [2, 3, 4, 4, 5, 5],   // the highest level on each stage of a road
  // who: temperament. moves: what each level adds
  who: {
    bat: { mood: 'OPPORTUNISTIC', moves: ['ERRATIC BITE', 'BITE AND RUN', 'SONIC SCREECH', 'FLANKING', 'BLOODSUCKER'] },
    skeleton: { mood: 'TACTICAL', moves: ['SWORD', 'KEEN PURSUIT', 'SHIELD GUARD', 'SIDESTEP', 'BONE BLADE'] },
    wolf: { mood: 'PACK HUNTER', moves: ['CHASE', 'INTERCEPT', 'HAMSTRING', 'PACK FLANK', 'ALPHA HOWL'] },
    spider: { mood: 'AMBUSHER', moves: ['SLOWING BITE', 'CORNER AMBUSH', 'WEB SHOT', 'WEB TRAPS', 'WEB PRISON'] },
    warlock: { mood: 'DEFENSIVE CASTER', moves: ['MAGIC BOLT', 'KEEPS AWAY', 'ARCANE BARRIER', 'COUNTERSPELL', 'ARCANE STORM'] },
    golem: { mood: 'TERRITORIAL', moves: ['GROUND SLAM', 'STONE HIDE', 'ROCK THROW', 'FORTIFY', 'SEISMIC RUPTURE'] },
    snake: { mood: 'DEFENSIVE', moves: ['POISON BITE', 'COILS IN WARNING', 'VENOM SPIT', 'STRIKE AND WITHDRAW', 'KING VENOM'] },
    rat: { mood: 'SCAVENGER', moves: ['BITE', 'FLEES WHEN HURT', 'GNAW', 'FINDS THE PACK', 'RAT SWARM'] },
    scorpion: { mood: 'DEFENSIVE', moves: ['ARMORED STING', 'TURNS TO FACE', 'DOUBLE STING', 'CLAW GUARD', 'VENOM BARRAGE'] },
    serpent: { mood: 'TERRITORIAL', moves: ['WATER BOLT', 'KEEPS AWAY', 'WATER JET', 'DIVE', 'TIDAL SURGE'] },
    mummy: { mood: 'FEARLESS', moves: ['CLAW', 'NEVER GIVES UP', 'BINDING WRAP', 'UNMOVABLE', 'PHARAOHS CURSE'] },
    zombie: { mood: 'FEARLESS', moves: ['SLOW CLAW', 'PERSISTS', 'INFECTIOUS BITE', 'SHRUGS OFF BLOWS', 'UNDYING'] },
    ghost: { mood: 'UNPREDICTABLE', moves: ['FLOATING TOUCH', 'THROUGH WALLS', 'HAUNT', 'PHASE SHIFT', 'APPARITION'] },
    vampire: { mood: 'OPPORTUNISTIC', moves: ['DRAINING BITE', 'RETREATS HURT', 'CRIMSON MIST', 'HUNTS THE WEAK', 'BLOOD FEAST'] },
    reaper: { mood: 'FEARLESS', moves: ['SCYTHE', 'RELENTLESS', 'DEATH SLASH', 'DEATH MARK', 'HARVESTER OF SOULS'] },
    gremlin: { mood: 'TIMID', moves: ['SCAVENGES', 'RUNS AWAY', 'SMOKE CLOUD', 'SLIPS AROUND CORNERS', 'TRICKSTERS ESCAPE'] },
    goblin: { mood: 'OPPORTUNISTIC', moves: ['SWORD', 'RETREATS HURT', 'THROWN DAGGER', 'FIGHTS TOGETHER', 'GOBLIN AMBUSH'] },
    imp: { mood: 'MISCHIEVOUS', moves: ['FIREBALL', 'KEEPS AWAY', 'TWIN FIREBALL', 'CASTS AND HIDES', 'HELLFIRE BURST'] },
    blob: { mood: 'PASSIVE', moves: ['OOZES', 'STICKY TRAIL', 'ACID SPLASH', 'SPLITS', 'CORROSIVE ERUPTION'] },
    yeti: { mood: 'TERRITORIAL', moves: ['HEAVY PUNCH', 'GUARDS ITS GROUND', 'ICE BOULDER', 'ENRAGED', 'AVALANCHE SLAM'] },
    gargoyle: { mood: 'AMBUSHER', moves: ['AWAKENS', 'STONE SLEEP', 'DIVING STRIKE', 'STONE FORM', 'STONE RAIN'] },
    troll: { mood: 'AGGRESSIVE', moves: ['CLUB AND REGROWTH', 'SMASHES CRATES', 'SWEEPING CLUB', 'WITHDRAWS TO HEAL', 'EARTHBREAKER'] },
    minotaur: { mood: 'AGGRESSIVE', moves: ['CHARGE', 'LINES UP', 'HORN TOSS', 'ENRAGED', 'RAMPAGE'] },
    dragon: { mood: 'APEX PREDATOR', moves: ['FLAME BREATH', 'TRACKS ITS PREY', 'TAIL SWEEP', 'BURNING GROUND', 'DRAGONFIRE CATACLYSM'] }
  }
};
// the strikes that land on warned tiles. dmg in monster hits; the rest is what it leaves behind
const STRIKES = {
  spit: { dmg: 1, poison: 4 }, dagger: { dmg: 1 }, jet: { dmg: 1, push: 2 }, tidal: { dmg: 2, push: 2 }, curse: { dmg: 1, slow: 3, hex: 4 }, slash: { dmg: 2 },
  boulder: { dmg: 2, slow: 2 }, sweep: { dmg: 2 }, earth: { dmg: 2 }, splash: { dmg: 1 }, barrage: { dmg: 1, poison: 3 }, burst: { dmg: 1 }, tail: { dmg: 2 },
  horn: { dmg: 1, push: 2 }, feast: { dmg: 2, drink: 1 }, cataclysm: { dmg: 2 }, harvest: { dmg: 2 }, avalanche: { dmg: 2, slow: 2 }, rain: { dmg: 1 }, dive: { dmg: 2 }, appear: { dmg: 2 }
};
const SHOUTS = { screech: 'SONIC SCREECH', blade: 'BONE BLADE', howl: 'ALPHA HOWL', prison: 'WEB PRISON', webshot: 'WEB SHOT', counter: 'COUNTERSPELL', storm: 'ARCANE STORM', rupture: 'SEISMIC RUPTURE', rock: 'ROCK THROW', spit: 'VENOM SPIT', swarm: 'RAT SWARM', barrage: 'VENOM BARRAGE', jet: 'WATER JET', tidal: 'TIDAL SURGE', submerge: 'DIVE', curse: 'PHARAOHS CURSE', blink: 'PHASE SHIFT', appear: 'APPARITION', feast: 'BLOOD FEAST', slash: 'DEATH SLASH', harvest: 'HARVESTER OF SOULS', smoke: 'SMOKE', escape: 'TRICKSTERS ESCAPE', dagger: 'DAGGER', burst: 'HELLFIRE BURST', splash: 'ACID SPLASH', boulder: 'ICE BOULDER', avalanche: 'AVALANCHE SLAM', dive: 'DIVING STRIKE', rain: 'STONE RAIN', sweep: 'SWEEPING CLUB', earth: 'EARTHBREAKER', horn: 'HORN TOSS', tail: 'TAIL SWEEP', cataclysm: 'CATACLYSM' };
const Smart = {
  // the match is laid out: give everybody in it a level, and every later arrival one of its own
  start() { if (G.adv || G.lab || G.bossFight) return; G.smart = true; G.webs = []; G.eco = null; for (const e of G.enemies) Smart.born(e); },
  fits: e => !!SMART.who[e.id] && !e.boss && !e.rare && !e.portal && !e.altar && !e.decoy && e.my === undefined && !(e.lord >= 0),
  born(e) { if (Smart.fits(e)) Smart.set(e, Smart.roll()); },
  // how far along the dungeon is: difficulty, the stage of the road, how often the road has been walked, or the match's own clock
  dial() {
    const F = (G.stage || G.champ) && typeof Expedition !== 'undefined' && Expedition.hero && Expedition.hero.fw;
    if (!F) { const t = Math.min(1, G.time / (G.dur || 300)); return { d: 0, bump: t * .5, cap: t > .6 ? 5 : t > .25 ? 4 : 3 }; }
    const d = Math.max(0, QUESTLEVELS.indexOf(questLevel(F))), n = Math.min(5, F.run ? F.run.stage : 0), exp = F.exp || 1;
    return { d, bump: Math.min(.6, n * .1 + (exp - 1) * .05 + (G.siege && !G.champ ? Siege.depth() * .03 : 0)), cap: Math.min(d ? 5 : 4, SMART.cap[n] + (exp >= 3 ? 1 : 0)) };
  },
  roll() {
    const q = Smart.dial(), odds = SMART.odds[q.d]; let r = Math.random() * 100, lv = 1;
    for (let i = 0; i < odds.length; i++) { r -= odds[i]; if (r < 0) { lv = i + 1; break; } }
    if (Math.random() < q.bump) lv++;
    return Math.max(1, Math.min(q.cap, lv));
  },
  // elites and Guardians are already tougher, so a level adds only half as much health to them
  bulk: (e, lv) => e.elite || e.guardian ? 1 + (SMART.hp[lv] - 1) / 2 : SMART.hp[lv],
  set(e, lv) {
    const k = Smart.bulk(e, lv) / Smart.bulk(e, e.lv || 1), had = e.lv;
    e.maxhp = Math.round(e.maxhp * k); e.hp = Math.round(e.hp * k); e.lv = lv;
    if (!had) { e.cdS = 2 + Math.random() * 3; e.cdG = 0; e.cdD = 0; e.cdW = 0; }
    if ((e.id === 'skeleton' || e.id === 'reaper') && lv >= 2 && !e.quick) { e.quick = 1; e.spd *= 1.08; }
    if (e.id === 'spider' && lv === 1 && e.st === 'dormant') e.st = 'move';
  },

  // ---------- what changes about ordinary behaviour ----------
  det: e => e.b.det + (typeof NATIVES !== 'undefined' && NATIVES[e.id] && NATIVES[e.id].sight ? NATIVES[e.id].sight(e) : 0) + (e.lv >= 2 ? { skeleton: 3, mummy: 3, zombie: 3, dragon: 2 }[e.id] || 0 : 0),
  lose: e => (e.b.lose || e.b.det * 1.8) + (e.lv >= 2 ? { skeleton: 6, mummy: 10, zombie: 10, reaper: 10 }[e.id] || 0 : 0),
  shy: e => (e.id === 'warlock' || e.id === 'serpent' || e.id === 'imp') && e.lv < 2 ? 1 : 3,   // how close a caster lets a warrior come
  idle(e) { return e.id === 'spider' && e.lv < 2 ? 'wander' : e.b.idle; },
  mode(e, mode) {
    if (e.id === 'wolf' && e.lv < 2 && mode === 'intercept') return 'chase';
    if (e.id === 'gremlin' && e.lv < 2 && mode === 'flee' && !(e.fleeT > 0)) return 'scavenge';
    if ((e.id === 'bat' || e.id === 'goblin') && e.lv >= 4 && mode === 'chase' && e.aware) return 'intercept';
    return mode;
  },
  // where a flanker makes for: behind its prey, or for a pack a different side each
  goal(e, p) {
    const x = tx(p), y = ty(p), fx = DX[p.dir] || 0, fy = DY[p.dir] || 0;
    if (e.id === 'bat' && e.lv >= 4) return [x - fx * 2, y - fy * 2];
    if ((e.id === 'wolf' || e.id === 'goblin') && e.lv >= 4) { const i = G.enemies.filter(o => o.id === e.id && o.lv && Math.abs(tx(o) - x) + Math.abs(ty(o) - y) < 12).indexOf(e) % 3; if (i === 1) return [x - fx * 2, y - fy * 2]; if (i === 2) return [x - fy * 2, y + fx * 2]; }
    return [x + fx * 2, y + fy * 2];
  },
  // a rat or a goblin on its own goes looking for its own kind before it fights
  seek(e, tg) {
    if (typeof Ecology !== 'undefined' && (e.want || e.behind)) { const d = Ecology.seek(e, tg); if (d >= 0) return d; }
    if (!(e.lv >= 4 && (e.id === 'rat' || e.id === 'goblin') && e.aware && tg && tg.man > 2)) return -1;
    const kin = G.enemies.filter(o => o !== e && o.id === e.id).map(o => [Math.abs(o.ttx - e.ttx) + Math.abs(o.tty - e.tty), o]).sort((a, b) => a[0] - b[0])[0];
    if (!kin || kin[0] <= 3 || kin[0] > 12) return -1;
    const x = e.ttx, y = e.tty, R = bfs(x, y, (a, b) => monsterCanEnter(e, a, b), 14); let c = idx(kin[1].ttx, kin[1].tty); if (R.dist[c] < 0) return -1;
    while (R.par[c] >= 0 && R.par[c] !== idx(x, y)) c = R.par[c];
    return dirOf(c % MW - x, ((c / MW) | 0) - y);
  },
  // a hunter of the weak, and a marked warrior, weigh more than the nearest one
  appeal(e, p, i) {
    if (e.id === 'reaper' && e.mark === i) return 100;
    if (e.id === 'vampire' && e.lv >= 4) return (p.hp < p.maxhp * .5 ? 8 : 0) + (G.players.some(q => q !== p && q.alive && Math.hypot(q.x - p.x, q.y - p.y) < 4 * TS) ? 0 : 3);
    return 0;
  },
  // a lurking spider settles back into the next corner it comes to
  settle(e, opts) { if (e.id === 'spider' && e.lv >= 2 && !e.aware && !e.guardian && !(opts.length === 2 && opts[0] % 2 === opts[1] % 2)) { e.st = 'dormant'; return true; } return false; },
  // behind a raised shield, coiled, fallen or turned to stone, nothing walks
  holds: e => e.guardUp > 0 || e.fortT > 0 || e.coilT > 0 || e.riseT > 0,
  // too heavy, or too dead, to be shoved about
  sturdy: e => e.lv >= 4 && (e.id === 'mummy' || e.id === 'zombie'),
  pace: e => (e.howlT > 0 ? 1.25 : 1) * (e.emb > 0 ? 1.2 : 1) * (e.hasteT > 0 ? 1.5 : 1) * (e.lv >= 4 && (e.id === 'yeti' && e.hp < e.maxhp * .5 || e.id === 'minotaur' && e.hp < e.maxhp * .3) ? 1.3 : 1),

  // ---------- the abilities ----------
  // at a tile: start a special attack if one is ready. Every one is warned of before it lands
  act(e, tg) {
    if (e.cdS > 0 || e.lv < 3) return false;
    const p = tg.p, x = e.ttx, y = e.tty, px = tx(p), py = ty(p), man = Math.abs(px - x) + Math.abs(py - y), dx = px - x, dy = py - y;
    const straight = (!dx || !dy) && man > 0 && lineClear(x, y, px, py), dir = straight ? (dx ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)) : e.dir;
    const open = (a, b) => a >= 0 && b >= 0 && a < MW && b < MH && !solidT(a, b);
    const around = (cx, cy, r) => { const L = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (open(cx + i, cy + j)) L.push([cx + i, cy + j]); return L; };
    const line = (d, n) => { const L = []; for (let i = 1; i <= n && open(x + DX[d] * i, y + DY[d] * i); i++) L.push([x + DX[d] * i, y + DY[d] * i]); return L; };
    const cheb = Math.max(Math.abs(dx), Math.abs(dy)), cross = n => [].concat(line(0, n), line(1, n), line(2, n), line(3, n));
    // forward, then angling out to each side
    const fan = (n, sides) => { const fx = DX[dir], fy = DY[dir], L = line(dir, n); for (const s of sides) for (let i = 1; i <= n; i++) { const a = x + fx * i - fy * s * i, b = y + fy * i + fx * s * i; if (!open(a, b)) break; L.push([a, b]); } return L; };
    const lined = (lo, hi) => straight && man >= lo && man <= hi, five = e.lv >= 5;
    const go = (name, tiles, warn, cd) => { if (!tiles.length) return false; e.dir = dir; e.sm = name; e.st = 'warn'; e.stT = warn; e.tele = tiles; e.cdS = cd; e.x = x * TS + 8; e.y = y * TS + 8; return true; };
    if (typeof NATIVES !== 'undefined' && NATIVES[e.id]) return !!(NATIVES[e.id].act && NATIVES[e.id].act({ e, x, y, px, py, man, cheb, dir, five, open, around, line, cross, lined, go }));
    switch (e.id) {
      case 'bat': return man <= 2 && go('screech', around(x, y, 2), .55, 7);
      case 'skeleton': return e.lv >= 5 && straight && man >= 2 && man <= 4 && go('blade', line(dir, 4), .55, 4.5);
      case 'wolf': return e.lv >= 5 && man <= 7 && G.enemies.some(o => o !== e && o.id === 'wolf' && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 6 * TS) && go('howl', [[x, y]], .8, 12);
      case 'spider':
        if (e.lv >= 5 && man <= 5 && lineClear(x, y, px, py)) return go('prison', around(px, py, 1), .9, 11);
        return straight && man >= 2 && man <= 7 && go('webshot', line(dir, 7), .55, 4.5);
      case 'warlock':
        if (e.lv >= 4 && straight && man <= 8 && (p.charge > .35 || p.sCharge > .35)) return go('counter', line(dir, 8), .25, 3);
        if (e.lv >= 5 && man <= 8) { const pool = around(px, py, 2).filter(([a, b]) => a !== px || b !== py), marks = [[px, py]]; while (marks.length < 5 && pool.length) marks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return go('storm', marks, 1.2, 9); }
        return false;
      case 'golem':
        if (e.lv >= 5 && man <= 4) return go('rupture', [].concat(line(0, 4), line(1, 4), line(2, 4), line(3, 4)), 1.2, 10);
        return straight && man >= 3 && man <= 6 && go('rock', line(dir, 6), .8, 6);
      case 'snake': return lined(2, 5) && go('spit', line(dir, 5), .5, 5);
      case 'rat': return five && !e.called && man <= 8 && go('swarm', [[x, y]], .8, 8);
      case 'scorpion': return five && man <= 3 && go('barrage', fan(3, [1, -1]), .65, 8);
      case 'serpent':
        if (e.lv >= 4 && man <= 2 && !(e.cdD > 0)) return go('submerge', [[x, y]], .5, 7);   // too close: it goes under and comes up elsewhere
        if (five && lined(5, 9)) return go('tidal', line(dir, 9), 1, 10);
        return lined(1, 4) && go('jet', line(dir, 4), .6, 6);
      case 'mummy': return five && lined(1, 4) && go('curse', line(dir, 4), .8, 9);
      case 'ghost':
        if (five && man >= 3 && man <= 8) return go('appear', around(px, py, 1), 1.1, 10);
        return e.lv >= 4 && man <= 5 && go('blink', [[x, y]], .35, 8);
      case 'vampire': return five && lined(1, 2) && go('feast', line(dir, 2), .7, 8);
      case 'reaper':
        if (five && cheb <= 2) return go('harvest', around(x, y, 1).concat(cross(4)), 1.2, 10);
        return lined(2, 6) && go('slash', line(dir, 6), .65, 5);
      case 'gremlin':
        if (five && !e.tricked && man <= 2) return go('escape', [[x, y]], .3, 9);
        return man <= 3 && go('smoke', [[x, y]], .3, 9);
      case 'goblin': return lined(2, 5) && go('dagger', line(dir, 5), .45, 5);
      case 'imp': return five && man <= 5 && go('burst', fan(3, [1, -1]).concat(line((dir + 1) % 4, 2), line((dir + 3) % 4, 2)), .9, 9);
      case 'blob': return cheb <= 2 && go('splash', around(x, y, 1), .7, 5);
      case 'yeti':
        if (five && cheb <= 2) return go('avalanche', around(x, y, 1).concat(cross(3)), 1.1, 10);
        return lined(2, 6) && go('boulder', line(dir, 6), .75, 6);
      case 'gargoyle': return lined(2, 5) && lineClear(x, y, px, py) && go('dive', [[px, py], [px - DX[dir], py - DY[dir]]], .7, 8);
      case 'troll':
        if (five && lined(2, 5)) { const L = []; for (let i = 1; i <= 5; i++) { const a = x + DX[dir] * i, b = y + DY[dir] * i, t = tileAt(a, b); if (!open(a, b) && t !== T.CRATE && t !== T.BARREL) break; L.push([a, b]); for (const s of [1, -1]) if (i > 1 && open(a - DY[dir] * s, b + DX[dir] * s)) L.push([a - DY[dir] * s, b + DX[dir] * s]); } return go('earth', L, 1, 9); }
        return cheb <= 1 && go('sweep', around(x, y, 1), .8, 5);
      case 'minotaur': return man <= 1 && go('horn', line(straight ? dir : e.dir, 1).concat([[px, py]]), .5, 5);
      case 'dragon':
        if (five && man <= 7 && !(e.cdG > 0)) { const pool = around(px, py, 2).filter(([a, b]) => a !== px || b !== py), marks = []; while (marks.length < 4 && pool.length) marks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); if (go('cataclysm', cross(6).concat(marks, [[px, py]]), 1.5, 6)) { e.cdG = 14; return true; } return false; }
        return cheb <= 1 && !lined(1, 1) && go('tail', around(x, y, 1), .7, 6);
    }
    return false;
  },
  // the warning has run out
  release(e) {
    const name = e.sm, tiles = e.tele || []; e.sm = null; e.tele = null; e.st = 'recover'; e.stT = .5; e.cdA = Math.max(e.cdA, .6);
    const shot = (kind, rng, dmg) => G.projs.push({ x: e.x, y: e.y, vx: DX[e.dir] * 115, vy: DY[e.dir] * 115, dmg, own: null, lord: e.lord, team: 'e', kind, rng: rng * TS, brk: 0 });
    const inside = p => tiles.some(([a, b]) => tx(p) === a && ty(p) === b), prey = G.players.filter(p => p.alive && !p.escaped && !p.aw && !(p.sh > 0) && !ours(p, e) && inside(p));
    const slow = (p, t) => { p.slow = Math.max(p.slow, t * (1 - (p.res || 0))); };
    floatText(e.x, e.y - 18, SHOUTS[name] || '', 2); if (name !== 'rain' && G.players.some(p => !p.ai && p.alive && Math.hypot(p.x - e.x, p.y - e.y) < 9 * TS)) Smart.note(e);
    switch (name) {
      case 'screech': for (const p of prey) slow(p, 1.4); G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .35 }); sfx('mon_bat'); return;
      case 'howl': for (const o of G.enemies) if (o.id === 'wolf' && o.lv && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 6 * TS) { o.howlT = 4; if (o.dmg0 === undefined) o.dmg0 = o.dmg; o.dmg = Math.max(o.dmg0, 2); o.aware = true; } G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .5 }); sfx('mon_wolf'); return;
      case 'webshot': for (const p of prey) { slow(p, 2.5); Smart.web(tx(p), ty(p), 5); } for (const [a, b] of tiles) G.fx.push({ k: 'spark', x: a * TS + 8, y: b * TS + 8, t: .15 }); sfx('shoot'); return;
      case 'prison': for (const [a, b] of tiles) Smart.web(a, b, 6); sfx('shoot'); return;
      case 'blade': shot('bolt', 4, 1); sfx('swing'); return;
      case 'counter': shot('bolt', 8, 1); sfx('shoot'); return;
      case 'rock': shot('ball', 6, 2); sfx('slam'); e.stT = 1; return;
      case 'storm': case 'rupture': hitTiles(e, tiles, 2); for (const [a, b] of tiles) G.fx.push({ k: 'boom', x: a * TS + 8, y: b * TS + 8, t: .35 }); G.shake = .2; sfx(name === 'storm' ? 'fire' : 'slam'); e.stT = 1.2; return;
      // two ordinary rats from the nearest hole, if the maze has room for them
      case 'swarm': {
        e.called = 1; const holes = G.W.spawners.filter(s => !s.sealed && Math.abs(s.x - e.ttx) + Math.abs(s.y - e.tty) < 10).map(s => [s.x + DX[s.dir], s.y + DY[s.dir]]);
        for (let i = 0; i < 2 && monsterThreat() < G.budget; i++) { const at = holes[i] || holes[0] || [e.ttx, e.tty], c = spawnEnemy('rat', at[0], at[1], false); if (!c) break; if (c.lv) Smart.set(c, 1); c.summoned = true; c.aware = true; c.st = 'move'; c.loot = []; }
        sfx('monster_spawn'); return;
      }
      case 'submerge': case 'blink': Smart.move(e, 3, 6); e.cdD = 6; sfx('rush'); return;
      case 'smoke': for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) Smart.patch('smoke', e.ttx + i, e.tty + j, 3.5); sfx('shoot'); return;
      case 'escape': e.tricked = 1; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) Smart.patch('smoke', e.ttx + i, e.tty + j, 3.5); Smart.move(e, 6, 10); e.hasteT = 2.5; e.fleeT = 2.5; sfx('rush'); return;
      case 'dive': case 'appear': { const p = tiles.length > 2 ? tiles[Math.floor(Math.random() * tiles.length)] : tiles[1]; if (p && monsterCanEnter(e, p[0], p[1])) Smart.place(e, p[0], p[1]); break; }
    }
    const nat = typeof NATIVES !== 'undefined' && NATIVES[e.id], own = () => { if (nat && nat.release) { e.sm2 = name; nat.release(e, tiles); e.sm2 = null; } };
    const k = STRIKES[name]; if (!k) return own();
    for (const p of G.players) {
      if (!p.alive || p.escaped || ours(p, e) || !inside(p) || !maul(e, p, k.dmg === 2 ? 2 : 1) || p.aw || !p.alive) continue;
      const r = 1 - (p.res || 0);
      if (k.poison) p.poison = Math.max(p.poison, k.poison * r); if (k.slow) slow(p, k.slow); if (k.hex) p.hex = k.hex * r;
      if (k.push && !p.stance) for (let i = 0; i < k.push; i++) { const x = tx(p) + DX[e.dir], y = ty(p) + DY[e.dir]; if (solidT(x, y) || tileAt(x, y) === T.PIT) break; p.x = x * TS + 8; p.y = y * TS + 8; }
      if (k.drink) { e.hp = Math.min(e.maxhp, e.hp + 12); floatText(e.x, e.y - 12, '+HP', 2); }
    }
    for (const [a, b] of tiles) G.fx.push({ k: name === 'spit' || name === 'dagger' || name === 'jet' ? 'spark' : 'boom', x: a * TS + 8, y: b * TS + 8, t: .3 });
    if (name === 'earth') for (const [a, b] of tiles) { const t = tileAt(a, b); if (t === T.CRATE || t === T.BARREL) breakTile(a, b, null); }
    if (name === 'cataclysm') for (const [a, b] of tiles.slice(-5)) Smart.patch('fire', a, b, 3, .6);
    if (STRIKES[name].dmg === 2) { G.shake = .2; sfx('slam'); e.stT = 1; } else sfx('swing');
    own();
    // the gargoyle's landing throws stone outward, warned in its turn
    if (name === 'dive' && e.lv >= 5) { const L = []; for (let d = 0; d < 4; d++) for (let i = 1; i <= 2; i++) for (const [a, b] of [[e.ttx + DX[d] * i, e.tty + DY[d] * i], [e.ttx + (d < 2 ? i : -i), e.tty + (d % 2 ? i : -i)]]) if (!solidT(a, b)) L.push([a, b]); if (L.length) { e.sm = 'rain'; e.st = 'warn'; e.stT = .6; e.tele = L; } }
  },
  place(e, x, y) { G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .3 }); e.ttx = x; e.tty = y; e.x = x * TS + 8; e.y = y * TS + 8; G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .35 }); },
  // to an open tile between lo and hi steps from the nearest warrior
  move(e, lo, hi) {
    const near = (x, y) => Math.min(99, ...G.players.filter(p => p.alive && !p.escaped).map(p => Math.abs(tx(p) - x) + Math.abs(ty(p) - y))), spots = [];
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const x = e.ttx + i, y = e.tty + j; if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1 || solidT(x, y) || tileAt(x, y) === T.PIT) continue; const d = near(x, y); if (d >= lo && d <= hi) spots.push([x, y]); }
    if (spots.length) { const [x, y] = spots[Math.floor(Math.random() * spots.length)]; Smart.place(e, x, y); }
  },
  // after an ordinary attack: a second sting or fireball, a step into cover, burning ground
  after(e, tiles) {
    const again = (warn, t) => { if (e.again) { e.again = 0; return false; } e.again = 1; e.st = 'warn'; e.stT = warn; e.tele = t; return true; };
    if (e.id === 'scorpion' && e.lv >= 3) again(.3, areaFor(e, 'tail', e.dir));
    if (e.id === 'imp' && e.lv >= 3 && !again(.25, areaFor(e, 'proj', e.dir)) && e.lv >= 4) e.fleeT = 1;
    if (e.id === 'dragon' && e.lv >= 4 && tiles) for (const [a, b] of tiles) if (Math.random() < .5) Smart.patch('fire', a, b, 3, .5);
  },
  // a charge has ended: a master minotaur turns and charges once more
  charged(e) { if (e.id !== 'minotaur' || e.lv < 5) return; if (e.again) { e.again = 0; return; } e.again = 1; e.cdA = 0; e.after = .35; },
  patch(k, x, y, t, wait) {
    if (solidT(x, y) || !G.webs) return; const old = G.webs.find(w => w.x === x && w.y === y && w.k === k); if (old) { old.t = Math.max(old.t, t); return; }
    G.webs.push({ k, x, y, t, wait: wait || 0 }); if (G.webs.length > 48) G.webs.shift();
  },
  web(x, y, t) { Smart.patch('web', x, y, t); },
  // a bite or blow that landed
  bit(e, p) {
    if (p.aw || !p.alive) return;
    if (typeof Ecology !== 'undefined') Ecology.bit(e, p);
    const r = 1 - (p.res || 0);
    if (typeof NATIVES !== 'undefined' && NATIVES[e.id] && NATIVES[e.id].bit) NATIVES[e.id].bit(e, p);
    if (e.id === 'bat' && e.lv >= 2) {
      if (e.lv >= 5 && !(e.cdD > 0) && !G.enemies.some(o => o.suck && o.suck.p === p.id)) { e.suck = { p: p.id, t: 3 }; e.cdD = 8; floatText(e.x, e.y - 18, 'BLOODSUCKER', 2); }
      else e.fleeT = 1.1;
    }
    if (e.id === 'wolf' && e.lv >= 3) p.slow = Math.max(p.slow, 1.5 * r);
    if (e.id === 'snake') { if (e.lv >= 4) e.fleeT = 1.2; if (e.lv >= 5) { p.poison = Math.max(p.poison, 5 * r); p.vnm = 6 * r; floatText(p.x, p.y - 22, 'KING VENOM', 2); } }
    if (e.id === 'rat' && e.lv >= 3) p.guardT = Math.max(p.guardT || 0, 2.5);
    if (e.id === 'mummy' && e.lv >= 3) p.slow = Math.max(p.slow, 2 * r);
    if (e.id === 'zombie' && e.lv >= 3) p.poison = Math.max(p.poison, 3 * r);
    if (e.id === 'ghost' && e.lv >= 3) p.hex = 3 * r;
  },
  // every frame a monster is awake: its timers, the drain, the raised shield, the trail it leaves
  tick(e, dt) {
    e.cdS -= dt; e.cdG -= dt; e.cdD -= dt; e.cdW -= dt;
    if (e.emb > 0) { e.emb -= dt; e.cdS -= dt * .35; e.cdA -= dt * .35; }   // bold: quicker feet, quicker to strike again
    for (const k of ['guardUp', 'fortT', 'coilT', 'riseT', 'mistT', 'hasteT', 'wardT', 'aegisT']) if (e[k] > 0) e[k] -= dt;
    if (e.howlT > 0) { e.howlT -= dt; if (e.howlT <= 0 && e.dmg0 !== undefined) e.dmg = e.dmg0; }
    if (e.mend > 0) { e.mend -= dt; e.hp = Math.min(e.maxhp, e.hp + 3 * dt); }
    if (e.suck) {
      const s = e.suck, p = G.players[s.p]; s.t -= dt;
      if (s.t <= 0 || !p || !p.alive || p.escaped || p.aw || Math.abs(tx(p) - tx(e)) + Math.abs(ty(p) - ty(e)) >= 3 || !lineClear(tx(e), ty(e), tx(p), ty(p))) e.suck = null;
      else { p.mana = Math.max(0, p.mana - 4 * dt); e.hp = Math.min(e.maxhp, e.hp + 2 * dt); if (Math.floor(s.t * 5) !== Math.floor((s.t + dt) * 5)) G.fx.push({ k: 'spark', x: (p.x + e.x) / 2, y: (p.y + e.y) / 2, t: .15 }); }
    }
    if (typeof NATIVES !== 'undefined' && NATIVES[e.id] && NATIVES[e.id].tick) NATIVES[e.id].tick(e);
    const within = n => G.players.find(p => p.alive && !p.escaped && !p.aw && !ours(p, e) && Math.abs(tx(p) - e.ttx) + Math.abs(ty(p) - e.tty) <= n);
    // the shield goes up when somebody in line is winding up a blow
    if (e.id === 'skeleton' && e.lv >= 3 && e.st === 'move' && !(e.cdG > 0)) {
      const p = G.players.find(p => p.alive && !p.escaped && (p.charge > 0 || p.holdT > .25) && (tx(p) === e.ttx || ty(p) === e.tty) && Math.abs(tx(p) - e.ttx) + Math.abs(ty(p) - e.tty) <= 5 && lineClear(e.ttx, e.tty, tx(p), ty(p)));
      if (p) { e.dir = dirTo(e.ttx, e.tty, tx(p), ty(p)); e.guardUp = 1.1; e.cdG = 4; }
    }
    if (e.id === 'snake' && e.lv >= 2 && e.st === 'move' && !(e.cdW > 0)) { const p = within(3); if (p) { e.coilT = .7; e.cdW = 6; e.dir = dirOf(p.x - e.x, p.y - e.y); sfx(voiceOf(e)); } }
    // a scorpion keeps its claws toward whoever is near
    if (e.id === 'scorpion' && e.lv >= 2 && e.st === 'move' && !(e.cdG > 0)) { const p = within(3); if (p) { e.dir = dirOf(p.x - e.x, p.y - e.y); e.cdG = .6; } }
    if (e.id === 'spider' && e.lv >= 4 && e.aware && e.st === 'move' && !(e.cdW > 0)) { e.cdW = 4; Smart.web(e.ttx, e.tty, 8); }
    if (e.id === 'blob' && e.lv >= 2 && !(e.cdW > 0)) { e.cdW = 1; Smart.patch('goo', e.ttx, e.tty, 3); }
    if (e.id === 'reaper' && e.lv >= 4) { const m = G.players[e.mark]; if (m && (!m.alive || m.escaped)) e.mark = undefined; if (e.mark === undefined && e.aware) { const p = within(12); if (p) { e.mark = G.players.indexOf(p); floatText(p.x, p.y - 22, 'MARKED', 2); } } }
    // halfway through a breath a dragon turns after a warrior who has moved
    if (e.id === 'dragon' && e.lv >= 2 && e.st === 'warn' && !e.sm && e.stT < .6 && !e.turned) { e.turned = 1; const p = within(6); if (p && (tx(p) === e.ttx || ty(p) === e.tty)) { const d = dirOf(p.x - e.x, p.y - e.y); if (d !== e.dir) { e.dir = d; e.tele = areaFor(e, 'breath', d); e.stT = .65; } } }
    if (e.st !== 'warn') e.turned = 0;
  },
  // what of a blow gets through
  soak(e, dmg, sx, sy, kind, owner) {
    const front = sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) > 0;
    if (e.wardT > 0 || e.mistT > 0) return 0;
    if (e.riseT > 0) return Smart.ends(kind, owner) ? Math.max(dmg, Math.ceil(e.hp)) : 0;
    if (e.guardUp > 0 && kind !== 'heavy' && kind !== 'blast' && front) return 0;
    if (e.id === 'golem' && e.lv >= 2 && (kind === 'arrow' || kind === 'bolt')) dmg = Math.max(0, dmg - 6);
    if (e.id === 'scorpion' && e.lv >= 4 && front && kind !== 'heavy') dmg = Math.max(1, dmg - 6);
    if (e.id === 'yeti' && e.lv >= 2 && Math.abs(e.ttx - e.home.x) + Math.abs(e.tty - e.home.y) <= 5) dmg = Math.ceil(dmg * .8);
    if (typeof NATIVES !== 'undefined' && NATIVES[e.id] && NATIVES[e.id].soak) dmg = NATIVES[e.id].soak(e, dmg, kind, sx, sy);
    if (e.fortT > 0 && kind !== 'heavy') dmg = Math.ceil(dmg / 2);
    if (e.aegisT > 0) dmg = Math.ceil(dmg * .6);
    return dmg;
  },
  // fire, or a holy hand, puts the undead down for good
  ends: (kind, owner) => kind === 'fire' || !!(owner && owner.cl && owner.cl.undead),
  rises(e, kind, owner) {
    if (e.id !== 'zombie' || e.lv < 5 || e.rose || Smart.ends(kind, owner)) return false;
    e.rose = 1; e.hp = Math.ceil(e.maxhp * .25); e.riseT = 2; e.st = 'move'; e.tele = null; floatText(e.x, e.y - 18, 'IT WILL RISE', 2); sfx('mon_default'); return true;
  },
  // what a monster leaves behind when it falls
  dying(e) {
    if (typeof Ecology !== 'undefined') Ecology.dying(e);
    if (e.id !== 'blob' || e.split) return;
    if (e.lv >= 5) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) Smart.patch('acid', e.ttx + i, e.tty + j, 3.5, .8);
    if (e.lv >= 4) for (let n = 0; n < 2; n++) { const c = spawnEnemy('blob', e.ttx, e.tty, false); if (!c) break; if (c.lv) Smart.set(c, 1); c.split = 1; c.summoned = true; c.loot = []; c.hp = c.maxhp = Math.max(1, Math.round(c.maxhp / 2)); c.pts = Math.round(c.pts / 2); c.wardT = .5; }
  },
  // it has been hurt and lives
  struck(e, sx, sy) {
    const lone = () => !G.enemies.some(o => o !== e && o.id === e.id && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 6 * TS), flee = (at, t) => { if (!e.fled && e.hp < e.maxhp * at) { e.fled = 1; e.fleeT = t; return true; } return false; };
    if (typeof NATIVES !== 'undefined' && NATIVES[e.id] && NATIVES[e.id].struck) NATIVES[e.id].struck(e);
    if (e.id === 'warlock' && e.lv >= 3 && !(e.cdG > 0)) { e.shield = 1.5; e.shT = 1.5; e.cdG = 9; }
    if (e.id === 'golem' && e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 3; e.cdG = 12; floatText(e.x, e.y - 18, 'FORTIFY', 2); }
    if (e.id === 'gargoyle' && e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 3; e.mend = 3; e.cdG = 14; e.sm = null; e.tele = null; e.st = 'move'; floatText(e.x, e.y - 18, 'STONE FORM', 2); }
    if (e.id === 'vampire' && e.lv >= 3 && !(e.cdG > 0)) { e.mistT = 1.2; e.hasteT = 1.2; e.cdG = 8; floatText(e.x, e.y - 18, 'CRIMSON MIST', 2); }
    if (e.id === 'wolf' && e.lv >= 2 && lone()) flee(.4, 2.5);
    if (e.id === 'rat' && e.lv >= 2) flee(1, 2);
    if (e.id === 'goblin' && e.lv >= 2 && flee(.5, 2) && e.lv >= 5) { Smart.patch('trap', e.ttx, e.tty, 8, .5); e.fleeT = 1.2; e.cdS = 1.3; floatText(e.x, e.y - 18, 'AMBUSH', 2); }
    if (e.id === 'troll' && e.lv >= 4 && e.hp < e.maxhp * .35 && !(e.cdG > 0)) { e.fleeT = 4; e.mend = 4; e.cdG = 16; }
    if (e.id === 'scorpion' && e.lv >= 2 && sx !== undefined && e.st === 'move') e.dir = dirOf(sx - e.x, sy - e.y);
    // step out of the line and come straight back
    if (e.id === 'skeleton' && e.lv >= 4 && !(e.cdD > 0) && e.st === 'move' && Math.hypot(e.ttx * TS + 8 - e.x, e.tty * TS + 8 - e.y) < 2) {
      const side = [(e.dir + 1) % 4, (e.dir + 3) % 4].find(d => monsterCanEnter(e, e.ttx + DX[d], e.tty + DY[d]));
      if (side !== undefined) { e.ttx += DX[side]; e.tty += DY[side]; e.cdD = 3; e.cdA = Math.min(e.cdA, .2); }
    }
  },
  // what lies on the floor: webs and ooze slow, fire and acid burn, a trap snaps once. A swing clears a web
  world(dt) {
    if (!G.webs || !G.webs.length) return;
    for (const w of G.webs) { if (w.wait > 0) w.wait -= dt; else w.t -= dt; }
    for (const p of G.players) {
      if (!p.alive || p.escaped) continue; const x = tx(p), y = ty(p);
      for (const w of G.webs) {
        const on = w.x === x && w.y === y;
        if ((w.k === 'web' || w.k === 'goo') && p.atkT > 0 && (on || w.x === x + DX[p.dir] && w.y === y + DY[p.dir])) { w.t = 0; G.fx.push({ k: 'dust', x: w.x * TS + 8, y: w.y * TS + 8, t: .25 }); continue; }
        if (!on || w.wait > 0 || w.t <= 0 || p.aw || p.sh > 0) continue;
        if (w.k === 'web' || w.k === 'goo') p.slow = Math.max(p.slow, .12);
        else if (w.k === 'gas') p.poison = Math.max(p.poison, 2 * (1 - (p.res || 0)));
        else if (w.k === 'fire' || w.k === 'acid') hurt(p, 8, p.x, p.y, null, 'fire', 0, { hp: true });
        else if (w.k === 'trap' && hurt(p, 12, p.x, p.y, null, 'spike', 0, { hp: true })) w.t = 0;
      }
    }
    G.webs = G.webs.filter(w => w.t > 0);
  },

  // ---------- the Bestiary ----------
  // a warrior has seen this monster at work, or put it down: its level is written in the Bestiary. Real play only
  note(e, felled) {
    if (G.auto || G.tv || G.lab || typeof SaveManager === 'undefined' || !SaveManager.data || typeof LAN !== 'undefined' && LAN.view || !G.players.some(p => !p.ai)) return;
    const all = SaveManager.data.meta.bestiary, name = BEST[e.id].name, rec = all[name] || (all[name] = { seen: 1, kills: 0 }), had = rec.lv || 0, was = Smart.top(rec);
    rec.lv = had | 1 << (e.lv - 1); if (felled && !G.quest) rec.kills++;   // the old quest counts its own
    if (rec.lv === had) return;
    if (e.lv > was && e.lv > 1) announce('BESTIARY: ' + name + ' LV' + e.lv + ' - ' + SMART.who[e.id].moves[e.lv - 1], 2.5);
    SaveManager.save();
  },
  top: rec => rec && rec.lv ? 32 - Math.clz32(rec.lv) : 0,

  // ---------- how a level shows ----------
  drawWebs(pal) {
    for (const w of G.webs || []) {
      if ((w.t < 1 || w.wait > 0) && Math.floor(G.time * 10) % 2) continue; const x = w.x * TS, y = w.y * TS;
      if (w.k === 'web') { for (let i = 1; i < 15; i += 2) { rectF(pal[1], x + i, y + i, 1, 1); rectF(pal[1], x + 15 - i, y + i, 1, 1); } rectF(pal[1], x + 2, y + 8, 12, 1); rectF(pal[1], x + 8, y + 2, 1, 12); }
      else if (w.k === 'goo') for (const [a, b] of [[3, 9], [7, 12], [10, 8], [6, 5]]) rectF(pal[1], x + a, y + b, 3, 2);
      else if (w.k === 'acid') for (let i = 0; i < 5; i++) { const a = 2 + (i * 5) % 11, b = 3 + (i * 7 + Math.floor(G.time * 6)) % 10; rectF(pal[2], x + a, y + b, 2, 2); rectF(pal[1], x + a - 1, y + b + 2, 4, 1); }
      else if (w.k === 'fire') for (let i = 0; i < 3; i++) { const h = 3 + (i + Math.floor(G.time * 9)) % 3 * 2; rectF(pal[1], x + 2 + i * 4, y + 14 - h, 3, h); rectF(pal[2], x + 3 + i * 4, y + 14 - h + 2, 1, h - 2); }
      else if (w.k === 'trap') for (let i = 2; i < 13; i += 3) { rectF(pal[2], x + i, y + 10, 1, 4); rectF(pal[1], x + 2, y + 13, 12, 1); }
      else if (w.k === 'gas') for (let i = 0; i < 6; i++) rectF(pal[i % 2 + 1], x + 1 + (i * 5) % 13, y + 1 + (i * 7 + Math.floor(G.time * 3)) % 13, 2, 2);
      else if (w.k === 'smoke') for (let j = 1; j < 16; j += 3) for (let i = 1 + (j % 2) * 2; i < 16; i += 4) rectF(pal[1], x + i + Math.floor(G.time * 4 + j) % 2, y + j, 2, 2);
    }
  },
  mark(e, X, Y, sz, pal) {
    if (e.lv === 3) rectF(pal[2], e.x - 1, Y + sz - 1, 3, 2);
    if (e.lv >= 4) for (const a of [X, X + sz - 2]) { rectF(pal[2], a, Y + 1, 2, 3); rectF(pal[1], a, Y + 4, 2, 2); }
    if (e.lv >= 5) for (let i = 0; i < 3; i++) { const a = G.time * 3 + i * 2.1; rectF(pal[i % 2 + 1], e.x + Math.cos(a) * (sz / 2 + 2) - 1, e.y + Math.sin(a) * (sz / 2 + 1) - 1, 2, 2); }
    if (e.guardUp > 0) { const d = e.dir, w = d % 2 ? 3 : 10, h = d % 2 ? 10 : 3, a = e.x + DX[d] * 8 - w / 2, b = e.y + DY[d] * 8 - h / 2; rectF(pal[0], a - 1, b - 1, w + 2, h + 2); rectF(pal[2], a, b, w, h); }
    if (e.fortT > 0 && Math.floor(G.time * 8) % 2) { rectF(pal[2], X, Y, sz, 1); rectF(pal[2], X, Y + sz - 1, sz, 1); rectF(pal[2], X, Y, 1, sz); rectF(pal[2], X + sz - 1, Y, 1, sz); }
    if (e.coilT > 0) { rectF(pal[2], e.x - 6, Y + sz - 2, 12, 2); rectF(pal[2], e.x - 1, Y - 4, 2, 3); }
    if (e.riseT > 0 && Math.floor(G.time * 10) % 2) for (let i = 0; i < sz; i += 2) { rectF(pal[2], X + i, Y + i, 2, 2); rectF(pal[2], X + sz - 2 - i, Y + i, 2, 2); }
    if (e.aegisT > 0) for (let i = 0; i < 4; i++) { const a = G.time * 4 + i * 1.57; rectF(pal[2], e.x + Math.cos(a) * 9 - 1, e.y + Math.sin(a) * 9 - 1, 3, 1); }
    if (e.mistT > 0) for (let i = 0; i < 6; i++) rectF(pal[i % 2 + 1], e.x + Math.cos(G.time * 8 + i) * 8, e.y + Math.sin(G.time * 6 + i * 2) * 8, 2, 2);
    const m = e.mark !== undefined && G.players[e.mark]; if (m && m.alive) { const b = m.y - 18 + Math.round(Math.sin(G.time * 6)); rectF(pal[2], m.x - 1, b - 3, 2, 6); rectF(pal[2], m.x - 3, b - 1, 6, 2); }
    if (e.howlT > 0) { rectF(pal[2], e.x - 4, Y - 3, 2, 2); rectF(pal[2], e.x + 2, Y - 3, 2, 2); }
    if (typeof DISP !== 'undefined' && DISP.mlv && e.lv) T2(String(e.lv), X + sz, Y + sz - 7, 2, 1, pal, 'c');
  }
};
