'use strict';
// ===== Collection: everything you have met and won. Warriors and costumes, monsters, records and the jukebox =====
const Trove = (() => {
  const TILES = [['war', 'WARRIORS'], ['mon', 'MONSTERS'], ['rec', 'RECORDS'], ['juke', 'JUKEBOX']];
  const T = { view: 'hub', cur: 0, war: 0, cos: 0, rec: null };
  function open() { T.view = 'hub'; T.cur = 0; U.screen = 'trove'; sfx('page'); }
  function enter(i) {
    T.cur = i; const k = TILES[i][0];
    if (k === 'mon') return openMystics('trove');
    if (k === 'juke') return JB.open('trove');
    if (k === 'war') { T.war = U.sel; T.cos = U.cos; } else T.rec = gather();
    T.view = k; sfx('ok');
  }
  function back() { sfx('menu'); if (T.view === 'hub') U.screen = 'title'; else T.view = 'hub'; }
  // what has been won on this device: fight records, and the totals of every saved campaign
  function gather() {
    const q = { saves: 0, done: 0, best: 0, kills: 0, legend: 0 };
    for (const i of [0, 1, 2]) { const p = Characters.get(i), t = p && p.fw && p.fw.total; if (!t) continue; q.saves++; q.done += t.done; q.kills += t.kills; q.legend += t.legend; q.best = Math.max(q.best, t.best); }
    return { best: modeBests(), may: mayhemRecords(), q };
  }
  const found = () => Collection.stats().found, species = () => Object.keys(SPECIES).length;

  function update() {
    if (Input.pressed('block') || Input.pressed('select')) return back();
    if (T.view === 'hub') {
      let n = T.cur;
      if (Input.pressed('left') || Input.pressed('right')) n = T.cur ^ 1;
      if (Input.pressed('up') || Input.pressed('down')) n = T.cur ^ 2;
      if (n !== T.cur) { T.cur = n; sfx('menu'); }
      else if (Input.pressed('attack') || Input.pressed('start')) enter(T.cur);
    } else if (T.view === 'war') {
      let n = T.war;
      if (Input.pressed('left')) n = (n & 8) + (n + 7) % 8;
      if (Input.pressed('right')) n = (n & 8) + (n + 1) % 8;
      if (Input.pressed('up') || Input.pressed('down')) n = n ^ 8;
      if (n !== T.war) { T.war = n; sfx('menu'); }
      if (Input.pressed('swap') || Input.pressed('attack')) dress((T.cos + 1) % 4);
    } else if (Input.pressed('attack') || Input.pressed('start')) back();
  }
  function dress(c) { T.cos = c; sfx('menu'); }

  const man = (cls, cos, x, y, size, col, frame, pal) => ctx.drawImage(Spr.get('warrior', [pal[0], col, pal[2]], { cls, cos, dir: 2, frame }), Math.round(x), Math.round(y), size, size);
  const fit = (text, x, y, col, k, w, pal, align) => { while (k > 1 && textW(text, k) > w) k--; T2(text, x, y, col, k, pal, align || 'c'); };
  function cup(cx, y, s) {
    rectF(s.gold, cx - 30, y, 60, 36); rectF(s.gold, cx - 22, y + 36, 44, 10); rectF(s.gold, cx - 6, y + 46, 12, 22); rectF(s.gold, cx - 24, y + 68, 48, 10); rectF(s.l, cx - 23, y + 5, 7, 26);
    for (const d of [-1, 1]) { rectF(s.gold, cx + d * 30 - (d < 0 ? 14 : 0), y + 5, 14, 5); rectF(s.gold, cx + d * 44 - (d < 0 ? 0 : 5), y + 5, 5, 22); rectF(s.gold, cx + d * 30 - (d < 0 ? 14 : 0), y + 22, 14, 5); }
  }

  function art(kind, x, y, s, on) {
    const t = on ? U.menuT : 0, f = Math.floor(t * 4) % 2, pal = s.pal;
    if (kind === 'war') [0, 1, 2].forEach(i => man((Math.floor(t * 1.5) + i * 5) % 16, 0, x + 36 + i * 100, y + (i === 1 ? 8 : 24), i === 1 ? 112 : 88, PCOL[i], f, pal));
    else if (kind === 'mon') ['walker', 'brute', 'flyer'].forEach((k, i) => ctx.drawImage(Spr.get(k, pal, { f }), x + 36 + i * 100, y + (i === 1 ? 8 : 26) + (i === 2 ? f * 6 - 6 : 0), i === 1 ? 112 : 88, i === 1 ? 112 : 88));
    else if (kind === 'rec') { cup(x + 180, y + 26, s); if (on) for (let i = 0; i < 6; i++) { const a = U.menuT * 2 + i * 1.05; rectF(s.l, x + 180 + Math.round(Math.cos(a) * 82), y + 62 + Math.round(Math.sin(a) * 44), 5, 5); } }
    else for (let i = 0; i < 12; i++) { const h = on ? 14 + Math.round((1 + Math.sin(U.menuT * 7 + i * 1.7)) * 4) * 12 : 14 + (i * 37 % 5) * 12; for (let j = 0; j < h; j += 12) rectF(j + 12 >= h ? s.l : s.gold, x + 70 + i * 19, y + 116 - j, 15, 9); }
  }

  function hub(s) {
    const sub = { war: '16 WARRIORS, 4 COSTUMES EACH', mon: found() + ' OF ' + species() + ' CAUGHT', rec: 'BEST SCORES AND TROPHIES', juke: 'EVERY WORLD\'S MUSIC' };
    banner('COLLECTION', 8, s, 4);
    TILES.forEach(([k, label], i) => {
      const x = 12 + (i % 2) * 376, y = 74 + (i >> 1) * 218, on = T.cur === i;
      button(x, y, 368, 210, s, on, '');
      ctx.save(); if (!on) ctx.globalAlpha = .55; art(k, x + 4, y + 8, s, on); ctx.restore();
      T2(label, x + 184, y + 148, on ? s.l : s.dim, 4, s.pal, 'c');
      fit(sub[k], x + 184, y + 184, on ? s.gold : s.dim, 2, 344, s.pal);
      hit(x, y, 368, 210, () => enter(i));
    });
    hints('A: OPEN   B: MAIN MENU', s, 522);
  }

  function warriors(s) {
    const t = U.menuT, f = Math.floor(t * 3) % 2;
    banner('WARRIORS', 0, s, 3);
    for (let i = 0; i < 16; i++) {
      const x = 12 + (i % 8) * 93, y = 46 + (i >> 3) * 80, on = T.war === i;
      plate(x, y, 90, 76, on ? s.l : s.stone, on ? s.lo : s.bg);
      man(i, 0, x + 13, y + 6, 64, on ? PCOL[0] : s.m, on ? f : 0, s.pal);
      hit(x, y, 90, 76, () => { T.war = i; sfx('menu'); });
    }
    const c = T.war, K = KITS[c], R = Trove.ratings()[c];
    plate(12, 212, 744, 296, s.gold, s.bg);
    rectF(s.lo, 24, 224, 220, 196); rectF(s.gold, 24, 396, 220, 3);
    man(c, T.cos, 46, 228, 176, PCOL[0], f, s.pal);
    fit(CLASSES[c].name, 410, 226, s.l, 4, 310, s.pal);
    fit('AWAKENS AS ' + K.form, 410, 262, s.gold, 2, 330, s.pal);
    [['WEAPON', K.normal.n], ['MAGIC', K.magic.n], ['GUARD', K.def.n]].forEach(([a, b], j) => { const y = 296 + j * 32; T2(a, 264, y, s.dim, 2, s.pal); fit(b, 556, y, s.l, 2, 232, s.pal, 'r'); rectF(s.lo, 264, y + 20, 292, 2); });
    RATE_NAMES.forEach((n, j) => { const y = 228 + j * 46; T2(n, 578, y, s.dim, 2, s.pal); T2(String(R[j]), 740, y, s.l, 2, s.pal, 'r'); for (let k = 0; k < 10; k++) rectF(k < R[j] ? s.gold : s.stone, 578 + k * 16.4, y + 20, 13, 14); });
    fit(COSTUMES[c][T.cos], 410, 398, s.l, 3, 330, s.pal);   // the costume being worn, named in full
    for (let i = 0; i < 4; i++) {
      const x = 24 + i * 182, on = T.cos === i;
      plate(x, 428, 176, 72, on ? s.l : s.stone, s.lo);
      man(c, i, x + 56, 432, 64, PCOL[0], on ? f : 0, s.pal);
      hit(x, 428, 176, 72, () => dress(i));
    }
    hints('D-PAD: WARRIOR   A: COSTUME   B: BACK', s, 522);
  }

  function records(s) {
    const d = T.rec || (T.rec = gather()), val = v => v ? String(v) : '-';
    banner('RECORDS', 8, s, 3);
    const box = (x, w, head, rows) => {
      plate(x, 58, w, 448, s.stone, s.bg); fit(head, x + w / 2, 72, s.gold, 3, w - 24, s.pal);
      rows.forEach(([a, b], i) => { const y = 116 + i * 46; T2(a, x + 22, y, s.dim, 2, s.pal); fit(b, x + w - 22, y - 3, b === '-' ? s.dim : s.l, 3, 130, s.pal, 'r'); rectF(s.lo, x + 18, y + 26, w - 36, 2); });
    };
    box(12, 368, 'BEST ARCADE SCORES', MODES.map(m => [m.name, val(d.best[m.id])]));
    box(388, 368, 'TROPHIES', [['MAYHEM PLAYED', val(d.may.played)], ['MAYHEM CROWNS', val(d.may.won)], ['MAYHEM BEST', val(d.may.best)], ['EXPEDITIONS WON', val(d.q.done)], ['BEST EXPEDITION', val(d.q.best)], ['QUEST MONSTERS SLAIN', val(d.q.kills)], ['QUEST LEGENDS FOUND', val(d.q.legend)], ['SPECIES CAUGHT', found() + ' OF ' + species()]]);
    hints('B: BACK', s, 522);
  }

  function draw() {
    const s = shades(U.world);
    ctx.drawImage(backdrop(U.world), 0, 0);
    ({ hub, war: warriors, rec: records })[T.view](s);
    hit(0, 0, 130, 40, back); T2('< BACK', 10, 14, s.l, 2, s.pal);
  }
  return { open, update, draw, ratings: () => Showcase.ratings(), state: () => T };
})();
