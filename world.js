'use strict';
// ===== Worlds (3-color palettes) and the seeded maze generator =====
// pal = [background/dark, mid, light]. mon = [walker, flyer, brute, ranged]; guard = elite guardian name.
const WORLDS = [
  { name: 'INFERNAL DUNGEON', pal: ['#100000', '#D02020', '#F0C890'], mon: ['SKELETON', 'DEMON BAT', 'DEMON', 'GARGOYLE'], guard: 'THE ARCH DEMON' },
  { name: 'CRYSTAL CAVERNS', pal: ['#000814', '#1F7FD0', '#CFEFFF'], mon: ['FROZEN SKELETON', 'ICE BAT', 'YETI', 'FROST WOLF'], guard: 'THE FROST YETI KING' },
  { name: 'HAUNTED FOREST', pal: ['#030A04', '#2E8B3A', '#C4F0A0'], mon: ['WEREWOLF', 'GHOST', 'GIANT SPIDER', 'POSSESSED TREE'], guard: 'THE ANCIENT TREANT' },
  { name: 'HAUNTED CRYPT', pal: ['#07000C', '#A020D0', '#80F0C0'], mon: ['SKELETON', 'GHOST', 'ZOMBIE', 'WRAITH'], guard: 'THE GRIM REAPER' },
  { name: "PIRATE'S COVE", pal: ['#030812', '#B07A28', '#F2E4B8'], mon: ['DROWNED PIRATE', 'SEAGULL', 'GIANT CRAB', 'SEA SERPENT'], guard: 'THE KRAKEN' },
  { name: "PHARAOH'S TOMB", pal: ['#100B03', '#A46A19', '#FFE09A'], mon: ['MUMMY', 'SCARAB', 'ANUBIS GUARDIAN', 'COBRA'], guard: 'THE PHARAOH' },
  { name: 'GOBLIN MINES', pal: ['#0B0805', '#93512B', '#DBC38A'], mon: ['GOBLIN', 'GIANT RAT', 'TROLL', 'CAVE SPIDER'], guard: 'THE GOBLIN KING' },
  { name: "DRAGON'S KEEP", pal: ['#0D0303', '#E04A16', '#FFD05A'], mon: ['SALAMANDER', 'FIRE ELEMENTAL', 'DRAKE', 'DRAGON'], guard: 'THE ELDER DRAGON' },
  { name: 'THE POISON MARSH', pal: ['#060A03', '#617B16', '#C4ED52'], mon: ['GIANT FROG', 'POISON SLIME', 'SWAMP BEAST', 'SERPENT'], guard: 'THE BOG TITAN' },
  { name: "VAMPIRE'S CASTLE", pal: ['#0D0509', '#922344', '#EAB4CF'], mon: ['POSSESSED ARMOR', 'BAT', 'GARGOYLE', 'VAMPIRE'], guard: 'THE VAMPIRE LORD' },
  { name: 'THE SUNKEN KINGDOM', pal: ['#020B13', '#176B80', '#96E7DA'], mon: ['DROWNED KNIGHT', 'MERFOLK', 'GIANT CRAB', 'SEA SERPENT'], guard: 'THE LEVIATHAN' },
  { name: "THE WIZARD'S TOWER", pal: ['#090512', '#6241C7', '#D9B9FF'], mon: ['FAMILIAR', 'MAGIC ORB', 'ANIMATED BOOK', 'WARLOCK'], guard: 'THE ARCHLICH' },
  { name: 'THE IRON CITADEL', pal: ['#080A0C', '#5B747C', '#D4DDE0'], mon: ['DARK KNIGHT', 'RAVEN', 'ARMORED GOLEM', 'CROSSBOWMAN'], guard: 'THE EXECUTIONER' },
  { name: "THE SPIDER'S NEST", pal: ['#0B0603', '#AD643B', '#EED7B5'], mon: ['CENTIPEDE', 'GIANT SPIDER', 'SCORPION', 'SPIDER QUEEN'], guard: 'THE BROOD MOTHER' },
  { name: 'THE CELESTIAL TEMPLE', pal: ['#05071A', '#4160C7', '#F5E5A1'], mon: ['LIVING STATUE', 'STAR SPIRIT', 'CELESTIAL GUARDIAN', 'FALLEN ANGEL'], guard: 'THE FALLEN SERAPH' },
  { name: 'THE CURSED CARNIVAL', pal: ['#0D040D', '#C82D79', '#F3C85B'], mon: ['CURSED PUPPET', 'LIVING DOLL', 'SHADOW CREATURE', 'JESTER'], guard: 'THE RINGMASTER' },
  { name: 'THE VOID', pal: ['#050307', '#7138A8', '#F4EBFF'], mon: ['SHADOW WARRIOR', 'PHANTOM', 'VOID BEAST', 'THE VOID MAGE'], guard: 'THE REAPER' }
];

