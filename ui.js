'use strict';
// ===== Rendering, HUD, menus and main loop =====
const cv = document.getElementById('c');
let ctx = cv.getContext('2d', { alpha: false });   // nothing shows through the picture, so the device need not blend it
cv.width = VW; cv.height = VH;
const DISP = Object.assign({ scale: 'fit', crt: 0, fps: 0, touch: 'auto', hand: 'right', bsize: 1, skin: 'universal', alock: 1, dnum: 1 }, (() => { try { return JSON.parse(localStorage.getItem('mm_display') || '{}'); } catch (e) { return {}; } })());
const crtEl = document.createElement('div'); crtEl.style.cssText = 'position:fixed;pointer-events:none;display:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,0) 0,rgba(0,0,0,0) 2px,rgba(0,0,0,.28) 3px,rgba(0,0,0,.28) 3px);box-shadow:inset 0 0 90px rgba(0,0,0,.55)'; document.body.appendChild(crtEl);
function fit() {
  { const s = document.getElementById('safe'), m = (DISP.safe || 0) + '%'; if (s && s.dataset.m !== m) { s.dataset.m = m; s.style.margin = DISP.safe ? DISP.safe / 2 + '%' : ''; } }
  if (window.Modern) Modern.place();
  if (window.Skin && Skin.place()) { crtFit(); return; }
  const safe = document.getElementById('safe'), sw = (safe && safe.clientWidth) || innerWidth, sh = (safe && safe.clientHeight) || innerHeight;
  const on = document.body.classList.contains('touch') && !(window.Modern && Modern.on), pw = on ? Math.round(clamp(sw * .13, 118, 200)) : 0, prw = on ? Math.round(clamp(Math.min(sw * .24, sh * .5), 150, 300)) : 0, iw = sw - pw - prw;   // the action side is the wider one
  document.documentElement.style.setProperty('--pw', pw + 'px');
  document.documentElement.style.setProperty('--prw', prw + 'px');
  document.documentElement.style.setProperty('--ph', sh + 'px');
  document.documentElement.style.setProperty('--bs', ([.85, 1, 1.15][DISP.bsize] ?? 1) * clamp(Math.min(prw / 170, sh / 400), .85, 1.4));
  document.body.classList.toggle('lefty', DISP.hand === 'left');
  let w, h; const ax = iw / SW, ay = sh / VH;
  if (typeof View !== 'undefined' ? View.mode() === 'stretch' : DISP.scale === 'stretch') { w = iw; h = sh; }
  else { let s = Math.min(ax, ay); if (DISP.scale === 'integer' && s >= 1) s = Math.floor(s); w = Math.floor(SW * s); h = Math.floor(VH * s); }
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.style.marginLeft = (DISP.hand === 'left' ? prw - pw : 0) + 'px'; cv.style.marginRight = (DISP.hand === 'left' ? 0 : prw - pw) + 'px';   // centred between the panels
  crtFit();
}
function crtFit() {
  const r = cv.getBoundingClientRect(); crtEl.style.display = DISP.crt ? 'block' : 'none'; crtEl.style.left = r.left + 'px'; crtEl.style.top = r.top + 'px'; crtEl.style.width = r.width + 'px'; crtEl.style.height = r.height + 'px';
}
function saveDisp() { try { localStorage.setItem('mm_display', JSON.stringify(DISP)); } catch (e) { } fit(); }
function isFS() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function toggleFS() { try { if (isFS()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const el = document.documentElement, r = el.requestFullscreen || el.webkitRequestFullscreen; if (r) r.call(el); } } catch (e) { } setTimeout(fit, 250); }
addEventListener('resize', fit); fit();

// extra sprites
D.fireT = (g, o) => { const f = o.f; g.r(1, 3, 9, 10, 6); g.r(2, 4, 6 + f, 8, 8 - f); g.r(1, 5, 4 + f, 6, 4); g.r(2, 7, 2 + f, 2, 4); g.r(0, 7, 10, 2, 3); };
D.fireW = (g) => { g.r(1, 7, 7, 2, 2); };

let savedZoom = 1; try { const z = localStorage.getItem('mm_zoom'); if (z !== null) savedZoom = clamp(+z | 0, 0, 2); } catch (e) { }
const U = { zoom: savedZoom, zoomMsg: 0, screen: 'title', cur: 0, mode: 0, world: 0, pcolors: true, cls: 0, cos: 0, sel: 0, stage: 0, prev: null, tseed: 12345, menuT: 0, pauseCur: 0 };
let titleLayer = null, titleKey = '';

function T2(str, x, y, ci, scale, pal, align) {
  const w = textW(str, scale || 1);
  if (align === 'c') x = Math.round(x - w / 2); else if (align === 'r') x = x - w;
  const sh = (scale || 1);
  const col = typeof ci === 'string' ? ci : pal[ci];
  ctx.drawImage(textCanvas(str, col, scale || 1), Math.round(x), Math.round(y));
  return w;
}
function rectF(c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function box(x, y, w, h, pal, border) { const b = pal[border === undefined ? 2 : border]; plate(x, y, w, h, b, pal[0]); plate(x + 6, y + 6, w - 12, h - 12, pal[1], pal[0]); }

// ---------- tile rendering ----------
function drawStaticTile(c, t, pal, x, y, exitOpen) {
  const v = (x * 7 + y * 13) % 4, X = x * TS, Y = y * TS, tt = t[y * MW + x];
  const S = (n, o) => Spr.get(n, pal, o);
  switch (tt) {
    case T.WALL: case T.SPAWN: case T.ARROW: c.drawImage(S('wall'), X, Y); break;
    case T.CRACK: c.drawImage(S('crack'), X, Y); break;
    case T.DOOR: c.drawImage(S('door'), X, Y); break;
    case T.PIT: c.drawImage(S('pit'), X, Y); break;
    case T.EXIT: c.drawImage(S('exit', { open: !!exitOpen }), X, Y); break;
    case T.SEAL: c.drawImage(S('gate', { s: 'closed', h: true, f: 0 }), X, Y); break;
    case T.BLOCK: c.drawImage(S('floor', { v }), X, Y); c.drawImage(S('block'), X, Y); break;
    case T.CRATE: c.drawImage(S('floor', { v }), X, Y); c.drawImage(S('crate'), X, Y); break;
    case T.BARREL: c.drawImage(S('floor', { v }), X, Y); c.drawImage(S('barrel'), X, Y); break;
    default: c.drawImage(S('floor', { v }), X, Y);
  }
}
// A long dungeon is drawn in pieces of 16 by 16 tiles, made when they come into view; the ones left longest ago are given back
function chunkLayer() {
  const N = 16, S = N * TS, live = new Map(), old = [], cols = Math.ceil(MW / N), g_ = G;
  const paint = (c, x, y) => { if (!g_.seen || g_.seen[idx(x, y)]) { c.save(); c.translate(-((x / N) | 0) * S, -((y / N) | 0) * S); drawStaticTile(c, g_.t, g_.pal, x, y, g_.exitOpen); c.restore(); } };
  const fill = (e, k) => { e.g.clearRect(0, 0, S, S); const X = k % cols * N, Y = ((k / cols) | 0) * N; for (let y = Y; y < Math.min(MH, Y + N); y++) for (let x = X; x < Math.min(MW, X + N); x++) paint(e.g, x, y); };
  const get = k => { let e = live.get(k); if (e) { live.delete(k); live.set(k, e); return e; } e = old.pop(); if (!e) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; e = { c, g }; } live.set(k, e); fill(e, k); if (live.size > 20) { const f = live.keys().next().value; old.push(live.get(f)); live.delete(f); } return e; };
  G.layer = { width: MW * TS, height: MH * TS, live, draw(c, x0, y0, w, h) { for (let y = Math.max(0, Math.floor(y0 / S)); y * S < Math.min(MH * TS, y0 + h); y++) for (let x = Math.max(0, Math.floor(x0 / S)); x * S < Math.min(MW * TS, x0 + w); x++) c.drawImage(get(y * cols + x).c, x * S, y * S); } };
  G.redrawTile = (x, y) => { const e = live.get(((y / N) | 0) * cols + ((x / N) | 0)); if (e) paint(e.g, x, y); };
  G.redrawAll = () => { for (const [k, e] of live) fill(e, k); };
}
function initLayer() {
  if (G.adv) return chunkLayer();
  const l = document.createElement('canvas'); l.width = MW * TS; l.height = MH * TS; const lc = l.getContext('2d'); lc.imageSmoothingEnabled = false;
  G.layer = l; G.lctx = lc;
  G.redrawTile = (x, y) => { G.layerV = (G.layerV | 0) + 1; if (!G.seen || G.seen[idx(x, y)]) drawStaticTile(lc, G.t, G.pal, x, y, G.exitOpen); };   // in an adventure only what the party has seen is ever drawn
  G.redrawAll = () => { G.layerV = (G.layerV | 0) + 1; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (!G.seen || G.seen[idx(x, y)]) drawStaticTile(lc, G.t, G.pal, x, y, G.exitOpen); };
  G.redrawAll();
}
function previewLayer(worldIdx, seed) {
  const key = worldIdx + ':' + seed; if (titleKey === key) return titleLayer;
  setDims(AW, AH); const W = genWorld(seed), l = document.createElement('canvas'); l.width = VW; l.height = AH * TS; const lc = l.getContext('2d');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) drawStaticTile(lc, W.t, WORLDS[worldIdx].pal, x, y, false);
  titleKey = key; titleLayer = l; return l;
}

// ---------- camera (zoom + follow) ----------
const ZOOMS = [1, 2, 3];
// the warriors held by people at this screen (the camera can keep them all in view)
const herePlayers = () => G.players.filter((p, i) => p.alive && !p.escaped && !p.ai && (i === (G.me || 0) || p.seat > 0));
function camUpdate() {
  const how = DISP.cam || 'auto', here = how === 'shared' || how === 'auto' ? herePlayers() : [];
  const together = here.length > 1 && !G.online;
  let z = how === 'full' ? 1 : how === 'follow' ? ZOOMS[U.zoom || 1] : ZOOMS[U.zoom], mid = null;
  if (together) {   // as close as the zoom asks, pulled back as far as it takes to show everybody
    const xs = here.map(p => p.x), ys = here.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cap = how === 'shared' ? ZOOMS[U.zoom || 1] : z;
    z = clamp(Math.floor(Math.min(SW / (x1 - x0 + 160), FH / (y1 - y0 + 160)) * 4) / 4, 1, cap); mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  }
  if (z === 1 && MW === AW && MH === AH) { G.cx = 0; G.cy = 0; G.cz = 1; return 1; }
  const vw = Math.min(SW / z, MW * TS), vh = Math.min(FH / z, MH * TS), p = mid || G.players[G.follow !== undefined ? G.follow : G.me || 0];
  const tX = clamp(p.x - vw / 2, 0, MW * TS - vw), tY = clamp(p.y - vh / 2, 0, MH * TS - vh);
  if (G.cz !== z || G.cx === undefined) { G.cx = tX; G.cy = tY; G.cz = z; } else { const k = 1 - Math.pow(.8, rdtR * 60); G.cx += (tX - G.cx) * k; G.cy += (tY - G.cy) * k; }
  return z;
}
// edge arrows for things that are off-screen when zoomed in: drops, rivals, guardians, keys
function drawArrows(z, cx, cy, vx0 = 0, vy0 = OY, vw = VW, vh = AH * TS) {
  const pal = G.pal, fl = Math.floor(G.time * 6) % 2, targets = [];
  for (const d of G.drops) targets.push([d.tx * TS + 8, d.ty * TS + 8, pal[2], fl]);
  const me = G.players[G.follow !== undefined ? G.follow : G.me || 0];
  if (G.adv) for (const [x, y] of Adventure.marks()) targets.push([x * TS + 8, y * TS + 8, pal[2], fl]);
  for (const p of G.players) if (p !== me && p.alive && !p.escaped && !(G.teams && !allied(p, me) && !p.relic) && !(G.seals && p.key === 'mystic' && !G.coop)) targets.push([p.x, p.y, G.pcolors ? colOf(p) : pal[1], 0]);
  if (G.hunt) for (const q of Hunter.marks()) targets.push([q[0], q[1], pal[2], fl]);
  if (G.rush) for (const q of Vaults.marks(me)) targets.push([q[0], q[1], pal[2], fl]);
  if (G.siege) for (const q of Siege.marks()) targets.push([q[0] * TS + 8, q[1] * TS + 8, pal[2], fl]);
  if (G.jail) for (const q of Jail.marks(me)) targets.push([q[0], q[1], pal[2], fl]);
  if (G.brk) for (const q of Breakout.marks(me)) targets.push([q[0], q[1], pal[2], fl]);
  if (G.lms) for (const q of Stand.marks(me)) targets.push([q[0], q[1], q[2], fl]);
  if (G.seals) for (const q of Seals.marks(me)) targets.push([q[0], q[1], pal[2], fl]);
  for (const e of G.enemies) if ((e.guardian || e.quarry || e.portal && !e.altar) && !G.adv && !G.seals) targets.push([e.x, e.y, pal[2], fl]);
  if (G.royale) for (const q of Royale.marks(me)) targets.push([q[0], q[1], q[2], fl]);
  if (G.stage && G.stage.type === 'king') targets.push([G.kingAt[0] * TS + 8, G.kingAt[1] * TS + 8, pal[2], 1]);
  if (!G.adv) for (const it of G.items) if (it.type === 'key' || it.type === 'stone' || it.type === 'artifact') targets.push([it.x, it.y, pal[2], fl]);
  if (me.cl.compass) { let bc = null, bd = 1e9; for (const ch of G.W.chests) if (ch.state === 0) { const d = Math.hypot(ch.x * TS + 8 - me.x, ch.y * TS + 8 - me.y); if (d < bd) { bd = d; bc = ch; } } if (bc) targets.push([bc.x * TS + 8, bc.y * TS + 8, pal[1], 1]); }
  const m = 10;
  for (const [wx, wy, col, blink] of targets) {
    const sx = vx0 + (wx - cx) * z, sy = vy0 + (wy - cy) * z;
    if (sx >= vx0 && sx < vx0 + vw && sy >= vy0 && sy < vy0 + vh) continue;
    const ccx = vx0 + vw / 2, ccy = vy0 + vh / 2, dx = sx - ccx, dy = sy - ccy;
    const k = Math.min((vw / 2 - m) / Math.abs(dx || 1e-6), (vh / 2 - m) / Math.abs(dy || 1e-6));
    const ax = Math.round(ccx + dx * k), ay = Math.round(ccy + dy * k);
    rectF(pal[0], ax - 6, ay - 6, 13, 13); rectF(col, ax - 5, ay - 5, 11, 11); rectF(pal[0], ax - 3, ay - 3, 7, 7); rectF(blink ? pal[2] : col, ax - 2, ay - 2, 5, 5);
    if (Math.abs(dx) > Math.abs(dy)) { const s = Math.sign(dx); rectF(col, ax + s * 8 - (s < 0 ? 2 : 0), ay - 3, 3, 7); rectF(col, ax + s * 11 - (s < 0 ? 2 : 0), ay - 1, 2, 3); }
    else { const s = Math.sign(dy); rectF(col, ax - 3, ay + s * 8 - (s < 0 ? 2 : 0), 7, 3); rectF(col, ax - 1, ay + s * 11 - (s < 0 ? 2 : 0), 3, 2); }
  }
}

