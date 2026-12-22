'use strict';
// ===== HUD layouts: FULL (dashboard on top, one panel per other warrior along the bottom) and SLIM (the compact bars) =====
// The maze itself is always the same 768x512 picture; FULL just makes the window taller around it.
// Independent of the Classic / Enhanced look: it only uses the world's own three colours.
const HUD_TOP = 56, HUD_BOT = 48;
function hudMobile() { return !!(window.MMNative || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)); }
function hudMode() { return DISP.hud === 'slim' || DISP.hud === 'full' ? DISP.hud : (hudMobile() ? 'slim' : 'full'); }
const hudName = () => hudMode() === 'full' ? 'FULL' : 'SLIM';
function toggleHud() { DISP.hud = hudMode() === 'full' ? 'slim' : 'full'; saveDisp(); sfx('menu'); }
const hudMe = () => G.players[G.follow !== undefined ? G.follow : (G.me || 0)] || G.players[0];
function hudOthers() {
  if (!G || !G.players) return [];
  const me = hudMe(), list = G.stage ? G.players.slice(0, 3) : G.bossFight ? [] : G.players.slice(0, 4);
  return list.filter(q => q !== me);
}
const hudFull = () => OY === HUD_TOP;
// called every frame before drawing: sizes the screen for the HUD in use (menus always use the standard 768x544)
function applyHudLayout() {
  let top = 32, bot = 0;
  if ((U.screen === 'game' || U.screen === 'pause') && typeof G !== 'undefined' && G && G.players && hudMode() === 'full') { top = HUD_TOP; bot = hudOthers().length ? HUD_BOT : 0; }
  const vh = MH * TS + top + bot;
  if (top !== HUDH || vh !== VH) { HUDH = OY = top; VH = vh; cv.height = VH; fit(); }
}
const hudBottomY = () => OY + MH * TS;

