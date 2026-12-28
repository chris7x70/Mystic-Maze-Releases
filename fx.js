'use strict';
// ===== Visual effects: lighting and particles =====
// Purely cosmetic. Nothing here is read by the simulation: it only looks at the match state while drawing, uses its own random
// numbers (never Math.random, which the game rules use), and every device chooses its own settings. Classic switches all of it off.
const FX = (() => {
  const PRESETS = {
    classic: { light: 0, part: 0, fx: 0, shadow: 0 },
    enhanced: { light: .45, part: .4, fx: .5, shadow: 0 },
    cinematic: { light: .75, part: .8, fx: .8, shadow: 1 }
  };
  for (const [k, v] of Object.entries({ look: 'enhanced', shake: 1, flash: 0, ...PRESETS.enhanced })) if (DISP[k] === undefined) DISP[k] = v;
  const save = () => { try { localStorage.setItem('mm_display', JSON.stringify(DISP)); } catch (e) { } };
  const SC = .5, WW = VW, WH = AH * TS;                 // the light map is half size: soft light, cheap to draw
  let rs = 2463534242; const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));

  // ---------- light textures (made once per colour) ----------
  const mk = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const mask = (() => { const c = mk(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.62)'); g.addColorStop(.7, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
  const tints = {};
  const tint = col => tints[col] || (tints[col] = (() => { const c = mk(64), x = c.getContext('2d'), [r, g, b] = rgb(col), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${r},${g},${b},1)`); q.addColorStop(.4, `rgba(${r},${g},${b},.45)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return c; })());
  const dark = mk(Math.round(WW * SC)); dark.height = Math.round(WH * SC); const dc = dark.getContext('2d');
  const glow = mk(dark.width); glow.height = dark.height; const gc = glow.getContext('2d');   // the coloured glow is soft for the same reason

  // ---------- particles: a fixed pool, the oldest is reused when it is full ----------
  const MAXP = 360, pool = Array.from({ length: MAXP }, () => ({ on: 0 })); let pi = 0, live = 0;
  // nothing in an adventure glows or sparkles before the party has seen it
  const shown = (x, y) => !G.seen || !!G.seen[idx(Math.floor(x / TS), Math.floor(y / TS))];
  function emit(x, y, vx, vy, life, o) {
    if (!shown(x, y)) return;
    const p = pool[pi]; pi = (pi + 1) % MAXP;
    p.on = 1; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.t = 0; p.life = life; p.g = o.g || 0; p.s = o.s || 1; p.c = o.c || 2; p.blink = o.blink || 0; p.drag = o.drag || 0; p.wob = o.wob || 0; p.ph = rnd() * 6.28;
  }
  // the quality tier steps down by itself when this layer costs too much time on a slow device
  const st = { tier: 0, cost: 0, over: 0, late: 0, errors: 0, ready: false, g: null };
  const lvl = () => ({ L: DISP.light * (st.tier >= 3 ? 0 : 1), P: DISP.part * [1, .6, .3, .15][st.tier], F: DISP.fx * [1, 1, .7, .4][st.tier], S: DISP.shadow && st.tier < 1 ? 1 : 0 });
  const on = () => DISP.look !== 'classic' && st.errors < 3 && (DISP.light > 0 || DISP.part > 0 || DISP.fx > 0);
  const burst = (x, y, n, o) => { n = Math.round(n * st.P); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, sp = rr(o.v0 || 10, o.v1 || 40); emit(x, y, Math.cos(a) * sp, Math.sin(a) * sp + (o.up || 0), rr(o.l0 || .2, o.l1 || .5), o); } };
  const ring = (x, y, n, sp, o) => { n = Math.round(n * st.P); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd() * .3; emit(x, y, Math.cos(a) * sp, Math.sin(a) * sp, o.l || .45, o); } };

  // ---------- lights ----------
  let lights = [], nL = 0, torches = [];
  // a wall changed at this spot (or anywhere): only the torches that can see it work out their light again
  const tdirty = (x, y) => { for (const t of torches) if (x === undefined || Math.abs(t.x - x) < 96 && Math.abs(t.y - y) < 96) t.ok = false; };
  const addL = (x, y, r, col, a, poly, lamp) => { if (nL >= 34) return; const o = lights[nL] || (lights[nL] = {}); o.x = x; o.y = y; o.r = r; o.col = col; o.a = a; o.poly = poly || null; o.lamp = lamp || null; nL++; };
  // wall-aware light: rays march until they enter a wall (that wall is still lit, the room behind it is not)
  function visPoly(ox, oy, R) {
    const pts = [], N = 56;
    for (let i = 0; i < N; i++) {
      const a = i / N * 6.2832, dx = Math.cos(a), dy = Math.sin(a); let d = 0;
      for (; d < R; d += 4) { const tx = Math.floor((ox + dx * d) / TS), ty = Math.floor((oy + dy * d) / TS); if (tx < 0 || ty < 0 || tx >= MW || ty >= MH || solidT(tx, ty)) { d = Math.min(R, d + 5); break; } }
      pts.push(ox + dx * d, oy + dy * d);
    }
    return pts;
  }
  function setupTorches(G) {
    torches = [];
    for (const t of G.W.torches) {
      let ox = t.x * TS + 8, oy = t.y * TS + 8;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!solidT(t.x + dx, t.y + dy)) { ox = (t.x + dx) * TS + 8 - dx * 5; oy = (t.y + dy) * TS + 8 - dy * 5; break; }
      torches.push({ x: ox, y: oy, i: idx(t.x, t.y), ph: t.ph || 0, poly: '', ok: false, dark: null, glow: null });
    }
  }

  // A torch never moves, so its light is cut to the shape of the walls once and kept as two small pictures. Cutting every torch
  // out again on every frame was the most expensive thing on the screen (Fire tablet, twelve warriors).
  const TR = 78, TP = 80;
  function bakeTorch(t, col) {
    t.ok = true; const P = visPoly(t.x, t.y, TR), key = P.join(); if (key === t.poly && t.col === col) return; t.poly = key; t.col = col;
    for (const [k, pic] of [['dark', mask], ['glow', tint(col)]]) {
      const c = t[k] || (t[k] = mk(TP * 2 * SC)), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.save(); x.scale(SC, SC); x.translate(TP - t.x, TP - t.y);
      polyPath(x, P, 1); x.clip(); x.drawImage(pic, t.x - TR, t.y - TR, TR * 2, TR * 2); x.restore();
    }
  }

  // ---------- what the world looks like: one atmosphere per world ----------
  //            kind of ambient particle, how much of it
  const ATMO = ['ember', 'glint', 'firefly', 'wisp', 'mote', 'dust', 'dust', 'ember', 'bubble', 'dust', 'bubble', 'rune', 'spark', 'dust', 'mote', 'glint', 'rune'];
  function ambient(dt, cam) {
    const kind = ATMO[G.worldIdx] || 'mote', rate = (kind === 'spark' ? 2 : 5) * st.P * dt * 60 / 60 * 6;
    let n = rate; while (n > 0) {
      if (n < 1 && rnd() > n) break; n--;
      const x = cam.x + rnd() * cam.w, y = cam.y + rnd() * cam.h, tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (solidT(tx, ty) || (G.seen && !G.seen[idx(tx, ty)])) continue;
      if (kind === 'ember') emit(x, y, rr(-4, 4), rr(-16, -7), rr(1.6, 3), { c: rnd() < .5 ? 2 : 1, wob: 6 });
      else if (kind === 'glint') emit(x, y, 0, 0, rr(.5, 1.1), { c: 2, blink: 1 });
      else if (kind === 'firefly') emit(x, y, rr(-5, 5), rr(-5, 5), rr(2, 4), { c: 2, blink: 1, wob: 8 });
      else if (kind === 'wisp') emit(x, y, rr(-2, 2), rr(-9, -4), rr(1.5, 2.8), { c: 1, wob: 5 });
      else if (kind === 'mote') emit(x, y, rr(-3, 3), rr(-6, -1), rr(2, 3.5), { c: 2, blink: 1, wob: 3 });
      else if (kind === 'dust') emit(x, y, rr(2, 7), rr(-1, 2), rr(2, 4), { c: 1, wob: 2 });
      else if (kind === 'bubble') emit(x, y, 0, rr(-12, -6), rr(1.2, 2.4), { c: 2, wob: 5, s: 2 });
      else if (kind === 'rune') emit(x, y, 0, rr(-4, -1), rr(1.4, 2.4), { c: 2, blink: 1, s: 2 });
      else emit(x, y, rr(-20, 20), rr(10, 30), rr(.25, .5), { c: 2, g: 60 });   // sparks fall and die
    }
  }

  // ---------- reacting to the match: new effects, pickups, damage, deaths ----------
  const SEEN = new Map(); let seenGC = 0;
  const fresh = (sig, now) => { const t = SEEN.get(sig); SEEN.set(sig, now); return t === undefined || now - t > 350; };   // a snapshot re-sends effects: count each once
  let prev = { items: new Map(), enemies: new Set(), hp: [], chests: [], t: null, over: false, eT: 0 };
  const CLASSFX = { 11: 'ember', 10: 'glass', 6: 'wisp', 5: 'holy', 15: 'void', 14: 'spark', 7: 'bubble' };   // each warrior's magic keeps its own look
  function trail(q, dt, now) {
    const who = q.own && q.own.isPlayer ? CLASSFX[q.own.cls] : null, k = q.kind;
    if (rnd() > .55 * st.P * 2.2) return;
    const o = who || (k === 'fire' || k === 'ball' ? 'ember' : k === 'ice' ? 'glass' : k === 'skull' ? 'wisp' : k === 'bolt' ? 'spark' : 'spark');
    if (o === 'ember') emit(q.x, q.y, rr(-6, 6), rr(-14, -4), rr(.3, .6), { c: rnd() < .5 ? 2 : 1 });
    else if (o === 'glass') emit(q.x, q.y, rr(-8, 8), rr(-8, 8), rr(.25, .5), { c: 2, g: 20 });
    else if (o === 'wisp') emit(q.x, q.y, rr(-3, 3), rr(-10, -4), rr(.5, .9), { c: 1, wob: 4 });
    else if (o === 'holy') emit(q.x, q.y, rr(-5, 5), rr(-5, 5), rr(.4, .7), { c: 2, blink: 1 });
    else if (o === 'void') emit(q.x, q.y, rr(-10, 10), rr(-10, 10), rr(.3, .5), { c: 1, drag: 3 });
    else if (o === 'bubble') emit(q.x, q.y, rr(-3, 3), rr(-12, -6), rr(.5, .9), { c: 2, s: 2 });
    else emit(q.x, q.y, rr(-12, 12), rr(-12, 12), rr(.15, .35), { c: 2 });
  }
  // Mystic creatures shed light the way treasure does when a magnet pulls it: glints streaming off them and rising, more when they run, and now and then a ring of light
  const shine = new WeakMap(); let still_ = false;
  function mystics(dt, cam, now) {
    const G = st.g, L = G.enemies.filter(e => e.my !== undefined && e.st !== 'dormant' && e.x > cam.x - 20 && e.x < cam.x + cam.w + 20 && e.y > cam.y - 20 && e.y < cam.y + cam.h + 20); if (!L.length) return;
    still_ = typeof calm === 'function' && calm(); const share = Math.min(1, 7 / L.length);
    for (const e of L) {
      const rare = SPECIES[e.my].rare, m = shine.get(e) || { x: e.x, y: e.y, t: now + rnd() * 1500 }, vx = dt ? (e.x - m.x) / dt : 0, vy = dt ? (e.y - m.y) / dt : 0, run = Math.min(1, Math.hypot(vx, vy) / 40);
      let n = (30 + rare * 14 + run * 34) * (.35 + st.P) * share * dt * (still_ ? .4 : 1); while (n > 0) { if (n < 1 && rnd() > n) break; n--; const a = rnd() * 6.283, r = rr(2, 9 + (rare === 3 ? 4 : 0)), s = rr(6, 24); emit(e.x + Math.cos(a) * r, e.y - 2 + Math.sin(a) * r, Math.cos(a) * s - vx * .25, Math.sin(a) * s - 14 - vy * .25, rr(.35, .8), { c: 2, blink: rnd() < .7 ? 1 : 0, s: rnd() < .22 ? 2 : 1 }); }
      if (now > m.t && !still_) { m.t = now + 1500 - rare * 180 + rnd() * 500; ring(e.x, e.y - 1, 10 + rare * 4, 34 + rare * 6, { c: 2, l: .55, drag: 1.6, blink: 1 }); addPulse(e.x, e.y, 46 + rare * 12, .5); }
      m.x = e.x; m.y = e.y; shine.set(e, m);
    }
  }
  function watch(now, dt) {
    const G = st.g, F = st.F;
    // effects the game just created
    for (const f of G.fx) {
      if (f.k === 'text' || f.k === 'zone' || f.k === 'lob' || f.k === 'ghost') continue;
      const sig = f.k + (f.x | 0) + ',' + (f.y | 0) + (f.tiles ? f.tiles[0] : '') + (f.ox || '') + (f.d || '');
      if (!fresh(sig, now)) continue;
      if (f.k === 'hit') { burst(f.x, f.y, 5, { v0: 20, v1: 60, l0: .12, l1: .3, c: 2 }); }
      else if (f.k === 'boom') { burst(f.x, f.y, 11, { v0: 20, v1: 80, l0: .25, l1: .6, c: 2, g: 50 }); burst(f.x, f.y, 6, { v0: 8, v1: 30, l0: .5, l1: 1, c: 1, up: -10 }); }
      else if (f.k === 'dust') burst(f.x, f.y, 4, { v0: 6, v1: 20, l0: .3, l1: .6, c: 1, drag: 2 });
      else if (f.k === 'wv') { ring(f.x, f.y, 10 + f.r * 7, 30 + f.r * 32, { c: 2, l: .55, drag: 1.4 }); burst(f.x, f.y, 6 + f.r * 5, { v0: 25, v1: 60 + f.r * 25, l0: .4, l1: 1, c: 1, up: -10 }); addPulse(f.x, f.y, 40 + f.r * 34, .55); }
      else if (f.k === 'splat') { burst(f.x, f.y, 12, { v0: 20, v1: 90, l0: .25, l1: .7, c: 2, g: 60 }); burst(f.x, f.y, 5, { v0: 6, v1: 20, l0: .6, l1: 1.2, c: 1, up: -14 }); addPulse(f.x, f.y, 52, .4); }
      else if (f.k === 'el') burst(f.x, f.y, f.r * 2, { v0: 15, v1: 40 + f.r * 8, l0: .15, l1: .45, c: 2 });
      else if (f.k === 'spark') burst(f.x, f.y, 4, { v0: 20, v1: 70, l0: .1, l1: .25, c: 2 });
      else if (f.k === 'ring') ring(f.x, f.y, 10, 55, { c: 2, l: .4, drag: 1.5 });
      else if (f.k === 'slash') { const d = f.d; if (f.pw >= 2) burst(f.x + DX[d] * 16 * (f.len || 1), f.y + DY[d] * 16 * (f.len || 1), Math.min(4, f.pw), { v0: 10, v1: 35, l0: .1, l1: .25, c: 2 }); burst(f.x + DX[d] * 15, f.y + DY[d] * 15, f.w === 'hammer' || f.w === 'axe' || f.w === 'pick' ? 7 : 3, { v0: 15, v1: 50, l0: .1, l1: .3, c: 2, g: f.w === 'hammer' ? 40 : 0 }); }
      else if (f.k === 'bolt') { for (const [tx_, ty_] of f.tiles) if (rnd() < .6 * st.P * 2) emit(tx_ * TS + 8, ty_ * TS + 8, rr(-20, 20), rr(-20, 20), rr(.15, .35), { c: 2 }); }
      else if (f.k === 'flame') { for (const [a, b] of f.tiles) if (rnd() < .5 * st.P * 2) emit(a * TS + 8, b * TS + 10, rr(-4, 4), rr(-18, -8), rr(.4, .8), { c: rnd() < .5 ? 2 : 1 }); }
      else if (f.k === 'arc') burst((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, 3, { v0: 15, v1: 40, l0: .1, l1: .25, c: 2 });
    }
    // pickups: an item that disappeared
    const cur = new Map(); for (const it of G.items) { const k = it.type + '|' + (it.x | 0) + '|' + (it.y | 0); cur.set(k, (cur.get(k) || 0) + 1); }
    for (const [k, n] of prev.items) if ((cur.get(k) || 0) < n) {
      const [type, x, y] = k.split('|'), X = +x, Y = +y;
      if (type === 'gold' || type === 'gem' || type === 'crystal') burst(X, Y, 5, { v0: 8, v1: 26, l0: .3, l1: .6, c: 2, up: -14, blink: 1 });
      else if (type === 'heart') { burst(X, Y, 7, { v0: 6, v1: 18, l0: .5, l1: .9, c: 2, up: -18 }); addPulse(X, Y, 34, .5); }
      else if (type === 'stone') { ring(X, Y, 12, 45, { c: 2, l: .5 }); addPulse(X, Y, 50, .6); }
      else { ring(X, Y, 8, 40, { c: 2, l: .4 }); addPulse(X, Y, 36, .4); }
    }
    prev.items = cur;
    // damage taken, chests opened
    G.players.forEach((p, i) => { if (prev.hp[i] !== undefined && p.hp < prev.hp[i] - 1) { burst(p.x, p.y - 2, 5, { v0: 20, v1: 55, l0: .12, l1: .3, c: 2 }); addPulse(p.x, p.y, 30, .35); } prev.hp[i] = p.hp; });
    G.W.chests.forEach((c, i) => { if (prev.chests[i] === 0 && c.state !== 0) { burst(c.x * TS + 8, c.y * TS + 6, 9, { v0: 10, v1: 34, l0: .4, l1: .8, c: 2, up: -16, blink: 1 }); addPulse(c.x * TS + 8, c.y * TS + 8, 44, .5); } prev.chests[i] = c.state; });
    // enemies that were here a moment ago and are gone
    const now_ = new Set(G.enemies); for (const e of prev.enemies) if (!now_.has(e) && e.st !== 'dormant') {
      const big = e.guardian || e.boss;
      if (big) { burst(e.x, e.y, 36, { v0: 15, v1: 90, l0: .6, l1: 1.5, c: 2, up: -12, blink: 1 }); ring(e.x, e.y, 16, 70, { c: 2, l: .8 }); addPulse(e.x, e.y, 120, 1); }
      else burst(e.x, e.y, 5, { v0: 8, v1: 28, l0: .25, l1: .5, c: 1, up: -6 });
    }
    prev.enemies = now_;
    // walls and crates that broke
    if (prev.t && prev.t.length === G.t.length) for (let i = 0; i < G.t.length; i++) if (prev.t[i] !== G.t[i]) {
      const was = prev.t[i], x = (i % MW) * TS + 8, y = Math.floor(i / MW) * TS + 8; tdirty(x, y);
      if (was !== T.FLOOR && G.t[i] === T.FLOOR) { burst(x, y, 7, { v0: 15, v1: 55, l0: .3, l1: .7, c: 1, g: 70 }); burst(x, y, 3, { v0: 5, v1: 15, l0: .5, l1: 1, c: 1, drag: 2 }); }
    }
    if (!prev.t || prev.t.length !== G.t.length) prev.t = new Uint8Array(G.t.length); prev.t.set(G.t);
    // victory
    if (G.over && G.winner && G.winner.isPlayer && !G.stage) { const n = st.P * 2.4; if (rnd() < n) emit(rr(0, VW), rr(0, 40), rr(-8, 8), rr(25, 50), rr(1, 1.8), { c: 2, blink: 1, s: 2 }); }
    if (seenGC++ % 120 === 0 && SEEN.size > 200) { for (const [k, t] of SEEN) if (now - t > 2000) SEEN.delete(k); }
  }
  // a short flash of light that dies away
  const pulses = []; function addPulse(x, y, r, life) { if (pulses.length < 14) pulses.push({ x, y, r, t: 0, life }); }

  // ---------- the lights for this frame ----------
  function gather(now, cam, V) {
    const G = st.g, pal = G.pal, tm = now / 1000, inView = (x, y, r) => shown(x, y) && x + r > cam.x && x - r < cam.x + cam.w && y + r > cam.y && y - r < cam.y + cam.h;
    nL = 0; const flash = DISP.flash ? .5 : 1;
    for (const t of torches) {
      if (G.seen && !G.seen[t.i]) continue; const fl = .82 + .13 * Math.sin(tm * 13 + t.ph * 7) + .07 * Math.sin(tm * 31 + t.ph * 3), R = 78 * (.97 + .03 * fl);
      if (!inView(t.x, t.y, R)) continue; if (!t.ok) bakeTorch(t, pal[2]);
      addL(t.x, t.y, R, pal[2], fl, null, t);
    }
    for (const p of G.players) if (p.alive && !p.escaped) {
      if (p.aw) { const pu = .85 + .15 * Math.sin(tm * 9); addL(p.x, p.y, 100 * pu, pal[2], 1 * flash + .2, V.S ? visPoly(p.x, p.y, 100) : null); }
      else if (Maximum.full(p) && !Maximum.hidden(p)) { const pu = .9 + .1 * Math.sin(tm * 7); addL(p.x, p.y, 88 * pu, pal[2], 1, V.S ? visPoly(p.x, p.y, 88) : null); }   // a beacon rivals can see
      else if (!unseen(p) || p === G.players[G.me || 0]) { const r = powerOf(p), R = 46 + r * 5; addL(p.x, p.y, R, pal[2], .5 + r * .05, V.S ? visPoly(p.x, p.y, R) : null); }   // brighter with every rank
    }
    if (G.hunt) for (const e of G.enemies) if (e.my !== undefined && inView(e.x, e.y, 80)) { const r = SPECIES[e.my].rare, w = Math.sin(tm * (Hunter.ready(e) ? 8 : 3.2) + e.my * 1.3); addL(e.x, e.y, 50 + r * 12 + w * 6, pal[r > 1 ? 2 : 1], .55 + w * .12); }   // a wide breathing glow, soft enough that the creature itself stays clear
    for (const q of G.projs) if (inView(q.x, q.y, 50)) { const big = q.kind === 'fire' || q.kind === 'ball' || q.kind === 'bolt' || q.kind === 'cannon' ? 1 : 0; addL(q.x, q.y, big ? 52 : 34, pal[2], .85); }
    for (const f of G.fx) {
      if (f.k === 'boom') addL(f.x, f.y, 62, pal[2], Math.min(1, f.t / .2) * flash);
      else if (f.k === 'bolt') { const u = Math.min(1, f.t / .25); let i = 0; for (const [a, b] of f.tiles) if (i++ % 2 === 0) addL(a * TS + 8, b * TS + 8, 44, pal[2], u * flash); }
      else if (f.k === 'hit') addL(f.x, f.y, 30, pal[2], Math.min(1, f.t / .12) * .9 * flash);
      else if (f.k === 'flame') { let i = 0; for (const [a, b] of f.tiles) if (i++ % 2 === 0) addL(a * TS + 8, b * TS + 8, 34, pal[2], .75); }
      else if (f.k === 'ring') addL(f.x, f.y, 24 + (.35 - f.t) * 150, pal[2], Math.min(1, f.t / .2) * .7 * flash);
      else if (f.k === 'wv') addL(f.x, f.y, 40 + f.r * 26, pal[2], Math.min(1, f.t / .2) * flash);
      else if (f.k === 'dk') addL(f.x, f.y, 96 + 14 * Math.sin(tm * 8), pal[2], Math.min(1, f.t / .4) * .8 * flash);
      else if (f.k === 'splat') addL(f.x, f.y, 54, pal[2], Math.min(1, f.t / .25) * flash);
      else if (f.k === 'drop') addL(f.x, f.y, 26, pal[2], .4);
      else if (f.k === 'el') addL(f.x, f.y, 20 + f.r * 5, pal[2], f.t / f.d * .8 * flash);
      else if (f.k === 'crk') { let i = 0; for (const [a, b] of f.tiles) if (i++ % 2 === 0) addL(a * TS + 8, b * TS + 8, 36, pal[2], Math.min(1, f.t / .3) * .85 * flash); }
      else if (f.k === 'arc') addL((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, 28, pal[2], .7 * flash);
    }
    for (let i = pulses.length - 1; i >= 0; i--) { const p = pulses[i]; if (p.t >= p.life) { pulses.splice(i, 1); continue; } addL(p.x, p.y, p.r * (.6 + .4 * p.t / p.life), pal[2], (1 - p.t / p.life) * .9 * flash); }
    for (const c of G.W.chests) if (c.state === 0 && (!G.seen || G.seen[idx(c.x, c.y)]) && inView(c.x * TS, c.y * TS, 30)) addL(c.x * TS + 8, c.y * TS + 8, 28, pal[2], .38 + .14 * Math.sin(tm * 3 + c.x));
    for (const it of G.items) if (inView(it.x, it.y, 40)) {
      if (it.type === 'stone') addL(it.x, it.y, 38, pal[2], .55 + .3 * Math.sin(tm * 5 + it.x));
      else if (it.type === 'mw' || it.type === 'key' || it.type === 'artifact' || it.type === 'hourglass' || it.type === 'mcrystal') addL(it.x, it.y, 32, pal[2], .6);
      else if (it.type === 'gold' || it.type === 'gem' || it.type === 'pile' || it.type === 'bag') addL(it.x, it.y, 18, pal[2], .3 + .1 * Math.sin(tm * 6 + it.y));
    }
    if (G.rush) { for (const [x, y] of G.rush.banks) if (inView(x * TS, y * TS, 70)) addL(x * TS + 8, y * TS + 8, 52, pal[2], .6); for (const v of G.rush.vaults) if (v.open && inView(v.cx * TS, v.cy * TS, 70)) addL(v.cx * TS + 8, v.cy * TS + 4, v.ready && !v.looted ? 62 : 40, pal[2], v.ready && !v.looted ? .85 : .4); }
    if (G.hunt) { for (const b of G.hunt.binds) if (inView(b.x, b.y, 80)) addL(b.x, b.y, b.t > 0 ? 34 + 30 * (1 - b.t / HUNT.bind) : 64, pal[2], b.t > 0 ? .9 : .9 + b.t); for (const t of G.hunt.throws) { const u = 1 - t.t / HUNT.flight; addL(t.x0 + (t.x - t.x0) * u, t.y0 + (t.y - t.y0) * u - 12, 24, pal[2], .7); } }
    if (G.royale) for (const a of G.royale.altars) if (inView(a.x * TS, a.y * TS, 90)) addL(a.x * TS + 8, a.y * TS + 2, a.lord >= 0 ? (G.royale.total >= 0 ? 96 : 74) + 4 * Math.sin(tm * 4 + a.x) : 34, a.lord >= 0 ? lordCol(a.lord) : pal[1], a.lord >= 0 ? .85 : .4);
    if (G.siege && G.siege.act === 3 && G.siege.show < SIEGE.show) { const [x, y] = G.siege.breach, s = G.siege.show; addL(x * TS + 8, y * TS - 6, s < SIEGE.burst ? 60 + 22 * s + 8 * Math.sin(tm * 8) : 230 - 40 * (s - SIEGE.burst), pal[2], .95); }
    if (G.brk) for (const c of G.brk.cells) if (inView(c.x * TS, c.y * TS, 70)) addL(c.x * TS + 8, c.y * TS + 6, c.who < 0 ? 30 : 46, pal[2], .25 + (G.brk.lock ? .3 * Math.abs(Math.sin(tm * 6 + c.x)) : .2));
    if (G.jail) { for (const c of G.jail.cells) if (inView(c.x * TS, c.y * TS, 70)) addL((c.x + c.w / 2) * TS, c.y * TS + 6, (c.w > 1 ? 58 : 42) * (c.open ? .7 : 1), pal[2], c.open ? .25 : .5 + .12 * Math.sin(tm * 3 + c.x)); for (const m of G.jail.men) if (m.st === 2 && inView(m.x, m.y, 50)) addL(m.x, m.y, 34, pal[2], .55 + .2 * Math.sin(tm * 6)); if (G.jail.exit) addL(G.jail.exit.x * TS + 8, G.jail.exit.y * TS + 8, 70 + 6 * Math.sin(tm * 6), pal[2], .95); }
    if (G.seals) for (const q of G.seals.pillars) if (inView(q.x * TS, q.y * TS, 60)) addL(q.x * TS + 8, q.y * TS + 4, q.on ? 60 : 40, pal[2], q.on ? .9 : G.seals.act > 1 ? .55 + .2 * Math.sin(tm * 5) : .3);
    if (G.seals && G.seals.exit) addL(G.seals.exit.x * TS + 8, G.seals.exit.y * TS + 8, 70 + 6 * Math.sin(tm * 6), pal[2], .95);
    for (const e of G.enemies) {
      if (e.portal && inView(e.x, e.y, 70)) { addL(e.x, e.y, 54 + 5 * Math.sin(tm * 4), pal[2], .8); if (rnd() < .5 * st.P * 2) { const a = tm * 5 + rnd() * 6.28, r = rr(6, 14); emit(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, -Math.sin(a) * 12, Math.cos(a) * 12, rr(.4, .8), { c: 2 }); } }
      else if ((e.guardian || e.boss) && inView(e.x, e.y, 90)) addL(e.x, e.y, 72 + (e.move ? 14 : 0), pal[2], (e.move ? .95 : .55) * (e.move ? flash : 1));
    }
    for (const tr of G.W.traps) if ((tr.type === 'spike' || tr.type === 'vent') && (tr.s === 'warning' || tr.s === 'active') && inView(tr.x * TS, tr.y * TS, 40)) addL(tr.x * TS + 8, tr.y * TS + 8, tr.s === 'active' ? 38 : 22 + 14 * Math.min(1, (tm * 3) % 1), pal[2], tr.s === 'active' ? .8 : .5);
    for (const s of G.W.spawners) if ((s.state === 'warning' || s.state === 'spawning') && inView(s.x * TS, s.y * TS, 40)) addL(s.x * TS + 8, s.y * TS + 8, 36, pal[2], .5 + .3 * Math.sin(tm * 10));
  }
  function polyPath(c, pts, k) { c.beginPath(); c.moveTo(pts[0] * k, pts[1] * k); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i] * k, pts[i + 1] * k); c.closePath(); }
  function light(c, V, cam) {
    const G = st.g, A = Math.min(.5, V.L * .5), [r, g, b] = rgb(G.pal[0]);
    const big = MW * TS > WW || MH * TS > WH, ox = big ? cam.x : 0, oy = big ? cam.y : 0;   // the light map only ever covers what the screen shows
    dc.setTransform(1, 0, 0, 1, 0, 0); gc.setTransform(1, 0, 0, 1, 0, 0);
    dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, dark.width, dark.height); dc.fillStyle = `rgba(${r},${g},${b},${A})`; dc.fillRect(0, 0, dark.width, dark.height); dc.setTransform(1, 0, 0, 1, -ox * SC, -oy * SC);
    dc.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < nL; i++) { const L = lights[i]; if (L.lamp) { const r = L.r * TP / TR; dc.globalAlpha = Math.max(0, Math.min(1, L.a)); dc.drawImage(L.lamp.dark, (L.x - r) * SC, (L.y - r) * SC, r * 2 * SC, r * 2 * SC); continue; } if (L.poly) { dc.save(); polyPath(dc, L.poly, SC); dc.clip(); } dc.globalAlpha = Math.max(0, Math.min(1, L.a)); dc.drawImage(mask, (L.x - L.r) * SC, (L.y - L.r) * SC, L.r * 2 * SC, L.r * 2 * SC); if (L.poly) dc.restore(); }
    dc.globalAlpha = 1;
    gc.globalCompositeOperation = 'source-over'; gc.clearRect(0, 0, glow.width, glow.height); gc.setTransform(1, 0, 0, 1, -ox * SC, -oy * SC); gc.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nL; i++) { const L = lights[i]; gc.globalAlpha = Math.max(0, Math.min(1, L.a * .5 * Math.min(1, V.L * 1.6))); if (L.lamp) { const r = L.r * TP / TR; gc.drawImage(L.lamp.glow, (L.x - r) * SC, (L.y - r) * SC, r * 2 * SC, r * 2 * SC); continue; } if (L.poly) { gc.save(); polyPath(gc, L.poly, SC); gc.clip(); } gc.drawImage(tint(L.col), (L.x - L.r) * SC, (L.y - L.r) * SC, L.r * 2 * SC, L.r * 2 * SC); if (L.poly) gc.restore(); }
    gc.globalAlpha = 1;
    c.imageSmoothingEnabled = true; c.drawImage(dark, 0, 0, dark.width, dark.height, ox, oy, WW, WH);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = .6; c.drawImage(glow, 0, 0, glow.width, glow.height, ox, oy, WW, WH);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
  }
  function parts(c, dt) {
    const pal = st.g.pal, tm = performance.now() / 1000; live = 0;
    for (const p of pool) if (p.on) {
      p.t += dt; if (p.t >= p.life) { p.on = 0; continue; } live++;
      p.vy += p.g * dt; if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt + (p.wob ? Math.sin(tm * 3 + p.ph) * p.wob * dt : 0); p.y += p.vy * dt;
      const u = p.t / p.life; if (p.blink && (Math.floor(tm * 10 + p.ph * 3) % 2) && u > .2) continue;
      c.fillStyle = u > .75 ? pal[1] : pal[p.c]; c.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
  }

  // ---------- one call per frame, from inside the camera transform ----------
  let lastT = 0;
  function draw(c, cam) {
    if (!on()) { if (st.ready) st.ready = false; return; }
    const t0 = performance.now();
    try {
      const G_ = G; if (st.g !== G_) { st.g = G_; st.ready = false; }
      if (!st.ready) { st.ready = true; setupTorches(G_); prev = { items: new Map(), enemies: new Set(), hp: [], chests: [], t: null }; pulses.length = 0; SEEN.clear(); for (const p of pool) p.on = 0; lastT = t0; st.cost = 0; st.over = 0; st.late = 0; }   // a device that had to step down stays there for the next match
      const dt = Math.min(.05, Math.max(0, (t0 - lastT) / 1000)); lastT = t0; const paused = U.screen === 'pause';
      const V = lvl(); st.P = V.P; st.F = V.F; st.L = V.L;
      if (!paused) { for (const p of pulses) p.t += dt; watch(t0, dt); for (const q of G_.projs) trail(q, dt, t0); for (const p of G_.players) if (p.aw && p.alive) { if (rnd() < .9 * V.P * 2.5) emit(p.x + rr(-6, 6), p.y + rr(-4, 8), rr(-6, 6), rr(-26, -10), rr(.5, 1), { c: rnd() < .5 ? 2 : 1, blink: 1 }); } ambient(dt, cam); if (G_.hunt) mystics(dt, cam, t0); }
      if (V.L > 0) { gather(t0, cam, V); light(c, V, cam); }
      if (V.P > 0 || live) parts(c, paused ? 0 : dt);
    } catch (e) { st.errors++; if (st.errors === 1) console.warn('FX', e.message); }
    // keep the cost in check: more than 3 ms a frame for a while means the device is struggling; so does a picture that falls behind
    // on a device where this layer is not nearly free (a fast PC on a 30 Hz television is slow for another reason)
    const cost = performance.now() - t0; st.cost += (cost - st.cost) * .05;
    if (st.cost > 3 && st.tier < 3) { if (++st.over > 90) { st.tier++; st.over = 0; st.cost = 0; } } else st.over = Math.max(0, st.over - 1);
    if (ASCV.avg > Math.max(.0215, DISP.fps ? 1.25 / DISP.fps : 0) && st.cost > 1.2 && st.tier < 3) { if (++st.late > 60) { st.tier++; st.late = 0; } } else st.late = Math.max(0, st.late - 2);
  }
  const apply = name => { const p = PRESETS[name]; if (!p) return; Object.assign(DISP, p, { look: name }); st.tier = 0; save(); };
  const custom = (k, v) => { DISP[k] = v; DISP.look = 'custom'; st.tier = 0; save(); };
  return { draw, apply, custom, PRESETS, state: st, tdirty, enabled: on };
})();
