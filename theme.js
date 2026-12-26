'use strict';
// ===== "The Mystic Gate": menu design system and menu screens =====
// Everything here is drawn with rectangles and the game's own sprites, in the current realm's colours.
// Gameplay is untouched: it keeps its three colours; menus may use shades between them.

const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');
const SHADES = [];
function shades(w) {
  if (SHADES[w]) return SHADES[w];
  const [d, m, l] = WORLDS[w].pal;
  return SHADES[w] = { pal: WORLDS[w].pal, d, m, l, bg: mix(d, m, .05), lo: mix(d, m, .14), stone: mix(d, m, .28), hi: mix(d, m, .5), gold: mix(m, l, .6), dim: mix(d, l, .7), red: mix(m, d, .18) };
}
const hash = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ---------- tap targets: rebuilt by every draw, so touch always matches what is on screen ----------
let HITS = [];
const hit = (x, y, w, h, fn) => HITS.push({ x, y, w, h, fn });
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height;
  if (U.screen === 'title' && U.introT < INTRO) { U.introT = INTRO; Sfx.unlock(); return; }
  for (let i = HITS.length - 1; i >= 0; i--) { const h = HITS[i]; if (h.scr === U.screen && x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { Sfx.unlock(); h.fn(x, y); return; } }
});

// ---------- frames, buttons, banners ----------
function plate(x, y, w, h, edge, fill) {   // stepped pixel corners
  rectF(edge, x + 6, y, w - 12, h); rectF(edge, x, y + 6, w, h - 12); rectF(edge, x + 3, y + 3, w - 6, h - 6);
  if (fill) { rectF(fill, x + 6, y + 3, w - 12, h - 6); rectF(fill, x + 3, y + 6, w - 6, h - 12); }
}
function panel(x, y, w, h, s) { plate(x, y, w, h, s.hi, s.lo); plate(x + 5, y + 5, w - 10, h - 10, s.stone, s.bg); }
function button(x, y, w, h, s, sel, label, sub, size) {
  if (sel) { const a = .18 + .1 * Math.sin(U.menuT * 5); ctx.globalAlpha = a; plate(x - 6, y - 6, w + 12, h + 12, s.gold); ctx.globalAlpha = 1; }
  plate(x, y, w, h, sel ? s.l : s.gold, sel ? s.red : s.lo);
  if (sel) { const sh = (U.menuT * 260) % (w * 3); if (sh < w - 16) { ctx.globalAlpha = .22; rectF(s.l, x + 6 + sh, y + 4, 8, h - 8); ctx.globalAlpha = 1; } }
  let k = size || 3; while (k > 1 && textW(label, k) > w - 24) k--;
  if (label) T2(label, x + w / 2, y + (sub ? 8 : Math.round((h - 7 * k) / 2)), s.l, k, s.pal, 'c');
  if (sub) { const sk = textW(sub, 2) > w - 20 ? 1 : 2; T2(sub, x + w / 2, y + h - 8 - 7 * sk, sel ? s.l : s.dim, sk, s.pal, 'c'); }
}
function banner(text, y, s, size) {
  const k = size || 3, w = textW(text, k) + 56, x = Math.round((VW - w) / 2), h = 7 * k + 20;
  for (const d of [-1, 1]) { const ex = d < 0 ? x - 40 : x + w; rectF(s.hi, ex, y + h / 2 - 2, 40, 4); rectF(s.gold, d < 0 ? ex : ex + 30, y + h / 2 - 5, 10, 10); }
  plate(x, y, w, h, s.gold, s.red); T2(text, VW / 2, y + 10, s.l, k, s.pal, 'c');
}
function hints(text, s, y) { T2(text, VW / 2, y || 522, s.dim, 2, s.pal, 'c'); }