// ---------- pieces ----------
const HUD_ICON = {
  heart: ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........'],
  mana: ['...##...', '...##...', '..####..', '.######.', '########', '########', '.######.', '..####..'],
  coin: ['..####..', '.######.', '###..###', '##.##.##', '##.##.##', '###..###', '.######.', '..####..'],
  power: ['...##...', '..####..', '.######.', '...##...', '...##...', '...##...', '...##...', '........'],
  range: ['........', '#......#', '##....##', '########', '##....##', '#......#', '........', '........'],
  speed: ['#..#....', '.#..#...', '..#..#..', '...#..#.', '..#..#..', '.#..#...', '#..#....', '........']
};
function hudIcon(name, x, y, col, pal) { const m = HUD_ICON[name]; if (!m) return; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (m[j][i] === '#') rectF(col, x + i, y + j, 1, 1); }
function hudBox(x, y, w, h, pal, hi) {
  rectF(hi ? pal[2] : pal[1], x, y, w, h); rectF(pal[0], x + 1, y + 1, w - 2, h - 2);
  rectF(hi ? pal[2] : pal[1], x + 2, y + 2, 3, 1); rectF(hi ? pal[2] : pal[1], x + 2, y + 2, 1, 3);   // corner studs
  rectF(hi ? pal[2] : pal[1], x + w - 5, y + h - 3, 3, 1); rectF(hi ? pal[2] : pal[1], x + w - 3, y + h - 5, 1, 3);
}
function hudBar(x, y, w, h, frac, col, pal, txt, tcol) {
  frac = Math.max(0, Math.min(1, frac));
  rectF(pal[0], x, y, w, h); rectF(pal[1], x + 1, y + 1, w - 2, h - 2);
  const f = Math.round((w - 2) * frac); if (f > 0) rectF(col, x + 1, y + 1, f, h - 2);
  if (txt) { const ty = y + Math.floor((h - 7) / 2) + 1, cx = x + w / 2; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) T2(txt, cx + ox, ty + oy, 0, 1, pal, 'c'); T2(txt, cx, ty, 2, 1, pal, 'c'); }   // light digits with a dark rim read on any fill
}
function hudSprite(p, x, y, k, pal) {
  const cols = G.pcolors ? [pal[0], PCOL[p.id], pal[2]] : pal, spr = Spr.get('warrior', cols, { cls: p.cls, cos: p.cos, dir: 2, frame: Math.floor(G.time * 2) % 2 });
  const sh = Math.min(spr.height, 18); ctx.drawImage(spr, 0, 0, spr.width, sh, x, y, spr.width * k, sh * k);   // head and shoulders
}
function hudLevel(p) { try { if (G.stage && Expedition.hero) return Fellow.entry(Expedition.hero, p.cls).level; } catch (e) { } return p.level; }
const hudScore = p => G.ms ? p.ms : p.score;
function hudBadge(p, x, y, pal) {
  rectF(G.pcolors ? PCOL[p.id] : pal[2], x, y, 17, 9); T2('P' + (p.id + 1), x + 8.5, y + 1, 0, 1, pal, 'c');
}
function hudWeapon(p, i, x, y, s, pal, withUses) {
  const w = p.weapons[i]; hudBox(x, y, s, s, pal, p.wi === i);
  if (w === undefined) return;
  const k = s >= 32 ? 2 : 1, ic = Spr.get('wicon', pal, { w });
  ctx.drawImage(ic, x + Math.floor((s - 16 * k) / 2), y + Math.floor((s - 16 * k) / 2) - (withUses ? 2 : 0), 16 * k, 16 * k);
  if (withUses && i > 0) T2(p.uses + ' USES', x + s / 2, y + s - 9, 2, 1, pal, 'c');
}
function hudStones(p, x, y, pal) { for (let k = 0; k < CFG.stones.need; k++) drawDiamond(x + k * 11, y, k < p.stones ? pal[2] : pal[1], k < p.stones ? pal[0] : null); }
function hudBuffs(p) { const tm = []; if (p.sh > 0) tm.push('SHIELD ' + Math.ceil(p.sh)); if (p.haste > 0) tm.push('HASTE ' + Math.ceil(p.haste)); if (p.frenzy > 0) tm.push('FRENZY ' + Math.ceil(p.frenzy)); if (p.magnet > 0) tm.push('MAGNET ' + Math.ceil(p.magnet)); return tm; }

