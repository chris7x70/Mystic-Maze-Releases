'use strict';
// ===== Keyboard keys of your own. Arrows, Enter and Escape never change, so no menu can be locked out =====
const KeySetup = (() => {
  const ROWS = [['up', 'UP'], ['down', 'DOWN'], ['left', 'LEFT'], ['right', 'RIGHT'], ['attack', 'ATTACK'], ['block', 'GUARD'], ['swap', 'SWAP'], ['interact', 'USE']];
  const FIXED = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape'];
  const show = code => code.replace(/^Arrow(\w+)/, '$1 ARROW').replace(/^Key|^Digit/, '').replace('ShiftLeft', 'L SHIFT').replace('ShiftRight', 'R SHIFT').replace('ControlLeft', 'L CTRL').replace('ControlRight', 'R CTRL').replace('Numpad', 'PAD ').toUpperCase();
  const K = { at: 0, wait: null };
  const count = () => ROWS.length + 2;   // then: as it was, and back
  function open() { K.at = 0; K.wait = null; U.screen = 'keys'; sfx('page'); }
  function pick(i) {
    K.at = i;
    if (i === ROWS.length) { Input.keys.reset(); return sfx('ok'); }
    if (i > ROWS.length) { U.screen = 'settings'; return sfx('menu'); }
    K.wait = ROWS[i][0]; sfx('ok');
  }
  // the next key pressed belongs to the action waiting for it. Nothing else hears that press
  if (typeof addEventListener === 'function') addEventListener('keydown', e => {
    if (!K.wait || U.screen !== 'keys') return; e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape') { K.wait = null; return sfx('menu'); }
    if (FIXED.includes(e.code) || !e.code) return sfx('hurt');
    Input.keys.set(K.wait, e.code); K.wait = null; sfx('ok');
  }, true);
  function update() {
    if (K.wait) { if (Input.pressed('block') || Input.pressed('select')) { K.wait = null; sfx('menu'); } return; }
    const d = menuNav(); if (d) { K.at = (K.at + d + count()) % count(); sfx('menu'); }
    if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'settings'; return sfx('menu'); }
    if (Input.pressed('attack') || Input.pressed('start')) pick(K.at);
  }
  function draw() {
    const s = scene(U.world); banner('KEYBOARD', 14, s); panel(134, 70, 500, 424, s);
    ROWS.forEach(([b, label], i) => {
      const y = 86 + i * 40, on = K.at === i; plate(146, y, 476, 36, on ? s.l : s.stone, on ? s.red : s.lo);
      T2(label, 160, y + 10, s.l, 2, s.pal); T2(K.wait === b ? 'PRESS A KEY' : Input.keys.of(b).map(show).join('  '), 610, y + 10, K.wait === b ? s.gold : s.dim, 2, s.pal, 'r');
      hit(146, y, 476, 36, () => pick(i));
    });
    const touched = typeof TouchNav !== 'undefined' && TouchNav.menu(); (touched ? ['AS IT WAS'] : ['AS IT WAS', 'BACK']).forEach((t, i) => { const n = ROWS.length + i, x = (touched ? 267 : 146) + i * 242; button(x, 420, 234, 44, s, K.at === n, t, '', 2); hit(x, 420, 234, 44, () => pick(n)); });
    hints(K.wait ? 'ESC: LEAVE IT AS IT IS' : 'A: CHANGE   B: BACK', s, 512);
  }
  const up = updateUI; updateUI = dt => { if (U.screen === 'keys') { U.menuT += dt; try { musicTick(dt); } catch (e) { } update(); return; } up(dt); };
  const dr = render; render = () => { dr(); if (U.screen === 'keys') { draw(); for (const h of HITS) h.scr = U.screen; } };
  return { open, ROWS, FIXED, show, state: () => K };
})();
