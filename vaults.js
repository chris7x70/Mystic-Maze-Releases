'use strict';
// ===== Treasure Rush: The Three Vaults. Three doors that look alike hide three fortunes; any key opens any door; only banked treasure counts. =====
// G.rush is what everyone may know (it is sent to other devices). G.vaultPlan stays on the host: which fortune lies behind which door,
// which chests and monsters carry a key, and who guards a room. Computer warriors never read it. Nothing exists inside a room until it is opened.
const RUSH = {
  coin: 25, gem: 100, chest: 150, chests: 4,                       // what ordinary treasure is worth, and how many plain chests the maze starts with
  start: 3000, hold: 400, coins: .56, waves: [45, 90, 135, 180, 225], wave: 600, waveHold: 240,   // ordinary treasure: at the start, kept back for monsters and crates, and what grows back
  keyChest: .08, keyElite: .15, keyCrate: .02, keyAt: 20, keyWalk: 16, pulse: 40, aid: 60,   // bonus keys, and what happens when the hunt stalls
  tele: .6, leash: 5, lost: 4, piles: 12, share: .2,
  tiers: [{ name: 'TREASURE', loose: 300, chest: 700, native: 2, elite: 0, late: 0, runes: 1, stones: 0 }, { name: 'ROYAL', loose: 750, chest: 1750, native: 2, elite: 1, late: 0, runes: 2, stones: 1 }, { name: 'LEGENDARY', loose: 1500, chest: 3500, native: 3, elite: 1, late: 2, runes: 3, stones: 2 }],
  favor: 20, favorReach: 2.5, favorUp: .25, warn: 45, panic: 10,
  bankGap: 16, door: [8, 20], fair: 5, roomGap: 14, tries: 60, loose: 25,   // the maze: tiles between banks, from a door to its closest bank, and how unequal the starts may be
  goal: [4000, 4000, 4000, 4000, 4500, 4500, 5000, 5000], dur: 300, over: 500, overUp: .05, overMax: .25, legend: .1
};
const HOARDS = [
  ['EMBER CROWN', 'flame', 'rise', '2....2|2...22|22..22|.22222|..2222|..2202|..2200|..2220|...222'], ['ETERNAL DIAMOND', 'ray', 'out', '..2222|.21121|211211|222222|.21121|..2112|...211|....21|.....2'],
  ['HEARTWOOD', 'leaf', 'fall', '.....2|...2.2|..2221|.22221|..2221|.22221|222221|..2221|.....1'], ["KING'S BURIAL HOARD", 'ghost', 'rise', '2....2|22..22|222.22|222222|222202|222022|222202|222222|111111'],
  ["PIRATE KING'S FORTUNE", 'coin', 'out', '2..2.2|222222|......|.22222|222222|220022|222220|.22222|..2020'], ['SUN SCARAB', 'wing', 'out', '......|22..22|222222|222201|.22201|..2201|..2221|...222|..2..2'],
  ['MOTHER LODE', 'ember', 'out', '.222..|222...|22.2..|2...2.|.....2|....22|...2..|..2...|.2....'], ["FIRST DRAGON'S HOARD", 'wind', 'rise', '......|...222|.22222|222110|221110|222110|.22222|...222|......'],
  ["SERPENT'S PEARL", 'bubble', 'rise', '..2222|.2....|2..222|2.2...|2.2.22|2.2...|2..222|.2....|..2222'], ["BLOOD REGENT'S RUBY", 'drop', 'rise', '2.....|22...2|222..2|222222|222222|2.2222|..2.22|....22|.....2'],
  ["TIDE KING'S TRIBUTE", 'wave', 'out', '2....2|2....2|22..22|.2..22|.22222|...222|.....2|.....2|.....2'], ["ARCHMAGE'S RESERVE", 'rune', 'spin', '......|.2222.|211112|211112|211112|211112|222222|.....2|......'],
  ["EMPEROR'S RANSOM", 'ember', 'out', '..2222|.21112|211212|222222|200002|222202|211202|.21202|..2222'], ["SILK QUEEN'S DOWRY", 'web', 'out', '2....2|.2...2|..2.22|...222|222222|...222|..2.22|.2...2|2....2'],
  ['STARFALL TREASURY', 'ray', 'spin', '..2...|..2...|.222..|22222.|.222..|..2...|..2...|......|....22'], ["JESTER'S PURSE", 'confetti', 'fall', '.....2|2...22|22.222|222221|.22221|..2222|.11111|..2...|.....2'],
  ['EYE OF INFINITY', 'ember', 'in', '......|...222|.22...|22..22|2..220|22..22|.22...|...222|......']
];

