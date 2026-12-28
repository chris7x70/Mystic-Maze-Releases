'use strict';
// ===== Naming your Fellowship: a letter board for thumb, pad, keyboard and finger =====
const NAME_MOST = 26;
const Naming = {
  on: false, s: '', at: 0, done: null, keys: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'SPACE', 'ERASE', 'CLEAR', 'DONE'], cols: 6,
  open(now, done) { Naming.on = true; Naming.s = String(now || '').slice(0, NAME_MOST); Naming.at = 0; Naming.done = done; sfx('ok'); },
  close(keep) {
    const s = Naming.s.replace(/ +/g, ' ').trim(); Naming.on = false;
    if (keep && s) Naming.done(s); sfx(keep && s ? 'ok' : 'menu');
  },
  press(k) {
    if (k === 'DONE') return Naming.close(true);
    if (k === 'ERASE') Naming.s = Naming.s.slice(0, -1); else if (k === 'CLEAR') Naming.s = '';
    else if (Naming.s.length < NAME_MOST) Naming.s += k === 'SPACE' ? ' ' : k;
    sfx('menu');
  },
  update() {
    const n = Naming.keys.length, c = Naming.cols, v = menuNav(), h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0);
    if (h) { Naming.at = (Naming.at + h + n) % n; sfx('menu'); }
    if (v) { const rows = Math.ceil(n / c), r = (Math.floor(Naming.at / c) + v + rows) % rows; Naming.at = Math.min(n - 1, r * c + Naming.at % c); sfx('menu'); }
    if (Input.pressed('start')) return Naming.close(true);
    if (Input.pressed('select')) return Naming.close(false);
    if (Input.pressed('block')) { if (Naming.s) return Naming.press('ERASE'); return Naming.close(false); }
    if (Input.pressed('attack')) Naming.press(Naming.keys[Naming.at]);
  },
  draw() {
    const s = shades(KEEPPAL); HITS = [];
    ctx.save(); ctx.globalAlpha = .88; rectF('#000', 0, 0, VW, VH); ctx.restore();
    panel(96, 52, 576, 436, s); T2('NAME YOUR FELLOWSHIP', 384, 74, s.gold, 3, s.pal, 'c');
    plate(120, 112, 528, 44, s.l, s.d); T2(Naming.s + (Math.floor(performance.now() / 400) % 2 && Naming.s.length < NAME_MOST ? '_' : ' '), 384, 127, s.l, fitK(Naming.s + '_', 500, 3), s.pal, 'c');
    Naming.keys.forEach((k, i) => {
      const x = 126 + (i % Naming.cols) * 87, y = 170 + Math.floor(i / Naming.cols) * 52, on = i === Naming.at;
      plate(x, y, 81, 46, on ? s.l : s.stone, on ? s.red : s.lo); T2(k, x + 40, y + (k.length > 1 ? 18 : 13), on ? s.l : s.gold, k.length > 1 ? 1 : 3, s.pal, 'c');
      hit(x, y, 81, 46, () => { Naming.at = i; Naming.press(k); });
    });
    T2('A: LETTER   B: ERASE   START: DONE   (OR JUST TYPE)', 384, 466, s.dim, 1, s.pal, 'c');
  }
};
// a real keyboard types straight into the board, ahead of the game's own keys
addEventListener('keydown', e => {
  if (!Naming.on) return;
  const k = e.key || '';
  if (/^[a-z0-9 '\-]$/i.test(k)) Naming.press(k === ' ' ? 'SPACE' : k.toUpperCase()); else if (k === 'Backspace') Naming.press('ERASE'); else if (k === 'Enter') Naming.close(true); else if (k === 'Escape') Naming.close(false); else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
{
  const update = updateUI; updateUI = dt => { if (Naming.on) { U.menuT += dt; Naming.update(); return; } update(dt); };
  const draw = render; render = () => { draw(); if (Naming.on) { Naming.draw(); for (const h of HITS) h.scr = U.screen; } };
}