// ---------- the dungeon behind every menu ----------
const BACKS = new Map();
function backdrop(w) {
  let c = BACKS.get(w); if (c) return c;
  const s = shades(w); c = document.createElement('canvas'); c.width = VW; c.height = VH;
  const g = c.getContext('2d'), r = (col, x, y, ww, hh) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
  r(s.bg, 0, 0, VW, VH);
  for (let y = 0; y < VH; y += 20) for (let x = -((y / 20) % 2) * 20, i = 0; x < VW; x += 40, i++) { const k = hash(i * 131 + y * 7 + w); r(mix(s.d, s.m, .06 + k * .09), x + 1, y + 1, 38, 18); r(mix(s.d, s.m, .16 + k * .09), x + 1, y + 1, 38, 2); }
  for (const x0 of [0, VW - 44]) {   // stone pillars with hanging banners
    for (let y = 0; y < VH; y += 22) { r(s.stone, x0, y, 44, 20); r(s.hi, x0, y, 44, 3); r(s.lo, x0 + (y / 22 % 2 ? 14 : 28), y + 3, 2, 17); }
    r(s.gold, x0 + 8, 26, 28, 4); r(s.red, x0 + 10, 30, 24, 64); for (let i = 0; i < 6; i++) { r(s.red, x0 + 10 + i * 2, 94 + i * 2, 24 - i * 4, 2); }
    r(s.gold, x0 + 20, 48, 4, 26); r(s.gold, x0 + 15, 55, 14, 4);
  }
  for (let x = 48; x < VW - 48; x += 24) { r(s.stone, x, 0, 16, 4); r(s.stone, x + 12, 4, 4, 4); r(s.stone, x, VH - 4, 16, 4); r(s.stone, x, VH - 8, 4, 4); }
  const v = g.createRadialGradient(VW / 2, VH / 2, 120, VW / 2, VH / 2, 520); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = v; g.fillRect(0, 0, VW, VH);
  if (BACKS.size > 4) BACKS.clear();
  BACKS.set(w, c); return c;
}
const GLOWS = new Map();
function glow(x, y, rad, col, alpha) {
  let c = GLOWS.get(col);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 2, 64, 64, 64); v.addColorStop(0, col); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); GLOWS.set(col, c); }
  ctx.globalAlpha = alpha; ctx.drawImage(c, x - rad, y - rad, rad * 2, rad * 2); ctx.globalAlpha = 1;
}
function torch(x, y, s, n, scale) {
  const k = scale || 1, f = Math.floor(U.menuT * 9 + n * 3) % 4, hgt = [20, 25, 18, 23][f] * k, lean = [-2, 1, 2, -1][f] * k;
  glow(x, y - 10 * k, 70 * k, s.m, .3 + .04 * f);
  rectF(s.hi, x - 7 * k, y, 14 * k, 5 * k); rectF(s.stone, x - 3 * k, y + 5 * k, 6 * k, 14 * k);
  rectF(s.m, x - 6 * k, y - hgt * .6, 12 * k, hgt * .6); rectF(s.m, x - 3 * k + lean, y - hgt, 6 * k, hgt * .5);
  rectF(s.gold, x - 4 * k, y - hgt * .45, 8 * k, hgt * .45); rectF(s.l, x - 2 * k, y - hgt * .25, 4 * k, hgt * .25);
}
// drifting embers, snow, leaves or motes, chosen by realm
const FALLS = [1, 2, 5, 15];
function particles(w, s) {
  const down = FALLS.includes(w), t = U.menuT;
  for (let i = 0; i < 46; i++) {
    const sp = 12 + hash(i + 9) * 30, p = (hash(i + 77) * VH + t * sp) % VH, y = down ? p : VH - p;
    const x = (hash(i) * VW + Math.sin(t * (.4 + hash(i + 3)) + i) * 16 + VW) % VW, sz = hash(i + 5) > .8 ? 4 : 2;
    rectF(i % 3 === 0 ? s.l : i % 3 === 1 ? s.m : s.gold, x, y, sz, sz);
  }
}
function scene(w) {
  const s = shades(w);
  ctx.drawImage(backdrop(w), 0, 0);
  torch(22, 166, s, 0); torch(VW - 22, 166, s, 1); particles(w, s);
  return s;
}
const warrior = (w, cls, cos, x, y, size, col, dir) => ctx.drawImage(Spr.get('warrior', [WORLDS[w].pal[0], col || PCOL[0], WORLDS[w].pal[2]], { cls, cos: cos || 0, dir: dir === undefined ? 2 : dir, frame: Math.floor(U.menuT * 2.5) % 2 }), Math.round(x - size / 2), Math.round(y - (Math.floor(U.menuT * 2.5) % 2) * 2), size, size);

