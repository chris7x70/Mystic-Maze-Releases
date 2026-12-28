'use strict';
// ===== Maximum Enhancement =====
// At the top Power Rune rank a warrior may hold past the ordinary charge and let loose the weapon's greatest attack, for mana.
// One attack for each of the sixteen warriors and one for each of the eighteen found weapons. Each is a short list of beats built
// from the same stage as the Ultimates, and, like them, draws on one damage allowance for each target however many beats strike it.
// The warrior is not protected while it plays out, and the room is never darkened: that belongs to Awakening.
const MAXI = {
  extra: .5,                 // seconds of holding beyond the ordinary charge
  taps: 7, low: 100, high: 210, rival: 55,   // the allowance: so many taps of that weapon against monsters, never past `rival` on a warrior
  runeMana: 15
};
// beats: [op, time, ...]. share = part of the allowance one beat may take
const MAX_WARRIOR = [
  { n: "KING'S EXECUTION", mp: 25, c: 0, beats: [['front', .15, 3, .6, { kb: 2, up: 'sword' }], ['line', .4, 6, 'light', .6, { kb: 1 }], ['ring', .65, 1, .3]] },
  { n: 'ARROWSTORM', mp: 25, c: 1, beats: [['fan', .1, 'arrow', 7, .45], ['pound', .35, 6, 'arrow', .4], ['fan', .75, 'arrow', 5, .35]] },
  { n: 'THUNDER CATACLYSM', mp: 35, c: 2, beats: [['ring', .2, 2, .4, { st: { stun: .4 }, conduct: 1 }], ['cross', .45, 4, 'bolt', .5, { conduct: 1 }], ['cross', .85, 7, 'bolt', .35, { conduct: 1 }]] },
  { n: 'THOUSAND CUTS', mp: 20, c: 3, beats: [['dash', .02, 3, .4], ['copies', .4, 5, .45], ['ring', .7, 2, .35, { up: 'blade' }]] },
  { n: 'EARTHBREAKER', mp: 25, c: 4, beats: [['ring', .2, 3, .65, { up: 'rock', kb: 2, brk: 2, sd: 2 }], ['volley', .5, 'axe', .35]] },
  { n: 'DIVINE RECKONING', mp: 30, c: 5, beats: [['ring', .2, 1, .4], ['cross', .4, 4, 'light', .55, { up: 'light' }], ['cross', .75, 4, 'light', .4, { up: 'hammer' }]] },
  { n: 'ARMY OF THE DAMNED', mp: 35, c: 6, beats: [['ring', .2, 3, .3, { st: { root: .8 }, kb: 0, up: 'hand' }], ['seek', .45, 'skull', 8, .35], ['summon', .65]] },
  { n: 'CHAIN REACTION', mp: 30, c: 7, beats: [['pound', .25, 3, 'flask', .5, { rad_: 1, pool: 'acid', brk: 2 }], ['rain', .7, 1.2, 7, 'flask', .35, { rad_: 1, brk: 2, sd: 1 }]] },
  { n: "NATURE'S WRATH", mp: 30, c: 8, beats: [['ring', .2, 3, .45, { st: { root: 1 }, kb: 0, up: 'root' }], ['volley', .55, 'thorn', .45]] },
  { n: 'FULL BROADSIDE', mp: 30, c: 9, beats: [['volley', .2, 'cannon', .5, { rad: 1, spd: 10, brk: 2 }], ['volley', .6, 'cannon', .4, { rad: 1, spd: 10, brk: 2, turn: 22 }]] },
  { n: 'GLACIAL AVALANCHE', mp: 30, c: 10, beats: [['front', .2, 3, .45, { st: { freeze: .8 }, up: 'ice' }], ['line', .35, 5, 'ice', .55, { st: { freeze: .8 } }], ['fan', .6, 'ice', 5, .35]] },
  { n: 'INFERNAL ERUPTION', mp: 35, c: 11, beats: [['ring', .2, 2, .5, { fire: 1, up: 'meteor', pool: 'fire' }], ['volley', .5, 'ball', .4, { rad: 1, fire: 1 }]] },
  { n: 'DANCE OF BLADES', mp: 25, c: 12, beats: [['evade', .02, .6], ['volley', .1, 'knife', .4], ['copies', .4, 6, .5], ['ring', .75, 2, .3, { up: 'blade' }]] },
  { n: 'MOUNTAIN BREAKER', mp: 25, c: 13, beats: [['ring', .2, 2, .5, { up: 'rock', brk: 2, sd: 2 }], ['cross', .45, 5, 'lava', .35, { brk: 2, sd: 2 }], ['volley', .75, 'axe', .35]] },
  { n: 'ARCANE SINGULARITY', mp: 35, c: 14, beats: [['draw', .05, .75], ['ring', .8, 1, .55, { kb: 0 }], ['ring', 1, 4, .45, { up: 'star' }]] },
  { n: 'ABYSSAL EXECUTION', mp: 30, c: 15, beats: [['ring', .15, 2, .55, { up: 'blade', kb: 1 }], ['cross', .45, 6, 'soul', .45], ['ring', .8, 3, .25, { st: { chill: 2 }, kb: 0 }]] }
];
const MAX_WEAPON = {
  sword: { n: 'BLADE CYCLONE', mp: 25, c: 0, beats: [['ring', .1, 1, .55, { up: 'sword' }], ['volley', .35, 'swordbeam', .45, { ways: 4 }]] },
  dagger: { n: 'NEEDLE STORM', mp: 20, c: 3, beats: [['volley', .1, 'knife', .4], ['fan', .3, 'knife', 3, .4], ['line', .5, 3, 'soul', .3]] },
  axe: { n: 'AXE AVALANCHE', mp: 25, c: 4, beats: [['volley', .1, 'axe', .55, { kb: 2 }], ['volley', .55, 'axe', .4, { turn: 22 }]] },
  cutlass: { n: 'CORSAIR CYCLONE', mp: 25, c: 9, beats: [['ring', .1, 1, .3], ['ring', .3, 2, .3], ['ring', .5, 2, .3], ['line', .7, 6, 'light', .45, { kb: 1 }]] },
  twin: { n: 'RAZOR DANCE', mp: 25, c: 12, beats: [['ring', .1, 1, .35, { up: 'blade' }], ['volley', .25, 'knife', .35], ['volley', .45, 'knife', .3, { turn: 22 }], ['copies', .7, 4, .4]] },
  hammer: { n: 'SEISMIC SLAM', mp: 25, c: 5, beats: [['ring', .15, 1, .4, { up: 'rock', st: { stun: .4 }, brk: 2 }], ['ring', .45, 2, .35, { up: 'rock' }], ['ring', .75, 3, .35]] },
  pick: { n: 'FAULT LINE', mp: 25, c: 13, beats: [['cross', .2, 5, 'lava', .6, { brk: 2, sd: 2 }], ['cross', .55, 9, 'rock', .4, { brk: 2, sd: 2 }]] },
  sunsteel: { n: 'SOLAR CLEAVE', mp: 30, c: 0, beats: [['cross', .1, 3, 'light', .65, { up: 'sword' }], ['ring', .5, 1, .35]] },
  moonthorn: { n: 'MOONTHORN VOLLEY', mp: 30, c: 1, beats: [['fan', .1, 'arrow', 5, .45], ['fan', .35, 'arrow', 5, .3]] },
  silvershard: { n: 'SILVER STORM', mp: 30, c: 3, beats: [['fan', .1, 'knife', 3, .45], ['line', .45, 4, 'light', .35]] },
  thundermaul: { n: 'THUNDERFALL', mp: 30, c: 4, beats: [['front', .1, 2, .4, { up: 'rock' }], ['cross', .45, 3, 'rock', .5]] },
  siegebolt: { n: 'SIEGE BREAKER', mp: 30, c: 1, beats: [['fan', .1, 'bolt', 1, .8, { pierce: 4, big: 1, brk: 2, spd: 18 }], ['line', .4, 6, 'light', .3]] },
  forkheaven: { n: 'FORKED SKY', mp: 30, c: 2, beats: [['line', .1, 6, 'bolt', .45, { conduct: 1 }], ['cross', .45, 3, 'bolt', .4, { conduct: 1 }]] },
  cinderbrand: { n: 'CINDER TRINITY', mp: 30, c: 11, beats: [['ring', .15, 1, .25, { fire: 1 }], ['pound', .4, 3, 'meteor', .4, { rad_: 1, fire: 1, pool: 'fire', sound: 'fireball' }]] },
  glacier: { n: 'THREE WINTERS', mp: 30, c: 10, beats: [['fan', .1, 'ice', 3, .45], ['line', .45, 6, 'ice', .35, { st: { chill: 1.5 } }]] },
  voidpearl: { n: 'DEEP GRAVITY', mp: 30, c: 14, beats: [['nova', .3, 3, .45]] },
  saltfang: { n: 'BROADSIDE', mp: 30, c: 9, beats: [['ring', .1, 1, .35], ['fan', .35, 'cannon', 3, .45]] },
  silktwins: { n: 'THREADCUTTER', mp: 30, c: 12, beats: [['ring', .1, 1, .35, { up: 'blade' }], ['fan', .3, 'knife', 5, .4]] },
  gravesong: { n: 'FUNERAL BELLS', mp: 30, c: 5, beats: [['cross', .15, 3, 'rock', .45], ['ring', .5, 2, .3]] },
  deepore: { n: 'VEINBREAKER', mp: 30, c: 13, beats: [['cross', .2, 3, 'lava', .55, { brk: 2, sd: 2 }], ['ring', .5, 1, .3]] },
  bloodglass: { n: 'CRIMSON TIDE', mp: 30, c: 15, beats: [['ring', .1, 2, .45, { up: 'blade' }], ['ring', .45, 3, .3]] },
  phial: { n: 'SCARAB RAIN', mp: 30, c: 7, beats: [['ring', .1, 1, .3], ['pound', .35, 3, 'flask', .45, { rad_: 1, pool: 'acid' }]] },
  ivory: { n: 'MARROW SPEARS', mp: 30, c: 6, beats: [['ring', .15, 2, .4, { up: 'hand' }], ['seek', .45, 'skull', 3, .45]] },
  mirebloom: { n: 'MIRE SNARE', mp: 30, c: 8, beats: [['cross', .2, 4, 'root', .5, { st: { root: .6 } }], ['ring', .5, 1, .3, { up: 'root' }]] },
  prism: { n: 'PRISM SPLIT', mp: 30, c: 14, beats: [['fan', .1, 'ball', 5, .45], ['volley', .45, 'bolt', .3]] },
  darksword: { n: 'SOUL REAPER', mp: 30, c: 15, beats: [['front', .1, 3, .6, { up: 'blade', kb: 1 }], ['seek', .4, 'skull', 6, .4]] },
  bow: { n: 'PHANTOM VOLLEY', mp: 25, c: 1, beats: [['fan', .1, 'arrow', 7, .45], ['pound', .4, 7, 'arrow', .35], ['rain', .65, 1.1, 8, 'arrow', .25]] },
  crossbow: { n: 'BALLISTA', mp: 25, c: 1, beats: [['fan', .1, 'bolt', 1, .8, { rad: 2, pierce: 9, big: 1, brk: 2, spd: 18 }], ['line', .45, 8, 'light', .35]] },
  lightning: { n: 'CHAIN TEMPEST', mp: 35, c: 2, beats: [['cross', .15, 5, 'bolt', .5, { conduct: 1 }], ['cross', .45, 9, 'bolt', .4, { conduct: 1 }], ['rain', .65, 1.15, 6, 'bolt', .3, { conduct: 1, sound: 'lightning' }]] },
  fire: { n: 'METEOR SHOWER', mp: 35, c: 11, beats: [['ring', .2, 1, .25, { fire: 1 }], ['rain', .5, 1.3, 12, 'meteor', .35, { rad_: 1, fire: 1, pool: 'fire', sound: 'fireball' }]] },
  ice: { n: 'ABSOLUTE ZERO', mp: 30, c: 10, beats: [['ring', .2, 3, .55, { st: { freeze: 1 }, up: 'ice', kb: 0 }], ['volley', .6, 'ice', .45]] },
  orb: { n: 'SUPERNOVA', mp: 35, c: 14, beats: [['nova', .3, 3, .6]] },
  flask: { n: 'ALCHEMICAL FALLOUT', mp: 30, c: 7, beats: [['pound', .25, 4, 'flask', .45, { rad_: 1, pool: 'acid' }], ['pound', .7, 6, 'flask', .35, { rad_: 1, pool: 'fire' }]] },
  bone: { n: 'GRAVE ERUPTION', mp: 30, c: 6, beats: [['ring', .2, 2, .45, { up: 'hand' }], ['line', .4, 5, 'soul', .35], ['seek', .6, 'skull', 6, .35]] },
  thorn: { n: 'THORN CASCADE', mp: 30, c: 8, beats: [['ring', .2, 1, .3, { up: 'root', st: { root: .6 } }], ['ring', .45, 3, .35, { up: 'root' }], ['volley', .7, 'thorn', .45]] },
  wand: { n: 'PRISMATIC BARRAGE', mp: 25, c: 14, beats: [['volley', .1, 'ball', .35], ['volley', .35, 'bolt', .35, { turn: 22 }], ['seek', .6, 'ball', 8, .35]] }
};
const Maximum = (() => {
  const survival = () => G.mode === 'survival' || !!(G.stage && OBJ[G.stage.type].family === 'survival');
  const weapon = p => p.wi > 0 && p.weapons[p.wi] && EQUIP[p.weapons[p.wi]] ? p.weapons[p.wi] : null;
  // a worn named weapon brings a signature of its own in place of the warrior's
  const named = p => p.myth && typeof MAX_NAMED !== 'undefined' && MAX_NAMED[p.myth];
  const move = p => { const w = weapon(p); return w ? MAX_WEAPON[w] : named(p) || MAX_WARRIOR[p.cls]; };
  // fully enhanced, standing as an ordinary mortal, and able to pay for it
  const fits = p => !!(G.runes && !p.aw && powerOf(p) >= CFG.power.max && !survival() && move(p));
  // a Legendary find wants two uses left and six quiet seconds
  const ready = p => { const w = weapon(p); return !w ? !(named(p) && p.mythAt > G.time) : !EQUIP[w].rare || p.uses >= 2 && !(p.sigAt > G.time); };
  const can = p => fits(p) && p.mana >= move(p).mp && ready(p);
  const need = p => chargeTime(p, 'attack') + MAXI.extra;
  function allowance(p) {
    const w = weapon(p), tap = w ? empower(EQUIP[w].ab, powerOf(p)) : empower(KITS[p.cls].normal, powerOf(p));
    return [Math.max(MAXI.low, Math.min(MAXI.high, Math.round(MAXI.taps * tap.dm))), MAXI.rival];
  }
  // the beats the Ultimates do not have
  function extend(S, p, d) {
    const U = S.U, x = U.tx, y = U.ty, at = S.at, fx = S.fx, c = U.c;
    const ahead = len => lineTiles(...fromOf(p, d), d, len);
    const rise = (tiles, what) => { for (const [a, b] of tiles) fx({ k: 'pil', x: a * TS + 8, y: b * TS + 8, c, w: what, t: .5, d: .5 }); };
    const shoot = (part, dirs, o, from) => { const a = ultPart(U, part, Object.assign({ spd: 13, r: 9, g: 'proj' }, o)), X = from ? from[0] : x, Y = from ? from[1] : y; for (const k of dirs) shootAbility({ x: X * TS + 8, y: Y * TS + 8 }, a, Object.assign({ pierce: 9, fat: 2, rank: 5, kit: c }, a.ab), k, X, Y); for (const q of G.projs) if (q.a === a) q.own = p; };
    const warn = (t, tiles, lead) => at(Math.max(0, t - lead), () => G.warns.push({ tiles, t: Math.min(t, lead), u: 1 }));
    S.front = (t, len, part, o) => { const tiles = frontTiles(p, len, true, d).tiles.slice(1); warn(t, tiles, .15); at(t, () => { ultHit(U, tiles, part, o); fx({ k: 'zone', tiles, t: .3 }); if (o && o.up) rise(tiles, o.up); for (const [a, b] of tiles) strikeTile(a, b, { brk: 2, sd: 1 }, p); sfx('slam'); G.shake = Math.max(G.shake, .2); }); };
    S.line = (t, len, look, part, o) => { const L = ahead(len); warn(t, L.tiles, .2); at(t, () => { if (L.wall) strikeTile(L.wall[0], L.wall[1], { brk: 2, sd: 2 }, p); ultHit(U, L.tiles, part, o); if (L.tiles.length) fx({ k: 'crk', tiles: L.tiles, d, c, w: look, t: .8, d_: .8 }); rise(L.tiles, look === 'light' ? 'light' : look === 'ice' ? 'ice' : 'blade'); sfx('boom'); G.shake = Math.max(G.shake, .15); }); };
    S.fan = (t, kind, n, part, o) => at(t, () => { shoot(part, Array.from({ length: n }, (_, i) => turnDir(d, (i - (n - 1) / 2) * 15)), Object.assign({ kind }, o)); sfx(kind === 'ice' ? 'ice' : 'arrow'); G.shake = Math.max(G.shake, .1); });
    S.seek = (t, kind, n, part) => at(t, () => { shoot(part, Array.from({ length: n }, (_, i) => turnDir(d, i * 360 / n)), { kind, home: 6, spd: 9, pierce: 1 }); sfx('summon'); });
    // impacts marching out along the way the warrior faces
    S.pound = (t, len, what, part, o) => { const L = ahead(len).tiles; L.forEach(([a, b], i) => { const when = t + i * .07, tiles = areaTiles(a, b, o && o.rad_ || 0), X = a * TS + 8, Y = b * TS + 8; warn(when, tiles, .2); at(Math.max(0, when - .2), () => fx({ k: 'drop', x: X, y: Y, c, w: what, t: .2, d: .2 })); at(when, () => { fx({ k: 'splat', x: X, y: Y, c, w: what, t: .35, d: .35 }); ultHit(U, tiles, part, o, X, Y); if (o && o.pool && i % 2 === 0) ultPool(U, tiles, o.pool); if (i % 3 === 0) sfx('boom'); G.shake = Math.max(G.shake, .08); }); }); };
    // a great orb bursts ahead, and eight smaller ones fly from it
    S.nova = (t, len, part) => { const L = ahead(len).tiles, end = L.length ? L[L.length - 1] : [x, y], tiles = areaTiles(end[0], end[1], 2); at(0, () => fx({ k: 'lob', x0: x * TS + 8, y0: y * TS + 8, x1: end[0] * TS + 8, y1: end[1] * TS + 8, t, dur: t })); warn(t, tiles, t);
      at(t, () => { ultHit(U, tiles, part, { kb: 1, brk: 2 }, end[0] * TS + 8, end[1] * TS + 8); fx({ k: 'wv', x: end[0] * TS + 8, y: end[1] * TS + 8, r: 2, c, t: .5, d: .5 }); rise(tiles, 'star'); sfx('boom'); G.shake = Math.max(G.shake, .3); });
      at(t + .2, () => { shoot(.45, [0, 1, 2, 3, 4, 5, 6, 7], { kind: 'ball', rad: 1, spd: 10 }, end); sfx('zap'); }); };
    S.dash = (t, len, part) => at(t, () => { if (p.alive && p.root <= 0 && p.frozen <= 0) COMP.dash(p, Object.assign({}, U.ab, PLAIN, { g: 'dash', r: len }), ultPart(U, part)); });
    S.evade = (t, secs) => at(t, () => { p.dodge = Math.max(p.dodge, secs); });
    S.summon = t => at(t, () => { if (p.alive) { const k = KITS[p.cls].cmagic; if (k.g === 'summon') COMP.summon(p, empower(k, powerOf(p)), newAtk(p, empower(k, powerOf(p)))); } });
    // ring, cross, volley, rain, copies and draw are the Ultimates' own, taken here in one order of arguments
    const ring = S.ring, cross = S.cross, volley = S.volley, rain = S.rain, draw = S.draw;
    S.ring = (t, r, part, o) => { ring(t, r, part, o); if (o && o.pool) at(t, () => ultPool(U, areaTiles(x, y, r), o.pool)); };
    S.cross = (t, len, look, part, o) => { cross(t, len, part, o, look); if (o && o.up) at(t, () => rise([0, 1, 2, 3].flatMap(k => lineTiles(x, y, k, len).tiles), o.up)); };
    S.volley = (t, kind, part, o) => { if (o && (o.ways || o.turn)) at(t, () => { shoot(part, (o.ways === 4 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6, 7]).map(k => o.turn ? turnDir(k, o.turn) : k), Object.assign({ kind }, o)); sfx(kind === 'cannon' ? 'cannon' : 'arrow'); }); else volley(t, kind, part, o); };
    S.rain = (t0, t1, n, what, part, o) => rain(t0, t1, n, what, part, o);
    S.draw = draw;
    return S;
  }
  // spend the mana (and two uses of a found weapon), and set the beats going
  function unleash(p) {
    if (p.cd > 0 || p.frozen > 0 || !p.alive) return undefined;
    if (!can(p)) return false;
    const M = move(p), w = weapon(p);
    if (unseen(p)) { p.gd = null; if (p.tl) Legends.unveiled(p); floatText(p.x, p.y - 14, 'SEEN', 2); }
    if (lockOn(p)) takeAim(p, lockReach(p, ['charged']));
    const cap = allowance(p), ab = { id: 'max_' + (w || p.cls), n: M.n, g: 'burst', d: cap[0], r: 3, cd: .9, cat: 'magic', slot: 'maximum', rank: powerOf(p), kit: M.c, cap };
    p.mana -= M.mp; p.cd = ab.cd; p.atkDur = .26; p.atkT = .26; p.atkW = p.weapons[p.wi]; p.stats.attacks++; p.maxT = .9; G.stats.maxes = (G.stats.maxes || 0) + 1;
    const atk = newAtk(p, ab), U = { own: p, ab, atk, x: p.x, y: p.y, tx: tx(p), ty: ty(p), c: M.c, out: new Map(), B: cap.map(v => Math.round(v * (p.dmgMul || 1))) };
    atk.mul = 1; const S = extend(ultStage(p, U), p, aimOf(p));
    for (const [op, ...args] of M.beats) S[op](...args);
    G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 }, { k: 'wv', x: p.x, y: p.y, r: 1, c: M.c, t: .35, d: .35 });
    floatText(p.x, p.y - 18, M.n + '!', 2); call(KITS[p.cls].name + ': ' + M.n + '!', 1.4); sfx('ult'); sfx(ULT_VOICE[M.c]); G.shake = Math.max(G.shake, .2); if (!p.ai) Input.rumble(260, .9, .9);
    if (!w && named(p)) p.mythAt = G.time + named(p).rest;
    if (w) { if (EQUIP[w].rare) p.sigAt = G.time + 6; p.uses -= 2; if (p.uses <= 0) dropEquip(p, true); }
    return true;
  }
  // a Power Rune at full rank refills mana instead of being walked past
  function spare(p) { if (p.mana > 100 - MAXI.runeMana || survival()) return false; p.mana = Math.min(100, p.mana + MAXI.runeMana); floatText(p.x, p.y - 14, '+' + MAXI.runeMana + ' MANA', 2); sfx('pick'); return true; }

  // ---------- what everyone can see ----------
  // the state itself, mana or no mana: a rival has to know who has reached it
  const full = p => !!(G.runes && p.alive && !p.aw && powerOf(p) >= CFG.power.max && !survival());
  const hidden = p => unseen(p) && p !== G.players[G.follow !== undefined ? G.follow : G.me || 0];
  function call(text, secs, over) { if (over || !G.banner || G.banner.max) G.banner = { text, t: secs, max: true }; }
  const reached = p => { if (!survival()) call(KITS[p.cls].name + ' IS AT MAXIMUM POWER!', 2.4, true); };
  // the warrior's own shape in flat colour, one for each sprite and colour
  const shapes = new WeakMap();
  function shape(spr, col) {
    let m = shapes.get(spr); if (!m) shapes.set(spr, m = {});
    if (!m[col]) { const k = document.createElement('canvas'); k.width = spr.width; k.height = spr.height; const g = k.getContext('2d'); g.drawImage(spr, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, k.width, k.height); m[col] = k; }
    return m[col];
  }
  // drawn behind the warrior: a bright outline as the rare creatures of the hunt wear, and a ring turning on the floor
  function glow(p, spr, X, Y, flip) {
    if (!full(p) || hidden(p)) return; const pal = G.pal, beat = Math.floor(G.time * 8) % 2;
    // a bright halo held off the body by a dark line, so the warrior still reads as a warrior
    for (const [col, r] of [[pal[beat ? 2 : 1], beat ? 3 : 2], [pal[0], 1]]) { const edge = shape(spr, col); for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r], [1 - r, 1 - r], [r - 1, 1 - r], [1 - r, r - 1], [r - 1, r - 1]]) blit(ctx, edge, X + dx, Y + dy, flip); }
    for (let k = 0; k < 14; k++) { const a = k * .4488 + G.time * 2.5; rectF(pal[k % 2 ? 2 : 1], Math.round(p.x + Math.cos(a) * 14) - 1, Math.round(p.y + 5 + Math.sin(a) * 6), 2, 2); }
  }
  // fully enhanced: a crown of three points; gathering: motes drawn inward; ready: a flashing frame that says MAX
  function draw(p) {
    if (!fits(p)) return; const pal = G.pal, X = Math.round(p.x), Y = Math.round(p.y), beat = Math.floor(G.time * 6) % 2;
    for (const k of [-4, 0, 4]) rectF(pal[beat ? 2 : 1], X + k - 1, Y - 22 - (k ? 0 : 2), 2, 3);
    if (!(p.charge > chargeTime(p, 'attack')) || !can(p)) return;
    const full = p.charge >= need(p), u = Math.min(1, (p.charge - chargeTime(p, 'attack')) / MAXI.extra);
    if (!full) { for (let k = 0; k < 8; k++) { const a = k * .785 + G.time * 4, r = 22 - 14 * u; rectF(pal[2], Math.round(X + Math.cos(a) * r), Math.round(Y - 2 + Math.sin(a) * r), 2, 2); } return; }
    const col = Math.floor(G.time * 16) % 2 ? pal[2] : pal[1], R = 13 + beat;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { rectF(col, X + sx * R - (sx > 0 ? 4 : 0), Y - 2 + sy * R, 5, 2); rectF(col, X + sx * R, Y - 2 + sy * R - (sy > 0 ? 4 : 0), 2, 5); }
    const t = textCanvas('MAX', pal[2], 1), w = textW('MAX', 1); rectF(pal[0], X - w / 2 - 1, Y - 33, w + 2, 9); ctx.drawImage(t, Math.round(X - w / 2), Y - 32);
  }
  return { move, fits, can, need, allowance, unleash, spare, draw, survival, full, hidden, glow, reached, extend };
})();
