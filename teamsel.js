'use strict';
// ===== Team Select: how many sides, and who of the people here stands on which =====
// Shown after the mode: every Arcade mode can be played in Fellowships. The sides themselves are made by Teams.arcade.
const TeamSel = (() => {
  const people = () => U.couch || [{ cls: U.sel, cos: U.cos }];
  const open = () => { U.screen = 'teamsel'; };
  function back() { quickStore(); ModeSelect.open(); U.screen = 'quick'; sfx('menu'); }
  const mayhem = () => QUICK.rounds[QUICK.r] === MODES.length;
  function next() { quickStore(); if (mayhem()) return startQuick(); WorldSel.open(); sfx('ok'); }
  function format(by) { QUICK.f = (QUICK.f + by + FORMATS.length) % FORMATS.length; quickStore(); sfx('menu'); }
  const choice = () => people().length > 1 && FORMATS[QUICK.f].id !== 'free';
  function together() { if (!choice()) return; QUICK.together = !QUICK.together; quickStore(); sfx('menu'); }

  // the people placed on their sides, the way Teams.arcade places them; everyone else is the computer's to name
  function sides() {
    const f = FORMATS[QUICK.f], S = Array.from({ length: f.n }, () => []);
    people().forEach((h, k) => { let t = f.id !== 'free' && QUICK.together ? 0 : k % f.n; while (S[t].length >= f.size) t = (t + 1) % f.n; S[t].push({ h, k }); });
    const mine = S.filter(l => l.length).length;
    return S.map((l, t) => ({ human: !!l.length, name: !l.length ? 'RIVALS' : f.size === 1 ? 'P' + (l[0].k + 1) : mine > 1 ? HUES[t] : 'YOUR SIDE', who: Array.from({ length: f.size }, (_, i) => l[i] || null) }));
  }

  function update() {
    Couch.restore();
    if (Input.pressed('block') || Input.pressed('select')) return back();
    if (Input.pressed('left')) format(-1); else if (Input.pressed('right')) format(1);
    else if (Input.pressed('swap') || Input.pressed('up') || Input.pressed('down')) together();
    else if (Input.pressed('attack') || Input.pressed('start')) next();
  }

  function draw() {
    const s = shades(U.world), f = FORMATS[QUICK.f], t = U.menuT, still = Realms.still(), bob = still ? 0 : Math.floor(t * 3) % 2;
    const fit = (text, x, y, col, k, w) => { while (k > 1 && textW(text, k) > w) k--; T2(text, x, y, col, k, s.pal, 'c'); };
    ctx.drawImage(backdrop(U.world), 0, 0);
    banner('TEAM SELECT', 0, s, 3);
    hit(0, 0, 150, 40, back); T2('< BACK', 10, 14, s.l, 2, s.pal);
    FORMATS.forEach((q, i) => {
      const x = 7 + i * 151, on = QUICK.f === i, words = q.name === 'FREE FOR ALL' ? ['FREE FOR', 'ALL'] : q.name.split(' ');
      button(x, 46, 149, 66, s, on, '');
      words.forEach((w, j) => fit(w, x + 74, 79 - words.length * 10 + j * 20, on ? s.l : s.dim, 2, 137));
      hit(x, 46, 149, 66, () => { QUICK.f = i; quickStore(); sfx('menu'); });
    });
    const L = sides(), gap = f.n === 2 ? 70 : 8, w = Math.min(300, Math.floor((754 - gap * (f.n - 1)) / f.n)), x0 = VW / 2 - (w * f.n + gap * (f.n - 1)) / 2;
    const size = f.size === 3 ? 72 : f.size === 2 ? 96 : 128, rowH = f.size === 3 ? 82 : f.size === 2 ? 122 : 200;
    L.forEach((side, n) => {
      const x = Math.round(x0 + n * (w + gap)), cx = x + w / 2, col = side.human ? PCOL[n] : s.m;
      plate(x, 122, w, 306, side.human ? s.l : s.stone, s.bg);
      rectF(col, x + 8, 128, w - 16, 26); T2(side.name, cx, 133, 0, textW(side.name, 2) > w - 20 ? 1 : 2, s.pal, 'c');
      side.who.forEach((m, i) => {
        const y = 160 + i * rowH + (f.size === 1 ? 26 : f.size === 2 ? 8 : 0);
        if (m) {
          ctx.drawImage(Spr.get('warrior', [s.pal[0], col, s.pal[2]], { cls: m.h.cls, cos: m.h.cos, dir: 2, frame: bob }), Math.round(cx - size / 2), y, size, size);
          if (f.size > 1) T2('P' + (m.k + 1), x + 12, y + 8, s.l, 2, s.pal);
          if (f.size === 1) fit(CLASSES[m.h.cls].name, cx, y + size + 12, s.l, 2, w - 12);
        } else {
          // not chosen yet: a shape in the dark
          ctx.globalAlpha = .28; ctx.drawImage(Spr.get('warrior', [s.pal[0], s.m, s.m], { cls: (n * 5 + i * 3 + (still ? 0 : Math.floor(t * 1.5))) % 16, cos: 0, dir: 2, frame: 0 }), Math.round(cx - size / 2), y, size, size); ctx.globalAlpha = 1;
          T2('?', cx, y + size / 2 - (f.size === 3 ? 10 : 14), s.l, f.size === 3 ? 3 : 4, s.pal, 'c');
          if (f.size === 1) fit('COMPUTER', cx, y + size + 12, s.dim, 2, w - 12);
        }
      });
    });
    if (f.n === 2) T2('VS', VW / 2, 254, s.gold, 4, s.pal, 'c');
    plate(7, 436, 754, 72, s.stone, s.bg);
    if (choice()) {
      fit(f.desc, VW / 2, 446, s.l, 2, 720);
      const label = 'X: PLAYERS ' + (QUICK.together ? 'ON THE SAME SIDE' : 'LEAD RIVAL SIDES');
      button(184, 468, 400, 34, s, false, ''); fit(label, VW / 2, 478, s.gold, 2, 380); hit(184, 468, 400, 34, together);
    } else {
      fit(f.desc, VW / 2, 452, s.l, 3, 720);
      fit(f.id === 'free' ? MODES[U.mode].id === 'survival' && !mayhem() ? 'NO SIDES: ALL FOUR SURVIVE TOGETHER' : 'NO SIDES: EVERY WARRIOR FOR THEMSELVES' : 'THE COMPUTER FILLS EVERY EMPTY PLACE', VW / 2, 484, s.dim, 2, 720);
    }
    hit(7, 122, 754, 306, next);
    hints('LEFT/RIGHT: SIDES   A: ' + (mayhem() ? 'FIGHT' : 'WORLD') + '   B: MODES', s, 522);
  }
  return { open, update, draw, sides };
})();