// ---------- title: logo, gate and menu ----------
const INTRO = 2.6;
const LOGO_M = ['XXX.......XXX', 'XXXX.....XXXX', 'XXXXX...XXXXX', 'XXX.XX.XX.XXX', 'XXX..XXX..XXX', 'XXX...X...XXX', 'XXX.......XXX', 'XXX...X...XXX', 'XXX..XXX..XXX', 'XXX...X...XXX', 'XXX.......XXX'];
function logo(x, y, s) {
  LOGO_M.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X') { rectF(s.red, x + i * 8 + 3, y + j * 9 + 3, 8, 9); } });
  LOGO_M.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X') rectF(j < 6 ? s.l : s.gold, x + i * 8, y + j * 9, 8, 9); });
  for (const [t, ty] of [['YSTIC', y + 2], ['AZE', y + 56]]) { T2(t, x + 114, ty + 4, s.red, 6, s.pal); T2(t, x + 111, ty, s.l, 6, s.pal); }
}
function gate(w, s, lit) {
  const cx = 560, floor = 440;
  for (let y = 40; y < floor; y += 22) for (const x of [372, 396, 700, 724]) { rectF(s.stone, x, y, 22, 20); rectF(s.hi, x, y, 22, 3); }
  for (let y = 40; y < 118; y += 22) for (let x = 420 + (y / 22 % 2) * 14; x < 690; x += 30) { rectF(s.lo, x, y, 28, 20); rectF(s.stone, x, y, 28, 3); }
  rectF(s.d, 452, 150, 216, floor - 150);
  for (let i = 0; i < 6; i++) { const hw = 100 - i * 14, top = 160 + i * 22, c = mix(s.d, s.m, .34 - i * .045); rectF(c, cx - hw, top, hw * 2, 5); rectF(c, cx - hw, top, 7, floor - top - i * 18); rectF(c, cx + hw - 7, top, 7, floor - top - i * 18); }
  rectF(s.gold, cx - 2, 262, 5, 28); rectF(s.gold, cx - 9, 270, 19, 5); glow(cx, 276, 60, s.m, .45 * lit);
  for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12), x = cx + Math.cos(a) * 116 - 14, y = 196 - Math.sin(a) * 84; rectF(s.hi, x, y, 28, 24); rectF(s.gold, x, y, 28, 4); }
  for (const x of [430, 662]) for (let y = 196; y < floor; y += 24) { rectF(s.stone, x, y, 28, 22); rectF(s.gold, x, y, 28, 3); }
  for (const x of [398, 700]) { rectF(s.gold, x - 2, 130, 28, 4); rectF(s.red, x, 134, 24, 96); rectF(s.red, x + 4, 230, 16, 6); rectF(s.red, x + 8, 236, 8, 6); rectF(s.gold, x + 10, 160, 4, 30); rectF(s.gold, x + 4, 168, 16, 4); }
  for (let j = 0; j < 7; j++) { const y = floor + j * j * 2 + j * 7, h = 7 + j * 4; for (let i = -6; i < 6; i++) { const wdt = 30 + j * 9, x = cx + i * wdt + (j % 2) * wdt / 2; if (x > 356 && x + wdt < 764) rectF(mix(s.d, s.m, .42 - Math.abs(i) * .05), x + 1, y + 1, wdt - 2, h - 2); } }
  torch(408, 356, s, 2, 1.6); torch(712, 356, s, 3, 1.6);
  [[U.sel, cx, 0], [(U.sel + 1) % 16, cx - 74, 1], [(U.sel + 2) % 16, cx + 74, 2]].forEach(([cls, x, n]) => { rectF(s.d, x - 22, floor + 8, 44, 6); warrior(w, cls, 0, x, floor - 52, 64, PCOL[n]); });
}
function drawTitle() {
  const s = shades(U.world), t = U.introT === undefined ? INTRO : U.introT, fade = a => clamp((t - a) / .5, 0, 1);
  ctx.drawImage(backdrop(U.world), 0, 0);
  ctx.globalAlpha = fade(.45); gate(U.world, s, fade(.45)); ctx.globalAlpha = fade(1.1); logo(28, 40, s); ctx.globalAlpha = fade(1.8);
  const rows = MENUS.title.rows(), c = Math.min(U.menuCur.title || 0, rows.length - 1);
  rows.forEach((r, i) => { const y = 184 + i * 54; button(36, y, 304, 46, s, i === c, r[0], '', 3); hit(36, y, 304, 46, () => { U.menuCur.title = i; r[2](); }); });
  wrap(rows[c][1], 320).forEach((l, i) => T2(l, 188, 460 + i * 20, s.dim, 2, s.pal, 'c'));
  T2('A: SELECT', 188, 510, s.gold, 2, s.pal, 'c');
  if (Cloud.badge()) T2(Cloud.badge(), 754, 12, s.l, 2, s.pal, 'r');
  ctx.globalAlpha = 1; particles(U.world, s);
  if (t < .45) { rectF('#000', 0, 0, VW, VH); torch(384, 290, s, 0, 2.4 * clamp(t / .4, .2, 1)); }
}
// ---------- start: four destinations ----------
const CARDART = [
  (s, x, y) => { for (const d of [-44, 44]) { rectF(s.hi, x + d - 16, y + 30, 32, 96); for (let i = -1; i < 2; i++) rectF(s.hi, x + d + i * 12 - 4, y + 18, 8, 12); rectF(s.red, x + d, y + 2, 16, 10); rectF(s.gold, x + d - 2, y + 2, 2, 18); } rectF(s.stone, x - 30, y + 50, 60, 76); rectF(s.d, x - 18, y + 72, 36, 54); glow(x, y + 110, 40, s.m, .7); warrior(U.world, U.sel, 0, x, y + 110, 48); },
  (s, x, y) => { for (let i = 0; i < 24; i++) { rectF(s.gold, x - 30 + i * 2.5, y + 80 - i * 2.5, 5, 5); rectF(s.gold, x + 30 - i * 2.5, y + 80 - i * 2.5, 5, 5); } warrior(U.world, 0, 0, x - 34, y + 90, 64, PCOL[0], 3); warrior(U.world, 2, 0, x + 34, y + 90, 64, PCOL[1], 1); },
  (s, x, y) => { glow(x, y + 60, 80, s.m, .5); const bob = Math.round(Math.sin(U.menuT * 2) * 2); ctx.drawImage(bossSprite(0, s.pal), x - 60, y + 2 + bob, 120, 120); warrior(U.world, U.sel, 0, x, y + 118, 40, PCOL[0], 0); },
  (s, x, y) => { for (let i = 0; i < 3; i++) { const r = 16 + i * 14; ctx.globalAlpha = Math.floor(U.menuT * 3) % 3 === i ? 1 : .55; rectF(s.gold, x - r, y + 60 - r, r * 2, 4); rectF(s.gold, x - r, y + 60 - r, 4, 8); rectF(s.gold, x + r - 4, y + 60 - r, 4, 8); ctx.globalAlpha = 1; } rectF(s.l, x - 4, y + 56, 8, 8); warrior(U.world, 4, 0, x - 34, y + 84, 56, PCOL[2]); warrior(U.world, 9, 0, x + 34, y + 84, 56, PCOL[3]); }
];
function drawStart() {
  const s = scene(U.world), rows = MENUS.start.rows(), c = Math.min(U.menuCur.start || 0, rows.length - 1);
  logoLine(s, 26); banner('START GAME', 84, s);
  rows.forEach((r, i) => {
    const x = 50 + i * 169, y = 152, sel = i === c, up = sel ? 8 : 0;
    if (sel) { ctx.globalAlpha = .25 + .1 * Math.sin(U.menuT * 5); plate(x - 7, y - up - 7, 175, 294, s.gold); ctx.globalAlpha = 1; }
    plate(x, y - up, 161, 280, sel ? s.l : s.gold, s.lo); plate(x + 6, y - up + 6, 149, 196, s.stone, s.bg);
    CARDART[i](s, x + 80, y - up + 28);
    const words = r[0].split(' '); plate(x + 8, y - up + 208, 145, 64, sel ? s.gold : s.stone, sel ? s.red : s.d); words.forEach((wd, j) => T2(wd, x + 80, y - up + 218 + j * 26, s.l, 3, s.pal, 'c'));
    hit(x, y - 8, 161, 290, () => { U.menuCur.start = i; r[2](); });
  });
  T2(rows[c][1], VW / 2, 462, s.l, 2, s.pal, 'c'); hints('A: SELECT   B: BACK', s, 506);
}
function logoLine(s, y) { T2('MYSTIC MAZE', VW / 2 + 3, y + 3, s.red, 6, s.pal, 'c'); T2('MYSTIC MAZE', VW / 2, y, s.l, 6, s.pal, 'c'); }
function drawMenu() {
  if (U.screen === 'title') return drawTitle();
  if (U.screen === 'start') return drawStart();
  const s = scene(U.world), m = MENUS[U.screen], rows = m.rows(), c = Math.min(U.menuCur[U.screen] || 0, rows.length - 1);
  logoLine(s, 26); banner(m.name, 90, s);
  const step = rows.length > 3 ? 74 : 84, top = 172 + (3 - Math.min(3, rows.length)) * 30;
  rows.forEach((r, i) => { const y = top + i * step; button(124, y, 520, step - 14, s, i === c, r[0], r[1], 3); hit(124, y, 520, step - 14, () => { U.menuCur[U.screen] = i; r[2](); }); });
  hints('A: SELECT   B: BACK', s, 500);
}