// ---------- the top dashboard: the warrior you are playing ----------
function drawFullTop() {
  const pal = G.pal, p = hudMe(), c = ctx;
  rectF(pal[0], 0, 0, VW, HUDH); rectF(pal[1], 0, HUDH - 3, VW, 1); rectF(pal[2], 0, HUDH - 2, VW, 1); rectF(pal[1], 0, HUDH - 1, VW, 1);
  // left: portrait, name, then health and mana underneath
  hudBox(4, 4, 288, 46, pal);
  hudBox(8, 8, 36, 38, pal, true); if (p.alive) hudSprite(p, 12, 11, 2, pal); hudBadge(p, 27, 9, pal);
  const lv = hudLevel(p), nm = cname(p.cls); T2(nm, 52, 7, 2, 2, pal);
  if (lv) { const lx = 52 + textW(nm, 2) + 8; rectF(pal[1], lx, 8, textW('LV ' + lv, 1) + 6, 11); T2('LV ' + lv, lx + 3, 10, 2, 1, pal); }
  if (G.stage && !p.alive) { T2('FALLEN', 52, 28, 1, 2, pal); }
  else if (p.out) { T2('OUT', 52, 28, 1, 2, pal); }
  else if (p.escaped) { T2('ESCAPED', 52, 28, 2, 2, pal); }
  else if (!p.alive) { T2('FALLEN  RESPAWN ' + Math.ceil(p.respawnT), 52, 30, 1, 1, pal); }
  else {
    hudIcon('heart', 52, 23, pal[2], pal); hudBar(64, 22, 222, 10, p.hp / p.maxhp, pal[2], pal, Math.ceil(Math.max(0, p.hp)) + ' / ' + p.maxhp);
    hudIcon('mana', 52, 34, pal[2], pal); hudBar(64, 33, 222, 10, p.mana / 100, pal[2], pal, Math.round(p.mana) + ' / 100');
    rectF(pal[1], 64, 45, 222, 2); rectF(p.shieldBreak > 0 ? pal[0] : pal[2], 64, 45, Math.round(222 * Math.min(1, p.shieldE / p.shieldMax)), 2);
  }
  // centre: objective / mode, clock, score
  const left = Math.max(0, Math.ceil(G.dur + G.bonusTime - G.time)), ss = left % 60, low = left <= 30 && Math.floor(G.time * 3) % 2;
  hudBox(298, 4, 172, 46, pal, true);
  let top = G.lab ? 'COMBAT LAB' : '';
  if (G.stage) { const Q = G.goal, O = OBJ[G.stage.type]; top = O.name + (Q.need > 1 ? '  ' + Math.min(Q.have, Q.need) + '/' + Q.need : ''); }
  else if (!G.lab) { const m = MODES.find(m => m.id === G.mode); if (m) top = m.name; }
  if (top) T2(top.slice(0, 24), 384, 8, 2, 1, pal, 'c');
  T2(G.lab ? 'LAB' : Math.floor(left / 60) + ':' + (ss < 10 ? '0' : '') + ss, 384, 18, low ? 1 : 2, 3, pal, 'c');
  T2('SCORE ' + hudScore(p), 384, 41, 2, 1, pal, 'c');
  // right: weapons, runes, and what you have gathered
  hudBox(476, 4, 288, 46, pal);
  T2('MAIN', 483, 7, 1, 1, pal); hudWeapon(p, 0, 481, 15, 32, pal, false);
  T2('ALT', 523, 7, 1, 1, pal); hudWeapon(p, 1, 519, 15, 32, pal, true);
  rectF(pal[1], 558, 8, 1, 38);
  if (p.aw) T2('AWAKENED', 566, 8, Math.floor(G.time * 6) % 2 ? 2 : 1, 1, pal); else hudStones(p, 566, 8, pal);
  const tm = hudBuffs(p); if (tm.length) T2(tm.slice(0, 1)[0], 618, 9, 2, 1, pal);
  if (p.key) c.drawImage(Spr.get('key', pal, { k: p.key }), 740, 5, 16, 16);
  const stat = (ic, x, y, n, max, txt) => { hudIcon(ic, x, y, pal[2], pal); if (txt !== undefined) T2(txt, x + 13, y + 1, 2, 1, pal); else for (let k = 0; k < max; k++) { rectF(pal[1], x + 13 + k * 9, y, 7, 7); rectF(k < n ? pal[2] : pal[0], x + 14 + k * 9, y + 1, 5, 5); } };
  stat('coin', 566, 22, 0, 0, String(G.stage ? (G.stageGold || 0) : (p.stats.gold || 0)));
  stat('power', 566, 35, p.power || 0, 2); stat('range', 640, 22, p.rangeB || 0, 2); stat('speed', 640, 35, p.boots || 0, 3);
  if (G.stage) { orderPix(ORDERS[G.order], 724, 24, 2, (x, y, w, h) => rectF(pal[2], x, y, w, h)); T2(ORDERS[G.order], 742, 41, 2, 1, pal, 'c'); }
}

