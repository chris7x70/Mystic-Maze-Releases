'use strict';
// ===== The Keep Remembers: rare sightings. No warning, no map mark, no health bar over the screen: you notice it, or you do not =====
// A finite list of creatures that have been written and tested. An id that is not here can never be met. None of this is a Mystic: no crystal can take one.
// hp, spd and hit belong to the pattern creatures; the Pallbearers measure themselves against the world they walk in
const RARE = {
  wild01: { name: 'THE KILN WIDOW', world: 0, hp: 144, spd: 26, hit: 16, fire: 1, gear: 'wild01', wax: 'KILN ASH', tell: 'EIGHT LEGS UNDER A BRICK KILN, TICKING AS IT COOLS.', hint: 'WALK OFF THE VENTS. STRIKE THE OPEN BELLY.' },
  wild02: { name: 'THE BELLOWS', world: 0, hp: 96, spd: 44, hit: 20, fire: 1, gear: 'wild02', wax: 'BRASS RIB', tell: 'A BRASS RIBCAGE BREATHES WHERE NOTHING SHOULD.', hint: 'LEAVE THE LONG CORRIDOR, OR HOLD YOUR GUARD.' },
  wild03: { name: 'THE MISSING REFLECTION', world: 1, hp: 96, spd: 46, hit: 20, gear: 'wild03', wax: 'MIRROR SHARD', tell: 'A FIGURE MOVES THE WAY YOU JUST DID.', hint: 'IT COPIES YOUR LAST STEP. TURN, THEN STRIKE.' },
  wild14: { name: 'THE PAY CHEST', world: 6, hp: 120, spd: 34, hit: 10, gear: 'wild14', wax: 'MINT TOKEN', tell: 'A CHEST WITH SIX FEET IS WALKING AWAY FROM YOU.', hint: 'STAND BETWEEN THE COINS. STRIKE WHILE THE LID IS UP.' },
  wild32: { name: 'THE WRONG HORSE', world: 15, hp: 120, spd: 34, hit: 20, gear: 'wild32', wax: 'CAROUSEL PIN', tell: 'A CAROUSEL HORSE THAT NOBODY IS TURNING.', hint: 'THE POLE TURNS A QUARTER EACH TIME. STEP BEHIND IT.' },
  wild04: { name: 'THE CATHEDRAL SNAIL', world: 1, hp: 156, spd: 23, hit: 18, rest: 2.5, gear: 'wild04', wax: 'CHIME FRAGMENT', tell: 'A SNAIL CARRIES A CATHEDRAL OF STAINED GLASS.', hint: 'THREE BEAMS, NEVER A FOURTH. THEN STRIKE THE FOOT.' },
  wild05: { name: 'THE ORCHARD GALLOWS', world: 2, hp: 132, spd: 27, hit: 22, rest: 2.4, gear: 'wild05', wax: 'CAGE LATCH', tell: 'A TREE WALKS, AND THREE CAGES SWING FROM IT.', hint: 'BREAK A FALLEN CAGE TO PIN THE TREE.' },
  wild08: { name: 'THE EIGHTH MOURNER', world: 3, hp: 112, spd: 34, hit: 16, rest: 2.4, gear: 'wild08', wax: 'EIGHTH SKULL', tell: 'SEVEN SKULLS CIRCLE A SHADOW THAT IS NOT ONE OF THEM.', hint: 'CHANGE CORRIDOR WITH THE SKULLS. STRIKE THE SHADOW.' },
  wild11: { name: 'THE JAR OF KINGS', world: 5, hp: 128, spd: 29, hit: 18, rest: 2.2, gear: 'wild11', wax: 'ROYAL SCARAB', tell: 'A GOLDEN URN RIDES A CARPET OF BEETLES.', hint: 'ONE SIDE OF THE RING IS ALWAYS OPEN.' },
  wild16: { name: 'THE UNHATCHED', world: 7, hp: 124, spd: 37, hit: 26, rest: 2.6, gear: 'wild16', wax: 'EGGSHELL', tell: 'A CRACKED EGG FLIES ON WINGS TOO LARGE FOR IT.', hint: 'TWO DIM SHADOWS ARE FEINTS. THE BRIGHT ONE LANDS.' },
  wild29: { name: 'THE BACKWARD SUN', world: 14, hp: 152, spd: 24, hit: 22, rest: 2.5, gear: 'wild29', wax: 'DARK HALO', tell: 'A BLACK SUN DRINKS THE LIGHT AROUND IT.', hint: 'ITS RAYS COME INWARD. STEP OUT BEHIND EACH ONE.' },
  wild09: { name: 'THE KEELHAULER', world: 4, hp: 152, spd: 31, hit: 22, rest: 2.6, gear: 'wild09', wax: 'RUSTED ANCHOR', tell: 'AN ANCHOR DRAGS ITS CHAIN ACROSS A DRY FLOOR.', hint: 'FIGHT AT A CORNER. A SNAGGED CHAIN HOLDS IT LONGER.' },
  wild17: { name: 'THE BOG CATHEDRAL', world: 8, hp: 164, spd: 22, hit: 14, rest: 2.4, gear: 'wild17', wax: 'MIRE BELL', tell: 'A BELL TOWER WALKS ON TWO STONE FEET.', hint: 'THE SECOND TOLL RINGS THE OTHER SQUARES.' },
  wild19: { name: 'THE EMPTY SUITOR', world: 9, hp: 118, spd: 39, hit: 20, rest: 2.5, gear: 'wild19', wax: 'EMPTY CUFFLINK', tell: 'A FINE JACKET AND WHITE GLOVES, WITH NOBODY INSIDE.', hint: 'CUT ACROSS ITS DANCE. STRIKE WHEN IT BOWS.' },
  wild21: { name: 'THE LANTERN MAW', world: 10, hp: 136, spd: 32, hit: 28, rest: 2.5, gear: 'wild21', wax: 'ABYSSAL LANTERN', tell: 'A SMALL LIGHT BACKS AWAY, AS IF TO BE FOLLOWED.', hint: 'DO NOT FOLLOW. SIDESTEP, THEN STRIKE THE OPEN JAW.' },
  wild24: { name: 'THE BOOK RETURN', world: 11, hp: 132, spd: 28, hit: 20, rest: 2.5, gear: 'wild24', wax: 'CURSED BOOKPLATE', tell: 'A RETURN SHELF WALKS, AND ITS TEETH ARE BOOKS.', hint: 'BOOKS TURN CORNERS. WATCH THE WHOLE PATH.' },
  wild33: { name: 'THE UNPLAYER', world: 16, hp: 120, spd: 36, hit: 24, rest: 2.5, gear: 'wild33', wax: 'NULL THREAD', tell: 'SOMETHING DRAWN LIKE A WARRIOR, WITH THE WARRIOR MISSING.', hint: 'IT STRIKES WHERE YOU WERE. KEEP MOVING IN A LOOP.' },
  wild06: { name: 'THE FALLOW KING', world: 2, hp: 132, spd: 43, hit: 22, rest: 2.4, gear: 'wild06', wax: 'CROWN BUD', tell: 'A PALE STAG CARRIES A SMALL FOREST ON ITS HEAD.', hint: 'IT LEAPS AWAY, THEN THE BUDS BURST BACK TO FRONT.' },
  wild13: { name: 'THE SHIFT FOREMAN', world: 6, hp: 154, spd: 34, hit: 28, rest: 2.3, gear: 'wild13', wax: 'DRILL TOOTH', tell: 'A BRASS DRILL IN WORK BOOTS IS CLOCKING ON.', hint: 'STEP INTO A SIDE PASSAGE. A WALL JAMS THE DRILL.' },
  wild18: { name: 'THE NEEDLE BRIDE', world: 8, hp: 114, spd: 40, hit: 23, rest: 2.5, gear: 'wild18', wax: 'SILK REED', tell: 'A TALL SHAPE WAITS BEHIND A VEIL OF REEDS.', hint: 'THE AIM LOCKS LATE. CHANGE CORRIDOR, THEN STRIKE.' },
  wild20: { name: 'VINTAGE THIRTEEN', world: 9, hp: 144, spd: 27, hit: 20, rest: 2.4, gear: 'wild20', wax: 'THIRTEENTH FANG', tell: 'A WINE CASK UNFOLDS BAT WINGS AND TEETH.', hint: 'STAND ON THE POOLS BEFORE IT DRINKS THEM.' },
  wild10: { name: 'ADMIRAL NINEPENCE', world: 4, hp: 160, spd: 26, hit: 24, rest: 2.6, gear: 'wild10', wax: 'BENT NINEPENCE', tell: 'A CRAB WEARS A SHIP AS A HAT, GUNS POINTING SIDEWAYS.', hint: 'TWO BROADSIDES. STAND AT THE BOW, THEN STRIKE.' },
  wild25: { name: 'THE MARCHING DOOR', world: 12, hp: 172, spd: 23, hit: 30, rest: 2.6, gear: 'wild25', wax: 'IRON HINGE', tell: 'A PORTCULLIS GROWS IRON FEET AND STOMPS FORWARD.', hint: 'TWO RAISES ARE EMPTY. THE THIRD FALLS: STEP ASIDE.' },
  wild26: { name: 'THE LOOSE BOLT', world: 12, hp: 116, spd: 40, hit: 20, rest: 2.4, gear: 'wild26', wax: 'BRIGHT SCREW', tell: 'A TINY SCREW DRAGS AN ENORMOUS CLOUD OF BLADES.', hint: 'OUT, THEN BACK. STRIKE THE SCREW WHEN THEY REST.' },
  wild27: { name: 'THE LACE MOTHER', world: 13, hp: 128, spd: 32, hit: 18, rest: 2.5, gear: 'wild27', wax: 'SILVER BOBBIN', tell: 'A WHITE LACE FAN UNFOLDS SIX POINTED LEGS.', hint: 'BREAK THE KNOT ON HER SILK TO UNRAVEL HER.' },
  wild28: { name: 'THE BOBBIN BOY', world: 13, hp: 112, spd: 42, hit: 18, rest: 2.5, gear: 'wild28', wax: 'WOODEN SPOOL', tell: 'A WOODEN DOLL HANGS UPSIDE DOWN FROM A MOVING SPOOL.', hint: 'HE SWINGS SIDE TO SIDE. STRIKE AT THE END OF AN ARC.' },
  wild07: { name: 'THE PALLBEARERS', world: 3, gear: 'wild07', wax: 'PALLBEARERS WAX', tell: 'FOUR PAIRS OF FEET CARRY A COFFIN AGAINST THE TRAFFIC.', hint: 'WHEN THE LID OPENS AT A CORNER, STRIKE FROM BEHIND.' }
};
const RARECFG = { reveal: 1.2, stalk: .85, again: .85, strike: .2, rest: 2, long: 1.35, chest: 8, wage: 3, wages: 9, chance: .07, first: .18, dry: [10, .15, 16], from: [25, 55], need: 50, retry: 20, unseen: 12, seen: 32, warn: .9, every: 4, hit: 20, base: 6, friend: .3 };
const Rare = (() => {
  const TYPES = ['treasure', 'key', 'escape', 'relic'];
  const mode = () => (typeof location !== 'undefined' && /[?&]rare=(force|off)/.exec(location.search) || [])[1] || (typeof DISP !== 'undefined' && DISP.rare) || 'normal';
  const book = F => F.rare || (F.rare = { sight: {}, got: {}, trophy: {}, receipts: [], dry: 0, stages: 0 });
  const party = () => G.players.filter(p => p.team === 0 && p.alive && !p.escaped);
  const online = () => G.online || typeof LAN !== 'undefined' && (LAN.G === G || LAN.quest);

  // the ticket is drawn from the campaign, the stage and nothing else, so loading a save again cannot draw another
  function setup(S) {
    G.rare = null; if (!Expedition.hero || !S || !TYPES.includes(S.type) || G.lms || mode() === 'off' || online()) return;
    const F = Expedition.hero.fw, R = F.run, B = book(F), forced = mode() === 'force', here = Object.keys(RARE).filter(k => RARE[k].world === G.worldIdx), asked = forced && typeof location !== 'undefined' && (/[?&]creature=(wild\d\d)/.exec(location.search) || [])[1];
    const pool = RARE[asked] ? [asked] : here.length ? here : forced ? Object.keys(RARE) : [];
    if (!pool.length || !forced && R.rare) return;
    const r = new RNG(((S.seed * 2654435761) ^ (F.exp * 7919 + R.stage * 104729 + 1)) >>> 0);
    const odds = B.dry >= RARECFG.dry[2] ? 1 : B.dry >= RARECFG.dry[0] ? RARECFG.dry[1] : B.stages ? RARECFG.chance : RARECFG.first;
    // one never met is three times as likely, and the same one does not come twice running
    const choose = () => { const fresh = pool.length > 1 ? pool.filter(k => k !== B.last) : pool, bag = fresh.flatMap(k => B.got[k] ? [k] : [k, k, k]); return bag[r.int(0, bag.length - 1)]; };
    if (forced || r.next() < odds) G.rare = { id: choose(), at: forced ? 6 : RARECFG.from[0] + r.int(0, RARECFG.from[1] - RARECFG.from[0]), e: null, done: false, forced, r };
    else G.rare = { id: null, done: true };
  }

  function place() {
    const who = G.players[G.me], D = bfs(tx(who), ty(who), (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT, 9).dist, far = (x, y, a, b) => Math.abs(x - a) + Math.abs(y - b);
    const good = []; for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const d = D[idx(x, y)]; if (d < 5 || d > 8 || tileAt(x, y) !== T.FLOOR) continue;
      if (STARTS.some(s => far(x, y, s.x, s.y) < 4) || G.W.chests.some(c => far(x, y, c.x, c.y) < 2) || G.W.traps.some(t => far(x, y, t.x, t.y) < 2)) continue;
      if (party().some(p => far(x, y, tx(p), ty(p)) < 4)) continue; good.push([x, y]);
    }
    return good.length ? good[G.rare.r.int(0, good.length - 1)] : null;
  }

  function spawn() {
    const at = place(); if (!at) return false;
    const D = RARE[G.rare.id], low = BEST[worldPop().e[0]] || BEST[worldPop().p[0]], hp = Math.round((D.hp || Math.min(360, Math.max(36, low.hp * 12) * RARECFG.base)) * (G.hpMul || 1) * (1 + RARECFG.friend * Math.max(0, G.players.filter(p => p.team === 0 && !p.ai).length - 1)));
    const e = { id: 'rare', rare: G.rare.id, b: { name: RARE[G.rare.id].name }, x: at[0] * TS + 8, y: at[1] * TS + 8, ttx: at[0], tty: at[1], home: { x: at[0], y: at[1] }, hp, maxhp: hp, spd: D.spd || 26, dmg: 1, pts: 0, hw: 7, sz: 1, tier: 3, st: 'move', stT: 0, stun: 0, frz: 0, flash: 0, hc: {}, f: 0, ft: 0, dir: 1, cdA: 0, cdC: 0, aware: true, loot: [], noHurt: 0, shield: 0, fleeT: 0, elite: false, guardian: false,
      state: 'walk', t: 0, since: 2, saw: -1, age: 0, stag: 0, staged: false, hurtMe: false };
    for (const d of [0, 1, 2, 3]) if (!solidT(at[0] + DX[d], at[1] + DY[d])) { e.dir = d; break; }
    G.enemies.push(e); G.rare.e = e; G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .5 }); return true;
  }

  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8); for (let i = 1; i < n; i++) if (solidT(Math.floor((a.x + (b.x - a.x) * i / n) / TS), Math.floor((a.y + (b.y - a.y) * i / n) / TS))) return false; return true; };
  const open = (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT;

  // the lid opens: the lane ahead is marked, long enough to step out of it
  function raise(e, dir) {
    e.dir = dir; e.state = 'open'; e.t = RARECFG.warn; e.since = 0; e.lane = [];
    for (let i = 1; i <= 3; i++) { const x = e.ttx + DX[dir] * i, y = e.tty + DY[dir] * i; if (!open(x, y)) break; e.lane.push([x, y]); }
    sfx('block');
  }
  function steer(e) {
    const back = (e.dir + 2) % 4, ways = [0, 1, 2, 3].filter(d => open(e.ttx + DX[d], e.tty + DY[d]));
    const on = ways.filter(d => d !== back), next = on.includes(e.dir) && G.rare.r.next() < .7 ? e.dir : on.length ? on[G.rare.r.int(0, on.length - 1)] : ways.length ? back : -1;
    if (next < 0) return;
    if (next !== e.dir && e.since >= RARECFG.every * .5 || e.since >= RARECFG.every) return raise(e, next);
    e.dir = next; e.ttx += DX[next]; e.tty += DY[next];
  }

  // ---------- the pattern creatures: stalk, mark the floor, strike, lie open ----------
  const lane = (x, y, d, n) => { const out = []; for (let i = 1; i <= n; i++) { const a = x + DX[d] * i, b = y + DY[d] * i; if (!open(a, b)) break; out.push([a, b]); } return out; };
  const quarry = e => { const L = party(), near = l => l.sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; return near(L.filter(p => !p.ai)) || near(L); };
  const toward = (e, q) => Math.abs(q.x - e.x) > Math.abs(q.y - e.y) ? (q.x > e.x ? 1 : 3) : (q.y > e.y ? 2 : 0);
  const stand = (e, x, y) => { e.ttx = x; e.tty = y; e.x = x * TS + 8; e.y = y * TS + 8; };

  const floor = (x, y) => open(x, y) && !G.W.traps.some(t => t.x === x && t.y === y) && !(G.haz[idx(x, y)] >= 1);
  const spot = (x, y, a, b) => open(a, b) && sightClear(x, y, a, b);
  // every open tile so many steps from (x, y) that can be seen from it; keep says which of them count
  const around = (x, y, lo, hi, keep) => { const out = []; for (let dx = -hi; dx <= hi; dx++) for (let dy = -hi; dy <= hi; dy++) { const n = Math.abs(dx) + Math.abs(dy); if (n >= lo && n <= hi && keep(dx, dy, n) && spot(x, y, x + dx, y + dy)) out.push([x + dx, y + dy]); } return out; };
  // a path walked tile by tile: it ends at the first wall, pit or gap
  const path = (x, y, tiles) => { const out = []; for (const [a, b] of tiles) { if (Math.abs(a - x) + Math.abs(b - y) !== 1 || !open(a, b)) break; out.push([a, b]); x = a; y = b; } return out; };
  const walked = { wild19: 1, wild21: 1, wild24: 1 };
  // the Unplayer keeps the last second of where its quarry stood
  function remember(e, q, dt) {
    e.clock = (e.clock || 0) + dt; if (e.who !== q) { e.hist = []; e.who = q; }
    if (!q) return; if (!e.hist.length || e.clock - e.hist[e.hist.length - 1].t >= .095) e.hist.push({ t: e.clock, x: tx(q), y: ty(q) });
    while (e.hist.length > 1 && e.hist[1].t <= e.clock - 1) e.hist.shift();
  }
  function echo(e, q) {
    const h = e.hist && e.hist[0], x = e.ttx, y = e.tty;
    return h && Math.abs(h.x - x) + Math.abs(h.y - y) <= 5 && spot(x, y, h.x, h.y) ? [[h.x, h.y]] : lane(x, y, toward(e, q), 3).slice(-1);
  }
  // one book: three tiles out, a quarter turn, two more
  const hurled = (x, y, d, turn) => { const a = lane(x, y, d, 3); if (!a.length) return a; const [b, c] = a[a.length - 1]; return a.concat(lane(b, c, (d + turn + 4) % 4, 2)); };
  function dance(x, y, d) {
    const out = [], seen = new Set([x + ',' + y]);
    for (const k of [d, (d + 1) % 4, (d + 2) % 4]) { const j = [k, (k + 1) % 4, (k + 3) % 4, (k + 2) % 4].find(i => open(x + DX[i], y + DY[i]) && !seen.has((x + DX[i]) + ',' + (y + DY[i]))); if (j === undefined) break; x += DX[j]; y += DY[j]; seen.add(x + ',' + y); out.push([[x, y]]); }
    return out;
  }

  function prepare(e, q) {
    const x = e.ttx, y = e.tty, d = toward(e, q); e.dir = d; e.n = 0; e.anchor = null; e.struck = new Set();
    if (e.rare === 'wild03') { if (q.lastStep !== undefined) e.dir = q.lastStep; e.steps = [lane(x, y, e.dir, 4)]; }
    else if (e.rare === 'wild14') { const fan = lane(x, y, d, 4); for (const k of [(d + 1) % 4, (d + 3) % 4]) { const s = lane(x, y, k, 1)[0]; if (s) fan.push(s, ...lane(s[0], s[1], d, 2)); } e.steps = [fan]; }
    else if (e.rare === 'wild32') { e.anchor = [x, y]; const side = lane(x, y, (d + 3) % 4, 1)[0]; if (side) stand(e, side[0], side[1]); e.steps = [0, 1, 2].map(i => lane(x, y, (d + i) % 4, 3)).filter(a => a.length); }
    else if (e.rare === 'wild01') e.steps = lane(x, y, d, 3).map(t => [t]);
    else if (e.rare === 'wild04') e.steps = [d, (d + 1) % 4, (d + 3) % 4].map(k => lane(x, y, k, 4));
    else if (e.rare === 'wild05') e.steps = lane(x, y, d, 3).map(t => [t]);
    else if (e.rare === 'wild08') e.steps = [[...lane(x, y, d, 3), ...lane(x, y, (d + 2) % 4, 3)], [...lane(x, y, (d + 1) % 4, 3), ...lane(x, y, (d + 3) % 4, 3)], [0, 1, 2, 3].flatMap(k => lane(x, y, k, 1))];
    else if (e.rare === 'wild11') { const gap = (d + 2) % 4; e.steps = [1, 2, 3].map(n => around(x, y, n, n, (dx, dy) => !(gap === 0 && dy < 0 || gap === 1 && dx > 0 || gap === 2 && dy > 0 || gap === 3 && dx < 0))); }
    else if (e.rare === 'wild16') { const a = lane(x, y, d, 3).slice(-1), c = lane(x, y, (d + 3) % 4, 2).slice(-1); const b = lane(x, y, (d + 1) % 4, 2).slice(-1); e.steps = a.length ? [a, b.length ? b : a, c.length ? c : a] : []; }
    else if (e.rare === 'wild29') e.steps = [4, 3, 2, 1].map(n => [0, 1, 2, 3].flatMap(k => lane(x, y, k, n).slice(n - 1)));
    else if (e.rare === 'wild09') { const L = [lane(x, y, d, 4), lane(x, y, (d + 1) % 4, 3), lane(x, y, (d + 3) % 4, 3)]; e.snag = L[0].length < 4 || L[1].length < 3 || L[2].length < 3; e.steps = L; }
    else if (e.rare === 'wild17') e.steps = [0, 1].map(parity => around(x, y, 1, 3, (dx, dy, n) => n % 2 === parity));
    else if (e.rare === 'wild19') e.steps = dance(x, y, d);
    else if (e.rare === 'wild21') { const b = lane(x, y, (d + 2) % 4, 1)[0]; if (b && floor(b[0], b[1])) stand(e, b[0], b[1]); e.steps = [lane(e.ttx, e.tty, d, 4)]; }
    else if (e.rare === 'wild24') e.steps = [hurled(x, y, d, 1), hurled(x, y, (d + 1) % 4, -1), hurled(x, y, (d + 3) % 4, 1)];
    else if (e.rare === 'wild33') e.steps = [echo(e, q), echo(e, q)];
    else if (e.rare === 'wild06') { const route = [(d + 2) % 4, (d + 1) % 4, (d + 3) % 4, d].map(k => lane(x, y, k, 3)).sort((a, b) => b.length - a.length)[0]; e.steps = route.length ? [route, ...[[x, y], ...route.slice(0, -1)].reverse().map(t => [t])] : []; }
    else if (e.rare === 'wild13') { const run = [d, (d + 1) % 4, (d + 3) % 4, (d + 2) % 4].map(k => [k, lane(x, y, k, 5)]).sort((a, b) => b[1].length - a[1].length)[0]; e.dir = run[0]; const end = run[1][run[1].length - 1]; e.snag = !!end && solidT(end[0] + DX[e.dir], end[1] + DY[e.dir]); e.steps = [run[1]]; }
    else if (e.rare === 'wild18') e.steps = [lane(x, y, d, 4)];
    else if (e.rare === 'wild20') { const pools = [d, (d + 1) % 4, (d + 3) % 4].flatMap(k => lane(x, y, k, 3).slice(-1)); e.pools = pools.length > 0; e.steps = [pools, lane(x, y, d, 2)]; }
    else if (e.rare === 'wild10') { const guns = [...lane(x, y, (d + 1) % 4, 4), ...lane(x, y, (d + 3) % 4, 4)]; e.steps = [guns, guns]; }
    else if (e.rare === 'wild25') { const bars = [...lane(x, y, d, 3), ...lane(x, y, (d + 2) % 4, 2)]; e.steps = [bars, bars, bars]; }
    else if (e.rare === 'wild26') { const L = [0, 1, 2, 3].map(k => lane(x, y, k, 4)), near = L.flatMap(a => a.slice(0, 2)), far = L.flatMap(a => a.slice(2)); e.steps = [near, far, near]; }
    else if (e.rare === 'wild27') { const web = [...lane(x, y, d, 3), ...lane(x, y, (d + 1) % 4, 2), ...lane(x, y, (d + 3) % 4, 2)], edge = web.filter(([a, b]) => Math.abs(a - x) + Math.abs(b - y) >= 2); e.steps = [edge.length ? edge : web, web]; const knot = web[web.length - 1]; if (knot && floor(knot[0], knot[1])) dropCage(e, knot, 'SILK KNOT'); }
    else if (e.rare === 'wild28') { e.anchor = [x, y]; const left = lane(x, y, (d + 3) % 4, 3), right = lane(x, y, (d + 1) % 4, 3); e.steps = [left, right, left]; }
    else e.steps = [lane(x, y, d, 4)];
    if (e.rare !== 'wild16') e.steps = e.steps.filter(a => a.length);
    mark(e, ({ wild02: RARECFG.long, wild09: 1.25, wild16: 1.1, wild17: 1.2, wild19: .9, wild21: 1.4, wild24: 1.15, wild33: .95, wild06: .95, wild10: 1.3, wild13: 1.35, wild18: 1.5, wild20: 1.65, wild25: .65, wild27: 1.3 })[e.rare] || RARECFG.warn + .1);
  }
  // no room for the pattern: it lies open instead
  function mark(e, t) { e.lane = e.steps[e.n] || []; if (e.lane.length) { e.state = 'warn'; e.t = t; sfx('block'); } else expose(e); }
  const expose = e => { e.state = 'open'; e.lane = []; e.t = (RARE[e.rare].rest || RARECFG.rest) + ((e.rare === 'wild09' || e.rare === 'wild13') && e.snag ? 1 : 0); };

  // the warnings that hurt nobody
  const feint = e => e.rare === 'wild16' && e.n < 2 || e.rare === 'wild25' && e.n < 2 || e.rare === 'wild06' && e.n === 0 || e.rare === 'wild20' && e.pools && e.n === 0;
  function strike(e) {
    const D = RARE[e.rare], k = e.rare, x = e.anchor ? e.anchor[0] : e.ttx, y = e.anchor ? e.anchor[1] : e.tty, empty = feint(e);
    const tiles = walked[k] || k === 'wild13' || k === 'wild06' && !e.n ? path(x, y, e.lane) : e.lane.filter(([a, b]) => open(a, b)), on = p => p.alive && !p.escaped && tiles.some(([a, b]) => tx(p) === a && ty(p) === b);
    sfx(empty ? 'timer' : 'hammer');
    if (!empty) for (const p of G.players) if (!e.struck.has(p) && on(p)) {
      e.struck.add(p); const mine = p.team === 0 && !p.ai; if (mine && p.blocking) e.human = true;
      if (!hurt(p, D.hit, e.x, e.y, e, D.fire ? 'fire' : 'melee', 0, { hp: true })) continue;
      if (mine) e.hurtMe = true;
      if (!p.alive || p.aw) continue;
      if (k === 'wild27') applyStatus(p, { root: .8 }, e);
      if (k === 'wild17') p.poison = Math.max(p.poison || 0, 3 * (1 - (p.res || 0)));
      if (k === 'wild09' && !p.blocking) { const dx = Math.sign(x - tx(p)), dy = Math.sign(y - ty(p)); if (open(tx(p) + dx, ty(p) + dy)) moveEnt(p, dx * 8, dy * 8, 5); }   // keelhauled
    }
    if (k === 'wild02') for (const p of G.players) if (on(p) && !p.blocking && !p.aw && open(Math.floor((p.x - DX[e.dir] * 6) / TS), Math.floor((p.y - DY[e.dir] * 6) / TS))) moveEnt(p, -DX[e.dir] * 4, -DY[e.dir] * 4, 5);   // a breath in, toward the mouth
    if (k === 'wild03') { const end = tiles[tiles.length - 1]; if (end) stand(e, end[0], end[1]); }
    if (k === 'wild21') for (const [a, b] of tiles) { if (!floor(a, b)) break; stand(e, a, b); }
    if ((k === 'wild19' || k === 'wild16' && !empty) && tiles.length && floor(tiles[0][0], tiles[0][1])) stand(e, tiles[0][0], tiles[0][1]);
    if (k === 'wild13' || k === 'wild06' && !e.n) for (const [a, b] of tiles) { if (!floor(a, b)) break; stand(e, a, b); }   // the drill runs, the stag leaps
    if (k === 'wild20' && e.pools && !e.n) e.hp = Math.min(e.maxhp, e.hp + 8 * tiles.length);   // what was not taken from it
    if (k === 'wild05' && tiles.length) dropCage(e, tiles[0]);
    if (k === 'wild28' && tiles.length) { const end = tiles[tiles.length - 1]; if (floor(end[0], end[1])) stand(e, end[0], end[1]); }
    e.state = 'sweep'; e.t = RARECFG.strike;
  }
  // the Gallows' cage stays where it fell: break it and the tree is pinned
  function dropCage(e, at, name) {
    clearCage(e); if (!floor(at[0], at[1])) return;
    const c = { id: 'rare', rare: 'cage', tree: e, b: { name: name || 'IRON CAGE' }, x: at[0] * TS + 8, y: at[1] * TS + 8, ttx: at[0], tty: at[1], hp: 24, maxhp: 24, spd: 0, dmg: 0, pts: 0, hw: 6, sz: 1, tier: 1, st: 'move', stT: 0, stun: 0, frz: 0, flash: 0, hc: {}, f: 0, ft: 0, dir: 2, cdA: 0, cdC: 0, aware: false, loot: [], noHurt: 0, shield: 0, fleeT: 0, elite: false, guardian: false };
    G.enemies.push(c); e.cage = c;
  }
  function clearCage(e) { const c = e.cage; if (!c) return; e.cage = null; const i = G.enemies.indexOf(c); if (i >= 0) G.enemies.splice(i, 1); }

  function prowl(e, dt) {
    if (e.rare === 'wild33') remember(e, quarry(e), dt);
    if (e.state === 'walk') {
      e.since += dt; const cx = e.ttx * TS + 8, cy = e.tty * TS + 8, d = Math.hypot(cx - e.x, cy - e.y), step = e.spd * dt, q = quarry(e);
      if (d > step) { e.x += (cx - e.x) / d * step; e.y += (cy - e.y) / d * step; return; }
      e.x = cx; e.y = cy;
      if (!q) return;
      if (e.since >= RARECFG.stalk) return prepare(e, q);
      const far = bfs(tx(q), ty(q), open, 24).dist, at = (x, y) => far[idx(x, y)] < 0 ? 99 : far[idx(x, y)], flee = e.rare === 'wild14';
      const ways = [0, 1, 2, 3].filter(k => open(e.ttx + DX[k], e.tty + DY[k])).sort((a, b) => (at(e.ttx + DX[a], e.tty + DY[a]) - at(e.ttx + DX[b], e.tty + DY[b])) * (flee ? -1 : 1));
      if (ways.length && (flee || at(e.ttx, e.tty) > 2)) { e.dir = ways[0]; e.ttx += DX[e.dir]; e.tty += DY[e.dir]; } else e.dir = toward(e, q);
      return;
    }
    e.t -= dt;
    if (e.state === 'warn' && e.rare === 'wild18' && e.t > .65) { const q = quarry(e); if (q) { e.dir = toward(e, q); const aim = lane(e.ttx, e.tty, e.dir, 4); if (aim.length) e.lane = e.steps[0] = aim; } }   // the needle follows, then locks
    if (e.state === 'warn' && e.rare === 'wild20' && e.pools && !e.n) e.lane = e.lane.filter(([a, b]) => !party().some(p => tx(p) === a && ty(p) === b));   // a pool stood on is gone
    if (e.t > 0) return;
    if (e.state === 'warn') return strike(e);
    if (e.state === 'sweep') { if (++e.n >= e.steps.length) return expose(e); const q = quarry(e); if (e.rare === 'wild33' && q) e.steps[e.n] = echo(e, q); return mark(e, RARECFG.again); }
    e.state = 'walk'; e.since = 0; e.lane = []; e.anchor = null; clearCage(e);
  }

  // one step of the creature itself (monsters.js hands it over)
  function live(e, dt) {
    if (e.rare === 'cage') { e.flash = Math.max(0, e.flash - dt); return; }
    if (e.saw < 0 || e.age < RARECFG.reveal) return;          // the tell: it stands, and is only a shape
    if (e.rare !== 'wild07') return prowl(e, dt);
    if (e.stag > 0) { e.stag -= dt; return; }
    e.since += dt;
    if (e.state === 'open') { e.t -= dt; if (e.t <= 0) { e.state = 'sweep'; e.t = .25; sfx('hammer'); for (const p of G.players) if (p.alive && !p.escaped && e.lane.some(([x, y]) => tx(p) === x && ty(p) === y) && hurt(p, RARECFG.hit, e.x, e.y, null, 'melee', 0, { hp: true }) && p.team === 0 && !p.ai) e.hurtMe = true; } return; }
    if (e.state === 'sweep') { e.t -= dt; if (e.t <= 0) { e.state = 'shut'; e.t = 2 - RARECFG.warn - .25; } return; }
    if (e.state === 'shut') { e.t -= dt; if (e.t <= 0) { e.state = 'walk'; e.since = 0; } return; }
    const cx = e.ttx * TS + 8, cy = e.tty * TS + 8, dx = cx - e.x, dy = cy - e.y, d = Math.hypot(dx, dy), step = e.spd * dt;
    if (d > step) { e.x += dx / d * step; e.y += dy / d * step; } else { e.x = cx; e.y = cy; steer(e); }
  }

  // the core always takes half; while the lid is up it takes it all, and from behind, half as much again
  function soften(e, dmg, sx, sy) {
    if (e.rare === 'cage') return dmg;
    if (e.rare !== 'wild07') return Math.max(1, Math.round(dmg * (e.state === 'open' ? 1.5 : .5)));
    const up = e.state !== 'walk', behind = sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) < 0;
    if (up && behind && !e.staged && e.state !== 'sweep') { e.staged = true; e.stag = 1.2; floatText(e.x, e.y - 18, 'STAGGERED!', 2); }
    return Math.max(1, Math.round(dmg * (up ? behind ? 1.5 : 1 : .5)));
  }

  function fallen(e) {
    if (e.rare === 'cage') { const t = e.tree; t.cage = null; t.human = t.human || e.human; t.steps = []; expose(t); t.t = 2; sfx('hammer'); floatText(t.x, t.y - 18, t.rare === 'wild27' ? 'UNRAVELLED!' : 'PINNED!', 2); return; }
    const S = G.rare; if (!S || S.e !== e) return; S.done = true; S.e = null; clearCage(e);
    G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .6 }, { k: 'ring', x: e.x, y: e.y, t: .5 });
    if (e.hurtMe || e.human) award(e);
  }

  // written to the Keep the moment it happens: losing the stage or the expedition cannot take it back
  function award(e) {
    const p = Expedition.hero, F = p.fw, B = book(F), R = F.run, k = e.rare, D = RARE[k], receipt = F.exp + ':' + R.stage + ':' + k + ':' + G.stage.seed;
    if (B.receipts.includes(receipt)) return; B.receipts.push(receipt); if (B.receipts.length > 200) B.receipts.shift();
    const first = !B.got[k], lv = Math.max(1, Math.min(100, Fellow.entry(p, p.cls).level)), took = Math.round((e.age - 1.2) * 10) / 10;
    B.trophy[k] = (B.trophy[k] || 0) + 1;
    const g = B.got[k] || (B.got[k] = { n: 0, best: took, world: G.worldIdx, exp: F.exp, names: G.players.filter(q => q.team === 0 && !q.ai).map(q => CLASSES[q.cls].name) });
    g.n++; g.best = Math.min(g.best, took);
    let name = null; if (first || Math.random() < .25) { const id = ['u', D.gear, lv, (1 + Math.floor(Math.random() * 2e9)).toString(36)].join('.'), item = gearById(id); if (item) { F.inv.push(id); F.total.legend++; name = item.name; } }
    SaveManager.save(); sfx('win');
    announce(name ? name + ' IS SAFE AT THE KEEP' : D.wax + ' IS SAFE AT THE KEEP', 3.5);
    floatText(e.x, e.y - 22, name || D.wax, 2);
  }

  function watch(e, dt) {
    const S = G.rare, B = book(Expedition.hero.fw), D = RARE[e.rare];
    if (e.saw < 0) {
      e.age = 0; S.wait = (S.wait || 0) + dt;
      if (party().some(p => !p.ai && Math.hypot(p.x - e.x, p.y - e.y) < 7 * TS && (Math.hypot(p.x - e.x, p.y - e.y) < 3 * TS || clear(p, e)))) {
        e.saw = G.time; const s = B.sight[e.rare] || (B.sight[e.rare] = { n: 0, world: G.worldIdx, exp: Expedition.hero.fw.exp });
        s.n++; B.dry = 0; B.last = e.rare; Expedition.hero.fw.run.rare = true; SaveManager.save(); sfx('rune2'); setTimeout(() => sfx('rune_max'), 180);
      } else if (S.wait > RARECFG.unseen) remove(e);
      return;
    }
    e.age += dt;
    if (e.age >= 1.2 && !e.named) { e.named = true; floatText(e.x, e.y - 22, D.name, 2); }
    if (e.age >= 1.2 + RARECFG.seen) { floatText(e.x, e.y - 18, 'IT IS GONE', 2); remove(e); }
  }
  function remove(e) { clearCage(e); const i = G.enemies.indexOf(e); if (i >= 0) G.enemies.splice(i, 1); G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .6 }); G.rare.e = null; G.rare.done = true; }

  // ---------- the gear they guard: Quest only, one stage at a time, timed by the maze clock ----------
  function gear() {
    const hero = Expedition.hero; if (!hero || online()) return;
    for (const p of G.players) {
      if (p.team !== 0) continue;
      if (p.kin === undefined) { p.kin = p.speed; p.rg = new Set(Equip.worn(Fellow.entry(hero, p.cls)).map(g => g.id.split('.')).filter(q => q[0] === 'u' && RARE[q[1]]).map(q => q[1])); p.rc = {}; }
      step(p);
      if (p.rg.has('wild26')) { const here = Math.round(p.x) + ',' + Math.round(p.y); if (p.rc.at !== here) { p.rc.at = here; p.rc.from = G.time; } else if (G.time - p.rc.from >= 2 && !(p.rc.lockCd > G.time)) p.rc.lock = G.time + 3; }
      if (['wild07', 'wild03', 'wild16', 'wild19'].some(k => p.rg.has(k))) p.speed = p.kin * (p.rg.has('wild07') && party().some(q => q !== p && Math.hypot(q.x - p.x, q.y - p.y) <= 2 * TS + 4) ? 1 + .06 : 1) * (p.rc.sprint > G.time ? 1.08 : 1) * (p.rc.flight > G.time ? 1.12 : 1) * (p.rc.waltz > G.time ? 1.08 : 1);
    }
  }
  // which way the last whole tile went: the Reflection copies it, and Afterstep waits for a sharp turn after a run
  function step(p) {
    const x = tx(p), y = ty(p), was = p.rc.tile; p.rc.tile = [x, y]; if (!was || x === was[0] && y === was[1]) return;
    const dx = x - was[0], dy = y - was[1]; if (Math.abs(dx) + Math.abs(dy) !== 1) { p.rc.run = 0; return; }
    const d = dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0, old = p.lastStep;
    if (p.rg.has('wild03') && p.rc.run >= 5 && (d - old + 4) % 2 === 1 && !(p.rc.stepCd > G.time)) { p.rc.sprint = G.time + 1; p.rc.stepCd = G.time + 6; }
    if (p.rg.has('wild09') && old !== undefined && (d - old + 4) % 2 === 1) p.rc.corner = G.time + 3;
    p.rc.run = d === old ? (p.rc.run || 0) + 1 : 1; p.lastStep = d;
    if (p.rg.has('wild06') && (p.rc.clean = (p.rc.clean || 0) + 1) >= 6 && ready(p, 'mileCd', 5)) { p.rc.clean = 0; p.mana = Math.min(100, p.mana + 3); }
  }
  // what answers a blow that is about to land, asked by hurt()
  const guard = (p, n) => { if (!(p.shieldBreak > 0)) p.shieldE = Math.min(p.shieldMax, p.shieldE + n); };
  const ready = (p, what, rest) => { if (p.rc[what] > G.time) return false; p.rc[what] = G.time + rest; return true; };
  const monster = (env, owner) => !env && !(owner && (owner.isPlayer || owner.minion));
  function taken(p, d, env, owner, kind, sx, sy) {
    p.rc.clean = 0;
    if (p.rg.has('wild21') && ready(p, 'lampCd', 10)) p.rc.lamp = G.time + 2;
    if (p.rg.has('wild24') && monster(env, owner) && DX[p.dir] * (sx - p.x) + DY[p.dir] * (sy - p.y) < 0 && ready(p, 'backCd', 9)) d = Math.max(1, Math.round(d * .8));
    if (p.rg.has('wild04') && !env && ['arrow', 'bolt', 'ball', 'ice'].includes(kind) && ready(p, 'choirCd', 6)) guard(p, 6);
    if (p.rg.has('wild16') && !p.rc.flown && p.hp - d > 0 && p.hp - d < p.maxhp * .4) { p.rc.flown = true; p.rc.flight = G.time + 4; }
    if (p.rg.has('wild01') && kind === 'fire') {
      if (p.rc.fire > G.time) { p.rc.fire = 0; d = Math.max(1, Math.round(d * .5)); }
      else if (!(p.rc.fireCd > G.time)) { p.rc.fire = G.time + 3; p.rc.fireCd = G.time + 10; }
    }
    if (p.rg.has('wild32') && p.rc.brace > G.time && monster(env, owner)) d = Math.max(1, Math.round(d * .85));
    return d;
  }
  // a blow stopped or blunted by a raised guard
  function blocked(p, kind) {
    if (p.shieldBreak > 0) return;
    if (p.rg.has('wild25') && ready(p, 'hingeCd', 4)) p.rc.hinge = G.time + 2;
    if (p.rg.has('wild10') && ['arrow', 'bolt', 'ball', 'ice', 'cannon'].includes(kind) && !(p.rc.broadCd > G.time)) p.rc.broad = G.time + 3;
  }
  // how long the rest after a main attack lasts
  function pace(p, slot) { if (slot === 'charged' && p.rc) p.rc.shift = 0; if (slot !== 'normal' && slot !== 'charged' || !(p.rc && p.rc.hinge > G.time)) return 1; p.rc.hinge = 0; return .9; }
  // the first root a monster lands each stage only slows, for as long as it would have held
  function rooted(p, src, time) { if (!p.rg.has('wild27') || p.rc.laced || !src || src.isPlayer || src.minion) return false; p.rc.laced = true; p.rc.laceT = G.time + time; return true; }
  const drag = p => p.rc && p.rc.laceT > G.time ? .7 : 1;
  // Shift Cap: a broken crate, then a quicker charge
  function crate(p) { if (p.rg && p.rg.has('wild13') && ready(p, 'shiftCd', 8)) p.rc.shift = G.time + 5; }
  const charge = p => p.rc && p.rc.shift > G.time && !p.aw ? .9 : 1;
  function shoved(p) { if (p.rg.has('wild32') && !(p.rc.braceCd > G.time)) { p.rc.brace = G.time + 2; p.rc.braceCd = G.time + 8; } }
  const plainFoe = e => ordinary(e) && !e.rare && !e.summoned && e.vg === undefined && e.my === undefined && !(e.lord >= 0);
  // Lung of Brass: a charged blow that lands sends an ordinary monster one tile farther
  function charged(p, e, sx, sy) { if (p.rg.has('wild02') && plainFoe(e) && !(p.rc.pushCd > G.time)) { p.rc.pushCd = G.time + 5; knockback(e, sx, sy, 1); } }
  // Union Dues: the first ordinary kill soon after a chest pays into the Keep, never into the score
  function chest(p) {
    if (p.rg.has('wild14')) p.rc.chest = G.time + RARECFG.chest;
    if (p.rg.has('wild05') && ready(p, 'rootCd', 12)) for (const e of G.enemies) if (plainFoe(e) && Math.hypot(e.x - p.x, e.y - p.y) <= 2 * TS && sightClear(tx(p), ty(p), tx(e), ty(e))) applyStatus(e, { root: 1 });
  }
  function gold(p) { if (p.rg.has('wild11') && ready(p, 'goldCd', 8)) guard(p, 5); }
  // the warrior's own tap and charged blows, counted once for each attack however many it strikes
  const ownBlow = (atk, e) => !e.isPlayer && !e.minion && !e.summoned && e.rare !== 'cage' && !atk.U && !atk.ab.guard_ && atk.ab.slot !== 'equip' && (atk.ab.cat === 'normal' || atk.ab.cat === 'charged');
  function main(p, atk, e) {
    if (!ownBlow(atk, e) || atk.cast || atk.hit.rareMain) return; atk.hit.rareMain = true;
    if (p.rg.has('wild09') && !atk.ab.skill && p.rc.corner > G.time && !(p.rc.dragCd > G.time) && plainFoe(e) && e.hp > 0) {
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : 3) : (dy >= 0 ? 2 : 0), a = tx(e) + DX[d], b = ty(e) + DY[d];
      if (Math.hypot(dx, dy) > TS && (a !== tx(p) || b !== ty(p))) { knockback(e, e.x - DX[d] * TS, e.y - DY[d] * TS, 1); p.rc.dragCd = G.time + 6; p.rc.corner = 0; }
    }
    if (p.rg.has('wild19') && !atk.ab.skill && (atk.ab.g === 'melee' || atk.ab.g === 'cleave')) { p.rc.steps = (p.rc.steps || 0) + 1; if (p.rc.steps >= 3 && ready(p, 'waltzCd', 6)) { p.rc.steps = 0; p.rc.waltz = G.time + 2; } }
    if (p.rg.has('wild08')) { p.rc.eight = (p.rc.eight || 0) + 1; if (p.rc.eight % 8 === 0) guard(p, 8); }
    if (p.rg.has('wild28')) p.rc.last = { e, atk };
    if (p.rg.has('wild10') && p.rc.broad > G.time && plainFoe(e)) {
      const o = G.enemies.find(q => q !== e && plainFoe(q) && q.hp > 0 && Math.hypot(q.x - e.x, q.y - e.y) <= 3 * TS);
      if (o) { p.rc.broad = 0; p.rc.broadCd = G.time + 6; G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: o.x, y1: o.y, t: .2 }); hurtMonster(o, Math.max(1, Math.round((G.lastHit ? G.lastHit.dmg : 12) * .25)), e.x, e.y, p, 'melee', 0, { hp: true }); }
    }
    if (p.rg.has('wild29') && p.mana < 25 && ready(p, 'darkCd', 2)) p.mana = Math.min(100, p.mana + 2);
  }
  // Vacant Hand: a little more against monsters while the other hand is empty
  function power(p, atk, e) {
    if (!ownBlow(atk, e) || atk.ab.skill) return 0; let k = p.rg.has('wild33') && p.weapons.length < 2 ? .06 : 0;
    // Reed Needle: at two tiles
    if (p.rg.has('wild18') && Math.abs(Math.hypot(e.x - p.x, e.y - p.y) / TS - 2) < .26) k += .1;
    // Threadlock: the charged blow gathered after standing still
    if (p.rg.has('wild26') && atk.ab.cat === 'charged') { if (!atk.locked && p.rc.lock > G.time) { atk.locked = true; p.rc.lock = 0; p.rc.lockCd = G.time + 6; } if (atk.locked) k += .12; }
    // Spindle: the second of two blows on different monsters
    if (p.rg.has('wild28')) { if (!atk.spun && p.rc.last && p.rc.last.e !== e && p.rc.last.atk !== atk && ready(p, 'spinCd', 3)) atk.spun = e; if (atk.spun === e) k += .08; }
    return k;
  }
  // Deep Light: after a blow, corner marks on the ordinary monsters close by
  function reveal(p, see) {
    if (!p.rg.has('wild21') || !(p.rc.lamp > G.time) || !p.alive) return;
    for (const e of G.enemies) if (plainFoe(e) && e.hp > 0 && see(tx(e), ty(e)) && Math.hypot(e.x - p.x, e.y - p.y) <= 4 * TS) { const x = Math.round(e.x), y = Math.round(e.y); for (const [c, w] of [[G.pal[0], 2], [G.pal[2], 1]]) { rectF(c, x - 7, y - 7, 5, w); rectF(c, x - 7, y - 7, w, 5); rectF(c, x + 3, y + 6, 5, w); rectF(c, x + 7, y + 2, w, 5); } }
  }
  function wages(p, e) {
    if (p.rg.has('wild20') && p.alive && p.hp < p.maxhp * .5 && plainFoe(e) && ready(p, 'cellarCd', 6)) p.hp = Math.min(p.maxhp, p.hp + 4);
    const hero = Expedition.hero; if (!p.rg.has('wild14') || !(p.rc.chest > G.time) || !plainFoe(e) || !hero || !hero.fw.run) return;
    const R = hero.fw.run, paid = (R.wages || (R.wages = {}))[R.stage] || 0; if (paid >= RARECFG.wages) return;
    p.rc.chest = 0; R.wages[R.stage] = paid + RARECFG.wage; hero.fw.bank += RARECFG.wage; hero.gold = hero.fw.bank; SaveManager.save(); floatText(p.x, p.y - 22, '+' + RARECFG.wage + ' GOLD', 2);
  }

  function tick(dt) {
    gear();
    const S = G.rare; if (!S || S.done || G.over) return;
    if (S.e) return watch(S.e, dt);
    if (G.time < S.at) return;
    const left = G.dur + G.bonusTime - G.time;
    if (!S.forced && (left < RARECFG.need || G.time > S.at + RARECFG.retry)) { S.done = true; return; }
    if (!spawn()) S.at = G.time + 2;
  }
  // an expedition stage that ended without one counts towards the next
  function stageOver() { if (!Expedition.hero || !G.rare || mode() !== 'normal') return; const B = book(Expedition.hero.fw); B.stages = (B.stages || 0) + 1; if (!(G.rare.e && G.rare.e.saw >= 0) && !Expedition.hero.fw.run.rare) B.dry++; }

  // ---------- its picture: 24 wide, in the world's own inks ----------
  function draw(e) {
    const pal = G.pal, X = Math.round(e.x), Y = Math.round(e.y), side = e.dir === 0 || e.dir === 2, walking = e.state === 'walk' && e.age >= 1.2, step = walking ? Math.floor(G.time * 6) % 2 : 0;
    if (e.saw >= 0 && e.age > 1.2 + RARECFG.seen - 5 && Math.floor(G.time * 10) % 2) return;
    if (e.rare === 'cage') return cageArt(e, pal, X, Y);
    if (e.rare !== 'wild07') return beast(e, pal, X, Y);
    if (e.state === 'open') { const on = Math.floor(G.time * 10) % 2; for (const [x, y] of e.lane) { const a = x * TS, b = y * TS; rectF(pal[on ? 2 : 1], a + 1, b + 1, 5, 2); rectF(pal[on ? 2 : 1], a + 1, b + 1, 2, 5); rectF(pal[on ? 2 : 1], a + 10, b + 13, 5, 2); rectF(pal[on ? 2 : 1], a + 13, b + 10, 2, 5); rectF(pal[on ? 2 : 1], a + 6, b + 6, 4, 4); } }
    for (let i = 0; i < 4; i++) { const fx = X - 11 + i * 6, up = (i + step) % 2; rectF(pal[2], fx, Y + 4 - up, 2, 3); rectF(pal[2], fx + 3, Y + 4 - (1 - up) * step, 2, 3); rectF(pal[1], fx - 1, Y + 7 - up, 3, 1); }
    rectF(pal[0], X - 13, Y - 7, 26, 12); rectF(pal[1], X - 12, Y - 6, 24, 10); rectF(pal[1], X - 9, Y - 8, 14, 2);
    rectF(pal[0], X - 11, Y - 4, 22, 1); rectF(pal[2], X - 1, Y - 3, 2, 6); rectF(pal[2], X - 3, Y - 2, 6, 2);
    for (const hx of [-9, -5, 6, 9]) rectF(pal[2], X + hx, Y + 1, 2, 2);
    if (e.state !== 'walk') { rectF(pal[0], X - 12, Y - 13, 24, 5); rectF(pal[1], X - 11, Y - 12, 22, 3); rectF(pal[0], X - 10, Y - 8, 20, 3); rectF(pal[2], X - 5, Y - 8, 2, 2); rectF(pal[2], X + 3, Y - 8, 2, 2); }
    if (e.state === 'open' || e.state === 'sweep') {
      const reach = e.state === 'sweep' ? e.lane.length * TS : 9, dx = DX[e.dir], dy = DY[e.dir];
      for (let k = 6; k < reach + 6; k += 5) rectF(pal[2], X + dx * k - 2 + (dx ? 0 : (k % 10 ? 1 : -1)), Y - 3 + dy * k - 2 + (dy ? 0 : (k % 10 ? 1 : -1)), 4, 4);
      const hx = X + dx * (reach + 7), hy = Y - 3 + dy * (reach + 7); rectF(pal[2], hx - 4, hy - 4, 8, 8); for (let f = -1; f <= 1; f++) rectF(pal[2], hx + dx * 5 + (dx ? 0 : f * 4) - 1, hy + dy * 5 + (dy ? 0 : f * 4) - 1, side && dy ? 2 : 3, 3);
    }
    if (e.flash > 0) { rectF(pal[2], X - 12, Y - 7, 24, 2); }
    bar(e, pal, X, Y);
  }
  function bar(e, pal, X, Y) { if (e.named) { const k = e.hp / e.maxhp; rectF(pal[0], X - 10, Y - 17, 20, 3); rectF(pal[2], X - 9, Y - 16, Math.max(1, Math.round(18 * k)), 1); } }

  function cageArt(e, pal, X, Y) { if (e.tree.rare === 'wild27') { rectF(pal[2], X - 6, Y - 6, 12, 12); rectF(pal[0], X - 4, Y - 4, 8, 8); rectF(pal[1], X - 3, Y - 3, 6, 6); rectF(pal[e.flash > 0 ? 0 : 2], X - 1, Y - 4, 2, 8); rectF(pal[e.flash > 0 ? 0 : 2], X - 4, Y - 1, 8, 2); return; } rectF(pal[2], X - 6, Y - 6, 12, 12); rectF(pal[0], X - 4, Y - 4, 8, 8); for (const i of [-3, 0, 3]) rectF(pal[e.flash > 0 ? 2 : 1], X + i, Y - 4, 1, 8); }
  // the marked floor first: a cross on each tile that is about to be struck, a block while it is
  function beast(e, pal, CX, CY) {
    if (e.state === 'warn' || e.state === 'sweep') for (const [x, y] of e.lane) { const a = x * TS, b = y * TS; const dim = feint(e), q = (dx, dy, w, h, c) => rectF(pal[c], a + dx, b + dy, w, h);
      if (e.state === 'sweep' && !dim) { q(2, 2, 12, 12, 2); q(5, 5, 6, 6, 0); }
      else if (e.rare === 'wild20' && dim) { q(3, 6, 10, 4, 1); q(5, 4, 6, 8, 1); q(7, 6, 3, 3, 2); }
      else if (e.rare === 'wild06') { q(6, 5, 4, 6, 1); q(4, 4, 3, 3, 2); q(9, 3, 3, 4, 2); }
      else if (e.rare === 'wild25') { q(2, 4, 12, 2, dim ? 1 : 2); for (const i of [3, 7, 11]) q(i, 7, 2, 5, 2); }
      else if (e.rare === 'wild27') { q(2, 2, 12, 1, 2); q(2, 12, 12, 1, 2); q(7, 2, 1, 11, 1); q(5, 6, 5, 2, 1); }
      else if (e.rare === 'wild17') { q(2, 2, 12, 2, 1); q(2, 12, 12, 2, 1); q(2, 4, 2, 8, 1); q(12, 4, 2, 8, 1); q(6, 6, 4, 4, 2); }
      else if (e.rare === 'wild19') { q(3, 5, 4, 7, 2); q(9, 3, 4, 7, 2); }
      else if (e.rare === 'wild33') { q(3, 3, 10, 1, 2); q(3, 12, 10, 1, 2); q(3, 4, 1, 8, 2); q(12, 4, 1, 8, 2); q(7, 7, 2, 2, 1); }
      else for (let i = 3; i < 13; i++) { q(i, i, 2, 2, dim ? 1 : 2); q(15 - i, i, 2, 2, dim ? 1 : 2); }
      if (e.state === 'sweep' && e.rare === 'wild24') { q(4, 5, 8, 6, 1); q(7, 5, 1, 6, 2); } }
    const X = CX - 12, Y = CY - 12, ink = e.flash > 0 ? 1 : 2, up = e.state === 'open', step = e.state === 'walk' && e.age >= 1.2 ? Math.floor(G.time * 8) % 2 : 0;
    const r = (x, y, w, h, c) => rectF(pal[c], X + x, Y + y, w, h);
    if (e.rare === 'wild01') {
      for (let i = 0; i < 4; i++) { const y = 5 + i * 4; r(0, y + step, 7, 2, ink); r(17, y + 1 - step, 7, 2, ink); r(1, y, 2, 4, 1); r(21, y, 2, 4, 1); }
      r(5, 3, 14, 18, ink); r(6, 5, 12, 14, 1); for (let i = 0; i < 3; i++) { r(6, 6 + 4 * i, 12, 1, 0); r(8 + 4 * (i % 2), 7 + 4 * i, 1, 3, 0); }
      if (up) { r(8, 14, 8, 6, 0); r(10, 15, 4, 4, 2); }
    } else if (e.rare === 'wild02') {
      r(10, 1, 4, 21, ink); for (let i = 0; i < 4; i++) { const y = 3 + i * 4; r(4, y, 16, 2, ink); r(2, y + 1, 3, 3, 1); r(19, y + 1, 3, 3, 1); }
      r(8, 4, 8, 12, 0); r(9, 6, 6, 8, 1); if (up || e.state === 'warn') r(10, 8, 4, 4, 2);
    } else if (e.rare === 'wild03') {
      const s = e.state === 'warn' ? 2 : step; r(7 + s, 2, 10, 7, ink); r(5 + s, 9, 14, 9, 1); r(7 + s, 18, 4, 5, ink); r(13 + s, 18, 4, 5, ink); r(9 + s, 5, 2, 2, 0); r(14 + s, 5, 2, 2, 0); r(2, 11, 4, 1, 2); r(1, 15, 3, 1, 1);
      if (up) { r(11, 0, 1, 24, 0); r(8, 10, 7, 1, 0); }
    } else if (e.rare === 'wild14') {
      for (let i = 0; i < 6; i++) { const a = 2 + i * 4; r(a, 17 + (i + step) % 2, 2, 5, ink); r(a - 1, 20, 3, 1, 1); }
      r(1, 4, 22, 14, ink); r(2, 6, 20, 10, 1); r(2, 10, 20, 2, 0); r(9, 8, 6, 6, ink); r(11, 10, 2, 3, 0); if (up) r(3, 5, 18, 5, 0);
    } else if (e.rare === 'wild04') {
      r(1, 16, 21, 5, 1); r(18, 10, 4, 8, ink); r(17, 8, 2, 4, ink); r(22, 8, 2, 5, ink); r(3, 5, 14, 13, ink); r(6, 2, 8, 17, ink); r(2, 9, 17, 5, ink);
      for (const [a, b] of [[6, 5], [10, 5], [5, 10], [10, 10], [14, 10]]) { r(a, b, 3, 4, 1); r(a + 1, b, 1, 3, 0); } r(9, 8, 3, 4, 2); if (up) r(5, 18, 8, 3, 2);
    } else if (e.rare === 'wild05') {
      r(9, 6, 6, 14, ink); r(7, 3, 10, 9, 1); r(2, 4, 20, 3, ink); r(5, 1, 14, 5, ink); r(6, 20, 5, 3, ink); r(14, 20, 5, 3, ink); r(11, 12, 2, 5, 0);
      for (let i = 0; i < 3; i++) { const a = 1 + i * 8, b = 8 + (i + step) % 2; r(a + 2, 6, 1, 3, 1); r(a, b, 6, 7, ink); r(a + 1, b + 1, 4, 5, 0); r(a + 2, b + 1, 1, 5, 1); r(a + 4, b + 1, 1, 5, 1); } if (up) r(10, 14, 4, 3, 2);
    } else if (e.rare === 'wild08') {
      [[9, 0], [17, 3], [19, 10], [16, 18], [7, 19], [0, 13], [1, 5]].forEach(([a, b], i) => { r(a, b, 5, 5, (i + step) % 3 === 0 ? 1 : ink); r(a + 1, b + 1, 1, 1, 0); r(a + 3, b + 1, 1, 1, 0); r(a + 1, b + 4, 3, 1, 0); });
      r(9 + step, 8, 5, 9, 1); r(8 + step, 11, 7, 5, 1); r(11 + step, 9, 1, 2, 0); if (up) r(10, 13, 4, 3, 2);
    } else if (e.rare === 'wild11') {
      r(6, 3, 12, 3, ink); r(8, 6, 8, 3, 1); r(5, 9, 14, 10, ink); r(7, 11, 10, 6, 1); r(10, 10, 4, 8, 0);
      for (let i = 0; i < 5; i++) { const a = 1 + i * 5, b = 20 + (i + step) % 2; r(a, b, 3, 3, 1); r(a + 1, b - 1, 1, 5, ink); } if (up) r(9, 4, 6, 2, 0);
    } else if (e.rare === 'wild16') {
      r(8, 3, 8, 16, ink); r(6, 7, 12, 9, ink); r(10, 1, 4, 17, ink); r(0, 4 + step * 3, 6, 4, 1); r(2, 7 + step, 5, 6, ink); r(17, 7 + step, 5, 6, ink); r(18, 4 + step * 3, 6, 4, 1);
      r(10, 6, 2, 4, 0); r(12, 10, 3, 2, 0); r(10, 12, 2, 4, 0); r(8, 18, 8, 3, 1); if (up) r(10, 8, 3, 4, 1);
    } else if (e.rare === 'wild29') {
      r(8, 0, 8, 2, ink); r(2, 5, 4, 3, ink); r(18, 5, 4, 3, ink); r(0, 9, 2, 6, ink); r(22, 9, 2, 6, ink); r(4, 16, 3, 4, ink); r(17, 16, 3, 4, ink); r(9, 22, 6, 2, ink);
      r(7, 4, 10, 16, 1); r(4, 7, 16, 10, 1); r(8, 7, 8, 10, 0); r(6, 9, 12, 6, 0); if (up) { r(11, 6, 2, 12, 2); r(8, 11, 8, 2, 2); }
    } else if (e.rare === 'wild09') {
      r(9, 1, 6, 6, ink); r(11, 2, 2, 3, 0); r(10, 7, 4, 12, ink); r(3, 10, 18, 3, 1); r(0, 12, 4, 6, ink); r(20, 12, 4, 6, ink); r(2, 17, 20, 3, ink); r(5, 20, 14, 2, 1); r(10, 13, 4, 4, 0);
      if (up) { r(10, 13, 4, 4, 2); r(17, 20, 3, 3, 0); }
      if (e.state === 'warn') for (const [a, c] of e.lane) rectF(pal[1], a * TS + 7, c * TS + 7, 2, 2);
    } else if (e.rare === 'wild17') {
      r(8, 0, 8, 3, ink); r(5, 3, 14, 4, ink); r(3, 7, 18, 13, 1); r(6, 8, 12, 11, ink); r(8, 10, 8, 8, 0); r(10, 11 + step, 4, 5, 1); r(9, 16 + step, 6, 1, 1);
      r(3, 12, 2, 8, ink); r(19, 13, 2, 7, ink); r(6, 20, 4, 3, ink); r(14, 20, 4, 3, ink); if (up) r(10, 14, 4, 4, 2);
    } else if (e.rare === 'wild19') {
      r(6, 2, 12, 3, ink); r(8, 5, 8, 3, 1); r(5, 8, 14, 10, 1); r(6, 8, 3, 10, ink); r(15, 8, 3, 10, ink); r(10, 9, 4, 8, 0);
      r(0, 9 + step, 5, 5, ink); r(19, 10 - step, 5, 5, ink); r(6, 18, 4, 5, ink); r(14, 18, 4, 5, ink); if (up) r(10, 11, 4, 4, 2);
    } else if (e.rare === 'wild21') {
      r(3, 8, 18, 12, ink); r(1, 12, 22, 7, 1); r(4, 13, 16, 4, 0); for (let i = 0; i < 4; i++) { r(5 + i * 4, 12, 2, 2, ink); r(5 + i * 4, 16, 2, 2, ink); }
      r(5, 9, 3, 2, 0); r(16, 9, 3, 2, 0); r(11, 1, 2, 8, 1); r(8, 0, 8, 5, ink); r(10, 1, 4, 3, up ? 2 : 1);
    } else if (e.rare === 'wild24') {
      r(3, 2, 18, 20, ink); r(5, 4, 14, 16, 0); r(6, 5, 3, 6, 1); r(10, 4, 3, 7, ink); r(14, 5, 3, 6, 1); r(5, 12, 14, 2, ink); r(6, 15, 12, 4, 1); r(5, 21, 3, 2, ink); r(16, 21, 3, 2, ink); if (up) r(6, 14, 12, 5, 0);
    } else if (e.rare === 'wild33') {
      r(6 + step, 1, 12, 2, ink); r(6, 3, 2, 5, ink); r(16, 3, 2, 4, 1); r(8, 7, 8, 2, ink); r(3, 9, 5, 3, 1); r(16, 9, 5, 3, ink); r(5, 12, 2, 5, ink); r(17, 12, 2, 5, 1); r(7, 18, 4, 4, ink); r(13, 18, 4, 4, ink); r(9, 11, 6, 5, up ? 2 : 0);
    } else if (e.rare === 'wild06') {
      r(7, 9, 13, 9, ink); r(16, 5, 6, 7, ink); r(3, 6, 4, 4, 1); r(13, 0, 2, 8, 1); r(20, 0, 2, 6, 1); r(11, 1, 5, 2, 2); r(19, 2, 5, 2, 2); r(5, 2, 5, 2, 1); r(5, 4, 2, 5, 1); r(19, 7, 2, 2, 0);
      for (let i = 0; i < 4; i++) r(7 + i * 3, 17, 2, 5 + (i + step) % 2, ink); if (up) r(10, 10, 5, 4, 1);
    } else if (e.rare === 'wild13') {
      r(4, 5, 16, 12, ink); r(6, 3, 12, 3, 1); r(7, 7, 10, 7, 0); for (let i = 0; i < 4; i++) r(7 + i * 3, 8 + (i + step) % 2, 2, 5, 1);
      r(9, 17, 3, 5, ink); r(15, 17, 3, 5, ink); r(1, 8, 5, 6, 1); r(20, 8, 4, 6, 1); if (up) r(10, 10, 4, 2, 2);
    } else if (e.rare === 'wild18') {
      r(10, 3, 4, 16, ink); r(6, 4, 4, 12, 1); r(14, 4, 4, 12, 1); r(3, 6 + step, 5, 6, ink); r(16, 6 + step, 5, 6, ink);
      r(8, 1, 8, 4, ink); r(10, 5, 4, 3, 0); r(11, 18, 2, 6, 2); r(8, 12, 2, 5, 1); r(14, 12, 2, 5, 1); if (up) r(10, 7, 4, 5, 2);
    } else if (e.rare === 'wild20') {
      r(5, 3, 14, 17, ink); r(7, 5, 10, 13, 1); r(5, 7, 14, 2, 0); r(5, 14, 14, 2, 0); r(0, 6 + step, 5, 8, 1); r(19, 6 + step, 5, 8, 1); r(8, 17, 8, 4, 0);
      for (let i = 0; i < 4; i++) r(8 + 2 * i, 17, 1, 2, ink); if (up) r(9, 10, 6, 4, 2);
    } else if (e.rare === 'wild10') {
      r(11, 0, 2, 9, ink); r(6, 1, 5, 5, 1); r(13, 2, 5, 4, ink); r(3, 8, 18, 4, ink); r(1, 7, 3, 3, 1); r(20, 7, 3, 3, 1); r(6, 12, 12, 7, 1); r(8, 13, 2, 2, ink); r(14, 13, 2, 2, ink); r(10, 16, 4, 1, 0);
      r(0, 13 + step, 5, 4, ink); r(19, 14 - step, 5, 4, ink); for (let i = 0; i < 3; i++) { r(5 + i * 5, 19, 2, 3 + (i + step) % 2, 1); } r(5, 9, 3, 2, 0); r(16, 9, 3, 2, 0); if (up) r(10, 17, 4, 3, 2);
    } else if (e.rare === 'wild25') {
      r(3, 2, 18, 19, ink); r(5, 4, 14, 14, 0); r(5, 4, 14, 2, 1); for (let i = 0; i < 4; i++) r(6 + 3 * i, up ? 4 : 6, 1, up ? 7 : 12, ink);
      r(1, 5, 3, 4, 1); r(20, 5, 3, 4, 1); r(4, 20 - step, 5, 3, ink); r(15, 20 - (1 - step) * (e.state === 'walk' ? 1 : 0), 5, 3, ink); if (up) { r(2, 10, 3, 4, 2); r(19, 10, 3, 4, 2); }
    } else if (e.rare === 'wild26') {
      r(9, 8, 6, 4, ink); r(11, 9, 2, 2, 0); r(10, 12, 4, 10, ink); for (let i = 0; i < 4; i++) r(9, 13 + i * 2 + step, 6, 1, 1);
      const out = e.state === 'warn' || e.state === 'sweep' ? 3 : 0; for (const [a, b, w, h] of [[2, 3, 6, 2], [16, 3, 6, 2], [0, 12, 2, 6], [22, 12, 2, 6], [3, 20, 5, 2], [16, 20, 5, 2]]) r(a + (a < 12 ? -out : out), b + (b < 12 ? -out : out) + step, w, h, up ? 1 : ink); if (up) r(10, 8, 4, 4, 2);
    } else if (e.rare === 'wild27') {
      r(6, 3, 12, 12, ink); r(8, 5, 8, 8, 1); r(10, 7, 4, 4, 0); r(8, 15, 8, 6, ink); for (let i = 0; i < 3; i++) { const y = 5 + 5 * i; r(0, y + step, 7, 1, ink); r(17, y + step, 7, 1, ink); r(1, y + step, 1, 3, 1); r(22, y + step, 1, 3, 1); } if (up) r(10, 8, 4, 4, 2);
    } else if (e.rare === 'wild28') {
      if (e.anchor) { const a = e.anchor[0] * TS + 8, c = e.anchor[1] * TS - 4; for (let k = 0; k <= 8; k++) rectF(pal[1], Math.round(a + (CX - a) * k / 8) - 1, Math.round(c + (CY - 10 - c) * k / 8) - 1, 2, 2); rectF(pal[2], a - 3, c - 3, 6, 4); }
      r(5, 0, 14, 3, ink); r(8, 3, 8, 4, 1); r(5, 7, 14, 2, ink); r(9, 9, 2, 4, ink); r(13, 9, 2, 4, ink); r(8, 13, 8, 5, ink); r(5 - step, 13, 3, 2, 1); r(16 + step, 13, 3, 2, 1); r(8, 18, 8, 6, ink); r(10, 20, 1, 1, 0); r(13, 20, 1, 1, 0); r(10, 18, 4, 1, 0); if (up) r(9, 3, 6, 4, 2);
    } else {
      if (e.anchor) { const a = e.anchor[0] * TS + 8, c = e.anchor[1] * TS + 8; rectF(pal[1], a - 1, c - 8, 2, 16); rectF(pal[2], a - 5, c - 8, 10, 2); rectF(pal[2], a - 4, c + 6, 8, 2); }
      r(4, 8, 14, 8, ink); r(15, 3, 6, 10, ink); r(20, 4, 3, 3, 1); r(16, 1, 2, 4, 2); r(2, 8, 3, 6, 1); for (let i = 0; i < 4; i++) r(5 + 3 * i, 15, 2, 5 + (i + step) % 2, ink); r(16, 6, 2, 2, 0); r(8, 9, 6, 4, 1);
    }
    bar(e, pal, CX, CY);
  }

  // every sighting on this device, from all three saved campaigns
  function sightings() {
    const out = {};
    for (const i of [0, 1, 2]) { const p = Characters.get(i), B = p && p.fw && p.fw.rare; if (!B) continue;
      for (const k in B.sight) if (RARE[k]) { const o = out[k] || (out[k] = { seen: 0, beaten: 0, best: 0, wax: 0, first: B.sight[k], got: null }); o.seen += B.sight[k].n; const g = B.got[k]; if (g) { o.beaten += g.n; o.wax += B.trophy[k] || 0; o.best = o.best ? Math.min(o.best, g.best) : g.best; o.got = o.got || g; } } }
    return out;
  }
  return { setup, tick, live, draw, soften, fallen, stageOver, sightings, mode, taken, shoved, charged, chest, wages, gold, main, power, reveal, blocked, pace, rooted, drag, crate, charge };
})();
