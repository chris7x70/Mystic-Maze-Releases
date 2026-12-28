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
  wild10: { name: 'THE POWDER SAINT', world: 4, hp: 126, spd: 33, hit: 27, rest: 2.5, gear: 'wild10', wax: 'BLACK WICK', tell: 'A POWDER KEG WALKS, AND ITS FUSE IS ALREADY LIT.', hint: 'THE FUSE IS HARMLESS. GET CLEAR OF WHERE IT ENDS.' },
  wild12: { name: 'THE SANDGLASS COLOSSUS', world: 5, hp: 158, spd: 25, hit: 22, rest: 2.5, gear: 'wild12', wax: 'GOLDEN SAND', tell: 'AN HOURGLASS ON STONE LEGS IS RUNNING BACKWARDS.', hint: 'STAY IN THE MIDDLE, THEN STEP ASIDE.' },
  wild15: { name: 'THE CINDER WYRM', world: 7, hp: 148, spd: 34, hit: 26, rest: 2.6, fire: 1, gear: 'wild15', wax: 'MOLT SCALE', tell: 'A SMALL DRAGON SHEDS SCALES THAT STILL GLOW.', hint: 'BOTH SIDES BURN FIRST, THEN THE MIDDLE.' },
  wild22: { name: 'THE PEARL BASTION', world: 10, hp: 166, spd: 22, hit: 24, rest: 2.3, gear: 'wild22', wax: 'TIDE PEARL', tell: 'A CRAB HOLDS TWO CLAWS UP LIKE TOWER SHIELDS.', hint: 'GUARD A CLAW AND IT STAYS OPEN LONGER.' },
  wild23: { name: 'THE SPELL EATER', world: 11, hp: 120, spd: 38, hit: 19, rest: 2.5, gear: 'wild23', wax: 'EMPTY RUNE', tell: 'RUNE STONES CIRCLE A HOLE WHERE A CASTER WAS.', hint: 'ITS MARKS DRINK MANA. FIGHT BETWEEN THEM.' },
  wild25: { name: 'THE MARCHING DOOR', world: 12, hp: 172, spd: 23, hit: 30, rest: 2.6, gear: 'wild25', wax: 'IRON HINGE', tell: 'A PORTCULLIS GROWS IRON FEET AND STOMPS FORWARD.', hint: 'TWO RAISES ARE EMPTY. THE THIRD FALLS: STEP ASIDE.' },
  wild26: { name: 'THE IRON JURY', world: 12, hp: 158, spd: 29, hit: 28, rest: 2.4, gear: 'wild26', wax: 'IRON VERDICT', tell: 'AN IRON HELM, A TOWER SHIELD AND NOBODY TO APPEAL TO.', hint: 'ITS FRONT STAYS GUARDED. SURVIVE, THEN FLANK.' },
  wild27: { name: 'THE LACE MOTHER', world: 13, hp: 128, spd: 32, hit: 18, rest: 2.5, gear: 'wild27', wax: 'SILVER BOBBIN', tell: 'A WHITE LACE FAN UNFOLDS SIX POINTED LEGS.', hint: 'BREAK THE KNOT ON HER SILK TO UNRAVEL HER.' },
  wild28: { name: 'THE SILK LISTENER', world: 13, hp: 136, spd: 29, hit: 23, rest: 2.8, gear: 'wild28', wax: 'SILENT THREAD', tell: 'A BLIND SPIDER TURNS ITS HUGE EARS TOWARD YOU.', hint: 'WHEN THE WEB SHOWS, DO NOT MOVE. OR BE OFF IT.' },
  wild30: { name: 'THE FALLEN ASTROLABE', world: 14, hp: 150, spd: 25, hit: 26, rest: 2.6, gear: 'wild30', wax: 'STAR TOOTH', tell: 'BROKEN RINGS OF A SKY MACHINE STILL TURN.', hint: 'ITS PATHS BEND. WATCH THE ELBOW, NOT THE LINE.' },
  wild31: { name: 'THE GRINNING MASK', world: 15, hp: 124, spd: 38, hit: 24, rest: 2.5, gear: 'wild31', wax: 'LAUGHING IVORY', tell: 'A MASK AND TWO WHITE GLOVES, GRINNING TOO WIDE.', hint: 'LOOK AWAY FROM IT WHEN THE MARKS SHOW.' },
  wild34: { name: 'NULL CROWN', apex: 1, world: 16, hp: 214, spd: 28, hit: 34, rest: 3.4, gear: 'wild34', wax: 'SHATTERED NOTHING', tell: 'A CROWN FLOATS OVER NOTHING AT ALL.', hint: 'FIND THE OPEN SIDE, THEN STAND WELL BACK.' },
  wild35: { name: 'THE GLACIER HEART', world: 1, hp: 160, spd: 25, hit: 25, rest: 2.7, gear: 'wild35', wax: 'FROZEN PULSE', tell: 'A HEART BEATS INSIDE A BLOCK OF OLD ICE.', hint: 'THE ICE ALTERNATES. STEP ONE TILE BETWEEN.' },
  wild36: { name: 'THE LAST BELL', apex: 1, world: 3, hp: 202, spd: 24, hit: 36, rest: 3.3, gear: 'wild36', wax: 'FINAL CLAPPER', tell: 'A CRACKED FUNERAL BELL SWINGS ITSELF.', hint: 'LAND A CHARGED ATTACK TO SILENCE IT.' },
  wild37: { name: 'THE HUNGRY ANVIL', apex: 1, world: 0, hp: 220, spd: 24, hit: 35, rest: 3.2, gear: 'wild37', wax: 'HOLLOW INGOT', tell: 'AN ANVIL WITH A MOUTH IS WALKING ON IRON FEET.', hint: 'HIT IT WITH A PICKED UP WEAPON AS IT WINDS UP.' },
  wild38: { name: 'THE DROWNED ADMIRAL', apex: 1, world: 4, hp: 208, spd: 33, hit: 32, rest: 3.4, gear: 'wild38', wax: 'SUNKEN EPAULET', tell: 'A HUGE HAT, AN OLD COAT AND NO EYES.', hint: 'IT CHARGES, THEN FIRES BOTH SIDES. MOVE TWICE.' },
  wild39: { name: 'EMBER TITAN', apex: 1, world: 7, hp: 228, spd: 27, hit: 30, rest: 3.5, fire: 1, gear: 'wild39', wax: 'VOLCANIC CORE', tell: 'A WALKING SLAB OF ROCK WITH A FURNACE INSIDE.', hint: 'PLAIN HITS FEED ITS FIRE. HOLD YOUR CHARGE.' },
  wild40: { name: 'THE HOLLOW GROVE', apex: 1, world: 2, hp: 218, spd: 23, hit: 33, rest: 3.2, gear: 'wild40', wax: 'LIVING ACORN', tell: 'A TREE WALKS, AND SOMETHING BEATS IN ITS TRUNK.', hint: 'STEP ON A BRIGHT SEAL TO CUT THAT ROOT.' },
  wild41: { name: 'THE GLASS TOAD', world: 8, hp: 132, spd: 34, hit: 24, rest: 2.5, gear: 'wild41', wax: 'TRANSLUCENT EYE', tell: 'A HOLLOW CRYSTAL TOAD IS WATCHING YOU.', hint: 'THE HOP IS HARMLESS. LEAVE WHERE IT LANDS.' },
  wild42: { name: 'THE FALSE VEIN', world: 6, hp: 146, spd: 28, hit: 26, rest: 2.6, gear: 'wild42', wax: 'FOOL GOLD', tell: 'THAT SEAM OF GOLD HAS A FACE, AND FEET.', hint: 'FRONT AND BACK, THEN THE SIDES. KEEP YOUR GUARD.' },
  wild07: { name: 'THE PALLBEARERS', world: 3, gear: 'wild07', wax: 'PALLBEARERS WAX', tell: 'FOUR PAIRS OF FEET CARRY A COFFIN AGAINST THE TRAFFIC.', hint: 'WHEN THE LID OPENS AT A CORNER, STRIKE FROM BEHIND.' }
};
const RARECFG = { reveal: 1.2, stalk: .85, again: .85, strike: .2, rest: 2, long: 1.35, chest: 8, wage: 3, wages: 9, chance: .07, first: .18, dry: [10, .15, 16], from: [25, 55], need: 50, retry: 20, unseen: 12, seen: 32, apex: 44, warn: .9, every: 4, hit: 20, base: 6, friend: .3 };
// worn things that are not monster finds. wards: [what must happen, seconds of rest, what it gives, how much]
const WORN_FX = {
  hunger: 1, hollow: 1, leadstep: 1, tithe: 1, echoamulet: 1, knuckles: 1, unsun: 1, thornmail: ['held', 8, 'thorns', 8],
  cache09: ['held', 10, 'guard', 4], liongate: ['timed', 8, 'guard', 6], gale: ['evade', 7, 'speed'], runebound: ['held', 8, 'mana', 4], buckle: ['evade', 8, 'speed'], oxhide: ['held', 9, 'guard', 5],
  firstlight: ['cover', 9, 'guard', 6], ivoryward: ['bone', 9, 'mana', 4], mercury: ['convert', 8, 'mana', 3], barkmantle: ['bark', 9, 'chill'], powderbuckler: ['keg', 9, 'guard', 5],
  rimeplate: ['ice', 9, 'chill'], emberglass: ['burn', 8, 'mana', 3], smokeveil: ['evade', 9, 'speed'], granite: ['held', 9, 'guard', 5], prismirror: ['reflect', 8, 'mana', 4], obsidian: ['held', 9, 'guard', 5]
};
const ANCIENT_WORN = /^anc_(ember|winter|root|bell|tide|scarab|ore|scale|mire|mirror|pearl|archive|iron|silk|star|coin|void)$/;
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
    const choose = () => { let fresh = pool.length > 1 ? pool.filter(k => k !== B.last) : pool; if (fresh.every(k => RARE[k].apex)) fresh = pool;   // never made likelier by what came before
      const bag = fresh.flatMap(k => Array((RARE[k].apex ? 1 : 4) * (B.got[k] ? 1 : 3)).fill(k)); return bag[r.int(0, bag.length - 1)]; };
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

  // the Listener notes where each warrior stood, and who stirred
  function listen(e) { for (const [p, at] of e.stood) if (Math.hypot(p.x - at[0], p.y - at[1]) > 3) e.stirred.add(p); }
  const cross = (x, y, n) => [0, 1, 2, 3].flatMap(k => lane(x, y, k, n));
  // out two tiles, then a turn to the right for two more
  const bent = (x, y, k) => { const a = lane(x, y, k, 2), end = a[a.length - 1]; return end ? a.concat(lane(end[0], end[1], (k + 1) % 4, 2)) : a; };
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
    else if (e.rare === 'wild10') { e.fuse = lane(x, y, d, 3); const end = e.fuse[e.fuse.length - 1]; e.steps = end ? [...e.fuse.map(t => [t]), [end, ...[0, 1, 2, 3].flatMap(k => lane(end[0], end[1], k, 2))]] : []; }
    else if (e.rare === 'wild12') e.steps = [[(d + 1) % 4, (d + 3) % 4].flatMap(k => lane(x, y, k, 3)), lane(x, y, d, 4)];
    else if (e.rare === 'wild15') { const sides = [(d + 1) % 4, (d + 3) % 4].map(k => lane(x, y, k, 1)[0]).filter(Boolean).flatMap(t => [t, ...lane(t[0], t[1], d, 3)]); e.steps = [sides, lane(x, y, d, 3)]; }
    else if (e.rare === 'wild22') { e.parried = false; e.steps = [lane(x, y, d, 2), [...lane(x, y, (d + 1) % 4, 2), ...lane(x, y, (d + 3) % 4, 2)]]; }
    else if (e.rare === 'wild23') e.steps = [lane(x, y, d, 4).slice(-2), lane(x, y, (d + 1) % 4, 3).slice(-2), lane(x, y, (d + 3) % 4, 3).slice(-2)];
    else if (e.rare === 'wild25') { const bars = [...lane(x, y, d, 3), ...lane(x, y, (d + 2) % 4, 2)]; e.steps = [bars, bars, bars]; }
    else if (e.rare === 'wild26') e.steps = [lane(x, y, d, 3), lane(x, y, (d + 2) % 4, 2)];
    else if (e.rare === 'wild27') { const web = [...lane(x, y, d, 3), ...lane(x, y, (d + 1) % 4, 2), ...lane(x, y, (d + 3) % 4, 2)], edge = web.filter(([a, b]) => Math.abs(a - x) + Math.abs(b - y) >= 2); e.steps = [edge.length ? edge : web, web]; const knot = web[web.length - 1]; if (knot && floor(knot[0], knot[1])) dropCage(e, knot, 'SILK KNOT'); }
    else if (e.rare === 'wild37') { e.steps = [[...lane(x, y, d, 4), ...lane(x, y, (d + 1) % 4, 3), ...lane(x, y, (d + 3) % 4, 3)]]; announce('USE YOUR OTHER WEAPON', 1.6); }
    else if (e.rare === 'wild38') e.steps = [lane(x, y, d, 3), []];
    else if (e.rare === 'wild39') { e.heat = 0; e.fed = new Set(); e.steps = [cross(x, y, 4)]; announce('DO NOT FEED THE FIRE', 1.6); }
    else if (e.rare === 'wild40') { e.grove = [0, 1, 2, 3].map(k => lane(x, y, k, 4)).filter(a => a.length); e.steps = [e.grove.flat()]; }
    else if (e.rare === 'wild41') e.steps = [lane(x, y, d, 2), []];
    else if (e.rare === 'wild42') e.steps = [[...lane(x, y, d, 3), ...lane(x, y, (d + 2) % 4, 3)], [...lane(x, y, (d + 1) % 4, 2), ...lane(x, y, (d + 3) % 4, 2)]];
    else if (e.rare === 'wild28') { e.stood = new Map(G.players.map(p => [p, [p.x, p.y]])); e.stirred = new Set(); e.steps = [cross(x, y, 3)]; announce('HOLD STILL', 1.4); }
    else if (e.rare === 'wild30') e.steps = [d, (d + 2) % 4].map(k => bent(x, y, k));
    else if (e.rare === 'wild31') { e.steps = [cross(x, y, 3)]; announce('LOOK AWAY', 1.4); }
    else if (e.rare === 'wild34') { const gap = (d + 2) % 4; e.steps = [...[0, 1].map(i => [0, 1, 2, 3].filter(k => k !== (gap + i) % 4).flatMap(k => lane(x, y, k, 4))), cross(x, y, 2)]; }
    else if (e.rare === 'wild35') { const rays = [0, 1, 2, 3].map(k => lane(x, y, k, 4)); e.steps = [0, 1].map(i => rays.flatMap(r => r.filter((_, n) => n % 2 === i))); }
    else if (e.rare === 'wild36') { e.steps = [cross(x, y, 4)]; announce('CHARGE TO SILENCE IT', 1.8); }
    else e.steps = [lane(x, y, d, 4)];
    if (e.rare !== 'wild16' && e.rare !== 'wild38' && e.rare !== 'wild41') e.steps = e.steps.filter(a => a.length);
    mark(e, ({ wild02: RARECFG.long, wild09: 1.25, wild16: 1.1, wild17: 1.2, wild19: .9, wild21: 1.4, wild24: 1.15, wild33: .95, wild06: .95, wild37: 1.85, wild38: 1.35, wild39: 1.9, wild40: 1.85, wild41: 1.25, wild42: 1.35, wild28: 1.65, wild30: 1.3, wild31: 1.65, wild34: 1.35, wild35: 1.35, wild36: 2.2, wild10: .7, wild12: 1.2, wild15: 1.35, wild22: 1.35, wild23: 1.2, wild26: 1.15, wild13: 1.35, wild18: 1.5, wild20: 1.65, wild25: .65, wild27: 1.3 })[e.rare] || RARECFG.warn + .1);
  }
  // no room for the pattern: it lies open instead
  function mark(e, t) { e.lane = e.steps[e.n] || []; if (e.lane.length) { e.state = 'warn'; e.t = t; sfx('block'); } else expose(e); }
  const expose = e => { e.state = 'open'; e.lane = []; e.t = (RARE[e.rare].rest || RARECFG.rest) + ((e.rare === 'wild09' || e.rare === 'wild13') && e.snag ? 1 : 0) + (e.rare === 'wild22' && e.parried ? 1.2 : 0); };

  // the warnings that hurt nobody
  const feint = e => e.rare === 'wild41' && !e.n || e.rare === 'wild10' && e.n < e.fuse.length || e.rare === 'wild16' && e.n < 2 || e.rare === 'wild25' && e.n < 2 || e.rare === 'wild06' && e.n === 0 || e.rare === 'wild20' && e.pools && e.n === 0;
  function strike(e) {
    const D = RARE[e.rare], k = e.rare, x = e.anchor ? e.anchor[0] : e.ttx, y = e.anchor ? e.anchor[1] : e.tty, empty = feint(e);
    const tiles = walked[k] || k === 'wild13' || (k === 'wild38' || k === 'wild41') && !e.n || k === 'wild06' && !e.n ? path(x, y, e.lane) : e.lane.filter(([a, b]) => open(a, b)), on = p => p.alive && !p.escaped && tiles.some(([a, b]) => tx(p) === a && ty(p) === b);
    const cut = k === 'wild10' && !empty && !e.fuse.every(([a, b]) => open(a, b));
    if (k === 'wild28') listen(e);
    sfx(empty ? 'timer' : 'hammer'); if (k === 'wild36') G.shake = Math.max(G.shake || 0, .35);
    if (!empty && !cut) for (const p of G.players) if (!e.struck.has(p) && on(p)) {
      if (k === 'wild28' && !e.stirred.has(p)) continue;   // it never heard them
      if (k === 'wild31' && DX[p.dir] * (e.x - p.x) + DY[p.dir] * (e.y - p.y) <= 0) continue;   // looking elsewhere
      e.struck.add(p); const mine = p.team === 0 && !p.ai; if (mine && p.blocking) e.human = true;
      const before = p.shieldE;
      if (!hurt(p, D.hit + (k === 'wild39' ? 4 * e.heat : 0), e.x, e.y, e, D.fire ? 'fire' : k === 'wild10' ? 'blast' : 'melee', 0, { hp: true })) { if (k === 'wild22' && p.blocking && p.shieldE > 0 && p.shieldE < before) e.parried = true; continue; }   // a claw caught on a guard
      if (k === 'wild12' && p.alive) applyStatus(p, { curse: 2 }, e);
      if (k === 'wild28' && p.alive) applyStatus(p, { root: .6 }, e);
      if (k === 'wild40' && p.alive) applyStatus(p, { root: .7 }, e);
      if (k === 'wild42' && p.alive) p.shieldE = Math.max(0, p.shieldE - 5);
      if (k === 'wild35' && p.alive) applyStatus(p, { freeze: .65 }, e);
      if (k === 'wild23') p.mana = Math.max(0, p.mana - 8);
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
    // the Admiral charges and the Toad hops; what follows is aimed from where they really land
    if ((k === 'wild38' || k === 'wild41') && !e.n) { const end = tiles[tiles.length - 1]; if (end && floor(end[0], end[1])) stand(e, end[0], end[1]); e.steps[1] = k === 'wild38' ? [(e.dir + 1) % 4, (e.dir + 3) % 4].flatMap(j => lane(e.ttx, e.tty, j, 3)) : [[e.ttx, e.tty], ...cross(e.ttx, e.tty, 1)]; }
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
    if (e.state === 'warn' && e.rare === 'wild28') listen(e);
    // a warrior on a seal cuts that whole root away
    if (e.state === 'warn' && e.rare === 'wild40') { const cut = e.grove.filter(a => party().some(p => !p.ai && tx(p) === a[0][0] && ty(p) === a[0][1])); if (cut.length) { e.grove = e.grove.filter(a => !cut.includes(a)); e.lane = e.steps[0] = e.grove.flat(); sfx('block'); } }
    if (e.state === 'warn' && e.rare === 'wild18' && e.t > .65) { const q = quarry(e); if (q) { e.dir = toward(e, q); const aim = lane(e.ttx, e.tty, e.dir, 4); if (aim.length) e.lane = e.steps[0] = aim; } }   // the needle follows, then locks
    if (e.state === 'warn' && e.rare === 'wild20' && e.pools && !e.n) e.lane = e.lane.filter(([a, b]) => !party().some(p => tx(p) === a && ty(p) === b));   // a pool stood on is gone
    if (e.t > 0) return;
    if (e.state === 'warn') return strike(e);
    if (e.state === 'sweep') { if (++e.n >= e.steps.length) return expose(e); const q = quarry(e); if (e.rare === 'wild33' && q) e.steps[e.n] = echo(e, q); return mark(e, RARECFG.again); }
    e.state = 'walk'; e.since = 0; e.lane = []; e.anchor = null; clearCage(e);
  }

  // one step of the creature itself (monsters.js hands it over)
  function live(e, dt) {
    if (e.rare === 'event') return Surprise.live(e, dt);
    if (e.rare === 'trial') { e.flash = Math.max(0, e.flash - dt); return; }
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
    if (e.rare === 'event') return Surprise.soften(e, dmg);
    if (e.rare === 'trial') return 1;
    if (e.rare === 'cage') return dmg;
    if (e.rare !== 'wild07') { const guarded = e.rare === 'wild26' && sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) > 0; return Math.max(1, Math.round(dmg * (e.state === 'open' && !guarded ? 1.5 : RARE[e.rare].apex ? .25 : .5))); }
    const up = e.state !== 'walk', behind = sx !== undefined && DX[e.dir] * (sx - e.x) + DY[e.dir] * (sy - e.y) < 0;
    if (up && behind && !e.staged && e.state !== 'sweep') { e.staged = true; e.stag = 1.2; floatText(e.x, e.y - 18, 'STAGGERED!', 2); }
    return Math.max(1, Math.round(dmg * (up ? behind ? 1.5 : 1 : .5)));
  }

  function fallen(e) {
    if (e.rare === 'event') return Surprise.fallen(e);
    if (e.rare === 'trial') return;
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
    // a second, scarcer piece: its own roll, under the same receipt
    const hoard = typeof MonsterLoot !== 'undefined' && MonsterLoot.rare(p, k, receipt, G.rare.forced);
    if (hoard) { if (name) floatText(e.x, e.y - 34, name, 2); name = hoard.name; sfx('secret'); }
    SaveManager.save(); sfx('win');
    announce(name ? name + ' IS SAFE AT THE KEEP' : D.wax + ' IS SAFE AT THE KEEP', 3.5);
    floatText(e.x, e.y - 22, name || D.wax, 2);
  }

  const stay = e => RARE[e.rare].apex ? RARECFG.apex : RARECFG.seen;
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
    if (e.age >= 1.2 && !e.named) { e.named = true; floatText(e.x, e.y - 22, D.name, 2); if (D.apex) { announce('APEX: ' + D.name, 3); sfx('secret'); G.shake = Math.max(G.shake || 0, .3); } }
    if (e.age >= 1.2 + stay(e)) { floatText(e.x, e.y - 18, 'IT IS GONE', 2); remove(e); }
  }
  function remove(e) { clearCage(e); const i = G.enemies.indexOf(e); if (i >= 0) G.enemies.splice(i, 1); G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .6 }); G.rare.e = null; G.rare.done = true; }

  // ---------- the gear they guard: Quest only, one stage at a time, timed by the maze clock ----------
  function gear() {
    const hero = Expedition.hero; if (!hero || online()) return;
    for (const p of G.players) {
      if (p.team !== 0) continue;
      if (p.kin === undefined) { p.kin = p.speed; p.kinRegen = p.regen; p.rg = new Set(Equip.worn(Fellow.entry(hero, p.cls)).map(g => g.id.split('.')).filter(q => q[0] === 'u' && (RARE[q[1]] || WORN_FX[q[1]] || /^cache\d\d$/.test(q[1]) || ANCIENT_WORN.test(q[1]))).map(q => q[1]).filter((k, i, all) => !ANCIENT_WORN.test(k) || k === all.find(q => ANCIENT_WORN.test(q)))); p.rc = {};   // one Ancient trial artifact works at a time
        if (typeof MAX_NAMED !== 'undefined') p.myth = Equip.worn(Fellow.entry(hero, p.cls)).map(g => g.id.split('.')[1]).find(k => MAX_NAMED[k]);
        if (suit(p, 0) >= 2) p.res = (p.res || 0) + .06; }
      step(p);
      if (p.rg.has('wild28')) { const at = tx(p) + ',' + ty(p); if (p.rc.on !== at) { p.rc.on = at; p.rc.since = G.time; } }
      if (p.rg.has('hollow')) p.regen = p.kinRegen * .9;
      watchOver(p); if (typeof Echoes !== 'undefined') Echoes.watch(p);
      if (['wild07', 'wild03', 'wild16', 'wild19', 'leadstep', 'cache02'].some(k => p.rg.has(k)) || suit(p, 2) >= 2 || p.rg.has('anc_mirror') || p.rg.has('anc_silk') || [...p.rg].some(k => WORN_FX[k] && WORN_FX[k][2] === 'speed')) p.speed = p.kin * ((typeof Echoes !== 'undefined' && Echoes.stride(p)) || 1) * (p.rc.moss > G.time ? 1.08 : 1) * (suit(p, 2) >= 2 ? 1.03 : 1) * (p.rg.has('leadstep') ? .94 : 1) * (p.rc.ward > G.time ? 1.08 : 1) * (p.rg.has('wild07') && party().some(q => q !== p && Math.hypot(q.x - p.x, q.y - p.y) <= 2 * TS + 4) ? 1 + .06 : 1) * (p.rc.sprint > G.time ? 1.08 : 1) * (p.rc.flight > G.time ? 1.12 : 1) * (p.rc.waltz > G.time ? 1.08 : 1);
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
    p.rc.clean = 0; if (typeof Echoes !== 'undefined') d = Echoes.taken(p, d, env, owner, kind);
    if (p.rg.has('cache03') && !p.rc.rear && monster(env, owner) && DX[p.dir] * (sx - p.x) + DY[p.dir] * (sy - p.y) < 0) { p.rc.rear = true; d = Math.round(d * .7); }
    if (kind === 'fire') { if (p.rg.has('cache07') && ready(p, 'scaleCd', 12)) d = Math.round(d * .75); if (suit(p, 1) >= 2) d = Math.round(d * .96); }
    if (suit(p, 0) >= 4 && !p.rc.veiled && p.hp - d > 0 && p.hp - d < p.maxhp * .25) { p.rc.veiled = true; guard(p, 8); }
    // Glass Knuckles: an ordinary monster's melee lands harder
    if (p.rg.has('knuckles') && monster(env, owner) && owner && Math.hypot(p.x - sx, p.y - sy) < 1.6 * TS) d = Math.round(d * 1.1);
    if (p.rg.has('wild10') && !owner && kind === 'blast' && ready(p, 'fuseCd', 8)) d = Math.max(1, Math.round(d * .8));
    if (p.rg.has('wild26') && !env && owner && !owner.isPlayer && !owner.minion && p.shieldE >= p.shieldMax && isFront(p, sx, sy) && ready(p, 'verdictCd', 6)) d = Math.max(1, Math.round(d * .85));
    if (p.rg.has('wild21') && ready(p, 'lampCd', 10)) p.rc.lamp = G.time + 2;
    if (p.rg.has('wild24') && monster(env, owner) && DX[p.dir] * (sx - p.x) + DY[p.dir] * (sy - p.y) < 0 && ready(p, 'backCd', 9)) d = Math.max(1, Math.round(d * .8));
    if (p.rg.has('wild04') && !env && ['arrow', 'bolt', 'ball', 'ice'].includes(kind) && ready(p, 'choirCd', 6)) guard(p, 6);
    if (p.rg.has('wild16') && !p.rc.flown && p.hp - d > 0 && p.hp - d < p.maxhp * .4) { p.rc.flown = true; p.rc.flight = G.time + 4; }
    if (p.rg.has('wild01') && kind === 'fire') {
      if (p.rc.fire > G.time) { p.rc.fire = 0; d = Math.max(1, Math.round(d * .5)); }
      else if (!(p.rc.fireCd > G.time)) { p.rc.fire = G.time + 3; p.rc.fireCd = G.time + 10; }
    }
    if (p.rg.has('wild32') && p.rc.brace > G.time && monster(env, owner)) d = Math.max(1, Math.round(d * .85));
    if (p.rg.has('wild30') && monster(env, owner) && Math.hypot(p.x - sx, p.y - sy) >= 3 * TS && ready(p, 'farCd', 6)) d = Math.max(1, Math.round(d * .8));
    // Null Diadem, weighed last: once a stage, a monster's killing blow leaves 1
    if (p.rg.has('wild34') && !p.rc.spared && p.hp > 0 && d >= p.hp && monster(env, owner)) { p.rc.spared = true; d = Math.max(0, p.hp - 1); floatText(p.x, p.y - 14, 'NULL DIADEM', 2); }
    return d;
  }
  // a blow stopped or blunted by a raised guard
  function blocked(p, kind) {
    if (p.shieldBreak > 0) return;
    if (p.rg.has('wild25') && ready(p, 'hingeCd', 4)) p.rc.hinge = G.time + 2;
    if (p.rg.has('wild22') && ready(p, 'pearlCd', 8)) p.mana = Math.min(100, p.mana + 3);
  }
  // how long the rest after a main attack lasts
  function pace(p, slot) { if (slot === 'charged' && p.rc) p.rc.shift = 0; if (slot !== 'normal' && slot !== 'charged' || !(p.rc && p.rc.hinge > G.time)) return 1; p.rc.hinge = 0; return .9; }
  // the first root a monster lands each stage only slows, for as long as it would have held
  function rooted(p, src, time) { if (!p.rg.has('wild27') || p.rc.laced || !src || src.isPlayer || src.minion) return false; p.rc.laced = true; p.rc.laceT = G.time + time; return true; }
  const drag = p => p.rc && p.rc.laceT > G.time ? .7 : 1;
  // Dune Treads: a curse holds half as long
  const curse = p => p.rg.has('wild12') ? .5 : 1;
  // Winterglass: a monster's ice holds half as long
  const frost = (p, src) => p.rg.has('wild35') && src && !src.isPlayer && !src.minion ? .5 : 1;
  // Shift Cap: a broken crate, then a quicker charge
  // the price of the Crown: hearts give a fifth less
  const famine = p => p.rg && p.rg.has('hunger') ? .8 : 1;
  function crate(p) { if (p.rg && typeof Echoes !== 'undefined') Echoes.crate(p); if (p.rg) { if (p.rg.has('cache06')) mana(p, 'lensCd', 8, 2); if (p.rg.has('cache15') && !p.rc.coin) { p.rc.coin = true; keepGold(p, 5); } } if (p.rg && p.rg.has('wild42') && ready(p, 'claimCd', 8)) p.mana = Math.min(100, p.mana + 3); if (p.rg && p.rg.has('wild13') && ready(p, 'shiftCd', 8)) p.rc.shift = G.time + 5; }
  const charge = p => (p.rc && p.rc.shift > G.time && !p.aw ? .9 : 1) * (p.rg.has('unsun') && !p.aw ? 1.12 : 1);
  // ---------- the gear of the seventeen secrets ----------
  const suit = (p, i) => typeof SECRET_SETS === 'undefined' || !p.rg ? 0 : SECRET_SETS[i][1].filter(w => p.rg.has('cache' + String(w).padStart(2, '0'))).length;
  const mana = (p, what, rest, n) => { if (ready(p, what, rest)) p.mana = Math.min(100, p.mana + n); };
  const keepGold = (p, n) => { const hero = Expedition.hero; if (!hero) return; hero.fw.bank += n; hero.gold = hero.fw.bank; floatText(p.x, p.y - 22, '+' + n + ' GOLD', 2); };
  // what has newly been laid on a warrior is shortened; and standing quite still is noticed
  function watchOver(p) {
    const C = p.rc;
    if (p.rg.has('cache02')) { if (p.x === C.px && p.y === C.py) { if (C.stillAt === undefined) C.stillAt = G.time; } else { if (C.stillAt !== undefined && G.time - C.stillAt >= 1 && ready(p, 'mossCd', 10)) C.moss = G.time + 2; C.stillAt = undefined; } C.px = p.x; C.py = p.y; }
    const cut = (k, was, part, once) => { const now = p[k] || 0; if (now > (C[was] || 0) + .001 && (!once || !C[once])) { p[k] = now - (now - (C[was] || 0)) * part; if (once) C[once] = true; } C[was] = p[k] || 0; };
    if (p.rg.has('cache08')) cut('poison', 'pz', .15);
    if (p.rg.has('cache01')) cut('chill', 'ch', .4, 'chilled');
    if (p.rg.has('cache13')) cut('root', 'rt', .4, 'rooted');
    if (p.rg.has('cache16')) cut('slow', 'sl', .5, 'slowed');
  }
  // a ward answers a defense that really worked against a monster
  function did(p, how, by) {
    if (typeof Echoes !== 'undefined') Echoes.did(p, how, by);
    if (!p.rg || by && (by.isPlayer || by.minion)) return;
    if (how === 'held') { if (p.rg.has('cache00') && ready(p, 'tongs', 8)) p.rc.temper = G.time + 4; if (suit(p, 1) >= 4 && ready(p, 'oath', 12)) p.rc.temper = G.time + 4; }
    for (const id of p.rg) {
      const W = WORN_FX[id]; if (!W || W[0] !== how || (W[2] === 'chill' && !by) || !ready(p, 'w_' + id, W[1])) continue;
      if (W[2] === 'guard') guard(p, W[3]); else if (W[2] === 'mana') p.mana = Math.min(100, p.mana + W[3]); else if (W[2] === 'speed') p.rc.ward = G.time + 1.2; else if (W[2] === 'chill') applyStatus(by, { chill: .5 });
      else if (W[2] === 'thorns') { if (!by || !G.enemies.includes(by) || Math.hypot(by.x - p.x, by.y - p.y) > 1.6 * TS) { p.rc['w_' + id] = 0; continue; } const atk = guardBlow(p, W[3]); atk.dm = atk.dr = W[3]; hitArea(atk, [[tx(by), ty(by)]], p.x, p.y); }
    }
  }
  const mend = p => (p.rg.has('thornmail') ? .88 : 1) * (suit(p, 3) >= 2 ? 1.04 : 1);
  const tax = (p, ab) => p.rg.has('echoamulet') && ab.mp && (ab.cat === 'magic' || ab.cat === 'charged') ? 5 : 0;
  const crystal = p => p.rg.has('tithe') ? .8 : 1;
  function shoved(p) { if (p.rg.has('wild32') && !(p.rc.braceCd > G.time)) { p.rc.brace = G.time + 2; p.rc.braceCd = G.time + 8; } }
  const plainFoe = e => ordinary(e) && !e.rare && !e.summoned && e.vg === undefined && e.my === undefined && !(e.lord >= 0);
  // Lung of Brass: a charged blow that lands sends an ordinary monster one tile farther
  function charged(p, e, sx, sy) { if (p.rg.has('wild02') && plainFoe(e) && !(p.rc.pushCd > G.time)) { p.rc.pushCd = G.time + 5; knockback(e, sx, sy, 1); } }
  // Union Dues: the first ordinary kill soon after a chest pays into the Keep, never into the score
  function chest(p) {
    if (typeof Echoes !== 'undefined') Echoes.chest(p);
    if (p.rg.has('cache04') && !p.rc.sextant) { p.rc.sextant = true; keepGold(p, 4); }
    if (suit(p, 2) >= 4) mana(p, 'farCd4', 12, 4);
    if (p.rg.has('wild14')) p.rc.chest = G.time + RARECFG.chest;
    if (p.rg.has('wild05') && ready(p, 'rootCd', 12)) for (const e of G.enemies) if (plainFoe(e) && Math.hypot(e.x - p.x, e.y - p.y) <= 2 * TS && sightClear(tx(p), ty(p), tx(e), ty(e))) applyStatus(e, { root: 1 });
  }
  function gold(p) { if (p.rg.has('wild11') && ready(p, 'goldCd', 8)) guard(p, 5); }
  // the warrior's own tap and charged blows, counted once for each attack however many it strikes
  const ownBlow = (atk, e) => !e.isPlayer && !e.minion && !e.summoned && e.rare !== 'cage' && !atk.U && !atk.ab.guard_ && atk.ab.slot !== 'equip' && (atk.ab.cat === 'normal' || atk.ab.cat === 'charged');
  function main(p, atk, e) {
    if (typeof Echoes !== 'undefined') Echoes.main(p, atk, e);
    if (e.rare === 'trial') return;
    const other = atk.ab.slot === 'equip' || atk.ab.slot === 'maximum' && p.wi > 0, human = !p.ai && p.team === 0;
    // the Anvil is stopped by the other weapon; plain hits feed the Titan
    if (e.rare === 'wild37' && e.state === 'warn' && human && other) { expose(e); floatText(e.x, e.y - 18, 'INTERRUPTED!', 2); sfx('hammer'); }
    if (e.rare === 'wild39' && e.state === 'warn' && atk.ab.cat === 'normal' && atk.ab.slot !== 'equip' && !e.fed.has(atk.hit)) { e.fed.add(atk.hit); if (e.heat < 3) { e.heat++; floatText(e.x, e.y - 18, 'FED!', 2); } }
    if (plainFoe(e) && !atk.U && !atk.ab.skill) {
      if (atk.ab.slot === 'equip') {
        if (p.rg.has('wild37') && !(p.shieldBreak > 0) && p.shieldE < p.shieldMax && ready(p, 'anvilCd', 6)) guard(p, 4);
        if (p.rg.has('wild38') && ready(p, 'captainCd', 8)) p.rc.captain = G.time + 4;
      } else if (atk.ab.cat === 'normal' || atk.ab.cat === 'charged') p.rc.captain = 0;
    }
    // the Last Bell is silenced by a charged attack, or by a maximum one, while it winds up
    if (e.rare === 'wild36' && e.state === 'warn' && !p.ai && p.team === 0 && (atk.ab.cat === 'charged' && atk.ab.slot !== 'equip' || atk.ab.slot === 'maximum')) { expose(e); floatText(e.x, e.y - 18, 'SILENCED!', 2); sfx('hammer'); }
    if (plainFoe(e) && !atk.U && !atk.ab.skill && atk.ab.slot !== 'equip') {
      if (p.rg.has('wild28') && (atk.ab.cat === 'normal' || atk.ab.cat === 'charged') && G.time - p.rc.since >= 1 && !(p.shieldBreak > 0) && p.shieldE < p.shieldMax && ready(p, 'quietCd', 6)) guard(p, 4);
      if (p.rg.has('wild36') && atk.ab.cat === 'charged' && e.hp > 0 && ready(p, 'bellCd', 7)) applyStatus(e, { stun: .4 });
    }
    if (plainFoe(e) && !atk.U && !atk.ab.skill) {
      if (p.rg.has('wild23') && atk.ab.slot === 'equip' && ready(p, 'sigilCd', 4)) p.mana = Math.min(100, p.mana + 2);
      // Ember Vow: a charged blow, then magic
      if (p.rg.has('wild15')) { if (atk.ab.cat === 'charged' && atk.ab.slot !== 'equip') p.rc.ember = G.time + 4; else if (atk.ab.cat === 'magic' && p.rc.ember > G.time && ready(p, 'emberCd', 8)) { p.rc.ember = 0; p.mana = Math.min(100, p.mana + 3); } }
    }
    if (!ownBlow(atk, e) || atk.cast || atk.hit.rareMain) return; atk.hit.rareMain = true;
    if (p.rg.has('cache10')) { p.rc.tide = (p.rc.tide || 0) + 1; if (p.rc.tide % 8 === 0) mana(p, 'tideCd', 8, 2); }
    if (p.rg.has('cache11') && atk.ab.cat === 'charged') mana(p, 'indexCd', 8, 2);
    if (p.rg.has('wild09') && !atk.ab.skill && p.rc.corner > G.time && !(p.rc.dragCd > G.time) && plainFoe(e) && e.hp > 0) {
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : 3) : (dy >= 0 ? 2 : 0), a = tx(e) + DX[d], b = ty(e) + DY[d];
      if (Math.hypot(dx, dy) > TS && (a !== tx(p) || b !== ty(p))) { knockback(e, e.x - DX[d] * TS, e.y - DY[d] * TS, 1); p.rc.dragCd = G.time + 6; p.rc.corner = 0; }
    }
    if (p.rg.has('wild19') && !atk.ab.skill && (atk.ab.g === 'melee' || atk.ab.g === 'cleave')) { p.rc.steps = (p.rc.steps || 0) + 1; if (p.rc.steps >= 3 && ready(p, 'waltzCd', 6)) { p.rc.steps = 0; p.rc.waltz = G.time + 2; } }
    if (p.rg.has('wild08')) { p.rc.eight = (p.rc.eight || 0) + 1; if (p.rc.eight % 8 === 0) guard(p, 8); }
    if (p.rg.has('wild29') && p.mana < 25 && ready(p, 'darkCd', 2)) p.mana = Math.min(100, p.mana + 2);
  }
  // Vacant Hand: a little more against monsters while the other hand is empty
  function power(p, atk, e) {
    // Crown of Hunger: heavier charged blows on any monster
    const foe = !e.isPlayer && !e.minion && !atk.U, heavy = foe && atk.ab.cat === 'charged' && atk.ab.slot !== 'equip';
    const temper = heavy && p.rc.temper > G.time; if (temper) p.rc.temper = Math.min(p.rc.temper, G.time + .3);
    const hunger = heavy ? (p.rg.has('hunger') ? .15 : 0) + (p.rg.has('unsun') ? .15 : 0) + (temper ? .08 : 0) : 0;
    if (atk.ab.cat === 'magic' && foe) { let m = p.rg.has('hollow') ? .12 : 0; if (p.rg.has('echoamulet') && p.mana < 50) m += .15; if (m) return m + (p.rg.has('wild41') && plainFoe(e) && !atk.ab.skill && e.chill > 0 ? .1 : 0); }
    // Glass Tongue: magic on the chilled
    if (atk.ab.cat === 'magic') return p.rg.has('wild41') && plainFoe(e) && !atk.U && !atk.ab.skill && atk.ab.slot !== 'equip' && e.chill > 0 ? .1 : 0;
    if (!ownBlow(atk, e) || atk.ab.skill) return hunger; let k = p.rg.has('wild33') && p.weapons.length < 2 ? .06 : 0; if (p.rg.has('knuckles') && foe) k += .12;
    // Reed Needle: at two tiles
    if (p.rg.has('wild18') && Math.abs(Math.hypot(e.x - p.x, e.y - p.y) / TS - 2) < .26) k += .1;
    // Captain's Chain and Ashen Crest
    if (plainFoe(e) && atk.ab.slot !== 'equip') {
      if (p.rg.has('wild38') && p.rc.captain > G.time && (atk.ab.cat === 'normal' || atk.ab.cat === 'charged')) k += .1;
      if (p.rg.has('wild39') && atk.ab.cat === 'charged' && e.hp <= e.maxhp * .5) k += .12;
    }
    // Mask of Mirth: from behind
    if (p.rg.has('wild31') && plainFoe(e) && atk.ab.slot !== 'equip' && DX[e.dir] * (p.x - e.x) + DY[e.dir] * (p.y - e.y) < 0) k += .08;
    return k + hunger;
  }
  // Deep Light: after a blow, corner marks on the ordinary monsters close by
  function reveal(p, see) {
    if (!p.rg.has('wild21') || !(p.rc.lamp > G.time) || !p.alive) return;
    for (const e of G.enemies) if (plainFoe(e) && e.hp > 0 && see(tx(e), ty(e)) && Math.hypot(e.x - p.x, e.y - p.y) <= 4 * TS) { const x = Math.round(e.x), y = Math.round(e.y); for (const [c, w] of [[G.pal[0], 2], [G.pal[2], 1]]) { rectF(c, x - 7, y - 7, 5, w); rectF(c, x - 7, y - 7, w, 5); rectF(c, x + 3, y + 6, 5, w); rectF(c, x + 7, y + 2, w, 5); } }
  }
  function wages(p, e) {
    if (p.alive && p.rg.has('cache05') && p.hp < p.maxhp * .3 && plainFoe(e) && ready(p, 'sandCd', 10)) p.hp = Math.min(p.maxhp, p.hp + 3);
    if (p.alive && p.rg.has('cache14') && p.mana < 50 && plainFoe(e)) mana(p, 'dawnCd', 10, 4);
    // Briar Crown: the worst hurt friend close by
    if (p.rg.has('wild40') && p.alive && plainFoe(e) && !(p.rc.briarCd > G.time)) { const f = G.players.filter(q => q !== p && q.alive && !q.escaped && allied(p, q) && q.hp < q.maxhp && Math.hypot(q.x - p.x, q.y - p.y) <= 2 * TS && sightClear(tx(p), ty(p), tx(q), ty(q))).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp || a.id - b.id)[0]; if (f) { f.hp = Math.min(f.maxhp, f.hp + 3); p.rc.briarCd = G.time + 8; } }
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
    if (e.rare === 'event') return Surprise.drawFoe(e);
    if (e.rare === 'trial') return Echoes.drawProp(e);
    const pal = G.pal, X = Math.round(e.x), Y = Math.round(e.y), side = e.dir === 0 || e.dir === 2, walking = e.state === 'walk' && e.age >= 1.2, step = walking ? Math.floor(G.time * 6) % 2 : 0;
    if (e.saw >= 0 && e.age > 1.2 + stay(e) - 5 && Math.floor(G.time * 10) % 2) return;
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
      else if (e.rare === 'wild37') { q(3, 4, 10, 3, 2); q(6, 7, 4, 6, 1); }
      else if (e.rare === 'wild38') { q(2, 6, 12, 4, 1); q(6, 2, 4, 12, 2); }
      else if (e.rare === 'wild39') { q(4, 5, 8, 8, 1); for (let i = 0; i <= e.heat; i++) q(4 + i * 2, 3, 1, 7, 2); }
      else if (e.rare === 'wild40') { const seal = e.grove.some(a0 => a0[0][0] === x && a0[0][1] === y); q(3, 3, 10, 10, seal ? 2 : 1); q(5, 5, 6, 6, 0); if (seal) q(6, 6, 4, 4, 2); }
      else if (e.rare === 'wild41') { q(4, 4, 8, 8, 1); q(6, 6, 4, 4, 2); }
      else if (e.rare === 'wild42') { q(4, 2, 8, 12, 1); q(6, 4, 4, 8, 2); }
      else if (e.rare === 'wild28') { for (let i = 3; i < 13; i += 3) { q(i, 3, 1, 10, 1); q(3, i, 10, 1, 2); } }
      else if (e.rare === 'wild30') { q(7, 2, 2, 12, 2); q(2, 7, 12, 2, 2); q(5, 5, 6, 6, 1); }
      else if (e.rare === 'wild31') { q(3, 4, 10, 8, 1); q(5, 6, 6, 4, 0); q(7, 6, 2, 4, 2); }
      else if (e.rare === 'wild34') { q(2, 2, 12, 12, 1); q(4, 4, 8, 8, 0); q(6, 6, 4, 4, 2); }
      else if (e.rare === 'wild35') { q(7, 2, 2, 12, 2); q(3, 5, 10, 6, 1); q(5, 7, 6, 2, 2); }
      else if (e.rare === 'wild36') { q(3, 3, 10, 10, 1); for (let i = 0; i < Math.min(3, Math.ceil(e.t)); i++) q(4 + i * 3, 5, 2, 6, 2); }
      else if (e.rare === 'wild10') { if (dim) { q(3, 7, 10, 2, 1); q(7, 4, 3, 8, 2); } else for (let i = 3; i < 13; i++) { q(i, i, 2, 2, 2); q(15 - i, i, 2, 2, 2); } }
      else if (e.rare === 'wild12') { q(3, 3, 10, 2, 2); q(5, 6, 6, 2, 1); q(7, 9, 2, 4, 2); }
      else if (e.rare === 'wild15') { q(3, 7, 10, 6, 1); q(6, 3, 4, 9, 2); }
      else if (e.rare === 'wild23') { q(4, 4, 8, 8, 1); q(7, 2, 2, 12, 2); q(2, 7, 12, 2, 2); }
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
      r(6, 5, 12, 15, ink); r(8, 7, 8, 11, 1); r(6, 9, 12, 2, 0); r(6, 15, 12, 2, 0); r(11, 2, 2, 4, 2); r(13, 1, 4, 2, 1); r(2, 8 + step, 4, 5, ink); r(18, 9 - step, 4, 5, ink); r(7, 20, 4, 3, ink); r(13, 20, 4, 3, ink); r(10, 12, 4, 2, up ? 2 : 0);
      if (Math.floor(G.time * 12) % 2) r(16, 0, 3, 3, 2);
    } else if (e.rare === 'wild12') {
      r(4, 2, 16, 3, ink); r(4, 20, 16, 3, ink); r(6, 5, 12, 15, 1); r(8, 6, 8, 12, 0); r(9, 6, 6, 3, ink); r(11, 9, 2, 7, ink); r(9, 16, 6, 3, ink); r(2, 9, 4, 5, 1); r(18, 9, 4, 5, 1); if (up) r(10, 11, 4, 3, 2);
    } else if (e.rare === 'wild15') {
      r(8, 8, 8, 12, ink); r(9, 2, 9, 7, ink); r(15, 5, 7, 4, 1); r(16, 4, 2, 2, 0); r(4, 4, 5, 8, 1); r(0, 3 + step, 5, 11, ink); r(16, 10, 6, 6, 1); r(5, 17, 5, 4, ink); r(14, 18, 4, 4, ink); r(1, 19, 7, 2, 1); r(0, 17, 2, 4, 1); if (up) r(10, 11, 4, 4, 1);
    } else if (e.rare === 'wild22') {
      r(5, 8, 14, 11, ink); r(7, 9, 10, 8, 1); r(9, 11, 6, 5, up ? 2 : 0); r(0, 3, 6, 8, ink); r(18, 3, 6, 8, ink); r(2, 4, 2, 4, 0); r(20, 4, 2, 4, 0); for (let i = 0; i < 3; i++) { r(2 + i * 3, 18, 2, 4, ink); r(14 + i * 3, 18, 2, 4, ink); } r(8, 6, 2, 3, 2); r(14, 6, 2, 3, 2);
    } else if (e.rare === 'wild23') {
      r(8, 2, 8, 3, ink); r(4, 5, 16, 3, 1); r(6, 8, 12, 11, ink); r(8, 10, 8, 7, 0); r(10, 11, 4, 4, up ? 2 : 1); r(0, 9 + step, 4, 5, ink); r(20, 9 - step, 4, 5, ink); r(7, 19, 4, 4, 1); r(13, 19, 4, 4, 1);
    } else if (e.rare === 'wild25') {
      r(3, 2, 18, 19, ink); r(5, 4, 14, 14, 0); r(5, 4, 14, 2, 1); for (let i = 0; i < 4; i++) r(6 + 3 * i, up ? 4 : 6, 1, up ? 7 : 12, ink);
      r(1, 5, 3, 4, 1); r(20, 5, 3, 4, 1); r(4, 20 - step, 5, 3, ink); r(15, 20 - (1 - step) * (e.state === 'walk' ? 1 : 0), 5, 3, ink); if (up) { r(2, 10, 3, 4, 2); r(19, 10, 3, 4, 2); }
    } else if (e.rare === 'wild26') {
      r(7, 2, 10, 8, ink); r(8, 5, 8, 2, 0); r(5, 10, 14, 10, 1); r(7, 10, 10, 8, ink); r(1, 9, 4, 11, ink); r(19, 5, 3, 15, ink); r(17, 12, 7, 2, 1); r(6, 20, 5, 3, ink); r(13, 20, 5, 3, ink); if (up) r(10, 11, 4, 5, 1);
      rectF(pal[2], CX + DX[e.dir] * 13 - 2, CY + DY[e.dir] * 13 - 2, 4, 4);   // where the shield is
    } else if (e.rare === 'wild27') {
      r(6, 3, 12, 12, ink); r(8, 5, 8, 8, 1); r(10, 7, 4, 4, 0); r(8, 15, 8, 6, ink); for (let i = 0; i < 3; i++) { const y = 5 + 5 * i; r(0, y + step, 7, 1, ink); r(17, y + step, 7, 1, ink); r(1, y + step, 1, 3, 1); r(22, y + step, 1, 3, 1); } if (up) r(10, 8, 4, 4, 2);
    } else if (e.rare === 'wild37') {
      r(1, 5, 22, 5, ink); r(4, 10, 15, 4, ink); r(8, 14, 8, 6, ink); r(4, 19, 16, 3, 1); r(7, 21, 3, 3, ink); r(15, 21, 3, 3, ink); r(8, 10, 8, 4, 0); r(10, 10, 4, 3, up ? 2 : 1); r(0, 5 - step, 4, 2, 1); r(20, 5 - step, 4, 2, 1);
    } else if (e.rare === 'wild38') {
      r(2, 3, 20, 4, ink); r(6, 0, 12, 4, 1); r(7, 7, 10, 7, ink); r(9, 9, 2, 2, 0); r(13, 9, 3, 2, 0); r(5, 14, 14, 8, 1); r(9, 14, 6, 7, ink); r(1, 13 + step, 4, 8, ink); r(19, 10 - step, 4, 11, ink); r(7, 22, 3, 2, ink); r(14, 22, 3, 2, ink); if (up) r(10, 17, 4, 3, 0);
    } else if (e.rare === 'wild39') {
      r(3, 6, 18, 15, ink); r(7, 2, 10, 6, ink); r(1, 8, 3, 10, 1); r(20, 8, 3, 10, 1); r(8, 8, 8, 12, 0); r(10, 10, 4, 7, up ? 2 : 1); r(4, 21 - step, 5, 3, ink); r(15, 21, 5, 3, ink); for (let i = 0; i < (e.heat || 0); i++) r(7 + i * 4, 0, 2, 4, 2);
    } else if (e.rare === 'wild40') {
      r(9, 5, 6, 17, ink); r(5, 8, 14, 8, 1); r(8, 10, 8, 6, 0); r(10, 11, 4, 3, up ? 2 : 1); r(1, 1, 5, 6, ink); r(18, 1, 5, 6, ink); r(5, 4, 4, 6, ink); r(15, 4, 4, 6, ink); r(1, 18, 8, 3, 1); r(15, 18, 8, 3, 1); r(4, 21 - step, 5, 3, ink); r(15, 21, 5, 3, ink);
    } else if (e.rare === 'wild41') {
      r(4, 8, 16, 11, ink); r(3, 4, 6, 6, ink); r(15, 4, 6, 6, ink); r(5, 5, 2, 2, 0); r(17, 5, 2, 2, 0); r(7, 11, 10, 5, 0); r(9, 13, 6, 2, 1); r(0, 16 + step, 7, 5, 1); r(17, 16 + step, 7, 5, 1); if (up) r(10, 11, 4, 3, 2);
    } else if (e.rare === 'wild42') {
      r(7, 3, 10, 4, ink); r(4, 7, 16, 12, 1); r(8, 8, 8, 8, ink); r(10, 10, 4, 4, 0); r(1, 10, 3, 7, ink); r(20, 10, 3, 7, ink); r(6, 19, 4, 4, ink); r(14, 19, 4, 4, ink); r(0, 2 + step, 5, 3, 2); r(19, 2 - step, 5, 3, 2); if (up) r(10, 12, 4, 3, 2);
    } else if (e.rare === 'wild28') {
      r(6, 5, 12, 14, ink); r(7, 0, 3, 7, 1); r(14, 0, 3, 7, 1); r(9, 8, 6, 6, 0); r(10, 10, 4, 2, up ? 2 : 1); for (let i = 0; i < 4; i++) { r(1, 6 + i * 4 + step, 6, 1, ink); r(17, 6 + i * 4 + step, 6, 1, ink); r(1, 6 + i * 4 + step, 1, 3, 1); r(22, 6 + i * 4 + step, 1, 3, 1); }
    } else if (e.rare === 'wild30') {
      r(6, 3, 12, 2, ink); r(3, 6, 2, 12, ink); r(19, 6, 2, 12, ink); r(6, 19, 12, 2, ink); r(8, 8, 8, 8, 1); r(10, 10, 4, 4, up ? 2 : 0); r(0, 1 + step, 4, 4, 2); r(20, 19 - step, 4, 4, 2); r(10, 0, 3, 6, 1); r(10, 18, 3, 6, 1);
    } else if (e.rare === 'wild31') {
      r(4, 2, 16, 18, ink); r(7, 5, 4, 4, 0); r(13, 5, 4, 4, 0); r(7, 13, 10, 4, 0); r(8, 14, 8, 1, 2); r(0, 5 + step, 4, 9, 1); r(20, 5 - step, 4, 9, 1); r(8, 20, 3, 3, 1); r(13, 20, 3, 3, 1); if (up) r(10, 10, 4, 3, 1);
    } else if (e.rare === 'wild34') {
      r(2, 1, 4, 9, ink); r(10, 0, 4, 7, ink); r(18, 1, 4, 9, ink); r(2, 8, 20, 4, 1); r(4, 12, 16, 8, ink); r(7, 13, 10, 6, 0); r(10, 15, 4, 3, up ? 2 : 1); r(step, 21, 6, 2, 1); r(18 - step, 21, 6, 2, 1);
    } else if (e.rare === 'wild35') {
      r(10, 0, 4, 5, ink); r(6, 4, 12, 5, ink); r(2, 8, 20, 9, ink); r(6, 17, 12, 5, ink); r(8, 7, 8, 10, 1); r(10, 9, 4, 6, up ? 2 : 0); r(1, 3 + step, 4, 6, 1); r(19, 3 + step, 4, 6, 1); r(0, 18, 5, 4, 1); r(19, 18, 5, 4, 1);
    } else if (e.rare === 'wild36') {
      r(9, 0, 6, 4, 1); r(6, 4, 12, 4, ink); r(4, 8, 16, 10, ink); r(1, 18, 22, 3, ink); r(5, 10, 14, 7, 1); r(9, 11, 6, 7, 0); r(10 + (e.state === 'warn' ? Math.floor(G.time * 8) % 3 - 1 : step), 14, 3, 7, up ? 2 : 1); r(3, 21, 4, 2, 1); r(17, 21, 4, 2, 1);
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
  return { setup, tick, live, draw, soften, fallen, stageOver, sightings, mode, taken, shoved, charged, chest, wages, gold, main, power, reveal, blocked, pace, rooted, drag, crate, charge, curse, frost, famine, did, mend, tax, crystal };
})();
