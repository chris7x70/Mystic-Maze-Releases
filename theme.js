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
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * SW / r.width - (SW - VW) / 2, y = (e.clientY - r.top) * VH / r.height;
  for (let i = HITS.length - 1; i >= 0; i--) { const h = HITS[i]; if (h.scr === U.screen && x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { const tap = () => { Sfx.unlock(); h.fn(x, y); }; if (!(window.TouchNav && TouchNav.defer(e, tap))) tap(); return; } }
  if (window.TouchNav) TouchNav.defer(e, () => { });   // a drag that starts between the buttons still moves through the list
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
// menus are written for a controller; at a keyboard they name the keys that do the same (on a keyboard X means BACK, so this matters)
const keyHint = t => typeof Input !== 'undefined' && Input.device && Input.device() === 'kb' ? t.replace(/\bA:/g, 'ENTER:').replace(/\bB:/g, 'ESC:').replace(/\bX:/g, 'C:').replace(/\bY:/g, 'V:') : t;
function hints(text, s, y) { const t = keyHint(text); T2(t, VW / 2, y || 522, s.dim, textW(t, 2) > VW - 12 ? 1 : 2, s.pal, 'c'); }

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
const LOGO_M = ['XXX.......XXX', 'XXXX.....XXXX', 'XXXXX...XXXXX', 'XXX.XX.XX.XXX', 'XXX..XXX..XXX', 'XXX...X...XXX', 'XXX.......XXX', 'XXX...X...XXX', 'XXX..XXX..XXX', 'XXX...X...XXX', 'XXX.......XXX'];
function logo(x, y, s) {
  LOGO_M.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X') { rectF(s.red, x + i * 8 + 3, y + j * 9 + 3, 8, 9); } });
  LOGO_M.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X') rectF(j < 6 ? s.l : s.gold, x + i * 8, y + j * 9, 8, 9); });
  for (const [t, ty] of [['YSTIC', y + 2], ['AZE', y + 56]]) { T2(t, x + 114, ty + 4, s.red, 6, s.pal); T2(t, x + 111, ty, s.l, 6, s.pal); }
}
function logoLine(s, y) { T2('MYSTIC MAZE', VW / 2 + 3, y + 3, s.red, 6, s.pal, 'c'); T2('MYSTIC MAZE', VW / 2, y, s.l, 6, s.pal, 'c'); }
function drawMenu() {
  if (U.screen === 'title') return drawTitle();
  const s = scene(U.world), m = MENUS[U.screen], rows = m.rows(), c = Math.min(U.menuCur[U.screen] || 0, rows.length - 1);
  logoLine(s, 26); banner(m.name, 90, s);
  const step = rows.length > 3 ? 74 : 84, top = 172 + (3 - Math.min(3, rows.length)) * 30;
  rows.forEach((r, i) => { const y = top + i * step; button(124, y, 520, step - 14, s, i === c, r[0], r[1], 3); hit(124, y, 520, step - 14, () => { U.menuCur[U.screen] = i; r[2](); }); });
  hints('A: SELECT   B: BACK', s, 500);
}

// ---------- warrior select: the arcade showcase (showcase.js); a new quest has a page of its own ----------
function drawSelect() {
  if (U.qNew !== null && U.qNew !== undefined) return drawSelectQuest();   // a new quest: hero and companions together
  Showcase.draw();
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
      if (p.fw) { T2('EXPEDITION ' + p.fw.exp + (p.fw.run ? '  STAGE ' + (p.fw.run.stage + 1) + '/' + Expedition.long(p.fw.run) : ''), 168, y + 74, s.l, 2, s.pal); p.fw.comps.forEach((c, j) => warrior(w, c, 0, 612 + j * 52, y + 24, 48, fellowCol(p.fw))); Heraldry.draw(ForgeStore.arms(p.fw), 536, y + 16, 1); }
      else T2('A NEW CAMPAIGN AWAITS', 168, y + 74, s.dim, 2, s.pal);
    } else { plate(76, y + 12, 72, 72, s.stone, s.bg); T2('+', 112, y + 34, s.gold, 4, s.pal, 'c'); T2('NEW QUEST', 168, y + 26, s.l, 3, s.pal); T2('CREATE A WARRIOR', 168, y + 60, s.dim, 2, s.pal); }
    hit(60, y, 648, 96, () => questPick(i));
  }
  const touched = typeof TouchNav !== 'undefined' && TouchNav.menu();
  (touched ? QUEST_ROW.slice(0, 2) : QUEST_ROW).forEach(([n], k) => { const x = (touched ? 170 : 60) + k * 220; button(x, 440, 208, 44, s, U.qCur === 3 + k, n, '', 2); hit(x, 440, 208, 44, () => questPick(3 + k)); });
  Verdict.line(SaveManager.err || 'SAVED ON THIS DEVICE', VW / 2, 496, 700, s.dim, 2, s.pal, 'c');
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
