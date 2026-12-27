'use strict';
// ===== Controller test: what the controller is saying, button by button, and what each one does in a match =====
const PadTest = (() => {
  const NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'BACK', 'START', 'L3', 'R3', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'HOME'];
  const DOES = ['ATTACK', 'ALTERNATE', 'SPECIAL', 'USE', 'ORDER / HERO', 'LOCK ON', 'DEFEND', 'TARGET', 'MENU', 'ZOOM', 'SPECIAL', 'USE', 'MOVE', 'MOVE', 'MOVE', 'MOVE', 'MENU'];
  // what can be given to a button, and what each button does until it is
  const ACTS = [['attack', 'ATTACK'], ['swap', 'SPECIAL'], ['block', 'DEFEND'], ['alt', 'ALTERNATE'], ['interact', 'USE'], ['tgt', 'TARGET'], ['lockt', 'LOCK ON'], ['ordn', 'ORDER / HERO'], ['swchar', 'SWITCH HERO'], ['select', 'ZOOM'], ['start', 'MENU']];
  let quit = 0, shown = 0, map = false, cur = 0, wait = -1, was = [];
  function open() { quit = 0; shown = 0; map = false; wait = -1; U.screen = 'padtest'; sfx('ok'); }
  function store() { try { localStorage.setItem('mm_pad', JSON.stringify({ dz: Input.deadZone(), map: Input.profiles() })); } catch (e) { } }
  function close() { if (map) { map = false; wait = -1; quit = 0; sfx('menu'); return; } store(); U.screen = 'settings'; sfx('menu'); }
  const mine = () => pads()[Math.min(shown, pads().length - 1)];
  const does = i => { const p = mine(), o = p && Input.profiles()[p.id]; return o && o[i] ? ACTS.find(a => a[0] === o[i])[1] : DOES[i]; };
  const rows = () => ACTS.length + 3;
  // the other common layout: the right trigger strikes, the right shoulder is the alternate, the left shoulder changes hero, START pauses
  const PRESET = { 4: 'swchar', 5: 'alt', 7: 'attack', 8: 'select', 9: 'start' };
  function choose(i) {
    cur = i; const p = mine();
    if (i === ACTS.length) { if (p) { Input.profiles()[p.id] = Object.assign({}, PRESET); store(); sfx('ok'); } }
    else if (i === ACTS.length + 1) { if (p) delete Input.profiles()[p.id]; store(); sfx('ok'); }
    else if (i > ACTS.length + 1) close();
    else if (p) { wait = 6; was = p.buttons.map((b, k) => held(k) > .5); sfx('menu'); }
  }
  function listen(dt) {
    wait -= dt; const p = mine();
    if (!p || wait <= 0 || Input.src.kb.has('select')) { wait = -1; return; }
    for (let k = 0; k < p.buttons.length; k++) {
      const down = held(k) > .5;
      if (down && !was[k] && !(k >= 12 && k <= 15)) { (Input.profiles()[p.id] = Input.profiles()[p.id] || {})[k] = ACTS[cur][0]; store(); wait = -1; sfx('ok'); return; }
      was[k] = down;
    }
  }
  const pads = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected);
  const held = i => { const p = pads()[shown]; const b = p && p.buttons[i]; return b ? Math.max(b.value || 0, b.pressed ? 1 : 0) : 0; };
  function update(dt) {
    if (map) {
      if (wait > 0) return listen(dt);
      if (Input.pressed('up')) { cur = (cur + rows() - 1) % rows(); sfx('menu'); }
      if (Input.pressed('down')) { cur = (cur + 1) % rows(); sfx('menu'); }
      if (Input.pressed('attack') || Input.pressed('start')) choose(cur);
      else if (Input.pressed('block') || Input.pressed('select')) close();
      return;
    }
    if (Input.pressed('start')) { map = true; cur = 0; was = []; sfx('ok'); return; }
    if (Input.pressed('left')) { Input.deadZone(Input.deadZone() - .02); sfx('menu'); }
    if (Input.pressed('right')) { Input.deadZone(Input.deadZone() + .02); sfx('menu'); }
    if (Input.pressed('up') || Input.pressed('down')) shown = pads().length ? (shown + 1) % pads().length : 0;
    // every button is being tested, so leaving takes a long press of BACK or of B (Escape on a keyboard leaves at once)
    quit = Input.down('select') || Input.down('block') || held(1) > .5 || held(8) > .5 ? quit + dt : 0;
    if (quit > .8 || Input.src.kb.has('select') || Input.src.kb.has('block')) close();
  }
  function draw() {
    const s = scene(U.world), P = pads(), p = P[Math.min(shown, P.length - 1)];
    if (map) return drawMap(s, p);
    banner('CONTROLLER TEST', 8, s, 3);
    hit(0, 0, 150, 40, close); T2('< BACK', 10, 14, s.l, 2, s.pal);
    panel(20, 58, 728, 444, s);
    const fit_ = (text, y, col, k) => { while (k > 1 && textW(text, k) > 690) k--; T2(text, VW / 2, y, col, k, s.pal, 'c'); };
    fit_(p ? p.id.toUpperCase() : Input.src.nat.size || Input.device() === 'pad' ? 'BUILT-IN OR APP CONTROLLER' : 'NO CONTROLLER SEEN YET', 72, s.gold, 2);
    fit_(p ? 'PLAYER ' + (Math.min(shown, P.length - 1) + 1) + ' OF ' + P.length + '   MAPPING: ' + (p.mapping === 'standard' ? 'STANDARD' : 'GENERIC') : 'CONNECT ONE, THEN PRESS A BUTTON ON IT', 96, s.dim, 2);
    for (let i = 0; i < 17; i++) {
      const col = i % 3, row = i / 3 | 0, x = 36 + col * 188, y = 122 + row * 40, v = held(i), lit = v > .15;
      plate(x, y, 180, 34, lit ? s.l : s.stone, lit ? s.red : s.bg);
      if (lit && (i === 6 || i === 7)) rectF(s.gold, x + 4, y + 28, Math.round(172 * v), 4);
      T2(NAMES[i], x + 10, y + 10, lit ? s.l : s.gold, 2, s.pal); T2(does(i), x + 172, y + 13, lit ? s.l : s.dim, 1, s.pal, 'r');
    }
    // the sticks, with the dead zone drawn inside them
    [[0, 1, 'LEFT STICK'], [2, 3, 'RIGHT STICK']].forEach(([a, b, name], i) => {
      const x = 660, y = 162 + i * 140, x_ = p ? p.axes[a] || 0 : 0, y_ = p ? p.axes[b] || 0 : 0, r = 52, dz = Math.round(r * Input.deadZone());
      plate(x - r - 6, y - r - 6, 2 * r + 12, 2 * r + 12, s.stone, s.bg); ctx.globalAlpha = .4; rectF(s.m, x - dz, y - dz, dz * 2, dz * 2); ctx.globalAlpha = 1;
      rectF(s.stone, x - r, y, 2 * r, 1); rectF(s.stone, x, y - r, 1, 2 * r);
      rectF(Math.hypot(x_, y_) > Input.deadZone() ? s.l : s.dim, x + x_ * r - 6, y + y_ * r - 6, 12, 12);
      T2(name, x, y + r + 12, s.dim, 1, s.pal, 'c'); T2(x_.toFixed(2) + ' ' + y_.toFixed(2), x, y + r + 24, s.l, 1, s.pal, 'c');
    });
    // what the game itself is receiving, whatever the controller calls its buttons
    const got = BTN.filter(b => Input.down(b)).join('  ').toUpperCase();
    fit_('THE GAME HEARS: ' + (got || '-'), 376, s.l, 2);
    fit_('DEAD ZONE ' + Math.round(Input.deadZone() * 100) + '%   (LEFT / RIGHT TO CHANGE)', 408, s.gold, 2);
    fit_('BUTTONS SHOW WHAT THEY DO IN A MATCH. RIGHT STICK: SWITCH WEAPON OR ORDERS', 436, s.dim, 1);
    plate(36, 458, 240, 32, s.gold, s.lo); T2('REMAP BUTTONS', 156, 467, s.l, 2, s.pal, 'c'); hit(36, 458, 240, 32, () => { map = true; cur = 0; });
    hints('START: REMAP     HOLD B OR BACK: LEAVE', s, 512);
  }
  function drawMap(s, p) {
    banner('BUTTON MAPPING', 8, s, 3); hit(0, 0, 150, 40, close); T2('< BACK', 10, 14, s.l, 2, s.pal);
    panel(120, 58, 528, 444, s);
    T2(p ? (wait > 0 ? 'PRESS A BUTTON FOR ' + ACTS[cur][1] : 'PICK AN ACTION, THEN PRESS A BUTTON FOR IT') : 'CONNECT A CONTROLLER TO REMAP IT', VW / 2, 74, wait > 0 ? s.l : s.gold, 2, s.pal, 'c');
    [...ACTS, ['', 'USE MODERN PRESET (START PAUSES)'], ['', 'RESTORE DEFAULTS'], ['', 'DONE']].forEach(([act, name], i) => {
      const y = 98 + i * 28, sel = cur === i;
      plate(140, y, 488, 25, sel ? s.l : s.stone, sel ? s.red : s.bg); T2(name, 154, y + 6, sel ? s.l : s.gold, 2, s.pal);
      if (act) { const on = []; for (let k = 0; k < 17; k++) if (does(k) === name) on.push(NAMES[k]); T2(on.join('  ') || '-', 614, y + 6, sel ? s.l : s.dim, 2, s.pal, 'r'); }
      hit(140, y, 488, 25, () => { if (wait <= 0) choose(i); });
    });
    hints('A: CHOOSE     B: BACK', s, 512);
  }
  try { const v = JSON.parse(localStorage.getItem('mm_pad')); if (v && v.dz) Input.deadZone(v.dz); if (v && v.map) Object.assign(Input.profiles(), v.map); } catch (e) { }
  { const u = updateUI, r = render;
    updateUI = dt => { if (U.screen === 'padtest') { U.menuT += dt; return update(dt); } return u(dt); };
    render = () => { if (U.screen !== 'padtest') return r(); applyHudLayout(); ctx.imageSmoothingEnabled = false; HITS = []; draw(); for (const h of HITS) h.scr = U.screen; }; }
  return { open, close, state: () => ({ quit, shown }) };
})();
