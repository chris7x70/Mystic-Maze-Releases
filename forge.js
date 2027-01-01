'use strict';
// ===== The Fellowship Forge: the screen where a Fellowship is named and given its arms =====
// Name, team color, banner. Every control is a button with a key. Arrows move to the nearest one that way, A presses it, a finger presses it directly.
// a name on one line, or on two broken near its middle
const forgeLines = (t, most = 29) => { if (t.length <= most) return [t]; let at = -1; for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (at < 0 || Math.abs(i - t.length / 2) < Math.abs(at - t.length / 2))) at = i; return at < 0 ? [t] : [t.slice(0, at), t.slice(at + 1)]; };
const FellowForge = {
  S: null,
  // founding goes step by step to a reveal; a later visit is three pages with SAVE on each
  steps: () => [['name', 'NAME'], ['colour', 'TEAM COLOUR'], ['banner', 'BANNER']].concat(FellowForge.S && FellowForge.S.mode !== 'found' ? [] : [['found', 'READY']]),
  // the arms follow the name until they are changed by hand
  arms() { const S = FellowForge.S; return S.own ? S.her : S.her = Heraldry.suggest(S.cur.words.length ? S.cur.words.map(w => w.family) : ['brotherhood', 'honor'], S.cur.text); },
  // o: p, mode ('found' | 'edit' | 'upgrade'), done()
  open(o) {
    const p = o.p, id = p.fw.identity, was = id && id.name && id.name.wordIds;
    const S = FellowForge.S = { p, mode: o.mode || 'edit', done: o.done, tab: 'name', over: null, build: false, at: 'go', items: [], len: 3, fam: [], lock: [], shape: null, seed: (Date.now() % 1000000) | 1, list: [], cur: null, hue: TeamHue.mine(p.fw) };
    // a kept or typed name has no words behind it: three words are offered all the same
    if (was && was.length) { S.len = was.length; S.fam = id.name.familyIds.slice(); S.cur = { text: id.name.display, template: id.name.templateId, words: was.map(ForgeWords.word).filter(Boolean), kept: true }; if (S.cur.words.length !== S.len) S.cur.words = []; }
    if (!S.cur && S.mode !== 'found') S.cur = { text: p.fw.name, template: '', words: [], kept: true };   // yours until you press another
    if (!S.fam.length) { const r = ForgeNames.rng(S.seed), ids = ForgeWords.families.map(f => f.id); while (S.fam.length < 3) { const f = ids[Math.floor(r() * ids.length)]; if (!S.fam.includes(f)) S.fam.push(f); } }
    FellowForge.make(!S.cur);
    if (id && id.heraldry) { S.her = Heraldry.clean(id.heraldry); S.own = true; }
    S.at = S.mode === 'found' ? 'name0' : 'go';
    U.screen = 'forge'; sfx('page');
  },
  deeds: () => (typeof Prestige !== 'undefined' ? Prestige.open(FellowForge.S.p) : []),
  // new suggestions; pick: take the first of them
  make(pick) {
    const S = FellowForge.S;
    S.list = ForgeNames.suggest({ families: S.fam.slice(0, S.len), seed: S.seed, lock: S.lock.slice(0, S.len), template: S.shape, open: FellowForge.deeds() });
    if (!S.list.length && S.shape) { S.shape = null; return FellowForge.make(pick); }
    if (pick && S.list.length) S.cur = S.list[0];
  },
  again(pick = true) { const S = FellowForge.S; S.seed = (S.seed * 48271 + 11) % 2147483647; FellowForge.make(pick); },
  // "more names": another draw, from three other symbols unless some are being worked with by hand
  more() {
    const S = FellowForge.S;
    if (!S.build) { const r = ForgeNames.rng(S.seed + 7), ids = ForgeWords.families.map(f => f.id); S.fam = []; S.lock = []; S.shape = null; while (S.fam.length < S.len) { const f = ids[Math.floor(r() * ids.length)]; if (!S.fam.includes(f)) S.fam.push(f); } }
    FellowForge.again(false); sfx('menu');
  },
  length(n) {
    const S = FellowForge.S, r = ForgeNames.rng(S.seed + n), ids = ForgeWords.families.map(f => f.id);
    while (S.fam.length < n) { const f = ids[Math.floor(r() * ids.length)]; if (!S.fam.includes(f)) S.fam.push(f); }
    S.len = n; S.lock = []; S.shape = null; FellowForge.again(); sfx('ok');
  },
  family(k, id) { const S = FellowForge.S; S.fam[k] = id; S.lock[k] = null; S.shape = null; S.over = null; S.at = 'fam' + k; FellowForge.again(); sfx('ok'); },
  // the word chosen by hand stays; the name is built round it
  choose(k, w) {
    const S = FellowForge.S, lock = S.lock.slice(); lock[k] = w;
    if (!ForgeNames.templates(S.len).some(t => ForgeNames.fits(t, lock.slice(0, S.len)))) return sfx('denied');
    S.lock = lock; S.shape = null; S.over = null; S.at = 'word' + k; FellowForge.again(); sfx('equip');
  },
  toggle(k) { const S = FellowForge.S; S.lock[k] = S.lock[k] ? null : S.cur.words[k]; sfx('menu'); },
  swap() {
    const S = FellowForge.S, turn = L => { const a = L.slice(0, S.len); a.push(a.shift()); return a.concat(L.slice(S.len)); };
    S.fam = turn(S.fam); const l = S.lock.slice(); while (l.length < S.len) l.push(null); S.lock = turn(l); S.shape = null; FellowForge.again(); sfx('menu');
  },
  keepShape() { const S = FellowForge.S; S.shape = S.shape ? null : S.cur.template; FellowForge.again(false); sfx('menu'); },
  // building by hand starts from a name that is made of words
  build(on) { const S = FellowForge.S; S.build = on; S.lock = []; S.shape = null; if (on && S.cur.words.length !== S.len) FellowForge.again(); S.at = on ? 'word0' : 'build'; sfx('menu'); },
  // the team color, and a banner to match it
  colour(h) { const S = FellowForge.S; FellowForge.arms(); S.hue = h; S.her.palette = HUE_ARMS[h]; S.own = true; sfx('equip'); },
  surprise() {
    const S = FellowForge.S, open = FellowForge.deeds(), pick = (n, lock) => { let i; do i = mrand.int(0, n - 1); while (lock(i) && !open.includes(lock(i))); return i; }, em = () => HER.emblems[pick(HER.emblems.length, i => HER_EMBLEM_LOCK[HER.emblems[i]])];
    S.her = { shield: pick(HER.shields.length, () => null), banner: pick(HER.banners.length, i => [].concat(HER.banners[i])[1]), pattern: pick(HER.patterns.length, () => null), palette: HUE_ARMS[S.hue], border: pick(HER.borders.length, i => HER.borders[i][2]), crest: pick(HER.crests.length, i => HER.crests[i][2]), first: em(), second: mrand.chance(.5) ? em() : null, third: null };
    S.own = true; sfx('equip');
  },
  finish() {
    const S = FellowForge.S; if (!S.cur) return sfx('denied');
    if (typeof ForgeStore !== 'undefined') ForgeStore.found(S.p, S); else { S.p.fw.name = S.cur.text; S.p.fw.hue = S.hue; SaveManager.save(); }
    FellowForge.S = null; sfx('win'); S.done();
  },
  leave() { const S = FellowForge.S; if (S.mode === 'upgrade' && typeof ForgeStore !== 'undefined') ForgeStore.keep(S.p); FellowForge.S = null; sfx('menu'); S.done(); },
  back() {
    const S = FellowForge.S; if (S.over) { S.over = null; sfx('menu'); return; }
    if (S.build) return FellowForge.build(false);
    const i = FellowForge.steps().findIndex(t => t[0] === S.tab); if (i > 0) { S.tab = FellowForge.steps()[i - 1][0]; S.at = 'go'; sfx('menu'); return; }
    if (S.mode === 'found') return sfx('denied'); FellowForge.leave();
  },
  // ---------- moving and pressing ----------
  update() {
    const S = FellowForge.S; if (!S) { U.screen = 'quest'; return; }
    const v = menuNav(), h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), cur = S.items.find(b => b.key === S.at) || S.items[0];
    if (Input.pressed('block') || Input.pressed('select')) return FellowForge.back();
    if ((v || h) && cur) {
      // a row with arrows of its own takes left and right for itself
      if (h && cur.side) { cur.side(h); sfx('menu'); return; }
      const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2; let best = null, bv = 1e9;
      for (const b of S.items) {
        const dx = b.x + b.w / 2 - cx, dy = b.y + b.h / 2 - cy, along = h ? dx * h : dy * v, off = h ? Math.abs(dy) : Math.abs(dx);
        if (b === cur || along <= 2 || h && off > Math.max(cur.h, b.h) * .7) continue;
        const d = along + off * (v ? .35 : 2) + (v && Math.abs(dy) > cur.h * .6 ? 0 : v ? 1000 : 0); if (d < bv) { bv = d; best = b; }
      }
      if (best) { S.at = best.key; sfx('menu'); }
      return;
    }
    if (Input.pressed('swap') && cur && cur.alt) return cur.alt();
    if (Input.pressed('attack') || Input.pressed('start')) if (cur && cur.go) cur.go();
  },
  // one button. paint(s, on) draws it; without paint it is a plain labelled button
  btn(key, x, y, w, h, label, go, more) {
    const S = FellowForge.S, s = FellowForge.s, m = more || {}, on = S.at === key;
    S.items.push({ key, x, y, w, h, go, side: m.side, alt: m.alt });
    if (m.paint) m.paint(on); else { plate(x, y, w, h, on ? s.l : m.lit ? s.gold : s.stone, on ? s.red : m.lit ? s.d : s.lo); T2(label, x + w / 2, y + h / 2 - (textW(label, 2) > w - 10 ? 3 : 7), on ? s.l : s.gold, fitK(label, w - 10, 2), s.pal, 'c'); }
    hit(x, y, w, h, () => { S.at = key; if (go) go(); });
  },
  draw() {
    const S = FellowForge.S; if (!S) return; const s = FellowForge.s = shades(KEEPPAL);
    hqBack('fellowship', s); S.items = [];
    panel(8, 4, 752, 512, s);   // one quiet sheet, so nothing behind it competes with the words
    if (S.over) FellowForge.overlays[S.over.kind](s, S); else {
      const L = FellowForge.steps(), w = Math.floor(728 / L.length) - 6;
      L.forEach(([id, name], i) => FellowForge.btn('tab_' + id, 20 + i * (w + 8), 14, w, 30, '', () => { S.tab = id; S.build = false; sfx('menu'); }, { paint: on => { const lit = S.tab === id, x = 20 + i * (w + 8); plate(x, 14, w, 30, on ? s.l : lit ? s.gold : s.stone, on ? s.red : lit ? s.d : s.lo); T2((i + 1) + '  ' + name, x + w / 2, 22, on || lit ? s.l : s.dim, 2, s.pal, 'c'); } }));
      if (S.tab !== 'found') FellowForge.card(s, S);
      FellowForge.tabs[S.tab](s, S);
    }
    if (!S.items.some(b => b.key === S.at) && S.items.length) S.at = S.items[0].key;
  },
  // who you are, on every page: arms, name, color
  card(s, S) {
    const H_ = FellowForge.arms(), col = PCOL[S.hue];
    plate(20, 52, 728, 72, col, s.lo); Heraldry.draw(H_, 30, 56, 1);
    T2('YOUR FELLOWSHIP', 92, 60, s.dim, 1, s.pal);
    const t = S.cur.text.toUpperCase(); T2(t, 92, 76, s.l, fitK(t, 500, 3), s.pal);
    rectF(col, 92, 106, 12, 12); T2(HUE_NAMES[S.hue] + ' TEAM', 110, 108, s.gold, 1, s.pal);
    Fellow.party(S.p).forEach((c, i) => warrior(KEEPPAL, c, i ? 0 : S.p.cos, 612 + i * 44, 64, 44, col));
  },
  nextLabel() { const S = FellowForge.S, L = FellowForge.steps(), n = L[L.findIndex(t => t[0] === S.tab) + 1]; return S.mode !== 'found' ? 'SAVE' : n ? 'NEXT: ' + n[1] : 'FOUND THE FELLOWSHIP'; },
  next() { const S = FellowForge.S, L = FellowForge.steps(), n = L[L.findIndex(t => t[0] === S.tab) + 1]; if (S.mode !== 'found' || !n) return FellowForge.finish(); S.tab = n[0]; S.build = false; S.at = 'go'; sfx('ok'); },
  // one line of the arms: its name between two arrows
  line(key, y, label, value, step) {
    const S = FellowForge.S, s = FellowForge.s, x = 268, w = 480;
    FellowForge.btn(key, x, y, w, 30, '', () => step(1), { side: step, paint: on => { plate(x, y, w, 30, on ? s.l : s.stone, on ? s.red : s.lo); T2(label, x + 12, y + 11, s.dim, 1, s.pal); T2('<', x + 138, y + 8, s.gold, 2, s.pal); T2(value, x + 305, y + 8, on ? s.l : s.gold, fitK(value, 270, 2), s.pal, 'c'); T2('>', x + w - 24, y + 8, s.gold, 2, s.pal); } });
    hit(x + 120, y, 60, 30, () => { S.at = key; step(-1); sfx('menu'); });
  },
  // the next choice that is open to this Fellowship
  turn(field, list, lockOf, d) {
    const S = FellowForge.S, open = FellowForge.deeds(), H_ = S.her, at = list.indexOf(H_[field]) >= 0 ? list.indexOf(H_[field]) : H_[field] | 0; let i = at;
    do i = (i + d + list.length) % list.length; while (i !== at && lockOf(i) && !open.includes(lockOf(i)));
    H_[field] = typeof H_[field] === 'number' ? i : list[i]; S.own = true;
  },
  // the bottom row, the same everywhere: the way back on the left, the way on at the right
  foot(s, keys, mid) {
    const S = FellowForge.S, first = S.tab === 'name' && !S.build;
    if (!first && !(typeof TouchNav !== 'undefined' && TouchNav.menu())) FellowForge.btn('prev', 20, 470, 220, 38, 'BACK', () => FellowForge.back());
    else if (S.mode !== 'found') FellowForge.btn('skip', 20, 470, 220, 38, S.mode === 'upgrade' ? 'NOT NOW' : 'CANCEL', () => FellowForge.leave());
    if (mid) FellowForge.btn(mid[0], 250, 470, 220, 38, mid[1], mid[2]);
    FellowForge.btn('go', 480, 470, 268, 38, FellowForge.nextLabel(), () => FellowForge.next());
    hints(keys, s, 524);
  },
  // a name to press, large; a long one takes two lines
  nameButton(s, c, i, x, y, w, h) {
    const S = FellowForge.S, mine = S.cur && c.text === S.cur.text, L = forgeLines(c.text, Math.floor((w - 16) / 12));
    FellowForge.btn('name' + i, x, y, w, h, '', () => { S.cur = c; sfx('equip'); }, { alt: () => FellowForge.more(), paint: on => { plate(x, y, w, h, on ? s.l : mine ? s.gold : s.stone, on ? s.red : mine ? s.d : s.lo); L.forEach((t, k) => T2(t, x + w / 2, y + (L.length > 1 ? h / 2 - 15 + k * 16 : h / 2 - 7), on ? s.l : s.gold, fitK(t, w - 16, 2), s.pal, 'c')); } });
  },
  tabs: {
    name(s, S) {
      if (S.build) return FellowForge.builder(s, S);
      T2(S.mode === 'found' ? 'PRESS A NAME TO TAKE IT' : 'PRESS A NEW NAME, OR KEEP YOURS', VW / 2, 138, s.l, 2, s.pal, 'c');
      S.list.slice(0, 8).forEach((c, i) => FellowForge.nameButton(s, c, i, 20 + (i % 2) * 368, 162 + Math.floor(i / 2) * 54, 360, 46));
      FellowForge.btn('more', 20, 386, 360, 44, 'SHOW MORE NAMES', () => FellowForge.more());
      FellowForge.btn('build', 388, 386, 360, 44, 'BUILD IT WORD BY WORD', () => FellowForge.build(true));
      FellowForge.foot(s, 'A: PICK   X: MORE NAMES   B: BACK');
    },
    colour(s, S) {
      T2('PICK YOUR TEAM COLOUR', VW / 2, 138, s.l, 2, s.pal, 'c');
      HUE_NAMES.forEach((name, h) => {
        const x = 20 + (h % 3) * 164, y = 162 + Math.floor(h / 3) * 82, mine = S.hue === h;
        FellowForge.btn('hue' + h, x, y, 156, 74, '', () => FellowForge.colour(h), { paint: on => { plate(x, y, 156, 74, on ? s.l : mine ? s.gold : s.stone, on ? s.red : s.lo); rectF(PCOL[h], x + 10, y + 10, 136, 36); Teams.bits(MARKS[h], 5, x + 68, y + 18, 4, '#000'); T2(name, x + 78, y + 54, on || mine ? s.l : s.gold, 2, s.pal, 'c'); if (mine) plate(x + 126, y + 12, 16, 16, s.l, s.red); } });
      });
      plate(520, 162, 228, 238, s.stone, s.lo); T2('IN THE MAZE', 634, 172, s.dim, 1, s.pal, 'c');
      Fellow.party(S.p).forEach((c, i) => warrior(KEEPPAL, c, i ? 0 : S.p.cos, i ? 544 + (i - 1) * 108 : 594, i ? 286 : 196, i ? 72 : 80, PCOL[S.hue]));
      Teams.bits(MARKS[S.hue], 5, 624, 368, 4, PCOL[S.hue]);
      T2('RIVAL FELLOWSHIPS ALWAYS WEAR COLOURS YOU CAN TELL FROM YOURS', VW / 2, 420, s.dim, 1, s.pal, 'c');
      T2('YOUR BANNER TAKES THE COLOUR TOO', VW / 2, 436, s.dim, 1, s.pal, 'c');
      FellowForge.foot(s, 'A: WEAR IT   B: BACK');
    },
    banner(s, S) {
      const H_ = FellowForge.arms(), L = FellowForge.line, T = FellowForge.turn, bn = i => [].concat(HER.banners[i]), flat = H_.banner === 5 || H_.banner === 6, em = HER.emblems;
      plate(20, 134, 236, 326, s.stone, s.bg);
      if (flat) { Heraldry.draw(H_, 42, 150, 2, 'banner'); Heraldry.draw(H_, 90, 308, 2); } else { Heraldry.draw(H_, 30, 154, 2, 'banner'); Heraldry.draw(H_, 182, 190, 1); Heraldry.mark(H_, 188, 270, 36); }
      const nameOf = v => v ? v === 'BROKENBLADE' ? 'BROKEN BLADE' : v : 'NONE', three = [null].concat(em);
      const sym = (field, d, list) => { const open = FellowForge.deeds(); let i = list.indexOf(S.her[field] || null); do i = (i + d + list.length) % list.length; while (HER_EMBLEM_LOCK[list[i]] && !open.includes(HER_EMBLEM_LOCK[list[i]])); S.her[field] = list[i]; S.own = true; };
      const rows = [['h_first', 'SYMBOL', nameOf(H_.first), d => sym('first', d, em)], ['h_second', 'SECOND SYMBOL', nameOf(H_.second), d => sym('second', d, three)], ['h_third', 'THIRD SYMBOL', nameOf(H_.third), d => sym('third', d, three)],
        ['b_shape', 'BANNER SHAPE', bn(H_.banner)[0], d => T('banner', HER.banners, i => bn(i)[1], d)], ['h_shield', 'SHIELD SHAPE', HER.shields[H_.shield], d => T('shield', HER.shields, () => null, d)], ['b_palette', 'BANNER COLOURS', HER.palettes[H_.palette][0], d => T('palette', HER.palettes, () => null, d)],
        ['b_pattern', 'FIELD', HER.patterns[H_.pattern][0], d => T('pattern', HER.patterns, () => null, d)], ['b_border', 'TRIM', HER.borders[H_.border][0], d => T('border', HER.borders, i => HER.borders[i][2], d)], ['b_crest', 'CREST', HER.crests[H_.crest][0], d => T('crest', HER.crests, i => HER.crests[i][2], d)]];
      rows.forEach(([key, label, value, step], i) => L(key, 134 + i * 37, label, value, step));
      FellowForge.foot(s, 'UP/DOWN: PART   LEFT/RIGHT: CHANGE   B: BACK', ['surprise', 'SURPRISE ME', () => FellowForge.surprise()]);
    },
    found(s, S) {
      const H_ = FellowForge.arms(), col = PCOL[S.hue], flat = H_.banner === 5 || H_.banner === 6;
      plate(20, 56, 728, 400, col, s.lo); Heraldry.draw(H_, 44, 90, 4); Heraldry.draw(H_, 532, 90, flat ? 2 : 3, 'banner');
      T2('A NEW FELLOWSHIP', 384, 76, s.dim, 1, s.pal, 'c');
      forgeLines(S.cur.text.toUpperCase(), 16).forEach((t, i) => T2(t, 384, 100 + i * 30, s.l, fitK(t, 280, 3), s.pal, 'c'));
      glow(384, 230, 90, col, .3);
      Fellow.party(S.p).forEach((c, i) => { const x = 278 + i * 74; warrior(KEEPPAL, c, i ? 0 : S.p.cos, x, 196, 66, col); T2(cname(c), x + 33, 272, s.l, fitK(cname(c), 72, 1), s.pal, 'c'); });
      rectF(col, 324, 312, 120, 6); T2(HUE_NAMES[S.hue] + ' TEAM', 384, 328, s.gold, 2, s.pal, 'c');
      T2('CHANGE ANY OF IT LATER', 384, 388, s.dim, 1, s.pal, 'c'); T2('FROM THE FELLOWSHIP PAGE', 384, 404, s.dim, 1, s.pal, 'c');
      FellowForge.foot(s, 'A: CONFIRM   B: BACK');
    }
  },
  // the words themselves: one column for each word of the name
  builder(s, S) {
    const cur = S.cur, w = Math.floor(728 / S.len) - 6;
    T2('WORDS', 24, 142, s.dim, 1, s.pal); [2, 3, 4].forEach((n, i) => FellowForge.btn('len' + n, 70 + i * 48, 132, 42, 30, String(n), () => FellowForge.length(n), { lit: S.len === n }));
    FellowForge.btn('swap', 240, 132, 240, 30, 'CHANGE THE ORDER', () => FellowForge.swap());
    FellowForge.btn('shape', 488, 132, 260, 30, S.shape ? 'PATTERN LOCKED' : 'LOCK THE PATTERN', () => FellowForge.keepShape(), { lit: !!S.shape });
    for (let k = 0; k < S.len; k++) {
      const f = ForgeWords.family(S.fam[k]), x = 20 + k * (w + 8), word = cur.words[k], held = !!word && S.lock[k] === word;
      FellowForge.btn('word' + k, x, 170, w, 40, '', () => FellowForge.toggle(k), { paint: on => { plate(x, 170, w, 40, on ? s.l : held ? s.gold : s.stone, on ? s.red : held ? s.d : s.lo); const t = word ? word.text.toUpperCase() : '-'; T2(t, x + w / 2, 176, on ? s.l : s.gold, fitK(t, w - 12, 2), s.pal, 'c'); T2(held ? 'LOCKED' : 'PRESS TO LOCK', x + w / 2, 197, s.dim, 1, s.pal, 'c'); } });
      FellowForge.btn('fam' + k, x, 214, w, 40, '', () => { S.over = { kind: 'family', k }; S.at = 'f_' + S.fam[k]; sfx('ok'); }, { paint: on => { plate(x, 214, w, 40, on ? s.l : s.stone, on ? s.red : s.lo); forgeEmblem(f.emblem, x + 6, 218, 2, [s.gold, s.l, s.red]); T2(f.name, x + 42, 221, on ? s.l : s.gold, fitK(f.name, w - 50, 2), s.pal); T2('CHANGE THEME', x + 42, 241, s.dim, 1, s.pal); } });
      FellowForge.btn('browse' + k, x, 258, w, 24, '', () => { S.over = { kind: 'words', k }; S.at = 'bw_first'; sfx('ok'); }, { paint: on => { plate(x, 258, w, 24, on ? s.l : s.stone, on ? s.red : s.d); T2('CHOOSE THE WORD', x + w / 2, 266, on ? s.l : s.dim, 1, s.pal, 'c'); } });
    }
    S.list.slice(0, 6).forEach((c, i) => FellowForge.nameButton(s, c, i, 20 + (i % 2) * 368, 292 + Math.floor(i / 2) * 44, 360, 40));
    FellowForge.btn('more', 204, 428, 360, 32, 'SHOW MORE NAMES', () => FellowForge.more());
    FellowForge.foot(s, 'A: CHOOSE   X: MORE NAMES   B: DONE BUILDING', ['done', 'DONE BUILDING', () => FellowForge.build(false)]);
  },
  overlays: {
    // the twenty-four symbols
    family(s, S) {
      const k = S.over.k; T2('CHOOSE THE THEME OF WORD ' + (k + 1), VW / 2, 30, s.gold, 2, s.pal, 'c');
      ForgeWords.families.forEach((f, i) => {
        const x = 20 + (i % 6) * 122, y = 68 + Math.floor(i / 6) * 108, mine = S.fam[k] === f.id;
        FellowForge.btn('f_' + f.id, x, y, 116, 102, '', () => FellowForge.family(k, f.id), { paint: on => { plate(x, y, 116, 102, on ? s.l : mine ? s.gold : s.stone, on ? s.red : mine ? s.d : s.lo); forgeEmblem(f.emblem, x + 26, y + 8, 4, [s.gold, s.l, s.red]); T2(f.name, x + 58, y + 82, on ? s.l : s.gold, fitK(f.name, 106, 2), s.pal, 'c'); } });
      });
      hints('A: CHOOSE   B: BACK', s, 522);
    },
    // every word of the family, by kind
    words(s, S) {
      const k = S.over.k, f = ForgeWords.family(S.fam[k]), open = FellowForge.deeds(), lock = S.lock.slice(0, S.len);
      forgeEmblem(f.emblem, 232, 38, 2, [s.gold, s.l, s.red]); T2(f.name + ': WORD ' + (k + 1), 272, 46, s.gold, 2, s.pal);
      let first = true;
      [['M', 'DESCRIBING'], ['C', 'OF WHAT'], ['I', 'WHO YOU ARE'], ['O', 'WHAT YOU BEAR'], ['G', 'COMPANY']].forEach(([role, head], col) => {
        const x = 12 + col * 150; T2(head, x + 72, 72, s.l, 1, s.pal, 'c');
        f.words.filter(w => w.roles.includes(role)).forEach((w, i) => {
          const y = 86 + i * 30, shut = w.unlock && !open.includes(w.unlock), fits = !shut && ForgeNames.templates(S.len).some(t => { const l = lock.slice(); l[k] = w; return t.slots[k] === role && ForgeNames.fits(t, l); });
          const key = first && fits ? 'bw_first' : 'bw_' + role + w.id; if (fits) first = false;
          FellowForge.btn(key, x, y, 144, 27, '', fits ? () => FellowForge.choose(k, w) : () => sfx('denied'), { paint: on => { plate(x, y, 144, 27, on ? s.l : S.lock[k] === w ? s.gold : s.stone, on ? s.red : s.lo); T2(shut ? 'LOCKED' : w.text, x + 72, y + (textW(w.text, 2) > 134 ? 10 : 7), on ? s.l : fits ? s.gold : s.dim, shut ? 1 : fitK(w.text, 134, 2), s.pal, 'c'); } });
        });
      });
      hints(S.len + ' WORD NAME   A: HOLD THIS WORD   B: BACK', s, 522);
    }
  }
};
{
  const update = updateUI; updateUI = dt => { if (U.screen === 'forge') { U.menuT += dt; try { musicTick(dt); } catch (e) { } FellowForge.update(); return; } update(dt); };
  const draw = render; render = () => { draw(); if (U.screen === 'forge') { FellowForge.draw(); for (const h of HITS) h.scr = U.screen; } };
}
