'use strict';
// ===== Adventure generator: what happens (plan), where it happens (build), who lives there (mobs and loot). No drawing, no rules. =====
// The dungeon is a stack of regions from south to north. Each region is closed by exactly one gate, and everything that gate
// needs lies in the same region or an earlier one, so an adventure can always be finished. Same seed + contract = same dungeon.
const ADV = { w: 64, h: 240, cols: 31, rows: 119, slice: 54, pack: 8 };
// main challenges: chamber size in maze cells (a chamber of w cells is 2w-1 tiles wide), and how the way north is closed
const CHAL = {
  key: { w: 3, h: 2, gate: 'door', name: 'THE ANCIENT DOOR', tip: 'FIND THE CRYPT KEY' },
  torch: { w: 6, h: 4, gate: 'seal', name: 'THE TORCH CHAMBER', tip: 'FIND THE INSCRIPTION, THEN LIGHT THE BRAZIERS' },
  stones: { w: 5, h: 4, gate: 'seal', name: 'THE STONE CHAMBER', tip: 'PUSH EVERY STONE ONTO A MARK' },
  plates: { w: 6, h: 4, gate: 'seal', name: 'THE WEIGHING ROOM', tip: 'HOLD EVERY PLATE DOWN AT ONCE' },
  flame: { w: 3, h: 7, gate: 'open', name: 'THE FLAME CORRIDOR', tip: 'CROSS BETWEEN THE FLAMES' },
  bridge: { w: 5, h: 6, gate: 'open', name: 'THE CRUMBLING BRIDGE', tip: 'KEEP MOVING: THE STONES FALL' },
  ambush: { w: 7, h: 5, gate: 'seal', name: 'THE SEALED TOMB', tip: 'ENTER THE TOMB AND SURVIVE' },
  portals: { w: 3, h: 2, gate: 'seal', name: 'THE PORTAL SIEGE', tip: 'DESTROY BOTH PORTALS' },
  keeper: { w: 7, h: 5, gate: 'seal', name: 'THE GATEKEEPER', tip: 'DEFEAT THE GATEKEEPER' }
};
const CONTRACTS = {
  relic: { name: 'THE LOST ARMOR', desc: 'RECOVER THE ARMOR OF AN ANCIENT KING', tip: 'TAKE THE ARMOR FROM ITS TOMB', done: 'THE KINGS ARMOR IS RECOVERED' },
  rescue: { name: 'THE CAPTIVE', desc: 'FREE A WARRIOR HELD IN THE CRYPT', tip: 'DEFEAT THE JAILERS AND OPEN THE CAGE', done: 'THE CAPTIVE IS FREE' },
  hunt: { name: 'THE LEGENDARY HUNT', desc: 'SLAY THE MONSTER THAT STALKS THE HALLS', tip: 'FIND THE LEGEND IN ITS DEN', done: 'THE LEGEND IS SLAIN' },
  shards: { name: 'THE BROKEN SEAL', desc: 'GATHER THREE SHARDS OF A HOLY SEAL', tip: 'FIND THREE SHARDS ACROSS THE CRYPT', done: 'THE SEAL IS WHOLE' }
};
const KEEPERS = [['golem', 'THE BONE COLOSSUS', 'HAMMERS AND HEAVY BLOWS SHATTER IT'], ['minotaur', 'THE TOMB BULL', 'STEP ASIDE WHEN IT CHARGES'], ['gargoyle', 'THE GRAVEN WATCHER', 'IT ONLY WAKES WHEN YOU ARE CLOSE'], ['troll', 'THE GRAVE EATER', 'IT HEALS WHEN LEFT ALONE']];
const GLYPHS = ['MOON', 'SUN', 'SKULL', 'CROWN', 'RAVEN', 'ROSE', 'BLADE', 'BELL'];
const HALLS = { catacomb: ['THE BONE WARREN', 'THE NARROW GRAVES', 'THE WHISPERING CATACOMB'], halls: ['THE HALLS OF MOURNING', 'THE SILENT CHAPELS', 'THE ROYAL TOMBS'], cavern: ['THE HOLLOW DEEP', 'THE SUNKEN GRAVES', 'THE BROKEN CLOISTER'] };