// ---------- in-game drawing ----------
function wpIcon(c, w) { return Spr.get('wicon', G.pal, { w }); }
function itemSprite(it) {
  const pal = G.pal, t = it.type;
  if (t === 'stone') return Spr.get('mstone', pal, { f: Math.floor(G.time * 7) % 4 });
  if (t.startsWith('w:')) return Spr.get('wicon', pal, { w: t.slice(2) });
  if (G.runes && t === 'power') return Spr.get('prune', pal, { f: Math.floor(G.time * 3) % 2 });
  if (t === 'power' || t === 'range') return Spr.get('rune', pal, { k: t });
  if (t === 'shieldrune' || t === 'divine') return Spr.get('rune', pal, { k: 'shield' });
  if (t === 'quest') return Adventure.sprite(it);
  if (t === 'key') return Spr.get('key', pal, { k: it.k }); if (t === 'hourglass') return Spr.get('hourglass', pal, { v: it.v || 20 });
  if (t === 'artifact') return Spr.get('relic', pal);
  if (t === 'cursed') return Spr.get('gem', pal);
  return Spr.get(t, pal);
}
function drawItem(it) { const pal = G.pal, c = ctx; const bob = Math.round(Math.sin(G.time * 5 + it.bob) * 1); const sp = itemSprite(it); c.drawImage(sp, Math.round(it.x - 8), Math.round(it.y - 8 + bob)); if (it.type.startsWith('w:') && EQUIP[it.type.slice(2)].rare) { const q = Math.floor(G.time * 6) % 2 ? pal[2] : pal[1], X = Math.round(it.x), Y = Math.round(it.y + bob); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { rectF(q, X + sx * 10 - (sx > 0 ? 4 : 0), Y + sy * 10, 5, 2); rectF(q, X + sx * 10, Y + sy * 10 - (sy > 0 ? 3 : 0), 2, 5); } } if (it.type.startsWith('w:')) rectF(pal[1], Math.round(it.x - 5), Math.round(it.y + 6), 10, 1); }
function drawFixtures(see) {
  const pal = G.pal, c = ctx, fl = Math.floor(G.time * 8) % 2, S = (n, o) => Spr.get(n, pal, o);
  // torches & dynamic wall objects
  for (const t of G.W.torches) if (see(t.x, t.y) && G.t[idx(t.x, t.y)] === T.WALL) c.drawImage(S('torch', { f: Math.floor(G.time * 6 + t.ph) % 3 }), t.x * TS, t.y * TS);
  for (const s of G.W.spawners) { const st = s.sealed ? 'sealed' : s.state === 'warning' ? 'warning' : s.state === 'spawning' ? 'spawning' : 'dormant'; c.drawImage(S('spawn', { s: st, f: fl, k: s.style }), s.x * TS, s.y * TS); }
  for (const tr of G.W.traps) {
    if (!see(tr.x, tr.y)) continue; const X = tr.x * TS, Y = tr.y * TS, v = (tr.x * 7 + tr.y * 13) % 4;
    if (tr.type === 'spike') c.drawImage(S('spike', { v, s: tr.s === 'recover' ? 'dormant' : tr.s, f: fl }), X, Y);
    else if (tr.type === 'vent') c.drawImage(S('vent', { v, s: tr.s === 'recover' ? 'dormant' : tr.s, f: fl }), X, Y);
    else if (tr.type === 'arrow') c.drawImage(S('arrowt', { d: tr.dir, s: tr.s, f: fl }), X, Y);
    else if (tr.type === 'fall') { if (tr.s !== 'gone') c.drawImage(S('fall', { v, s: tr.s }), X + (tr.s === 'cracking' && !Realms.still() ? Math.floor(G.time * 30) % 2 : 0), Y); else if (tr.t < HOLE_END) c.drawImage(tr.t < HOLE_END / 2 ? S('fall', { v, s: 'cracking' }) : S('pit', { c: 1 }), X, Y); }   // it closes from the edges, and is a crack once more
    else if (tr.type === 'gate') { const h = !(solidT(tr.x - 1, tr.y) && solidT(tr.x + 1, tr.y)); c.drawImage(S('gate', { s: G.t[idx(tr.x, tr.y)] === T.GATEC ? 'closed' : tr.s === 'warning' ? 'warning' : 'open', h, f: fl }), X, Y); }
  }
  for (const ch of G.W.chests) if (see(ch.x, ch.y)) if (ch.kind === 'ancient') Royale.drawChest(ch); else c.drawImage(S('chest', { s: ch.state === 0 ? 0 : 2 }), ch.x * TS, ch.y * TS);
}
// The floor on two sheets. The first is the maze with its torches, doors, traps and chests, the second the treasure that lies still.
// Both are renewed twenty times a second (they only flicker and bob), and at once when a trap, a wall or a treasure changes;
// whatever is moving is drawn on every frame as before. A long dungeon is drawn in pieces already and does without.
const FLOOR = { floor: null, f: null, loot: null, l: null, g: null, sig: 0, t: 0, n: 0, k: [], x: [], y: [], at: [], live: 0,
  items(cx, cy, w, h, big) { if (big) ctx.drawImage(FLOOR.loot, cx, cy, w, h, cx, cy, w, h); else ctx.drawImage(FLOOR.loot, 0, 0); if (FLOOR.live) for (let i = 0; i < G.items.length; i++) if (FLOOR.x[i] !== G.items[i].x || FLOOR.y[i] !== G.items[i].y) drawItem(G.items[i]); } };