// ---------- Quick Match with a live look at the realm ----------
function drawQuick() {
  const s = scene(U.world), mayhem = QUICK.rounds[QUICK.r] === MODES.length;
  banner('QUICK MATCH', 16, s);
  const vals = { MODE: mayhem ? 'ALL EIGHT' : MODES[U.mode].name, WORLD: WORLDS[U.world].name, TEAMS: FORMATS[QUICK.f].name, 'CPU DIFFICULTY': QUICK.diff[QUICK.d][0], ROUNDS: mayhem ? 'MAYHEM  8' : String(QUICK.rounds[QUICK.r]), 'TIME LIMIT': QUICK.time[QUICK.t] + ' MIN' }, R = quickRows(), last = R.length - 1, step = last > 5 ? 63 : 76, H = step - (last > 5 ? 7 : 10), cur = Math.min(QUICK.cur, last);
  R.slice(0, last).forEach((name, i) => {
    const v = vals[name], y = 80 + i * step, sel = cur === i; button(52, y, 400, H, s, sel, '');
    T2(name, 252, y + (last > 5 ? 6 : 9), sel ? s.l : s.dim, 2, s.pal, 'c');
    const k = textW(v, 3) > 320 ? 2 : 3; const yv = y + (last > 5 ? 27 : 34); T2(v, 252, yv, s.l, k, s.pal, 'c'); T2('<', 68, y + H / 2 - 9, s.gold, 3, s.pal); T2('>', 436, y + H / 2 - 9, s.gold, 3, s.pal, 'r');
    hit(52, y, 400, H, x => { QUICK.cur = i; quickChange(name, x < 252 ? -1 : 1); });
  });
  panel(464, 80, 252, 370, s);
  const L = previewLayer(U.world, U.tseed), px = 476, py = 112, pw = 228, ph = 180;
  ctx.drawImage(L, 0, 0, 304, 240, px, py, pw, ph); warrior(U.world, U.sel, U.cos, px + 60, py + 60, 32);
  const nk = textW(WORLDS[U.world].name, 2) > 230 ? 1 : 2; T2(WORLDS[U.world].name, 590, 92, s.gold, nk, s.pal, 'c');
  const text = mayhem ? 'EIGHT ROUNDS, A NEW OBJECTIVE EACH TIME. PLACING SCORES 5, 3, 2, 1.' : MODES[U.mode].desc + (quickFormat().id !== 'free' ? '. ' + quickFormat().desc : '');
  wrap(text, 226).forEach((l, i) => T2(l, 590, 306 + i * 22, s.l, 2, s.pal, 'c'));
  const sel = cur === last; button(204, 466, 360, 46, s, sel, 'SELECT WARRIOR'); hit(204, 466, 360, 46, () => quickPick());
  hints('LEFT/RIGHT: CHANGE   B: BACK', s);
}

