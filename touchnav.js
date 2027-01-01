'use strict';
// ===== Touch menus: no virtual controller outside a fight, one Back and one Select in the same place on every screen =====
// A menu is tapped like any phone app. What a controller would do with its buttons stands beside the picture as plain buttons,
// read from the screen's own "A: ..  X: .." line, so no menu loses anything and that line is not drawn on a touch screen.
const TouchNav = (() => {
  const safe = document.getElementById('safe');
  const SIDE = 92, STRIP = 66, TALL = 600, STRIP_TALL = 82;   // a margin this wide holds the buttons; a narrower one gets a row along the foot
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
    for (const [a, b] of SAY) str = str.replace(a, b);
    if (str.indexOf(': ') < 0) return str;
    let found = false;
    const rest = str.split(/\s{2,}/).filter(part => { const m = PART.exec(part.trim()); if (!m) return true; found = true; said[m[1]] = m[2].trim(); return false; });
    return found ? rest.join('   ').trim() : str;
  }

  // the buttons the screen needs, in the order they stand: [command, words]
  function wanted() {
    const title = U.screen === 'title', gate = title && U.gate !== false;
    if (gate) return { back: null, go: null, more: [] };
    const plain = /^(|SELECT|OPEN|CHOOSE|PICK|OK)$/, A = said.A || said.ENTER || '', B = said.B || said.ESC || '';
    const more = [], pair = (cmdA, cmdB, marks, words) => more.push({ pair: [[cmdA, marks[0]], [cmdB, marks[1]]], words });
    for (const [k, v] of Object.entries(said)) {
      if (k === 'X') more.push({ cmd: 'swap', words: v }); else if (k === 'Y') more.push({ cmd: 'interact', words: v }); else if (k === 'START') more.push({ cmd: 'start', words: v });
      else if (k === 'LB/RB' || k === 'L1/R1') pair('prevw', 'nextw', '<>', v);
      else if (k === 'LEFT/RIGHT' || k === '< >' || k === 'D-PAD') pair('left', 'right', '<>', v);
      else if (k === 'UP/DOWN') pair('up', 'down', '^v', v);
      else if (k === 'UP') more.push({ cmd: 'up', words: v }); else if (k === 'DOWN') more.push({ cmd: 'down', words: v });
      else if (k === 'LEFT') more.push({ cmd: 'left', words: v }); else if (k === 'RIGHT') more.push({ cmd: 'right', words: v });
    }
    // the intro to a fight and its results only go forward, unless they say otherwise
    const onward = U.screen === 'versus' || U.screen === 'results', B_ = plain.test(B) || B === 'BACK' ? U.screen === 'pause' ? 'RESUME' : 'BACK' : B;
    return { back: title || onward && !B ? null : B_, go: plain.test(A) ? onward ? 'CONTINUE' : 'SELECT' : A, more };
  }

  // ---------- the buttons ----------
  const root = document.createElement('div'); root.id = 'touchnav';
  const style = document.createElement('style');
  style.textContent = 'body.touchmenu #touch{display:none}'
    + '#touchnav{position:fixed;z-index:4;display:none;pointer-events:none;touch-action:none;font:bold 14px/1.15 monospace;letter-spacing:1px}'
    + '#touchnav div{box-sizing:border-box}'
    + '#touchnav .col{position:absolute;bottom:8px;display:flex;flex-direction:column;justify-content:flex-end;gap:8px}'
    + '#touchnav .row{position:absolute;bottom:6px;left:8px;right:8px;display:flex;align-items:stretch;gap:8px}'
    + '#touchnav .b{position:relative;isolation:isolate;pointer-events:auto;touch-action:none;display:flex;align-items:center;justify-content:center;min-height:44px;padding:5px 4px;background:var(--c1);overflow:hidden}'
    // the same stepped corners as every plate in the game
    + '#touchnav .b,#touchnav .b::before{clip-path:polygon(0 6px,3px 6px,3px 3px,6px 3px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 3px,calc(100% - 3px) 3px,calc(100% - 3px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 3px) calc(100% - 6px),calc(100% - 3px) calc(100% - 3px),calc(100% - 6px) calc(100% - 3px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 3px),3px calc(100% - 3px),3px calc(100% - 6px),0 calc(100% - 6px))}'
    + '#touchnav .b::before{content:"";position:absolute;inset:3px;z-index:-1;background:var(--c0)}'
    + '#touchnav i{display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:none}'
    + '#touchnav canvas{image-rendering:pixelated;image-rendering:crisp-edges;background:none;display:block}'
    + '#touchnav .go,#touchnav .back{min-height:56px}'
    + '#touchnav .go{background:var(--c2)}#touchnav .go::before{background:var(--c1)}'
    + '#touchnav .b.on{transform:scale(.93);filter:brightness(1.4)}'
    + '#touchnav .pair{display:grid;grid-template-columns:1fr 1fr;gap:4px}'
    + '#touchnav .pair span{grid-column:1/3;display:flex;justify-content:center;padding:2px 0}'
    + '#touchnav .row .b{flex:0 1 150px;min-height:46px}'
    + '#touchnav .row .pair{flex:0 1 170px;grid-template-rows:auto auto;gap:2px 4px}'
    + '#touchnav .row .pair .b{min-height:32px}'
    + '#touchnav .row .gap{flex:1}'
    + '#touchnav .row.tall .b{min-height:64px}#touchnav .row.tall .pair .b{min-height:44px}';
  document.head.appendChild(style); document.body.appendChild(root);

  const held = new Map();   // finger -> [command, when]
  function lift(id) {
    const h = held.get(id); if (!h) return; held.delete(id);
    const up = () => { if (![...held.values()].some(v => v[0] === h[0])) Input.src.touch.delete(h[0]); }, wait = 60 - (performance.now() - h[1]);
    if (wait > 0) setTimeout(up, wait); else up();
  }
  // words in the game's pixel font, on as many lines as the button's width asks for
  let ink = '#ffffff', room_ = 120, big = 1;   // a tablet has room for bigger lettering
  function letter(box, words, size) {
    let k = size, lines = [words];
    const split = n => { const out = ['']; for (const w of words.split(' ')) { const t = out[out.length - 1] ? out[out.length - 1] + ' ' + w : w; if (out[out.length - 1] && textW(t, n) > room_) out.push(w); else out[out.length - 1] = t; } return out; };
    for (lines = split(k); k > 1 && lines.some(t => textW(t, k) > room_); lines = split(k)) k = Math.max(1, k - .5);
    const wrap = document.createElement('i'); box.appendChild(wrap);
    for (const t of lines) { const c = textCanvas(t, ink, 3), e = document.createElement('canvas'); e.width = c.width; e.height = c.height; e.getContext('2d').drawImage(c, 0, 0); e.style.width = textW(t, k) + 'px'; e.style.height = 7 * k * 8 / 7 + 'px'; wrap.appendChild(e); }
  }
  function key(parent, cls, cmd, words) {
    const b = document.createElement('div'); b.className = 'b ' + cls; b.dataset.cmd = cmd; b.dataset.words = words; b.setAttribute('aria-label', words); parent.appendChild(b);
    letter(b, words, (cls === 'go' || cls === 'back' ? 2 : 1.5) * big);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sfx.unlock(); Input.use('touch'); held.set(e.pointerId, [cmd, performance.now()]); Input.src.touch.add(cmd); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { b.classList.remove('on'); lift(e.pointerId); });
    return b;
  }
  // a stepped pixel arrow pointing the way the button moves
  function arrow(b, way) {
    b.textContent = ''; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 7; g.fillStyle = ink;
    for (let i = 0; i < 4; i++) { const at = way === '<' || way === '^' ? 1 + i : 5 - i; if (way === '<' || way === '>') g.fillRect(at, 3 - i, 1, 2 * i + 1); else g.fillRect(3 - i, at, 2 * i + 1, 1); }
    c.style.width = c.style.height = '21px'; b.appendChild(c);
  }
  function extra(parent, m) {
    if (!m.pair) return key(parent, '', m.cmd, m.words);
    const box = document.createElement('div'); box.className = 'pair'; parent.appendChild(box);
    const label = document.createElement('span'); label.setAttribute('aria-label', m.words); box.appendChild(label); letter(label, m.words, 1);
    for (const [cmd, mark] of m.pair) { const b = key(box, '', cmd, ''); arrow(b, mark); b.setAttribute('aria-label', mark); }
  }

  // ---------- where they stand ----------
  let beside = false;
  // called by fit(): what the menu picture must leave free, and where the room for the buttons is
  function room(sw, sh, aspect) {
    beside = (sw - Math.min(sw, sh * aspect)) / 2 >= SIDE;
    return beside ? 0 : sh >= TALL ? STRIP_TALL : STRIP;
  }
  let built = '', was = false, colour = '';
  function show() {
    const on = menu();
    if (on !== was) { was = on; document.body.classList.toggle('touchmenu', on); if (!on) { for (const id of [...held.keys()]) lift(id); } if (typeof fit === 'function') fit(); }
    const covered = typeof Backup !== 'undefined' && Backup.open || typeof Cloud !== 'undefined' && Cloud.open;
    root.style.display = on && !covered ? 'block' : 'none';
    if (!on) { built = ''; return; }
    const pal = typeof G !== 'undefined' && G && /pause|results|versus/.test(U.screen) ? G.pal : WORLDS[U.world].pal;
    if (colour !== pal.join()) { colour = pal.join(); pal.forEach((c, i) => document.documentElement.style.setProperty('--c' + i, c)); }
    const W = (safe && safe.clientWidth) || innerWidth, H = (safe && safe.clientHeight) || innerHeight, r = cv.getBoundingClientRect(), left = safe ? safe.offsetLeft : 0;
    const margin = Math.floor(Math.min(r.left - left, left + W - r.right)), want = wanted();
    const sig = [JSON.stringify(want), beside, margin, W, H, colour].join();
    if (sig === built || held.size) return; built = sig;
    Object.assign(root.style, { left: left + 'px', top: (safe ? safe.offsetTop : 0) + 'px', width: W + 'px', height: H + 'px' });
    root.textContent = ''; ink = pal[2]; big = H >= TALL ? 1.35 : 1; room_ = beside ? clamp(margin - 12, 72, 150) - 14 : 128;
    const lefty = DISP.hand === 'left', el = (cls, parent) => { const d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; };
    if (beside) {
      const wide = clamp(margin - 12, 72, 150) + 'px', back = el('col', root), go = el('col', root);
      back.style.width = go.style.width = wide; back.style[lefty ? 'right' : 'left'] = go.style[lefty ? 'left' : 'right'] = '6px';
      if (want.back) key(back, 'back', 'block', want.back);
      for (const m of want.more) extra(go, m);
      if (want.go) key(go, 'go', 'attack', want.go);
    } else {
      const row = el('row' + (H >= TALL ? ' tall' : ''), root); if (lefty) row.style.flexDirection = 'row-reverse';
      // every button gets an equal share of the foot, and its words are sized to it
      const across = (want.back ? 1 : 0) + (want.go ? 1 : 0) + want.more.length; room_ = Math.min(132, Math.floor((W - 16 - (across + 1) * 8) / Math.max(1, across)) - 14);
      if (want.back) key(row, 'back', 'block', want.back);
      el('gap', row); for (const m of want.more) extra(row, m); el('gap', row);
      if (want.go) key(row, 'go', 'attack', want.go);
    }
  }

  // ---------- a finger on the picture: a tap acts when it lifts, a drag moves through lists and pages ----------
  const STEP = 56;
  function defer(e, tap) {
    if (e.pointerType !== 'touch' || !menu()) return false;
    let x = e.clientX, y = e.clientY, moved = false; const id = e.pointerId, screen = U.screen;
    const pulse = cmd => { Input.use('touch'); Input.src.touch.add(cmd); setTimeout(() => Input.src.touch.delete(cmd), 50); };
    const move = m => {
      if (m.pointerId !== id) return; const dx = m.clientX - x, dy = m.clientY - y;
      if (Math.abs(dx) < STEP && Math.abs(dy) < STEP) return;
      moved = true; x = m.clientX; y = m.clientY;
      // the page follows the finger, as on any phone: drag up to see further down
      pulse(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'right' : 'left') : (dy < 0 ? 'down' : 'up'));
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

  return { menu, combat, room, defer, read, wanted, said: () => said, reset: () => { said = {}; } };
})();
window.TouchNav = TouchNav;
