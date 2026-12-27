'use strict';
// ===== World Select: the 17 worlds and Random, each shown by its own gate, seal, walls and colours =====
const WORLD_NAME = [['INFERNAL', 'DUNGEON'], ['CRYSTAL', 'CAVERNS'], ['HAUNTED', 'FOREST'], ['HAUNTED', 'CRYPT'], ["PIRATE'S", 'COVE'], ["PHARAOH'S", 'TOMB'], ['GOBLIN', 'MINES'], ["DRAGON'S", 'KEEP'], ['POISON', 'MARSH'],
  ["VAMPIRE'S", 'CASTLE'], ['SUNKEN', 'KINGDOM'], ["WIZARD'S", 'TOWER'], ['IRON', 'CITADEL'], ["SPIDER'S", 'NEST'], ['CELESTIAL', 'TEMPLE'], ['CURSED', 'CARNIVAL'], ['THE', 'VOID']];
// Random World, no repeats: the worlds not yet played are remembered on this device until all 17 have had a turn
const worldBag = () => { try { return (JSON.parse(localStorage.getItem('mm_worlds')) || []).filter(i => WORLDS[i]); } catch (e) { return []; } };
function drawWorld() {
  let bag = worldBag(); if (!bag.length) bag = WORLDS.map((w, i) => i);
  const w = mrand.pick(bag.length > 1 ? bag.filter(i => i !== U.world) : bag);   // never the same place twice running bag.splice(bag.indexOf(w), 1);
  try { localStorage.setItem('mm_worlds', JSON.stringify(bag)); } catch (e) { }
  return w;
}