// ---------- warrior select ----------
const confirmWarrior = () => {
  if (!CLASSES[U.sel].ready) return sfx('hurt');
  if (U.stage === 0 && U.qNew !== null && U.qNew !== undefined) { Characters.create(U.qNew, U.sel, 0); U.qSlot = U.qNew; U.qNew = null; U.screen = 'qsheet'; U.qs = { cur: 0, del: 0 }; sfx('win'); }
  else if (U.stage === 0) { U.stage = 1; U.cos = 0; sfx('ok'); }
  else startQuick();
};
function drawSelect() {
  if (U.stage === 0 && U.qNew !== null && U.qNew !== undefined) return drawSelectQuest();   // a new quest: hero and companions together
  const w = U.world, s = scene(w);
  T2('CHOOSE YOUR WARRIOR', VW / 2, 18, s.l, 4, s.pal, 'c');
  for (let i = 0; i < 16; i++) {
    const x = 50 + (i % 4) * 106, y = 60 + Math.floor(i / 4) * 112, sel = U.sel === i;
    if (sel) { ctx.globalAlpha = .3; plate(x - 5, y - 5, 110, 116, s.gold); ctx.globalAlpha = 1; }
    plate(x, y, 100, 106, sel ? s.l : s.stone, sel ? s.red : s.lo);
    warrior(w, i, 0, x + 50, y + 12, 64); T2(CLASSES[i].name, x + 50, y + 88, sel ? s.l : s.dim, 1, s.pal, 'c');
    hit(x, y, 100, 106, () => { if (U.stage === 0 && U.sel === i) confirmWarrior(); else { U.sel = i; U.stage = 0; sfx('menu'); } });
  }
  const X = 482, cl = CLASSES[U.sel], kit = KITS[U.sel];
  panel(X, 60, 236, 442, s);
  glow(X + 86, 150, 90, s.m, .45); rectF(s.stone, X + 26, 190, 120, 8); rectF(s.gold, X + 38, 186, 96, 4);
  warrior(w, U.sel, U.stage ? U.cos : 0, X + 86, 70, 120);
  T2(cl.name, X + 118, 208, s.l, textW(cl.name, 3) > 216 ? 2 : 3, s.pal, 'c');
  if (U.stage === 0) {
    [['WEAPON', kit.normal.n], ['MAGIC', kit.magic.n], ['GUARD', DISP.runes !== 0 ? DEFENSES[KITS.indexOf(kit)].n : kit.def.n], [kit.form, kit.ult.n]].forEach(([k, v], i) => { const y = 242 + i * 44 + (i === 3 && DISP.runes !== 0 ? 9 : 0); T2(k, X + 118, y - 2, s.gold, textW(k, 2) > 216 ? 1 : 2, s.pal, 'c'); if (k === 'GUARD' && DISP.runes !== 0) T2(DEFENSES[U.sel].say, X + 118, y + 35, s.l, 1, s.pal, 'c'); T2(v, X + 118, y + 17, s.l, textW(v, 2) > 216 ? 1 : 2, s.pal, 'c'); });
  } else {
    T2('COSTUME', X + 118, 250, s.gold, 2, s.pal, 'c');
    for (let k = 0; k < 4; k++) { const x = X + 12 + k * 54, on = U.cos === k; plate(x, 278, 50, 56, on ? s.l : s.stone, on ? s.red : s.lo); warrior(w, U.sel, k, x + 25, 284, 44); hit(x, 278, 50, 56, () => { U.cos = k; sfx('menu'); }); }
    T2(COSTUMES[U.sel][U.cos], X + 118, 346, s.l, textW(COSTUMES[U.sel][U.cos], 2) > 216 ? 1 : 2, s.pal, 'c');
  }
  Belt.preview(ctx, U.sel, X + 168, 68, s.pal);
  const go = U.stage ? 'START' : 'CONFIRM'; button(X + 14, 440, 208, 48, s, true, go); hit(X + 14, 440, 208, 48, confirmWarrior);
  hints('B: BACK', s);
}

