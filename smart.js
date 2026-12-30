'use strict';
// ===== Smart Monsters: levels, temperaments, and what a monster learns as it grows =====
// A monster's level is apart from its species: a level 5 bat is still a bat, only a cleverer one. e.lv is set only here, so a
// monster without one (bosses, rare and Mystic monsters, armies, portals) behaves exactly as it always has.
const SMART = {
  hp: [1, 1, 1.2, 1.45, 1.75, 2.1], cost: [1, 1, 1, 1.25, 1.5, 2], drop: [1, 1, 1.1, 1.3, 1.6, 2],
  odds: [[65, 28, 7, 0, 0], [35, 35, 22, 8, 0], [15, 25, 32, 22, 6]],   // levels 1 to 5 on Easy, Medium and Hard
  cap: [2, 3, 4, 4, 5, 5],   // the highest level on each stage of a road
  // the pilot six. who: temperament. moves: what each level adds
  who: {
    bat: { mood: 'OPPORTUNISTIC', moves: ['ERRATIC BITE', 'BITE AND RUN', 'SONIC SCREECH', 'FLANKING', 'BLOODSUCKER'] },
    skeleton: { mood: 'TACTICAL', moves: ['SWORD', 'KEEN PURSUIT', 'SHIELD GUARD', 'SIDESTEP', 'BONE BLADE'] },
    wolf: { mood: 'PACK HUNTER', moves: ['CHASE', 'INTERCEPT', 'HAMSTRING', 'PACK FLANK', 'ALPHA HOWL'] },
    spider: { mood: 'AMBUSHER', moves: ['SLOWING BITE', 'CORNER AMBUSH', 'WEB SHOT', 'WEB TRAPS', 'WEB PRISON'] },
    warlock: { mood: 'DEFENSIVE CASTER', moves: ['MAGIC BOLT', 'KEEPS AWAY', 'ARCANE BARRIER', 'COUNTERSPELL', 'ARCANE STORM'] },
    golem: { mood: 'TERRITORIAL', moves: ['GROUND SLAM', 'STONE HIDE', 'ROCK THROW', 'FORTIFY', 'SEISMIC RUPTURE'] }
  }
};
const Smart = {
  // the match is laid out: give everybody in it a level, and every later arrival one of its own
  start() { if (G.adv || G.lab || G.bossFight) return; G.smart = true; G.webs = []; for (const e of G.enemies) Smart.born(e); },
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
    if (e.id === 'skeleton' && lv >= 2 && !e.quick) { e.quick = 1; e.spd *= 1.08; }
    if (e.id === 'spider' && lv === 1 && e.st === 'dormant') e.st = 'move';
  },

  // ---------- what changes about ordinary behaviour ----------
  det: e => e.b.det + (e.id === 'skeleton' && e.lv >= 2 ? 3 : 0),
  lose: e => (e.b.lose || e.b.det * 1.8) + (e.id === 'skeleton' && e.lv >= 2 ? 6 : 0),
  shy: e => e.id === 'warlock' && e.lv < 2 ? 1 : 3,   // how close a caster lets a warrior come
  idle(e) { return e.id === 'spider' && e.lv < 2 ? 'wander' : e.b.idle; },
  mode(e, mode) {
    if (e.id === 'wolf' && e.lv < 2 && mode === 'intercept') return 'chase';
    if (e.id === 'bat' && e.lv >= 4 && mode === 'chase' && e.aware) return 'intercept';
    return mode;
  },
  // where a flanker makes for: behind its prey, or for a pack a different side each
  goal(e, p) {
    const x = tx(p), y = ty(p), fx = DX[p.dir] || 0, fy = DY[p.dir] || 0;
    if (e.id === 'bat' && e.lv >= 4) return [x - fx * 2, y - fy * 2];
    if (e.id === 'wolf' && e.lv >= 4) { const i = G.enemies.filter(o => o.id === 'wolf' && o.lv && Math.abs(tx(o) - x) + Math.abs(ty(o) - y) < 12).indexOf(e) % 3; if (i === 1) return [x - fx * 2, y - fy * 2]; if (i === 2) return [x - fy * 2, y + fx * 2]; }
    return [x + fx * 2, y + fy * 2];
  },
  // a lurking spider settles back into the next corner it comes to
  settle(e, opts) { if (e.id === 'spider' && e.lv >= 2 && !e.aware && !e.guardian && !(opts.length === 2 && opts[0] % 2 === opts[1] % 2)) { e.st = 'dormant'; return true; } return false; },
  // behind a raised shield, or turned to solid stone, nothing walks
  holds: e => e.guardUp > 0 || e.fortT > 0,
  pace: e => e.howlT > 0 ? 1.25 : 1,

  // ---------- the abilities ----------
  // at a tile: start a special attack if one is ready. Every one is warned of before it lands
  act(e, tg) {
    if (e.cdS > 0 || e.lv < 3) return false;
    const p = tg.p, x = e.ttx, y = e.tty, px = tx(p), py = ty(p), man = Math.abs(px - x) + Math.abs(py - y), dx = px - x, dy = py - y;
    const straight = (!dx || !dy) && man > 0 && lineClear(x, y, px, py), dir = straight ? (dx ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)) : e.dir;
    const open = (a, b) => a >= 0 && b >= 0 && a < MW && b < MH && !solidT(a, b);
    const around = (cx, cy, r) => { const L = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (open(cx + i, cy + j)) L.push([cx + i, cy + j]); return L; };
    const line = (d, n) => { const L = []; for (let i = 1; i <= n && open(x + DX[d] * i, y + DY[d] * i); i++) L.push([x + DX[d] * i, y + DY[d] * i]); return L; };
    const go = (name, tiles, warn, cd) => { if (!tiles.length) return false; e.dir = dir; e.sm = name; e.st = 'warn'; e.stT = warn; e.tele = tiles; e.cdS = cd; e.x = x * TS + 8; e.y = y * TS + 8; return true; };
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
    }
    return false;
  },
  // the warning has run out
  release(e) {
    const name = e.sm, tiles = e.tele || []; e.sm = null; e.tele = null; e.st = 'recover'; e.stT = .5; e.cdA = Math.max(e.cdA, .6);
    const shot = (kind, rng, dmg) => G.projs.push({ x: e.x, y: e.y, vx: DX[e.dir] * 115, vy: DY[e.dir] * 115, dmg, own: null, lord: e.lord, team: 'e', kind, rng: rng * TS, brk: 0 });
    const inside = p => tiles.some(([a, b]) => tx(p) === a && ty(p) === b), prey = G.players.filter(p => p.alive && !p.escaped && !p.aw && !(p.sh > 0) && !ours(p, e) && inside(p));
    const slow = (p, t) => { p.slow = Math.max(p.slow, t * (1 - (p.res || 0))); };
    floatText(e.x, e.y - 18, { screech: 'SONIC SCREECH', blade: 'BONE BLADE', howl: 'ALPHA HOWL', prison: 'WEB PRISON', webshot: 'WEB SHOT', counter: 'COUNTERSPELL', storm: 'ARCANE STORM', rupture: 'SEISMIC RUPTURE', rock: 'ROCK THROW' }[name] || '', 2);
    switch (name) {
      case 'screech': for (const p of prey) slow(p, 1.4); G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .35 }); sfx('mon_bat'); break;
      case 'howl': for (const o of G.enemies) if (o.id === 'wolf' && o.lv && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 6 * TS) { o.howlT = 4; if (o.dmg0 === undefined) o.dmg0 = o.dmg; o.dmg = Math.max(o.dmg0, 2); o.aware = true; } G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .5 }); sfx('mon_wolf'); break;
      case 'webshot': for (const p of prey) { slow(p, 2.5); Smart.web(tx(p), ty(p), 5); } for (const [a, b] of tiles) G.fx.push({ k: 'spark', x: a * TS + 8, y: b * TS + 8, t: .15 }); sfx('shoot'); break;
      case 'prison': for (const [a, b] of tiles) Smart.web(a, b, 6); sfx('shoot'); break;
      case 'blade': shot('bolt', 4, 1); sfx('swing'); break;
      case 'counter': shot('bolt', 8, 1); sfx('shoot'); break;
      case 'rock': shot('ball', 6, 2); sfx('slam'); e.stT = 1; break;
      case 'storm': case 'rupture': hitTiles(e, tiles, 2); for (const [a, b] of tiles) G.fx.push({ k: 'boom', x: a * TS + 8, y: b * TS + 8, t: .35 }); G.shake = .2; sfx(name === 'storm' ? 'fire' : 'slam'); e.stT = 1.2; break;
    }
  },
  web(x, y, t) {
    if (solidT(x, y) || !G.webs) return; const old = G.webs.find(w => w.x === x && w.y === y); if (old) { old.t = Math.max(old.t, t); return; }
    G.webs.push({ x, y, t }); if (G.webs.length > 30) G.webs.shift();
  },
  // a bite that landed
  bit(e, p) {
    if (p.aw || !p.alive) return;
    if (e.id === 'bat' && e.lv >= 2) {
      if (e.lv >= 5 && !(e.cdD > 0) && !G.enemies.some(o => o.suck && o.suck.p === p.id)) { e.suck = { p: p.id, t: 3 }; e.cdD = 8; floatText(e.x, e.y - 18, 'BLOODSUCKER', 2); }
      else e.fleeT = 1.1;
    }
    if (e.id === 'wolf' && e.lv >= 3) p.slow = Math.max(p.slow, 1.5 * (1 - (p.res || 0)));
  },
  // every frame a monster is awake: its timers, the drain, the raised shield, the webs it leaves
  tick(e, dt) {
    e.cdS -= dt; e.cdG -= dt; e.cdD -= dt; e.cdW -= dt;
    if (e.guardUp > 0) e.guardUp -= dt; if (e.fortT > 0) e.fortT -= dt;
    if (e.howlT > 0) { e.howlT -= dt; if (e.howlT <= 0 && e.dmg0 !== undefined) e.dmg = e.dmg0; }
    if (e.suck) {
      const s = e.suck, p = G.players[s.p]; s.t -= dt;
      if (s.t <= 0 || !p || !p.alive || p.escaped || p.aw || Math.abs(tx(p) - tx(e)) + Math.abs(ty(p) - ty(e)) >= 3 || !lineClear(tx(e), ty(e), tx(p), ty(p))) e.suck = null;
      else { p.mana = Math.max(0, p.mana - 4 * dt); e.hp = Math.min(e.maxhp, e.hp + 2 * dt); if (Math.floor(s.t * 5) !== Math.floor((s.t + dt) * 5)) G.fx.push({ k: 'spark', x: (p.x + e.x) / 2, y: (p.y + e.y) / 2, t: .15 }); }
    }
    // the shield goes up when somebody in line is winding up a blow
    if (e.id === 'skeleton' && e.lv >= 3 && e.st === 'move' && !(e.cdG > 0)) {
      const p = G.players.find(p => p.alive && !p.escaped && (p.charge > 0 || p.holdT > .25) && (tx(p) === e.ttx || ty(p) === e.tty) && Math.abs(tx(p) - e.ttx) + Math.abs(ty(p) - e.tty) <= 5 && lineClear(e.ttx, e.tty, tx(p), ty(p)));
      if (p) { e.dir = dirTo(e.ttx, e.tty, tx(p), ty(p)); e.guardUp = 1.1; e.cdG = 4; }
    }
    if (e.id === 'spider' && e.lv >= 4 && e.aware && e.st === 'move' && !(e.cdW > 0)) { e.cdW = 4; Smart.web(e.ttx, e.tty, 8); }
  },
  // what of a blow gets through
  soak(e, dmg, sx, sy, kind) {
    if (e.guardUp > 0 && kind !== 'heavy' && kind !== 'blast' && sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) > 0) return 0;
    if (e.id === 'golem' && e.lv >= 2 && (kind === 'arrow' || kind === 'bolt')) dmg = Math.max(0, dmg - 6);
    if (e.fortT > 0 && kind !== 'heavy') dmg = Math.ceil(dmg / 2);
    return dmg;
  },
  // it has been hurt and lives
  struck(e) {
    if (e.id === 'warlock' && e.lv >= 3 && !(e.cdG > 0)) { e.shield = 1.5; e.shT = 1.5; e.cdG = 9; }
    if (e.id === 'golem' && e.lv >= 4 && e.hp < e.maxhp / 2 && !(e.cdG > 0)) { e.fortT = 3; e.cdG = 12; floatText(e.x, e.y - 18, 'FORTIFY', 2); }
    if (e.id === 'wolf' && e.lv >= 2 && !e.fled && e.hp < e.maxhp * .4 && !G.enemies.some(o => o !== e && o.id === 'wolf' && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 6 * TS)) { e.fled = 1; e.fleeT = 2.5; }
    // step out of the line and come straight back
    if (e.id === 'skeleton' && e.lv >= 4 && !(e.cdD > 0) && e.st === 'move' && Math.hypot(e.ttx * TS + 8 - e.x, e.tty * TS + 8 - e.y) < 2) {
      const side = [(e.dir + 1) % 4, (e.dir + 3) % 4].find(d => monsterCanEnter(e, e.ttx + DX[d], e.tty + DY[d]));
      if (side !== undefined) { e.ttx += DX[side]; e.tty += DY[side]; e.cdD = 3; e.cdA = Math.min(e.cdA, .2); }
    }
  },
  // webs on the floor: they slow whoever stands in them, and a warrior's swing clears them
  world(dt) {
    if (!G.webs || !G.webs.length) return;
    for (const w of G.webs) w.t -= dt;
    for (const p of G.players) {
      if (!p.alive || p.escaped) continue; const x = tx(p), y = ty(p);
      for (const w of G.webs) {
        if (p.atkT > 0 && (w.x === x && w.y === y || w.x === x + DX[p.dir] && w.y === y + DY[p.dir])) { w.t = 0; G.fx.push({ k: 'dust', x: w.x * TS + 8, y: w.y * TS + 8, t: .25 }); }
        else if (w.x === x && w.y === y && !p.aw && !(p.sh > 0)) p.slow = Math.max(p.slow, .12);
      }
    }
    G.webs = G.webs.filter(w => w.t > 0);
  },

  // ---------- how a level shows ----------
  drawWebs(pal) {
    for (const w of G.webs || []) {
      if (w.t < 1 && Math.floor(G.time * 10) % 2) continue; const x = w.x * TS, y = w.y * TS;
      for (let i = 1; i < 15; i += 2) { rectF(pal[1], x + i, y + i, 1, 1); rectF(pal[1], x + 15 - i, y + i, 1, 1); }
      rectF(pal[1], x + 2, y + 8, 12, 1); rectF(pal[1], x + 8, y + 2, 1, 12);
    }
  },
  mark(e, X, Y, sz, pal) {
    if (e.lv === 3) rectF(pal[2], e.x - 1, Y + sz - 1, 3, 2);
    if (e.lv >= 4) for (const a of [X, X + sz - 2]) { rectF(pal[2], a, Y + 1, 2, 3); rectF(pal[1], a, Y + 4, 2, 2); }
    if (e.lv >= 5) for (let i = 0; i < 3; i++) { const a = G.time * 3 + i * 2.1; rectF(pal[i % 2 + 1], e.x + Math.cos(a) * (sz / 2 + 2) - 1, e.y + Math.sin(a) * (sz / 2 + 1) - 1, 2, 2); }
    if (e.guardUp > 0) { const d = e.dir, w = d % 2 ? 3 : 10, h = d % 2 ? 10 : 3, a = e.x + DX[d] * 8 - w / 2, b = e.y + DY[d] * 8 - h / 2; rectF(pal[0], a - 1, b - 1, w + 2, h + 2); rectF(pal[2], a, b, w, h); }
    if (e.fortT > 0 && Math.floor(G.time * 8) % 2) { rectF(pal[2], X, Y, sz, 1); rectF(pal[2], X, Y + sz - 1, sz, 1); rectF(pal[2], X, Y, 1, sz); rectF(pal[2], X + sz - 1, Y, 1, sz); }
    if (e.howlT > 0) { rectF(pal[2], e.x - 4, Y - 3, 2, 2); rectF(pal[2], e.x + 2, Y - 3, 2, 2); }
    if (typeof DISP !== 'undefined' && DISP.mlv && e.lv) T2(String(e.lv), X + sz, Y + sz - 7, 2, 1, pal, 'c');
  }
};