function floorSheets() {
  if (G.adv || G.seen || G.layer.draw) return null; const F = FLOOR, L = G.items, now = performance.now(), one = c => c.charCodeAt(0) + c.length * 7;
  if (!F.floor) { F.floor = document.createElement('canvas'); F.loot = document.createElement('canvas'); F.f = F.floor.getContext('2d', { alpha: false }); F.l = F.loot.getContext('2d'); }
  let sig = (G.layerV | 0) * 31 + L.length; for (const q of G.W.traps) sig = Math.imul(sig, 31) + one(q.s) | 0; for (const q of G.W.spawners) sig = Math.imul(sig, 31) + one(q.state) + (q.sealed ? 1 : 0) | 0; for (const q of G.W.chests) sig = Math.imul(sig, 31) + q.state | 0;
  const known = F.g === G; let moved = !known || F.sig !== sig; for (let i = 0; i < L.length && !moved; i++) if (F.k[i] !== L[i].type || F.x[i] === F.x[i] && (F.x[i] !== L[i].x || F.y[i] !== L[i].y)) moved = true;
  F.n++; if (!moved && now >= F.t && now - F.t < 47) return F; if (!moved && F.n < 3) return F;   // a slow device gets at least two frames out of each
  F.g = G; F.t = now; F.n = 0; F.live = 0; const w = G.layer.width, h = G.layer.height;
  for (const [c, x] of [[F.floor, F.f], [F.loot, F.l]]) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else if (c === F.loot) x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = false; }
  const screen = ctx; try {
    ctx = F.f; ctx.drawImage(G.layer, 0, 0); drawFixtures(() => true); ctx = F.l;
    for (let i = 0; i < L.length; i++) { const it = L[i], still = !known || F.sig !== sig || F.k[i] !== it.type || F.at[i] === it.x + it.y * 4096; F.k[i] = it.type; F.at[i] = it.x + it.y * 4096; if (still) { F.x[i] = it.x; F.y[i] = it.y; drawItem(it); } else { F.x[i] = F.y[i] = NaN; F.live++; } }   // on the move: drawn live until it rests
  } finally { ctx = screen; }
  F.sig = sig; return F;
}
// the maze and everything in it, seen through a window on the screen (vx, vy, pw, ph) from the camera corner (cx0, cy0)
function drawField(z, cx0, cy0, vx, vy, pw, ph) {
  const pal = G.pal, fl = Math.floor(G.time * 8) % 2, c = ctx;
  c.save(); c.beginPath(); c.rect(vx, vy, pw, ph); c.clip(); c.translate(vx, vy); c.scale(z, z); c.translate(-cx0, -cy0);
  if (G.shake > 0 && DISP.shake !== 0) { const k = 4 * (DISP.shake === undefined ? 1 : DISP.shake) + (G.shake > .2 && DISP.shake !== .5 ? 2 : 0); c.translate(Math.round((Math.random() - .5) * k), Math.round((Math.random() - .5) * k)); }
  const vw = pw / z, vh = ph / z, big = pw !== VW || G.layer.width > VW || G.layer.height > AH * TS, see = (x, y) => !big || (x * TS > cx0 - 24 && y * TS > cy0 - 24 && x * TS < cx0 + vw + 8 && y * TS < cy0 + vh + 8 && (!G.seen || G.seen[idx(x, y)]));
  const F = floorSheets(), under = F ? F.floor : G.layer;
  if (G.layer.draw) G.layer.draw(c, cx0, cy0, vw, vh); else if (big) c.drawImage(under, cx0, cy0, vw, vh, cx0, cy0, vw, vh); else c.drawImage(under, 0, 0);
  const S = (n, o) => Spr.get(n, pal, o);
  if (!F) drawFixtures(see);
  // drop markers
  for (const d of G.drops) {
    const X = d.tx * TS, Y = d.ty * TS;
    if (d.ph === 0) c.drawImage(S('dropmark', { f: Math.floor(G.time * (d.t < 1 ? 14 : 6)) % 2 }), X, Y);
    else { const first = d.content ? d.content[0] : 'chest'; const spr = d.kind === 'royal' ? S('chest', { s: 0 }) : itemSprite({ type: first.startsWith('key:') ? 'key' : first, k: first.startsWith('key:') ? first.slice(4) : null }); c.drawImage(spr, X, Y - Math.round(d.t / .6 * 56)); }
  }
  drawCombatGround();
  drawStageGround();
  drawModeGround();
  if (G.adv) Adventure.drawGround(see);
  if (F) F.items(cx0, cy0, vw, vh, big); else for (const it of G.items) if (see(Math.floor(it.x / TS), Math.floor(it.y / TS))) drawItem(it);
  for (const f of G.fires) { if (f.delay > 0) { if (fl) c.drawImage(S('fireW'), f.tx * TS, f.ty * TS); } else c.drawImage(S('fireT', { f: Math.floor(G.time * 10 + f.tx) % 2 }), f.tx * TS, f.ty * TS); }
  for (const o of G.orbs) {
    c.drawImage(S('wicon', { w: 'orb' }), o.tx * TS, o.ty * TS);
    if (o.t < .6 && fl) { for (let d = 0; d < 4; d++) for (let i = 1; i <= o.len; i++) { const x = o.tx + DX[d] * i, y = o.ty + DY[d] * i; if (solidT(x, y)) break; rectF(pal[1], x * TS + 6, y * TS + 6, 4, 4); } }
  }
  if (G.stage) drawFallen();
  // entities sorted by y
  const ents = [];
  for (const e of G.enemies) if (see(tx(e), ty(e))) ents.push(e); for (const p of G.players) if (p.alive && !p.escaped) ents.push(p);
  if (G.rush) G.rush.vaults.forEach((v, i) => { if (v.open) ents.push({ hoard: i + 1, y: v.cy * TS + 8 }); });
  if (G.brk) G.brk.cells.forEach((q, i) => ents.push({ brig: i + 1, y: q.y * TS + 8 }));
  if (G.jail) { G.jail.cells.forEach((q, i) => ents.push({ cell: i + 1, y: q.y * TS + 8 })); G.jail.men.forEach(m => { if (m.st === 1 || m.st === 2) ents.push({ man: m, y: m.y - .1 }); }); }
  if (G.royale) G.royale.altars.forEach((q, i) => { if (q.lord < 0) ents.push({ slab: i + 1, y: q.y * TS + 8 }); });
  if (G.seals) G.seals.pillars.forEach((q, i) => ents.push({ pillar: i + 1, y: q.y * TS - 9 })); for (const m of G.minions) ents.push(m); ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.slab ? Royale.drawDormant(G.royale.altars[e.slab - 1]) : e.hoard ? Vaults.chest_(e.hoard - 1) : e.pillar ? Seals.pillar(e.pillar - 1) : e.brig ? Breakout.cage(e.brig - 1) : e.cell ? Jail.cage(e.cell - 1) : e.man ? Jail.captive(e.man) : e.isPlayer ? drawPlayer(e) : e.minion ? drawMinion(e) : drawEnemy(e);
  { const f = G.players[G.follow !== undefined ? G.follow : G.me || 0]; if (f && f.rg) Rare.reveal(f, see); }
  // projectiles
  for (const q of G.projs) drawProj(q);
  // auto lock-on: brackets around the foe your next blow goes to; a pinned one gets a mark overhead as well
  { const me = G.players[G.follow !== undefined ? G.follow : G.me || 0], L = me && !me.ai && me.alive && lockOf(me), e = L && lockOn(me) && G.time < L.v && standing(L.tg) ? L.tg : null;
    if (e) {
      const hot = me.aimLock || L.pin === e, still = Realms.still(), r = (e.hw || 5) + 5 + (still || hot ? 0 : fl) + (e.sz >= 2 || e.boss || e.guardian ? 3 : 0), X = Math.round(e.x), Y = Math.round(e.y) - 1, n = hot ? 6 : 4;
      for (const pass of [0, 1]) for (const a of [-1, 1]) for (const b of [-1, 1]) { const g = pass ? 0 : 1, col = pass ? pal[2] : pal[0], cx = X + a * r, cy = Y + b * r; rectF(col, (a > 0 ? cx - n + 1 : cx) - g, cy - (b > 0 ? 1 : 0) - g, n + g * 2, 2 + g * 2); rectF(col, cx - (a > 0 ? 1 : 0) - g, (b > 0 ? cy - n + 1 : cy) - g, 2 + g * 2, n + g * 2); }
      if (L.pin === e) for (let k = 0; k < 4; k++) { rectF(pal[0], X - 4 + k, Y - r - 9 + k, 9 - k * 2, 2); rectF(pal[2], X - 3 + k, Y - r - 9 + k, 7 - k * 2, 1); }
    } }
  for (const f of G.fx) if (f.k === 'mirage') Hunter.mirage(f); else drawFx(f); if (G.hunt) Hunter.air();
  if (typeof Guide !== 'undefined' && !G.over) Guide.point(); if (G.siege) Siege.dark(cx0, cy0, vw, vh); if (typeof FX !== 'undefined') FX.draw(c, { x: cx0, y: cy0, w: vw, h: vh }); if (G.siege) Siege.air(cx0, cy0, vw, vh); if (G.royale) Royale.air(cx0, cy0, vw, vh);
  c.restore();
  if (z > 1 || big) drawArrows(z, cx0, cy0, vx, vy, pw, ph);
}
// under the mode's own bar, and at the foot of the map while your warrior is up near the top
function drawGuide(w) { if (G.over || G.adv) return; const p = G.players[G.follow !== undefined ? G.follow : G.me || 0], top = p && p.alive && (p.y - (G.cy || 0)) * (G.cz || 1) < 74 && !splitOn(); Guide.hud(top ? OY + FH - 26 : HUDH + 21, w); }
// The bars, scores and hints are hundreds of letters and icons that change a few times a second: they are drawn on a sheet of their
// own twenty times a second, and the sheet is laid over the maze in one go (they were two fifths of all the drawing on a tablet).
const PANEL = { c: null, x: null, t: 0, n: 0, key: '', g: null };
function drawPanels() {
  const now = performance.now(), key = VH + ',' + HUDH + ',' + U.screen + ',' + G.me + ',' + G.follow + ',' + G.over; if (!PANEL.c) { PANEL.c = document.createElement('canvas'); PANEL.x = PANEL.c.getContext('2d'); }
  if (PANEL.g !== G || PANEL.key !== key || now < PANEL.t || now - PANEL.t > 47 && PANEL.n > 1) {
    PANEL.g = G; PANEL.key = key; PANEL.t = now; PANEL.n = 0; if (PANEL.c.width !== VW || PANEL.c.height !== VH) { PANEL.c.width = VW; PANEL.c.height = VH; } else PANEL.x.clearRect(0, 0, VW, VH); PANEL.x.imageSmoothingEnabled = false;
    const screen = ctx; ctx = PANEL.x; try { drawHUD(); if (!hudTab()) { drawModeHUD(); drawGuide(740); drawBossBar(); } } finally { ctx = screen; }
  }
  PANEL.n++; ctx.drawImage(PANEL.c, Math.round((SW - VW) / 2), 0);
}
function drawGame() {
  if (splitOn()) return drawSplit();
  const pal = G.pal; rectF('#000', 0, 0, SW, VH);
  const z = camUpdate(), vw = Math.min(SW, MW * TS * z), vh = Math.min(FH, MH * TS * z), vx = Math.round((SW - vw) / 2), vy = OY + Math.round((FH - vh) / 2);
  drawField(z, Math.round(G.cx), Math.round(G.cy), vx, vy, vw, vh);
  if (typeof View !== 'undefined' && (vw < SW || vh < FH)) View.surround(vx, vy, vw, vh);
  if (typeof View !== 'undefined') View.bars();
  drawPanels();
  // what follows is laid out 768 wide, in the middle of the screen
  ctx.save(); ctx.translate(Math.round((SW - VW) / 2), 0);
  if (G.lab) drawLab();
  if (U.zoomMsg > 0) { U.zoomMsg -= 1 / 60; T2(['ARENA VIEW', 'TACTICAL VIEW', 'ADVENTURE VIEW'][U.zoom], 8, OY + FH - 14, 2, 1, pal); }
  // the alert drops to the lower part of the map when your warrior is up near the top
  if (G.banner && !hudTab()) { const b = G.banner, w = textW(b.text, 2) + 24, x = Math.round((VW - w) / 2), pl = G.players[G.follow !== undefined ? G.follow : (G.me || 0)], y = pl && pl.alive && (pl.y - (G.cy || 0)) * (G.cz || 1) < 120 ? OY + FH - 96 : OY + 28; box(x, y, w, 28, pal, Math.floor(G.time * 10) % 2 ? 2 : 1); T2(b.text, VW / 2, y + 7, 2, 2, pal, 'c'); }
  ctx.restore();
}
function playerPal(p) { return G.pcolors ? [G.pal[0], colOf(p), G.pal[2]] : G.pal; }
const WSTYLE = { sunsteel: 'blade', moonthorn: 'bow', sword: 'blade', cutlass: 'blade', darksword: 'blade', dagger: 'stab', twin: 'twin', axe: 'head', hammer: 'head', pick: 'head', bow: 'bow', crossbow: 'bow', lightning: 'staff', fire: 'staff', ice: 'staff', orb: 'staff', bone: 'staff', thorn: 'staff', wand: 'staff', flask: 'flask' };
const ease = u => u * u * (3 - 2 * u);
function pxLine(x0, y0, x1, y1, col, th) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); let X = Math.round(x0), Y = Math.round(y0), a = X, b = Y; const put = () => rectF(col, Math.min(a, X), Math.min(b, Y), Math.abs(X - a) + th, Math.abs(Y - b) + th); for (let i = 1; i <= n; i++) { const p = Math.round(x0 + (x1 - x0) * i / n), q = Math.round(y0 + (y1 - y0) * i / n); if (p !== a && q !== b) { put(); a = p; b = q; } X = p; Y = q; } put(); }   // a straight stretch goes down as one stroke
function drawHeld(p) {
  const pal = G.pal, wid = p.weapons[p.wi], st = WSTYLE[wid]; if (!st) return;
  const pw = powerOf(p), z = CFG.power.size[pw], Z = n => Math.round(n * z), wide = pw >= 2 ? 1 : 0;   // the hand stays put, the weapon grows out of it
  const ad = p.atkT > 0 || p.aimLock ? aimOf(p) : p.dir, d = faceOf(ad), ux = DX[ad] * DSP[ad], uy = DY[ad] * DSP[ad], th0 = Math.atan2(uy, ux), fs = p.flip ? 1 : -1;
  const atk = p.atkT > 0 && p.atkW === wid, u = atk ? 1 - p.atkT / p.atkDur : 0;
  const lx = -uy, ly = ux;
  const hx = p.x + lx * fs * 5 + ux * 2, hy = p.y - 1 + ly * fs * 5 + uy * 2;
  const tip = (a, L) => [hx + Math.cos(a) * L, hy + Math.sin(a) * L];
  if (st === 'blade' || st === 'head') {
    const sweep = st === 'head' ? 1.5 : 1.3, rest = th0 + fs * 1.15, a = atk ? th0 - fs * sweep + fs * 2 * sweep * ease(u) : rest;
    const L = Z(st === 'head' ? 9 : (wid === 'darksword' ? 13 : 11)), [tx_, ty_] = tip(a, L), sx = -Math.sin(a), sy = Math.cos(a);
    if (st === 'blade' && pw) { pxLine(hx + sx * (1 + wide), hy + sy * (1 + wide), tx_ + sx * (1 + wide) * .4, ty_ + sy * (1 + wide) * .4, pal[1], 1 + wide); if (pw >= 5) pxLine(hx - sx * 2, hy - sy * 2, tx_, ty_, pal[1], 2); }   // a second edge, then a broad blade
    pxLine(hx, hy, tx_, ty_, st === 'head' ? pal[1] : pal[2], (st === 'head' ? 1 : 2) + (st === 'head' ? wide : 0));
    if (pw >= 3 && st === 'blade') { const [mx, my] = tip(a, L * .45); pxLine(mx - sx * 3, my - sy * 3, mx + sx * 3, my + sy * 3, pal[2], 1); }   // side spurs
    if (st === 'blade') { const [gx, gy] = tip(a, 3); pxLine(gx - Math.sin(a) * 2, gy + Math.cos(a) * 2, gx + Math.sin(a) * 2, gy - Math.cos(a) * 2, pal[1], 1); if (wid === 'darksword') rectF(pal[0], Math.round(tx_), Math.round(ty_), 1, 1); }
    else {
      const hs = Z(wid === 'hammer' ? 5 : 4), w4 = Z(4);
      if (pw) rectF(pal[1], Math.round(tx_ - hs / 2) - 1, Math.round(ty_ - hs / 2) - 1, hs + 2, hs + 2);
      if (wid === 'pick') pxLine(tx_ + sx * w4, ty_ + sy * w4, tx_ - sx * w4, ty_ - sy * w4, pal[2], 2 + wide); else rectF(pal[2], Math.round(tx_ - hs / 2), Math.round(ty_ - hs / 2), hs, hs);
      if (pw >= 3) { const c = Math.cos(a) * hs * .8, s = Math.sin(a) * hs * .8; pxLine(tx_, ty_, tx_ + c, ty_ + s, pal[2], 1); if (pw >= 5) for (const k of [1, -1]) pxLine(tx_ + sx * hs * .5 * k, ty_ + sy * hs * .5 * k, tx_ + sx * hs * k + c * .5, ty_ + sy * hs * k + s * .5, pal[2], 2); }   // a spike, then a second head
    }
  } else if (st === 'stab' || st === 'twin') {
    const offs = st === 'twin' ? [-4, 4] : [0];
    offs.forEach((o, i) => {
      const ext = atk ? Math.sin(u * Math.PI) * 8 * (st === 'twin' ? (i === (p.flip ? 1 : 0) ? 1 : .35) : 1) : 0, bx = p.x + lx * (o + (o ? 0 : fs * 4)) + ux * 3, by = p.y - 1 + ly * (o + (o ? 0 : fs * 4)) + uy * 3;
      const a = atk ? th0 : th0 + fs * .9, L = Z(6) + ext; if (pw) pxLine(bx + lx, by + ly, bx + lx + Math.cos(a) * (L - 2), by + ly + Math.sin(a) * (L - 2), pal[1], 1 + (pw >= 5 ? 1 : 0)); pxLine(bx, by, bx + Math.cos(a) * L, by + Math.sin(a) * L, pal[2], 1 + wide); if (pw >= 3) pxLine(bx - Math.sin(a) * 2 + Math.cos(a) * 3, by + Math.cos(a) * 2 + Math.sin(a) * 3, bx + Math.sin(a) * 2 + Math.cos(a) * 3, by - Math.cos(a) * 2 + Math.sin(a) * 3, pal[2], 1); rectF(pal[1], Math.round(bx - 1), Math.round(by - 1), 2, 2);
    });
  } else if (st === 'bow') {
    const back = atk ? Math.sin(u * Math.PI) * 3 : 0, cx = p.x + ux * 9, cy = p.y - 1 + uy * 9;
    const H = Z(5), t1 = 1 + wide; for (let k = -H; k <= H; k++) { const f = Math.round(2 - k * k * 25 / (12 * H * H)); rectF(pal[2], Math.round(cx + ux * f + lx * k), Math.round(cy + uy * f + ly * k), t1, t1); if (pw && Math.abs(k) < H - 1) rectF(pal[1], Math.round(cx + ux * (f + t1) + lx * k), Math.round(cy + uy * (f + t1) + ly * k), 1, 1); }
    if (pw >= 3) for (const s of [1, -1]) pxLine(cx + lx * H * s, cy + ly * H * s, cx + lx * (H + 2) * s + ux * (pw >= 5 ? 5 : 2), cy + ly * (H + 2) * s + uy * (pw >= 5 ? 5 : 2), pal[2], pw >= 5 ? 2 : 1);   // horns on the limbs
    pxLine(cx + lx * H - ux * back, cy + ly * H - uy * back, cx - lx * H - ux * back, cy - ly * H - uy * back, pal[1], 1);
    if (!atk || u < .5) pxLine(cx - ux * back, cy - uy * back, cx + ux * 6 - ux * back, cy + uy * 6 - uy * back, pal[2], 1);
  } else if (st === 'staff') {
    const sx = Math.round(p.x + (d === 3 ? -7 : 7)), sy = Math.round(p.y + 2), rz = atk ? Math.sin(u * Math.PI) * 4 : 0;
    const tall = Z(8), hy2 = Math.round(sy - tall - 2 - rz), o = pw >= 4 ? 2 : pw >= 2 ? 1 : 0; pxLine(sx, sy + 3, sx, sy - tall - rz, pal[1], 1 + (pw >= 4 ? 1 : 0));
    if (pw) rectF(pal[1], sx - 2 - o, hy2 - 2 - o, 5 + 2 * o, 5 + 2 * o); rectF(pal[2], sx - 1 - o, hy2 - 1 - o, 3 + 2 * o, 3 + 2 * o); if (o) rectF(pal[0], sx, hy2, 1, 1);
    if (pw >= 3) for (const s of [1, -1]) { rectF(pal[2], sx + s * (4 + o), hy2 - 1, 1, 5); if (pw >= 5) { rectF(pal[2], sx + s * (4 + o), hy2 - 4, 1, 4); rectF(pal[2], sx + s * (2 + o), hy2 - 5 - o, 1, 2); } }   // prongs, then a crown
    if (atk) { rectF(pal[2], sx - 3, hy2, 7, 1); rectF(pal[2], sx, hy2 - 3, 1, 7); } else if (Math.floor(G.time * 6) % 2) rectF(pal[2], sx, hy2 - 3, 1, 1);
    if (wid === 'bone') rectF(pal[0], sx, hy2, 1, 1);
  } else if (st === 'flask') { if (!atk || u < .25) { const bx = Math.round(hx), by = Math.round(hy), g = pw >= 4 ? 2 : pw >= 2 ? 1 : 0; if (pw) { rectF(pal[1], bx - 2 - g, by - 3 - g, 5 + 2 * g, 5 + 2 * g); rectF(pal[2], bx - 1 - g, by - 2 - g, 3 + 2 * g, 3 + 2 * g); if (pw >= 3) rectF(pal[2], bx + (Math.floor(G.time * 8) % 3) - 1, by - 7 - g, 1, 1); if (pw >= 5) { rectF(pal[2], bx - 4 - g, by - 5 - g, 1, 3); rectF(pal[2], bx + 4 + g, by - 5 - g, 1, 3); } } rectF(pal[2], bx - 1, by - 3, 3, 4); rectF(pal[1], bx - 1, by - 1, 3, 2); rectF(pal[2], bx, by - 4, 1, 1); } }
}
function drawPlayer(p) {
  const c = ctx, me_ = G.players[G.follow !== undefined ? G.follow : (G.me || 0)], ghost = unseen(p);
  if (ghost && p !== me_ && !allied(p, me_)) return;   // smoke: a rival sees nothing at all
  if (ghost && Math.floor(G.time * 20) % 2) return;    // you and your friends see a flicker
  if (p.inv > 0 && Math.floor(G.time * 16) % 2 && p.flash <= 0 && p.inv < 1.9 && !p.sh) { /* blink while invulnerable */ if (p.inv < 1.5) return; }
  const f = p.dir === 3 ? 1 : p.dir, frame = p.anim > 0 ? Math.floor(p.anim * 9) % 2 : 0;
  const pal = p.flash > 0 ? [G.pal[2], G.pal[0], G.pal[1]] : playerPal(p);
  const spr = Spr.get('warrior', pal, { cls: p.cls, cos: p.cos, dir: f, frame });
  const atk = p.atkT > 0, u = atk ? 1 - p.atkT / p.atkDur : 0, melee = atk && !(WEAPONS[p.atkW] || {}).ammo && !(WEAPONS[p.atkW] || {}).mana;
  const off = melee ? Math.sin(u * Math.PI) * 2 : atk ? -Math.sin(u * Math.PI) : 0;
  const X = Math.round(p.x - 8 + DX[p.dir] * off), Y = Math.round(p.y - 11 + DY[p.dir] * off);
  const held = () => { if (!p.aw) return drawHeld(p); c.save(); c.translate(p.x, p.y); c.scale(1.35, 1.35); c.translate(-p.x, -p.y); drawHeld(p); c.restore(); };   // bigger weapons
  if (p.aw) { drawAfterimages(p, frame, f); drawAwakenBack(p); } else if (underGuard(p, 'quick')) drawAfterimages(p, frame, f); else p.trail = null;
  if (G.runes) { drawAscAura(p, false); drawGuard(p, false); }
  if (G.runes) Maximum.glow(p, spr, X, Y, p.dir === 3);
  if (p.dir === 0) held();
  if (p.aw) { c.save(); c.translate(X + 8, Y + 16); c.scale(1.25, 1.25); blit(c, spr, -8, -16, p.dir === 3); c.restore(); } else blit(c, spr, X, Y, p.dir === 3);
  if (p.dir !== 0) held();
  if (p.aw) { drawAwakenFront(p); drawAwakenTimer(p); }
  if (G.runes) { drawAscAura(p, true); drawGuard(p, true); drawUltPose(p); }
  if (p.frozen > 0) { c.fillStyle = G.pal[2]; c.fillRect(X + 2, Y + 2, 12, 1); c.fillRect(X + 2, Y + 14, 12, 1); c.fillRect(X + 2, Y + 2, 1, 13); c.fillRect(X + 13, Y + 2, 1, 13); }
  { const ad = aimOf(p); if (!p.ai && !p.blocking && (p.aimLock || ad >= 4 || p.charge > .05 || p.sCharge > .05)) for (let k = 1; k <= 2; k++) { const r = (10 + k * 4) * DSP[ad]; rectF(G.pal[0], Math.round(p.x + DX[ad] * r) - 1, Math.round(p.y + DY[ad] * r) - 1, 3, 3); rectF(G.pal[2], Math.round(p.x + DX[ad] * r), Math.round(p.y + DY[ad] * r), 1, 1); } }
  if (p.parryW > 0) { c.fillStyle = '#fff'; c.fillRect(Math.round(p.x + DX[aimOf(p)] * DSP[aimOf(p)] * 11 - 1), Math.round(p.y + DY[aimOf(p)] * DSP[aimOf(p)] * 11 - 1), 3, 3); }
  if (p.charge > .12 || p.sCharge > .12) {
    const magic = p.sCharge > p.charge, t = magic ? p.sCharge : p.charge, need = chargeTime(p, magic ? 'spec' : 'attack'), full = t >= need;
    rectF('#000', Math.round(p.x - 7), Math.round(p.y - 22), 14, 3); rectF(full && Math.floor(G.time * 20) % 2 ? '#fff' : full ? G.pal[2] : G.pal[1], Math.round(p.x - 6), Math.round(p.y - 21), Math.max(1, Math.round(12 * Math.min(1, t / need))), 1);
    if (full) { if (magic) { for (let k = 0; k < 4; k++) { const a = G.time * 5 + k * 1.57; rectF(G.pal[2], Math.round(p.x + Math.cos(a) * 9), Math.round(p.y + 4 + Math.sin(a) * 4), 2, 2); } } else { rectF(G.pal[2], Math.round(p.x + DX[p.dir] * 11 - 2), Math.round(p.y + DY[p.dir] * 11), 5, 1); rectF(G.pal[2], Math.round(p.x + DX[p.dir] * 11), Math.round(p.y + DY[p.dir] * 11 - 2), 1, 5); } }
  }
  if (G.runes) Maximum.draw(p);
  if (p.armor > 0 || p.bark > 0) { const col = G.pal[2]; for (let k = -1; k <= 1; k += 2) { rectF(col, Math.round(p.x + k * 8), Math.round(p.y - 6), 1, 12); rectF(col, Math.round(p.x + k * 6), Math.round(p.y - 8), 2, 1); rectF(col, Math.round(p.x + k * 6), Math.round(p.y + 7), 2, 1); } }
  if (!G.runes && p.blocking && kitOf(p).def.t === 'barrier') { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; rectF(G.pal[k % 2 ? 2 : 1], Math.round(p.x + Math.cos(a) * 11), Math.round(p.y - 2 + Math.sin(a) * 11), 2, 2); } }
  for (let k = 0; k < p.stones; k++) drawDiamond(Math.round(p.x - (p.stones - 1) * 3 + k * 6), Math.round(p.y - 21), G.pal[2], G.pal[0]);
  if (p.counter > 0 && Math.floor(G.time * 16) % 2) rectF(G.pal[2], Math.round(p.x - 5), Math.round(p.y - 15), 10, 1);
  if (p.stance) { const f = Math.floor(G.time * 8) % 2; for (let k = -3; k <= 3; k++) { const a = Math.atan2(DY[p.dir], DX[p.dir]) + k * .32; rectF(G.pal[(k + f) & 1 ? 2 : 1], Math.round(p.x + Math.cos(a) * 14), Math.round(p.y + Math.sin(a) * 14), 2, 2); } }   // guard stance arc
  if (p.blocking && !(G.runes && DEFENSES[p.cls].hold)) c.drawImage(Spr.get('shield', G.pal, { dir: p.dir }), Math.round(p.x - 8 + DX[p.dir] * 9), Math.round(p.y - 8 + DY[p.dir] * 9));
  if (p.sh > 0 && Math.floor(G.time * 12) % 2) { c.fillStyle = G.pal[2]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + G.time * 3; c.fillRect(Math.round(p.x + Math.cos(a) * 10), Math.round(p.y - 3 + Math.sin(a) * 10), 2, 2); } }
  if (p.haste > 0 && Math.floor(G.time * 20) % 2) { rectF(G.pal[2], Math.round(p.x - DX[p.dir] * 9 - 1), Math.round(p.y - DY[p.dir] * 9 + 2), 2, 1); rectF(G.pal[1], Math.round(p.x - DX[p.dir] * 12 - 1), Math.round(p.y - DY[p.dir] * 12 - 1), 2, 1); }
  if (p.frenzy > 0 && Math.floor(G.time * 14) % 2) { rectF(G.pal[2], Math.round(p.x - 6), Math.round(p.y - 14), 1, 3); rectF(G.pal[2], Math.round(p.x + 6), Math.round(p.y - 12), 1, 2); }
  // player marker
  c.fillStyle = G.pcolors ? colOf(p) : G.pal[2]; c.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 17, 7, 5);
  c.drawImage(textCanvas(String(G.teams ? (p.no || 0) + 1 : p.id + 1), G.pal[0], 1), Math.round(p.x) - 2, Math.round(p.y) - 17, 5, 8); if (G.teams) Teams.tag(p, me_);
  { const me = G.players[G.follow !== undefined ? G.follow : (G.me || 0)], r = powerOf(p); if (r >= 4 && p !== me && !allied(p, me)) for (let k = 0; k < 2; k++) { const x = Math.round(p.x) - 12, y = Math.round(p.y) - 9 - k * 4; rectF(G.pal[0], x - 1, y - 1, 5, 4); rectF(G.pal[r >= 4 + k ? 2 : 1], x, y, 3, 2); } }   // a rival to respect
  if (p.powT > 0) { const k = Math.round((.8 - p.powT) * 24); for (const s of [0, 6]) for (let i = 0; i < 3; i++) for (const e of [1, -1]) rectF(G.pal[2], Math.round(p.x) + e * i - (e < 0 ? 0 : 0), Math.round(p.y) + 4 - k + s + i, 1, 2); }   // rising arrowheads
  if (p.key === 'mystic' && G.seals) c.drawImage(Spr.get('key', G.pal, { k: p.key }), Math.round(p.x) - 8, Math.round(p.y) - 36 + Math.round(Math.sin(G.time * 5) * 2), 16, 16);
  else if (p.key) { c.drawImage(Spr.get('key', G.pal, { k: p.key }), Math.round(p.x) + 3, Math.round(p.y) - 22, 10, 10); }
  if (G.rush) Vaults.wear(p);
  if (p.gateT > 0) { rectF(G.pal[0], p.x - 12, p.y + 10, 25, 5); rectF(G.pal[2], p.x - 11, p.y + 11, Math.round(23 * Math.min(1, p.gateT / SEALS.gate)), 3); }
  if (p.relic) Royale.carried(p.x, p.y - 27);
  if (p.opening) { const w = 14; rectF(G.pal[0], p.x - 8, p.y - 15, w + 2, 4); rectF(G.pal[2], p.x - 7, p.y - 14, Math.round(w * (1 - p.opening.t / (p.opening.d || p.chestT))), 2); }
}
// the mark of each calling, seven by seven: drawn where a strong blow lands and behind strong shots
const CUE = ['...#...|...#...|...#...|#######|...#...|...#...|...#...', '...#...|..###..|.#.#.#.|...#...|.#.#.#.|..###..|...#...', '...##..|..##...|.##....|.#####.|...##..|..##...|.##....', '.####..|##..##.|.....##|.....##|....##.|..###..|###....', '#..#..#|.#.#.#.|..##...|###.###|...##..|.#.#.#.|#..#..#', '.#####.|#..#..#|...#...|.#####.|...#...|...#...|...#...',
  '#.#.#.#|.#####.|...#...|.#####.|...#...|.#####.|...#...', '.##..#.|#..#...|#..#.#.|.##...#|...##..|.#.##..|.......', '#.....#|.#.#.#.|..###..|...#...|.#.#.#.|#..#..#|...#...', '...###.|.###...|##.....|##.....|##.....|.###...|...###.', '...#...|..#.#..|.#.#.#.|#..#..#|.#.#.#.|..#.#..|...#...', '...#...|..##...|..###..|.##.##.|.#...#.|.##.##.|..###..',
  '#.....#|##...##|.##.##.|..###..|.##.##.|##...##|#.....#', '#...#..|.#.#...|..#..#.|#..##..|.##..#.|..#...#|.#..#..', '..###..|.#.....|#...#..|#..###.|#...#..|.#.....|..###..', '.#####.|#.....#|#.....#|#..#..#|#.....#|#.....#|.#####.'].map(s => s.split('|'));