// ---------- quest slots ----------
function drawQuest() {
  const w = U.world, s = scene(w);
  banner('QUEST MODE', 18, s, 4); T2('THE SHATTERED KINGDOM', VW / 2, 80, s.dim, 2, s.pal, 'c');
  for (let i = 0; i < 3; i++) {
    const p = Characters.get(i), y = 108 + i * 108, sel = U.qCur === i;
    button(60, y, 648, 96, s, sel, '');
    if (p) {
      plate(76, y + 12, 72, 72, s.gold, s.bg); warrior(w, p.cls, p.cos, 112, y + 16, 64);
      T2(p.name, 168, y + 18, s.l, textW(p.name, 3) > 240 ? 2 : 3, s.pal); T2('LEVEL ' + p.level + '   GOLD ' + p.gold, 168, y + 52, s.gold, 2, s.pal);
      if (p.fw) { T2('EXPEDITION ' + p.fw.exp + (p.fw.run ? '  STAGE ' + (p.fw.run.stage + 1) + '/' + Expedition.long(p.fw.run) : ''), 168, y + 74, s.l, 2, s.pal); p.fw.comps.forEach((c, j) => warrior(w, c, 0, 612 + j * 52, y + 24, 48, PCOL[j + 1])); }
      else T2('A NEW CAMPAIGN AWAITS', 168, y + 74, s.dim, 2, s.pal);
    } else { plate(76, y + 12, 72, 72, s.stone, s.bg); T2('+', 112, y + 34, s.gold, 4, s.pal, 'c'); T2('NEW QUEST', 168, y + 26, s.l, 3, s.pal); T2('CREATE A WARRIOR', 168, y + 60, s.dim, 2, s.pal); }
    hit(60, y, 648, 96, () => { U.qCur = i; if (p) { U.qSlot = i; U.screen = 'qsheet'; U.qs = { cur: 0, del: 0 }; } else { U.qNew = i; U.selFrom = 'quest'; U.screen = 'select'; U.stage = 0; } sfx('ok'); });
  }
  button(294, 444, 180, 40, s, U.qCur === 3, 'BACK', '', 2); hit(294, 444, 180, 40, () => { U.screen = U.qBack || 'title'; sfx('menu'); });
  wrap(SaveManager.err || 'SAVED ON THIS DEVICE. ARCADE MATCHES ARE NOT AFFECTED.', 620).forEach((l, i) => T2(l, VW / 2, 496 + i * 18, s.dim, 2, s.pal, 'c'));
}