const T = { FLOOR: 0, WALL: 1, CRACK: 2, CRATE: 3, BARREL: 4, DOOR: 5, PIT: 6, EXIT: 7, SPAWN: 8, ARROW: 9, GATEO: 10, GATEC: 11, SEAL: 12, BLOCK: 13, POST: 14 };   // 12-14 only exist in adventures: magic bars, a pushable stone, a solid object
const SOLID = [0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1, 1]; // indexed by tile type
const VAULT = { x0: 21, y0: 13, x1: 25, y1: 17, door: { x: 23, y: 18 } };
const STARTS = [{ x: 3, y: 3 }, { x: 43, y: 3 }, { x: 3, y: 27 }, { x: 43, y: 27 }];
const EXITPOS = { x: 23, y: 29 };

function genWorld(seed) {
  const r = new RNG(seed);
  const t = new Uint8Array(MW * MH).fill(T.WALL);
  const I = (x, y) => y * MW + x;
  const CW = 23, CH = 15;
  const reserved = (cx, cy) => cx >= 10 && cx <= 12 && cy >= 6 && cy <= 8;
  const inVaultZone = (x, y) => x >= 19 && x <= 27 && y >= 11 && y <= 19;

  // --- recursive-backtracker maze on the cell grid ---
  const vis = new Uint8Array(CW * CH); const stack = [[0, 0]]; vis[0] = 1; t[I(1, 1)] = 0;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1]; const nb = [];
    for (let d = 0; d < 4; d++) { const nx = cx + DX[d], ny = cy + DY[d]; if (nx < 0 || ny < 0 || nx >= CW || ny >= CH || vis[ny * CW + nx] || reserved(nx, ny)) continue; nb.push(d); }
    if (!nb.length) { stack.pop(); continue; }
    const d = r.pick(nb), nx = cx + DX[d], ny = cy + DY[d];
    t[I(2 * cx + 1 + DX[d], 2 * cy + 1 + DY[d])] = 0; t[I(2 * nx + 1, 2 * ny + 1)] = 0; vis[ny * CW + nx] = 1; stack.push([nx, ny]);
  }
  // --- loops and cracked shortcut walls ---
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    if (t[I(x, y)] !== T.WALL || (x % 2 === 0) === (y % 2 === 0) || inVaultZone(x, y)) continue;
    const a = (x % 2 === 0) ? [x - 1, y, x + 1, y] : [x, y - 1, x, y + 1];
    if (t[I(a[0], a[1])] !== T.FLOOR || t[I(a[2], a[3])] !== T.FLOOR) continue;
    const q = r.next(); if (q < 0.085) t[I(x, y)] = T.FLOOR; else if (q < 0.115) t[I(x, y)] = T.CRACK;
  }
  // --- wider chambers (3x3 / 3x5 / 5x3 tiles) ---
  for (let n = 0, tries = 0; n < 9 && tries < 80; tries++) {
    const w = r.chance(0.2) ? 3 : 2, h = r.chance(0.2) ? 3 : 2; const cx = r.int(0, CW - w), cy = r.int(0, CH - h);
    const x0 = 2 * cx + 1, y0 = 2 * cy + 1, x1 = 2 * (cx + w - 1) + 1, y1 = 2 * (cy + h - 1) + 1;
    if (x1 >= 19 && x0 <= 27 && y1 >= 11 && y0 <= 19) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[I(x, y)] = T.FLOOR; n++;
  }
  // --- spawn chambers ---
  for (const s of STARTS) for (let y = s.y - 2; y <= s.y + 2; y++) for (let x = s.x - 2; x <= s.x + 2; x++) t[I(x, y)] = T.FLOOR;
  // --- central vault ---
  for (let y = VAULT.y0; y <= VAULT.y1; y++) for (let x = VAULT.x0; x <= VAULT.x1; x++) t[I(x, y)] = T.FLOOR;
  t[I(VAULT.door.x, VAULT.door.y)] = T.DOOR;
  t[I(EXITPOS.x, EXITPOS.y)] = T.EXIT;
  const fl = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && t[I(x, y)] === T.FLOOR;
  const nFloor = (x, y) => (fl(x, y - 1) ? 1 : 0) + (fl(x + 1, y) ? 1 : 0) + (fl(x, y + 1) ? 1 : 0) + (fl(x - 1, y) ? 1 : 0);
  const nearStart = (x, y, d) => STARTS.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < d);
  const inVault = (x, y) => x >= 20 && x <= 26 && y >= 12 && y <= 18;
  const used = new Set();
  const W = { seed, t, starts: STARTS, vault: VAULT, exit: EXITPOS, traps: [], spawners: [], chests: [], items: [], secrets: [], torches: [], decor: [] };

  // --- secret closets: dead-end cells sealed behind a cracked wall ---
  const dead = [];
  for (let y = 1; y < MH - 1; y += 2) for (let x = 1; x < MW - 1; x += 2)
    if (fl(x, y) && nFloor(x, y) === 1 && !nearStart(x, y, 10) && !inVault(x, y) && !(x === EXITPOS.x && y === EXITPOS.y)) dead.push([x, y]);
  r.shuffle(dead);
  for (const [x, y] of dead) {
    if (W.secrets.length >= 3) break;
    if (W.secrets.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 14)) continue;
    let d = 0; for (; d < 4; d++) if (fl(x + DX[d], y + DY[d])) break;
    t[I(x + DX[d], y + DY[d])] = T.CRACK;
    W.secrets.push({ x, y, found: false }); W.chests.push({ x, y, state: 0, kind: 'secret' }); used.add(I(x, y));
  }
  // --- vault contents ---
  W.chests.push({ x: 23, y: 15, state: 0, kind: 'royal' }); used.add(I(23, 15));
  W.items.push({ type: 'relic', x: 23, y: 14 }, { type: 'gem', x: 21, y: 13 }, { type: 'gem', x: 25, y: 13 }, { type: 'gem', x: 21, y: 17 }, { type: 'gem', x: 25, y: 17 });
  for (let y = VAULT.y0; y <= VAULT.y1; y++) for (let x = VAULT.x0; x <= VAULT.x1; x++) used.add(I(x, y));
  used.add(I(EXITPOS.x, EXITPOS.y)); used.add(I(23, 28));

  // --- candidate floor tiles ---
  const free = [];
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (t[I(x, y)] === T.FLOOR && !used.has(I(x, y)) && !nearStart(x, y, 7)) free.push([x, y]);
  r.shuffle(free);
  const take = (pred) => { for (let i = 0; i < free.length; i++) { const [x, y] = free[i]; if (!used.has(I(x, y)) && (!pred || pred(x, y))) { used.add(I(x, y)); free.splice(i, 1); return [x, y]; } } return null; };

  // crates & barrels (destructible, may hide loot)
  for (const [x, y] of free.slice()) { if (used.has(I(x, y))) continue; const q = r.next(); if (q < 0.05) { t[I(x, y)] = T.CRATE; used.add(I(x, y)); } else if (q < 0.065) { t[I(x, y)] = T.BARREL; used.add(I(x, y)); } }

  // traps
  const trap = (type, x, y, extra) => { const o = Object.assign({ type, x, y, state: 0, t: r.next() * 3, dir: 0, hot: false }, extra || {}); W.traps.push(o); return o; };
  for (let n = 0; n < 14; n++) { const p = take(); if (p) trap('spike', p[0], p[1]); }
  for (let n = 0; n < 6; n++) { const p = take((x, y) => nFloor(x, y) >= 3); if (p) trap('fall', p[0], p[1]); }
  for (let n = 0; n < 6; n++) { const p = take(); if (p) trap('vent', p[0], p[1]); }
  for (let n = 0; n < 5; n++) {
    const p = take((x, y) => (fl(x - 1, y) === false && fl(x + 1, y) === false && fl(x, y - 1) && fl(x, y + 1) && nFloor(x, y) === 2) || (fl(x, y - 1) === false && fl(x, y + 1) === false && fl(x - 1, y) && fl(x + 1, y) && nFloor(x, y) === 2));
    if (p) { t[I(p[0], p[1])] = T.GATEO; trap('gate', p[0], p[1], { state: 0, t: r.next() * 4 }); }
  }
  // arrow traps in wall faces of long straight corridors
  const wallCand = [];
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (t[I(x, y)] === T.WALL && !inVault(x, y)) for (let d = 0; d < 4; d++) {
    let n = 0, cx = x + DX[d], cy = y + DY[d]; while (fl(cx, cy) && n < 8) { n++; cx += DX[d]; cy += DY[d]; }
    if (n >= 6 && !nearStart(x, y, 9)) { wallCand.push([x, y, d]); break; }
  }
  r.shuffle(wallCand);
  const placedAt = [];
  for (const [x, y, d] of wallCand) { if (placedAt.length >= 6) break; if (placedAt.some(p => Math.abs(p[0] - x) + Math.abs(p[1] - y) < 10)) continue; t[I(x, y)] = T.ARROW; trap('arrow', x, y, { dir: d, t: r.next() * 3 }); placedAt.push([x, y]); }
  // monster entrances (dark doorways in walls)
  const sp = [];
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (t[I(x, y)] === T.WALL && !inVault(x, y) && !nearStart(x, y, 12)) for (let d = 0; d < 4; d++) {
    const fx = x + DX[d], fy = y + DY[d]; if (fl(fx, fy) && !used.has(I(fx, fy))) { sp.push([x, y, d]); break; }
  }
  r.shuffle(sp);
  for (const [x, y, d] of sp) {
    if (W.spawners.length >= 8) break;
    if (W.spawners.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 12)) continue;
    t[I(x, y)] = T.SPAWN; W.spawners.push({ x, y, dir: d, state: 'dormant', t: 6 + r.next() * 20, sealed: false });
  }
  // wall torches (cosmetic)
  const tor = [];
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (t[I(x, y)] === T.WALL && fl(x, y + 1)) tor.push([x, y]);
  r.shuffle(tor); for (const [x, y] of tor.slice(0, 26)) W.torches.push({ x, y, ph: r.int(0, 3) });

  // loose items
  const put = (type, n, pred) => { for (let i = 0; i < n; i++) { const p = take(pred); if (p) W.items.push({ type, x: p[0], y: p[1] }); } };
  put('gold', 55); put('gem', 9); put('heart', 6); put('arrows', 6); put('crystal', 6); put('boots', 4);
  put('power', 3); put('range', 3); put('shieldrune', 3); put('hourglass', 2);
  const wl = ['sword', 'axe', 'bow', 'crossbow', 'lightning', 'fire', 'ice', 'orb', 'dagger', 'bow', 'axe', 'orb'];
  for (const w of wl) put('w:' + w, 1);
  for (let n = 0; n < 8; n++) { const p = take(); if (p) W.chests.push({ x: p[0], y: p[1], state: 0, kind: 'normal' }); }
  // free pool for director drops
  W.drops = free.map(p => p).filter(p => !used.has(I(p[0], p[1])));
  return W;
}

