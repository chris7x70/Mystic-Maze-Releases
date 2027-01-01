'use strict';
// ===== On-screen controls: 8-way stick, buttons that follow the screen, and a skin for each warrior =====
(function () {
  const root = document.getElementById('touch'); if (!root) return;
  const btn = n => root.querySelector('[data-b="' + n + '"]');
  const playing = () => U.screen === 'game' && !!G;
  const me = () => playing() ? G.players[G.me || 0] : null;

  // ---------- stick ----------
  const zone = document.getElementById('joy'), base = document.getElementById('joyBase'), knob = document.getElementById('joyKnob');
  const R = 46, ON = 14, OFF = 9, DIRS = ['right', 'down', 'left', 'up'];
  let pid = null, cx = 0, cy = 0, oct = -1;   // oct: 0 = right, then clockwise in eighths
  const digital = list => { DIRS.forEach(d => { if (!list.includes(d)) Input.src.touch.delete(d); }); list.forEach(d => Input.src.touch.add(d)); };
  function aim(o) {
    oct = o;
    if (o < 0) { window.__joy(0, 0); digital([]); knob.style.left = knob.style.top = ''; return; }
    const a = o * Math.PI / 4, x = Math.round(Math.cos(a) * 1000) / 1000, y = Math.round(Math.sin(a) * 1000) / 1000;
    window.__joy(x, y); knob.style.left = (32 + x * R) + 'px'; knob.style.top = (32 + y * R) + 'px';
    digital([x > .5 && 'right', x < -.5 && 'left', y > .5 && 'down', y < -.5 && 'up'].filter(Boolean));
  }
  const place = () => { const r = zone.getBoundingClientRect(); base.style.left = (cx - r.left - 65) + 'px'; base.style.bottom = (r.bottom - cy - 65) + 'px'; };
  function move(e) {
    let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy);
    if (m > R) { cx += dx * (1 - R / m); cy += dy * (1 - R / m); dx *= R / m; dy *= R / m; place(); }   // the stick follows the thumb, so turning back is instant
    if (m < (oct < 0 ? ON : OFF)) return aim(-1);
    const turn = Math.atan2(dy, dx) / (Math.PI / 4), ways = playing() ? 1 : 2;   // menus take four directions only
    let o = (Math.round(turn / ways) * ways + 8) % 8;
    // stay on the current direction until the thumb is clearly past the edge, so it never flickers between two
    if (oct >= 0 && oct % ways === 0) { const off = Math.abs(((turn - oct + 12) % 8) - 4); if (off < .5 * ways + .2) o = oct; }
    if (o !== oct) aim(o);
  }
  const release = () => { pid = null; aim(-1); base.style.left = base.style.bottom = ''; };
  zone.addEventListener('pointerdown', e => {
    e.preventDefault(); pid = e.pointerId;   // the newest touch always takes over, so a stick can never stay locked to a lost one
    try { zone.setPointerCapture(pid); } catch (x) { } Sfx.unlock();
    const r = zone.getBoundingClientRect(); cx = Math.min(Math.max(e.clientX, r.left + R), r.right - R); cy = Math.min(Math.max(e.clientY, r.top + R), r.bottom - R); place(); move(e);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.preventDefault(); move(e); } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => zone.addEventListener(n, e => { if (e.pointerId === pid) release(); }));
  addEventListener('blur', release);
  // phones sometimes never report a finger lifting (edge swipes, alerts, app switching): trust the list of fingers still down
  function sync(e) {
    if (['skin', 'modern', 'touchmenu'].some(c => document.body.classList.contains(c))) return;   // the other two battle screens look after their own fingers
    const on = [...e.touches].map(t => t.target), touched = el => on.some(t => el.contains(t));
    if (pid !== null && !touched(zone)) release();
    for (const el of root.querySelectorAll('[data-b]')) if (!touched(el)) { Input.src.touch.delete(el.dataset.b); el.classList.remove('on'); }
  }
  ['touchstart', 'touchend', 'touchcancel'].forEach(n => addEventListener(n, sync, { capture: true, passive: true }));
  const drop = () => { release(); Input.src.touch.clear(); root.querySelectorAll('.on').forEach(el => el.classList.remove('on')); };
  addEventListener('pagehide', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });

  // ---------- the toolbelt: the warrior's painting fills the action panel and the buttons sit on its slots ----------
  const SLOT = { alt: 0, interact: 1, swap: 2, attack: 3, block: 4 };
  const pr = document.getElementById('pr'), pl = document.getElementById('pl');
  const art = {};
  for (const el of pr.querySelectorAll('.round')) { const c = document.createElement('canvas'); c.className = 'art'; el.prepend(c); art[el.dataset.b] = { el, c, key: '' }; }
  const layer = el => { const c = document.createElement('canvas'); c.className = 'back'; el.prepend(c); return { el, c, key: '' }; };
  const side = layer(pl), main = layer(pr);
  const box = document.createElement('canvas'); box.className = 'belt'; pr.prepend(box); let boxKey = '';
  function paint(name, pal, o, rect) {
    const a = art[name]; o.q = Math.round((o.q || 0) * 8) / 8; if (o.level !== undefined) o.level = Math.round(o.level * 15) / 15;
    const key = pal.join() + JSON.stringify(o, (k, v) => k === 'weapon' ? undefined : v) + (rect || '');
    if (a.key !== key) { a.key = key; if (rect) Belt.overlay(a.c, pal, rect, o); else Belt.button(a.c, pal); }
  }
  function backdrop(b, cls, aw, pal) {
    const w = Math.ceil(b.el.clientWidth / 3), h = Math.ceil(b.el.clientHeight / 3), key = [cls, aw, pal, w, h].join();
    if (w && h && b.key !== key) { b.key = key; Belt.panel(b.c, cls, aw, pal, w, h); }
  }
  // put the picture in the panel and the buttons on it; cls -1 goes back to the plain menu layout
  function mount(cls, aw, pal) {
    pr.classList.toggle('painted', cls >= 0);
    const W = pr.clientWidth, H = pr.clientHeight, w = Math.min(W, Math.round(H * .36 * 1.3)), x = Math.round((W - w) / 2);
    const key = [cls, aw, pal, W, H].join();
    if (key === boxKey) return;
    if (cls >= 0 && !Belt.belt(box, cls, aw, pal)) return;   // the picture is still loading
    boxKey = key;
    Object.assign(box.style, { left: x + 'px', width: w + 'px' });
    for (const name in art) {
      const st = art[name].el.style, r = cls >= 0 && Belt.rects(cls)[SLOT[name]];
      art[name].key = '';
      if (r) Object.assign(st, { left: x + r[0] * w / 1000 + 'px', top: r[1] * H / 1000 + 'px', width: (r[2] - r[0]) * w / 1000 + 'px', height: (r[3] - r[1]) * H / 1000 + 'px' });
      else st.left = st.top = st.width = st.height = '';
      const span = art[name].el.querySelector('span');   // the name sits right over the painted lettering
      if (span) span.style.top = r ? (Belt.letters(cls)[SLOT[name]] - r[1]) * H / 1000 + 'px' : '';
    }
  }
  let worn = '';
  const set = (name, text, show) => {
    const el = btn(name); if (!el) return;
    el.style.visibility = show ? '' : 'hidden'; if (!show) { Input.src.touch.delete(name); el.classList.remove('on'); }
    const span = el.querySelector('span'); if (span && span.textContent !== text) span.textContent = text;
    const size = Math.max(8, Math.min(16, Math.round(el.offsetWidth * (el.closest('.painted') ? .13 : .11)))) + 'px'; if (el.style.fontSize !== size) el.style.fontSize = size;
  };
  function refresh() {
    if (!document.body.classList.contains('touch') || document.body.classList.contains('skin') || document.body.classList.contains('touchmenu')) return;
    const inMatch = G && /game|pause|results|versus/.test(U.screen), pal = inMatch ? G.pal : WORLDS[U.world].pal, css = document.documentElement.style;
    if (worn !== pal.join()) { worn = pal.join(); pal.forEach((c, i) => css.setProperty('--c' + i, c)); }
    const p = me(), cls = p ? p.cls : U.screen === 'select' ? U.sel : -1, aw = !!(p && p.aw);
    backdrop(side, cls, aw, pal); if (cls < 0) backdrop(main, cls, aw, pal);
    mount(cls, aw, pal);
    root.classList.toggle('menu', !p);
    const rects = cls >= 0 ? Belt.rects(cls) : null, rc = name => rects && rects[SLOT[name]];
    for (const n of ['select', 'start']) set(n, btn(n).dataset.label, playing());
    set('nextw', btn('nextw').dataset.label, playing() && !!(G.lab || G.coop));   // changing warrior: Combat Lab and expeditions
    if (!p) {
      set('attack', 'SELECT', true); set('block', 'BACK', true); set('swap', '', false); set('interact', '', false); set('alt', '', false);
      paint('attack', pal, { cls }, rc('attack')); paint('block', pal, { cls }, rc('block'));
      return;
    }
    const near = G.W.chests.some(c => c.state === 0 && Math.hypot(c.x * TS + 8 - p.x, c.y * TS + 8 - p.y) < 18);
    const door = !near && G.W.spawners.some(s => !s.sealed && s.x === tx(p) + DX[p.dir] && s.y === ty(p) + DY[p.dir]);
    // main shows the warrior's own move, alternate shows what was picked up and how many uses are left
    const other = p.weapons.length > 1 && !p.aw ? p.weapons[1] : null, hand = p.wi > 0 && other ? 'alt' : 'attack';
    const part = (v, b) => p[v] > .12 ? Math.min(1, p[v] / chargeTime(p, b)) : 0, q = part('charge', 'attack'), sq = part('sCharge', 'spec');
    const step = hand === 'attack' && p.charge > .12 ? 'charged' : 'normal';
    set('attack', p.aw ? abilityFor(p, step).n : kitOf(p)[step].n, true);
    const pips = h => G.runes && hand === h ? powerOf(p) : undefined;   // five steps of power on the weapon in use
    paint('attack', pal, { cls, q: hand === 'attack' ? q : 0, pips: pips('attack') }, rc('attack'));
    set('alt', other ? WEAPONS[other].name + ' ' + p.uses : 'EMPTY', true);
    paint('alt', pal, { cls, q: hand === 'alt' ? q : 0, pips: pips('alt'), flip: cls >= 12, weapon: other ? Spr.get('wicon', pal, { w: other }) : null, w: other }, rc('alt'));
    // fully enhanced: the weapon in hand is ringed, and flashes when the greatest blow is gathered
    for (const n of ['attack', 'alt']) { const el = btn(n), can = hand === n && Maximum.can(p); if (el) { el.classList.toggle('maxed', can); el.classList.toggle('maxready', can && p.charge >= Maximum.need(p)); } }
    const magic = abilityFor(p, p.sCharge > .12 ? 'cmagic' : 'magic');
    set('swap', magic.n, true);
    paint('swap', pal, { cls, q: sq, level: sq > 0 ? undefined : p.mana / CFG.mana, dim: !!(magic.mp && p.mana < magic.mp) }, rc('swap'));
    set('block', p.shieldBreak > 0 ? 'BROKEN' : defOf(p).n, true);
    paint('block', pal, { cls, level: p.shieldBreak > 0 ? 0 : p.shieldE / p.shieldMax, broken: p.shieldBreak > 0 }, rc('block'));
    const vk = G.hunt ? Hunter.chip(p) : G.jail ? Jail.chip(p) : G.brk ? Breakout.chip(p) : Vaults.chip(p); const take = typeof MysticArms !== 'undefined' && !!MysticArms.near(p); set('interact', take ? 'TAKE' : vk ? vk.text : near ? 'OPEN' : door ? 'SEAL' : G.seals && G.seals.act === 2 && Seals.near(p) >= 0 ? 'TURN' : 'USE', true);
    paint('interact', pal, { cls, q: take || (vk ? +vk.ok : near || door || G.seals && p.key === 'mystic' && Seals.near(p) >= 0 ? 1 : 0) }, rc('interact'));
  }
  setInterval(() => { try { refresh(); } catch (e) { } }, 50);
})();