// ---------- the bottom row: everyone else ----------
function drawFullBottom() {
  const pal = G.pal, list = hudOthers(), n = list.length, y0 = hudBottomY(), gap = 4, w = Math.floor((VW - 8 - gap * (n - 1)) / n), h = HUD_BOT - 5;
  rectF(pal[0], 0, y0, VW, HUD_BOT); rectF(pal[1], 0, y0, VW, 1); rectF(pal[2], 0, y0 + 1, VW, 1);
  list.forEach((p, i) => {
    const x = 4 + i * (w + gap), y = y0 + 4, ally = G.stage && p.team === 0, dim = !p.alive || p.out;
    hudBox(x, y, w, h, pal, G.stage && G.players.indexOf(p) === G.me);
    hudSprite(p, x + 5, y + 5, 2, pal); hudBadge(p, x + 5, y + 2, pal);
    const nx = x + 44;
    T2(cname(p.cls), nx, y + 4, dim ? 1 : 2, 1, pal); T2('SCORE ' + hudScore(p), nx, y + 14, 1, 1, pal);
    if (G.stage && !p.alive) { T2((p.revived || 0) < 1 ? 'FALLEN - STAND BESIDE TO REVIVE' : 'FALLEN', nx, y + 26, 1, 1, pal); return; }
    if (p.out) { T2('OUT', nx, y + 26, 1, 2, pal); return; }
    if (p.escaped) { T2('ESCAPED', nx, y + 26, 2, 1, pal); return; }
    if (!p.alive) { T2(G.stage ? 'FALLEN' : 'RESPAWN ' + Math.ceil(p.respawnT), nx, y + 26, 1, 1, pal); return; }
    const bw = Math.max(60, w - 44 - 14 - 80);
    hudIcon('heart', nx, y + 24, pal[2], pal); hudBar(nx + 11, y + 23, bw, 9, p.hp / p.maxhp, pal[2], pal, Math.ceil(p.hp) + ' / ' + p.maxhp);
    hudIcon('mana', nx, y + 33, pal[2], pal); hudBar(nx + 11, y + 34, bw, 6, p.mana / 100, pal[2], pal, null);
    const wx = x + w - 76;
    T2('MAIN', wx + 4, y + 3, 1, 1, pal); T2('ALT', wx + 42, y + 3, 1, 1, pal);
    hudWeapon(p, 0, wx, y + 12, 28, pal, false); hudWeapon(p, 1, wx + 38, y + 12, 28, pal, false);
    if (p.weapons[1] !== undefined) T2(String(p.uses), wx + 52, y + 31, 2, 1, pal, 'c');
  });
}
function drawFullHUD() { drawFullTop(); if (OY === HUD_TOP && VH > MH * TS + HUD_TOP) drawFullBottom(); }

// quest: click a companion's panel to take control of them
cv.addEventListener('pointerdown', e => {
  if (U.screen !== 'game' || !G || !G.stage || !hudFull()) return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height;
  if (y > hudBottomY()) { const list = hudOthers(); if (!list.length) return; const w = (VW - 8) / list.length, q = list[Math.min(list.length - 1, Math.max(0, Math.floor((x - 4) / w)))]; Expedition.take(G.players.indexOf(q)); }
  else if (y < HUDH && x > 476) Expedition.order();
});

// a fallen warrior leaves a marker; a friend standing beside it fills the ring and brings them back
function drawFallen() {
  const pal = G.pal, fl = Math.floor(G.time * 3) % 2;
  for (const p of G.players) {
    if (p.team !== 0 || p.alive || p.escaped || (p.revived || 0) >= 1) continue;
    const x = Math.round(p.x), y = Math.round(p.y);
    rectF(pal[0], x - 4, y - 8, 9, 13); rectF(pal[1], x - 3, y - 7, 7, 11); rectF(pal[2], x - 1, y - 6, 3, 9); rectF(pal[2], x - 3, y - 3, 7, 3);   // a small grave cross
    if (p.revT > 0) { const k = Math.min(1, p.revT / 2); rectF(pal[0], x - 9, y + 7, 19, 5); rectF(pal[1], x - 8, y + 8, 17, 3); rectF(pal[2], x - 8, y + 8, Math.round(17 * k), 3); }
    else if (fl) rectF(pal[2], x - 1, y - 12, 3, 2);
  }
}
