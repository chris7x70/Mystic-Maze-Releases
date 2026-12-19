'use strict';
// ===== Rendering, HUD, menus and main loop =====
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
cv.width = VW; cv.height = VH;
const DISP = Object.assign({ scale: 'fit', crt: 0, fps: 0, touch: 'auto', hand: 'right', bsize: 1 }, (() => { try { return JSON.parse(localStorage.getItem('mm_display') || '{}'); } catch (e) { return {}; } })());
const crtEl = document.createElement('div'); crtEl.style.cssText = 'position:fixed;pointer-events:none;display:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,0) 0,rgba(0,0,0,0) 2px,rgba(0,0,0,.28) 3px,rgba(0,0,0,.28) 3px);box-shadow:inset 0 0 90px rgba(0,0,0,.55)'; document.body.appendChild(crtEl);
function fit() {
  const on = document.body.classList.contains('touch'), pw = on ? Math.round(Math.max(118, Math.min(230, innerWidth * .15))) : 0, iw = innerWidth - pw * 2;
  document.documentElement.style.setProperty('--pw', pw + 'px');
  document.documentElement.style.setProperty('--bs', Math.min([.85, 1, 1.15][DISP.bsize] ?? 1, Math.max(.6, pw / 140), Math.max(.6, innerHeight / 520)));
  document.body.classList.toggle('lefty', DISP.hand === 'left');
  let w, h; const ax = iw / VW, ay = innerHeight / VH;
  if (DISP.scale === 'stretch') { w = iw; h = innerHeight; }
  else { let s = Math.min(ax, ay); if (DISP.scale === 'integer' && s >= 1) s = Math.floor(s); w = Math.floor(VW * s); h = Math.floor(VH * s); }
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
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
function box(x, y, w, h, pal, border) { rectF(pal[0], x, y, w, h); const b = pal[border === undefined ? 2 : border]; rectF(b, x, y, w, 2); rectF(b, x, y + h - 2, w, 2); rectF(b, x, y, 2, h); rectF(b, x + w - 2, y, 2, h); }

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
    case T.CRATE: c.drawImage(S('floor', { v }), X, Y); c.drawImage(S('crate'), X, Y); break;
    case T.BARREL: c.drawImage(S('floor', { v }), X, Y); c.drawImage(S('barrel'), X, Y); break;
    default: c.drawImage(S('floor', { v }), X, Y);
  }
}
function initLayer() {
  const l = document.createElement('canvas'); l.width = VW; l.height = MH * TS; const lc = l.getContext('2d'); lc.imageSmoothingEnabled = false;
  G.layer = l; G.lctx = lc;
  G.redrawTile = (x, y) => drawStaticTile(lc, G.t, G.pal, x, y, G.exitOpen);
  G.redrawAll = () => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) drawStaticTile(lc, G.t, G.pal, x, y, G.exitOpen); };
  G.redrawAll();
}
function previewLayer(worldIdx, seed) {
  const key = worldIdx + ':' + seed; if (titleKey === key) return titleLayer;
  const W = genWorld(seed), l = document.createElement('canvas'); l.width = VW; l.height = MH * TS; const lc = l.getContext('2d');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) drawStaticTile(lc, W.t, WORLDS[worldIdx].pal, x, y, false);
  titleKey = key; titleLayer = l; return l;
}