const WorldSel = (() => {
  const RANDOM = WORLDS.length, COLS = 6, N = RANDOM + 1;
  let cur = 0;
  function open() { cur = QUICK.rnd ? RANDOM : U.world; U.screen = 'world'; }
  function look(i) {   // the whole screen takes on the colours of the world under the cursor
    cur = i; if (i < RANDOM && i !== U.world) { U.world = i; U.tseed = Math.floor(Math.random() * 99999) + 1; }
    sfx('menu');
  }
  function fight() { QUICK.rnd = cur === RANDOM; if (cur < RANDOM) U.world = cur; quickStore(); startQuick(); }
  function back() { quickStore(); if (teamPlay()) TeamSel.open(); else { ModeSelect.open(); U.screen = 'quick'; } sfx('menu'); }

  function update() {
    if (Input.pressed('block') || Input.pressed('select')) return back();
    if (Input.pressed('interact')) { look(RANDOM); return; }
    const col = cur % COLS, row = Math.floor(cur / COLS); let n = cur;
    if (Input.pressed('left')) n = row * COLS + (col + COLS - 1) % COLS;
    if (Input.pressed('right')) n = row * COLS + (col + 1) % COLS;
    if (Input.pressed('up')) n = (cur + N - COLS) % N;
    if (Input.pressed('down')) n = (cur + COLS) % N;
    if (n !== cur) look(n);
    else if (Input.pressed('attack') || Input.pressed('start')) fight();
  }

  // bricks behind, floor in front, in one world's colours
  function room(w, x, y, wd, h, ground, s) {
    const pal = WORLDS[w].pal;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, wd, h); ctx.clip(); rectF(pal[0], x, y, wd, h);
    ctx.globalAlpha = .34; for (let i = 0; i < wd; i += s) for (let j = 0; j < h - ground; j += s) ctx.drawImage(Spr.get('wall', pal), x + i, y + j, s, s);
    ctx.globalAlpha = .8; for (let i = 0, k = 0; i < wd; i += s, k++) ctx.drawImage(Spr.get('floor', pal, { v: k % 4 }), x + i, y + h - ground, s, s);
    ctx.globalAlpha = 1; rectF(pal[1], x, y + h - ground, wd, 3); ctx.restore();
  }

  function tile(i) {
    const x = 7 + (i % COLS) * 126, y = 45 + Math.floor(i / COLS) * 108, at = cur === i, w = i < RANDOM ? i : Math.floor(U.menuT * 3) % RANDOM, s = shades(w);
    if (at) { ctx.globalAlpha = .3 + .14 * Math.sin(U.menuT * 6); plate(x - 4, y - 3, 132, 110, s.l); ctx.globalAlpha = 1; }
    plate(x, y, 124, 104, at ? s.l : s.stone, s.bg);
    room(w, x + 5, y + 5, 114, 60, 12, 32);
    if (i < RANDOM) ctx.drawImage(gateSprite(i, s.pal, at && Math.floor(U.menuT * 2) % 2 === 1), x + 38, y + 9, 48, 56);
    else T2('?', x + 62, y + 14, s.l, 6, s.pal, 'c');
    if (!at) { ctx.globalAlpha = .3; rectF(s.pal[0], x + 5, y + 5, 114, 60); ctx.globalAlpha = 1; }
    const name = i < RANDOM ? WORLD_NAME[i] : ['RANDOM', 'NO REPEAT'];
    name.forEach((line, j) => T2(line, x + 62, y + 69 + j * 16, at ? s.l : s.dim, 2, s.pal, 'c'));
    hit(x, y, 124, 104, () => { if (cur === i) fight(); else look(i); });
  }

  function preview(s) {
    const t = U.menuT, f = Math.floor(t * 4) % 2, rnd = cur === RANDOM, w = rnd ? Math.floor(t * 1.5) % RANDOM : cur, q = shades(w), W = WORLDS[w];
    plate(7, 372, 754, 142, q.l, q.bg);
    room(w, 13, 378, 250, 130, 26, 48);
    // the gate opens and shuts; the seal that guards it glints beside it
    ctx.drawImage(gateSprite(w, W.pal, Math.floor(t / 1.4) % 2 === 1), 26, 388, 96, 112);
    ctx.drawImage(Spr.get('emblem', W.pal, { w, s: 2, f: Math.floor(t * 6) % 4 }), 150, 388, 64, 64);
    // whoever lives here, pacing the floor
    ['walker', 'flyer', 'brute', 'caster'].forEach((k, i) => ctx.drawImage(Spr.get(k, W.pal, { f }), 126 + i * 34 + Math.round(Math.sin(t * 1.3 + i * 2) * 4), 466 + (i === 1 ? Math.round(Math.sin(t * 5) * 4) - 6 : 0), 32, 32));
    const fit = (text, y, col, k) => { while (k > 1 && textW(text, k) > 476) k--; T2(text, 515, y, col, k, q.pal, 'c'); };
    if (rnd) {
      const left = worldBag().length || RANDOM;
      fit('RANDOM WORLD', 392, q.gold, 4);
      fit('A NEW WORLD EVERY FIGHT', 438, q.l, 2);
      fit('NO REPEATS UNTIL ALL 17 ARE PLAYED', 462, q.l, 2);
      fit(left + ' STILL WAITING', 488, q.dim, 2);
    } else {
      fit(W.name, 390, q.gold, 4);
      fit('GUARDIAN: ' + W.guard, 434, q.l, 2);
      fit('SEAL: ' + REALMS[w].seal, 456, q.l, 2);
      fit('ON ESCAPE: ' + REALMS[w].cry, 478, q.dim, 2);
    }
    hit(7, 372, 754, 142, fight);
  }

  function draw() {
    const s = shades(U.world);
    ctx.drawImage(backdrop(U.world), 0, 0);
    banner('SELECT WORLD', 0, s, 3);
    hit(0, 0, 150, 40, back); T2('< BACK', 10, 14, s.l, 2, s.pal);
    hit(VW - 150, 0, 150, 40, () => look(RANDOM)); T2('RANDOM', VW - 10, 14, s.l, 2, s.pal, 'r');
    for (let i = 0; i < N; i++) tile(i);
    preview(s);
    hints('A: FIGHT   Y: RANDOM   B: ' + (teamPlay() ? 'TEAMS' : 'MODES'), s, 522);
  }
  return { open, update, draw };
})();