const AdvGen = {
  // ---------- layer 1: the story of this dungeon ----------
  // the short crypt played online: one key door with a side vault, one stone chamber, the gatekeeper, a sanctuary, the Reaper
  height: contract => contract === 'gate' ? 2 * ADV.slice + 2 : ADV.h,
  short(r) {
    const out = [{ k: 'sanct' }, { k: 'key', key: 'BONE KEY', extra: ['vault'], silverIn: r.int(1, 2) }, { k: 'stones', extra: ['den'] }, { k: 'keeper', extra: [] }, { k: 'sanct' }, { k: 'boss' }];
    for (const e of out) if (CHAL[e.k]) { e.style = r.pick(['catacomb', 'halls', 'cavern']); e.name = r.pick(HALLS[e.style]); } out.last = 5; out.rows = ADV.slice; return out;
  },
  // The Bell of Ash, the long crypt played online: two halves with a sanctuary between them. What changes from run to run is the shape of the
  // halves, both puzzles, the crossing, the fight, the gatekeeper and what a hidden lever does. `sig` lists those decisions, so two runs in a row can be told apart
  bell(r) {
    const think = r.shuffle(['torch', 'stones', 'plates']), cross = r.shuffle(['flame', 'bridge']), a = r.pick(['hub', 'winding']), b = r.pick(['fork', 'hub', 'winding']), fight = r.pick(['ambush', 'portals']), help = r.pick(['short', 'calm']), boss = r.int(0, KEEPERS.length - 1), relic = r.int(1, 2);
    const out = [{ k: 'sanct' }, { k: 'key', key: 'BONE KEY', layout: a, extra: ['chapel'], clue: 1 }, { k: think[0], extra: ['chapel'] }, { k: 'keeper', extra: ['den'], boss }, { k: 'sanct' }];
    if (b === 'fork') out.push({ k: think[1], alt: cross[0], extra: [] }, { k: fight, extra: [], wide: 1 }, { k: cross[1], extra: ['den'] }); else out.push({ k: cross[0], extra: [], layout: b }, { k: think[1], extra: ['curse'] }, { k: fight, extra: [] });
    out.push({ k: 'sanct' }, { k: 'boss' }); out[relic + 1].extra.push('armory', 'treasury'); out[relic + 1].twinIn = relic;
    out[help === 'short' ? r.pick([1, 5]) : r.pick([2, 6])][help] = 1;
    for (const e of out) if (CHAL[e.k]) { e.style = e.layout === 'winding' ? 'catacomb' : r.pick(['catacomb', 'halls', 'cavern']); e.name = r.pick(HALLS[e.style]); }
    out.last = 9; out.bells = r.shuffle(GLYPHS.slice()).slice(0, 2); out.order = r.shuffle([0, 1]); out.sig = [a, think[0], KEEPERS[boss][0], b, think[1], cross[0], fight, help]; return out;
  },
  // how many decisions two plans share
  alike: (a, b) => a.filter((v, i) => v === b[i]).length,
  // a seed whose dungeon differs from the last few in at least three decisions
  fresh(next, past, contract) { let s = next(), n = 0; while (n++ < 60 && past.some(q => q && q.length === 8 && AdvGen.alike(AdvGen.plan(s, contract).sig || [], q) > 5)) s = next(); return s; },
  plan(seed, contract) {
    if (contract === 'bell') return AdvGen.bell(new RNG((seed ^ 0x3c6ef372) >>> 0));
    if (contract === 'gate') return AdvGen.short(new RNG((seed ^ 0x3c6ef372) >>> 0));
    const r = new RNG((seed ^ 0x3c6ef372) >>> 0), pool = r.shuffle(['key', 'torch', 'stones', 'plates', 'flame', 'bridge', 'ambush', 'portals']);
    // a quiet opening: never a fight for the first gate
    while (['ambush', 'portals'].includes(pool[0])) pool.push(pool.shift());
    const groups = r.pick([[2, 3, 2], [2, 2, 3], [3, 2, 2]]), keeperIn = r.int(1, 2), out = [{ k: 'sanct' }]; let n = 0;
    groups.forEach((g, gi) => { for (let i = 0; i < g; i++) out.push({ k: gi === keeperIn && i === g - 1 ? 'keeper' : pool[n++] }); out.push({ k: 'sanct' }); });
    out.push({ k: 'boss' });
    const chal = out.map((e, i) => i).filter(i => CHAL[out[i].k]);
    chal.forEach(i => { out[i].style = r.pick(['catacomb', 'halls', 'cavern']); out[i].name = r.pick(HALLS[out[i].style]); out[i].extra = []; });
    // side business, all optional: two vaults, two dens, one or two cursed altars
    const side = r.shuffle(chal.slice()); side.slice(0, 2).forEach(i => out[i].extra.push('vault')); side.slice(2, 4 + r.int(0, 1)).forEach(i => out[i].extra.push('den')); r.shuffle(side).slice(0, r.int(1, 2)).forEach(i => out[i].extra.push('curse'));
    // what you came for
    if (contract === 'shards') r.shuffle(chal.slice()).slice(0, 3).forEach(i => { out[i].shard = true; });
    else { const at = r.pick(chal.slice(2, 6)); out[at].contract = contract; }
    // the key to a vault lies in its own region, the one before, or the one after
    chal.forEach((i, c) => { if (out[i].extra.includes('vault')) out[i].silverIn = chal[Math.max(0, Math.min(chal.length - 1, c + r.int(-1, 1)))]; });
    out.last = out.length - 1; return out;
  },
  names(seed) { const r = new RNG((seed ^ 0x9e3779b9) >>> 0); return r.pick(['THE CRYPT OF ', 'THE TOMBS OF ', 'THE VAULTS OF ', 'THE GRAVES OF ']) + r.pick(['SAINT MORWEN', 'KING ALDRIC', 'THE PALE QUEEN', 'LORD VESPER', 'THE NINE MONKS', 'LADY ISOLDE', 'THE DROWNED PRINCE', 'OLD HOLLOWMERE', 'THE BLIND ABBOT', 'THE LAST WARDEN', 'SIR CAEDMON', 'THE ASHEN COURT']); },

  // ---------- layer 2: the walls. A layout that cannot hold the plan is thrown away and drawn again ----------
  build(run) {
    const plan = AdvGen.plan(run.seed, run.contract); let err = null;
    for (let k = 0; k < 120; k++) {
      // after sixty failures: the same road without its side rooms and special shapes, which always fits
      if (k === 60) { if (!plan.sig) break; plan.forEach(e => { if (e.extra) e.extra = []; delete e.layout; delete e.twinIn; delete e.short; delete e.calm; }); plan.plain = 1; }
      try { const W = AdvGen.carve(plan, new RNG((run.seed * 31 + k * 7919 + 17) >>> 0)); W.seed = run.seed; W.A.tries = k + 1; AdvGen.people(W, new RNG((run.seed ^ 0x51ed270b) >>> 0)); return W; } catch (e) { if (e !== 'again') throw e; err = e; } }
    throw new Error('no dungeon for seed ' + run.seed + ' ' + err);
  },
  carve(plan, r) {
    const t = new Uint8Array(MW * MH).fill(T.WALL), I = (x, y) => y * MW + x, set = (x, y, v) => { t[I(x, y)] = v; }, at = (x, y) => t[I(x, y)];
    const A = { plan, regions: [], sites: [], objs: [], doors: [], mobs: [], loot: [], keys: {} };
    const W = { t, A, starts: STARTS, vault: VAULT, exit: { x: 0, y: 0 }, traps: [], spawners: [], chests: [], items: [], secrets: [], torches: [], decor: [], drops: [] };
    // how many rows of cells each region gets
    const fixed = plan.reduce((a, e) => a + (e.k === 'sanct' ? 4 : e.k === 'boss' ? 7 : 0), 0), chal = plan.filter(e => CHAL[e.k]), sizes = chal.map(() => 12); const rowsAll = plan.rows || ADV.rows; let spare = rowsAll - fixed - 12 * chal.length;
    while (spare > 0) { const i = r.int(0, sizes.length - 1); if (sizes[i] < 17) { sizes[i]++; spare--; } }
    const room = s => { for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) set(x, y, T.FLOOR); };
    const site = (k, reg, cx, cy, w, h) => { const s = { id: 's' + A.sites.length, k, reg: reg.i, cx, cy, w, h, x0: 2 * cx + 1, y0: 2 * cy + 1, x1: 2 * (cx + w) - 1, y1: 2 * (cy + h) - 1 }; s.mx = (s.x0 + s.x1) >> 1; s.my = (s.y0 + s.y1) >> 1; A.sites.push(s); room(s); return s; };
    let bottom = rowsAll - 1, gx = 15, si = 0, fork = -1;
    plan.forEach((e, i) => {
      const rows = e.k === 'sanct' ? 4 : e.k === 'boss' ? 7 : sizes[si++], top = bottom - rows + 1;
      const gx2 = fork, reg = { i, k: e.k, cyT: top, cyB: bottom, y0: 2 * top + 1, y1: 2 * bottom + 1, name: e.name || (e.k === 'boss' ? 'THE THRONE OF BONES' : 'MYSTIC SANCTUARY'), entry: [2 * gx + 1, 2 * bottom + 1] }; A.regions.push(reg);
      let gate = null; fork = -1; if (gx2 >= 0) reg.entry2 = [2 * gx2 + 1, 2 * bottom + 1];
      if (e.k === 'sanct' || e.k === 'boss') {
        const w = e.k === 'sanct' ? 7 : 9, x0 = Math.max(0, Math.min(ADV.cols - w, gx - (e.k === 'boss' ? 4 : r.int(1, 5)))), s = site(e.k, reg, x0, top, w, rows); reg.main = s;
        if (e.k === 'sanct') { let c = x0 + r.int(1, 5); gate = { x: 2 * c + 1, kind: i === plan.last - 1 ? 'seal' : 'open' }; set(s.mx, s.my, T.POST); A.objs.push({ k: 'altar', x: s.mx, y: s.my, site: s.id }); W.torches.push({ x: s.x0 + 2, y: s.y0 - 1, ph: 0 }, { x: s.x1 - 2, y: s.y0 - 1, ph: 2 }); }
        else for (const [x, y] of [[4, 3], [12, 3], [4, 9], [12, 9]]) set(s.x0 + x, s.y0 + y, T.WALL);
        s.south = { x: 2 * gx + 1, y: s.y1 + 1 };
      } else {
        const C = CHAL[e.k], wR = e.wide ? ADV.cols : r.int(21, ADV.cols), xr = Math.max(0, Math.min(ADV.cols - wR, gx - r.int(2, wR - 3))); reg.xr = xr; reg.wR = wR;
        const own = new Map(), key = (x, y) => y * 64 + x, free = (cx, cy, w, h, gap) => { for (let y = cy - gap; y < cy + h + gap; y++) for (let x = cx - gap; x < cx + w + gap; x++) if (own.has(key(x, y))) return false; return true; };
        const claim = s => { for (let y = s.cy; y < s.cy + s.h; y++) for (let x = s.cx; x < s.cx + s.w; x++) own.set(key(x, y), s); };
        if (gx2 >= 0 && (gx2 < xr || gx2 >= xr + wR)) throw 'again';
        const m = site(e.k, reg, xr + r.int(0, wR - C.w), top, C.w, C.h); claim(m); reg.main = m;
        // a fork: a second, dangerous way north beside the puzzle. Either one is enough, and both meet again in the next hall
        let alt = null; if (e.alt) { const Q = CHAL[e.alt], c = []; for (let x = xr; x <= xr + wR - Q.w; x++) if (free(x, top, Q.w, Q.h, 1)) c.push(x); if (!c.length) throw 'again'; alt = site(e.alt, reg, r.pick(c), top, Q.w, Q.h); alt.alt = true; claim(alt); reg.alt = alt; }
        const gc = m.cx + (C.w >> 1); gate = { x: 2 * gc + 1, kind: C.gate };
        const doorC = e.k === 'flame' || e.k === 'bridge' || e.k === 'stones' ? gc : m.cx + r.int(0, C.w - 1), below = m.cy + m.h;
        const hold = new Set([key(gx, bottom), key(doorC, below)]); if (gx2 >= 0) hold.add(key(gx2, bottom)); if (alt) hold.add(key(alt.cx + (alt.w >> 1), alt.cy + alt.h));
        // side chambers
        const small = ['vault', 'armory', 'treasury'], want = e.extra.map(k => [k, small.includes(k) || k === 'chapel' ? 3 : 4, small.includes(k) ? 2 : 3, ['chapel', 'armory', 'treasury'].includes(k)]);
        if (e.contract) want.unshift([e.contract, e.contract === 'hunt' ? 6 : 4, e.contract === 'hunt' ? 4 : 3, true]);
        if (e.k === 'portals') want.unshift(['portal', 3, 3, true], ['portal', 3, 3, true]);
        const extras = [];
        for (const [k, w, h, must] of want) {
          let ok = false;
          for (let n = 0; n < 90 && !ok; n++) { const cx = xr + r.int(0, wR - w), cy = r.int(top, bottom - h + 1); if (!free(cx, cy, w, h, 1)) continue; let bad = false; for (const q of hold) { const x = q % 64, y = Math.floor(q / 64); if (x >= cx - 1 && x <= cx + w && y >= cy - 1 && y <= cy + h) bad = true; } if (bad) continue; const s = site(k, reg, cx, cy, w, h); claim(s); extras.push(s); ok = true; }
          if (!ok && must) throw 'again';
        }
        // the maze between them
        const seen = new Set([key(gx, bottom)]), stack = [[gx, bottom]], inR = (x, y) => x >= xr && x < xr + wR && y >= top && y <= bottom && !own.has(key(x, y)); set(2 * gx + 1, 2 * bottom + 1, T.FLOOR);
        while (stack.length) { const [cx, cy] = stack[stack.length - 1], nb = []; for (let d = 0; d < 4; d++) { const nx = cx + DX[d], ny = cy + DY[d]; if (inR(nx, ny) && !seen.has(key(nx, ny))) nb.push(d); } if (!nb.length) { stack.pop(); continue; } const d = r.pick(nb), nx = cx + DX[d], ny = cy + DY[d]; set(2 * cx + 1 + DX[d], 2 * cy + 1 + DY[d], T.FLOOR); set(2 * nx + 1, 2 * ny + 1, T.FLOOR); seen.add(key(nx, ny)); stack.push([nx, ny]); }
        if ([...hold].some(q => !seen.has(q))) throw 'again';
        const loops = e.layout ? { hub: .03, winding: .015 }[e.layout] : { catacomb: .07, halls: .12, cavern: .3 }[e.style], cells = [...seen].map(q => [q % 64, Math.floor(q / 64)]);
        for (const [cx, cy] of cells) for (const d of [1, 2]) { const x = 2 * cx + 1 + DX[d], y = 2 * cy + 1 + DY[d]; if (!seen.has(key(cx + DX[d], cy + DY[d])) || at(x, y) !== T.WALL) continue; const q = r.next(); if (q < loops) set(x, y, T.FLOOR); else if (q < loops + .03) set(x, y, T.CRACK); }
        for (let n = 0, rooms = e.layout ? 0 : { catacomb: 2, halls: 7, cavern: 5 }[e.style], tr = 0; n < rooms && tr < 60; tr++) { const w = r.int(2, 3), h = r.int(2, 3), cx = xr + r.int(0, wR - w), cy = r.int(top, bottom - h + 1); let ok = true; for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) if (!seen.has(key(x, y))) ok = false; if (!ok) continue; for (let y = 2 * cy + 1; y <= 2 * (cy + h) - 1; y++) for (let x = 2 * cx + 1; x <= 2 * (cx + w) - 1; x++) set(x, y, T.FLOOR); n++; }
        // a hub: one great hall in the middle, with passages leaving it on every side
        if (e.layout === 'hub') {
          const fit = []; for (let y = top; y <= bottom - 3; y++) for (let x = xr; x <= xr + wR - 5; x++) { let ok = true; for (let b = y; b < y + 4 && ok; b++) for (let a = x; a < x + 5; a++) if (!seen.has(key(a, b))) { ok = false; break; } if (ok) fit.push([x, y]); } if (!fit.length) throw 'again';
          const [hx, hy] = r.pick(fit); reg.hub = [2 * hx + 5, 2 * hy + 4]; for (let y = 2 * hy + 1; y <= 2 * hy + 7; y++) for (let x = 2 * hx + 1; x <= 2 * hx + 9; x++) set(x, y, T.FLOOR);
          const ring = []; for (let a = hx; a < hx + 5; a++) { ring.push([a, hy, 0], [a, hy + 3, 2]); } for (let b = hy; b < hy + 4; b++) ring.push([hx, b, 3], [hx + 4, b, 1]); r.shuffle(ring); const per = [0, 0, 0, 0]; for (const [a, b, d] of ring) if (per[d] < 2 && seen.has(key(a + DX[d], b + DY[d]))) { per[d]++; set(2 * a + 1 + DX[d], 2 * b + 1 + DY[d], T.FLOOR); }
        }
        // doorways
        if (alt) { alt.south = { x: 2 * (alt.cx + (alt.w >> 1)) + 1, y: alt.y1 + 1 }; set(alt.south.x, alt.south.y, T.FLOOR); }
        m.south = { x: 2 * doorC + 1, y: m.y1 + 1 }; set(m.south.x, m.south.y, T.FLOOR);
        for (const s of extras) {
          const c = []; for (let x = s.cx; x < s.cx + s.w; x++) { if (seen.has(key(x, s.cy - 1))) c.push([2 * x + 1, s.y0 - 1]); if (seen.has(key(x, s.cy + s.h))) c.push([2 * x + 1, s.y1 + 1]); } for (let y = s.cy; y < s.cy + s.h; y++) { if (seen.has(key(s.cx - 1, y))) c.push([s.x0 - 1, 2 * y + 1]); if (seen.has(key(s.cx + s.w, y))) c.push([s.x1 + 1, 2 * y + 1]); }
          if (!c.length) throw 'again'; const [x, y] = r.pick(c); s.south = { x, y }; set(x, y, ['vault', 'armory', 'treasury'].includes(s.k) ? T.DOOR : T.FLOOR);
        }
        if (e.short) AdvGen.shortcut(W, reg, cells, r);
        AdvGen.dress(W, reg, e, m, extras, cells, r);
      }
      if (gate) {
        const g = { id: 'g' + i, reg: i, x: gate.x, y: 2 * top, kind: gate.kind }; reg.gate = g; reg.main.north = g;
        set(g.x, g.y, gate.kind === 'door' ? T.DOOR : gate.kind === 'seal' ? T.SEAL : T.FLOOR); if (gate.kind === 'door') A.doors.push({ id: g.id, x: g.x, y: g.y, key: 'crypt' + i, label: e.key || 'CRYPT KEY' });
        if (reg.alt) { const a = reg.alt; fork = a.cx + (a.w >> 1); reg.gate2 = { id: 'h' + i, reg: i, x: 2 * fork + 1, y: 2 * top, kind: 'open' }; set(reg.gate2.x, reg.gate2.y, T.FLOOR); }
        gx = (gate.x - 1) / 2;
      }
      bottom = top - 1;
    });
    // silver keys and shards need every region to exist first
    plan.forEach((e, i) => {
      if (e.silverIn !== undefined) { const s = A.sites.find(q => q.k === 'vault' && q.reg === i); if (s) { A.doors.push({ id: 'd' + i, x: s.south.x, y: s.south.y, key: 'silver' + i, label: 'SILVER KEY' }); const p = AdvGen.nook(A.regions[e.silverIn], r); A.loot.push({ x: p[0], y: p[1], type: 'quest', q: { k: 'key', key: 'silver' + i, label: 'SILVER KEY' } }); } }
      // one key, two locked rooms: only one of them will ever be opened
      if (e.twinIn !== undefined) { const p = AdvGen.nook(A.regions[e.twinIn], r); A.loot.push({ x: p[0], y: p[1], type: 'quest', q: { k: 'key', key: 'twin' + i, label: 'RELIQUARY KEY' } }); for (const s of A.sites) if (s.reg === i && (s.k === 'armory' || s.k === 'treasury')) A.doors.push({ id: 't' + s.id, x: s.south.x, y: s.south.y, key: 'twin' + i, label: 'RELIQUARY KEY', name: s.k === 'armory' ? 'THE RELIQUARY OF ARMS' : 'THE RELIQUARY OF GOLD', twin: 1 }); }
      if (e.shard) { const p = AdvGen.nook(A.regions[i], r); A.loot.push({ x: p[0], y: p[1], type: 'quest', q: { k: 'shard', label: 'SEAL SHARD' } }); A.regions[i].guard = p; }
    });
    // the two chapel bells and the carving that gives their order; two more bells hang in the throne room
    const ch = A.sites.filter(s => s.k === 'chapel');
    if (ch.length === 2) { A.bells = plan.bells; A.toll = plan.order; const p = AdvGen.nook(A.regions[ch[0].reg], r); set(p[0], p[1], T.POST); A.objs.push({ k: 'mural', x: p[0], y: p[1], site: ch[0].id }); ch[0].clue = ['TWO BELLS HOLD THE GATEKEEPER IN THIS WORLD', 'FIRST THE ' + A.bells[A.toll[0]] + ' BELL, THEN THE ' + A.bells[A.toll[1]] + ' BELL', 'RUNG SO, THEY STEAL ITS STRENGTH']; }
    if (plan.bells) { const b = A.regions[plan.last].main; for (const x of [b.x0 + 2, b.x1 - 2]) { set(x, b.my, T.POST); A.objs.push({ k: 'bell', x, y: b.my, site: b.id, n: -1, glyph: 'ASH' }); } }
    // where the first key lies, carved beside the door it opens
    plan.forEach((e, i) => { if (!e.clue) return; const m = A.regions[i].main, l = A.loot.find(l => l.q && l.q.key === 'crypt' + i), dx = l.x - m.mx, dy = l.y - m.my, side = Math.abs(dx) < 6 ? 'STRAIGHT TO THE SOUTH' : (dy > 12 ? 'SOUTH AND ' : '') + (dx > 0 ? 'EAST' : 'WEST'), x = m.x0; set(x, m.y0, T.POST); A.objs.push({ k: 'mural', x, y: m.y0, site: m.id }); m.clue = ['THE ' + e.key + ' WAS CARRIED ' + side + ' OF THIS DOOR', Math.abs(dx) + Math.abs(dy) > 28 ? 'IT LIES FAR OFF, WHERE A PASSAGE ENDS' : 'IT LIES NEAR, WHERE A PASSAGE ENDS']; });
    A.loot.forEach((l, i) => { l.id = 'i' + i; }); W.chests.forEach((c, i) => { c.id = 'c' + i; }); return W;
  },
  // a barred passage that joins two places far apart. Its lever stands on the far side, so it shortens the way back and never the way in
  shortcut(W, reg, cells, r) {
    const t = W.t, I = (x, y) => y * MW + x, ok = v => v === T.FLOOR, [ex, ey] = reg.entry, D = new Map([[I(ex, ey), 0]]), q = [[ex, ey]];
    for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d], k = I(a, b); if (b < reg.y0 || b > reg.y1 || !ok(t[k]) || D.has(k)) continue; D.set(k, D.get(I(x, y)) + 1); q.push([a, b]); } }
    const has = new Set(cells.map(c => I(2 * c[0] + 1, 2 * c[1] + 1))), pairs = []; for (const [cx, cy] of cells) for (const d of [1, 2]) { const x = 2 * cx + 1, y = 2 * cy + 1, a = x + 2 * DX[d], b = y + 2 * DY[d], u = D.get(I(x, y)), v = D.get(I(a, b)); if (has.has(I(a, b)) && t[I(x + DX[d], y + DY[d])] === T.WALL && u !== undefined && v !== undefined && Math.abs(u - v) >= 24) pairs.push([Math.abs(u - v), x + DX[d], y + DY[d], u > v ? [x, y, u] : [a, b, v]]); }
    pairs.sort((a, b) => b[0] - a[0]);
    for (const [, x, y, [fx, fy, far]] of pairs) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const a = fx + i, b = fy + j; if ((!i && !j) || a < 1 || b < 1 || a > MW - 2 || (a === x && b === y) || t[I(a, b)] !== T.WALL) continue;
      let clear = true; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (Math.hypot(u, v) < 2.3 && ok(t[I(a + u, b + v)]) && !(D.get(I(a + u, b + v)) >= far - 6)) clear = false; if (!clear) continue;
      t[I(x, y)] = T.SEAL; t[I(a, b)] = T.POST; const s = { id: 'sh' + reg.i, k: 'short', reg: reg.i, x0: x, y0: y, x1: x, y1: y, mx: x, my: y, south: { x: fx, y: fy } }; W.A.sites.push(s); W.A.objs.push({ k: 'lever', x: a, y: b, site: s.id, does: 'short' }); return;
    }
  },
  // the next quiet corner of a region: dead ends first, farthest from the way in
  nook(reg, r) { if (!reg.nooks.length) throw 'again'; return reg.nooks.splice(r.int(0, Math.min(2, reg.nooks.length - 1)), 1)[0]; },

  // puzzles, chests, traps and small treasure of one region
  dress(W, reg, e, m, extras, cells, r) {
    const t = W.t, A = W.A, I = (x, y) => y * MW + x, fl = (x, y) => t[I(x, y)] === T.FLOOR, open = (x, y) => t[I(x, y)] !== T.WALL && t[I(x, y)] !== T.CRACK, used = new Set();
    const deg = (x, y) => [0, 1, 2, 3].filter(d => open(x + DX[d], y + DY[d])).length;
    const post = (k, x, y, s, x_) => { t[I(x, y)] = T.POST; const o = Object.assign({ k, x, y, site: s && s.id }, x_ || {}); A.objs.push(o); return o; };
    const trap = (type, x, y, x_) => { W.traps.push(Object.assign({ type, x, y, state: 0, t: r.next() * 3, dir: 0, hot: false }, x_ || {})); used.add(I(x, y)); };
    const cross = (kind, m) => {
    if (kind === 'flame') { [2, 5, 8].forEach((dy, k) => { for (let x = m.x0; x <= m.x1; x++) trap('vent', x, m.y0 + dy, { t: k * 1.7, flame: m.id }); }); post('lever', m.x0, m.y0, m, { does: 'flames' }); }
    else {
      for (let y = m.y0 + 1; y < m.y1; y++) for (let x = m.x0; x <= m.x1; x++) t[I(x, y)] = T.PIT;
      let x = m.south.x, y = m.y1 - 1, since = 0; const step = () => { t[I(x, y)] = T.FLOOR; since++; if (since >= r.int(3, 4)) since = 0; else trap('fall', x, y); };
      while (y > m.y0) { step(); const go = r.next(); if (y > m.y0 + 2 && go < .62) { const d = r.chance(.5) ? 1 : -1, n = r.int(1, 3); for (let k = 0; k < n && x + d >= m.x0 && x + d <= m.x1; k++) { x += d; step(); } } y--; }
    }
    };
    // distances from the way in
    const [ex, ey] = reg.entry, D = new Map([[I(ex, ey), 0]]), q = [[ex, ey]]; for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (b < reg.y0 || b > reg.y1 || !fl(a, b) || D.has(I(a, b))) continue; D.set(I(a, b), D.get(I(x, y)) + 1); q.push([a, b]); } }
    const halls = cells.map(([x, y]) => [2 * x + 1, 2 * y + 1]).filter(([x, y]) => D.get(I(x, y)) > 6), byFar = (a, b) => D.get(I(b[0], b[1])) - D.get(I(a[0], a[1]));
    const ends = halls.filter(([x, y]) => deg(x, y) === 1).sort(byFar), rest = r.shuffle(halls.filter(([x, y]) => deg(x, y) > 1 && D.get(I(x, y)) > 14));
    reg.nooks = ends.concat(rest.slice(0, 12)).filter(([x, y]) => !A.plan.sig || !A.objs.some(o => Math.abs(o.x - x) + Math.abs(o.y - y) < 3) && !(reg.entry2 && reg.entry2[0] === x && reg.entry2[1] === y)); if (reg.nooks.length < 8) throw 'again';
    // ---- the main challenge ----
    if (e.k === 'key') { const p = AdvGen.nook(reg, r); A.loot.push({ x: p[0], y: p[1], type: 'quest', q: { k: 'key', key: 'crypt' + reg.i, label: e.key || 'CRYPT KEY' } }); reg.guard = p; used.add(I(p[0], p[1])); }
    else if (e.k === 'torch') {
      const n = r.int(4, 5), names = r.shuffle(GLYPHS.slice()).slice(0, n), off = n === 5 ? 1 : 2; m.variant = r.pick(['order', 'pattern']); m.names = names;
      names.forEach((g, i) => post('brazier', m.x0 + off + i * 2, m.y0 + 2, m, { n: i, glyph: g }));
      m.answer = m.variant === 'order' ? r.shuffle(names.map((g, i) => i)) : r.shuffle(names.map((g, i) => i)).slice(0, r.int(2, n - 1)).sort((a, b) => a - b);
      const p = AdvGen.nook(reg, r); post('mural', p[0], p[1], m); used.add(I(p[0], p[1]));
      m.clue = m.variant === 'order' ? ['LIGHT THEM AS THE MONKS DID:', m.answer.map((a, i) => (i ? 'THEN THE ' : 'FIRST THE ') + names[a]).join(', ')] : ['ONLY THESE MAY BURN:', m.answer.map(a => 'THE ' + names[a]).join(', '), 'LEAVE THE REST IN DARKNESS'];
    }
    else if (e.k === 'stones') AdvGen.stones(W, m, r, post);
    else if (e.k === 'plates') { const n = r.int(2, 3), P = []; for (let k = 0; k < 200 && P.length < n; k++) { const x = r.int(m.x0 + 1, m.x1 - 1), y = r.int(m.y0 + 1, m.y1 - 1); if (P.every(p => Math.abs(p[0] - x) + Math.abs(p[1] - y) >= 4)) P.push([x, y]); } if (P.length < n) throw 'again'; m.plates = P; }
    else if (e.k === 'flame' || e.k === 'bridge') cross(e.k, m);
    else if (e.k === 'ambush' || e.k === 'keeper') { for (const [x, y] of [[3, 2], [9, 2], [3, 6], [9, 6]]) t[I(m.x0 + x, m.y0 + y)] = T.WALL; if (e.k === 'keeper') { m.boss = e.boss === undefined ? r.int(0, KEEPERS.length - 1) : e.boss; const p = AdvGen.nook(reg, r); post('mural', p[0], p[1], m); m.clue = [KEEPERS[m.boss][1] + ' GUARDS THE WAY NORTH', KEEPERS[m.boss][2]]; } }
    if (reg.alt) cross(e.alt, reg.alt);
    if (e.calm) { const p = AdvGen.nook(reg, r), s = { id: 'ca' + reg.i, k: 'calm', reg: reg.i, x0: p[0], y0: p[1], x1: p[0], y1: p[1], mx: p[0], my: p[1] }; A.sites.push(s); post('lever', p[0], p[1], s, { does: 'calm' }); s.south = [0, 1, 2, 3].map(d => ({ x: p[0] + DX[d], y: p[1] + DY[d] })).find(q => fl(q.x, q.y)); used.add(I(p[0], p[1])); }
    // ---- side chambers ----
    const chest = (x, y, kind) => { W.chests.push({ x, y, state: 0, kind }); used.add(I(x, y)); };
    for (const s of extras) {
      if (s.k === 'vault') { chest(s.x0, s.y0, 'rich'); chest(s.x1, s.y0, 'normal'); chest(s.mx, s.y1, 'normal'); }
      else if (s.k === 'armory') { chest(s.x0, s.y0, 'arms'); chest(s.x1, s.y0, 'arms'); }
      else if (s.k === 'treasury') { chest(s.x0, s.y0, 'hoard'); chest(s.x1, s.y0, 'hoard'); }
      else if (s.k === 'chapel') post('bell', s.mx, s.my, s, { n: reg.i - 1, glyph: A.plan.bells[reg.i - 1] });
      else if (s.k === 'den') { chest(s.mx, s.my, 'normal'); }
      else if (s.k === 'curse') post('curse', s.mx, s.my, s);
      else if (s.k === 'relic') post('pedestal', s.mx, s.my, s);
      else if (s.k === 'rescue') post('cage', s.mx, s.my, s);
    }
    // ---- dead ends: chests, and one walled-up closet ----
    const n = r.int(2, 3); for (let i = 0; i < n && reg.nooks.length > 4; i++) { const p = AdvGen.nook(reg, r); chest(p[0], p[1], 'normal'); }
    const c = reg.nooks.findIndex(([x, y]) => deg(x, y) === 1); if (c >= 0) { const [x, y] = reg.nooks.splice(c, 1)[0]; for (let d = 0; d < 4; d++) if (open(x + DX[d], y + DY[d]) && fl(x + DX[d], y + DY[d])) t[I(x + DX[d], y + DY[d])] = T.CRACK; W.secrets.push({ x, y, found: false }); chest(x, y, 'secret'); }
    for (const p of reg.nooks) used.add(I(p[0], p[1]));   // kept clear for keys placed later
    // ---- traps, crates and small treasure on the open floor ----
    const floor = r.shuffle(q.filter(([x, y]) => D.get(I(x, y)) > 5 && fl(x, y) && !used.has(I(x, y)) && !A.sites.some(s => s.reg === reg.i && x >= s.x0 - 2 && x <= s.x1 + 2 && y >= s.y0 - 2 && y <= s.y1 + 2)));
    const take = ok => { const i = floor.findIndex(p => !ok || ok(p[0], p[1])); return i < 0 ? null : floor.splice(i, 1)[0]; }, wallish = (x, y) => t[I(x, y)] === T.WALL, tube = (x, y) => (wallish(x - 1, y) && wallish(x + 1, y) && fl(x, y - 1) && fl(x, y + 1)) || (wallish(x, y - 1) && wallish(x, y + 1) && fl(x - 1, y) && fl(x + 1, y));
    for (let i = 0; i < 6; i++) { const p = take(); if (p) trap('spike', p[0], p[1]); }
    for (let i = 0; i < 2; i++) { const p = take((x, y) => deg(x, y) >= 3); if (p) trap('fall', p[0], p[1]); }
    for (let i = 0; i < 2; i++) { const p = take(); if (p) trap('vent', p[0], p[1]); }
    for (let i = 0; i < 2; i++) { const p = take(tube); if (p) { t[I(p[0], p[1])] = T.GATEO; trap('gate', p[0], p[1], { t: r.next() * 4 }); } }
    for (let i = 0; i < 12; i++) { const p = take(); if (p) { t[I(p[0], p[1])] = r.chance(.8) ? T.CRATE : T.BARREL; } }
    const put = (type, k) => { for (let i = 0; i < k; i++) { const p = take(); if (p) A.loot.push({ type, x: p[0], y: p[1] }); } };
    put('gold', 12); put('gem', 2); put('heart', 3); put('crystal', 2); put('arrows', 1); put(r.pick(['power', 'range', 'boots', 'shieldrune', 'haste']), 1); if (r.chance(.45)) put('stone', 1); put('w:' + r.pick(['sword', 'axe', 'bow', 'crossbow', 'lightning', 'fire', 'ice', 'orb']), 1);
    reg.floor = floor.slice(0, 40);
    const tor = []; for (let y = reg.y0 - 1; y < reg.y1; y++) for (let x = 1; x < MW - 1; x++) if (wallish(x, y) && fl(x, y + 1)) tor.push([x, y]); r.shuffle(tor); for (const [x, y] of tor.slice(0, 15)) W.torches.push({ x, y, ph: r.int(0, 3) });
  },
  // Pushing puzzle. Start from the solved room and pull the stones away one step at a time: every pull is a legal push played
  // backwards, so the room can always be solved. The pushes are kept, and the test plays them back.
  stones(W, m, r, post) {
    const w = m.x1 - m.x0 + 1, h = m.y1 - m.y0 + 1, N = r.int(2, 3), K = (x, y) => y * w + x, mid = m.south.x - m.x0, lever = K(0, h - 1);
    for (let tr = 0; tr < 300; tr++) {
      const wall = new Set([lever]); for (let i = r.int(0, 2); i > 0; i--) { const x = r.int(1, w - 2), y = r.int(1, h - 2); if (Math.abs(x - mid) > 1) wall.add(K(x, y)); }
      const goals = []; for (let g = 0; goals.length < N && g < 40; g++) { const x = r.int(1, w - 2), y = r.int(1, h - 2), k = K(x, y); if (x !== mid && !wall.has(k) && !goals.includes(k)) goals.push(k); }
      if (goals.length < N) continue;
      const box = goals.slice(), ok = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !wall.has(K(x, y)) && !box.includes(K(x, y));
      const flood = (sx, sy) => { const seen = new Set([K(sx, sy)]), q = [[sx, sy]]; for (let i = 0; i < q.length; i++) for (let d = 0; d < 4; d++) { const a = q[i][0] + DX[d], b = q[i][1] + DY[d]; if (ok(a, b) && !seen.has(K(a, b))) { seen.add(K(a, b)); q.push([a, b]); } } return seen; };
      let man = [mid, h - 1]; const moves = [];
      for (let s = 0; s < 26; s++) {
        const F = flood(man[0], man[1]), c = [];
        box.forEach((b, i) => { const x = b % w, y = (b / w) | 0; for (let d = 0; d < 4; d++) { const a = x + DX[d], e = y + DY[d], a2 = a + DX[d], e2 = e + DY[d]; if (ok(a, e) && ok(a2, e2) && F.has(K(a, e))) { const g = goals[i], far = Math.abs(a - g % w) + Math.abs(e - ((g / w) | 0)); for (let k = 0; k <= far; k++) c.push([i, d, a, e, a2, e2]); } } });
        if (!c.length) break; const [i, d, a, e, a2, e2] = r.pick(c); box[i] = K(a, e); man = [a2, e2]; moves.push([a, e, (d + 2) % 4]);
      }
      if (box.some(b => goals.includes(b)) || !ok(mid, h - 1) || !ok(mid, 0) || !flood(man[0], man[1]).has(K(mid, h - 1))) continue;
      const P = k => [m.x0 + k % w, m.y0 + ((k / w) | 0)]; m.goals = goals.map(P); m.boxes = box.map(P); m.solution = moves.reverse().map(([x, y, d]) => [m.x0 + x, m.y0 + y, d]);
      for (const k of wall) if (k !== lever) { const [x, y] = P(k); W.t[y * MW + x] = T.WALL; } for (const [x, y] of m.boxes) W.t[y * MW + x] = T.BLOCK;
      const [lx, ly] = P(lever); post('lever', lx, ly, m, { does: 'stones' }); return;
    }
    throw 'again';
  },

  // ---------- layer 3: who waits where. Deeper regions hold worse company ----------
  people(W, r) {
    const A = W.A, low = ['bat', 'rat', 'skeleton', 'spider'], mid = ['skeleton', 'zombie', 'ghost', 'spider', 'bat'], high = ['ghost', 'zombie', 'vampire', 'warlock', 'mummy', 'skeleton'];
    const add = (id, x, y, o) => A.mobs.push(Object.assign({ n: 'm' + A.mobs.length, id, x, y }, o || {}));
    A.regions.forEach(reg => {
      if (!reg.floor) return; const deep = reg.i / A.plan.last, pool = deep < .3 ? low : deep < .62 ? mid : high, n = 7 + Math.round(deep * 6), spots = reg.floor.slice(); let k = 0;
      while (k < n && spots.length) { const [x, y] = spots.shift(); add(r.pick(pool), x, y); k++; if (r.chance(.3)) { add(r.pick(pool), x, y); k++; } }   // some wander in pairs
      if (reg.guard) add(r.pick(deep < .4 ? ['wolf', 'zombie'] : ['vampire', 'warlock', 'wolf']), reg.guard[0], reg.guard[1], { elite: deep > .55 });
      for (const s of A.sites) if (s.reg === reg.i) {
        if (s.k === 'den') for (let i = 0; i < 4; i++) add(r.pick(pool), s.x0 + (i % 2) * (s.x1 - s.x0), s.y0 + (i >> 1) * (s.y1 - s.y0));
        else if (s.k === 'rescue') for (let i = 0; i < 4; i++) add(r.pick(['skeleton', 'zombie', 'warlock']), s.x0 + (i % 2) * (s.x1 - s.x0), s.y0 + (i >> 1) * (s.y1 - s.y0), { site: s.id });
        else if (s.k === 'hunt') add('reaper', s.mx, s.my, { site: s.id, legend: true });
        else if (s.k === 'portal') add('portal', s.mx, s.my, { site: s.id, portal: true });
      }
    });
  }
};