// ---------- settings: categories on the left, the chosen category on the right ----------
function settingWidget(s, k, val, right, y, sel) {
  if (/^\d+%$/.test(val)) {   // volume: ten segments
    const n = Math.round(parseInt(val, 10) / 10); for (let i = 0; i < 10; i++) rectF(i < n ? (sel ? s.l : s.gold) : s.stone, right - 168 + i * 11, y, 8, 14);
    T2(val, right, y, s.l, 2, s.pal, 'r');
  } else if (val === 'ON' || val === 'OFF') {
    const on = val === 'ON'; plate(right - 76, y - 5, 76, 24, on ? s.gold : s.stone, on ? s.red : s.d); rectF(on ? s.l : s.dim, on ? right - 24 : right - 70, y - 1, 16, 16); T2(val, on ? right - 52 : right - 26, y, s.l, 2, s.pal, 'c');
  } else T2(val, right, textW(val, 2) > 250 ? y + 4 : y, sel ? s.l : s.gold, textW(val, 2) > 250 ? 1 : 2, s.pal, 'r');
}

// ---------- shared dressing for the list screens (LAN, camp, quest sheet and the rest) ----------
function page(w, title, x, y, wdt, hgt) {
  const s = scene(w); panel(x, y, wdt, hgt, s);
  if (title) banner(title, y - 10 < 8 ? 8 : y - 10, s, textW(title, 3) > wdt - 90 ? 2 : 3);
  return s;
}
// the stages of an expedition as a road with a marker on each
function journey(s, route, stage, y) {
  const N = route ? route.length : 6, gap = Math.round(602 / (N - 1));
  for (let i = 0; i < N; i++) {
    const x = 82 + i * gap, done = i < stage, here = i === stage;
    if (i < N - 1) rectF(done ? s.gold : s.stone, x + 22, y + 20, gap - 44, 4);
    if (here) glow(x, y + 22, 44, s.m, .6 + .2 * Math.sin(U.menuT * 4));
    plate(x - 22, y, 44, 44, here ? s.l : done ? s.gold : s.stone, here ? s.red : s.lo);
    const col = done || here ? s.l : s.dim;
    if (i === N - 1) { rectF(col, x - 10, y + 10, 20, 16); rectF(col, x - 6, y + 26, 12, 8); rectF(s.d, x - 6, y + 16, 4, 6); rectF(s.d, x + 2, y + 16, 4, 6); }
    else if (N === 8 && i === 3) { rectF(col, x - 10, y + 10, 20, 16); rectF(col, x - 6, y + 26, 12, 4); rectF(col, x - 2, y + 30, 4, 4); }
    else T2(String(i + 1), x, y + 12, col, 3, s.pal, 'c');
  }
}
// screen changes fade in quickly; battle screens never do
let fadeFrom = 0, fadeScreen = '';
function menuFade() {
  if (U.screen !== fadeScreen) { fadeScreen = U.screen; fadeFrom = U.menuT; }
  if (['game', 'pause', 'results', 'versus'].includes(U.screen)) return;
  const k = 1 - (U.menuT - fadeFrom) / .18; if (k > 0) { ctx.globalAlpha = k; rectF('#000', 0, 0, VW, VH); ctx.globalAlpha = 1; }
}