function drawCue(cls, x, y, col) { const m = CUE[cls]; if (!m) return; x = Math.round(x) - 3; y = Math.round(y) - 3; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (m[j][i] === '#') rectF(col, x + i, y + j, 1, 1); }
// a shot at its rank: as wide as it hits, with a trail that grows, and from rank 3 on the mark of its calling behind it
function drawProj(q) {
  const r = q.pw || 0; if (!r) return drawShot(q);
  const pal = G.pal, v = Math.hypot(q.vx, q.vy) || 1, ux = q.vx / v, uy = q.vy / v, n = Math.min(2, q.fat || 0), X = q.x, Y = q.y;
  for (let k = 0; k < (r >= 4 ? 5 : r); k++) { const b = 9 + k * 4, j = r >= 2 ? (k % 2 ? 1 : -1) * n : 0; rectF(pal[k < 1 ? 2 : 1], Math.round(X - ux * b - uy * j), Math.round(Y - uy * b + ux * j), k < 2 ? 2 : 1, k < 2 ? 2 : 1); }
  if (r >= 3) drawCue(q.cls, X - ux * 13, Y - uy * 13, pal[1]);
  if (r >= 5) for (const s of [1, -1]) pxLine(X + ux * 5, Y + uy * 5, X - ux * 3 - uy * 6 * s, Y - uy * 3 + ux * 6 * s, pal[2], 1);   // a broad head
  const t = Object.assign({}, q); for (let o = -n; o <= n; o++) { t.x = X - uy * o; t.y = Y + ux * o; drawShot(t); }
}
function drawShot(q) {
  const c = ctx, pal = G.pal, h = Math.abs(q.vx) > 0;
  if (q.vx && q.vy && !(q.kind === 'cannon' || q.kind === 'quake' || q.kind === 'ice' || q.kind === 'skull' || q.kind === 'ball')) {   // any slanting shot: a streak along the line of flight
    const L = q.kind === 'bolt' ? 9 : q.kind === 'wave' ? 11 : 7, v = Math.hypot(q.vx, q.vy), sx = q.vx / v, sy = q.vy / v, k = L;
    if (q.kind === 'wave' || q.kind === 'swordbeam') { const H = q.kind === 'wave' ? 7 : 5; if (q.big) rectF(pal[1], q.x - 5, q.y - 5, 10, 10); for (let o = -H; o <= H; o++) { const b = -o * o / H * .5; rectF(q.kind === 'wave' ? pal[1] : pal[2], Math.round(q.x + sx * b - sy * o) - 1, Math.round(q.y + sy * b + sx * o) - 1, 3, 3); } pxLine(q.x + sx * 2 - sy * 2, q.y + sy * 2 + sx * 2, q.x + sx * 2 + sy * 2, q.y + sy * 2 - sx * 2, pal[2], 2); return; }   // a crescent turned to its line of flight
    if (q.big) rectF(pal[1], q.x - 5, q.y - 5, 10, 10);
    pxLine(q.x - sx * k, q.y - sy * k, q.x, q.y, pal[1], 3); pxLine(q.x - sx * k * .7, q.y - sy * k * .7, q.x, q.y, pal[2], 1);
    rectF(pal[2], Math.round(q.x + sx) - 1, Math.round(q.y + sy) - 1, 3, 3); return;
  }
  if (q.kind === 'swordbeam' || q.kind === 'wave') { const L = q.kind === 'wave' ? 13 : 9, hz = Math.abs(q.vx) > Math.abs(q.vy); const col = q.kind === 'wave' ? pal[1] : pal[2]; if (hz) { rectF(col, q.x - 2, q.y - L / 2, 3, L); rectF(pal[2], q.x + Math.sign(q.vx) * 2, q.y - 2, 2, 5); } else { rectF(col, q.x - L / 2, q.y - 2, L, 3); rectF(pal[2], q.x - 2, q.y + Math.sign(q.vy) * 2, 5, 2); } return; }
  if (q.kind === 'cart') { glyph('cart', q.x, q.y, 2, pal[2], pal[1]); return; }
  if (q.kind === 'cannon') { rectF(pal[2], q.x - 4, q.y - 4, 8, 8); rectF(pal[0], q.x - 3, q.y - 3, 6, 6); rectF(pal[2], q.x - 2, q.y - 2, 2, 2); return; }
  if (q.kind === 'quake') { for (let k = 0; k < 4; k++) { const j = (Math.floor(G.time * 20) + k) % 3; rectF(k % 2 ? pal[2] : pal[1], q.x - 7 + k * 4, q.y + 3 - j * 3, 3, 3 + j * 2); } return; }
  if (q.big) { rectF(pal[1], q.x - 5, q.y - 5, 10, 10); }
  if (q.kind === 'ice') { rectF(pal[2], q.x - 2, q.y - 2, 5, 5); rectF(pal[1], q.x - 1, q.y - 1, 3, 3); rectF(pal[0], q.x, q.y, 1, 1); }
  else if (q.kind === 'skull') { rectF(pal[2], q.x - 3, q.y - 3, 6, 5); rectF(pal[0], q.x - 2, q.y - 1, 1, 1); rectF(pal[0], q.x + 1, q.y - 1, 1, 1); rectF(pal[2], q.x - 2, q.y + 2, 4, 1); }
  else if (q.kind === 'thorn') { const h2 = Math.abs(q.vx) > 0; if (h2) { rectF(pal[2], q.x - 3, q.y, 7, 1); rectF(pal[1], q.x - 1, q.y - 1, 1, 3); } else { rectF(pal[2], q.x, q.y - 3, 1, 7); rectF(pal[1], q.x - 1, q.y - 1, 3, 1); } }
  else if (q.kind === 'ball') { rectF(pal[2], q.x - 3, q.y - 3, 6, 6); rectF(pal[0], q.x - 1, q.y - 1, 2, 2); }
  else { const L = q.kind === 'bolt' ? 8 : 6; if (h) { const s = Math.sign(q.vx); rectF(pal[2], s > 0 ? q.x - L : q.x, q.y - 1, L, 2); rectF(pal[2], q.x + s * 2, q.y - 2, 1, 4); rectF(pal[1], s > 0 ? q.x - L : q.x + L - 2, q.y - 1, 2, 2); } else { const s = Math.sign(q.vy); rectF(pal[2], q.x - 1, s > 0 ? q.y - L : q.y, 2, L); rectF(pal[2], q.x - 2, q.y + s * 2, 4, 1); rectF(pal[1], q.x - 1, s > 0 ? q.y - L : q.y + L - 2, 2, 2); } }
}
function drawFx(f) {
  const pal = G.pal, c = ctx;
  if (f.k === 'text') { const w = textW(f.str, 1); rectF(pal[0], f.x - w / 2 - 1, f.y - 1, w + 2, 9); c.drawImage(textCanvas(f.str, pal[f.col], 1), Math.round(f.x - w / 2), Math.round(f.y)); }
  else if (f.k === 'slash') {
    const u = Math.min(1, 1 - f.t / f.dur), d = f.d, th0 = Math.atan2(DY[d], DX[d]), fs = f.flip ? 1 : -1, w = f.w, pw = f.pw || 0, z = CFG.power.size[pw];
    if (pw) { // the edge of the blow runs out to the last tile it reaches
      const ux = DX[d] * DSP[d], uy = DY[d] * DSP[d], far = (f.len || 1) * 16 / DSP[d], at = Math.max(10, far * Math.min(1, u * 1.6)), H = Math.round(4 * z) + (f.wide ? 14 : 0);
      if (f.len > 1 || pw >= 3) for (let k = -H; k <= H; k += 1) { const b = at - k * k * 6 / (H * H); rectF(pal[Math.abs(k) < H * .6 ? 2 : 1], Math.round(f.x + ux * b - uy * k), Math.round(f.y - 1 + uy * b + ux * k), pw >= 4 ? 2 : 1, pw >= 4 ? 2 : 1); }
      if (pw >= 3 && u > .35) drawCue(f.cls, f.x + ux * far, f.y - 1 + uy * far, pal[2]);
    }
    if (w === 'dagger' || w === 'twin') {
      const L = Math.round((8 + 8 * Math.sin(u * Math.PI)) * Math.min(1.45, z)), sx = f.x + DX[d] * 8, sy = f.y + DY[d] * 8, o = w === 'twin' ? [-4, 4] : [0];
      for (const q of o) pxLine(sx - DY[d] * q, sy + DX[d] * q, sx - DY[d] * q + DX[d] * L, sy + DY[d] * L + DX[d] * q, pal[2], 1);
      rectF(pal[2], Math.round(sx + DX[d] * (L + 1) - 1), Math.round(sy + DY[d] * (L + 1) - 1), 3, 3);
    } else {
      const heavy = w === 'axe' || w === 'hammer' || w === 'pick', sweep = heavy ? 1.5 : 1.3, R = Math.round((heavy ? 19 : 15) * Math.min(1.45, z)), a0 = th0 - fs * sweep, aE = a0 + fs * 2 * sweep * ease(u);
      for (let j = 0; j <= 10; j++) { const a = a0 + (aE - a0) * j / 10, last = j >= 7, th = (heavy ? (last ? 3 : 2) : (last ? 2 : 1)) + (pw >= 2 ? 1 : 0); if (pw >= 4 && j > 2) rectF(pal[1], Math.round(f.x + Math.cos(a - fs * .35) * (R + 3)), Math.round(f.y - 1 + Math.sin(a - fs * .35) * (R + 3)), 2, 2); const px_ = f.x + Math.cos(a) * R, py_ = f.y - 1 + Math.sin(a) * R; rectF(last ? pal[2] : pal[1], Math.round(px_ - th / 2), Math.round(py_ - th / 2), th, th); if (heavy && j > 4) rectF(pal[1], Math.round(f.x + Math.cos(a) * (R - 3)), Math.round(f.y - 1 + Math.sin(a) * (R - 3)), 1, 1); }
      if ((w === 'hammer' || w === 'pick' || w === 'axe') && u > .72) { const ix = f.x + DX[d] * 15, iy = f.y + DY[d] * 15, r = Math.round((u - .72) * 26) + 2; for (let k = 0; k < 6; k++) { const a = k * 1.047; rectF(pal[2], Math.round(ix + Math.cos(a) * r), Math.round(iy + Math.sin(a) * r), 2, 2); } }
    }
  }
  else if (f.k === 'hit') { const r = Math.round((.18 - f.t) * 40) + 2; rectF(pal[2], f.x - r, f.y, 3, 1); rectF(pal[2], f.x + r - 2, f.y, 3, 1); rectF(pal[2], f.x, f.y - r, 1, 3); rectF(pal[2], f.x, f.y + r - 2, 1, 3); rectF(pal[1], f.x - r / 2, f.y - r / 2, 2, 2); rectF(pal[1], f.x + r / 2, f.y + r / 2, 2, 2); }
  else if (f.k === 'lob') { const u = 1 - f.t / f.dur, x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * 14; rectF(pal[2], Math.round(x) - 1, Math.round(y) - 2, 3, 4); rectF(pal[1], Math.round(x) - 1, Math.round(y), 3, 1); }
  else if (f.k === 'ring') { const r = Math.round((.35 - f.t) * 70) + 3; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; rectF(pal[2], Math.round(f.x + Math.cos(a) * r), Math.round(f.y + Math.sin(a) * r), 2, 2); } }
  else if (f.k === 'bolt') {
    if (f.d >= 4) { // a bolt at any angle: one jagged line from the hand to the last tile it reached
      const ux = DX[f.d] * DSP[f.d], uy = DY[f.d] * DSP[f.d], x0 = f.ox * TS + 8, y0 = f.oy * TS + 8, z = f.tiles[f.tiles.length - 1]; if (!z) return; const len = Math.max(8, (z[0] * TS + 8 - x0) * ux + (z[1] * TS + 8 - y0) * uy + 4), n = Math.max(1, Math.round(len / 11)), pts = [];
      for (let i = 0; i <= n; i++) { const j = i && i < n ? (i % 2 ? 1 : -1) * (2 + (i * 7 + Math.floor(G.time * 30) * 3) % 4) : 0; pts.push([x0 + ux * len * i / n - uy * j, y0 + uy * len * i / n + ux * j]); }
      for (const [w, k] of [[6, 1], [2, 2]]) for (let i = 0; i < n; i++) pxLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pal[k], w); return;
    }
    for (const [tx_, ty_] of f.tiles) { const cx = tx_ * TS + 8, cy = ty_ * TS + 8, j = ((tx_ * 5 + ty_ * 3 + Math.floor(G.time * 30)) % 3) - 1; if (f.d % 2 === 0) { rectF(pal[1], cx - 2 + j, cy - 8, 5, 16); rectF(pal[2], cx - 1 + j, cy - 8, 2, 16); } else { rectF(pal[1], cx - 8, cy - 2 + j, 16, 5); rectF(pal[2], cx - 8, cy - 1 + j, 16, 2); } }
  }
  else if (f.k === 'boom') { const r = 5 + Math.round((.35 - f.t) * 14), a = Math.floor(G.time * 30) % 2; rectF(a ? pal[2] : pal[1], f.x - r, f.y - r, r * 2, r * 2); rectF(a ? pal[1] : pal[0], f.x - r + 3, f.y - r + 3, Math.max(0, r * 2 - 6), Math.max(0, r * 2 - 6)); }
  else if (f.k === 'dust') { const r = Math.round((.4 - f.t) * 14) + 2; for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.x; rectF(pal[2], f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 2, 2); } }
  else if (f.k === 'flame') { for (const [a, b] of f.tiles) c.drawImage(Spr.get('fireT', pal, { f: Math.floor(G.time * 12 + a) % 2 }), a * TS, b * TS); }
  else if (f.k === 'zone') { if (Math.floor(G.time * 30) % 2) for (const [a, b] of f.tiles) { rectF(pal[2], a * TS + 2, b * TS + 2, 3, 3); rectF(pal[2], a * TS + 11, b * TS + 11, 3, 3); rectF(pal[1], a * TS + 6, b * TS + 6, 4, 4); } }
  else if (f.k === 'arc') { let px_ = f.x0, py_ = f.y0; for (let i = 1; i <= 4; i++) { const x = f.x0 + (f.x1 - f.x0) * i / 4 + (i < 4 ? (i % 2 ? 4 : -4) : 0), y = f.y0 + (f.y1 - f.y0) * i / 4; pxLine(px_, py_, x, y, pal[2], 1); px_ = x; py_ = y; } }
  else if (f.k === 'spark') { rectF(pal[2], f.x - 3, f.y, 7, 1); rectF(pal[2], f.x, f.y - 3, 1, 7); }
  else drawAscFx(f);
}
function drawHUD() {
  if (hudTab()) return drawTabletHUD();
  if (hudFull()) return drawFullHUD();
  if (G.stage) return drawPartyHUD();
  const pal = G.pal, c = ctx;
  rectF(pal[0], 0, 0, VW, HUDH); rectF(pal[1], 0, HUDH - 2, VW, 2);
  const left = Math.max(0, Math.ceil(G.dur + G.bonusTime - G.time)), mm = Math.floor(left / 60), ss = left % 60;
  const ts = mm + ':' + (ss < 10 ? '0' : '') + ss;
  const low = left <= 30 && Math.floor(G.time * 3) % 2;
  T2(G.lab ? 'LAB' : ts, 384, 6, low ? 1 : 2, 3, pal, 'c');
  const slots = [0, 168, 432, 600], who = G.teams ? Teams.shown() : G.players;
  for (let i = 0; i < 4; i++) {
    const p = who[i], x = slots[i];
    if (G.bossFight && i) continue; if (!p) { if (G.teams) { const t = Teams.mine(), q = G.teams[t]; Teams.mark(t, x + 4, 5, 2); T2(ORDINAL[q.place] + ' OF ' + G.teams.length, x + 22, 4, 2, 2, pal); if (q.order !== undefined) T2('ORDER: ' + WARORDERS[q.order], x + 22, 20, 1, 1, pal); } continue; }
    rectF(G.pcolors ? colOf(p) : pal[2], x + 3, 3, 14, 14); c.drawImage(textCanvas(String(G.teams ? (p.no || 0) + 1 : i + 1), pal[0], 2), x + 4, 3, 12, 14);
    if (p.out) { T2('OUT', x + 24, 8, 1, 2, pal); continue; }
    if (p.escaped) { T2('ESCAPED', x + 22, 3, 2, 1, pal); T2(String(p.score), x + 22, 14, 2, 1, pal); continue; }
    T2(String(G.ms ? p.ms : p.score), x + 22, 3, 2, 2, pal);
    if (!p.alive) { T2('RESPAWN ' + Math.ceil(p.respawnT), x + 22, 20, 1, 1, pal); continue; }
    const hearts = Math.ceil(p.maxhp / 20), step = hearts > 5 ? Math.floor(45 / hearts) : 9;
    for (let h = 0; h < hearts; h++) { const v = p.hp - h * 20; c.drawImage(Spr.get('heartH', pal, { s: v >= 15 ? 2 : v > 0 ? 1 : 0 }), x + 3 + h * step, 17); }
    const bar = (bx, by, w, frac, col) => { rectF(pal[1], bx, by, w, 4); rectF(pal[0], bx + 1, by + 1, w - 2, 2); rectF(col, bx + 1, by + 1, Math.max(0, Math.round((w - 2) * Math.min(1, frac))), 2); };
    bar(x + 52, 18, 50, p.mana / CFG.mana, pal[2]); bar(x + 52, 24, 50, p.shieldE / p.shieldMax, p.shieldBreak > 0 ? pal[0] : pal[1]);
    c.drawImage(Spr.get('wicon', pal, { w: p.weapons[p.weapons.length - 1] }), x + 100, 0);
    if (p.weapons.length > 1) T2(String(p.uses), x + 117, 4, 2, 1, pal);
    if (G.runes) hudPips(p, x + 101, 16, 2, 1, pal);
    if (p.aw) awakenHUD(p, x, pal);
    else for (let k = 0; k < CFG.stones.need; k++) drawDiamond(x + 138 + k * 10, 8, k < p.stones ? pal[2] : pal[1], k < p.stones ? pal[0] : null);
    if (p.key) c.drawImage(Spr.get('key', pal, { k: p.key }), x + 146, 14, 16, 16);
    if (!p.aw) { const tm = []; if (p.sh > 0) tm.push('SH' + Math.ceil(p.sh)); if (p.haste > 0) tm.push('HS' + Math.ceil(p.haste)); if (p.frenzy > 0) tm.push('FZ' + Math.ceil(p.frenzy)); if (p.magnet > 0) tm.push('MG' + Math.ceil(p.magnet));
      const tg = (p.power && !G.runes ? 'P' + p.power : '') + (p.rangeB ? 'R' + p.rangeB : '') + (p.boots ? 'S' + p.boots : ''); const line = tm.slice(0, 1).concat(tg ? [tg] : []).join(' '); if (line) T2(line, x + 106, 20, 1, 1, pal); }
  }
}