// ---------- camera (zoom + follow) ----------
const ZOOMS = [1, 2, 3];
function camUpdate() {
  const z = ZOOMS[U.zoom];
  if (z === 1) { G.cx = 0; G.cy = 0; G.cz = 1; return 1; }
  const vw = VW / z, vh = MH * TS / z, p = G.players[G.follow !== undefined ? G.follow : G.me || 0];
  const tX = clamp(p.x - vw / 2, 0, VW - vw), tY = clamp(p.y - vh / 2, 0, MH * TS - vh);
  if (G.cz !== z || G.cx === undefined) { G.cx = tX; G.cy = tY; G.cz = z; } else { const k = 1 - Math.pow(.8, rdtR * 60); G.cx += (tX - G.cx) * k; G.cy += (tY - G.cy) * k; }
  return z;
}
// edge arrows for things that are off-screen when zoomed in: drops, rivals, guardians, keys
function drawArrows(z, cx, cy) {
  const pal = G.pal, fl = Math.floor(G.time * 6) % 2, targets = [];
  for (const d of G.drops) targets.push([d.tx * TS + 8, d.ty * TS + 8, pal[2], fl]);
  const me = G.players[G.follow !== undefined ? G.follow : G.me || 0];
  for (const p of G.players) if (p !== me && p.alive && !p.escaped) targets.push([p.x, p.y, G.pcolors ? PCOL[p.id] : pal[1], 0]);
  for (const e of G.enemies) if (e.guardian) targets.push([e.x, e.y, pal[2], fl]);
  for (const it of G.items) if (it.type === 'key' || it.type === 'stone') targets.push([it.x, it.y, pal[2], fl]);
  if (me.cl.compass) { let bc = null, bd = 1e9; for (const ch of G.W.chests) if (ch.state === 0) { const d = Math.hypot(ch.x * TS + 8 - me.x, ch.y * TS + 8 - me.y); if (d < bd) { bd = d; bc = ch; } } if (bc) targets.push([bc.x * TS + 8, bc.y * TS + 8, pal[1], 1]); }
  const vx0 = 0, vy0 = OY, vw = VW, vh = MH * TS, m = 10;
  for (const [wx, wy, col, blink] of targets) {
    const sx = (wx - cx) * z, sy = OY + (wy - cy) * z;
    if (sx >= 0 && sx < vw && sy >= OY && sy < OY + vh) continue;
    const ccx = vw / 2, ccy = OY + vh / 2, dx = sx - ccx, dy = sy - ccy;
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
  if (t === 'power' || t === 'range') return Spr.get('rune', pal, { k: t });
  if (t === 'shieldrune' || t === 'divine') return Spr.get('rune', pal, { k: 'shield' });
  if (t === 'key') return Spr.get('key', pal, { k: it.k });
  if (t === 'cursed') return Spr.get('gem', pal);
  return Spr.get(t, pal);
}
function drawGame() {
  const pal = G.pal, fl = Math.floor(G.time * 8) % 2, c = ctx;
  rectF('#000', 0, 0, VW, VH);
  const z = camUpdate(), cx0 = Math.round(G.cx), cy0 = Math.round(G.cy);
  c.save(); c.beginPath(); c.rect(0, OY, VW, MH * TS); c.clip(); c.translate(0, OY); c.scale(z, z); c.translate(-cx0, -cy0);
  if (G.shake > 0) c.translate(Math.round((Math.random() - .5) * 4), Math.round((Math.random() - .5) * 4));
  c.drawImage(G.layer, 0, 0);
  const S = (n, o) => Spr.get(n, pal, o);
  // torches & dynamic wall objects
  for (const t of G.W.torches) if (G.t[idx(t.x, t.y)] === T.WALL) c.drawImage(S('torch', { f: Math.floor(G.time * 6 + t.ph) % 3 }), t.x * TS, t.y * TS);
  for (const s of G.W.spawners) { const st = s.sealed ? 'sealed' : s.state === 'warning' ? 'warning' : s.state === 'spawning' ? 'spawning' : 'dormant'; c.drawImage(S('spawn', { s: st, f: fl, k: s.style }), s.x * TS, s.y * TS); }
  for (const tr of G.W.traps) {
    const X = tr.x * TS, Y = tr.y * TS, v = (tr.x * 7 + tr.y * 13) % 4;
    if (tr.type === 'spike') c.drawImage(S('spike', { v, s: tr.s === 'recover' ? 'dormant' : tr.s, f: fl }), X, Y);
    else if (tr.type === 'vent') c.drawImage(S('vent', { v, s: tr.s === 'recover' ? 'dormant' : tr.s, f: fl }), X, Y);
    else if (tr.type === 'arrow') c.drawImage(S('arrowt', { d: tr.dir, s: tr.s, f: fl }), X, Y);
    else if (tr.type === 'fall') { if (tr.s !== 'gone') c.drawImage(S('fall', { v, s: tr.s }), X, Y); }
    else if (tr.type === 'gate') { const h = !(solidT(tr.x - 1, tr.y) && solidT(tr.x + 1, tr.y)); c.drawImage(S('gate', { s: G.t[idx(tr.x, tr.y)] === T.GATEC ? 'closed' : tr.s === 'warning' ? 'warning' : 'open', h, f: fl }), X, Y); }
  }
  for (const ch of G.W.chests) c.drawImage(S('chest', { s: ch.state === 0 ? 0 : 2 }), ch.x * TS, ch.y * TS);
  // drop markers
  for (const d of G.drops) {
    const X = d.tx * TS, Y = d.ty * TS;
    if (d.ph === 0) c.drawImage(S('dropmark', { f: Math.floor(G.time * (d.t < 1 ? 14 : 6)) % 2 }), X, Y);
    else { const first = d.content ? d.content[0] : 'chest'; const spr = d.kind === 'royal' ? S('chest', { s: 0 }) : itemSprite({ type: first.startsWith('key:') ? 'key' : first, k: first.startsWith('key:') ? first.slice(4) : null }); c.drawImage(spr, X, Y - Math.round(d.t / .6 * 56)); }
  }
  drawCombatGround();
  for (const it of G.items) { const bob = Math.round(Math.sin(G.time * 5 + it.bob) * 1); const sp = itemSprite(it); c.drawImage(sp, Math.round(it.x - 8), Math.round(it.y - 8 + bob)); if (it.type.startsWith('w:')) rectF(pal[1], Math.round(it.x - 5), Math.round(it.y + 6), 10, 1); }
  for (const f of G.fires) { if (f.delay > 0) { if (fl) c.drawImage(S('fireW'), f.tx * TS, f.ty * TS); } else c.drawImage(S('fireT', { f: Math.floor(G.time * 10 + f.tx) % 2 }), f.tx * TS, f.ty * TS); }
  for (const o of G.orbs) {
    c.drawImage(S('wicon', { w: 'orb' }), o.tx * TS, o.ty * TS);
    if (o.t < .6 && fl) { for (let d = 0; d < 4; d++) for (let i = 1; i <= o.len; i++) { const x = o.tx + DX[d] * i, y = o.ty + DY[d] * i; if (solidT(x, y)) break; rectF(pal[1], x * TS + 6, y * TS + 6, 4, 4); } }
  }
  // entities sorted by y
  const ents = [];
  for (const e of G.enemies) ents.push(e); for (const p of G.players) if (p.alive && !p.escaped) ents.push(p);
  for (const m of G.minions) ents.push(m); ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.isPlayer ? drawPlayer(e) : e.minion ? drawMinion(e) : drawEnemy(e);
  // projectiles
  for (const q of G.projs) drawProj(q);
  for (const f of G.fx) drawFx(f);
  c.restore();
  if (z > 1) drawArrows(z, cx0, cy0);
  drawHUD();
  if (G.lab) drawLab();
  if (U.zoomMsg > 0) { U.zoomMsg -= 1 / 60; T2(['ARENA VIEW', 'TACTICAL VIEW', 'ADVENTURE VIEW'][U.zoom], 8, VH - 14, 2, 1, pal); }
  if (G.banner) { const b = G.banner, w = textW(b.text, 2) + 24, x = Math.round((VW - w) / 2), y = OY + 28; box(x, y, w, 28, pal, Math.floor(G.time * 10) % 2 ? 2 : 1); T2(b.text, VW / 2, y + 7, 2, 2, pal, 'c'); }
}
function playerPal(p) { return G.pcolors ? [G.pal[0], PCOL[p.id], G.pal[2]] : G.pal; }
const WSTYLE = { sword: 'blade', cutlass: 'blade', darksword: 'blade', dagger: 'stab', twin: 'twin', axe: 'head', hammer: 'head', pick: 'head', bow: 'bow', crossbow: 'bow', lightning: 'staff', fire: 'staff', ice: 'staff', orb: 'staff', bone: 'staff', thorn: 'staff', wand: 'staff', flask: 'flask' };
const ease = u => u * u * (3 - 2 * u);
function pxLine(x0, y0, x1, y1, col, th) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) rectF(col, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), th, th); }
function drawHeld(p) {
  const pal = G.pal, wid = p.weapons[p.wi], st = WSTYLE[wid]; if (!st) return;
  const d = p.dir, th0 = Math.atan2(DY[d], DX[d]), fs = p.flip ? 1 : -1;
  const atk = p.atkT > 0 && p.atkW === wid, u = atk ? 1 - p.atkT / p.atkDur : 0;
  const lx = -DY[d], ly = DX[d];
  const hx = p.x + lx * fs * 5 + DX[d] * 2, hy = p.y - 1 + ly * fs * 5 + DY[d] * 2;
  const tip = (a, L) => [hx + Math.cos(a) * L, hy + Math.sin(a) * L];
  if (st === 'blade' || st === 'head') {
    const sweep = st === 'head' ? 1.5 : 1.3, rest = th0 + fs * 1.15, a = atk ? th0 - fs * sweep + fs * 2 * sweep * ease(u) : rest;
    const L = st === 'head' ? 9 : (wid === 'darksword' ? 13 : 11), [tx_, ty_] = tip(a, L);
    pxLine(hx, hy, tx_, ty_, st === 'head' ? pal[1] : pal[2], st === 'head' ? 1 : 2);
    if (st === 'blade') { const [gx, gy] = tip(a, 3); pxLine(gx - Math.sin(a) * 2, gy + Math.cos(a) * 2, gx + Math.sin(a) * 2, gy - Math.cos(a) * 2, pal[1], 1); if (wid === 'darksword') rectF(pal[0], Math.round(tx_), Math.round(ty_), 1, 1); }
    else { const hs = wid === 'hammer' ? 5 : 4; if (wid === 'pick') pxLine(tx_ - Math.sin(a) * 4, ty_ + Math.cos(a) * 4, tx_ + Math.sin(a) * 4, ty_ - Math.cos(a) * 4, pal[2], 2); else rectF(pal[2], Math.round(tx_ - hs / 2), Math.round(ty_ - hs / 2), hs, hs); }
  } else if (st === 'stab' || st === 'twin') {
    const offs = st === 'twin' ? [-4, 4] : [0];
    offs.forEach((o, i) => {
      const ext = atk ? Math.sin(u * Math.PI) * 8 * (st === 'twin' ? (i === (p.flip ? 1 : 0) ? 1 : .35) : 1) : 0, bx = p.x + lx * (o + (o ? 0 : fs * 4)) + DX[d] * 3, by = p.y - 1 + ly * (o + (o ? 0 : fs * 4)) + DY[d] * 3;
      const a = atk ? th0 : th0 + fs * .9, L = 6 + ext; pxLine(bx, by, bx + Math.cos(a) * L, by + Math.sin(a) * L, pal[2], 1); rectF(pal[1], Math.round(bx - 1), Math.round(by - 1), 2, 2);
    });
  } else if (st === 'bow') {
    const back = atk ? Math.sin(u * Math.PI) * 3 : 0, cx = p.x + DX[d] * 9, cy = p.y - 1 + DY[d] * 9;
    for (let k = -5; k <= 5; k++) { const f = Math.round(2 - k * k / 12); rectF(pal[2], Math.round(cx + DX[d] * f + lx * k), Math.round(cy + DY[d] * f + ly * k), 1, 1); }
    pxLine(cx + lx * 5 - DX[d] * back, cy + ly * 5 - DY[d] * back, cx - lx * 5 - DX[d] * back, cy - ly * 5 - DY[d] * back, pal[1], 1);
    if (!atk || u < .5) pxLine(cx - DX[d] * back, cy - DY[d] * back, cx + DX[d] * 6 - DX[d] * back, cy + DY[d] * 6 - DY[d] * back, pal[2], 1);
  } else if (st === 'staff') {
    const sx = Math.round(p.x + (d === 3 ? -7 : 7)), sy = Math.round(p.y + 2), rz = atk ? Math.sin(u * Math.PI) * 4 : 0;
    pxLine(sx, sy + 3, sx, sy - 8 - rz, pal[1], 1);
    const hy2 = Math.round(sy - 10 - rz), big = atk ? 2 : 1;
    rectF(pal[2], sx - 1, hy2 - 1, 3, 3); if (atk) { rectF(pal[2], sx - 3, hy2, 7, 1); rectF(pal[2], sx, hy2 - 3, 1, 7); } else if (Math.floor(G.time * 6) % 2) rectF(pal[2], sx, hy2 - 3, 1, 1);
    if (wid === 'bone') rectF(pal[0], sx, hy2, 1, 1);
  } else if (st === 'flask') { if (!atk || u < .25) { const bx = Math.round(hx), by = Math.round(hy); rectF(pal[2], bx - 1, by - 3, 3, 4); rectF(pal[1], bx - 1, by - 1, 3, 2); rectF(pal[2], bx, by - 4, 1, 1); } }
}
function drawPlayer(p) {
  const c = ctx;
  if (p.inv > 0 && Math.floor(G.time * 16) % 2 && p.flash <= 0 && p.inv < 1.9 && !p.sh) { /* blink while invulnerable */ if (p.inv < 1.5) return; }
  const f = p.dir === 3 ? 1 : p.dir, frame = p.anim > 0 ? Math.floor(p.anim * 9) % 2 : 0;
  const pal = p.flash > 0 ? [G.pal[2], G.pal[0], G.pal[1]] : playerPal(p);
  const spr = Spr.get('warrior', pal, { cls: p.cls, cos: p.cos, dir: f, frame });
  const atk = p.atkT > 0, u = atk ? 1 - p.atkT / p.atkDur : 0, melee = atk && !(WEAPONS[p.atkW] || {}).ammo && !(WEAPONS[p.atkW] || {}).mana;
  const off = melee ? Math.sin(u * Math.PI) * 2 : atk ? -Math.sin(u * Math.PI) : 0;
  const X = Math.round(p.x - 8 + DX[p.dir] * off), Y = Math.round(p.y - 11 + DY[p.dir] * off);
  const held = () => { if (!p.aw) return drawHeld(p); c.save(); c.translate(p.x, p.y); c.scale(1.35, 1.35); c.translate(-p.x, -p.y); drawHeld(p); c.restore(); };   // bigger weapons
  if (p.aw) { drawAfterimages(p, frame, f); drawAwakenBack(p); } else p.trail = null;
  if (p.dir === 0) held();
  if (p.aw) { c.save(); c.translate(X + 8, Y + 16); c.scale(1.25, 1.25); blit(c, spr, -8, -16, p.dir === 3); c.restore(); } else blit(c, spr, X, Y, p.dir === 3);
  if (p.dir !== 0) held();
  if (p.aw) { drawAwakenFront(p); drawAwakenTimer(p); }
  if (p.frozen > 0) { c.fillStyle = G.pal[2]; c.fillRect(X + 2, Y + 2, 12, 1); c.fillRect(X + 2, Y + 14, 12, 1); c.fillRect(X + 2, Y + 2, 1, 13); c.fillRect(X + 13, Y + 2, 1, 13); }
  if (p.aimLock && !p.blocking) { for (let k = 1; k <= 2; k++) rectF(G.pal[2], Math.round(p.x + DX[p.dir] * (10 + k * 4)), Math.round(p.y + DY[p.dir] * (10 + k * 4)), 1, 1); }
  if (p.parryW > 0) { c.fillStyle = '#fff'; c.fillRect(Math.round(p.x + DX[p.dir] * 11 - 1), Math.round(p.y + DY[p.dir] * 11 - 1), 3, 3); }
  if (p.charge > .12 || p.sCharge > .12) {
    const magic = p.sCharge > p.charge, t = magic ? p.sCharge : p.charge, need = chargeTime(p, magic ? 'spec' : 'attack'), full = t >= need;
    rectF('#000', Math.round(p.x - 7), Math.round(p.y - 22), 14, 3); rectF(full && Math.floor(G.time * 20) % 2 ? '#fff' : full ? G.pal[2] : G.pal[1], Math.round(p.x - 6), Math.round(p.y - 21), Math.max(1, Math.round(12 * Math.min(1, t / need))), 1);
    if (full) { if (magic) { for (let k = 0; k < 4; k++) { const a = G.time * 5 + k * 1.57; rectF(G.pal[2], Math.round(p.x + Math.cos(a) * 9), Math.round(p.y + 4 + Math.sin(a) * 4), 2, 2); } } else { rectF(G.pal[2], Math.round(p.x + DX[p.dir] * 11 - 2), Math.round(p.y + DY[p.dir] * 11), 5, 1); rectF(G.pal[2], Math.round(p.x + DX[p.dir] * 11), Math.round(p.y + DY[p.dir] * 11 - 2), 1, 5); } }
  }
  if (p.armor > 0 || p.bark > 0) { const col = G.pal[2]; for (let k = -1; k <= 1; k += 2) { rectF(col, Math.round(p.x + k * 8), Math.round(p.y - 6), 1, 12); rectF(col, Math.round(p.x + k * 6), Math.round(p.y - 8), 2, 1); rectF(col, Math.round(p.x + k * 6), Math.round(p.y + 7), 2, 1); } }
  if (p.blocking && kitOf(p).def.t === 'barrier') { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; rectF(G.pal[k % 2 ? 2 : 1], Math.round(p.x + Math.cos(a) * 11), Math.round(p.y - 2 + Math.sin(a) * 11), 2, 2); } }
  for (let k = 0; k < p.stones; k++) drawDiamond(Math.round(p.x - (p.stones - 1) * 3 + k * 6), Math.round(p.y - 21), G.pal[2], G.pal[0]);
  if (p.counter > 0 && Math.floor(G.time * 16) % 2) rectF(G.pal[2], Math.round(p.x - 5), Math.round(p.y - 15), 10, 1);
  if (p.blocking) c.drawImage(Spr.get('shield', G.pal, { dir: p.dir }), Math.round(p.x - 8 + DX[p.dir] * 9), Math.round(p.y - 8 + DY[p.dir] * 9));
  if (p.sh > 0 && Math.floor(G.time * 12) % 2) { c.fillStyle = G.pal[2]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + G.time * 3; c.fillRect(Math.round(p.x + Math.cos(a) * 10), Math.round(p.y - 3 + Math.sin(a) * 10), 2, 2); } }
  if (p.haste > 0 && Math.floor(G.time * 20) % 2) { rectF(G.pal[2], Math.round(p.x - DX[p.dir] * 9 - 1), Math.round(p.y - DY[p.dir] * 9 + 2), 2, 1); rectF(G.pal[1], Math.round(p.x - DX[p.dir] * 12 - 1), Math.round(p.y - DY[p.dir] * 12 - 1), 2, 1); }
  if (p.frenzy > 0 && Math.floor(G.time * 14) % 2) { rectF(G.pal[2], Math.round(p.x - 6), Math.round(p.y - 14), 1, 3); rectF(G.pal[2], Math.round(p.x + 6), Math.round(p.y - 12), 1, 2); }
  // player marker
  c.fillStyle = G.pcolors ? PCOL[p.id] : G.pal[2]; c.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 17, 7, 5);
  c.drawImage(textCanvas(String(p.id + 1), G.pal[0], 1), Math.round(p.x) - 2, Math.round(p.y) - 17, 5, 8);
  if (p.key) { c.drawImage(Spr.get('key', G.pal, { k: p.key }), Math.round(p.x) + 3, Math.round(p.y) - 22, 10, 10); }
  if (p.opening) { const w = 14; rectF(G.pal[0], p.x - 8, p.y - 15, w + 2, 4); rectF(G.pal[2], p.x - 7, p.y - 14, Math.round(w * (1 - p.opening.t / p.chestT)), 2); }
}
function drawProj(q) {
  const c = ctx, pal = G.pal, h = Math.abs(q.vx) > 0;
  if (q.kind === 'swordbeam' || q.kind === 'wave') { const L = q.kind === 'wave' ? 13 : 9, hz = Math.abs(q.vx) > Math.abs(q.vy); const col = q.kind === 'wave' ? pal[1] : pal[2]; if (hz) { rectF(col, q.x - 2, q.y - L / 2, 3, L); rectF(pal[2], q.x + Math.sign(q.vx) * 2, q.y - 2, 2, 5); } else { rectF(col, q.x - L / 2, q.y - 2, L, 3); rectF(pal[2], q.x - 2, q.y + Math.sign(q.vy) * 2, 5, 2); } return; }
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
    const u = Math.min(1, 1 - f.t / f.dur), d = f.d, th0 = Math.atan2(DY[d], DX[d]), fs = f.flip ? 1 : -1, w = f.w;
    if (w === 'dagger' || w === 'twin') {
      const L = 8 + Math.round(8 * Math.sin(u * Math.PI)), sx = f.x + DX[d] * 8, sy = f.y + DY[d] * 8, o = w === 'twin' ? [-4, 4] : [0];
      for (const q of o) pxLine(sx - DY[d] * q, sy + DX[d] * q, sx - DY[d] * q + DX[d] * L, sy + DX[d] * 0 + DY[d] * L + DX[d] * q, pal[2], 1);
      rectF(pal[2], Math.round(sx + DX[d] * (L + 1) - 1), Math.round(sy + DY[d] * (L + 1) - 1), 3, 3);
    } else {
      const heavy = w === 'axe' || w === 'hammer' || w === 'pick', sweep = heavy ? 1.5 : 1.3, R = heavy ? 19 : 15, a0 = th0 - fs * sweep, aE = a0 + fs * 2 * sweep * ease(u);
      for (let j = 0; j <= 10; j++) { const a = a0 + (aE - a0) * j / 10, last = j >= 7, th = heavy ? (last ? 3 : 2) : (last ? 2 : 1); const px_ = f.x + Math.cos(a) * R, py_ = f.y - 1 + Math.sin(a) * R; rectF(last ? pal[2] : pal[1], Math.round(px_ - th / 2), Math.round(py_ - th / 2), th, th); if (heavy && j > 4) rectF(pal[1], Math.round(f.x + Math.cos(a) * (R - 3)), Math.round(f.y - 1 + Math.sin(a) * (R - 3)), 1, 1); }
      if ((w === 'hammer' || w === 'pick' || w === 'axe') && u > .72) { const ix = f.x + DX[d] * 15, iy = f.y + DY[d] * 15, r = Math.round((u - .72) * 26) + 2; for (let k = 0; k < 6; k++) { const a = k * 1.047; rectF(pal[2], Math.round(ix + Math.cos(a) * r), Math.round(iy + Math.sin(a) * r), 2, 2); } }
    }
  }
  else if (f.k === 'hit') { const r = Math.round((.18 - f.t) * 40) + 2; rectF(pal[2], f.x - r, f.y, 3, 1); rectF(pal[2], f.x + r - 2, f.y, 3, 1); rectF(pal[2], f.x, f.y - r, 1, 3); rectF(pal[2], f.x, f.y + r - 2, 1, 3); rectF(pal[1], f.x - r / 2, f.y - r / 2, 2, 2); rectF(pal[1], f.x + r / 2, f.y + r / 2, 2, 2); }
  else if (f.k === 'lob') { const u = 1 - f.t / f.dur, x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * 14; rectF(pal[2], Math.round(x) - 1, Math.round(y) - 2, 3, 4); rectF(pal[1], Math.round(x) - 1, Math.round(y), 3, 1); }
  else if (f.k === 'ring') { const r = Math.round((.35 - f.t) * 70) + 3; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; rectF(pal[2], Math.round(f.x + Math.cos(a) * r), Math.round(f.y + Math.sin(a) * r), 2, 2); } }
  else if (f.k === 'bolt') {
    let x = f.ox * TS + 8, y = f.oy * TS + 8;
    for (const [tx_, ty_] of f.tiles) { const cx = tx_ * TS + 8, cy = ty_ * TS + 8, j = ((tx_ * 5 + ty_ * 3 + Math.floor(G.time * 30)) % 3) - 1; if (f.d % 2 === 0) { rectF(pal[1], cx - 2 + j, cy - 8, 5, 16); rectF(pal[2], cx - 1 + j, cy - 8, 2, 16); } else { rectF(pal[1], cx - 8, cy - 2 + j, 16, 5); rectF(pal[2], cx - 8, cy - 1 + j, 16, 2); } }
  }
  else if (f.k === 'boom') { const r = 5 + Math.round((.35 - f.t) * 14), a = Math.floor(G.time * 30) % 2; rectF(a ? pal[2] : pal[1], f.x - r, f.y - r, r * 2, r * 2); rectF(a ? pal[1] : pal[0], f.x - r + 3, f.y - r + 3, Math.max(0, r * 2 - 6), Math.max(0, r * 2 - 6)); }
  else if (f.k === 'dust') { const r = Math.round((.4 - f.t) * 14) + 2; for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.x; rectF(pal[2], f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 2, 2); } }
  else if (f.k === 'flame') { for (const [a, b] of f.tiles) c.drawImage(Spr.get('fireT', pal, { f: Math.floor(G.time * 12 + a) % 2 }), a * TS, b * TS); }
  else if (f.k === 'zone') { if (Math.floor(G.time * 30) % 2) for (const [a, b] of f.tiles) { rectF(pal[2], a * TS + 2, b * TS + 2, 3, 3); rectF(pal[2], a * TS + 11, b * TS + 11, 3, 3); rectF(pal[1], a * TS + 6, b * TS + 6, 4, 4); } }
  else if (f.k === 'arc') { let px_ = f.x0, py_ = f.y0; for (let i = 1; i <= 4; i++) { const x = f.x0 + (f.x1 - f.x0) * i / 4 + (i < 4 ? (i % 2 ? 4 : -4) : 0), y = f.y0 + (f.y1 - f.y0) * i / 4; pxLine(px_, py_, x, y, pal[2], 1); px_ = x; py_ = y; } }
  else if (f.k === 'spark') { rectF(pal[2], f.x - 3, f.y, 7, 1); rectF(pal[2], f.x, f.y - 3, 1, 7); }
}
function drawHUD() {
  const pal = G.pal, c = ctx;
  rectF(pal[0], 0, 0, VW, HUDH); rectF(pal[1], 0, HUDH - 2, VW, 2);
  const left = Math.max(0, Math.ceil(G.dur + G.bonusTime - G.time)), mm = Math.floor(left / 60), ss = left % 60;
  const ts = mm + ':' + (ss < 10 ? '0' : '') + ss;
  const low = left <= 30 && Math.floor(G.time * 3) % 2;
  T2(G.lab ? 'LAB' : ts, 384, 6, low ? 1 : 2, 3, pal, 'c');
  const slots = [0, 168, 432, 600];
  for (let i = 0; i < 4; i++) {
    const p = G.players[i], x = slots[i];
    rectF(G.pcolors ? PCOL[i] : pal[2], x + 3, 3, 14, 14); c.drawImage(textCanvas(String(i + 1), pal[0], 2), x + 4, 3, 12, 14);
    if (p.out) { T2('OUT', x + 24, 8, 1, 2, pal); continue; }
    if (p.escaped) { T2('ESCAPED ' + p.score, x + 22, 3, 2, 1, pal); T2(String(p.score), x + 22, 14, 2, 1, pal); continue; }
    T2(String(p.score), x + 22, 3, 2, 2, pal);
    if (!p.alive) { T2('RESPAWN ' + Math.ceil(p.respawnT), x + 22, 20, 1, 1, pal); continue; }
    const hearts = Math.ceil(p.maxhp / 20), step = hearts > 5 ? Math.floor(45 / hearts) : 9;
    for (let h = 0; h < hearts; h++) { const v = p.hp - h * 20; c.drawImage(Spr.get('heartH', pal, { s: v >= 15 ? 2 : v > 0 ? 1 : 0 }), x + 3 + h * step, 17); }
    const bar = (bx, by, w, frac, col) => { rectF(pal[1], bx, by, w, 4); rectF(pal[0], bx + 1, by + 1, w - 2, 2); rectF(col, bx + 1, by + 1, Math.max(0, Math.round((w - 2) * Math.min(1, frac))), 2); };
    bar(x + 52, 18, 50, p.mana / CFG.mana, pal[2]); bar(x + 52, 24, 50, p.shieldE / p.shieldMax, p.shieldBreak > 0 ? pal[0] : pal[1]);
    c.drawImage(Spr.get('wicon', pal, { w: p.weapons[p.wi] }), x + 100, 0);
    if (p.weapons.length > 1 && p.wi > 0) T2(String(p.uses), x + 117, 4, 2, 1, pal);
    if (p.aw) awakenHUD(p, x, pal);
    else for (let k = 0; k < CFG.stones.need; k++) drawDiamond(x + 138 + k * 10, 8, k < p.stones ? pal[2] : pal[1], k < p.stones ? pal[0] : null);
    if (p.key) c.drawImage(Spr.get('key', pal, { k: p.key }), x + 146, 14, 16, 16);
    if (!p.aw) { const tm = []; if (p.sh > 0) tm.push('SH' + Math.ceil(p.sh)); if (p.haste > 0) tm.push('HS' + Math.ceil(p.haste)); if (p.frenzy > 0) tm.push('FZ' + Math.ceil(p.frenzy)); if (p.magnet > 0) tm.push('MG' + Math.ceil(p.magnet));
      const tg = (p.power ? 'P' + p.power : '') + (p.rangeB ? 'R' + p.rangeB : '') + (p.boots ? 'S' + p.boots : ''); const line = tm.slice(0, 1).concat(tg ? [tg] : []).join(' '); if (line) T2(line, x + 106, 20, 1, 1, pal); }
  }
}

