'use strict';
// ===== Mode Select: eight arcade tiles, each a little scene made of the game's own sprites =====
// The screen is still called 'quick', so everything that came back to Quick Match comes back here.
// QUICK.cur: 0-7 are the tiles (two rows of four), 8 is the strip of match options under them.
const TILE_ORDER = ['key', 'rush', 'hunt', 'jail', 'relic', 'last', 'survival', 'siege'];
const TILE_NAME = { key: ['MYSTIC', 'KEY'], rush: ['TREASURE', 'RUSH'], hunt: ['MONSTER', 'HUNTER'], jail: ['PRISON', 'BREAK'], relic: ['RELIC', 'ROYALE'], last: ['LAST MAN', 'STANDING'], survival: ['SURVIVAL'], siege: ['DUNGEON', 'SIEGE'] };
// short words for this screen, so nothing shrinks or wraps
const TILE_SAY = { hunt: 'HUNT BOUNTY. CATCH MYSTIC MONSTERS.' }, TEAM_SHORT = { free: 'NONE', duos: 'DUOS', duel: 'DUEL', triple: 'TRIPLE', royale: 'ROYALE' };
const modeBests = () => { try { return JSON.parse(localStorage.getItem('mm_best')) || {}; } catch (e) { return {}; } };
function keepBest(mode, score) { const b = modeBests(); if (!(score > (b[mode] || 0))) return; b[mode] = score; try { localStorage.setItem('mm_best', JSON.stringify(b)); } catch (e) { } }