// ---------- menus ----------
function menuNav(n) {
  let d = 0; if (Input.pressed('down')) d = 1; if (Input.pressed('up')) d = -1; return d;
}
// ---------- settings / over-the-air quick update (Android app only) ----------
function quitGame() {
  const n = (typeof window !== 'undefined' && window.MMNative) || null;
  if (n && n.quit) { n.quit(); return; }          // Android app
  try { window.close(); } catch (e) { }           // Windows launcher window / browser tab opened by a script
  U.upd.msg = 'CLOSE THIS WINDOW OR TAB TO EXIT'; sfx('menu');
}
const MN = () => (typeof window !== 'undefined' && window.MMNative) || null;
U.upd = { msg: '', busy: false, info: null };
window.__upd = (msg, done) => { U.upd.msg = msg; U.upd.busy = !done; if (done) U.upd.info = null; };
function updInfo() { const n = MN(); if (!n) return null; try { U.upd.info = JSON.parse(n.info()); } catch (e) { U.upd.info = null; } return U.upd.info; }
const SET_CATS = [
  { k: 'display', name: 'DISPLAY', desc: 'FULLSCREEN, SCALING AND ZOOM', rows: ['full', 'view', 'cam', 'zoom', 'scale', 'safe', 'hud', 'reset'] },
  { k: 'graphics', name: 'GRAPHICS', desc: 'LOOK, LIGHTING, EFFECTS, FRAME RATE', rows: ['look', 'shake', 'flash', 'pcolors', 'light', 'part', 'fxi', 'shadow', 'dnum', 'crt', 'fps'] },
  { k: 'sound', name: 'AUDIO', desc: 'MUSIC, EFFECTS AND VOLUME', rows: ['master', 'mood', 'mix', 'fxset', 'music', 'sfx', 'amb', 'chip', 'dyn', 'jukebox', 'test', 'tune'] },
  { k: 'controls', name: 'CONTROLS', desc: 'LOCK-ON, HINTS, BATTLE RULES, BUTTONS', rows: ['alock', 'hints', 'runes', 'guide', 'padtest'] },
  { k: 'touch', name: 'TOUCH CONTROLS', desc: 'MODERN OR RETRO, SIZE AND VISIBILITY', rows: ['touch', 'skin', 'opac', 'bsize', 'move', 'hand', 'glow', 'haptic'] },
  { k: 'network', name: 'NETWORK', desc: 'LAN ROOM NAME AND DIAGNOSTICS', rows: ['room', 'netov', 'netlog'] },
  { k: 'updates', name: 'UPDATES', desc: 'VERSION AND CHECK FOR UPDATES', rows: ['upd', 'auto'] },
  { k: 'tools', name: 'DEVELOPER TOOLS', desc: 'COMBAT LAB AND SPEED TEST', rows: ['lab', 'bench', 'netlog', 'rare'] }
];
const TESTFX = () => Object.keys(MSE.FX).filter(n => !['spike_warn', 'wall_move', 'water', 'coffin'].includes(n));      // those four have no moment in the game
const setRows = () => U.setCat >= 0 ? SET_CATS[U.setCat].rows : SET_CATS.map(c => c.k);
const pct = v => Math.round(v * 100) + '%';
function drawSettings() {
  const pal = WORLDS[U.world].pal, n = MN(), inf = U.upd.info || updInfo(), A = MSE.S;
  const s = scene(U.world); banner('SETTINGS', 14, s);
  const cat = U.setCat >= 0 ? SET_CATS[U.setCat] : null, shown = cat || SET_CATS[U.setCur] || SET_CATS[0];
  panel(46, 70, 232, 424, s); panel(286, 70, 436, 424, s);
  SET_CATS.forEach((c, i) => { const y = 84 + i * 50, on = cat ? U.setCat === i : U.setCur === i; button(58, y, 208, 42, s, on && !cat, '', '', 2); if (on && cat) plate(58, y, 208, 42, s.gold, s.red); T2(c.name, 162, y + 14, s.l, textW(c.name, 2) > 196 ? 1 : 2, s.pal, 'c'); hit(58, y, 208, 42, () => { U.setCat = i; U.setCur = 0; sfx('ok'); }); });
  const val = { dnum: DISP.dnum === 0 ? 'OFF' : 'ON', hud: hudMode() === 'full' ? 'FULL HUD' : 'SLIM HUD', alock: DISP.alock ? 'ON' : 'OFF', hints: DISP.hints === 0 ? 'OFF' : 'ON', runes: DISP.runes === 0 ? 'ORIGINAL' : 'POWER RUNES', zoom: ['ARENA', 'TACTICAL', 'ADVENTURE'][U.zoom] || String(U.zoom), pcolors: U.pcolors ? 'PLAYER COLORS' : 'STRICT 3-COLOR', room: (typeof LAN !== 'undefined' && LAN.name || '').slice(0, 16), netov: NET.on ? 'ON' : 'OFF', netlog: 'OPEN', hand: DISP.hand === 'left' ? 'LEFT-HANDED' : 'RIGHT-HANDED', skin: DISP.skin === 'classic' ? 'CLASSIC PANELS' : DISP.skin === 'modern' ? 'MODERN' : 'RETRO', view: (typeof View !== 'undefined' ? View.mode() : 'auto').toUpperCase(), opac: Math.round((DISP.opac === undefined ? .45 : DISP.opac) * 100) + '%', move: { fixed: 'FIXED STICK', dpad: 'D-PAD' }[DISP.move] || 'FLOATING STICK', cam: (DISP.cam || 'auto').toUpperCase(), safe: (DISP.safe || 0) ? DISP.safe + '%' : 'DEVICE', reset: 'RESET', glow: DISP.glow === 0 ? 'OFF' : 'ON', haptic: DISP.haptic === 0 ? 'OFF' : 'ON', padtest: 'OPEN', rare: { force: 'ALWAYS', off: 'NEVER' }[DISP.rare] || 'NORMAL', bsize: ['SMALL', 'MEDIUM', 'LARGE'][DISP.bsize], master: pct(A.master), music: pct(A.music), sfx: pct(A.sfx), amb: pct(A.amb), chip: A.chip === 'strict' ? 'STRICT NES' : 'ENHANCED', mood: { decaf: 'DECAF', adventure: 'ADVENTURE' }[A.mood] || 'CAFFEINATED', jukebox: 'OPEN', fxset: A.mix === 'classic' ? 'CHIP (CLASSIC)' : (A.fxset || 'a').toUpperCase() + ' - ' + (GSX.SETS[A.fxset] || 'ARCADE'), mix: A.mix === 'classic' ? 'CLASSIC CHIP' : A.mix === 'super' ? 'SUPER' : 'SOFT MIX', look: DISP.look === 'cinematic' ? 'ULTRA' : DISP.look.toUpperCase(), light: pct(DISP.light), part: pct(DISP.part), fxi: pct(DISP.fx), shadow: DISP.shadow ? 'ON' : 'OFF', shake: DISP.shake === 0 ? 'OFF' : DISP.shake === .5 ? 'LOW' : 'FULL', flash: DISP.flash ? 'REDUCED' : 'STANDARD', dyn: A.dynamic ? 'ON' : 'OFF', test: U.tst === undefined ? 'PRESS A' : (U.tst + 1) + '/' + TESTFX().length + ' ' + TESTFX()[U.tst].toUpperCase().replace(/_/g, ' '), tune: (WORLDS[U.tuneW || 0].name + (U.tuneOn ? ' - ' + U.tuneS.toUpperCase() : '')).slice(0, 30), full: isFS() ? 'FULLSCREEN' : 'WINDOWED', scale: DISP.scale.toUpperCase(), crt: DISP.crt ? 'SCANLINES' : 'OFF', touch: DISP.touch === 'on' ? 'ALWAYS ON' : DISP.touch === 'off' ? 'OFF' : 'AUTO HIDE', fps: DISP.fps ? DISP.fps + ' FPS' : 'SCREEN SYNC', bench: Perf.bench.running ? 'RUNNING' : 'PRESS A', lab: 'PRESS A', guide: 'PRESS A', upd: U.upd.busy ? 'WORKING...' : 'PRESS A', auto: inf ? (inf.auto ? 'ON' : 'OFF') : 'N/A' };
  const lab = { dnum: 'DAMAGE NUMBERS', hud: 'HUD LAYOUT', alock: 'AUTO LOCK-ON', hints: 'WHAT TO DO NEXT', runes: 'BATTLE RULES', zoom: 'CAMERA ZOOM', pcolors: 'WARRIOR COLORS', room: 'LAN ROOM NAME', netov: 'NETWORK OVERLAY', netlog: 'NETWORK LOG', hand: 'STICK SIDE', skin: 'CONTROLLER STYLE', view: 'DISPLAY MODE', opac: 'VISIBILITY', move: 'MOVEMENT', glow: 'BRIGHTEN ON TOUCH', cam: 'CAMERA', safe: 'EDGE MARGIN', reset: 'RESTORE DEFAULTS', haptic: 'VIBRATION', padtest: 'CONTROLLER TEST', rare: 'RARE SIGHTINGS', bsize: 'BUTTON SIZE', master: 'MASTER VOLUME', music: 'MUSIC VOLUME', sfx: 'EFFECTS VOLUME', amb: 'AMBIENT VOLUME', chip: 'SOUND CHIP', mood: 'MUSIC MOOD', mix: 'SOUND MIX', fxset: 'SOUND EFFECTS', jukebox: 'JUKEBOX', look: 'EFFECTS QUALITY', light: 'LIGHTING', part: 'PARTICLES', fxi: 'COMBAT EFFECTS', shadow: 'DYNAMIC SHADOWS', shake: 'SCREEN SHAKE', flash: 'FLASHING EFFECTS', dyn: 'DYNAMIC MUSIC', test: 'SOUND TEST', tune: 'MUSIC TEST', full: 'SCREEN', scale: 'PIXEL SCALING', crt: 'CRT EFFECT', touch: 'SHOW CONTROLS', fps: 'FRAME LIMIT', bench: 'BENCHMARK', lab: 'COMBAT LAB', guide: 'BUTTON GUIDE', upd: 'QUICK UPDATE', auto: 'AUTO UPDATE ON START' };
  T2(shown.name, 504, 88, s.gold, 2, s.pal, 'c');
  shown.rows.forEach((k, i) => {
    const pit = shown.rows.length > 11 ? 29 : shown.rows.length > 8 ? 32 : 36, y = 122 + i * pit, sel = !!cat && U.setCur === i; if (sel) plate(298, y - (pit < 32 ? 7 : 10), 412, pit - 2, s.l, s.red);
    T2(lab[k], 310, y, sel ? s.l : cat ? s.l : s.dim, 2, s.pal); settingWidget(s, k, String(val[k]), 700, y, sel);
    if (cat) hit(298, y - (pit < 32 ? 7 : 10), 412, pit - 2, x => { U.setCur = i; U.tap = x < 504 ? -1 : 1; });
  });
  if (!cat) T2(shown.desc, 504, 470, s.dim, textW(shown.desc, 2) > 420 ? 1 : 2, s.pal, 'c');
  if (U.ed && U.ed.f === 'room') { box(150, 250, 468, 96, pal); T2('ROOM NAME', VW / 2, 262, 2, 2, pal, 'c'); drawEd(208, 292, pal); T2('UP/DOWN: LETTER   LEFT/RIGHT: MOVE   A: OK', VW / 2, 328, 1, 1, pal, 'c'); }
  const note = y => t => T2(t, 504, y + 40, s.dim, 1, s.pal, 'c');
  if (cat && cat.k === 'sound') note(430)('NOW PLAYING: ' + (MSE.current() ? (MSE.songs[MSE.current()] ? MSE.songs[MSE.current()].title : MSE.current()).toUpperCase() : '-'));
  if (cat && cat.k === 'tools' && Perf.bench.last) note(372)('BENCH: ' + Perf.bench.last);
  if (cat && cat.k === 'updates') { if (!n) note(372)('UPDATES WORK IN THE ANDROID APP'); else { note(362)('VERSION ' + (inf ? inf.ver : '?')); note(376)('LAST CHECK ' + (inf && inf.last ? inf.last : '-')); } if (U.upd.msg) T2(U.upd.msg, 504, 470, s.l, 1, s.pal, 'c'); }
  hints(cat ? 'LEFT/RIGHT: CHANGE   B: BACK' : 'A: OPEN   B: BACK', s, 512);
}
const SCALES = ['fit', 'integer', 'stretch'];
function updateSettings() {
  if (U.ed && U.ed.f === 'room') { const r = edUpdate(); if (r === 'ok') { LAN.name = edText().trim() || 'MYSTIC ARCADE'; try { localStorage.setItem('mm_lan_name', LAN.name); } catch (e) { } U.ed = null; } else if (r === 'cancel') U.ed = null; return; }
  const n = MN(), d = menuNav(); if (d) { U.setCur = (U.setCur + d + setRows().length) % setRows().length; sfx('menu'); }
  const tap = U.tap || 0; U.tap = 0;   // a tapped row behaves like A on it (or left/right on a slider)
  const k = setRows()[U.setCur], h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0) || (['master', 'music', 'sfx', 'amb', 'tune', 'light', 'part', 'fxi', 'fxset', 'test'].includes(k) ? tap : 0), go = Input.pressed('attack') || (!!tap && k !== 'tune' && !['master', 'music', 'sfx', 'amb', 'light', 'part', 'fxi', 'fxset', 'test'].includes(k));
  if (!(U.setCat >= 0)) { if (go || h > 0 || Input.pressed('start')) { U.setCat = U.setCur; U.setCur = 0; sfx('ok'); return; } }
  else if (h || go) {
    const step = h || 1;
    if (['master', 'music', 'sfx', 'amb'].includes(k)) { const key = k === 'amb' ? 'amb' : k; MSE.set(key, Math.max(0, Math.min(1, Math.round((MSE.S[key] + step * .1) * 10) / 10))); sfx('menu'); }
    else if (k === 'jukebox') { if (go) JB.open(); }
    else if (k === 'mix') { MSE.set('mix', ({ classic: 'soft', soft: 'super', super: 'classic' })[MSE.S.mix] || 'soft'); sfx('ok'); }
    else if (k === 'fxset') { if (MSE.S.mix === 'classic') { sfx('denied'); return; } const l = Object.keys(GSX.SETS), id = l[(Math.max(0, l.indexOf(MSE.S.fxset)) + step + l.length) % l.length]; MSE.set('fxset', id, () => sfx(U.tst === undefined ? 'sword_hit' : TESTFX()[U.tst])); }      // the new set answers with the sound picked in the sound test
    else if (k === 'mood') { { const l = ['caffeinated', 'adventure', 'decaf']; MSE.set('mood', l[(Math.max(0, l.indexOf(MSE.S.mood)) + step + 3) % 3]); } sfx('ok'); }
    else if (k === 'look') { const o = ['classic', 'enhanced', 'cinematic'], i = o.indexOf(DISP.look); FX.apply(o[(i < 0 ? 1 : i + (step > 0 ? 1 : 2)) % 3]); sfx('menu'); }
    else if (k === 'light' || k === 'part' || k === 'fxi') { const f = k === 'fxi' ? 'fx' : k; FX.custom(f, Math.max(0, Math.min(1, Math.round((DISP[f] + step * .1) * 10) / 10))); sfx('menu'); }
    else if (k === 'shadow') { FX.custom('shadow', DISP.shadow ? 0 : 1); sfx('menu'); }
    else if (k === 'shake') { DISP.shake = DISP.shake === 0 ? 1 : DISP.shake === 1 ? .5 : 0; saveDisp(); sfx('menu'); }
    else if (k === 'flash') { DISP.flash = DISP.flash ? 0 : 1; saveDisp(); sfx('menu'); }
    else if (k === 'chip') { MSE.set('chip', MSE.S.chip === 'strict' ? 'enhanced' : 'strict'); sfx('ok'); }
    else if (k === 'dyn') { MSE.set('dynamic', !MSE.S.dynamic); sfx('menu'); }
    else if (k === 'test') { const l = TESTFX(); U.tst = U.tst === undefined ? 0 : (U.tst + h + l.length) % l.length; sfx(l[U.tst]); }      // left/right: step through the effects, A: hear it again
    else if (k === 'tune') { if (h) { U.tuneW = ((U.tuneW || 0) + h + WORLDS.length) % WORLDS.length; U.tuneOn = false; sfx('menu'); } if (go) { const L = ['explore', 'combat', 'showdown', 'intro']; U.tuneS = L[(L.indexOf(U.tuneS) + 1) % 4]; U.tuneOn = true; MSE.setWorld('w' + (U.tuneW || 0)); MSE.stop(); MSE.setState(U.tuneS === 'showdown' ? 'boss' : U.tuneS, true); } }
    else if (k === 'full') { toggleFS(); sfx('ok'); }
    else if (k === 'scale') { DISP.scale = DISP.scale === 'integer' ? 'fit' : 'integer'; saveDisp(); sfx('menu'); }
    else if (k === 'crt') { DISP.crt = DISP.crt ? 0 : 1; saveDisp(); sfx('menu'); }
    else if (k === 'zoom') { U.zoom = (U.zoom + step + ZOOMS.length) % ZOOMS.length; try { localStorage.setItem('mm_zoom', U.zoom); } catch (e) { } sfx('menu'); }
    else if (k === 'pcolors') { U.pcolors = !U.pcolors; quickStore(); sfx('menu'); }
    else if (k === 'room' && go) { edStart('room', LAN.name, 16, " ABCDEFGHIJKLMNOPQRSTUVWXYZ'0123456789"); sfx('ok'); }
    else if (k === 'netov') { NET.toggle(); sfx('menu'); }
    else if (k === 'netlog') { if (go) { U.screen = 'netlog'; sfx('ok'); } }
    else if (k === 'dnum') { DISP.dnum = DISP.dnum === 0 ? 1 : 0; saveDisp(); sfx('menu'); }
    else if (k === 'hud') { DISP.hud = hudMode() === 'full' ? 'slim' : 'full'; saveDisp(); sfx('menu'); }
    else if (k === 'runes') { DISP.runes = DISP.runes === 0 ? 1 : 0; saveDisp(); sfx('menu'); }   // from the next match on
    else if (k === 'hints') { DISP.hints = DISP.hints === 0 ? 1 : 0; saveDisp(); sfx('menu'); }
    else if (k === 'alock') { DISP.alock = DISP.alock ? 0 : 1; saveDisp(); sfx('menu'); }
    else if (k === 'hand') { DISP.hand = DISP.hand === 'left' ? 'right' : 'left'; saveDisp(); sfx('menu'); }
    else if (k === 'skin') { const o = ['modern', 'universal', 'classic']; DISP.skin = o[(Math.max(0, o.indexOf(DISP.skin)) + (step > 0 ? 1 : 2)) % 3]; saveDisp(); sfx('menu'); }
    else if (k === 'view') { const o = View.NAMES; DISP.view = o[(o.indexOf(View.mode()) + (step > 0 ? 1 : 3)) % 4]; if (DISP.scale === 'stretch') DISP.scale = 'fit'; saveDisp(); fit(); sfx('menu'); }
    else if (k === 'opac') { DISP.opac = Math.max(.1, Math.min(1, Math.round(((DISP.opac === undefined ? .45 : DISP.opac) + step * .05) * 100) / 100)); saveDisp(); sfx('menu'); }
    else if (k === 'move') { const o = Modern.MOVE; DISP.move = o[(Math.max(0, o.indexOf(DISP.move)) + (step > 0 ? 1 : 2)) % 3]; saveDisp(); sfx('menu'); }
    else if (k === 'glow') { DISP.glow = DISP.glow === 0 ? 1 : 0; saveDisp(); sfx('menu'); }
    else if (k === 'haptic') { DISP.haptic = DISP.haptic === 0 ? 1 : 0; saveDisp(); sfx('menu'); }
    else if (k === 'cam') { const o = ['auto', 'full', 'follow', 'shared']; DISP.cam = o[(Math.max(0, o.indexOf(DISP.cam)) + (step > 0 ? 1 : 3)) % 4]; saveDisp(); sfx('menu'); }
    else if (k === 'safe') { DISP.safe = ((DISP.safe || 0) + (step > 0 ? 2 : 6)) % 8; saveDisp(); fit(); sfx('menu'); }
    else if (k === 'reset') { if (go) { for (const n of ['view', 'cam', 'safe', 'opac', 'msize', 'move', 'glow', 'haptic']) delete DISP[n]; Object.assign(DISP, { scale: 'fit', touch: 'auto', hand: 'right', bsize: 1 }); saveDisp(); applyTouch(true); fit(); sfx('ok'); } }
    else if (k === 'rare') { const o = ['normal', 'force', 'off']; DISP.rare = o[(Math.max(0, o.indexOf(DISP.rare)) + (step > 0 ? 1 : 2)) % 3]; saveDisp(); sfx('menu'); }
    else if (k === 'padtest') { if (go) PadTest.open(); }
    else if (k === 'bsize') { if (DISP.skin === 'modern') { const v = Math.round((DISP.msize || 1) * 10) + step; DISP.msize = (v > 15 ? 7 : v < 7 ? 15 : v) / 10; } else DISP.bsize = (DISP.bsize + (step > 0 ? 1 : 2)) % 3; saveDisp(); sfx('menu'); }
    else if (k === 'touch') { const o = ['auto', 'on', 'off']; DISP.touch = o[(o.indexOf(DISP.touch) + (step > 0 ? 1 : 2)) % 3]; saveDisp(); applyTouch(true); sfx('menu'); }
    else if (k === 'fps') { const o = [0, 60, 30]; DISP.fps = o[(o.indexOf(DISP.fps) + (step > 0 ? 1 : 2)) % 3]; saveDisp(); sfx('menu'); }
    else if (k === 'bench' && go) { Perf.runBenchmark(60); sfx('ok'); }
    else if (k === 'lab' && go) { startLab(); }
    else if (k === 'guide' && go) { U.guideBack = 'settings'; U.screen = 'controls'; sfx('ok'); }
    else if (k === 'upd' && go) { if (!n) { U.upd.msg = 'ANDROID APP ONLY'; sfx('hurt'); } else if (!U.upd.busy) { U.upd.busy = true; U.upd.msg = 'CHECKING...'; sfx('ok'); n.update(); } }
    else if (k === 'auto' && n) { const inf = updInfo(); n.setAuto(!(inf && inf.auto)); updInfo(); sfx('menu'); }
  }
  if (Input.pressed('block') || Input.pressed('start') || Input.pressed('select')) {
    if (U.tuneOn) { U.tuneOn = false; MSE.setWorld('default'); MSE.stop(); }
    if (U.setCat >= 0) { U.setCur = U.setCat; U.setCat = -1; } else { U.screen = U.setBack || 'title'; U.setBack = null; }
    sfx('menu');
  }
}
// ---------- online: name, rooms, leaderboard ----------
const EDCH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function edStart(f, str, max, chars) { U.ed = { f, s: (str || '').split('').slice(0, max), i: Math.max(0, Math.min((str || '').length, max - 1)), max, chars: chars || EDCH }; }
function edUpdate() { // returns 'ok' | 'cancel' | null
  const e = U.ed; while (e.s.length <= e.i) e.s.push(e.chars[1]);
  const ci = Math.max(0, e.chars.indexOf(e.s[e.i]));
  if (Input.pressed('up')) { e.s[e.i] = e.chars[(ci + 1) % e.chars.length]; sfx('menu'); }
  if (Input.pressed('down')) { e.s[e.i] = e.chars[(ci + e.chars.length - 1) % e.chars.length]; sfx('menu'); }
  if (Input.pressed('right')) { e.i = Math.min(e.max - 1, e.i + 1); sfx('menu'); }
  if (Input.pressed('left')) { e.i = Math.max(0, e.i - 1); sfx('menu'); }
  if (Input.pressed('attack') || Input.pressed('start')) { sfx('ok'); return 'ok'; }
  if (Input.pressed('block') || Input.pressed('select')) { sfx('menu'); return 'cancel'; }
  return null;
}
function edText() { const e = U.ed; return e.s.join('').replace(/ +$/, ''); }
function drawEd(x, y, pal) { const e = U.ed; for (let i = 0; i < e.max; i++) { const ch = e.s[i] || ' ', sel = i === e.i; rectF(sel ? pal[2] : pal[1], x + i * 22, y - 3, 20, 24); T2(ch === ' ' ? '_' : ch, x + i * 22 + 2, y, sel ? 0 : 2, 2, pal); } }
function onStatus() { const O = ONLINE; return O.state === 'ready' ? 'CONNECTED  LV ' + (O.profile.level || 1) + '  XP ' + (O.profile.xp || 0) : O.state === 'connecting' ? 'CONNECTING...' : 'OFFLINE ' + (O.err || '').slice(0, 28).toUpperCase(); }
function drawOnline() {
  const pal = WORLDS[U.world].pal; page(U.world, 'ONLINE', 104, 40, 560, 446); T2(onStatus(), VW / 2, 134, 1, 1, pal, 'c');
  const rows = [['NAME', ONLINE.name()], ['HOST A ROOM', ''], ['JOIN A ROOM', ''], ['LEADERBOARD', ''], ['RECONNECT', '']];
  rows.forEach((r, i) => { const y = 170 + i * 44, sel = U.onCur === i; if (sel) rectF(pal[1], 124, y - 6, 520, 32); T2((sel ? '>' : ' ') + r[0], 138, y, sel ? 0 : 2, 2, pal); if (!(U.ed && U.ed.f === 'name' && i === 0) && !(U.ed && U.ed.f === 'code' && i === 2)) T2(r[1], 630, y, sel ? 0 : 1, 2, pal, 'r'); });
  if (U.ed) { const y = U.ed.f === 'name' ? 170 : 170 + 88; drawEd(U.ed.f === 'name' ? 400 : 520, y, pal); T2('UP/DOWN: LETTER  LEFT/RIGHT: MOVE  A: OK  B: CANCEL', VW / 2, 410, 1, 1, pal, 'c'); }
  else { T2(U.onMsg || 'PLAY WITH FRIENDS ON ANY DEVICE', VW / 2, 400, 1, 1, pal, 'c'); T2('A: SELECT   B: BACK', VW / 2, 440, 1, 1, pal, 'c'); }
}
function updateOnline() {
  if (U.ed) { const r = edUpdate(); if (r === 'ok') { const v = edText(); if (U.ed.f === 'name') { ONLINE.setName(v || 'WARRIOR'); U.ed = null; } else if (v.length === 4) { U.ed = null; openLobby(v, false); } else U.onMsg = 'ROOM CODES ARE 4 LETTERS'; } else if (r === 'cancel') U.ed = null; return; }
  const d = menuNav(); if (d) { U.onCur = (U.onCur + d + 5) % 5; sfx('menu'); }
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'play'; sfx('menu'); return; }
  if (Input.pressed('attack') || Input.pressed('start')) {
    if (U.onCur === 0) { edStart('name', ONLINE.name() === 'WARRIOR' ? '' : ONLINE.name(), 12); sfx('ok'); }
    else if (U.onCur === 1) { openLobby(ONLINE.code(), true); sfx('ok'); }
    else if (U.onCur === 2) { edStart('code', '', 4, ' ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(1)); U.ed.chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; U.ed.s = ['A', 'A', 'A', 'A']; U.ed.i = 0; sfx('ok'); }
    else if (U.onCur === 3) { U.screen = 'board'; U.bd = { m: 0, w: U.world, rows: null, busy: false, err: '' }; loadBoard(); sfx('ok'); }
    else { U.onMsg = 'RECONNECTING...'; ONLINE.connect().then(() => U.onMsg = ONLINE.state === 'ready' ? 'CONNECTED' : 'STILL OFFLINE - CHECK WI-FI'); sfx('ok'); }
  }
}
function openLobby(code, host) {
  U.lobby = { code, host, st: 'connecting', members: {}, msg: '' };
  const R = ONLINE.join(code, { status: s => { U.lobby.st = s; if (s === 'open') R.track({ name: ONLINE.name(), cls: U.sel, ts: Date.now(), lv: (ONLINE.profile && ONLINE.profile.level) || 1 }); }, members: m => { U.lobby.members = Object.assign({}, m); } });
  U.screen = 'lobby';
}
function lobbyList() { const L = U.lobby, me = ONLINE.uid(); return Object.entries(L.members).sort((a, b) => (a[1].ts || 0) - (b[1].ts || 0) || (a[0] < b[0] ? -1 : 1)).map(([k, m], i) => ({ id: k, me: k === me, host: i === 0, name: m.name || 'WARRIOR', lv: m.lv || 1 })); }
function drawLobby() {
  const pal = WORLDS[U.world].pal, L = U.lobby; page(U.world, 'ROOM', 104, 40, 560, 446); T2(L.code, VW / 2, 124, 0 === 1 ? 0 : 2, 5, pal, 'c');
  const st = L.st === 'open' ? 'CONNECTED' : L.st === 'reconnecting' ? 'RECONNECTING...' : L.st === 'error' ? 'ROOM ERROR' : 'CONNECTING...'; T2(st, VW / 2, 176, L.st === 'open' ? 2 : 1, 1, pal, 'c');
  const list = lobbyList(); list.slice(0, 6).forEach((m, i) => { const y = 210 + i * 30; rectF(pal[1], 134, y - 4, 500, 26); T2((m.host ? '* ' : '  ') + m.name + (m.me ? ' (YOU)' : ''), 146, y, m.me ? 2 : 1, 2, pal); T2('LV ' + m.lv, 620, y, 1, 2, pal, 'r'); });
  if (!list.length) T2('WAITING FOR WARRIORS...', VW / 2, 250, 1, 2, pal, 'c');
  T2('SHARE THE CODE. FRIENDS: INTERNET PLAY > JOIN A ROOM', VW / 2, 400, 1, 1, pal, 'c'); T2('LIVE MATCHES ARE THE NEXT BUILD', VW / 2, 418, 1, 1, pal, 'c'); T2('B: LEAVE', VW / 2, 446, 1, 1, pal, 'c');
}
function updateLobby() { if (Input.pressed('block') || Input.pressed('select')) { ONLINE.leave(); U.screen = 'online'; sfx('menu'); } }
function loadBoard() { const b = U.bd; b.busy = true; b.err = ''; b.rows = null; const tag = b.m + ':' + b.w; b.tag = tag; ONLINE.board(MODES[b.m].id, b.w, 10).then(r => { if (b.tag === tag) { b.rows = r; b.busy = false; } }).catch(e => { if (b.tag === tag) { b.err = 'NO CONNECTION'; b.busy = false; } }); }
function drawBoard() {
  const pal = WORLDS[U.world].pal, b = U.bd; page(U.world, 'LEADERBOARD', 104, 36, 560, 454);
  T2('< ' + MODES[b.m].name + ' >', VW / 2, 112, 2, 2, pal, 'c'); T2('^ ' + WORLDS[b.w].name + ' v', VW / 2, 142, 1, 2, pal, 'c');
  if (b.busy) T2('LOADING...', VW / 2, 260, 1, 2, pal, 'c'); else if (b.err) T2(b.err, VW / 2, 260, 1, 2, pal, 'c'); else if (b.rows && !b.rows.length) T2('NO SCORES YET - BE THE FIRST', VW / 2, 260, 1, 2, pal, 'c');
  else if (b.rows) b.rows.forEach((r, i) => { const y = 182 + i * 26; if (r.name === ONLINE.name()) rectF(pal[1], 134, y - 3, 500, 22); T2((i + 1) + '. ' + r.name, 146, y, i < 3 ? 2 : 1, 2, pal); T2(String(r.score), 620, y, i < 3 ? 2 : 1, 2, pal, 'r'); });
  T2('B: BACK', VW / 2, 462, 1, 1, pal, 'c');
}
function updateBoard() {
  const b = U.bd; let ch = false;
  if (Input.pressed('left')) { b.m = (b.m + MODES.length - 1) % MODES.length; ch = true; } if (Input.pressed('right')) { b.m = (b.m + 1) % MODES.length; ch = true; }
  if (Input.pressed('up')) { b.w = (b.w + 1) % WORLDS.length; ch = true; } if (Input.pressed('down')) { b.w = (b.w + WORLDS.length - 1) % WORLDS.length; ch = true; }
  if (ch) { sfx('menu'); loadBoard(); }
  if (Input.pressed('block') || Input.pressed('select') || Input.pressed('start')) { U.screen = 'online'; sfx('menu'); }
}
function postResult() {
  U.post = ''; if (G.teams) return;   // the leaderboard compares warriors who fought alone
  if (G.auto || (G.quick && (QUICK.d !== 1 || QUICK.t !== 1))) return; const p = G.players.find(q => !q.ai); if (!p) return;
  U.post = 'POSTING SCORE...';
  ONLINE.submit({ mode: G.mode, world: G.worldIdx, warrior: p.cls, score: p.score }).then(r => { U.post = r ? ('SCORE POSTED  +' + r.gain + ' XP  LV ' + r.level + (r.up ? '  LEVEL UP!' : '')) : 'OFFLINE - SCORE NOT POSTED'; }).catch(() => { U.post = 'OFFLINE - SCORE NOT POSTED'; });
}
// ---------- QUEST MODE: character slots and sheet ----------
function updateQuest() {
  const d = menuNav(); if (d) { U.qCur = (U.qCur + d + 4) % 4; sfx('menu'); }
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = U.qBack || 'title'; sfx('menu'); return; }
  if (Input.pressed('attack') || Input.pressed('start')) {
    if (U.qCur === 3) { U.screen = U.qBack || 'title'; sfx('menu'); }
    else if (Characters.get(U.qCur)) { U.qSlot = U.qCur; U.screen = 'qsheet'; U.qs = { cur: 0, del: 0 }; sfx('ok'); }
    else { U.qNew = U.qCur; U.selFrom = 'quest'; U.screen = 'select'; U.stage = 0; sfx('ok'); }
  }
}
function updateQSheet() {
  const p = Characters.get(U.qSlot), s = U.qs || (U.qs = { cur: 0, del: 0 }); if (!p) { U.screen = 'quest'; return; }
  const d = menuNav(); if (d) { s.cur = (s.cur + d + 5) % 5; s.del = 0; sfx('menu'); }
  const h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0);
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'quest'; sfx('menu'); return; }
  if (h && s.cur === 1) { U.world = (U.world + h + WORLDS.length) % WORLDS.length; U.tseed = Math.floor(Math.random() * 99999) + 1; sfx('menu'); }
  if (h && s.cur === 2) { const ok = Experience.unlockedCostumes(p); let c = p.cos; for (let k = 0; k < 4; k++) { c = (c + h + 4) % 4; if (ok[c]) break; } if (c !== p.cos) { p.cos = c; SaveManager.save(); sfx('menu'); } }
  if (Input.pressed('attack') || Input.pressed('start')) {
    if (s.cur === 0) openKeep(U.qSlot);
    else if (s.cur === 1) { QuestSession.begin(U.qSlot); startMatch({ cls: p.cls, cos: p.cos, quest: true }); }
    else if (s.cur === 3) { if (s.del) { Characters.remove(U.qSlot); U.screen = 'quest'; sfx('hurt'); } else { s.del = 1; sfx('menu'); } }
    else if (s.cur === 4) { U.screen = 'quest'; sfx('menu'); }
  }
}
function drawQSheet() {
  const pal = WORLDS[U.world].pal, p = Characters.get(U.qSlot), s = U.qs || { cur: 0, del: 0 }; if (!p) return;
  page(U.world, '', 84, 40, 600, 464);
  const need = Experience.need(p.level), ok = Experience.unlockedCostumes(p), hp = Experience.maxhp(p.level);
  ctx.drawImage(selSprite(p.cls, p.cos, pal), 112, 62, 64, 64);
  T2(p.name, 196, 66, 2, 3, pal); T2('LEVEL ' + p.level + (p.level >= QCFG.maxLevel ? '  MAX' : ''), 196, 98, 1, 2, pal);
  const bw = 300; rectF(pal[1], 196, 122, bw, 10); rectF(pal[0], 197, 123, bw - 2, 8); if (isFinite(need)) rectF(pal[2], 197, 123, Math.round((bw - 2) * p.xp / need), 8);
  T2(isFinite(need) ? 'XP ' + p.xp + ' / ' + need : 'XP MAX', 506, 122, 1, 1, pal);
  const L = [['HEARTS', hp / 2], ['SKILL POINTS', p.sp], ['GOLD', p.gold], ['KILLS', p.stats.kills], ['MATCHES', p.stats.matches], ['MONSTERS SEEN', Object.keys(SaveManager.data.meta.bestiary).length]];
  L.forEach((r, i) => { const x = 112 + (i % 2) * 280, y = 156 + Math.floor(i / 2) * 22; T2(r[0], x, y, 2, 1, pal); T2(String(r[1]), x + 240, y, 2, 1, pal, 'r'); });
  T2('COSTUMES', 112, 232, 1, 1, pal);
  for (let k = 0; k < 4; k++) { const x = 112 + k * 140; T2((ok[k] ? 'I'.repeat(k + 1).replace('IIII', 'IV') : 'LV ' + QCFG.costumeLevels[k] + (k === 3 ? '+' : '')) + (ok[k] && p.cos === k ? ' *' : ''), x, 248, ok[k] ? 2 : 1, 1, pal); }
  const rows = [['ENTER MYSTIC KEEP', p.fw ? p.fw.name : 'NEW CAMPAIGN'], ['SPARRING MATCH', WORLDS[U.world].name], ['COSTUME', COSTUMES[p.cls][p.cos]], [s.del ? 'PRESS A AGAIN TO DELETE' : 'DELETE WARRIOR', ''], ['BACK', '']];
  rows.forEach((r, i) => { const y = 272 + i * 28, sel = s.cur === i; if (sel) rectF(pal[1], 100, y - 5, 568, 26); T2((sel ? '>' : ' ') + r[0], 116, y, sel ? 0 : 2, 2, pal); if (r[1]) T2(r[1], 650, y, sel ? 0 : 1, 1, pal, 'r'); });
  T2('LEVELS, SKILLS AND GEAR COUNT IN QUEST MODE ONLY', VW / 2, 420, 1, 1, pal, 'c');
  T2('ARCADE MODES NEVER USE YOUR LEVEL', VW / 2, 436, 1, 1, pal, 'c');
  T2(SaveManager.err || 'D-PAD: MOVE   LEFT/RIGHT: CHANGE   A: OK   B: BACK', VW / 2, 466, 1, 1, pal, 'c');
}
function drawControls() {
  const pal = WORLDS[U.world].pal;
  page(U.world, 'CONTROLS', 104, 28, 560, 484);
  const rows = [['D-PAD / STICK', 'MOVE'], ['A', 'MAIN ATTACK  HOLD: CHARGE'], ['X', 'SPECIAL  HOLD: BIG/ULT'], ['B', 'ALTERNATE ITEM / WEAPON'], ['Y', 'USE / OPEN'], ['LT', 'DEFEND'], ['RT', 'TAP: SWITCH TARGET  HOLD: LOCK ON'], ['R1', 'AUTO LOCK-ON: ON / OFF'], ['LT + TARGET', 'GUARD STANCE: HEAVY DEFENSE'], ['L1', 'COMPANION ORDER'], ['START', 'ZOOM'], ['SELECT', 'MENU'], ['R STICK', 'LEFT/RIGHT: SWITCH WARRIOR / WEAPON'], ['STICK CLICK', 'QUEST: SWITCH WARRIOR'], ['KEYBOARD', 'ARROWS  Z X C V  G LOCK  H TARGET'], ['IN MENUS', 'A OK  B BACK  START OK']];
  rows.forEach((r, i) => { T2(r[0], 130, 86 + i * 22, 2, 2, pal); T2(r[1], 300, 86 + i * 22, 1, textW(r[1], 2) > 360 ? 1 : 2, pal); });
  T2(Input.padName() ? 'PAD: ' + Input.padName().replace(/\(.*\)/, '').slice(0, 34).toUpperCase() : 'NO GAMEPAD - PRESS ANY BUTTON', VW / 2, 458, 1, 1, pal, 'c'); T2('B / START: BACK', VW / 2, 484, 1, 2, pal, 'c');
}
function selSprite(cls, cos, pal, dir) { return Spr.get('warrior', [pal[0], PCOL[0], pal[2]], { cls, cos, dir: dir === undefined ? 2 : dir, frame: Math.floor(U.menuT * 3) % 2 }); }
const stagePauseRows = () => G.adv ? Adventure.pauseRows().map(r => r[0]) : stagePauseRows_();
const stageDone = () => Vaults.menu() || !!(G.hunt && G.stage && G.hunt.met && !G.over);
const stagePauseRows_ = () => ['RESUME'].concat(stageDone() ? ['FINISH STAGE'] : [], 'SWITCH WARRIOR', 'ORDERS: ' + ORDERS[G.order], 'SETTINGS', tabletScreen() ? [] : ['HUD: ' + hudName()], 'LEAVE STAGE', U.quitAll ? 'PRESS A AGAIN TO GIVE UP' : 'ABANDON EXPEDITION');
function updateStagePause() {
  if (G.adv) return Adventure.updatePause();
  const more = stageDone() ? 1 : 0, d = menuNav(); if (d) { U.pauseCur = (U.pauseCur + d + 7 + more) % (7 + more); U.quitAll = 0; sfx('menu'); }
  if (Input.pressed('start') || Input.pressed('block')) { U.screen = 'game'; return; }
  const row = more && U.pauseCur ? U.pauseCur === 1 ? -1 : U.pauseCur - 1 : U.pauseCur;   // FINISH STAGE slips in second
  if (row === 4 && (Input.pressed('left') || Input.pressed('right'))) { toggleHud(); return; }
  if (!Input.pressed('attack')) return;
  if (row === 0) U.screen = 'game';
  else if (row === -1) { G.finishNow = true; U.screen = 'game'; }
  else if (row === 1) { Expedition.switchNext(); U.screen = 'game'; }
  else if (row === 2) Expedition.order();
  else if (row === 3) { openPauseSettings(); return; }
  else if (row === 4) { toggleHud(); return; }
  else if (row === 5) openRoad();
  else if (!U.quitAll) U.quitAll = 1;
  else { U.quitAll = 0; G.over = true; Expedition.close(false, {}); U.keep = null; openKeep(U.qSlot); }
  sfx('ok');
}
function openPauseSettings() { U.setBack = 'pause'; U.setCat = -1; U.setCur = 0; U.screen = 'settings'; sfx('ok'); }
function drawPause() {
  const pal = G.pal; ctx.save(); ctx.translate(Math.round((SW - VW) / 2), Math.round((VH - 544) / 2)); try { drawPauseBox(pal); } finally { ctx.restore(); }
}
const pauseRows = () => [['resume', 'RESUME'], ...(G.teams && !G.tv && G.teams[G.players[G.me || 0].team].order !== undefined && Teams.crew(G.players[G.me || 0].team).some(p => p.ai) ? [['order', 'ORDER: ' + WARORDERS[G.teams[G.players[G.me || 0].team].order]]] : []), ['settings', 'SETTINGS'], ...(tabletScreen() ? [] : [['hud', 'HUD: ' + hudName()]]), ['quit', !G.champ ? 'QUIT MATCH' : U.quitAll ? 'PRESS A AGAIN TO FORFEIT' : 'FORFEIT THE TRIAL']];
function drawPauseBox(pal) {
  if (G.stage) { box(214, 100, 340, 330, pal); T2('MENU', VW / 2, 114, 2, 3, pal, 'c'); const gap = G.adv ? 29 : 34; if (G.hunt && stageDone()) T2('THE APPRAISAL MAY STILL FALL SHORT OF ' + G.goal.need, VW / 2, 141, 2, 1, pal, 'c'); else if (Vaults.menu()) T2('IF ALL FALL BEFORE YOU FINISH, THE STAGE IS LOST', VW / 2, 141, 2, 1, pal, 'c'); stagePauseRows().forEach((s, i) => { const y = 158 + i * gap, sel = U.pauseCur === i; if (sel) rectF(pal[1], 228, y - 5, 312, 26); T2((sel ? '>' : ' ') + s, 240, y, sel ? 0 : 2, 2, pal); }); return; } box(244, 140, 280, 240, pal); T2('MENU', VW / 2, 156, 2, 4, pal, 'c');
  pauseRows().forEach(([, s], i, L) => { const y = 216 + i * (L.length > 4 ? 30 : 34), sel = U.pauseCur === i; if (sel) rectF(pal[1], 258, y - 5, 252, 26); T2((sel ? '>' : ' ') + s, 270, y, sel ? 0 : 2, 2, pal); });
}
// championship standings between rounds, and the podium at the end
function drawSeries(s) {
  const order = [0, 1, 2, 3].sort((a, b) => s.pts[b] - s.pts[a]), top = s.pts[order[0]], champs = order.filter(i => s.pts[i] === top), t = Verdict.time();
  const tag = i => 'P' + (i + 1) + ' ' + CLASSES[G.players[i].cls].name, won = champs.some(i => !G.players[i].ai);
  const v = s.done ? { kind: won ? 'win' : 'lose', word: won ? 'VICTORY' : 'DEFEAT', sub: champs.length > 1 ? 'TIED AT THE TOP' : tag(champs[0]) + ' IS CHAMPION' } : Verdict.of(G), pal = Verdict.pal(v.kind);
  Verdict.back(v.kind, t); Verdict.word(v, t, 16, 9);
  if (s.done) {
    Verdict.line(v.sub, VW / 2, 94, 700, 2, 3, pal, 'c');
    [[1, 204, 108], [0, 384, 148], [2, 564, 80]].forEach(([place, x, h]) => { const i = order[place], base = 400; rectF(pal[1], x - 76, base - h, 152, h); rectF(pal[2], x - 76, base - h, 152, 5); Verdict.warrior(G.players[i], x, base - h - 76, place ? 64 : 76, v.kind === 'win' && !place ? 'win' : 'place', t, !place); T2(String(s.pts.filter(n => n > s.pts[i]).length + 1), x, base - h + 16, 0, 4, pal, 'c'); Verdict.line(tag(i), x, 408, 170, 2, 2, pal, 'c'); T2(s.pts[i] + ' PTS', x, 430, 1, 2, pal, 'c'); });
    const r = s.record; Verdict.line('4TH  ' + tag(order[3]) + '  ' + s.pts[order[3]] + ' PTS', VW / 2, 450, 720, 2, 2, pal, 'c'); if (r) Verdict.line((r.fresh ? 'NEW RECORD!  ' : '') + 'BEST ' + r.best + ' PTS   WON ' + r.won + ' OF ' + r.played, VW / 2, 472, 720, 2, 2, pal, 'c');
    T2('A: CONTINUE', VW / 2, 500, 2, 2, pal, 'c'); return;
  }
  Verdict.line('ROUND ' + s.r + ' OF ' + s.n + '  -  ' + MODES.find(m => m.id === G.mode).name + (v.sub ? '  -  ' + v.sub : ''), VW / 2, 92, 720, 2, 2, pal, 'c');
  order.forEach((i, n) => { const y = 126 + n * 70, p = G.players[i]; rectF(s.pts[i] === top ? pal[2] : pal[1], 48, y, 672, 62); rectF(pal[0], 51, y + 3, 666, 56); rectF(PCOL[i], 58, y + 10, 8, 42); Verdict.warrior(p, 100, y + 7, 46, 'place', t); T2((n + 1) + '. ' + tag(i), 140, y + 10, 2, 2, pal); T2((s.pts[i] === top ? 'LEADER' : (top - s.pts[i]) + ' BEHIND') + '   THIS ROUND +' + s.gain[i], 140, y + 36, 1, 2, pal); T2(String(s.pts[i]), 700, y + 18, 2, 4, pal, 'r'); });
  if (s.order) Verdict.line('NEXT: ' + MODES.find(m => m.id === s.order[s.r]).name + '  -  ' + WORLDS[s.worlds[s.r]].name, VW / 2, 420, 720, 2, 2, pal, 'c');
  T2('A: ROUND ' + (s.r + 1), VW / 2, 500, 2, 2, pal, 'c');
}
function drawResults() {
  if (G.teams) return Teams.standings();
  if (G.hunt && G.hunt.result && Hunter.showing()) return Hunter.appraisal();
  if (G.quick && U.series && U.series.n > 1) return drawSeries(U.series);
  // one screen: how it ended, who it happened to, and the standings
  const v = Verdict.of(G), pal = Verdict.pal(v.kind), t = Verdict.time(), r = G.ranking || [], win = v.kind === 'win';
  Verdict.back(v.kind, t); Verdict.word(v, t, 16, 10);
  Verdict.line(v.sub + (G.ms && !G.failed ? '  (' + G.ms + ')' : ''), VW / 2, 98, 720, 2, 3, pal, 'c');
  const hero = win && G.winner && !G.winner.ai ? G.winner : v.me;
  Verdict.warrior(hero, VW / 2, 158, 78, v.kind, t, win);
  if (win && G.mode === 'survival') G.players.filter(p => p.alive && p !== hero).forEach((p, i) => Verdict.warrior(p, VW / 2 + (i % 2 ? 1 : -1) * (110 + (i >> 1) * 90), 174, 62, 'win', t + i + 1));
  if (!win && G.winner && G.winner !== v.me) { Verdict.warrior(G.winner, 640, 166, 56, 'place', t, true); Verdict.line('THE VICTOR', 640, 232, 150, 1, 1, pal, 'c'); }
  r.forEach((p, i) => {
    const y = 254 + i * 49, mine = p === v.me; rectF(mine ? pal[2] : pal[1], 84, y, 600, 46); rectF(pal[0], 86, y + 2, 596, 42); rectF(G.pcolors ? colOf(p) : pal[2], 94, y + 9, 8, 28);
    T2((G.rush && G.rush.places ? G.rush.places[p.id] : i + 1) + '. ' + (G.champ ? (p.id ? p.band.replace(/^THE /, '') : 'YOU') : 'P' + (p.id + 1)) + ' ' + CLASSES[p.cls].name, 114, y + 7, 2, 2, pal); T2(String(G.ms ? p.ms : p.score), 670, y + 12, 2, 3, pal, 'r');
    Verdict.line(G.rush ? Vaults.line(p) : G.jail ? Jail.result(p) : G.royale ? Royale.result(p) : 'KILLS ' + p.stats.kills + '  CHESTS ' + p.stats.chests + '  SECRETS ' + p.stats.secrets + (p.escaped ? '  ESCAPED' : ''), 114, y + 30, 440, 1, 1, pal);
  });
  if (G.quest && QuestSession.cur) { const S = QuestSession.cur; Verdict.line('QUEST  +' + S.xp + ' XP   +' + S.gold + ' GOLD' + (S.lost ? '  (LOST ' + S.lost + ')' : '') + (S.levels.length ? '   LEVEL UP! LV ' + S.p.level : ''), VW / 2, 456, 720, 2, 2, pal, 'c'); }
  else if (U.post) Verdict.line(U.post, VW / 2, 456, 720, 2, 2, pal, 'c');
  T2('A: CONTINUE', VW / 2, 496, 2, 2, pal, 'c'); T2('SEED ' + G.seed, VW / 2, 520, 1, 1, pal, 'c');
}