// ---------- menus ----------
function menuNav(n) {
  let d = 0; if (Input.pressed('down')) d = 1; if (Input.pressed('up')) d = -1; return d;
}
const TITLE_ORDER = [0, 1, 2, 3, 4, 9, 5, 6, 7, 8];   // the order rows appear on screen
function drawTitle() {
  const wd = WORLDS[U.world], pal = wd.pal;
  rectF('#000', 0, 0, VW, VH);
  ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  const bx = 124, by = 60, bw = 520, bh = 410;
  box(bx, by, bw, bh, pal);
  T2('MYSTIC MAZE', VW / 2, by + 24, 2, 7, pal, 'c');
  T2('FOUR WARRIORS. ONE MAZE.', VW / 2, by + 86, 1, 2, pal, 'c');
  const rows = ['MODE', 'WORLD', 'COLORS', 'CONTROLS', 'SETTINGS', 'ONLINE', 'QUEST MODE', 'START', 'QUIT GAME', 'LOCAL ARCADE'];
  const vals = [MODES[U.mode].name, wd.name, U.pcolors ? 'PLAYER COLORS' : 'STRICT 3-COLOR', '', '', '', '', '', ''];
  for (let n = 0; n < rows.length; n++) {
    const i = TITLE_ORDER[n], y = by + 112 + n * 21, sel = U.cur === i;
    if (sel) rectF(pal[1], bx + 14, y - 3, bw - 28, 20);
    T2((sel ? '>' : ' ') + rows[i], bx + 24, y, sel ? 0 : 2, 2, pal);
    if (i < 3) { T2(vals[i], bx + 190, y, sel ? 0 : 2, 2, pal); if (sel) { T2('<', bx + 172, y, 0, 2, pal); T2('>', bx + bw - 34, y, 0, 2, pal); } }
    if (i === 7) T2('PRESS A', bx + bw - 24, y, sel ? 0 : 1, 2, pal, 'r');
  }
  T2(MODES[U.mode].desc, VW / 2, by + 330, 1, 1, pal, 'c');
  for (let i = 0; i < 3; i++) { rectF(wd.pal[i], bx + 24 + i * 22, by + 352, 18, 12); }
  T2('D-PAD: MOVE/SELECT   A: OK   B: BACK', VW / 2, by + 378, 1, 1, pal, 'c');
  T2('SEED ' + U.tseed, bx + bw - 24, by + 352, 1, 1, pal, 'r'); if (U.upd && U.upd.msg) T2(U.upd.msg, VW / 2, by + 396, 1, 1, pal, 'c');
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
  { k: 'sound', name: 'SOUND', desc: 'VOLUME, SOUND CHIP AND MUSIC', rows: ['master', 'music', 'sfx', 'amb', 'chip', 'dyn', 'test', 'tune'] },
  { k: 'screen', name: 'SCREEN', desc: 'FULLSCREEN, SCALING, FRAME LIMIT', rows: ['full', 'scale', 'crt', 'fps'] },
  { k: 'controls', name: 'CONTROLS', desc: 'TOUCH BUTTONS AND BUTTON GUIDE', rows: ['touch', 'hand', 'bsize', 'guide'] },
  { k: 'updates', name: 'UPDATES', desc: 'KEEP THE GAME CURRENT', rows: ['upd', 'auto'] },
  { k: 'tools', name: 'TOOLS', desc: 'COMBAT LAB AND SPEED TEST', rows: ['netov', 'netlog', 'lab', 'bench'] }
];
const setRows = () => U.setCat >= 0 ? SET_CATS[U.setCat].rows : SET_CATS.map(c => c.k);
const pct = v => Math.round(v * 100) + '%';
function drawSettings() {
  const pal = WORLDS[U.world].pal, n = MN(), inf = U.upd.info || updInfo(), A = MSE.S;
  rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  const cat = U.setCat >= 0 ? SET_CATS[U.setCat] : null;
  box(84, 70, 600, 400, pal);
  T2(cat ? cat.name : 'SETTINGS', VW / 2, 90, 2, 3, pal, 'c');
  const val = { netov: NET.on ? 'ON' : 'OFF', netlog: 'OPEN', hand: DISP.hand === 'left' ? 'LEFT-HANDED' : 'RIGHT-HANDED', bsize: ['SMALL', 'MEDIUM', 'LARGE'][DISP.bsize], master: pct(A.master), music: pct(A.music), sfx: pct(A.sfx), amb: pct(A.amb), chip: A.chip === 'strict' ? 'STRICT NES' : 'ENHANCED', dyn: A.dynamic ? 'ON' : 'OFF', test: 'PRESS A', tune: (WORLDS[U.tuneW || 0].name + (U.tuneOn ? ' - ' + U.tuneS.toUpperCase() : '')).slice(0, 30), full: isFS() ? 'FULLSCREEN' : 'WINDOWED', scale: DISP.scale.toUpperCase(), crt: DISP.crt ? 'SCANLINES' : 'OFF', touch: DISP.touch === 'on' ? 'ALWAYS ON' : DISP.touch === 'off' ? 'OFF' : 'AUTO HIDE', fps: DISP.fps ? DISP.fps + ' FPS' : 'SCREEN SYNC', bench: Perf.bench.running ? 'RUNNING' : 'PRESS A', lab: 'PRESS A', guide: 'PRESS A', upd: U.upd.busy ? 'WORKING...' : 'PRESS A', auto: inf ? (inf.auto ? 'ON' : 'OFF') : 'N/A' };
  const lab = { netov: 'NETWORK OVERLAY', netlog: 'NETWORK LOG', hand: 'STICK SIDE', bsize: 'BUTTON SIZE', master: 'MASTER VOLUME', music: 'MUSIC VOLUME', sfx: 'EFFECTS VOLUME', amb: 'AMBIENT VOLUME', chip: 'SOUND CHIP', dyn: 'DYNAMIC MUSIC', test: 'SOUND TEST', tune: 'MUSIC TEST', full: 'SCREEN', scale: 'SCALING', crt: 'CRT FILTER', touch: 'TOUCH BUTTONS', fps: 'FRAME LIMIT', bench: 'BENCHMARK', lab: 'COMBAT LAB', guide: 'BUTTON GUIDE', upd: 'QUICK UPDATE', auto: 'AUTO UPDATE ON START' };
  setRows().forEach((k, i) => {
    const y = 140 + i * (cat ? 26 : 40), sel = U.setCur === i; if (sel) rectF(pal[1], 100, y - 5, 568, cat ? 23 : 34);
    if (cat) { T2((sel ? '>' : ' ') + lab[k], 112, y, sel ? 0 : 2, 2, pal); T2(val[k], 654, y, sel ? 0 : 1, 2, pal, 'r'); }
    else { T2((sel ? '>' : ' ') + SET_CATS[i].name, 112, y, sel ? 0 : 2, 2, pal); T2(SET_CATS[i].desc, 654, y + 4, sel ? 0 : 1, 1, pal, 'r'); }
  });
  const note = y => t => T2(t, VW / 2, y, 1, 1, pal, 'c');
  if (cat && cat.k === 'sound') note(372)('NOW PLAYING: ' + (MSE.current() ? (MSE.songs[MSE.current()] ? MSE.songs[MSE.current()].title : MSE.current()).toUpperCase() : '-'));
  if (cat && cat.k === 'tools' && Perf.bench.last) note(372)('BENCH: ' + Perf.bench.last);
  if (cat && cat.k === 'updates') { if (!n) note(372)('UPDATES WORK IN THE ANDROID APP'); else { note(362)('VERSION ' + (inf ? inf.ver : '?')); note(376)('LAST CHECK ' + (inf && inf.last ? inf.last : '-')); } if (U.upd.msg) T2(U.upd.msg, VW / 2, 400, 2, 1, pal, 'c'); }
  T2(cat ? 'LEFT/RIGHT: CHANGE   A: SELECT   B: BACK' : 'A: OPEN   B: BACK', VW / 2, 446, 1, 1, pal, 'c');
}
const SCALES = ['fit', 'integer', 'stretch'];
function updateSettings() {
  const n = MN(), d = menuNav(); if (d) { U.setCur = (U.setCur + d + setRows().length) % setRows().length; sfx('menu'); }
  const k = setRows()[U.setCur], h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), go = Input.pressed('attack');
  if (!(U.setCat >= 0)) { if (go || h > 0 || Input.pressed('start')) { U.setCat = U.setCur; U.setCur = 0; sfx('ok'); return; } }
  else if (h || go) {
    const step = h || 1;
    if (['master', 'music', 'sfx', 'amb'].includes(k)) { const key = k === 'amb' ? 'amb' : k; MSE.set(key, Math.max(0, Math.min(1, Math.round((MSE.S[key] + step * .1) * 10) / 10))); sfx('menu'); }
    else if (k === 'chip') { MSE.set('chip', MSE.S.chip === 'strict' ? 'enhanced' : 'strict'); sfx('ok'); }
    else if (k === 'dyn') { MSE.set('dynamic', !MSE.S.dynamic); sfx('menu'); }
    else if (k === 'test' && go) { const l = ['hit', 'swing', 'block', 'perfect_block', 'zap', 'fireball', 'boom', 'gold', 'chest', 'secret', 'win']; U.tst = ((U.tst || 0) + 1) % l.length; sfx(l[U.tst]); }
    else if (k === 'tune') { if (h) { U.tuneW = ((U.tuneW || 0) + h + WORLDS.length) % WORLDS.length; U.tuneOn = false; sfx('menu'); } if (go) { const L = ['explore', 'combat', 'showdown', 'intro']; U.tuneS = L[(L.indexOf(U.tuneS) + 1) % 4]; U.tuneOn = true; MSE.setWorld('w' + (U.tuneW || 0)); MSE.stop(); MSE.setState(U.tuneS === 'showdown' ? 'boss' : U.tuneS, true); } }
    else if (k === 'full') { toggleFS(); sfx('ok'); }
    else if (k === 'scale') { DISP.scale = SCALES[(SCALES.indexOf(DISP.scale) + step + 3) % 3]; saveDisp(); sfx('menu'); }
    else if (k === 'crt') { DISP.crt = DISP.crt ? 0 : 1; saveDisp(); sfx('menu'); }
    else if (k === 'netov') { NET.toggle(); sfx('menu'); }
    else if (k === 'netlog') { if (go) { U.screen = 'netlog'; sfx('ok'); } }
    else if (k === 'hand') { DISP.hand = DISP.hand === 'left' ? 'right' : 'left'; saveDisp(); sfx('menu'); }
    else if (k === 'bsize') { DISP.bsize = (DISP.bsize + (step > 0 ? 1 : 2)) % 3; saveDisp(); sfx('menu'); }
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
    if (U.setCat >= 0) { U.setCur = U.setCat; U.setCat = -1; } else U.screen = 'title';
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
  const pal = WORLDS[U.world].pal; rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(104, 70, 560, 400, pal); T2('ONLINE', VW / 2, 88, 2, 3, pal, 'c'); T2(onStatus(), VW / 2, 134, 1, 1, pal, 'c');
  const rows = [['NAME', ONLINE.name()], ['HOST A ROOM', ''], ['JOIN A ROOM', ''], ['LEADERBOARD', ''], ['RECONNECT', '']];
  rows.forEach((r, i) => { const y = 170 + i * 44, sel = U.onCur === i; if (sel) rectF(pal[1], 124, y - 6, 520, 32); T2((sel ? '>' : ' ') + r[0], 138, y, sel ? 0 : 2, 2, pal); if (!(U.ed && U.ed.f === 'name' && i === 0) && !(U.ed && U.ed.f === 'code' && i === 2)) T2(r[1], 630, y, sel ? 0 : 1, 2, pal, 'r'); });
  if (U.ed) { const y = U.ed.f === 'name' ? 170 : 170 + 88; drawEd(U.ed.f === 'name' ? 400 : 520, y, pal); T2('UP/DOWN: LETTER  LEFT/RIGHT: MOVE  A: OK  B: CANCEL', VW / 2, 410, 1, 1, pal, 'c'); }
  else { T2(U.onMsg || 'PLAY WITH FRIENDS ON ANY DEVICE', VW / 2, 400, 1, 1, pal, 'c'); T2('A: SELECT   B: BACK', VW / 2, 440, 1, 1, pal, 'c'); }
}
function updateOnline() {
  if (U.ed) { const r = edUpdate(); if (r === 'ok') { const v = edText(); if (U.ed.f === 'name') { ONLINE.setName(v || 'WARRIOR'); U.ed = null; } else if (v.length === 4) { U.ed = null; openLobby(v, false); } else U.onMsg = 'ROOM CODES ARE 4 LETTERS'; } else if (r === 'cancel') U.ed = null; return; }
  const d = menuNav(); if (d) { U.onCur = (U.onCur + d + 5) % 5; sfx('menu'); }
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'title'; sfx('menu'); return; }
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
  const pal = WORLDS[U.world].pal, L = U.lobby; rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(104, 70, 560, 400, pal); T2('ROOM', VW / 2, 88, 2, 3, pal, 'c'); T2(L.code, VW / 2, 124, 0 === 1 ? 0 : 2, 5, pal, 'c');
  const st = L.st === 'open' ? 'CONNECTED' : L.st === 'reconnecting' ? 'RECONNECTING...' : L.st === 'error' ? 'ROOM ERROR' : 'CONNECTING...'; T2(st, VW / 2, 176, L.st === 'open' ? 2 : 1, 1, pal, 'c');
  const list = lobbyList(); list.slice(0, 6).forEach((m, i) => { const y = 210 + i * 30; rectF(pal[1], 134, y - 4, 500, 26); T2((m.host ? '* ' : '  ') + m.name + (m.me ? ' (YOU)' : ''), 146, y, m.me ? 2 : 1, 2, pal); T2('LV ' + m.lv, 620, y, 1, 2, pal, 'r'); });
  if (!list.length) T2('WAITING FOR WARRIORS...', VW / 2, 250, 1, 2, pal, 'c');
  T2('SHARE THE CODE. FRIENDS: ONLINE > JOIN A ROOM', VW / 2, 400, 1, 1, pal, 'c'); T2('LIVE MATCHES ARE THE NEXT BUILD', VW / 2, 418, 1, 1, pal, 'c'); T2('B: LEAVE', VW / 2, 446, 1, 1, pal, 'c');
}
function updateLobby() { if (Input.pressed('block') || Input.pressed('select')) { ONLINE.leave(); U.screen = 'online'; sfx('menu'); } }
function loadBoard() { const b = U.bd; b.busy = true; b.err = ''; b.rows = null; const tag = b.m + ':' + b.w; b.tag = tag; ONLINE.board(MODES[b.m].id, b.w, 10).then(r => { if (b.tag === tag) { b.rows = r; b.busy = false; } }).catch(e => { if (b.tag === tag) { b.err = 'NO CONNECTION'; b.busy = false; } }); }
function drawBoard() {
  const pal = WORLDS[U.world].pal, b = U.bd; rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(104, 50, 560, 440, pal); T2('LEADERBOARD', VW / 2, 66, 2, 3, pal, 'c');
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
  U.post = '';
  if (G.auto) return; const p = G.players.find(q => !q.ai); if (!p) return;
  U.post = 'POSTING SCORE...';
  ONLINE.submit({ mode: G.mode, world: G.worldIdx, warrior: p.cls, score: p.score }).then(r => { U.post = r ? ('SCORE POSTED  +' + r.gain + ' XP  LV ' + r.level + (r.up ? '  LEVEL UP!' : '')) : 'OFFLINE - SCORE NOT POSTED'; }).catch(() => { U.post = 'OFFLINE - SCORE NOT POSTED'; });
}
// ---------- QUEST MODE: character slots and sheet ----------
function updateQuest() {
  const d = menuNav(); if (d) { U.qCur = (U.qCur + d + 4) % 4; sfx('menu'); }
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'title'; sfx('menu'); return; }
  if (Input.pressed('attack') || Input.pressed('start')) {
    if (U.qCur === 3) { U.screen = 'title'; sfx('menu'); }
    else if (Characters.get(U.qCur)) { U.qSlot = U.qCur; U.screen = 'qsheet'; U.qs = { cur: 0, del: 0 }; sfx('ok'); }
    else { U.qNew = U.qCur; U.screen = 'select'; U.stage = 0; sfx('ok'); }
  }
}
function drawQuest() {
  const pal = WORLDS[U.world].pal;
  rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(104, 60, 560, 420, pal);
  T2('QUEST MODE', VW / 2, 80, 2, 4, pal, 'c'); T2('THE SHATTERED KINGDOM - CHOOSE YOUR WARRIOR', VW / 2, 124, 1, 1, pal, 'c');
  for (let i = 0; i < 3; i++) {
    const p = Characters.get(i), y = 148 + i * 78, sel = U.qCur === i;
    rectF(sel ? pal[2] : pal[1], 128, y, 512, 68); rectF(pal[0], 130, y + 2, 508, 64);
    if (p) { ctx.drawImage(selSprite(p.cls, p.cos, pal), 142, y + 10, 48, 48); T2(p.name, 206, y + 12, sel ? 2 : 1, 2, pal); T2('LEVEL ' + p.level + '   GOLD ' + p.gold, 206, y + 38, 1, 1, pal); T2('KILLS ' + p.stats.kills + '   MATCHES ' + p.stats.matches, 206, y + 50, 1, 1, pal); T2('CONTINUE', 620, y + 24, sel ? 2 : 1, 1, pal, 'r'); }
    else { T2('EMPTY SLOT ' + (i + 1), 206, y + 16, sel ? 2 : 1, 2, pal); T2('PRESS A TO CREATE A WARRIOR', 206, y + 42, 1, 1, pal); }
  }
  const sel = U.qCur === 3; if (sel) rectF(pal[1], 128, 388, 512, 24); T2((sel ? '>' : ' ') + 'BACK', 144, 394, sel ? 0 : 2, 2, pal);
  T2(SaveManager.err ? SaveManager.err : 'SAVED ON THIS DEVICE  /  ARCADE MATCHES ARE NOT AFFECTED', VW / 2, 430, 1, 1, pal, 'c');
  T2('D-PAD: MOVE   A: OK   B: BACK', VW / 2, 450, 1, 1, pal, 'c');
}
function updateQSheet() {
  const p = Characters.get(U.qSlot), s = U.qs; if (!p) { U.screen = 'quest'; return; }
  const d = menuNav(); if (d) { s.cur = (s.cur + d + 4) % 4; s.del = 0; sfx('menu'); }
  const h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0);
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'quest'; sfx('menu'); return; }
  if (h && s.cur === 0) { U.world = (U.world + h + WORLDS.length) % WORLDS.length; U.tseed = Math.floor(Math.random() * 99999) + 1; sfx('menu'); }
  if (h && s.cur === 1) { const ok = Experience.unlockedCostumes(p); let c = p.cos; for (let k = 0; k < 4; k++) { c = (c + h + 4) % 4; if (ok[c]) break; } if (c !== p.cos) { p.cos = c; SaveManager.save(); sfx('menu'); } }
  if (Input.pressed('attack') || Input.pressed('start')) {
    if (s.cur === 0) { QuestSession.begin(U.qSlot); startMatch({ cls: p.cls, cos: p.cos, quest: true }); }
    else if (s.cur === 2) { if (s.del) { Characters.remove(U.qSlot); U.screen = 'quest'; sfx('hurt'); } else { s.del = 1; sfx('menu'); } }
    else if (s.cur === 3) { U.screen = 'quest'; sfx('menu'); }
  }
}
function drawQSheet() {
  const pal = WORLDS[U.world].pal, p = Characters.get(U.qSlot), s = U.qs; if (!p) return;
  rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(84, 40, 600, 464, pal);
  const need = Experience.need(p.level), ok = Experience.unlockedCostumes(p), hp = Experience.maxhp(p.level);
  ctx.drawImage(selSprite(p.cls, p.cos, pal), 112, 62, 64, 64);
  T2(p.name, 196, 66, 2, 3, pal); T2('LEVEL ' + p.level + (p.level >= QCFG.maxLevel ? '  MAX' : ''), 196, 98, 1, 2, pal);
  const bw = 300; rectF(pal[1], 196, 122, bw, 10); rectF(pal[0], 197, 123, bw - 2, 8); if (isFinite(need)) rectF(pal[2], 197, 123, Math.round((bw - 2) * p.xp / need), 8);
  T2(isFinite(need) ? 'XP ' + p.xp + ' / ' + need : 'XP MAX', 506, 122, 1, 1, pal);
  const L = [['HEARTS', hp / 2], ['SKILL POINTS', p.sp], ['GOLD', p.gold], ['KILLS', p.stats.kills], ['MATCHES', p.stats.matches], ['MONSTERS SEEN', Object.keys(SaveManager.data.meta.bestiary).length]];
  L.forEach((r, i) => { const x = 112 + (i % 2) * 280, y = 156 + Math.floor(i / 2) * 22; T2(r[0], x, y, 2, 1, pal); T2(String(r[1]), x + 240, y, 2, 1, pal, 'r'); });
  T2('COSTUMES', 112, 232, 1, 1, pal);
  for (let k = 0; k < 4; k++) { const x = 112 + k * 140; T2((ok[k] ? 'I'.repeat(k + 1).replace('IIII', 'IV') : 'LV ' + QCFG.costumeLevels[k] + (k === 3 ? '+' : '')) + (ok[k] && p.cos === k ? ' *' : ''), x, 248, ok[k] ? 2 : 1, 1, pal); }
  const rows = [['PLAY: TRAINING GROUNDS', WORLDS[U.world].name], ['COSTUME', COSTUMES[p.cls][p.cos]], [s.del ? 'PRESS A AGAIN TO DELETE' : 'DELETE WARRIOR', ''], ['BACK', '']];
  rows.forEach((r, i) => { const y = 284 + i * 30, sel = s.cur === i; if (sel) rectF(pal[1], 100, y - 5, 568, 26); T2((sel ? '>' : ' ') + r[0], 116, y, sel ? 0 : 2, 2, pal); if (r[1]) T2(r[1], 650, y, sel ? 0 : 1, 1, pal, 'r'); });
  T2('QUEST RULES: LEVELS GIVE HEARTS NOW; SKILLS, GEAR AND THE CAMPAIGN COME NEXT', VW / 2, 420, 1, 1, pal, 'c');
  T2('ARCADE MODES NEVER USE YOUR LEVEL', VW / 2, 436, 1, 1, pal, 'c');
  T2(SaveManager.err || 'D-PAD: MOVE   LEFT/RIGHT: CHANGE   A: OK   B: BACK', VW / 2, 466, 1, 1, pal, 'c');
}
function drawControls() {
  const pal = WORLDS[U.world].pal;
  rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(104, 40, 560, 460, pal);
  T2('CONTROLS (DEFAULT SETUP)', VW / 2, 60, 2, 3, pal, 'c');
  const rows = [['D-PAD / STICK', 'MOVE'], ['A', 'TAP: ATTACK  HOLD: CHARGE'], ['B', 'DEFEND (YOUR CLASS) / BACK'], ['X', 'TAP: MAGIC  HOLD: BIG/ULT'], ['Y', 'INTERACT: CHESTS, SEAL DOORWAYS'], ['L1 / R1', 'SWAP FOUND EQUIPMENT'], ['R2 / L2', 'ATTACK / SHIELD'], ['START', 'PAUSE / MENU'], ['SELECT', 'ZOOM IN MATCH / BACK'], ['R STICK', 'FLICK LEFT/RIGHT: WEAPON'], ['KEYBOARD', 'ARROWS/WASD  Z X C V  ENTER']];
  rows.forEach((r, i) => { T2(r[0], 140, 118 + i * 30, 2, 2, pal); T2(r[1], 330, 118 + i * 30, 1, 2, pal); });
  T2(Input.padName() ? 'PAD: ' + Input.padName().replace(/\(.*\)/, '').slice(0, 34).toUpperCase() : 'NO GAMEPAD - PRESS ANY BUTTON', VW / 2, 440, 1, 1, pal, 'c'); T2('B / START: BACK', VW / 2, 470, 1, 2, pal, 'c');
}
function selSprite(cls, cos, pal, dir) { return Spr.get('warrior', [pal[0], PCOL[0], pal[2]], { cls, cos, dir: dir === undefined ? 2 : dir, frame: Math.floor(U.menuT * 3) % 2 }); }
function drawSelect() {
  const pal = WORLDS[U.world].pal;
  rectF(pal[0], 0, 0, VW, VH);
  T2('CHOOSE YOUR WARRIOR', VW / 2, 16, 2, 4, pal, 'c');
  const cw = 160, ch = 64, ox = 64, oy = 62;
  for (let i = 0; i < 16; i++) {
    const cl = CLASSES[i], x = ox + (i % 4) * cw, y = oy + Math.floor(i / 4) * ch, sel = U.sel === i;
    if (sel) { rectF(pal[2], x, y, cw - 8, ch - 8); rectF(pal[0], x + 2, y + 2, cw - 12, ch - 12); } else rectF(pal[1], x, y, cw - 8, ch - 8), rectF(pal[0], x + 1, y + 1, cw - 10, ch - 10);
    if (cl.ready) ctx.drawImage(selSprite(i, 0, pal), x + 8, y + 6, 32, 32); else T2('?', x + 16, y + 10, 1, 3, pal);
    T2(cl.name, x + 46, y + 10, cl.ready ? 2 : 1, 1, pal); T2(cl.hint || '', x + 46, y + 24, 1, 1, pal); if (!cl.ready) T2('SOON', x + 46, y + 38, 1, 1, pal);
  }
  const cl = CLASSES[U.sel];
  const iy = oy + 4 * ch + 8;
  if (U.stage === 0) {
    box(ox, iy, cw * 4 - 8, 120, pal);
    T2(cl.name, ox + 16, iy + 14, 2, 3, pal);
    if (cl.ready) { const kit = KITS[U.sel]; T2('A: ' + kit.normal.n + ' / ' + kit.charged.n, ox + 16, iy + 46, 2, 1, pal); T2('X: ' + kit.magic.n + ' / ' + kit.cmagic.n, ox + 16, iy + 60, 2, 1, pal); T2('B: ' + kit.def.n, ox + 16, iy + 74, 2, 1, pal); T2('3 STONES: ' + kit.form + ' - ' + kit.ult.n, ox + 16, iy + 90, 1, 1, pal); T2('A: PICK  B: BACK', ox + cw * 4 - 24, iy + 96, 1, 1, pal, 'r'); }
    else T2('COMING SOON - USE ONE OF THE FIRST FOUR', ox + 16, iy + 60, 1, 2, pal);
  } else {
    box(ox, iy, cw * 4 - 8, 120, pal);
    T2('SELECT COSTUME', ox + 16, iy + 8, 2, 2, pal);
    for (let k = 0; k < 4; k++) { const x = ox + 20 + k * 150, y = iy + 30, s = U.cos === k; if (s) { rectF(pal[2], x - 4, y - 4, 56, 56); rectF(pal[0], x - 2, y - 2, 52, 52); } ctx.drawImage(selSprite(U.sel, k, pal), x, y, 48, 48); }
    T2(COSTUMES[U.sel][U.cos], ox + 16, iy + 96, 1, 1, pal); T2('A: START  B: BACK', ox + cw * 4 - 24, iy + 96, 1, 1, pal, 'r');
  }
}
function drawPause() {
  const pal = G.pal; box(244, 180, 280, 170, pal); T2('PAUSED', VW / 2, 196, 2, 4, pal, 'c');
  ['RESUME', 'QUIT TO TITLE'].forEach((s, i) => { const y = 256 + i * 34, sel = U.pauseCur === i; if (sel) rectF(pal[1], 258, y - 5, 252, 26); T2((sel ? '>' : ' ') + s, 270, y, sel ? 0 : 2, 2, pal); });
}
function drawResults() {
  const pal = G.pal; box(114, 90, 540, 380, pal);
  T2('THE RECKONING', VW / 2, 106, 2, 4, pal, 'c');
  const w = G.winner; T2((w && w.ai ? 'WINNER: P' + (w.id + 1) + ' ' + CLASSES[w.cls].name : w ? 'VICTORY! P1 ' + CLASSES[w.cls].name : 'NO WINNER'), VW / 2, 156, 1, 2, pal, 'c');
  const r = G.ranking || [];
  r.forEach((p, i) => {
    const y = 206 + i * 52; rectF(pal[1], 134, y - 6, 500, 44);
    rectF(pal[0], 136, y - 4, 496, 40); rectF(G.pcolors ? PCOL[p.id] : pal[2], 144, y, 16, 16);
    T2((i + 1) + '. P' + (p.id + 1) + ' ' + CLASSES[p.cls].name, 170, y, 2, 2, pal); T2(String(p.score), 620, y, 2, 2, pal, 'r');
    T2('KILLS ' + p.stats.kills + '  CHESTS ' + p.stats.chests + '  SECRETS ' + p.stats.secrets + (p.escaped ? '  ESCAPED' : ''), 170, y + 20, 1, 1, pal);
  });
  if (G.quest && QuestSession.cur) { const S = QuestSession.cur; T2('QUEST  +' + S.xp + ' XP   +' + S.gold + ' GOLD' + (S.lost ? '  (LOST ' + S.lost + ')' : '') + (S.levels.length ? '   LEVEL UP! LV ' + S.p.level : ''), VW / 2, 418, 2, 1, pal, 'c'); }
  else if (U.post) T2(U.post, VW / 2, 418, 2, 1, pal, 'c');
  T2('SEED ' + G.seed + '    PRESS A', VW / 2, 440, 1, 1, pal, 'c');
}

