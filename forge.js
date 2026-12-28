'use strict';
// ===== The Fellowship Forge: the screen where a Fellowship is named and given its arms =====
// Every control is a button with a key. Arrows move to the nearest one that way, A presses it, a finger presses it directly.
// a name on one line, or on two broken near its middle
const forgeLines = (t, most = 29) => { if (t.length <= most) return [t]; let at = -1; for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (at < 0 || Math.abs(i - t.length / 2) < Math.abs(at - t.length / 2))) at = i; return at < 0 ? [t] : [t.slice(0, at), t.slice(at + 1)]; };
const FellowForge = {
  S: null,
  steps: [['name', 'NAME'], ['seal', 'SEAL'], ['banner', 'BANNER'], ['found', 'REVIEW']],
  // the arms follow the name until they are changed by hand
  arms() { const S = FellowForge.S; return S.own ? S.her : S.her = Heraldry.suggest(S.cur.words.length ? S.cur.words.map(w => w.family) : ['brotherhood', 'honor'], S.cur.text); },
  // the name stays as it is: on to its arms
  keepName() { const S = FellowForge.S, F = S.p.fw, id = F.identity, ids = id && id.name.wordIds || [], words = ids.map(ForgeWords.word).filter(Boolean); S.cur = { text: F.name, template: id ? id.name.templateId : '', words: words.length === ids.length ? words : [] }; S.tab = 'seal'; S.at = 'go'; sfx('ok'); },
  // o: p, mode ('found' | 'edit' | 'upgrade'), done()
  open(o) {
    const p = o.p, id = p.fw.identity, was = id && id.name && id.name.wordIds;
    const S = FellowForge.S = { p, mode: o.mode || 'edit', done: o.done, tab: 'name', over: null, at: 'go', items: [], len: 3, fam: [], lock: [], shape: null, seed: (Date.now() % 1000000) | 1, list: [], cur: null, extra: {} };
    if (was) { S.len = was.length; S.fam = id.name.familyIds.slice(); S.cur = { text: id.name.display, template: id.name.templateId, words: was.map(ForgeWords.word).filter(Boolean) }; if (S.cur.words.length !== S.len) S.cur = null; }
    if (!S.fam.length) { const r = ForgeNames.rng(S.seed), ids = ForgeWords.families.map(f => f.id); while (S.fam.length < 3) { const f = ids[Math.floor(r() * ids.length)]; if (!S.fam.includes(f)) S.fam.push(f); } }
    FellowForge.make(!S.cur);
    if (id && id.heraldry) { S.her = Heraldry.clean(id.heraldry); S.own = true; }
    if (S.mode !== 'found' && !(was && was.length)) S.len = 3;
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
  finish() {
    const S = FellowForge.S; if (!S.cur) return sfx('denied');
    if (typeof ForgeStore !== 'undefined') ForgeStore.found(S.p, S); else { S.p.fw.name = S.cur.text; SaveManager.save(); }
    FellowForge.S = null; sfx('win'); S.done();
  },
  leave() { const S = FellowForge.S; if (S.mode === 'upgrade' && typeof ForgeStore !== 'undefined') ForgeStore.keep(S.p); FellowForge.S = null; sfx('menu'); S.done(); },
  back() {
    const S = FellowForge.S; if (S.over) { S.over = null; sfx('menu'); return; }
    const i = FellowForge.steps.findIndex(t => t[0] === S.tab); if (i > 0) { S.tab = FellowForge.steps[i - 1][0]; sfx('menu'); return; }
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
    T2('THE FELLOWSHIP FORGE', VW / 2, 10, s.l, 3, s.pal, 'c');
    if (S.over) FellowForge.overlays[S.over.kind](s, S); else {
      if (FellowForge.steps.length > 1) FellowForge.steps.forEach(([id, name], i) => FellowForge.btn('tab_' + id, 132 + i * 128, 40, 120, 26, name, () => { S.tab = id; sfx('menu'); }, { lit: S.tab === id }));
      FellowForge.tabs[S.tab](s, S);
    }
    if (!S.items.some(b => b.key === S.at) && S.items.length) S.at = S.items[0].key;
  },
  nextLabel() { const i = FellowForge.steps.findIndex(t => t[0] === FellowForge.S.tab), n = FellowForge.steps[i + 1]; return n ? 'NEXT: ' + n[1] : FellowForge.S.mode === 'found' ? 'FOUND THE FELLOWSHIP' : 'SAVE'; },
  next() { const S = FellowForge.S, i = FellowForge.steps.findIndex(t => t[0] === S.tab), n = FellowForge.steps[i + 1]; if (!n) return FellowForge.finish(); S.tab = n[0]; S.at = 'go'; sfx('ok'); },
  // one line of the arms: its name between two arrows
  line(key, y, label, value, step) {
    const S = FellowForge.S, s = FellowForge.s, x = 300, w = 452;
    FellowForge.btn(key, x, y, w, 34, '', () => step(1), { side: step, paint: on => { plate(x, y, w, 34, on ? s.l : s.stone, on ? s.red : s.lo); T2(label, x + 12, y + 13, s.dim, 1, s.pal); T2('<', x + 138, y + 10, s.gold, 2, s.pal); T2(value, x + 290, y + 10, on ? s.l : s.gold, fitK(value, 260, 2), s.pal, 'c'); T2('>', x + w - 24, y + 10, s.gold, 2, s.pal); } });
    hit(x + 120, y, 60, 34, () => { S.at = key; step(-1); sfx('menu'); });
  },
  // the next choice that is open to this Fellowship
  turn(field, list, lockOf, d, none) {
    const S = FellowForge.S, open = FellowForge.deeds(), H_ = S.her, at = list.indexOf(H_[field]) >= 0 ? list.indexOf(H_[field]) : H_[field] | 0; let i = at;
    do i = (i + d + list.length) % list.length; while (i !== at && lockOf(i) && !open.includes(lockOf(i)));
    H_[field] = typeof H_[field] === 'number' ? i : list[i]; S.own = true;
  },
  foot(s) {
    FellowForge.btn('prev', 20, 474, 160, 34, 'BACK', () => FellowForge.back());
    if (FellowForge.S.own) FellowForge.btn('suit', 190, 474, 240, 34, 'ARMS THAT SUIT THE NAME', () => { FellowForge.S.own = false; sfx('menu'); });
    FellowForge.btn('go', 448, 474, 300, 34, FellowForge.nextLabel(), () => FellowForge.next());
    hints('UP/DOWN: PART   LEFT/RIGHT: CHANGE   B: BACK', s, 522);
  },
  tabs: {
    seal(s, S) {
      const H_ = FellowForge.arms(), L = FellowForge.line, T = FellowForge.turn, em = HER.emblems, emLock = i => HER_EMBLEM_LOCK[em[i]];
      T2(S.cur.text.toUpperCase(), VW / 2, 74, s.gold, fitK(S.cur.text, 700, 2), s.pal, 'c');
      panel(20, 92, 264, 372, s); Heraldry.draw(H_, 56, 104, 4); [16, 24, 32].forEach((n, i) => Heraldry.mark(H_, 74 + i * 52, 392 - n / 2 + 24, n)); Heraldry.draw(H_, 228, 390, 1);
      const nameOf = v => v ? v === 'BROKENBLADE' ? 'BROKEN BLADE' : v : 'NONE', three = [null].concat(em);
      const sym = (field, d, list) => { const open = FellowForge.deeds(); let i = list.indexOf(S.her[field] || null); do i = (i + d + list.length) % list.length; while (HER_EMBLEM_LOCK[list[i]] && !open.includes(HER_EMBLEM_LOCK[list[i]])); S.her[field] = list[i]; S.own = true; };
      L('h_shield', 94, 'SHIELD', HER.shields[H_.shield], d => T('shield', HER.shields, () => null, d));
      L('h_pattern', 132, 'FIELD', HER.patterns[H_.pattern][0], d => T('pattern', HER.patterns, () => null, d));
      L('h_palette', 170, 'COLOURS', HER.palettes[H_.palette][0], d => T('palette', HER.palettes, () => null, d));
      L('h_first', 208, 'GREAT SYMBOL', nameOf(H_.first), d => sym('first', d, em));
      L('h_second', 246, 'SECOND SYMBOL', nameOf(H_.second), d => sym('second', d, three));
      L('h_third', 284, 'THIRD SYMBOL', nameOf(H_.third), d => sym('third', d, three));
      L('h_border', 322, 'BORDER', HER.borders[H_.border][0], d => T('border', HER.borders, i => HER.borders[i][2], d));
      L('h_crest', 360, 'CREST', HER.crests[H_.crest][0], d => T('crest', HER.crests, i => HER.crests[i][2], d));
      T2('SYMBOLS COME FROM YOUR WORDS. CHANGE ANY OF THEM.', 526, 410, s.dim, 1, s.pal, 'c');
      FellowForge.foot(s);
    },
    banner(s, S) {
      const H_ = FellowForge.arms(), L = FellowForge.line, T = FellowForge.turn, bn = i => [].concat(HER.banners[i]), flat = H_.banner === 5 || H_.banner === 6;
      T2(S.cur.text.toUpperCase(), VW / 2, 74, s.gold, fitK(S.cur.text, 700, 2), s.pal, 'c');
      panel(20, 92, 264, 372, s); Heraldry.draw(H_, flat ? 56 : 56, flat ? 170 : 122, flat ? 2 : 3, 'banner');
      L('b_shape', 110, 'BANNER', bn(H_.banner)[0], d => T('banner', HER.banners, i => bn(i)[1], d));
      L('b_palette', 160, 'COLOURS', HER.palettes[H_.palette][0], d => T('palette', HER.palettes, () => null, d));
      L('b_pattern', 210, 'FIELD', HER.patterns[H_.pattern][0], d => T('pattern', HER.patterns, () => null, d));
      L('b_border', 260, 'TRIM', HER.borders[H_.border][0], d => T('border', HER.borders, i => HER.borders[i][2], d));
      L('b_crest', 310, 'CREST', HER.crests[H_.crest][0], d => T('crest', HER.crests, i => HER.crests[i][2], d));
      wrap('YOUR BANNER IS YOURS FOR GOOD. IN THE MAZE, TEAM COLOURS STILL SHOW WHO IS WHO.', 420).forEach((t, i) => T2(t, 526, 370 + i * 16, s.dim, 1, s.pal, 'c'));
      FellowForge.foot(s);
    },
    found(s, S) {
      const H_ = FellowForge.arms(), p = S.p, party = [p.cls, ...p.fw.comps];
      panel(20, 70, 728, 394, s);
      Heraldry.draw(H_, 40, 92, 4); Heraldry.draw(H_, 536, 92, H_.banner === 5 || H_.banner === 6 ? 2 : 3, 'banner');
      const L = forgeLines(S.cur.text.toUpperCase(), 16); L.forEach((t, i) => T2(t, 384, 104 + i * 30, s.l, fitK(t, 280, 3), s.pal, 'c'));
      T2(S.mode === 'found' ? 'A NEW FELLOWSHIP' : 'YOUR FELLOWSHIP', 384, 176, s.gold, 1, s.pal, 'c');
      party.forEach((cl, i) => { const x = 288 + i * 70; warrior(KEEPPAL, cl, i ? 0 : p.cos, x + 26, 204, 56, PCOL[0]); T2(cname(cl), x + 26, 268, s.l, fitK(cname(cl), 68, 1), s.pal, 'c'); T2(i ? 'COMPANION' : 'HERO', x + 26, 282, s.dim, 1, s.pal, 'c'); });
      T2(HER.palettes[H_.palette][0], 384, 316, s.gold, 2, s.pal, 'c');
      T2('YOU MAY RETURN TO THE FORGE AT ANY TIME', 384, 344, s.dim, 1, s.pal, 'c'); T2('FROM THE FELLOWSHIP PAGE', 384, 358, s.dim, 1, s.pal, 'c');
      FellowForge.btn('prev', 20, 474, 160, 34, 'BACK', () => FellowForge.back());
      FellowForge.btn('go', 408, 474, 340, 34, FellowForge.nextLabel(), () => FellowForge.next());
      hints('A: CONFIRM   B: BACK', s, 522);
    },
    name(s, S) {
      const cur = S.cur;
      plate(20, 72, 728, 40, s.gold, s.d); if (cur) T2(cur.text.toUpperCase(), VW / 2, 84, s.l, fitK(cur.text, 700, 3), s.pal, 'c');
      // the words of the chosen name: press one to hold it
      if (cur) { const w = Math.floor(728 / S.len) - 6; cur.words.slice(0, S.len).forEach((word, k) => { const held = S.lock[k] === word; FellowForge.btn('word' + k, 20 + k * (w + 8), 118, w, 30, '', () => FellowForge.toggle(k), { paint: on => { plate(20 + k * (w + 8), 118, w, 30, on ? s.l : held ? s.gold : s.stone, on ? s.red : held ? s.d : s.lo); T2(word.text.toUpperCase(), 20 + k * (w + 8) + w / 2, 122, on ? s.l : s.gold, 2, s.pal, 'c'); T2(held ? 'HELD' : 'PRESS TO HOLD', 20 + k * (w + 8) + w / 2, 139, s.dim, 1, s.pal, 'c'); } }); }); }
      T2('WORDS', 24, 164, s.dim, 1, s.pal); [2, 3, 4].forEach((n, i) => FellowForge.btn('len' + n, 62 + i * 46, 154, 40, 28, String(n), () => FellowForge.length(n), { lit: S.len === n }));
      FellowForge.btn('more', 214, 154, 120, 28, 'MORE NAMES', () => { FellowForge.again(false); sfx('menu'); });
      FellowForge.btn('shape', 342, 154, 150, 28, S.shape ? 'SHAPE HELD' : 'HOLD SHAPE', () => FellowForge.keepShape(), { lit: !!S.shape });
      FellowForge.btn('swap', 500, 154, 104, 28, 'REORDER', () => FellowForge.swap());
      const w = Math.floor(728 / S.len) - 6;
      for (let k = 0; k < S.len; k++) {
        const f = ForgeWords.family(S.fam[k]), x = 20 + k * (w + 8), y = 188;
        FellowForge.btn('fam' + k, x, y, w, 40, '', () => { S.over = { kind: 'family', k }; S.at = 'f_' + S.fam[k]; sfx('ok'); }, { paint: on => { plate(x, y, w, 40, on ? s.l : s.stone, on ? s.red : s.lo); forgeEmblem(f.emblem, x + 6, y + 4, 2, [s.gold, s.l, s.red]); T2(f.name, x + 42, y + 8, on ? s.l : s.gold, fitK(f.name, w - 50, 2), s.pal); T2('CHANGE SYMBOL', x + 42, y + 27, s.dim, 1, s.pal); } });
        FellowForge.btn('browse' + k, x, y + 43, w, 20, '', () => { S.over = { kind: 'words', k }; S.at = 'bw_first'; sfx('ok'); }, { paint: on => { plate(x, y + 43, w, 20, on ? s.l : s.stone, on ? s.red : s.d); T2('BROWSE ITS WORDS', x + w / 2, y + 49, on ? s.l : s.dim, 1, s.pal, 'c'); } });
      }
      // twelve at a time, large: a long name takes two lines
      S.list.slice(0, 12).forEach((c, i) => {
        const x = 20 + (i % 2) * 368, y = 256 + Math.floor(i / 2) * 36, mine = cur && c.text === cur.text, L = forgeLines(c.text);
        FellowForge.btn('name' + i, x, y, 360, 34, '', () => { S.cur = c; sfx('menu'); }, { paint: on => { plate(x, y, 360, 34, on ? s.l : mine ? s.gold : s.stone, on ? s.red : mine ? s.d : s.lo); L.forEach((t, k) => T2(t, x + 180, y + (L.length > 1 ? 4 + k * 15 : 11), on ? s.l : s.gold, fitK(t, 350, 2), s.pal, 'c')); } });
      });
      if (S.mode !== 'found') { FellowForge.btn('keep', 20, 474, 200, 34, 'KEEP MY NAME', () => FellowForge.keepName()); FellowForge.btn('skip', 230, 474, 200, 34, S.mode === 'upgrade' ? 'NOT NOW' : 'CANCEL', () => FellowForge.leave()); }
      FellowForge.btn('go', 448, 474, 300, 34, FellowForge.nextLabel(), () => FellowForge.next());
      hints('A: CHOOSE   B: BACK', s, 522);
    }
  },
  overlays: {
    // the twenty-four symbols
    family(s, S) {
      const k = S.over.k; T2('CHOOSE THE SYMBOL FOR WORD ' + (k + 1), VW / 2, 44, s.gold, 2, s.pal, 'c');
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