// ---------- flow ----------
function startMatch(extra) {
  const o = Object.assign({ cls: U.sel, cos: U.cos, world: U.world, mode: MODES[U.mode].id, pcolors: U.pcolors, seed: 0, runes: DISP.runes !== 0 }, extra || {});
  if (U.lastWorld !== o.world) { Spr.cache.clear(); U.lastWorld = o.world; }   // drop the previous world's palette variants
  newGame(o); initLayer(); sfx('ok'); if (o.auto || o.lab || o.adv) U.screen = 'game'; else startVersus();
}
// ---------- adaptive music director ----------
U.tuneS = 'intro';
let musicT = 0, comT = 0, comUntil = 0;
function musicTick(dt) {
  musicT -= dt; if (musicT > 0) return; musicT = .25;
  if (U.screen === 'settings' && U.tuneOn) return;
  if (U.screen === 'jukebox') return;
  let st = 'menu';
  const s = U.screen;
  if (s === 'select') st = 'select';
  else if (s === 'board' || s === 'mystics') st = 'hall';
  else if (s === 'versus') { MSE.setWorld('w' + G.worldIdx); st = 'intro'; }
  else if (s === 'game' && !G.over && G.players.some(p => p.aw && p.alive && !p.escaped)) { MSE.setWorld('w' + G.worldIdx); st = 'awaken'; }   // one theme however many are awake
  else if (s === 'game' || s === 'pause' || s === 'results' || Adventure.paging()) {
    MSE.setWorld('w' + G.worldIdx);
    const hum = G.players.filter(p => !p.ai && p.alive && !p.escaped); const watch = hum.length ? hum : G.players.filter(p => p.alive && !p.escaped);
    const left = G.dur + G.bonusTime - G.time;
    if (G.over) st = Verdict.of(G).kind === 'lose' ? 'defeat' : 'victory';
    else if (s === 'results') st = 'results';
    else if (G.time < 1.2) st = 'intro';
    else if (G.siege && G.siege.act === 3 && !G.siege.born) { if (MSE.state() !== 'off') MSE.stop(); return; }   // silence before the lord arrives
    else if (G.siege && G.siege.born) st = 'boss';
    else {
      const near = (r) => G.enemies.some(e => e.st !== 'dormant' && watch.some(p => Math.abs(p.x - e.x) + Math.abs(p.y - e.y) < r * TS));
      const boss = G.enemies.some(e => e.guardian && watch.some(p => Math.abs(p.x - e.x) + Math.abs(p.y - e.y) < (e.lurk ? 5 : 11) * TS));
      const alive = G.players.filter(p => !p.out).length;
      if (G.mode === 'last' && alive <= 2 || G.lms && G.lms.phase === 2) st = 'showdown';
      else if (G.seals && G.seals.act === 3 || G.jail && G.jail.run >= 0 || G.brk && G.brk.lock) st = 'escape'; else if (boss) st = 'boss';
      else if (left < 40 && G.mode !== 'last' || G.seals && G.seals.act === 3) st = 'escape';
      else if (near(6)) { st = 'combat'; comUntil = G.time + 5; }
      else if (G.time < comUntil) st = 'combat';
      else st = 'explore';
    }
    if (s === 'pause' || Adventure.paging()) st = MSE.state() || 'explore';
  }
  MSE.setState(st);
}
function updateUI(dt) {
  U.menuT += dt; try { musicTick(dt); } catch (e) { }
  if (U.screen === 'title') U.introT = U.introT === undefined ? 0 : U.introT + dt; else U.introT = 9;
  if (U.screen !== 'title') Front.drop();
  if (MENUS[U.screen]) { updateMenu();
  } else if (U.screen === 'next') { NextFight.update();
  } else if (U.screen === 'teamsel') { TeamSel.update();
  } else if (U.screen === 'world') { WorldSel.update();
  } else if (U.screen === 'trove') { Trove.update();
  } else if (U.screen === 'quick') { updateQuick();
  } else if (U.screen === 'quest') { updateQuest();
  } else if (U.screen === 'qsheet') { updateQSheet();
  } else if (U.screen === 'keep') { updateKeep(dt);
  } else if (U.screen === 'hq') { updateHQ(dt);
  } else if (U.screen === 'camp') { updateCamp();
  } else if (U.screen === 'advmap') { Adventure.updateMap();
  } else if (U.screen === 'settings') { updateSettings();
  } else if (U.screen === 'online') { updateOnline();
  } else if (U.screen === 'lobby') { updateLobby();
  } else if (U.screen === 'board') { updateBoard();
  } else if (U.screen === 'mystics') { Mystics.update();
  } else if (U.screen === 'controls') { if (Input.pressed('block') || Input.pressed('start') || Input.pressed('select') || Input.pressed('attack')) { U.screen = U.guideBack || 'title'; U.guideBack = null; sfx('menu'); } }
  else if (U.screen === 'select') {
    if (U.qNew !== null && U.qNew !== undefined) updateSelectQuest(); else Showcase.update(dt);
  } else if (U.screen === 'versus') { updateVersus(dt);
  } else if (U.screen === 'game') {
    if (G.lab && updateLab()) return;
    if (G.stage && G.coop) { if (Input.pressed('swchar')) Expedition.switchNext(); else if (Input.pressed('nextw')) Expedition.switchNext(); else if (Input.pressed('prevw')) Expedition.switchPrev(); if (Input.pressed('orup')) Expedition.order(-1); else if (Input.pressed('ordn')) Expedition.order(1); }
    else if (G.coop && (Input.pressed('nextw') || Input.pressed('prevw'))) Expedition.switchNext();
    else if (G.teams && !G.stage && !G.tv) { const p = G.players[G.me || 0]; if (Input.pressed('orup')) Teams.command(p, -1); else if (Input.pressed('ordn')) Teams.command(p, 1); }
    if (Input.pressed('select')) { U.zoom = (U.zoom + 1) % ZOOMS.length; U.zoomMsg = 1.2; try { localStorage.setItem('mm_zoom', U.zoom); } catch (e) { } sfx('menu'); }
    if (Input.pressed('start')) { U.screen = 'pause'; U.pauseCur = 0; sfx('menu'); return; }
    updateGame(dt);
    if (G.over && G.endT > 1.6 && G.stage && (G.hunt || G.teams)) { U.screen = 'results'; return; }
    if (G.over && G.endT > 2.2 && G.stage) return stageOver();
    if (G.over && G.endT > 2.2 && G.champ) { U.screen = 'results'; Champ.finish(); return; }   // a champion's trial: nothing is posted to any board
    if (G.over && G.endT > 2.2) { U.screen = 'results'; if (G.quest) QuestSession.finish(G); scoreRound(); postResult(); }
  } else if (U.screen === 'pause') {
    if (G.stage) return updateStagePause();
    const R = pauseRows(), k = R[U.pauseCur = Math.min(U.pauseCur, R.length - 1)][0], d = menuNav(); if (d) { U.pauseCur = (U.pauseCur + d + R.length) % R.length; U.quitAll = 0; sfx('menu'); return; }
    if (Input.pressed('start') || Input.pressed('block')) { U.screen = 'game'; }
    if (k === 'order' && (Input.pressed('left') || Input.pressed('right') || Input.pressed('attack'))) { Teams.command(G.players[G.me || 0], Input.pressed('left') ? -1 : 1); return; }
    if (k === 'hud' && (Input.pressed('left') || Input.pressed('right'))) { toggleHud(); return; }
    if (Input.pressed('attack')) { if (k === 'resume') U.screen = 'game'; else if (k === 'settings') { openPauseSettings(); return; } else if (k === 'hud') { toggleHud(); return; } else if (G.champ && !U.quitAll) { U.quitAll = 1; sfx('menu'); return; } else { if (G.champ) { U.quitAll = 0; Champ.finish(true); openReport(); } else if (G.quest) { QuestSession.finish(G); U.screen = 'qsheet'; } else { U.screen = G.quick ? 'quick' : 'title'; U.series = null; if (G.quick) ModeSelect.open(); } } sfx('ok'); }
  } else if (U.screen === 'results') {
    if (G.teams) { if (Input.pressed('attack') || Input.pressed('start')) Teams.press(); return; }
    if (G.hunt && G.hunt.result && Hunter.showing()) { if (Input.pressed('block')) { if (!Hunter.beat().done) Hunter.skip(); else if (!G.stage) return openMystics('results'); } else if (Input.pressed('left')) Hunter.back(); else if (Input.pressed('right')) Hunter.next(); else if (Input.pressed('attack') || Input.pressed('start')) Hunter.press(); return; }
    if (Input.pressed('attack') || Input.pressed('start')) leaveResults();
  }
}
function render() {
  KEEPPAL = U.world | 0;   // the keep and its pages wear the menus' world colours
  applyHudLayout(); ctx.imageSmoothingEnabled = false;
  HITS = [];
  switch (U.screen) {
    case 'title': case 'questmenu': case 'play': case 'quit': drawMenu(); break; case 'quick': drawQuick(); break; case 'teamsel': TeamSel.draw(); break; case 'world': WorldSel.draw(); break; case 'trove': Trove.draw(); break; case 'next': NextFight.draw(); break; case 'quest': drawQuest(); break; case 'qsheet': drawQSheet(); break; case 'keep': drawKeep(); break; case 'hq': drawHQ(); break; case 'camp': drawCamp(); break; case 'advmap': Adventure.drawMap(); break; case 'controls': drawControls(); break; case 'settings': drawSettings(); break; case 'online': drawOnline(); break; case 'lobby': drawLobby(); break; case 'board': drawBoard(); break; case 'mystics': Mystics.draw(); break; case 'select': drawSelect(); break;
    case 'versus': drawVersus(); break; case 'game': drawGame(); break; case 'pause': drawGame(); drawPause(); break; case 'results': drawGame(); drawResults(); break;
  }
  for (const h of HITS) h.scr = U.screen;
  menuFade();
}
let last = performance.now(), acc = 0, nextR = 0, rdt = 1 / 60, rdtR = 1 / 60, est = 1 / 75;
// ---- smooth presentation: the simulation runs at a fixed 60 Hz, the picture is interpolated between the last two steps,
//      so 144 Hz / 120 Hz / 75 Hz screens get a new position on every frame instead of repeated, uneven ones ----
const INTERP = [['players'], ['enemies'], ['projs']];
function snapPrev() { if (!G || U.screen !== 'game') return; for (const k of INTERP) { const a = G[k[0]]; if (a) for (let i = 0; i < a.length; i++) { const e = a[i]; e.px = e.x; e.py = e.y; } } }
let swapped = [];
function interpIn(al) {
  swapped.length = 0; if (!G || al >= 1 || U.screen !== 'game' || G.over) return;
  for (const k of INTERP) { const a = G[k[0]]; if (!a) continue; for (let i = 0; i < a.length; i++) { const e = a[i];
    if (e.px === undefined) continue; const dx = e.x - e.px, dy = e.y - e.py; if (dx === 0 && dy === 0) continue; if (dx > 24 || dx < -24 || dy > 24 || dy < -24) continue;   // teleports / respawns are not blended
    swapped.push(e, e.x, e.y); e.x = e.px + dx * al; e.y = e.py + dy * al; } }
}
function interpOut() { for (let i = 0; i < swapped.length; i += 3) { const e = swapped[i]; e.x = swapped[i + 1]; e.y = swapped[i + 2]; } swapped.length = 0; }
// a fault in one frame must never stop the game: the next frame is asked for before anything else is done. A fault that keeps
// coming back leads out to the title, where the warrior and their saves are still safe
let faults = 0, faultAt = 0, oops = 0;
function fault(e) {
  const now = performance.now(); faults = now - faultAt < 1000 ? faults + 1 : 1; faultAt = now;
  if (faults === 1) { try { console.error(e); const L = JSON.parse(localStorage.getItem('mm_errors') || '[]'), K = Array.isArray(L) ? L.slice(-9) : []; K.push({ at: new Date().toISOString(), screen: U.screen, mode: G && G.mode, what: String(e && e.stack || e).slice(0, 600) }); localStorage.setItem('mm_errors', JSON.stringify(K)); } catch (x) { } }
  try { for (let i = 0; i < 8; i++) ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } catch (x) { }
  if (faults >= 45 && U.screen !== 'title') { faults = 0; oops = 6; try { if (typeof LAN !== 'undefined' && LAN.role) lanLeave(); } catch (x) { } U.screen = 'title'; U.ed = null; U.qq = null; U.qNew = null; U.stage = 0; }
}
function frame(now) {
  requestAnimationFrame(frame);
  try { frameBody(now); } catch (e) { fault(e); }
  if (oops > 0) { oops -= rdt; try { ctx.save(); ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, 34); ctx.fillStyle = '#fff'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText('SOMETHING WENT WRONG. BACK AT THE TITLE; YOUR SAVE IS SAFE.', VW / 2, 23); ctx.restore(); } catch (x) { } }
}
function frameBody(now) {
  rdt = Math.min(.1, (now - last) / 1000); last = now;
  // screens that run at (about) 60 or 30 Hz: exactly 1 or 2 steps per refresh and draw the newest state, so no added delay and no skipped steps
  est += (Math.min(rdt, .05) - est) * .05;
  const lock = Math.abs(est - 1 / 60) < .001 || Math.abs(est - 1 / 30) < .002;
  if (lock) acc = Math.max(1, Math.min(4, Math.round(rdt * 60))) / 60 + 1e-9; else acc += rdt;
  while (acc >= 1 / 60) { acc -= 1 / 60; Input.update(); snapPrev(); updateUI(1 / 60); }
  let go = true;
  if (DISP.fps) { const iv = 1000 / DISP.fps; go = now >= nextR - 1.5; if (go) nextR = (now - nextR > 2 * iv) ? now + iv : nextR + iv; }   // drift-free pacing (the old test rounded a 60 fps cap down to ~48)
  if (go) { rdtR = Math.min(.1, Math.max(.001, (now - lastR) / 1000)); lastR = now; interpIn(lock ? 1 : acc * 60); try { render(); } finally { interpOut(); } }
}
let lastR = 0;
// touch overlay
(function () {
  const root = document.getElementById('touch'); if (!root) return;
  const show = () => { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); fit(); } };
  const hide = () => { if (document.body.classList.contains('touch')) { document.body.classList.remove('touch'); fit(); } };
  window.applyTouch = force => { if (DISP.touch === 'on') show(); else if (DISP.touch === 'off') { hide(); Input.src.touch.clear(); } else if (force) { if (Input.device() === 'touch') show(); else hide(); } };
  const back = () => { Input.use('touch'); show(); };
  let corner = [];   // escape hatch: triple-tap the top-left corner to bring the buttons back
  addEventListener('touchstart', e => {
    const t = e.touches && e.touches[0];
    if (t && t.clientX < 70 && t.clientY < 70) { const n = Date.now(); corner = corner.filter(x => n - x < 2000); corner.push(n); if (corner.length >= 3) { corner = []; DISP.touch = 'auto'; saveDisp(); back(); return; } }
    if (DISP.touch === 'off' || document.body.classList.contains('touch')) return;
    // a controller in charge keeps the screen clear: a touch only offers the buttons
    if (DISP.touch === 'auto' && Input.device() === 'pad' && typeof View !== 'undefined') View.offer(back); else back();
  }, { passive: true });
  Input.on((what, d) => { if (what === 'device' && d !== 'touch' && DISP.touch === 'auto' && document.body.classList.contains('touch')) { hide(); if (window.Modern) Modern.drop(); } });
  // AUTO: a controller, keyboard or the handheld's own buttons take over and the on-screen buttons disappear
  setInterval(() => { if (DISP.touch === 'auto' && document.body.classList.contains('touch') && (Input.src.kb.size || Input.src.nat.size || Input.src.pad.size)) { hide(); if (window.Modern) Modern.drop(); } }, 250);
  setTimeout(() => window.applyTouch && window.applyTouch(false), 0);
  root.querySelectorAll('[data-b]').forEach(el => {
    const b = el.dataset.b; const on = e => { e.preventDefault(); Input.src.touch.add(b); Sfx.unlock(); el.classList.add('on'); }; const off = e => { e.preventDefault(); Input.src.touch.delete(b); el.classList.remove('on'); };
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
  });
})();
const params = new URLSearchParams(location.search);
setTimeout(() => { const i = updInfo(); if (i && i.updated) { U.upd.msg = 'UPDATED TO ' + i.ver; announceUpdate = true; } }, 400);
let announceUpdate = false;
window.__G = () => G; window.__U = U;
if (params.get('auto')) { U.world = +params.get('world') || 0; U.mode = +params.get('mode') || 0; U.sel = 0; U.cos = 0; startMatch({ auto: true, seed: +params.get('seed') || 0 }); }
U.tseed = Math.floor(Math.random() * 99999) + 1;
// the first picture waits for every script: on a slow tablet a frame can come before keep.js and the rest have loaded
const startLoop = () => { last = lastR = performance.now(); requestAnimationFrame(frame); };
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', startLoop, { once: true }); else startLoop();

function drawBossBar(at) {
  const e = G.enemies.find(m => m.boss && !m.decoy); if (!e) return;
  const pal = G.pal, w = 360, x = (VW - w) / 2, y = at || OY + FH - 26;
  rectF(pal[0], x - 4, y - 14, w + 8, 34); T2(e.b.name, VW / 2, y - 10, 2, 1, pal, 'c');
  rectF(pal[1], x, y + 1, w, 12); rectF(pal[0], x + 2, y + 3, w - 4, 8); rectF(pal[2], x + 2, y + 3, Math.max(1, Math.round((w - 4) * e.hp / e.maxhp)), 8);
}
