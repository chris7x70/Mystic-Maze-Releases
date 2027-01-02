'use strict';
// ===== Touch menus: the arcade panel round the picture, and tapping and dragging on it =====
// A menu has a controller of its own in the margins, never over the picture: a large stick on one side, large A and B on the
// other, and L and R in the top corners. L and R are the screen's own extra jobs, read from its "A: ..  X: .." line, which is
// not drawn on a touch screen. The picture can be tapped and dragged as well.
const TouchNav = (() => {
  const safe = document.getElementById('safe');
  const SIDE_MIN = 100, SIDE_MAX = 190, SIDE_SHARE = .13;   // the margin each side of a menu keeps for the controller
  const touch = () => document.body.classList.contains('touch') && !(typeof LAN !== 'undefined' && LAN.pad);
  const combat = () => typeof U !== 'undefined' && (U.screen === 'game' && typeof G !== 'undefined' && !!G || U.screen === 'padtest');
  const menu = () => touch() && !combat();

  // ---------- what the screen says its buttons do ----------
  const PART = /^(A OR B|A|B|X|Y|START|LB\/RB|L1\/R1|< >|D-PAD|LEFT\/RIGHT|UP\/DOWN|UP|DOWN|LEFT|RIGHT|ARROWS|ENTER|ESC): *(.*)$/;
  let said = {};
  // takes the button names out of a line, keeping whatever else it says
  // lines that only speak of a controller's buttons, and asks to press one, in words for a finger
  const NOISE = /^(UP\/DOWN BROWSE|A \(ATTACK\)|B \/ START|< BACK$)/;
  const SAY = [[/^PRESS START$/, 'TAP TO START'], [/^PRESS ANY BUTTON$/, 'TAP TO CONTINUE'], [/\bPRESS A TWICE\b/, 'TAP TWICE'], [/\bPRESS A TO PLAY\b/, 'TAP SELECT TO PLAY'], [/\bPRESS A (?=AGAIN|FOR|TO )/, 'TAP '], [/\bPRESS A$/, 'TAP SELECT']];
  function read(str) {
    if (typeof str !== 'string') return str;
    if (NOISE.test(str)) return '';
    for (const [a, b] of SAY) if (a.source !== '^PRESS START$' || U.screen === 'title') str = str.replace(a, b);
    if (str.indexOf(': ') < 0) return str;
    let found = false;
    const rest = str.split(/\s{2,}/).filter(part => { const m = PART.exec(part.trim()); if (!m) return true; found = true; said[m[1]] = m[2].trim(); return false; });
    return found ? rest.join('   ').trim() : str;
  }

  // the buttons the screen needs, in the order they stand: [command, words]
  function wanted() {
    const title = U.screen === 'title', gate = title && U.gate !== false;
    if (gate) return { back: null, go: null, more: [], ways: [] };
    const plain = /^(|SELECT|OPEN|CHOOSE|PICK|OK)$/, A = said.A || said.ENTER || '', B = said.B || said.ESC || '';
    // L and R: the two ways round where the screen has them (what its X and Y do there are buttons on the picture too, which
    // the stick reaches), and otherwise what X, Y and START do
    const more = [], turn = said['LB/RB'] || said['L1/R1'];
    if (turn) more.push({ key: 'L', cmd: 'prevw', words: turn }, { key: 'R', cmd: 'nextw', words: turn });
    else [['X', 'swap'], ['Y', 'interact'], ['START', 'start']].filter(([k]) => said[k]).slice(0, 2).forEach(([k, cmd], i) => more.push({ key: 'LR'[i], cmd, words: said[k] }));
    // what the stick's ways do here
    const ways = [];
    for (const [k, v] of Object.entries(said)) {
      if (k === 'LEFT/RIGHT' || k === '< >' || k === 'D-PAD') ways.push('< > ' + v);
      else if (k === 'UP/DOWN' || k === 'UP' || k === 'DOWN' || k === 'LEFT' || k === 'RIGHT') ways.push(k + ' ' + v);
    }
    // the intro to a fight and its results only go forward, unless they say otherwise
    const onward = U.screen === 'versus' || U.screen === 'results', B_ = plain.test(B) || B === 'BACK' ? U.screen === 'pause' ? 'RESUME' : 'BACK' : B;
    return { back: title || onward && !B ? null : B_, go: plain.test(A) ? onward ? 'CONTINUE' : 'SELECT' : A, more, ways };
  }

  // ---------- the panel ----------
  const root = document.createElement('div'); root.id = 'touchnav';
  const style = document.createElement('style');
  style.textContent = 'body.touchmenu #touch{display:none}'
    + '#touchnav{position:fixed;z-index:4;display:none;pointer-events:none;touch-action:none}'
    + '#touchnav div{box-sizing:border-box;position:absolute}'
    + '#touchnav canvas{image-rendering:pixelated;image-rendering:crisp-edges;background:none;display:block;pointer-events:none}'
    + '#touchnav .b,#touchnav .stick{pointer-events:auto;touch-action:none}'
    + '#touchnav .b.on{transform:scale(.9);filter:brightness(1.4)}'
    + '#touchnav .cap{display:flex;flex-direction:column;align-items:center;gap:3px}';
  document.head.appendChild(style); document.body.appendChild(root);
  const el = (cls, parent) => { const d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; };
  const panel = el('', root), stick = el('stick', root);

  const held = new Map();   // finger -> [command, when]
  function lift(id) {
    const h = held.get(id); if (!h) return; held.delete(id);
    const up = () => { if (![...held.values()].some(v => v[0] === h[0])) Input.src.touch.delete(h[0]); }, wait = 60 - (performance.now() - h[1]);
    if (wait > 0) setTimeout(up, wait); else up();
  }
  const pulse = cmd => { Input.use('touch'); Input.src.touch.add(cmd); setTimeout(() => Input.src.touch.delete(cmd), 50); };

  // ---------- drawing, in the same stepped pixels as the rest of the game ----------
  let pal = ['#100000', '#d02020', '#f0c890'];
  const disc = (g, x, y, r, col, k) => { g.fillStyle = col; for (let j = -r; j < r; j += k) { const half = Math.round(Math.sqrt(Math.max(0, r * r - (j + k / 2) * (j + k / 2))) / k) * k; if (half) g.fillRect(x - half, y + j, half * 2, k); } };
  function picture(w, h, cssW, cssH) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.style.width = cssW + 'px'; c.style.height = cssH + 'px'; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
  // words in the game's pixel font, on as many lines as the width asks for
  function words(parent, text, size, wide) {
    let k = size, lines = [text];
    const split = n => { const out = ['']; for (const w of text.split(' ')) { const t = out[out.length - 1] ? out[out.length - 1] + ' ' + w : w; if (out[out.length - 1] && textW(t, n) > wide) out.push(w); else out[out.length - 1] = t; } return out; };
    for (lines = split(k); k > 1 && lines.some(t => textW(t, k) > wide); lines = split(k)) k = Math.max(1, k - .25);
    for (const t of lines) { const src = textCanvas(t, pal[2], 4), [c, g] = picture(src.width, src.height, textW(t, k), 8 * k); g.drawImage(src, 0, 0); parent.appendChild(c); }
  }
  // a round arcade button with its letter on it; filled for the one that says yes
  function cap(parent, letter, cmd, d, x, y, filled, label) {
    const b = el('b', parent); Object.assign(b.style, { left: x + 'px', top: y + 'px', width: d + 'px', height: d + 'px' }); b.dataset.cmd = cmd; b.setAttribute('aria-label', label || letter);
    const [c, g] = picture(64, 64, d, d); b.appendChild(c);
    disc(g, 32, 32, 32, pal[0], 2); disc(g, 32, 32, 30, filled ? pal[2] : pal[1], 2); disc(g, 32, 32, 24, filled ? pal[1] : pal[0], 2);
    const t = textCanvas(letter, pal[2], letter.length > 1 ? 3 : 5); g.drawImage(t, Math.round(32 - t.width / 2 + (letter.length > 1 ? 1 : 2)), Math.round(32 - t.height / 2 + 2));
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); Input.use('touch'); held.set(e.pointerId, [cmd, performance.now()]); Input.src.touch.add(cmd); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x_) { } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { b.classList.remove('on'); lift(e.pointerId); });
    return b;
  }
  const caption = (parent, text, size, x, y, wide) => { const d = el('cap', parent); Object.assign(d.style, { left: x + 'px', top: y + 'px', width: wide + 'px' }); words(d, text, size, wide); return d; };

  // ---------- the stick: bolted in its place, four ways, and one push is one move however long it is held ----------
  // it is ready again once it has come back to the middle (or goes straight across to the opposite side)
  const PUSH = .18, REST = .11;   // shares of its width: how far out counts as a push, how near the middle as let go
  const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };
  let pid = null, way = '', size = 120, drawn = '';
  function paintStick(dx, dy) {
    const key = [pal.join(), size, Math.round(dx), Math.round(dy)].join(); if (key === drawn) return; drawn = key;
    const [c, g] = picture(96, 96, size, size); stick.textContent = ''; stick.appendChild(c);
    disc(g, 48, 48, 48, pal[1], 3); disc(g, 48, 48, 43, pal[0], 3);
    g.fillStyle = pal[2]; for (let i = 0; i < 3; i++) { g.fillRect(46 - i * 3, 9 + i * 3, 3 + i * 6, 3); g.fillRect(46 - i * 3, 84 - i * 3, 3 + i * 6, 3); g.fillRect(9 + i * 3, 46 - i * 3, 3, 3 + i * 6); g.fillRect(84 - i * 3, 46 - i * 3, 3, 3 + i * 6); }
    const x = Math.round(48 + dx), y = Math.round(48 + dy); disc(g, x, y, 21, pal[0], 3); disc(g, x, y, 18, pal[1], 3); disc(g, x, y, 9, pal[2], 3);
  }
  function steer(e) {
    const r = stick.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), far = Math.hypot(dx, dy);
    const aim = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), now = far < r.width * REST ? '' : aim;
    paintStick(now === 'left' ? -21 : now === 'right' ? 21 : 0, now === 'up' ? -21 : now === 'down' ? 21 : 0);
    if (!now) way = '';
    else if (far >= r.width * PUSH && (!way || now === OPPOSITE[way])) { way = now; pulse(way); }
  }
  const letGo = e => { if (e && e.pointerId !== pid) return; pid = null; way = ''; drawn = ''; paintStick(0, 0); };
  stick.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); pid = e.pointerId; try { stick.setPointerCapture(pid); } catch (x) { } way = ''; steer(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.preventDefault(); steer(e); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(n, letGo);

  // ---------- where it all stands ----------
  // called by fit(): the margin a menu keeps on each side. Width the picture could not use anyway goes to the controller
  const room = (sw, sh) => Math.round(clamp(Math.max(sw * SIDE_SHARE, sh ? (sw - sh * VW / VH) / 2 : 0), SIDE_MIN, SIDE_MAX));
  let built = '', was = false, colour = '';
  function show() {
    const on = menu();
    if (on !== was) { was = on; document.body.classList.toggle('touchmenu', on); if (!on) { for (const id of [...held.keys()]) lift(id); letGo(); } if (typeof fit === 'function') fit(); }
    const covered = typeof Backup !== 'undefined' && Backup.open || typeof Cloud !== 'undefined' && Cloud.open;
    root.style.display = on && !covered ? 'block' : 'none';
    if (!on) { built = ''; return; }
    pal = typeof G !== 'undefined' && G && /pause|results|versus/.test(U.screen) ? G.pal : WORLDS[U.world].pal;
    if (colour !== pal.join()) { colour = pal.join(); drawn = ''; }
    const W = (safe && safe.clientWidth) || innerWidth, H = (safe && safe.clientHeight) || innerHeight, side = room(W, H), want = wanted();
    const sig = [JSON.stringify(want), W, H, colour, DISP.hand].join();
    if (sig === built || held.size) return; built = sig;
    Object.assign(root.style, { left: (safe ? safe.offsetLeft : 0) + 'px', top: (safe ? safe.offsetTop : 0) + 'px', width: W + 'px', height: H + 'px' });
    panel.textContent = ''; Object.assign(panel.style, { left: '0px', top: '0px', width: W + 'px', height: H + 'px' });
    const lefty = DISP.hand === 'left', A = lefty ? 0 : W - side, S = lefty ? W - side : 0, wide = side - 8, text = side >= 130 ? 2 : 1.5;
    const big = Math.round(clamp(side * .66, 62, 112)), small = Math.round(clamp(side * .42, 44, 66));
    const mid = Math.round(H * .57);   // where the thumbs rest, a little under the middle
    // L and R in the top corners, each with its job under it
    for (const m of want.more) { const x = m.key === 'L' ? 0 : W - side; cap(panel, m.key, m.cmd, small, x + (side - small) / 2, 8, false, m.words); caption(panel, m.words, 1.25, x + 4, small + 12, wide); }
    // A low and nearer the picture, B above it and further out
    const off = Math.max(0, side - big - 8), rise = Math.round(Math.sqrt(Math.max(0, (big + 8) * (big + 8) - off * off)) / 2), near = lefty ? A + side - big - 4 : A + 4, far = lefty ? A + 4 : A + side - big - 4;
    if (want.go) { cap(panel, 'A', 'attack', big, near, mid + rise - big / 2, true, want.go); caption(panel, want.go, text, A + 4, mid + rise + big / 2 + 3, wide); }
    if (want.back) { cap(panel, 'B', 'block', big, far, mid - rise - big / 2, false, want.back); const c = caption(panel, want.back, text, A + 4, 0, wide); c.style.top = 'auto'; c.style.bottom = H - (mid - rise - big / 2) + 3 + 'px'; }
    // the stick, with what its ways do written over it
    size = Math.round(clamp(side - 6, 94, 180));
    const gate = U.screen === 'title' && U.gate !== false, top = Math.min(H - size - 6, mid - size / 2);
    stick.style.display = gate ? 'none' : 'block';
    Object.assign(stick.style, { left: S + (side - size) / 2 + 'px', top: top + 'px', width: size + 'px', height: size + 'px' });
    stick.setAttribute('aria-label', 'STICK'); drawn = ''; paintStick(0, 0);
    if (want.ways.length) { const box = caption(panel, want.ways[0], 1.25, S + 4, 0, wide); for (const t of want.ways.slice(1)) words(box, t, 1.25, wide); box.style.top = 'auto'; box.style.bottom = H - top + 6 + 'px'; }
  }

  // ---------- a finger on the picture: a tap acts when it lifts, a drag moves through lists and pages ----------
  const STEP = 48;
  // a long list follows the finger, as on any phone; a menu's highlight goes the way the finger goes
  const scrolls = () => U.screen === 'jukebox' || U.screen === 'camp' || U.screen === 'advmap' || U.screen === 'hq' && !!U.hq && /^(vault|bestiary|hall|road|gear)$/.test(U.hq.dest);
  const heading = (dx, dy, list) => { const way_ = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); return list ? { left: 'right', right: 'left', up: 'down', down: 'up' }[way_] : way_; };
  function defer(e, tap) {
    if (e.pointerType !== 'touch' || !menu()) return false;
    let x = e.clientX, y = e.clientY, moved = false; const id = e.pointerId, screen = U.screen;
    const move = m => {
      if (m.pointerId !== id) return; const dx = m.clientX - x, dy = m.clientY - y;
      if (Math.abs(dx) < STEP && Math.abs(dy) < STEP) return;
      moved = true; x = m.clientX; y = m.clientY; const way_ = heading(dx, dy, scrolls()), D = U.screen === 'hq' && U.hq && typeof HQD !== 'undefined' && HQD[U.hq.dest];
      if (D && D.swipe) D.swipe(U.hq, way_); else pulse(way_);   // a screen with a list of its own scrolls that, wherever the highlight is
    };
    const end = u => {
      if (u.pointerId !== id) return; for (const [n, f] of on) removeEventListener(n, f, true);
      if (u.type === 'pointerup' && !moved && U.screen === screen && Math.hypot(u.clientX - e.clientX, u.clientY - e.clientY) < 16) tap();
    };
    const on = [['pointermove', move], ['pointerup', end], ['pointercancel', end]];
    for (const [n, f] of on) addEventListener(n, f, true);
    return true;
  }

  // ---------- into the game ----------
  const write = T2; T2 = (str, x, y, ci, scale, pal, align) => { if (was) { str = read(str); if (str === '') return 0; } return write(str, x, y, ci, scale, pal, align); };
  const draw = render; render = () => { said = {}; draw(); try { show(); } catch (e) { console.warn('touchnav', e.message); } };

  return { menu, combat, room, defer, heading, read, wanted, said: () => said, reset: () => { said = {}; } };
})();
window.TouchNav = TouchNav;
