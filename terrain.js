'use strict';
// ===== World terrain: ice in the caverns, webs in the forest and the nest, water by the sea and the sunken city, mire in the marsh.
// Patches are laid once when a maze opens. They never block a way: they only change how fast, or how far, you go. =====
const TERRAIN = {
  worlds: { 'CRYSTAL CAVERNS': 'ice', 'HAUNTED FOREST': 'web', "THE SPIDER'S NEST": 'web', "PIRATE'S COVE": 'water', 'THE SUNKEN KINGDOM': 'water', 'THE POISON MARSH': 'mire' },
  say: { ice: 'THE FLOOR IS ICY: YOU SLIDE', web: 'OLD WEBS: SWING OR BURN THEM', water: 'SHALLOW WATER SLOWS YOU', mire: 'DEEP MIRE SLOWS YOU' },
  patches: 11, size: [3, 6], clear: 5,               // how many patches, their tiles, and how far from any start
  drag: { web: .6, water: .72, mire: .65 }, slide: .28, glide: .85,   // a warrior's pace; on ice, seconds of slide and the share of pace kept
  swimmers: { serpent: 1, giantcrab: 1, electriceel: 1, tentaclehorror: 1, giantleech: 1, plaguetoad: 1 }, weavers: { spider: 1, centipede: 1, broodweaver: 1 }
};
const Terrain = {
  kind: () => G.world && TERRAIN.worlds[G.world.name],
  at(x, y) { return G.ground ? G.ground[idx(x, y)] : undefined; },
  under(o) { return G.ground ? G.ground[idx(tx(o), ty(o))] : undefined; },
  start(o) {
    G.ground = null; const k = Terrain.kind();
    if (!k || o.lab || o.adv || o.bossFight || o.plain || o.quest || G.siege) return;
    const taken = new Set(); for (const list of [G.W.traps, G.W.chests, G.W.spawners]) for (const t of list || []) taken.add(idx(t.tx !== undefined ? t.tx : t.x, t.ty !== undefined ? t.ty : t.y));
    const free = (x, y) => x > 0 && y > 0 && x < MW - 1 && y < MH - 1 && tileAt(x, y) === T.FLOOR && !taken.has(idx(x, y)) && STARTS.every(s => Math.abs(s.x - x) + Math.abs(s.y - y) >= TERRAIN.clear);
    const all = []; for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (free(x, y)) all.push([x, y]);
    if (!all.length) return;
    const g = {}, rnd = n => Math.floor(Math.random() * n);
    for (let n = 0; n < TERRAIN.patches; n++) {
      const patch = [all[rnd(all.length)]], want = TERRAIN.size[0] + rnd(TERRAIN.size[1] - TERRAIN.size[0] + 1); g[idx(patch[0][0], patch[0][1])] = k;
      for (let t = 0; t < 30 && patch.length < want; t++) { const [x, y] = patch[rnd(patch.length)], d = rnd(4), a = x + DX[d], b = y + DY[d]; if (free(a, b) && !g[idx(a, b)]) { g[idx(a, b)] = k; patch.push([a, b]); } }
    }
    G.ground = g; if (!G.banner) announce(TERRAIN.say[k], 2.5);
  },
  // an awakened or shielded warrior is not held by the floor
  drag(p) { const k = Terrain.under(p); return !k || p.aw || p.sh > 0 ? 1 : TERRAIN.drag[k] || 1; },
  // on ice, letting go does not stop you at once
  moved(p, mx, my, sp) { if (Terrain.under(p) === 'ice' && !p.aw && !(p.sh > 0) && !p.blocking && !p.aimLock) p.glide = { x: mx, y: my, sp, t: TERRAIN.slide }; else p.glide = null; },
  slide(p, dt) {
    const s = p.glide; if (!s) return;
    if (s.t <= 0 || p.root > 0 || p.blocking || p.opening || p.useHeld || Terrain.under(p) !== 'ice') { p.glide = null; return; }
    s.t -= dt; moveEnt(p, s.x * s.sp * TERRAIN.glide * dt, s.y * s.sp * TERRAIN.glide * dt, 5);
  },
  // monsters: fliers and spirits pass over; swimmers hurry in water and mire; spiders run their own webs
  pace(e) {
    const k = Terrain.under(e); if (!k || k === 'ice' || e.b.fly || e.b.phase || e.boss) return 1;
    if (k === 'web') return TERRAIN.weavers[e.id] ? 1 : TERRAIN.drag.web;
    return TERRAIN.swimmers[e.id] ? 1.25 : TERRAIN.drag[k];
  },
  // fire burns webs and melts ice; a shot of ice freezes water; a swing tears a web
  tick() {
    const g = G.ground; if (!g) return;
    for (const f of G.fires) if (!(f.delay > 0)) { const i = idx(f.tx, f.ty); if (g[i] === 'web' || g[i] === 'ice') { delete g[i]; G.fx.push({ k: 'dust', x: f.tx * TS + 8, y: f.ty * TS + 8, t: .25 }); } }
    for (const q of G.projs) if (q.kind === 'ice') { const i = idx(Math.floor(q.x / TS), Math.floor(q.y / TS)); if (g[i] === 'water') { g[i] = 'ice'; G.fx.push({ k: 'spark', x: q.x, y: q.y, t: .2 }); } }
    for (const p of G.players) if (p.alive && !p.escaped && p.atkT > 0) for (const i of [idx(tx(p), ty(p)), idx(tx(p) + DX[p.dir], ty(p) + DY[p.dir])]) if (g[i] === 'web') { delete g[i]; G.fx.push({ k: 'dust', x: (i % MW) * TS + 8, y: Math.floor(i / MW) * TS + 8, t: .25 }); }
  },
  draw(pal, see) {
    const g = G.ground; if (!g) return; const beat = Math.floor(G.time * 2);
    for (const key in g) {
      const i = +key, a = i % MW, b = (i / MW) | 0; if (see && !see(a, b)) continue; const x = a * TS, y = b * TS, k = g[key];
      if (k === 'ice') { for (let r = 1; r < 16; r += 4) for (let j = (r * 3 + a) % 5; j < 16; j += 5) rectF(pal[1], x + j, y + r, 1, 1); for (let j = 0; j < 6; j++) rectF(pal[2], x + 3 + j, y + 9 - j, 1, 1); for (let j = 0; j < 3; j++) rectF(pal[2], x + 9 + j, y + 13 - j, 1, 1); if ((beat + i) % 9 === 0) { rectF(pal[2], x + 11, y + 3, 1, 3); rectF(pal[2], x + 10, y + 4, 3, 1); } }
      else if (k === 'web') { for (let j = 1; j < 15; j += 2) { rectF(pal[1], x + j, y + j, 1, 1); rectF(pal[1], x + 15 - j, y + j, 1, 1); } rectF(pal[1], x + 2, y + 8, 12, 1); rectF(pal[1], x + 8, y + 2, 1, 12); }
      else if (k === 'water') for (let r = 0; r < 3; r++) for (let j = (beat + r * 2 + a * 3) % 8; j < 16; j += 8) { rectF(pal[1], x + j, y + 3 + r * 5, Math.min(3, 16 - j), 1); rectF(pal[1], x + (j + 3) % 16, y + 4 + r * 5, 2, 1); }
      else { for (let j = 1; j < 15; j += 3) for (let q = (j % 2) * 2 + 1; q < 15; q += 4) rectF(pal[1], x + q, y + j, 2, 1); if ((beat + i) % 5 === 0) { rectF(pal[2], x + 4 + i % 7, y + 5 + i % 5, 3, 3); rectF(pal[0], x + 5 + i % 7, y + 6 + i % 5, 1, 1); } }
    }
  }
};