// ---------- the maze ----------
const Vaults = {
  // called by shapeWorld() on a finished maze. Works on copies until a layout holds, so a bad draw costs nothing
  shape(W, r) {
    const base = W.t, I = (x, y) => y * MW + x; let best = null, tries = 0;
    for (; tries < RUSH.tries + RUSH.loose && !best; tries++) best = Vaults.draw(base.slice(), r, Vaults.places(r), tries >= RUSH.tries);
    if (!best) { best = Vaults.draw(base.slice(), r, { rooms: [[7, 13, 1], [21, 13, 0], [35, 13, 3]], banks: [[23, 5], [23, 25]] }, 2); best.fallback = true; }
    base.set(best.t); W.vaults = best.rooms; W.banks = best.banks; W.chambers = best.banks.map(b => b.slice()); W.layout = { tries, relaxed: tries > RUSH.tries, fallback: !!best.fallback, walks: best.walks };
    const near = (x, y, n) => best.banks.some(b => Math.abs(b[0] - x) <= n && Math.abs(b[1] - y) <= n), room = (x, y, n) => best.rooms.some(v => x >= v.x - n && y >= v.y - n && x <= v.x + 4 + n && y <= v.y + 4 + n), front = (x, y) => best.rooms.some(v => v.front.some(f => f[0] === x && f[1] === y));
    const clear = q => !near(q.x, q.y, 1) && !room(q.x, q.y, 1) && !front(q.x, q.y);
    const lane = q => { if (q.type !== 'arrow') return true; for (let k = 1; k < 12; k++) { const x = q.x + DX[q.dir] * k, y = q.y + DY[q.dir] * k; if (SOLID[base[I(x, y)]]) return true; if (near(x, y, 1)) return false; } return true; };
    for (const q of W.traps) if (q.type === 'gate' && !(clear(q) && !near(q.x, q.y, 2)) && base[I(q.x, q.y)] === T.GATEO) base[I(q.x, q.y)] = T.FLOOR;
    for (const q of W.traps) if (q.type === 'arrow' && clear(q) && (near(q.x, q.y, 2) || !lane(q)) && base[I(q.x, q.y)] === T.ARROW) base[I(q.x, q.y)] = T.WALL;
    W.traps = W.traps.filter(q => clear(q) && !near(q.x, q.y, 2) && lane(q) && (q.type !== 'arrow' || base[I(q.x, q.y)] === T.ARROW));
    for (const s of W.spawners) if (base[I(s.x, s.y)] === T.SPAWN && (near(s.x, s.y, 3) || SOLID[base[I(s.x + DX[s.dir], s.y + DY[s.dir])]] && base[I(s.x + DX[s.dir], s.y + DY[s.dir])] !== T.CRATE && base[I(s.x + DX[s.dir], s.y + DY[s.dir])] !== T.BARREL)) base[I(s.x, s.y)] = T.WALL;
    W.torches = W.torches.filter(q => !room(q.x, q.y, 1));   // every room looks the same from outside
    W.spawners = W.spawners.filter(s => base[I(s.x, s.y)] === T.SPAWN); W.secrets = W.secrets.filter(s => base[I(s.x, s.y)] === T.FLOOR && clear(s) && [0, 1, 2, 3].every(d => SOLID[base[I(s.x + DX[d], s.y + DY[d])]]));
    // ordinary treasure is laid out anew, within the budget of the opening
    const secret = c => W.secrets.some(s => s.x === c.x && s.y === c.y); let plain = 0;
    W.chests = W.chests.filter(c => c.kind === 'secret' ? secret(c) : c.kind === 'normal' && clear(c) && base[I(c.x, c.y)] === T.FLOOR && ++plain <= RUSH.chests);
    W.items = W.items.filter(i => !['gold', 'gem', 'relic'].includes(i.type) && clear(i) && base[I(i.x, i.y)] === T.FLOOR);
    const busy = new Set(W.items.concat(W.chests, W.traps, W.secrets).map(q => I(q.x, q.y))), spots = []; const D = Vaults.walk(base, [[STARTS[0].x, STARTS[0].y]]);
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (base[I(x, y)] === T.FLOOR && D[I(x, y)] >= 0 && !busy.has(I(x, y)) && clear({ x, y }) && STARTS.every(s => Math.abs(s.x - x) + Math.abs(s.y - y) > 3)) spots.push([x, y]);
    r.shuffle(spots); while (plain < RUSH.chests && spots.length) { const [x, y] = spots.pop(); W.chests.push({ x, y, state: 0, kind: 'normal' }); plain++; }
    let left = RUSH.start - RUSH.hold - W.chests.length * RUSH.chest, gems = Math.floor(left * (1 - RUSH.coins) / RUSH.gem); const lay = (type, v) => { const s = spots.pop(); if (!s || left < v) return false; left -= v; W.items.push({ type, x: s[0], y: s[1] }); return true; };
    while (gems-- > 0 && lay('gem', RUSH.gem)); while (lay('gold', RUSH.coin));
    W.keep = new Set(); for (const [x, y] of best.banks) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) W.keep.add(I(x + i, y + j)); for (const v of best.rooms) { for (const q of v.doors.concat(v.front)) W.keep.add(I(q[0], q[1])); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) W.keep.add(I(v.x + i, v.y + j)); }   // nothing falls, burns or spawns here
  },
  // three rooms far from each other, two banks on opposite sides: [left, top, side of the door], [x, y]
  places(r) {
    const odd = (a, b) => a + 2 * r.int(0, (b - a) >> 1), up = r.chance(.5), b = up ? [odd(13, 33), odd(3, 7)] : [odd(5, 9), odd(11, 19)], banks = [b, [46 - b[0] + (r.int(-1, 1) * 2), 30 - b[1]]];
    const rooms = []; for (let k = 0; k < 90 && rooms.length < 3; k++) {
      const x = odd(3, 39), y = odd(3, 23); if (STARTS.some(s => x - 1 <= s.x + 3 && x + 5 >= s.x - 3 && y - 1 <= s.y + 3 && y + 5 >= s.y - 3) || banks.some(q => q[0] >= x - 3 && q[0] <= x + 7 && q[1] >= y - 3 && q[1] <= y + 7)) continue;
      if (rooms.some(o => Math.abs(o[0] - x) + Math.abs(o[1] - y) < RUSH.roomGap || Math.abs(o[0] - x) < 8 && Math.abs(o[1] - y) < 8)) continue; const sides = r.shuffle([0, 1, 2, 3]).filter(d => d === 0 ? y > 4 : d === 2 ? y < 22 : d === 3 ? x > 4 : x < 38); rooms.push([x, y, sides[0]]);
    }
    return { rooms, banks };
  },
  // steps from some tiles to everywhere; crates and barrels can be broken by anyone, so they count as open
  walk(t, from, not) { const D = new Int16Array(MW * MH).fill(-1), q = []; for (const [x, y] of from) { D[y * MW + x] = 0; q.push(y * MW + x); } for (let h = 0; h < q.length; h++) for (let d = 0; d < 4; d++) { const j = q[h] + DX[d] + DY[d] * MW, k = t[j]; if (D[j] < 0 && j !== not && (!SOLID[k] || k === T.CRATE || k === T.BARREL)) { D[j] = D[q[h]] + 1; q.push(j); } } return D; },
  draw(t, r, plan, loose) {
    if (plan.rooms.length < 3) return null; const I = (x, y) => y * MW + x, inside = (x, y) => x > 0 && y > 0 && x < MW - 1 && y < MH - 1, rim = new Set();
    // the old middle vault and the way out are not part of this mode: the middle becomes an open square
    t[I(VAULT.door.x, VAULT.door.y)] = T.FLOOR; for (const [x, y] of [[23, 12], [20, 15], [26, 15]]) t[I(x, y)] = T.FLOOR; t[I(EXITPOS.x, EXITPOS.y)] = T.FLOOR;
    const rooms = plan.rooms.map(([x, y, side]) => {
      for (let j = -1; j <= 5; j++) for (let i = -1; i <= 5; i++) { const edge = i < 0 || j < 0 || i > 4 || j > 4; t[I(x + i, y + j)] = edge ? T.WALL : T.POST; if (edge) rim.add(I(x + i, y + j)); }
      const k = r.chance(.5) ? 1 : 3, at = side === 0 ? [[x + 2, y - 1], [x + k, y - 1]] : side === 2 ? [[x + 2, y + 5], [x + k, y + 5]] : side === 3 ? [[x - 1, y + 2], [x - 1, y + k]] : [[x + 5, y + 2], [x + 5, y + k]];
      return { x, y, side, doors: at, front: at.map(q => [q[0] + DX[side], q[1] + DY[side]]), cx: x + 2, cy: y + 2 };
    });
    for (const [x, y] of plan.banks) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!inside(x + i, y + j) || rim.has(I(x + i, y + j))) return null; t[I(x + i, y + j)] = T.FLOOR; }
    for (const v of rooms) { for (const [x, y] of v.front) { if (!inside(x, y) || rim.has(I(x, y))) return null; t[I(x, y)] = T.FLOOR; } for (const [x, y] of v.doors) t[I(x, y)] = T.POST; }
    // more ways round, then every corner that the rooms cut off is joined again
    const between = () => { const out = []; for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const i = I(x, y); if (t[i] !== T.WALL || rim.has(i)) continue; for (const [a, b] of [[i - 1, i + 1], [i - MW, i + MW]]) if (!SOLID[t[a]] && !SOLID[t[b]]) { out.push([i, a, b]); break; } } return r.shuffle(out); };
    const w = between(); for (let k = 0; k < w.length * .09; k++) t[w[k][0]] = T.FLOOR;
    const lone = i => [1, -1, MW, -MW].some(d => t[i + d] === T.CRACK) && [1, -1, MW, -MW].every(d => SOLID[t[i + d]]), seat = [[STARTS[0].x, STARTS[0].y]];
    for (let n = 0; n < 60; n++) {
      const D = Vaults.walk(t, seat); let cut = -1; for (let i = 0; i < t.length && cut < 0; i++) if (!SOLID[t[i]] && D[i] < 0 && !lone(i)) cut = i; if (cut < 0) break;
      const E = Vaults.walk(t, [[cut % MW, (cut / MW) | 0]]), q = between().find(([, a, b]) => D[a] >= 0 && E[b] >= 0 || D[b] >= 0 && E[a] >= 0); if (q) { t[q[0]] = T.FLOOR; continue; }
      if (rooms.some(v => v.front.some(f => E[I(f[0], f[1])] >= 0)) || plan.banks.some(b => E[I(b[0], b[1])] >= 0) || STARTS.some(s => E[I(s.x, s.y)] >= 0)) return null; for (let i = 0; i < t.length; i++) if (E[i] >= 0) t[i] = T.WALL;   // a pocket nobody can use is filled in
    }
    // measured with every vault shut. Ways that are too long are shortened by opening the wall that helps the most
    const S = Vaults.walk(t, seat); if (![...plan.banks, ...rooms.flatMap(v => v.front), ...STARTS.map(s => [s.x, s.y])].every(q => S[I(q[0], q[1])] >= 0)) return null;
    const measure = () => { const B = plan.banks.map(b => Vaults.walk(t, [b])), C = Vaults.walk(t, plan.banks); return { C, gap: B[0][I(plan.banks[1][0], plan.banks[1][1])], doors: rooms.map(v => Math.min(...v.front.map(f => C[I(f[0], f[1])]))), starts: STARTS.map(s => C[I(s.x, s.y)]) }; };
    const wide = loose ? 6 : 0, far = RUSH.door[1] + wide, fair = RUSH.fair + wide / 2, spread = m => Math.max(...m.starts) - Math.min(...m.starts); let m = measure();
    if (loose < 2 && (m.gap < RUSH.bankGap || m.doors.some(d => d < RUSH.door[0] - wide / 3))) return null;
    const shorten = (from, lo, hi) => { const F = Vaults.walk(t, from), L = between().map(([i, a, b]) => [i, Math.min(F[a] + m.C[b], F[b] + m.C[a]) + 2]).filter(q => q[1] >= lo).sort((a, b) => a[1] - b[1]); const good = L.filter(q => q[1] <= hi), q = good.length ? r.pick(good) : L[0]; if (!q) return false; t[q[0]] = T.FLOOR; m = measure(); return true; };
    for (let n = 0; n < 12; n++) { const d = m.doors.findIndex(v => v > far); if (d >= 0) { if (!shorten(rooms[d].front, RUSH.door[0], far)) break; continue; } if (spread(m) <= fair) break; const lo = Math.min(...m.starts), k = m.starts.indexOf(Math.max(...m.starts)); if (!shorten([[STARTS[k].x, STARTS[k].y]], lo, lo + fair)) break; }
    const fits = () => m.gap >= RUSH.bankGap && m.doors.every(d => d >= RUSH.door[0] - wide / 3 && d <= far) && spread(m) <= fair; if (loose < 2 && !fits()) return null;
    // two ways to each bank: no single tile outside it can shut it off
    for (const b of plan.banks) for (let n = 0; n < 6; n++) {
      const own = (i) => Math.abs(i % MW - b[0]) <= 1 && Math.abs(((i / MW) | 0) - b[1]) <= 1, D = Vaults.walk(t, [b]); let c = I(STARTS[0].x, STARTS[0].y), neck = -1;
      while (D[c] > 0) { if (!own(c) && c !== I(STARTS[0].x, STARTS[0].y) && !STARTS.some(s => Math.abs(c % MW - s.x) <= 2 && Math.abs(((c / MW) | 0) - s.y) <= 2) && Vaults.walk(t, [b], c)[I(STARTS[0].x, STARTS[0].y)] < 0) { neck = c; break; } c = [1, -1, MW, -MW].map(d => c + d).find(j => D[j] === D[c] - 1); }
      if (neck < 0) break; if (n === 5) return null; const N = Vaults.walk(t, [b], neck), q = between().find(([, a, e]) => (N[a] >= 0) !== (N[e] >= 0) && a !== neck && e !== neck); if (!q) return null; t[q[0]] = T.FLOOR;
    }
    m = measure(); if (loose < 2 && !fits()) return null; return { t, rooms, banks: plan.banks, walks: { gap: m.gap, doors: m.doors, starts: m.starts } };
  },

  // ---------- the start of a round ----------
  setup() {
    const W = G.W, value = i => i.type === 'gold' ? RUSH.coin : i.type === 'gem' ? RUSH.gem : 0; G.items = G.items.filter(i => i.type !== 'relic');
    const out = G.items.reduce((a, i) => a + value(i), 0), shut = W.chests.length * RUSH.chest;
    G.items = G.items.filter(i => i.type !== 'hourglass');
    G.rush = { vaults: W.vaults.map(v => ({ x: v.x, y: v.y, cx: v.cx, cy: v.cy, side: v.side, doors: v.doors, front: v.front, open: false, tier: -1, left: 0, ready: false, looted: false, at: 0 })), banks: W.banks, arrive: [], last: 0, hint: null, warned: 0, met: false, best: -1, jackpot: -1, places: null, total: 0 };
    // drawn from its own chance, never from the seed of the maze: a seed that is known gives nothing away
    const tiers = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tiers[i], tiers[j]] = [tiers[j], tiers[i]]; }
    G.vaultPlan = { hid: false, tiers, guards: [[], [], []], wait: [0, 0, 0], sources: [], q: [], n: 0, spare: 0, wave: 0, ledger: { avail: RUSH.start - out - shut, shut, ordinary: out, bonus: 0, vault: 0 } };
    for (const c of W.chests) c.paid = RUSH.chest; G.sched = G.sched.filter(e => e[1] !== 'goldkey' && e[2] !== 'royal'); for (const p of G.players) Vaults.fresh(p);
    for (let i = 0; i < 2; i++) { const s = dropPool(false); if (s.length) { const [x, y] = mrand.pick(s); spawnEnemy('gremlin', x, y, false); } }   // thieves
  },
  fresh(p) { p.pouch = 0; p.bank = 0; p.ms = 0; p.lastDep = 0; p.bestDep = 0; p.stolen = 0; p.opened = 0; p.favor = 0; p.dep = null; },
  // one certain key near each room, hidden once everybody is armed: at least one lies in a chest and at least one is carried by an elite
  sources() {
    const V = G.rush.vaults, kinds = mrand.shuffle(['chest', 'elite', mrand.pick(['chest', 'elite'])]), D = Vaults.walk(G.t, STARTS.map(s => [s.x, s.y])), region = (x, y) => { let b = 0, bd = 1e9; V.forEach((v, i) => { const d = Math.hypot(v.cx - x, v.cy - y); if (d < bd) { bd = d; b = i; } }); return b; }, S = G.vaultPlan.sources;
    // a good walk from every corner, so that the first door takes some finding
    const pool = i => { const all = dropPool(false).filter(([x, y]) => D[idx(x, y)] >= 0 && G.players.every(p => !p.alive || Math.abs(tx(p) - x) + Math.abs(ty(p) - y) > 6)), own = all.filter(([x, y]) => region(x, y) === i).sort((a, b) => D[idx(...b)] - D[idx(...a)]), far = own.filter(([x, y]) => D[idx(x, y)] >= RUSH.keyWalk); return far.length > 3 ? far : own.length ? own.slice(0, 6) : all; };
    V.forEach((v, i) => {
      if (kinds[i] === 'chest') { let L = G.W.chests.filter(c => c.kind === 'normal' && c.state === 0 && region(c.x, c.y) === i && D[idx(c.x, c.y)] >= RUSH.keyWalk); if (!L.length) { const c = G.W.chests.find(c => c.kind === 'normal' && c.state === 0 && !S.some(s => s.c === c)), [x, y] = mrand.pick(pool(i)); if (c) { c.x = x; c.y = y; L = [c]; } else { L = [{ x, y, state: 0, kind: 'normal', paid: 0 }]; G.W.chests.push(L[0]); } G.fx.push({ k: 'ring', x: x * TS + 8, y: y * TS + 8, t: .35 }); } S.push({ c: mrand.pick(L), v: i }); }
      else { const [x, y] = mrand.pick(pool(i)), e = spawnEnemy(Vaults.kin(true), x, y, true); if (e) { e.hp = e.maxhp = Math.round(e.maxhp * .8); S.push({ e, v: i }); } }
    });
  },
  // compact fighters of this world
  kin(strong) { const L = worldPop().p.concat(worldPop().e).filter(id => { const B = BEST[id]; return B.sz === 1 && B.tier <= 3 && B.act !== 'flee' && B.det > 0; }), top = Math.max(...L.map(id => BEST[id].tier)); return mrand.pick(strong ? L.filter(id => BEST[id].tier === top) : L.filter(id => BEST[id].tier >= Math.min(2, top))); },

  // ---------- small questions ----------
  shut: () => G.rush.vaults.filter(v => !v.open).length,
  loose: () => G.items.filter(i => i.type === 'key' && i.k === 'vault'),
  keys: () => Vaults.loose().length + G.players.filter(p => p.key === 'vault').length + G.drops.filter(d => d.kind === 'vkey').length,
  left: () => G.dur + G.bonusTime - G.time,
  onBank: (x, y) => G.rush.banks.some(b => Math.abs(b[0] - x) <= 1 && Math.abs(b[1] - y) <= 1),
  room: (x, y, n) => G.rush.vaults.findIndex(v => x >= v.x - (n || 0) && y >= v.y - (n || 0) && x < v.x + 5 + (n || 0) && y < v.y + 5 + (n || 0)),
  mine: i => i.type === 'gold' || i.type === 'gem' || i.type === 'pile' || i.type === 'bag' || i.type === 'key',
  worth: i => i.type === 'gold' ? RUSH.coin : i.type === 'gem' ? RUSH.gem : i.type === 'pile' || i.type === 'bag' ? i.v : 0,
  // what stands before a warrior: a door or a chest, only from right beside it
  near(p) {
    if (!G.rush) return null; const x = tx(p), y = ty(p);
    for (let i = 0; i < 3; i++) { const v = G.rush.vaults[i]; if (!v.open) { if (v.doors.some(d => Math.abs(d[0] - x) + Math.abs(d[1] - y) === 1)) return { i, k: 'door' }; } else if (!v.looted && Math.max(Math.abs(v.cx - x), Math.abs(v.cy - y)) === 1) return { i, k: 'chest' }; } return null;
  },
  chip(p) { const n = Vaults.near(p); return !n ? null : n.k === 'door' ? { text: 'UNLOCK', ok: p.key === 'vault' } : { text: 'OPEN', ok: G.rush.vaults[n.i].ready }; },

  // ---------- treasure: every coin is accounted for ----------
  // ordinary treasure only appears while the maze still has some to give; otherwise something else lies there
  mint(type) {
    const L = G.vaultPlan.ledger; if (type === 'relic') type = 'gem'; if (type !== 'gold' && type !== 'gem') return type;
    if (type === 'gem' && L.avail < RUSH.gem) type = 'gold'; const v = type === 'gem' ? RUSH.gem : RUSH.coin; if (L.avail < v) return 'crystal'; L.avail -= v; L.ordinary += v; return type;
  },
  // a thief took it: it goes back to what the maze can give, and returns when the thief falls
  robbed(type) { const v = type === 'gold' ? RUSH.coin : type === 'gem' ? RUSH.gem : 0; if (G.rush && v) { G.vaultPlan.ledger.ordinary -= v; G.vaultPlan.ledger.avail += v; } },
  floor: () => G.items.reduce((a, i) => a + Vaults.worth(i), 0),
  audit() { const L = G.vaultPlan.ledger; return L.ordinary + L.bonus + L.vault - Vaults.floor() - G.players.reduce((a, p) => a + p.bank + p.pouch, 0); },
  gain(p, v, say) { p.pouch += v; if (say !== false) floatText(p.x, p.y - 14, '+' + v, 2); },
  take(p, it) {
    if (it.type === 'key') { p.key = 'vault'; sfx('key'); floatText(p.x, p.y - 14, 'VAULT KEY', 2); return; }
    if (it.type === 'pile') { Vaults.gain(p, it.v); sfx('gem'); addScore(p, 10); return; }
    if (it.type === 'bag') { Vaults.gain(p, it.v); sfx('chest'); if (it.who.some(id => id !== p.id && (!G.coop || G.players[id].team !== p.team))) { p.stolen++; floatText(p.x, p.y - 24, 'STOLEN!', 2); } return; }
    const v = Vaults.worth(it); collect(p, it); Vaults.gain(p, v); if (p.favor > 0) { const b = Math.floor(v * RUSH.favorUp); G.vaultPlan.ledger.bonus += b; Vaults.gain(p, b, false); }
  },
  // exact parts of a sum, in round numbers as far as it goes
  split(sum, n) { const out = []; for (let k = n; k > 0; k--) { const v = k === 1 ? sum : Math.round(sum / k / 25) * 25; out.push(v); sum -= v; } return out.filter(v => v > 0); },
  scatter(i, sum) {
    const v = G.rush.vaults[i], used = new Set(G.items.map(q => idx(Math.floor(q.x / TS), Math.floor(q.y / TS)))), spots = []; const inner = v.doors.map(d => [d[0] - DX[v.side], d[1] - DY[v.side]]), R = bfs(v.cx + (v.side === 1 ? 1 : v.side === 3 ? -1 : 0), v.cy + (v.side === 2 ? 1 : v.side === 0 ? -1 : 0), (a, b) => !solidT(a, b), 12);
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const d = R.dist[idx(x, y)]; if (d < 0 || tileAt(x, y) !== T.FLOOR || G.W.traps.some(t => t.x === x && t.y === y) || inner.concat(v.doors, v.front).some(q => q[0] === x && q[1] === y) || Vaults.onBank(x, y)) continue; spots.push([x, y, (Vaults.room(x, y) === i ? 0 : 50 + d) + (used.has(idx(x, y)) ? 20 : 0) + Math.random()]); }
    spots.sort((a, b) => a[2] - b[2]); const L = Vaults.split(sum, Math.min(RUSH.piles, Math.max(1, Math.floor(sum / 50)))); G.vaultPlan.ledger.vault += sum;
    L.forEach((n, k) => { const s = spots[k % spots.length]; spawnItem('pile', s[0] * TS + 8, s[1] * TS + 8, { v: n }); G.fx.push({ k: 'lob', x0: v.cx * TS + 8, y0: v.cy * TS + 8, x1: s[0] * TS + 8, y1: s[1] * TS + 8, t: .35, dur: .35 }); });
  },
  // the closest safe tile that can be walked to
  safe(px, py, not) {
    const S = Vaults.walk(G.t, [[STARTS[0].x, STARTS[0].y]]), cx = Math.floor(px / TS), cy = Math.floor(py / TS); let best = [STARTS[0].x, STARTS[0].y], bd = 1e9;
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const d = Math.abs(x - cx) + Math.abs(y - cy); if (d >= bd || S[idx(x, y)] < 0 || tileAt(x, y) !== T.FLOOR || G.W.traps.some(t => t.x === x && t.y === y) || not && not[0] === x && not[1] === y) continue; bd = d; best = [x, y]; } return best;
  },
  drop(type, px, py, extra, not) { const [x, y] = Vaults.safe(px, py, not); return spawnItem(type, x * TS + 8, y * TS + 8, extra); },
  // a warrior fell: the key and everything unbanked lie there for anyone
  fallen(p) {
    let at = null; if (p.key === 'vault') { const k = Vaults.drop('key', p.x, p.y, { k: 'vault' }); at = [Math.floor(k.x / TS), Math.floor(k.y / TS)]; p.key = null; floatText(p.x, p.y - 14, 'KEY DROPPED', 2); } p.favor = 0; if (!(p.pouch > 0)) return;
    const v = p.pouch, b = Vaults.drop('bag', p.x, p.y, { v, who: [p.id] }, at); p.pouch = 0; const o = G.items.find(i => i !== b && i.type === 'bag' && Math.abs(i.x - b.x) + Math.abs(i.y - b.y) <= TS); if (o) { o.v += v; for (const id of b.who) if (!o.who.includes(id)) o.who.push(id); G.items.splice(G.items.indexOf(b), 1); } floatText(p.x, p.y - 24, v + ' DROPPED', 1);
  },

  // ---------- keys ----------
  giveKey(px, py) { if (!G.vaultPlan.hid || !Vaults.shut() || Vaults.keys() >= Vaults.shut()) return false; const k = Vaults.drop('key', px, py, { k: 'vault' }); G.fx.push({ k: 'ring', x: k.x, y: k.y, t: .35 }); sfx('secret'); floatText(k.x, k.y - 14, 'A VAULT KEY!', 2); return true; },
  source(f, px, py, chance) { const S = G.vaultPlan.sources, i = S.findIndex(f); if (i >= 0) { if (Vaults.giveKey(px, py) || !Vaults.shut()) S.splice(i, 1); else S[i] = { owed: true, v: S[i].v, x: px, y: py }; } else if (mrand.chance(chance)) Vaults.giveKey(px, py); },
  // an ordinary chest was opened
  chest(p, c) { const L = G.vaultPlan.ledger; let v = c.paid || 0; if (v) L.shut -= v; else { v = Math.min(RUSH.chest, L.avail); L.avail -= v; } if (v) { L.ordinary += v; Vaults.gain(p, v); if (p.favor > 0) { const b = Math.floor(v * RUSH.favorUp); L.bonus += b; Vaults.gain(p, b, false); } } Vaults.source(s => s.c === c, c.x * TS + 8, c.y * TS + 8, RUSH.keyChest); },
  slain(e) { if (e.vg === undefined && !e.summoned && !e.decoy) Vaults.source(s => s.e === e, e.x, e.y, e.elite || e.guardian ? RUSH.keyElite : 0); },
  // nobody opens anything: show where a key is, then send one down
  watch() {
    const R = G.rush, P = G.vaultPlan, n = Vaults.shut(); if (!n) { R.hint = null; if (P.over) return; P.over = true; G.items = G.items.filter(i => i.type !== 'key' || i.k !== 'vault'); G.drops = G.drops.filter(d => d.kind !== 'vkey'); for (const p of G.players) if (p.key === 'vault') p.key = null; P.sources = []; return; }
    for (const s of P.sources.slice()) if (s.owed && Vaults.keys() < n) { P.sources.splice(P.sources.indexOf(s), 1); Vaults.giveKey(s.x, s.y); }
    if (!P.hid) return; const wait = G.time - R.last, L = Vaults.loose(); if (wait < RUSH.pulse) { R.hint = null; return; }
    const who = G.players.filter(p => p.alive), far = (x, y) => Math.min(...who.map(p => Math.hypot(p.x - x, p.y - y)), 1e9), at = L.length ? L.map(i => [i.x, i.y]) : P.sources.map(s => s.c ? [s.c.x * TS + 8, s.c.y * TS + 8] : s.e && G.enemies.includes(s.e) ? [s.e.x, s.e.y] : null).filter(Boolean); at.sort((a, b) => far(...a) - far(...b)); R.hint = Vaults.keys() < n || L.length ? at[0] || null : null;
    if (wait < RUSH.aid || L.length || G.drops.some(d => d.kind === 'vkey') || Vaults.keys() > n) return;
    const D = G.players.filter(p => p.alive).map(p => bfs(tx(p), ty(p), (x, y) => !solidT(x, y), 200).dist), S = Vaults.walk(G.t, [[STARTS[0].x, STARTS[0].y]]), pool = dropPool(false).filter(([x, y]) => S[idx(x, y)] >= 0 && G.players.every(p => !p.alive || Math.abs(tx(p) - x) + Math.abs(ty(p) - y) > 5));
    const even = ([x, y]) => { const d = D.map(q => q[idx(x, y)]).map(v => v < 0 ? 90 : v); return d.length ? Math.max(...d) - Math.min(...d) : 0; }, pick = mrand.shuffle(pool).slice(0, 40).sort((a, b) => even(a) - even(b))[0]; if (!pick) return;
    G.drops.push({ tx: pick[0], ty: pick[1], t: 3, ph: 0, kind: 'vkey', content: ['key:vault'] }); R.last = G.time; R.hint = null; sfx('drop_warn'); announce('A VAULT KEY FALLS FROM THE SKY!', 2.5);
  },

  // ---------- doors, guards and chests ----------
  use(p) { const n = Vaults.near(p); if (!n) return false; G.vaultPlan.q.push({ p, i: n.i, k: n.k }); return true; },
  no(p, say) { if (p.ai || p.lockT > G.time) return; p.lockT = G.time + 1.2; sfx('locked'); floatText(p.x, p.y - 14, say, 2); },
  act({ p, i, k }) {
    const v = G.rush.vaults[i], n = Vaults.near(p); if (!p.alive || !n || n.i !== i || n.k !== k) return; if (k === 'door') { if (p.key === 'vault') Vaults.open(p, i); else Vaults.no(p, 'NEED A VAULT KEY'); }
    else if (v.ready) Vaults.loot(p, i); else Vaults.no(p, 'DEFEAT THE GUARDS');
  },
  open(p, i) {
    const R = G.rush, P = G.vaultPlan, v = R.vaults[i], tier = P.tiers[i], K = RUSH.tiers[tier]; p.key = null; p.opened++; v.open = true; v.at = G.time; v.tier = tier; v.by = p.id; R.last = G.time; R.hint = null;
    for (const [x, y] of v.doors) setTile(x, y, T.FLOOR); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (x !== 2 || y !== 2) setTile(v.x + x, v.y + y, T.FLOOR);
    addScore(p, 250, true); sfx('door'); if (tier === 2) { sfx('secret'); G.shake = .25; } for (const [x, y] of v.doors) G.fx.push({ k: 'dust', x: x * TS + 8, y: y * TS + 8, t: .4 }); announce(tier === 2 ? 'LEGENDARY VAULT!  ' + HOARDS[G.worldIdx][0] : tier === 1 ? 'A ROYAL VAULT IS OPEN!' : 'A TREASURE VAULT IS OPEN!', tier === 2 ? 3 : 2);
    Vaults.scatter(i, K.loose); P.wait[i] = K.late; for (let k = 0; k < K.elite; k++) Vaults.call(i, true); for (let k = 0; k < K.native - K.late; k++) Vaults.call(i, false); v.left = K.native + K.elite;
  },
  // a guard is announced on the floor first, never on a warrior, the chest or the threshold
  post(i) {
    const v = G.rush.vaults[i], inner = v.doors.map(d => [d[0] - DX[v.side], d[1] - DY[v.side]]), L = []; for (let y = v.y; y < v.y + 5; y++) for (let x = v.x; x < v.x + 5; x++) { if (solidT(x, y) || inner.some(q => q[0] === x && q[1] === y) || G.rush.arrive.some(a => a.x === x && a.y === y) || G.players.some(p => p.alive && Math.abs(tx(p) - x) + Math.abs(ty(p) - y) < 2) || G.enemies.some(e => e.ttx === x && e.tty === y)) continue; L.push([x, y]); } return L.length ? mrand.pick(L) : null;
  },
  call(i, elite) { const s = Vaults.post(i) || [G.rush.vaults[i].cx, G.rush.vaults[i].cy]; G.rush.arrive.push({ v: i, x: s[0], y: s[1], t: RUSH.tele, elite: !!elite }); },
  guards(dt) {
    const R = G.rush, P = G.vaultPlan;
    for (const a of R.arrive.slice()) { if ((a.t -= dt) > 0) continue; if (solidT(a.x, a.y) || G.players.some(p => p.alive && tx(p) === a.x && ty(p) === a.y)) { const s = Vaults.post(a.v); a.t = s ? .3 : .15; if (s) { a.x = s[0]; a.y = s[1]; } continue; } const e = spawnEnemy(Vaults.kin(a.elite), a.x, a.y, a.elite); R.arrive.splice(R.arrive.indexOf(a), 1); if (!e) continue; e.vg = a.v; e.aware = true; e.st = 'move'; e.home = { x: R.vaults[a.v].cx, y: R.vaults[a.v].cy }; P.guards[a.v].push(e); sfx('monster_spawn'); }
    R.vaults.forEach((v, i) => {
      if (!v.open || v.ready) return; const had = P.guards[i].length, L = P.guards[i] = P.guards[i].filter(e => G.enemies.includes(e)); if (L.length < had && P.wait[i]) { for (; P.wait[i] > 0; P.wait[i]--) Vaults.call(i, false); announce('MORE GUARDS!', 1.6); }
      for (const e of L) { const far = Math.abs(e.ttx - v.cx) + Math.abs(e.tty - v.cy) > RUSH.leash + 2 || solidT(e.ttx, e.tty) && !e.phasing; e.strayT = far ? (e.strayT || 0) + dt : 0; if (e.strayT > RUSH.lost) { const s = Vaults.post(i); if (s) { G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .4 }); e.ttx = s[0]; e.tty = s[1]; e.x = s[0] * TS + 8; e.y = s[1] * TS + 8; e.strayT = 0; e.phasing = false; if (e.st === 'dash') e.st = 'move'; } } }
      v.left = L.length + P.wait[i] + R.arrive.filter(a => a.v === i).length; if (!v.left) { v.ready = true; v.at = G.time; sfx('unlock'); G.fx.push({ k: 'ring', x: v.cx * TS + 8, y: v.cy * TS + 8, t: .35 }); floatText(v.cx * TS + 8, v.cy * TS - 12, 'UNLOCKED', 2); }
    });
  },
  loot(p, i) {
    const R = G.rush, v = R.vaults[i], K = RUSH.tiers[v.tier], own = Math.round(K.chest * RUSH.share); v.looted = true; v.at = G.time; R.best = Math.max(R.best, v.tier); G.vaultPlan.ledger.vault += own; Vaults.gain(p, own); Vaults.scatter(i, K.chest - own); addScore(p, 250, true); p.stats.chests++; sfx('chest');
    const s = [v.cx + (v.side === 1 ? 1 : v.side === 3 ? -1 : 0), v.cy + (v.side === 2 ? 1 : v.side === 0 ? -1 : 0)]; for (let k = 0; k < Math.max(1, Math.round(K.runes * lean())); k++) tileItem('power', s[0], s[1], true); for (let k = 0; k < K.stones; k++) if (canStone()) placeStone(s[0] * TS + 8, s[1] * TS + 8);
    if (v.tier === 2) { R.jackpot = p.id; p.favor = RUSH.favor; announce('LEGENDARY JACKPOT!  ' + PNAME(p) + ' WEARS THE CROWN', 3); sfx('win'); G.shake = .3; } else announce(PNAME(p) + ' OPENED THE ' + K.name + ' CHEST!', 2);
  },

  // ---------- every step ----------
  tick(dt) {
    const R = G.rush, P = G.vaultPlan, L = P.ledger; if (G.over) return; Vaults.guards(dt); const legal = Vaults.left() > 0; P.n++; if (!legal) { P.q = []; return; }   // the horn has sounded
    const k = G.dur / 300; if (!P.hid && G.time >= RUSH.keyAt * Math.min(1, k)) { P.hid = true; Vaults.sources(); sfx('secret'); announce('THREE KEYS ARE HIDDEN: SEARCH CHESTS, HUNT ELITES!', 3); }   // the first seconds belong to weapons and runes
    while (P.wave < RUSH.waves.length && G.time >= RUSH.waves[P.wave] * k) { P.wave++; L.avail += RUSH.wave; Vaults.grow(RUSH.waveHold); }
    if (R.warned < 1 && Vaults.left() <= RUSH.warn) { R.warned = 1; Vaults.grow(0); announce('BANK YOUR LOOT!', 3); }
    for (const p of G.players) { if (p.dep && (p.dep.t -= dt) <= 0) p.dep = null; if (p.favor > 0 && (p.favor = Math.max(0, p.favor - dt)) > 0 && p.alive && !Vaults.onBank(tx(p), ty(p))) for (const it of G.items) if (it.type === 'gold' || it.type === 'gem') { const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy); if (d < RUSH.favorReach * TS && d > 1 && sightClear(tx(p), ty(p), Math.floor(it.x / TS), Math.floor(it.y / TS))) { it.x += dx / d * 110 * dt; it.y += dy / d * 110 * dt; } } }
    for (const it of G.items) if (it.type === 'bag' || it.type === 'key' || it.type === 'pile') { const t = tileAt(Math.floor(it.x / TS), Math.floor(it.y / TS)); if (SOLID[t] || t === T.PIT) { const [x, y] = Vaults.safe(it.x, it.y); it.x = x * TS + 8; it.y = y * TS + 8; } }
    // whoever is closest takes it; when two are equally close, the turn goes round
    const who = G.players.filter(p => p.alive && !p.escaped && !p.out), turn = p => (p.id + P.n) % 4, first = (p, q, dp, dq) => Math.abs(dp - dq) > .01 ? dp - dq : turn(p) - turn(q);
    for (let i = G.items.length - 1; i >= 0; i--) { const it = G.items[i]; if (!it || !Vaults.mine(it) || it.lockT > G.time) continue; let best = null, bd = 0; for (const p of who) { if (Math.abs(it.x - p.x) >= 9 || Math.abs(it.y - p.y) >= 9 || it.type === 'key' && p.key) continue; const d = Math.hypot(it.x - p.x, it.y - p.y); if (!best || first(p, best, d, bd) < 0) { best = p; bd = d; } } if (best) { G.items.splice(i, 1); Vaults.take(best, it); } }
    if (P.q.length) { const at = q => { const v = R.vaults[q.i]; return q.k === 'chest' ? Math.hypot(v.cx * TS + 8 - q.p.x, v.cy * TS + 8 - q.p.y) : Math.min(...v.doors.map(d => Math.hypot(d[0] * TS + 8 - q.p.x, d[1] * TS + 8 - q.p.y))); }; const q = P.q; P.q = []; q.sort((a, b) => first(a.p, b.p, at(a), at(b))).forEach(Vaults.act); }
    for (const p of who) if (p.pouch > 0 && Vaults.onBank(tx(p), ty(p))) Vaults.deposit(p);
    Vaults.watch();
  },
  deposit(p) { const v = p.pouch, b = G.rush.banks.find(q => Math.abs(q[0] - tx(p)) <= 1 && Math.abs(q[1] - ty(p)) <= 1); p.pouch = 0; p.bank += v; p.ms = p.bank; p.lastDep = G.time; p.deps = (p.deps || 0) + 1; p.bestDep = Math.max(p.bestDep, v); p.dep = { v, t: 1.2 }; sfx('unlock'); floatText(p.x, p.y - 16, v + ' BANKED!', 2); for (let k = 0; k < Math.min(6, 1 + v / 200); k++) G.fx.push({ k: 'lob', x0: p.x + k * 3 - 8, y0: p.y, x1: b[0] * TS + 8, y1: b[1] * TS - 14, t: .3 + k * .06, dur: .3 + k * .06 }); },
  // ordinary treasure comes back in quiet corners, all but what is kept for monsters and crates
  grow(keep) {
    const L = G.vaultPlan.ledger, S = Vaults.walk(G.t, [[STARTS[0].x, STARTS[0].y]]), used = new Set(G.items.map(i => idx(Math.floor(i.x / TS), Math.floor(i.y / TS)))), pool = mrand.shuffle(dropPool(false).filter(([x, y]) => S[idx(x, y)] >= 0 && !used.has(idx(x, y)) && G.players.every(p => !p.alive || Math.abs(tx(p) - x) + Math.abs(ty(p) - y) > 4)));
    while (L.avail - keep >= RUSH.coin && pool.length) { const [x, y] = pool.pop(); tileItem(L.avail - keep >= RUSH.gem && mrand.chance(.3) ? 'gem' : 'gold', x, y); G.fx.push({ k: 'ring', x: x * TS + 8, y: y * TS + 8, t: .3 }); }
  },
  // most banked treasure first; then whoever had it there first; the same moment, or nothing at all, shares the place
  rank() {
    const L = G.players.slice().sort((a, b) => b.bank - a.bank || a.lastDep - b.lastDep || a.id - b.id), at = {}; L.forEach((p, i) => { const q = L[i - 1]; at[p.id] = q && q.bank === p.bank && (!p.bank || q.lastDep === p.lastDep) ? at[q.id] : i + 1; });
    const R = G.rush, D = G.vaultPlan.ledger; R.places = at; R.lost = Vaults.floor() + G.players.reduce((a, p) => a + p.pouch, 0); R.sealed = R.vaults.reduce((a, v, i) => a + (v.looted ? 0 : RUSH.tiers[G.vaultPlan.tiers[i]].chest + (v.open ? 0 : RUSH.tiers[G.vaultPlan.tiers[i]].loose)), 0); R.released = D.ordinary + D.bonus + D.vault; G.ranking = L; G.winner = at[L[1].id] === 1 ? null : L[0]; return L;
  },
  // the points of tied places are added and shared out
  points(id) { const at = G.rush.places, n = Object.values(at).filter(v => v === at[id]).length; return [5, 3, 2, 1].slice(at[id] - 1, at[id] - 1 + n).reduce((a, b) => a + b, 0) / n; },
  banked: () => G.players.reduce((a, p) => a + (p.team === 0 ? p.bank || 0 : 0), 0),

  // ---------- computer warriors: only what anybody can see ----------
  home(p, B) { let best = null, bs = 1e9; for (const [x, y] of G.rush.banks) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const d = B.dist[idx(x + i, y + j)]; if (d < 0) continue; let s = d; for (const e of G.enemies) if (Math.abs(tx(e) - x) + Math.abs(ty(e) - y) < 5) s += 2; for (const q of G.players) if (q !== p && q.alive && !allied(p, q) && Math.abs(tx(q) - x) + Math.abs(ty(q) - y) < 5) s += 6; if (s < bs) { bs = s; best = [x + i, y + j, d]; } } return best; },
  beside(i, B) { const v = G.rush.vaults[i], L = v.open ? [-1, 0, 1].flatMap(b => [-1, 0, 1].map(a => [v.cx + a, v.cy + b])) : v.front; let best = null, bd = 1e9; for (const [x, y] of L) { const d = B.dist[idx(x, y)]; if (d >= 0 && !solidT(x, y) && d < bd) { bd = d; best = [x, y, d]; } } return best; },
  // how long a way takes, in seconds
  time: (p, d) => d * TS / (64 * p.speed) * 1.35 + 4,
  must(p, home, most) { return !!home && p.pouch > 0 && (p.pouch >= most || p.hp < p.maxhp / 3 || Vaults.left() < Vaults.time(p, home[2])); },
  wish(p, consider, B, most) {
    const R = G.rush, well = p.hp > p.maxhp * .45, home = Vaults.home(p, B), have = p.key === 'vault', short = Vaults.shut() && Vaults.keys() < Vaults.shut();
    if (Vaults.must(p, home, most)) { consider(home[0], home[1], 9000, 'bank'); return true; } if (home && p.pouch) consider(home[0], home[1], p.pouch * .3, 'bank');
    for (const it of G.items) { const x = Math.floor(it.x / TS), y = Math.floor(it.y / TS); if (it.type === 'pile') consider(x, y, 60 + it.v * 1.2, 'item'); else if (it.type === 'bag') consider(x, y, 80 + Math.min(2000, it.v) * .9, 'item'); else if (it.type === 'gem') consider(x, y, 90, 'item'); else if (it.type === 'gold') consider(x, y, 28, 'item'); else if (it.type === 'key' && !have && Vaults.shut()) consider(x, y, 420, 'item'); }
    R.vaults.forEach((v, i) => { if (v.looted) return; const s = Vaults.beside(i, B); if (!s) return; if (!v.open) { if (have) consider(s[0], s[1], 700, 'seal'); } else if (v.ready) consider(s[0], s[1], 700 + 500 * v.tier, 'seal'); });
    for (const e of G.enemies) if (e.vg !== undefined && well) consider(tx(e), ty(e), 170 + 130 * R.vaults[e.vg].tier, 'fight'); else if (e.elite && short && !have && p.hp > p.maxhp * .6) consider(tx(e), ty(e), 150, 'fight');
    for (const c of G.W.chests) if (c.state === 0) consider(c.x, c.y, short && !have ? 210 : 150, 'chest'); if (R.hint && !have) { const x = Math.floor(R.hint[0] / TS), y = Math.floor(R.hint[1] / TS); consider(x, y, 260, G.W.chests.some(c => c.state === 0 && c.x === x && c.y === y) ? 'chest' : Vaults.loose().some(k => Math.floor(k.x / TS) === x && Math.floor(k.y / TS) === y) ? 'item' : 'fight'); } return false;
  },
  ai(p, consider, B) {
    if (p.daring === undefined) p.daring = .7 + Math.random() * 1.1; if (Vaults.wish(p, consider, B, 600 * p.daring)) return;
    if (p.hp > p.maxhp * .5) for (const q of G.players) if (q !== p && q.alive && !allied(p, q) && !(q.aw && !p.aw) && !unseen(q) && q.pouch > 250) { const d = B.dist[idx(tx(q), ty(q))]; if (d >= 0 && d < 13) consider(tx(q), ty(q), Math.min(1500, q.pouch) * .35 * p.daring, 'fight'); }
  },
  // the last half step: something may lie at the far edge of the very tile a computer warrior stands on
  reach(p, ctl) { let b = null, bd = 16; for (const it of G.items) { const d = Math.hypot(it.x - p.x, it.y - p.y); if (d < bd && Math.floor(it.x / TS) === tx(p) && Math.floor(it.y / TS) === ty(p) && !(it.type === 'key' && p.key)) { bd = d; b = it; } } if (!b) return; const dx = b.x - p.x, dy = b.y - p.y; if (Math.abs(dx) > Math.abs(dy)) ctl.mx = Math.sign(dx); else ctl.my = Math.sign(dy); },
  // companions share the work out: each looks for what no friend is closer to, and one goes with whoever carries a lot
  ally(p, B, foes) {
    const lead = G.players[G.me], well = p.hp > p.maxhp * .4, home = Vaults.home(p, B); if (Vaults.must(p, home, 500)) return [home[0], home[1], 'bank'];
    let near = null, nd = 5; for (const e of foes) { const d = B.dist[idx(tx(e), ty(e))]; if (d >= 0 && d < nd && e.st !== 'dormant') { nd = d; near = e; } } if (near && well) return [tx(near), ty(near), 'fight'];
    for (const q of G.players) if (q.team === 0 && !q.alive && !q.escaped && (q.revived || 0) < 1) { const d = B.dist[idx(tx(q), ty(q))]; if (d >= 0 && d < 24) return [tx(q), ty(q), 'revive']; }
    if (p.hp < p.maxhp * .5) { let h = null, hd = 16; for (const it of G.items) if (it.type === 'heart') { const d = B.dist[idx(Math.floor(it.x / TS), Math.floor(it.y / TS))]; if (d >= 0 && d < hd) { hd = d; h = it; } } if (h) return [Math.floor(h.x / TS), Math.floor(h.y / TS), 'item']; }
    if (lead !== p && lead.alive && lead.pouch >= 800 && p.key !== 'vault' && !G.players.some(q => q !== p && q.team === 0 && q.ai && q.alive && Math.hypot(q.x - lead.x, q.y - lead.y) < Math.hypot(p.x - lead.x, p.y - lead.y))) return null;
    let best = null, bs = 0; const mates = G.players.filter(q => q !== p && q.team === 0 && q.alive && q.ai && q.aiGoal); Vaults.wish(p, (x, y, v, kind) => { const d = B.dist[idx(x, y)]; if (d < 0) return; const s = v / (d + 4); if (s <= bs || kind !== 'fight' && kind !== 'bank' && mates.some(q => q.aiGoal.x === x && q.aiGoal.y === y)) return; bs = s; best = [x, y, kind]; }, B, 500); return best;
  },

  // ---------- quest ----------
  prize(p, tier) { const top = Math.min(5, 2 + Math.floor(p.fw.exp / 2)), pool = GEAR.filter(g => g.only === undefined && g.realm === undefined), legend = tier === 2 && Math.random() < RUSH.legend, floor = legend ? 5 : tier === 0 ? 2 : 3, L = pool.filter(g => legend ? g.tier >= 5 : g.tier >= floor && g.tier <= Math.max(floor, Math.min(4, top))); return L[Math.floor(Math.random() * L.length)].id; },
  extra: Q => Math.min(RUSH.overMax, Math.floor(Math.max(0, Q.have - Q.need) / RUSH.over) * RUSH.overUp)
};