const ModeSelect = (() => {
  let opt = 0;
  const tileOf = () => Math.max(0, TILE_ORDER.indexOf(MODES[U.mode].id));
  const choose = i => { U.mode = MODES.findIndex(m => m.id === TILE_ORDER[i]); quickStore(); };
  const options = () => [...(teamPlay() && QUICK.rounds[QUICK.r] !== MODES.length ? ['TEAMS'] : []), 'CPU DIFFICULTY', 'ROUNDS', 'TIME LIMIT'];
  const value = k => k === 'TEAMS' ? TEAM_SHORT[FORMATS[QUICK.f].id] : k === 'CPU DIFFICULTY' ? QUICK.diff[QUICK.d][0] : k === 'ROUNDS' ? QUICK.rounds[QUICK.r] === MODES.length ? 'ALL 8' : String(QUICK.rounds[QUICK.r]) : QUICK.time[QUICK.t] + ' MIN';
  function open() { QUICK.cur = tileOf(); opt = 0; }
  // Mayhem draws its own eight worlds; everything else asks where to fight
  function fight() { quickStore(); if (QUICK.rounds[QUICK.r] === MODES.length) startQuick(); else { WorldSel.open(); sfx('ok'); } }
  function back() { Showcase.open(U.lineup); U.screen = 'select'; sfx('menu'); }
  function random() { let i = mrand.int(0, 6); if (i >= tileOf()) i++; QUICK.cur = i; choose(i); sfx('pick'); }

  function update() {
    Couch.restore();
    const c = Math.min(QUICK.cur, 8), L = Input.pressed('left'), R = Input.pressed('right'), go = Input.pressed('attack') || Input.pressed('start');
    if (Input.pressed('block') || Input.pressed('select')) return back();
    if (Input.pressed('interact')) return random();
    if (c < 8) {
      let n = c; const col = c % 4, row = c >> 2;
      if (L) n = row * 4 + (col + 3) % 4; if (R) n = row * 4 + (col + 1) % 4;
      if (Input.pressed('up')) n = row ? c - 4 : 8;
      if (Input.pressed('down')) n = row ? 8 : c + 4;
      if (n !== c) { QUICK.cur = n; if (n < 8) choose(n); sfx('menu'); }
      else if (go) { choose(c); fight(); }
    } else {
      const K = options(); opt = Math.min(opt, K.length - 1);
      if (L || R) { opt = (opt + (R ? 1 : K.length - 1)) % K.length; sfx('menu'); }
      else if (go) quickChange(K[opt], 1);
      else if (Input.pressed('swap')) quickChange(K[opt], -1);
      else if (Input.pressed('up') || Input.pressed('down')) { QUICK.cur = Input.pressed('up') ? tileOf() % 4 + 4 : tileOf() % 4; choose(QUICK.cur); sfx('menu'); }
    }
  }

  // ---------- the eight scenes, 172 by 104, drawn at (x, y). t stands still unless the tile is chosen ----------
  function scene(id, x, y, t, pal) {
    const spr = (n, o, X, Y, s, w) => ctx.drawImage(Spr.get(n, pal, o), Math.round(x + X), Math.round(y + Y), Math.round(w === undefined ? s : w), s);
    const man = (cls, X, Y, s, col, dir, step) => ctx.drawImage(Spr.get('warrior', [pal[0], col, pal[2]], { cls, cos: 0, dir, frame: step }), Math.round(x + X), Math.round(y + Y), s, s);
    const box = (c, X, Y, w, h) => rectF(c, x + X, y + Y, w, h), f = Math.floor(t * 4) % 2;
    ctx.globalAlpha = .28; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) spr('wall', {}, i * 44, j * 40, 44); ctx.globalAlpha = 1;
    box(pal[1], 0, 88, 172, 4); for (let i = 0; i < 6; i++) box(pal[0], i * 30, 92, 28, 12);
    if (id === 'key') {   // the key turns while the three seals light in turn
      const lit = t ? Math.floor(t * 1.6) % 4 : 0, w = 64 * Math.max(.15, Math.abs(Math.cos(t * 2.2)));
      spr('key', { k: 'mystic' }, 86 - w / 2, 4, 64, w);
      for (let i = 0; i < 3; i++) { const X = 26 + i * 48; box(i < lit ? pal[2] : pal[1], X, 62, 26, 26); box(pal[0], X + 4, 66, 18, 18); box(i < lit ? pal[2] : pal[1], X + 9, 71, 8, 8); }
    } else if (id === 'rush') {   // the chest bursts and keeps pouring
      const p = (t * .8) % 1.6;
      spr('chest', { s: t && p > .3 ? 2 : 0 }, 54, 30, 64);
      if (t && p > .3) for (let i = 0; i < 12; i++) { const k = (p - .3 + i * .07) % 1.3, a = (i / 11 - .5) * 2.4, X = 70 + Math.sin(a) * k * 90, Y = 40 - Math.cos(a) * k * 80 + k * k * 70; if (Y < 74) spr(i % 3 ? 'gold' : 'gem', {}, X, Y, 32); }
      spr('pile', {}, 4, 58, 32); spr('pile', {}, 136, 58, 32); spr('bag', {}, 24, 60, 32);
    } else if (id === 'hunt') {   // the creature shrinks into the crystal
      const p = t ? (t * .6) % 1.5 : 0, k = clamp((p - .4) / .8, 0, 1), s = Math.round(64 - 52 * k);
      man(1, 4, 40, 48, pal[1], 1, f);
      spr('mcrystal', {}, 112, 34, 56);
      spr('m_dragon', { f }, 52 + k * 66 + (64 - s) / 4, 20 + k * 18, s);
      if (k > 0) for (let i = 0; i < 6; i++) box(pal[2], 60 + ((i * 17 + t * 90) % 70), 46 + Math.sin(i * 2 + t * 9) * 14, 5, 5);
    } else if (id === 'jail') {   // the bars give way and the prisoners march out
      const p = t ? (t * .55) % 1.8 : 0, k = clamp((p - .6) * 2, 0, 1);
      for (let i = 0; i < 3; i++) spr('captive', { k: i, d: k ? 1 : 2, f }, 26 + i * 40 + (k ? clamp(p - 1, 0, 1) * 70 : 0), 40, 48);
      box(pal[2], 14, 12, 144, 6);
      for (let i = 0; i < 8; i++) { const X = 18 + i * 19, side = i < 4 ? -1 : 1; if (!k) box(pal[2], X, 18, 6, 70); else { box(pal[2], X + side * k * 22, 18 + k * 8, 6, 24); box(pal[2], X + side * k * 34, 56 + k * 20, 6, 24 - k * 16); } }
    } else if (id === 'relic') {   // three altars light and their armies march out
      const lit = t ? Math.floor(t * 1.4) % 5 : 0;
      for (let i = 0; i < 3; i++) {
        const X = 14 + i * 56, on = i < lit;
        box(on ? pal[2] : pal[1], X, 40, 36, 8); box(pal[1], X + 6, 48, 24, 18); box(on ? pal[2] : pal[1], X, 66, 36, 6);
        spr('relic', {}, X + 2, 8 + (on ? Math.round(Math.sin(t * 6 + i)) * 2 : 0), 32);
        if (on) { box(pal[2], X + 16, 0, 4, 8); box(pal[2], X - 4, 20, 6, 4); box(pal[2], X + 34, 20, 6, 4); man([0, 13, 6][i], X + (i - 1) * ((t * 20) % 10), 60, 32, PCOL[i], 2, f); }
      }
    } else if (id === 'last') {   // two warriors, blades crossing
      const p = t ? Math.abs(Math.sin(t * 3)) : 0, gap = Math.round((1 - p) * 18);
      man(0, 4 - gap / 2, 26, 64, PCOL[0], 1, f);
      ctx.save(); ctx.translate(x + 168 + gap / 2, y + 26); ctx.scale(-1, 1); ctx.drawImage(Spr.get('warrior', [pal[0], PCOL[1], pal[2]], { cls: 4, cos: 0, dir: 1, frame: f }), 0, 0, 64, 64); ctx.restore();
      spr('wicon', { w: 'sword' }, 58 - gap, 20, 48); ctx.save(); ctx.translate(x + 114 + gap, y + 20); ctx.scale(-1, 1); ctx.drawImage(Spr.get('wicon', pal, { w: 'sword' }), 0, 0, 48, 48); ctx.restore();
      if (p > .9) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(pal[2], 83 + Math.cos(a) * 26, 26 + Math.sin(a) * 22, 6, 6); }
    } else if (id === 'survival') {   // running for your life
      const run = Math.floor(t * 9) % 2, b = run * 3;
      man(3, 112, 34 - b, 56, PCOL[0], 1, run);
      spr('m_reaper', { f: run }, 4 + Math.round(Math.sin(t * 2) * 6), 24, 64); spr('m_wolf', { f: 1 - run }, 66 + Math.round(Math.sin(t * 3) * 5), 56, 36);
      for (let i = 0; i < 4; i++) box(pal[1], 170 - ((t * 130 + i * 47) % 70), 66 + i * 6, 12, 3);
    } else {   // the lord comes through the portal
      const p = t ? (t * .5) % 1.6 : 1, g = clamp(p, 0, 1);
      for (let i = 0; i < 4; i++) { const w = 96 - i * 22 + (t ? Math.round(Math.sin(t * 7 + i * 2)) * 4 : 0), c = i % 2 ? pal[0] : pal[1]; box(c, 86 - w / 2, 4 + i * 11, w, 86 - i * 14); }
      const s = Math.round(32 + 56 * g); spr('brute', { f }, 86 - s / 2, 90 - s, s);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t * 2; box(pal[2], 83 + Math.cos(a) * 58, 45 + Math.sin(a) * 40, 6, 6); }
      man(5, 4, 56, 32, pal[1], 1, f);
    }
  }
  function tile(i, s) {
    const x = 7 + (i % 4) * 190, y = 50 + (i >> 2) * 154, id = TILE_ORDER[i], sel = tileOf() === i, at = QUICK.cur === i, mayhem = QUICK.rounds[QUICK.r] === MODES.length;
    if (at) { ctx.globalAlpha = .25 + .12 * Math.sin(U.menuT * 6); plate(x - 4, y - 3, 192, 156, s.gold); ctx.globalAlpha = 1; }
    plate(x, y, 184, 150, at || sel && !mayhem ? s.l : s.stone, sel ? s.lo : s.bg);
    ctx.save(); ctx.beginPath(); ctx.rect(x + 6, y + 6, 172, 104); ctx.clip(); rectF(s.pal[0], x + 6, y + 6, 172, 104);
    scene(id, x + 6, y + 6, sel || mayhem ? U.menuT + .001 : 0, s.pal);
    if (!sel && !mayhem) { ctx.globalAlpha = .4; rectF(s.pal[0], x + 6, y + 6, 172, 104); ctx.globalAlpha = 1; }
    ctx.restore();
    const n = TILE_NAME[id];
    n.forEach((line, j) => T2(line, x + 92, y + (n.length > 1 ? 112 + j * 18 : 121), sel ? s.l : s.dim, 2, s.pal, 'c'));
    hit(x, y, 184, 150, () => { if (QUICK.cur === i) fight(); else { QUICK.cur = i; choose(i); sfx('menu'); } });
  }
  function draw() {
    const s = shades(U.world), m = MODES[U.mode], mayhem = QUICK.rounds[QUICK.r] === MODES.length;
    ctx.drawImage(backdrop(U.world), 0, 0);
    banner('SELECT GAME MODE', 0, s, 3);
    hit(0, 0, 150, 40, back); T2('< BACK', 10, 14, s.l, 2, s.pal);
    hit(VW - 150, 0, 150, 40, random); T2('RANDOM', VW - 10, 14, s.l, 2, s.pal, 'r');
    for (let i = 0; i < 8; i++) tile(i, s);
    plate(7, 359, 754, 87, s.stone, s.bg);
    const fit = (text, y, col, k) => { while (k > 1 && textW(text, k) > 736) k--; T2(text, VW / 2, y, col, k, s.pal, 'c'); };
    const people = (U.couch || [0]).length, F = quickFormat(), best = modeBests()[m.id];
    fit(mayhem ? 'MAYHEM CHAMPIONSHIP' : m.name, 368, s.gold, 3);
    fit(mayhem ? 'EIGHT ROUNDS, A NEW OBJECTIVE EACH TIME' : TILE_SAY[m.id] || m.desc, 398, s.l, 2);
    fit(QUICK.time[QUICK.t] + ' MIN   ' + F.name + '   ' + people + (people > 1 ? ' PLAYERS' : ' PLAYER') + (F.id === 'free' && people < 4 ? ' + ' + (4 - people) + ' CPU' : '') + (mayhem ? '' : best ? '   YOUR BEST ' + best : ''), 424, s.dim, 2);
    const K = options(); opt = Math.min(opt, K.length - 1);
    const w = Math.floor((754 - (K.length - 1) * 4) / K.length);
    let x = 7;
    K.forEach((k, i) => {
      const sel = QUICK.cur === 8 && opt === i, v = value(k);
      button(x, 454, w, 58, s, sel, '');
      const label = k === 'CPU DIFFICULTY' ? 'CPU' : k === 'TIME LIMIT' ? 'TIME' : k;
      T2(label, x + w / 2, 462, sel ? s.l : s.dim, 2, s.pal, 'c');
      let z = 2; while (z > 1 && textW(v, z) > w - 14) z--;
      T2(v, x + w / 2, z > 1 ? 486 : 490, s.l, z, s.pal, 'c');
      hit(x, 454, w, 58, () => { QUICK.cur = 8; opt = i; quickChange(k, 1); });
      x += w + 4;
    });
    hints(QUICK.cur === 8 ? 'A: CHANGE   LEFT/RIGHT: PICK   B: WARRIORS' : (mayhem ? 'A: FIGHT' : 'A: WORLD') + '   Y: RANDOM   DOWN: OPTIONS   B: WARRIORS', s, 522);
  }
  return { open, update, draw };
})();
const drawQuick = () => ModeSelect.draw(), updateQuick = () => ModeSelect.update();
