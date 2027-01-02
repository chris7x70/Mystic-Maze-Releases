'use strict';
// ===== Collection: everything you have met and won. Warriors and costumes, monsters, records and the jukebox =====
const Trove = (() => {
  const TILES = [['war', 'WARRIORS'], ['mon', 'MONSTERS'], ['rec', 'RECORDS'], ['juke', 'JUKEBOX'], ['rare', 'RARE SIGHTINGS'], ['arms', 'LEGENDARY ARMS'], ['hoard', 'MONSTER LOOT'], ['bossloot', 'BOSS HOARDS'], ['arsenal', 'MYSTIC ARSENAL'], ['herald', 'HERALDRY']];
  const T = { view: 'hub', cur: 0, war: 0, cos: 0, rec: null };
  function open() { T.view = 'hub'; T.cur = 0; U.screen = 'trove'; sfx('page'); }
  function enter(i) {
    T.cur = i; const k = TILES[i][0];
    if (k === 'herald') { T.earned = Prestige.gallery(); T.view = 'herald'; T.deed = 0; return sfx('ok'); }
    if (k === 'arsenal') { T.view = 'arsenal'; T.arm = U.world % 17; return sfx('ok'); }
    if (k === 'bossloot') { T.view = 'bossloot'; T.world = 0; return sfx('ok'); }
    if (k === 'hoard') { T.hoard = MonsterLoot.discovered(); T.view = 'hoard'; T.page = 0; return sfx('ok'); }
    if (k === 'rare') { T.rare = Rare.sightings(); T.view = 'rare'; T.page = 0; return sfx('ok'); }
    if (k === 'mon') return openMystics('trove');
    if (k === 'juke') return JB.open('trove');
    if (k === 'arms') { T.arms = arms(); T.war = U.sel; } else if (k === 'war') { T.war = U.sel; T.cos = U.cos; } else T.rec = gather();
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
    if (T.view === 'herald') { const d = Input.pressed('left') ? -1 : Input.pressed('right') ? 1 : Input.pressed('up') ? -4 : Input.pressed('down') ? 4 : 0; if (d) { T.deed = (T.deed + d + 12) % 12; sfx('menu'); } return; }
    if (T.view === 'hub') {
      let n = T.cur;
      // two rows of two, then a row of six
      const low = T.cur >= 4;
      if (Input.pressed('left') || Input.pressed('right')) n = low ? 4 + ((T.cur - 4 + (Input.pressed('left') ? 5 : 1)) % 6) : T.cur ^ 1;
      if (Input.pressed('down')) n = low ? (T.cur < 7 ? 0 : 1) : T.cur >= 2 ? (T.cur === 2 ? 4 : 9) : T.cur + 2;
      if (Input.pressed('up')) n = low ? (T.cur < 7 ? 2 : 3) : T.cur < 2 ? (T.cur === 0 ? 4 : 9) : T.cur - 2;
      if (n !== T.cur) { T.cur = n; sfx('menu'); }
      else if (Input.pressed('attack') || Input.pressed('start')) enter(T.cur);
    } else if (T.view === 'war' || T.view === 'arms') {
      let n = T.war;
      if (Input.pressed('left')) n = (n & 8) + (n + 7) % 8;
      if (Input.pressed('right')) n = (n & 8) + (n + 1) % 8;
      if (Input.pressed('up') || Input.pressed('down')) n = n ^ 8;
      if (n !== T.war) { T.war = n; sfx('menu'); }
      if (T.view === 'war' && (Input.pressed('swap') || Input.pressed('attack'))) dress((T.cos + 1) % 4);
    } else if (T.view === 'arsenal') {
      let n = T.arm;
      if (Input.pressed('left')) n = (n + 16) % 17;
      if (Input.pressed('right')) n = (n + 1) % 17;
      if (Input.pressed('down')) n = n + 6 < 17 ? n + 6 : n % 6;
      if (Input.pressed('up')) n = n >= 6 ? n - 6 : n + 12 < 17 ? n + 12 : n + 6;
      if (n !== T.arm) { T.arm = n; sfx('menu'); }
    } else if (T.view === 'bossloot' && (Input.pressed('left') || Input.pressed('right'))) bossTurn(Input.pressed('left') ? -1 : 1);
    else if (T.view === 'hoard' && (Input.pressed('left') || Input.pressed('right'))) hoardTurn(Input.pressed('left') ? -1 : 1);
    else if (T.view === 'rare' && (Input.pressed('left') || Input.pressed('right'))) turn(Input.pressed('left') ? -1 : 1);
    else if (Input.pressed('attack') || Input.pressed('start')) back();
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
    TILES.slice(0, 4).forEach(([k, label], i) => {
      const x = 12 + (i % 2) * 376, y = 68 + (i >> 1) * 182, on = T.cur === i;
      button(x, y, 368, 176, s, on, '');
      ctx.save(); if (!on) ctx.globalAlpha = .55; ctx.translate(x + 184, y + 6); ctx.scale(.8, .8); art(k, -180, 0, s, on); ctx.restore();
      T2(label, x + 184, y + 122, on ? s.l : s.dim, 4, s.pal, 'c');
      fit(sub[k], x + 184, y + 156, on ? s.gold : s.dim, 2, 344, s.pal);
      hit(x, y, 368, 176, () => enter(i));
    });
    TILES.slice(4).forEach(([, label], i) => {
      const n = i + 4, x = 12 + i * 125, on = T.cur === n; button(x, 434, 119, 76, s, on, '');
      label.split(' ').forEach((w, j) => fit(w, x + 60, 450 + j * 28, on ? s.l : s.dim, 2, 107, s.pal));
      hit(x, 434, 119, 76, () => enter(n));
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
    RATE_NAMES.forEach((n, j) => { const y = 228 + j * 46; T2(n, 578, y, s.dim, 2, s.pal); T2(R[j].toFixed(1), 740, y, s.l, 2, s.pal, 'r'); for (let k = 0; k < 10; k++) rectF(k < Math.round(R[j]) ? s.gold : s.stone, 578 + k * 16.4, y + 20, 13, 14); });
    { const born = Rating.born(c); STATNAMES.forEach(([id, n], j) => { const y = 322 + j * 12; T2(n, 578, y, s.dim, 1, s.pal); T2(born.stats[id].toFixed(1), 740, y, s.l, 1, s.pal, 'r'); }); }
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

  // ---------- the sixteen class legends: only looks at the campaign saves, never writes ----------
  // which of them this device holds now, in any saved campaign: worn or in the vault
  function arms() {
    const out = {};
    // ever held: stays lit after it is sold
    for (const i of [0, 1, 2]) { const p = Characters.get(i); if (p && p.fw && typeof Records !== 'undefined') Records.arms(p.fw); }
    for (const [cls, a] of Object.entries(SaveManager.data.meta.arms || {})) { const g = gearById(a.id); if (g) out[cls] = { g, how: -1 }; }
    const look = (id, how) => { const g = gearById(id); if (!g || g.slot !== 'weapon' || g.only === undefined || !NAMED.some(u => u.id === id.split('.')[1])) return; const had = out[g.only]; if (!had || g.lv > had.g.lv || g.lv === had.g.lv && how > had.how) out[g.only] = { g, how }; };
    for (const i of [0, 1, 2]) { const p = Characters.get(i), F = p && p.fw; if (!F) continue; for (const id of F.inv || []) look(id, 0); for (const m of Object.values(F.roster || {})) if (m.gear && m.gear.weapon) look(m.gear.weapon, 1); }
    return out;
  }
  function armory(s) {
    const c = T.war, L = T.arms || (T.arms = arms()), n = Object.keys(L).length, f = Math.floor(U.menuT * 3) % 2;
    banner('LEGENDARY ARMS', 0, s, 3);
    for (let i = 0; i < 16; i++) {
      const x = 12 + (i % 8) * 93, y = 46 + (i >> 3) * 80, on = T.war === i, got = !!L[i];
      plate(x, y, 90, 76, on ? s.l : got ? s.gold : s.stone, on ? s.lo : s.bg);
      if (got) man(i, 0, x + 13, y + 6, 64, PCOL[0], on ? f : 0, s.pal); else man(i, 0, x + 13, y + 6, 64, s.stone, 0, [s.pal[0], s.stone, s.stone]);   // not yet found: a shape in the dark
      hit(x, y, 90, 76, () => { T.war = i; sfx('menu'); });
    }
    const it = L[c], u = NAMED.find(q => q.only === c && q.slot === 'weapon');
    plate(12, 212, 744, 296, s.gold, s.bg);
    fit(CLASSES[c].name, VW / 2, 228, s.gold, 3, 700, s.pal);
    fit(it ? it.g.name : 'NOT YET FOUND', VW / 2, 266, it ? s.l : s.dim, 4, 700, s.pal);
    if (it) {
      fit(u.say, VW / 2, 310, s.dim, 2, 700, s.pal);
      Equip.lines(it.g).slice(0, 5).forEach((t, i) => fit(t, VW / 2, 340 + i * 24, s.l, 2, 700, s.pal));
      fit('LEVEL ' + it.g.lv + (it.how > 0 ? '   WORN' : it.how ? '   HELD ONCE' : '   IN THE VAULT'), VW / 2, 476, s.gold, 2, 700, s.pal);
    } else { fit('A LEGEND WAITS IN QUEST LOOT', VW / 2, 350, s.l, 2, 700, s.pal); fit('PLAY ' + CLASSES[c].name + ' IN YOUR FELLOWSHIP TO FIND IT', VW / 2, 380, s.dim, 2, 700, s.pal); }
    hints('D-PAD: WARRIOR   ' + n + ' OF 16 HELD   B: BACK', s, 522);
  }

  const pages = () => Math.max(1, Math.ceil(Object.keys(T.rare || {}).length / 6));
  function turn(by) { if (pages() > 1) { T.page = ((T.page || 0) + by + pages()) % pages(); sfx('menu'); } }
  // only what you have seen with your own eyes: no names, no count, no empty slots before that
  function sights(s) {
    banner('RARE SIGHTINGS', 8, s, 3);
    const L = Object.entries(T.rare || {});
    if (!L.length) { plate(84, 160, 600, 180, s.stone, s.bg); T2('NOTHING YET', VW / 2, 214, s.l, 4, s.pal, 'c'); T2('SOMETHING IS OUT THERE', VW / 2, 270, s.dim, 2, s.pal, 'c'); }
    const wide = L.length <= 3, h = wide ? 150 : 76, at = wide ? [14, 48, 74, 100, 124] : [5, 27, 43, 59];
    L.slice((T.page || 0) * 6, (T.page || 0) * 6 + 6).forEach(([k, o], i) => {
      const D = RARE[k], y = 62 + i * h, W = WORLDS[D.world], g = o.got || o.first, won = o.beaten ? gearById('u.' + D.gear + '.1.1') : null; plate(12, y, 744, h - 4, s.gold, s.bg);
      fit(D.name, 36, y + at[0], s.l, wide ? 3 : 2, 420, s.pal, 'l'); fit(W.name, 732, y + at[0] + (wide ? 4 : 0), s.gold, 2, 290, s.pal, 'r');
      fit(D.tell, 36, y + at[1], s.dim, wide ? 2 : 1, 696, s.pal, 'l'); fit(won ? won.name + ': ' + won.own[0] : D.hint, 36, y + at[2], s.l, wide ? 2 : 1, 696, s.pal, 'l');
      fit('SEEN ' + o.seen + '   BEATEN ' + o.beaten + (o.beaten ? '   BEST ' + o.best + 'S   ' + D.wax + ' ' + o.wax : ''), 36, y + at[3], s.gold, wide ? 2 : 1, 696, s.pal, 'l');
      if (wide) fit((o.got ? 'RECOVERED' : 'FIRST SEEN') + ' ON EXPEDITION NO. ' + g.exp + (o.got && o.got.names.length > 1 ? ' BY ' + o.got.names.join(' AND ') : ''), 36, y + at[4], s.dim, 1, 696, s.pal, 'l');
    });
    if (pages() > 1) { hit(0, 514, VW / 2, 40, () => turn(-1)); hit(VW / 2, 514, VW / 2, 40, () => turn(1)); }
    hints(pages() > 1 ? '< >: PAGE ' + ((T.page || 0) + 1) + ' OF ' + pages() + '   B: BACK' : 'B: BACK', s, 522);
  }

  const hoardPages = () => Math.max(1, Math.ceil((T.hoard || []).length / 6));
  function hoardTurn(by) { T.page = (T.page + by + hoardPages()) % hoardPages(); sfx('menu'); }
  function hoards(s) {
    banner('MONSTER LOOT', 8, s, 3);
    const L = T.hoard || [];
    fit(L.length + ' OF ' + MonsterGear.all().length + ' DISCOVERED', VW / 2, 51, s.gold, 1, 700, s.pal);
    if (!L.length) { T2('NOTHING FOUND YET', VW / 2, 230, s.l, 3, s.pal, 'c'); T2('DEFEAT MONSTERS IN QUEST TO DISCOVER THEIR HOARDS', VW / 2, 276, s.dim, 1, s.pal, 'c'); }
    L.slice(T.page * 6, T.page * 6 + 6).forEach(({ q, n }, i) => {
      const y = 76 + i * 69, R = GEARRANK[q.rar], g = gearById('u.' + q.id + '.1.1');
      plate(12, y, 744, 64, R.c, s.bg);
      fit(q.n, 28, y + 8, R.c, 2, 530, s.pal, 'l'); fit(R.n + ' / ' + q.slot.toUpperCase(), 740, y + 8, s.gold, 1, 210, s.pal, 'r');
      fit('FOUND IN: ' + MonsterLoot.source(q) + '   FOUND ' + n, 28, y + 31, s.dim, 1, 700, s.pal, 'l');
      fit(Equip.lines(g)[0] || '', 28, y + 46, s.l, 1, 700, s.pal, 'l');
    });
    if (hoardPages() > 1) { hit(0, 514, VW / 2, 30, () => hoardTurn(-1)); hit(VW / 2, 514, VW / 2, 30, () => hoardTurn(1)); }
    hints(hoardPages() > 1 ? '< >: PAGE ' + (T.page + 1) + ' OF ' + hoardPages() + '   B: BACK' : 'B: BACK', s, 522);
  }
  function bossTurn(d) { T.world = (T.world + d + WORLDS.length) % WORLDS.length; sfx('menu'); }
  function bossHoards(s) {
    const w = T.world || 0, Q = BossGear.worlds[w], B = BOSSES[w], found = {}, totals = { kills: 0, material: 0 };
    for (const p of SaveManager.data.slots) if (p && p.fw && p.fw.bossHoard) { const h = p.fw.bossHoard; totals.kills += h.kills[w] || 0; totals.material += h.materials[w] || 0; for (const q of Q.items) found[q.id] = (found[q.id] || 0) + (h.finds[q.id] || 0); }
    banner('BOSS HOARDS', 8, s, 3);
    fit(WORLDS[w].name + '   ' + (w + 1) + '/' + WORLDS.length, VW / 2, 51, s.gold, 2, 700, s.pal);
    plate(12, 75, 744, 98, s.gold, s.bg); ctx.drawImage(bossSprite(w, s.pal), 30, 83, 80, 80);
    fit(B.name, 132, 85, s.l, 2, 610, s.pal, 'l');
    fit('BOSSES DEFEATED: ' + totals.kills, 132, 112, s.dim, 1, 610, s.pal, 'l');
    fit((totals.material ? Q.material.toUpperCase() : 'UNDISCOVERED MATERIAL') + '  X' + totals.material, 132, 139, s.gold, 1, 610, s.pal, 'l');
    for (let i = 0; i < 5; i++) {
      const q = Q.items[i], R = GEARRANK[q.rar], n = found[q.id] || 0, y = 181 + i * 64; plate(12, y, 744, 59, R.c, s.bg);
      fit(n ? q.n : 'UNDISCOVERED', 28, y + 9, n ? R.c : s.dim, 2, 530, s.pal, 'l'); fit(R.n, 740, y + 9, R.c, 1, 150, s.pal, 'r');
      const g = n ? gearById('u.' + q.id + '.1.1') : null; fit(n ? (Equip.lines(g)[0] || '') + '   FOUND ' + n : 'DEFEAT THIS BOSS IN QUEST', 28, y + 34, s.dim, 1, 700, s.pal, 'l');
    }
    hit(0, 514, VW / 2, 30, () => bossTurn(-1)); hit(VW / 2, 514, VW / 2, 30, () => bossTurn(1)); hints('< >: WORLD   B: BACK', s, 522);
  }
  // the seventeen Mystic Weapons: a shadow until one has been in your hands
  const finds = w => (SaveManager.data.meta.mystics || {})[w];
  function arsenal(s) {
    const n = T.arm || 0, W = WorldMystics.entries[n], got = finds(n), count = WorldMystics.entries.filter(q => finds(q.world)).length;
    banner('MYSTIC ARSENAL', 8, s, 3);
    fit(count + ' OF 17 DISCOVERED', VW / 2, 51, s.gold, 2, 700, s.pal);
    WorldMystics.entries.forEach((q, i) => {
      const x = 14 + (i % 6) * 124, y = 72 + Math.floor(i / 6) * 104, on = i === n, has = finds(i), pal = WORLDS[i].pal;
      plate(x, y, 120, 100, on ? s.l : has ? pal[1] : s.dim, has ? pal[0] : s.bg);
      // found: in its world's own colours. Not yet: only its shape
      const ic = Spr.get('wicon', has ? pal : [s.dim, s.dim, s.dim], { w: 'mw' + i });
      ctx.save(); if (!has) ctx.globalAlpha = .4; ctx.drawImage(ic, x + 28, y + 10, 64, 64); ctx.restore();
      fit(has ? 'FOUND' : '?', x + 60, y + 80, has ? pal[2] : s.dim, has ? 1 : 2, 110, s.pal);
      if (on) for (const [a, b, w, h] of [[x - 3, y - 3, 126, 4], [x - 3, y + 99, 126, 4], [x - 3, y - 3, 4, 106], [x + 119, y - 3, 4, 106]]) rectF(s.l, a, b, w, h);
      hit(x, y, 120, 100, () => { T.arm = i; sfx('menu'); });
    });
    plate(14, 390, 740, 116, got ? WORLDS[n].pal[1] : s.gold, s.bg);
    fit(got ? W.name.toUpperCase() : 'UNDISCOVERED', VW / 2, 402, got ? s.l : s.dim, 3, 712, s.pal);
    fit(got ? W.special : 'HIDDEN IN ' + WORLDS[n].name, VW / 2, 438, s.gold, 2, 712, s.pal);
    fit(got ? WORLDS[n].name + '     FOUND ' + got.claims + '     UNLEASHED ' + got.releases : 'IT APPEARS IN SOME ROUNDS. HOLD USE TO TAKE IT', VW / 2, 472, s.dim, 2, 712, s.pal);
    hints('B: BACK', s, 522);
  }
  // twelve prizes: in colour once earned, a shadow until then
  function herald(s) {
    const n = T.deed || 0, L = T.earned;
    banner('HERALDRY', 8, s, 3);
    fit(L.filter(q => q.on).length + ' OF ' + L.length + ' EARNED', VW / 2, 51, s.gold, 2, 700, s.pal);
    L.forEach((q, i) => {
      const x = 14 + (i % 4) * 187, y = 70 + Math.floor(i / 4) * 128, on = i === n, spec = Prestige.art(q.key), banr = spec.kind === 'banner';
      plate(x, y, 180, 122, on ? s.l : q.on ? s.gold : s.dim, s.bg);
      const c = q.on ? Heraldry.canvas(spec.kind, spec.her) : Heraldry.shadow(spec.kind, spec.her, s.dim), k = banr ? 1 : 1.5;
      ctx.drawImage(c, Math.round(x + 90 - c.width * k / 2), y + 4, c.width * k, c.height * k);
      fit(q.on ? q.reward : '? ? ?', x + 90, y + 108, q.on ? s.l : s.dim, 1, 170, s.pal);
      if (on) for (const [a, b, w, h] of [[x - 3, y - 3, 186, 4], [x - 3, y + 121, 186, 4], [x - 3, y - 3, 4, 128], [x + 179, y - 3, 4, 128]]) rectF(s.l, a, b, w, h);
      hit(x, y, 180, 122, () => { T.deed = i; sfx('menu'); });
    });
    const q = L[n];
    fit(q.on ? q.reward + ' IS YOURS' : q.what, VW / 2, 462, q.on ? s.gold : s.l, 3, 720, s.pal);
    fit(q.on ? q.what + '  -  DONE' : Math.min(q.have, q.need) + ' OF ' + q.need, VW / 2, 494, s.dim, 2, 720, s.pal);
    hints('B: BACK', s, 522);
  }
  function draw() {
    const s = shades(U.world);
    ctx.drawImage(backdrop(U.world), 0, 0);
    ({ hub, war: warriors, rec: records, rare: sights, arms: armory, hoard: hoards, bossloot: bossHoards, arsenal, herald })[T.view](s);
    hit(0, 0, 130, 40, back); T2('< BACK', 10, 14, s.l, 2, s.pal);
  }
  return { open, update, draw, ratings: () => Showcase.ratings(), state: () => T };
})();