// ---------- flow ----------
function startMatch(extra) {
  const o = Object.assign({ cls: U.sel, cos: U.cos, world: U.world, mode: MODES[U.mode].id, pcolors: U.pcolors, seed: 0 }, extra || {});
  if (U.lastWorld !== o.world) { Spr.cache.clear(); U.lastWorld = o.world; }   // drop the previous world's palette variants
  newGame(o); initLayer(); sfx('ok'); if (o.auto || o.lab) U.screen = 'game'; else startVersus();
}
// ---------- adaptive music director ----------
U.tuneS = 'intro';
let musicT = 0, comT = 0, comUntil = 0;
function musicTick(dt) {
  musicT -= dt; if (musicT > 0) return; musicT = .25;
  if (U.screen === 'settings' && U.tuneOn) return;
  let st = 'menu';
  const s = U.screen;
  if (s === 'select') st = 'select';
  else if (s === 'board') st = 'hall';
  else if (s === 'versus') { MSE.setWorld('w' + G.worldIdx); st = 'intro'; }
  else if (s === 'game' && !G.over && G.players.some(p => p.aw && p.alive && !p.escaped)) { MSE.setWorld('w' + G.worldIdx); st = 'awaken'; }   // one theme however many are awake
  else if (s === 'game' || s === 'pause' || s === 'results') {
    MSE.setWorld('w' + G.worldIdx);
    const hum = G.players.filter(p => !p.ai && p.alive && !p.escaped); const watch = hum.length ? hum : G.players.filter(p => p.alive && !p.escaped);
    const left = G.dur + G.bonusTime - G.time;
    if (G.over) st = (G.winner && G.winner.id === 0) ? 'victory' : 'defeat';
    else if (s === 'results') st = 'results';
    else if (G.time < 1.2) st = 'intro';
    else {
      const near = (r) => G.enemies.some(e => e.st !== 'dormant' && watch.some(p => Math.abs(p.x - e.x) + Math.abs(p.y - e.y) < r * TS));
      const boss = G.enemies.some(e => e.guardian && watch.some(p => Math.abs(p.x - e.x) + Math.abs(p.y - e.y) < 11 * TS));
      const alive = G.players.filter(p => !p.out).length;
      if (G.mode === 'last' && alive <= 2) st = 'showdown';
      else if (boss) st = 'boss';
      else if (left < 40 && G.mode !== 'last') st = 'escape';
      else if (near(6)) { st = 'combat'; comUntil = G.time + 5; }
      else if (G.time < comUntil) st = 'combat';
      else st = 'explore';
    }
    if (s === 'pause') st = MSE.state() || 'explore';
  }
  MSE.setState(st);
}
function updateUI(dt) {
  U.menuT += dt; try { musicTick(dt); } catch (e) { }
  if (U.screen === 'title') {
    const d = menuNav(); if (d) { U.cur = TITLE_ORDER[(TITLE_ORDER.indexOf(U.cur) + d + 10) % 10]; sfx('menu'); }
    let h = 0; if (Input.pressed('left')) h = -1; if (Input.pressed('right')) h = 1;
    if (h) {
      if (U.cur === 0) { U.mode = (U.mode + h + MODES.length) % MODES.length; sfx('menu'); }
      else if (U.cur === 1) { U.world = (U.world + h + WORLDS.length) % WORLDS.length; U.tseed = Math.floor(Math.random() * 99999) + 1; sfx('menu'); }
      else if (U.cur === 2) { U.pcolors = !U.pcolors; sfx('menu'); }
    }
    if (U.cur === 9 && (Input.pressed('attack') || Input.pressed('start'))) { U.screen = 'arcade'; U.ed = null; sfx('ok'); }
    else if (U.cur === 8 && Input.pressed('attack')) quitGame();
    else if (U.cur === 6 && Input.pressed('attack')) { U.screen = 'quest'; U.qCur = 0; U.qNew = null; sfx('ok'); }
    else if (Input.pressed('attack') || Input.pressed('start')) { if (U.cur === 3) { U.screen = 'controls'; sfx('ok'); } else if (U.cur === 4) { U.screen = 'settings'; U.setCur = 0; U.setCat = -1; U.upd.info = null; sfx('ok'); } else if (U.cur === 5) { U.screen = 'online'; U.onCur = 0; U.ed = null; if (ONLINE.state === 'offline') ONLINE.connect(); sfx('ok'); } else if (U.cur === 7 || Input.pressed('start')) { U.screen = 'select'; U.qNew = null; U.stage = 0; sfx('ok'); } else if (U.cur === 2) { U.pcolors = !U.pcolors; sfx('menu'); } else { U.cur = TITLE_ORDER[(TITLE_ORDER.indexOf(U.cur) + 1) % 10]; sfx('menu'); } }
  } else if (U.screen === 'quest') { updateQuest();
  } else if (U.screen === 'qsheet') { updateQSheet();
  } else if (U.screen === 'settings') { updateSettings();
  } else if (U.screen === 'online') { updateOnline();
  } else if (U.screen === 'lobby') { updateLobby();
  } else if (U.screen === 'board') { updateBoard();
  } else if (U.screen === 'controls') { if (Input.pressed('block') || Input.pressed('start') || Input.pressed('select') || Input.pressed('attack')) { U.screen = U.guideBack || 'title'; U.guideBack = null; sfx('menu'); } }
  else if (U.screen === 'select') {
    if (U.stage === 0) {
      let n = U.sel; if (Input.pressed('left')) n = (n % 4 + 3) % 4 + Math.floor(n / 4) * 4; if (Input.pressed('right')) n = (n % 4 + 1) % 4 + Math.floor(n / 4) * 4; if (Input.pressed('up')) n = (n + 12) % 16; if (Input.pressed('down')) n = (n + 4) % 16;
      if (n !== U.sel) { U.sel = n; sfx('menu'); }
      if (Input.pressed('attack') || Input.pressed('start')) { if (CLASSES[U.sel].ready) { if (U.qNew !== null && U.qNew !== undefined) { Characters.create(U.qNew, U.sel, 0); U.qSlot = U.qNew; U.qNew = null; U.screen = 'qsheet'; U.qs = { cur: 0, del: 0 }; sfx('win'); } else { U.stage = 1; U.cos = 0; sfx('ok'); } } else sfx('hurt'); }
      if (Input.pressed('block') || Input.pressed('select')) { U.screen = (U.qNew !== null && U.qNew !== undefined) ? 'quest' : 'title'; U.qNew = null; sfx('menu'); }
    } else {
      if (Input.pressed('left')) { U.cos = (U.cos + 3) % 4; sfx('menu'); } if (Input.pressed('right')) { U.cos = (U.cos + 1) % 4; sfx('menu'); }
      if (Input.pressed('attack') || Input.pressed('start')) startMatch();
      if (Input.pressed('block') || Input.pressed('select')) { U.stage = 0; sfx('menu'); }
    }
  } else if (U.screen === 'versus') { updateVersus(dt);
  } else if (U.screen === 'game') {
    if (G.lab && updateLab()) return;
    if (Input.pressed('select')) { U.zoom = (U.zoom + 1) % ZOOMS.length; U.zoomMsg = 1.2; try { localStorage.setItem('mm_zoom', U.zoom); } catch (e) { } sfx('menu'); }
    if (Input.pressed('start')) { U.screen = 'pause'; U.pauseCur = 0; sfx('menu'); return; }
    updateGame(dt);
    if (G.over && G.endT > 2.2) { U.screen = 'results'; if (G.quest) QuestSession.finish(G); postResult(); }
  } else if (U.screen === 'pause') {
    const d = menuNav(); if (d) { U.pauseCur = (U.pauseCur + d + 2) % 2; sfx('menu'); }
    if (Input.pressed('start') || Input.pressed('block')) { U.screen = 'game'; }
    if (Input.pressed('attack')) { if (U.pauseCur === 0) U.screen = 'game'; else { if (G.quest) { QuestSession.finish(G); U.screen = 'qsheet'; } else U.screen = 'title'; } sfx('ok'); }
  } else if (U.screen === 'results') {
    if (Input.pressed('attack') || Input.pressed('start')) { U.screen = G.quest ? 'qsheet' : 'title'; U.tseed = Math.floor(Math.random() * 99999) + 1; sfx('ok'); }
  }
}
function render() {
  ctx.imageSmoothingEnabled = false;
  switch (U.screen) {
    case 'title': drawTitle(); break; case 'quest': drawQuest(); break; case 'qsheet': drawQSheet(); break; case 'controls': drawControls(); break; case 'settings': drawSettings(); break; case 'online': drawOnline(); break; case 'lobby': drawLobby(); break; case 'board': drawBoard(); break; case 'select': drawSelect(); break;
    case 'versus': drawVersus(); break; case 'game': drawGame(); break; case 'pause': drawGame(); drawPause(); break; case 'results': drawGame(); drawResults(); break;
  }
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
function frame(now) {
  rdt = Math.min(.1, (now - last) / 1000); last = now;
  // screens that run at (about) 60 or 30 Hz: exactly 1 or 2 steps per refresh and draw the newest state, so no added delay and no skipped steps
  est += (Math.min(rdt, .05) - est) * .05;
  const lock = Math.abs(est - 1 / 60) < .001 || Math.abs(est - 1 / 30) < .002;
  if (lock) acc = Math.max(1, Math.min(4, Math.round(rdt * 60))) / 60 + 1e-9; else acc += rdt;
  while (acc >= 1 / 60) { Input.update(); snapPrev(); updateUI(1 / 60); acc -= 1 / 60; }
  let go = true;
  if (DISP.fps) { const iv = 1000 / DISP.fps; go = now >= nextR - 1.5; if (go) nextR = (now - nextR > 2 * iv) ? now + iv : nextR + iv; }   // drift-free pacing (the old test rounded a 60 fps cap down to ~48)
  if (go) { rdtR = Math.min(.1, Math.max(.001, (now - lastR) / 1000)); lastR = now; interpIn(lock ? 1 : acc * 60); try { render(); } finally { interpOut(); } }
  requestAnimationFrame(frame);
}
let lastR = 0;
// touch overlay
(function () {
  const root = document.getElementById('touch'); if (!root) return;
  const show = () => { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); fit(); } };
  const hide = () => { if (document.body.classList.contains('touch')) { document.body.classList.remove('touch'); fit(); } };
  // panels wear the current world's colours; attack and magic buttons fill as they charge
  const css = document.documentElement.style; let worn = '';
  setInterval(() => {
    if (!document.body.classList.contains('touch')) return;
    const inGame = G && /game|pause|results|versus/.test(U.screen), pal = inGame ? G.pal : WORLDS[U.world].pal;
    if (worn !== pal.join()) { worn = pal.join(); pal.forEach((c, i) => css.setProperty('--c' + i, c)); }
    const p = U.screen === 'game' && G.players[G.me || 0];
    for (const [b, btn, v] of [['attack', 'attack', 'charge'], ['swap', 'spec', 'sCharge']]) { const el = root.querySelector('[data-b="' + b + '"]'), t = p && p[v] > .12 ? Math.min(1, p[v] / chargeTime(p, btn)) : 0; el.style.setProperty('--q', Math.round(t * 100) + '%'); }
  }, 50);
  window.applyTouch = force => { if (DISP.touch === 'on') show(); else if (DISP.touch === 'off') { hide(); Input.src.touch.clear(); } else if (force) hide(); };
  let corner = [];   // escape hatch: triple-tap the top-left corner to bring the buttons back
  addEventListener('touchstart', e => { const t = e.touches && e.touches[0]; if (t && t.clientX < 70 && t.clientY < 70) { const n = Date.now(); corner = corner.filter(x => n - x < 2000); corner.push(n); if (corner.length >= 3) { corner = []; DISP.touch = 'auto'; saveDisp(); show(); } } if (DISP.touch !== 'off') show(); }, { passive: true });
  // AUTO: a controller, keyboard or the handheld's own buttons take over and the on-screen buttons disappear
  setInterval(() => { if (DISP.touch === 'auto' && document.body.classList.contains('touch') && (Input.src.kb.size || Input.src.nat.size || Input.src.pad.size)) hide(); }, 250);
  setTimeout(() => window.applyTouch && window.applyTouch(false), 0);
  // ---- floating analog joystick (all directions); also drives menus via the digital buttons ----
  (function () {
    const zone = document.getElementById('joy'), base = document.getElementById('joyBase'), knob = document.getElementById('joyKnob'); if (!zone) return;
    const R = 55, DIRS = ['up', 'down', 'left', 'right']; let pid = null, cx = 0, cy = 0;
    const baseHome = () => { base.style.left = base.style.bottom = base.style.top = knob.style.left = knob.style.top = ''; };
    const release = () => { pid = null; window.__joy(0, 0); DIRS.forEach(d => Input.src.touch.delete(d)); baseHome(); };
    const move = e => {
      let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; }
      knob.style.left = (32 + dx) + 'px'; knob.style.top = (32 + dy) + 'px';
      const x = dx / R, y = dy / R; window.__joy(x, y);
      const T = Input.src.touch, big = Math.hypot(x, y) > 0.5, horiz = Math.abs(x) >= Math.abs(y);
      DIRS.forEach(d => T.delete(d)); if (big) T.add(horiz ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
    };
    zone.addEventListener('pointerdown', e => {
      e.preventDefault(); if (pid !== null) return; pid = e.pointerId; try { zone.setPointerCapture(pid); } catch (x) { } Sfx.unlock();
      const zr = zone.getBoundingClientRect(); cx = Math.min(Math.max(e.clientX, zr.left + R), zr.right - R); cy = Math.min(Math.max(e.clientY, zr.top + R), zr.bottom - R);   // stick re-centres where you touch
      base.style.left = (cx - zr.left - 65) + 'px'; base.style.bottom = (zr.bottom - cy - 65) + 'px'; base.style.top = '';
      move(e);
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.preventDefault(); move(e); } });
    zone.addEventListener('pointerup', e => { if (e.pointerId === pid) release(); });
    zone.addEventListener('pointercancel', e => { if (e.pointerId === pid) release(); });
    addEventListener('blur', release);
  })();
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
requestAnimationFrame(frame);