// ---------- Power Runes in a finished maze ----------
// The maze is drawn exactly as before; then its power, range and spare arrows give way to eight runes and four packs of arrows:
// one a few steps from every start (as equally far as the maze allows), two where all roads meet, two at the end of side passages.
function placeRunes(W, survival, seed) {
  const r = new RNG((seed ^ 0x2545F491) >>> 0), t = W.t, I = (x, y) => y * MW + x;
  if (survival) { const last = W.items.slice(-4).filter(i => i.type === 'arrows'); last.forEach((it, i) => { it.type = i < 2 ? 'heart' : 'rune'; }); }
  let arrows = 0; W.items = W.items.filter(it => it.type !== 'power' && it.type !== 'range' && (it.type !== 'arrows' || ++arrows <= 4)); for (const it of W.items) if (it.type === 'rune') it.type = 'power';
  const used = new Set(W.items.map(it => I(it.x, it.y)).concat(W.chests.map(c => I(c.x, c.y)), W.traps.map(q => I(q.x, q.y))));
  const free = i => t[i] === T.FLOOR && !used.has(i), xy = i => [i % MW, (i / MW) | 0], away = (i, x, y) => Math.abs(i % MW - x) + Math.abs(((i / MW) | 0) - y);
  // steps from a spot; 'cover' also counts ways that a crate or barrel still blocks
  const walk = (s, cover) => { const D = new Int16Array(MW * MH).fill(-1), q = [I(s.x, s.y)]; D[q[0]] = 0; for (let h = 0; h < q.length; h++) { const [x, y] = xy(q[h]); for (let d = 0; d < 4; d++) { const j = I(x + DX[d], y + DY[d]), k = t[j]; if (D[j] < 0 && (!SOLID[k] && k !== T.PIT || cover && (k === T.CRATE || k === T.BARREL))) { D[j] = D[q[h]] + 1; q.push(j); } } } return D; };
  const put = i => { used.add(i); W.items.push({ type: 'power', x: i % MW, y: (i / MW) | 0 }); };
  const D = STARTS.map(s => walk(s)), at = (k, lo, hi) => { const out = []; for (let i = 0; i < t.length; i++) if (D[k][i] >= lo && D[k][i] <= hi && free(i)) out.push(i); return out; };
  const near = STARTS.map((s, k) => at(k, 4, 8)), same = r.shuffle([4, 5, 6, 7, 8]).find(d => near.every((l, k) => l.some(i => D[k][i] === d)));
  STARTS.forEach((s, k) => { let l = near[k]; if (same) l = l.filter(i => D[k][i] === same); if (!l.length) l = at(k, 2, 14); if (!l.length) l = at(k, 1, 999); if (l.length) put(r.pick(l)); });
  const C = STARTS.map(s => walk(s, true)), open = i => [0, 1, 2, 3].filter(d => !SOLID[t[i + DX[d] + DY[d] * MW]]).length, all = [];
  for (let i = MW; i < t.length - MW; i++) if (free(i) && i % MW > 0 && i % MW < MW - 1 && C.every(c => c[i] > 8)) all.push(i);
  const spread = i => { const q = C.map(c => c[i]); return Math.max(...q) - Math.min(...q); };
  const cross = all.filter(i => open(i) >= 3).sort((a, b) => spread(a) - spread(b)), ends = all.filter(i => open(i) === 1), done = [];
  const some = (list, n) => { for (; n > 0; n--) { const far = list.filter(i => !used.has(i) && done.every(j => away(i, ...xy(j)) > 7)), l = far.length ? far : (list.length ? list : all).filter(i => !used.has(i)); if (!l.length) return; const i = list === cross ? l[r.int(0, Math.min(7, l.length - 1))] : r.pick(l); done.push(i); put(i); } };
  some(cross, 2); some(ends, 2);
}
