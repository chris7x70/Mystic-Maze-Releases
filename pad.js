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
    const on = [...e.touches].map(t => t.target), touched = el => on.some(t => el.contains(t));
    if (pid !== null && !touched(zone)) release();
    for (const el of root.querySelectorAll('[data-b]')) if (!touched(el)) { Input.src.touch.delete(el.dataset.b); el.classList.remove('on'); }
  }
  ['touchstart', 'touchend', 'touchcancel'].forEach(n => addEventListener(n, sync, { capture: true, passive: true }));
  const drop = () => { release(); Input.src.touch.clear(); root.querySelectorAll('.on').forEach(el => el.classList.remove('on')); };
  addEventListener('pagehide', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });

  // ---------- warrior skins: shape, colours [face, rim, lettering] and an 8x8 emblem, in roster order ----------
  const SHAPE = {
    circle: 'circle(50%)', shield: 'polygon(6% 4%,94% 4%,94% 58%,76% 84%,50% 100%,24% 84%,6% 58%)', hex: 'polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)',
    oct: 'polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)', square: 'inset(0 round 24%)', gem: 'polygon(50% 0,88% 14%,100% 50%,88% 86%,50% 100%,12% 86%,0 50%,12% 14%)',
    arch: 'inset(0 round 50% 50% 16% 16%)', leaf: 'inset(0 round 50% 12% 50% 12%)', spike: 'polygon(50% 0,66% 13%,88% 10%,87% 34%,100% 50%,87% 66%,88% 90%,66% 87%,50% 100%,34% 87%,12% 90%,13% 66%,0 50%,13% 34%,12% 10%,34% 13%)'
  };
  const SKINS = [
    ['shield', '#2450b0', '#e8d9a0', '#ffffff', '...##.../...##.../...##.../...##.../.######./...##.../...##.../..####..'],   // knight
    ['leaf', '#2f6b2f', '#c9b37a', '#f4f0d8', '..##..../..#.#.../..#..#../########/..#..#../..#.#.../..##..../........'],   // ranger
    ['hex', '#4a2c9a', '#8fd8ff', '#ffffff', '....##../...##.../..##..../.#####../...##.../..##..../.##...../.#......'],     // wizard
    ['gem', '#2b2b36', '#b7f05a', '#e8ffd0', '......##/.....###/....###./...###../.####.../..##..../.#.##.../#.......'],     // rogue
    ['spike', '#8a3418', '#f0b060', '#fff0d8', '.##..##./###..###/########/###..###/.##..##./...##.../...##.../...##...'],  // barbarian
    ['arch', '#e9e2c6', '#c99a1e', '#4a3200', '...##.../...##.../########/########/...##.../...##.../...##.../...##...'],     // paladin
    ['oct', '#1d2a22', '#7dffb0', '#d8ffe8', '..####../.######./##.##.##/##.##.##/########/.##..##./.######./..#..#..'],     // necromancer
    ['circle', '#0f6f6a', '#ffd34d', '#eafffb', '..####../...##.../...##.../..#..#../.#....#./.######./########/.######.'],  // alchemist
    ['leaf', '#4d5f17', '#8ee05a', '#f3ffe0', '......##/...#####/..###.##/.###.###/.##.###./.#.###../..###.../##......'],     // druid
    ['circle', '#23202c', '#d8b04a', '#fff4cf', '.######./########/#..##..#/#..##..#/########/.##..##./#.####.#/##....##'],   // pirate
    ['hex', '#1f6f9c', '#dff6ff', '#ffffff', '...##.../.#.##.#./..####../########/########/..####../.#.##.#./...##...'],     // frostguard
    ['spike', '#a12a10', '#ffb31a', '#fff1c0', '...#..../...##.../..###.../..####../.##.###./.#...##./.##.###./..####..'],   // pyromancer
    ['gem', '#241033', '#c04dff', '#f2dcff', '##....##/###..###/.######./..####../..####../.######./##.##.##/#......#'],     // assassin
    ['square', '#6b4a2b', '#c8c8d0', '#fff2dc', '..####../.######./##.##.##/#..##..#/...##.../...##.../...##.../...##...'], // dwarf
    ['circle', '#8c1f6b', '#ff9ee2', '#ffffff', '...##.../...##.../.######./########/..####../.######./.##..##./##....##'],  // sorceress
    ['shield', '#161016', '#c01830', '#ffd0d0', '#..##..#/##.##.##/########/########/..####../...##.../...##.../...##...']   // dark knight
  ];
  const emblems = {};
  function emblem(i) {
    if (!emblems[i]) { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.fillStyle = SKINS[i][3]; SKINS[i][4].split('/').forEach((row, y) => [...row].forEach((v, x) => { if (v === '#') g.fillRect(x, y, 1, 1); })); emblems[i] = c.toDataURL(); }
    return emblems[i];
  }

  // ---------- what each button says right now ----------
  let worn = '', skin = -2;
  const set = (name, text, show) => {
    const el = btn(name); if (!el) return;
    el.style.visibility = show ? '' : 'hidden'; if (!show) { Input.src.touch.delete(name); el.classList.remove('on'); }
    const span = el.querySelector('span'); if (span && span.textContent !== text) span.textContent = text;
    const size = Math.max(9, Math.min(17, Math.round(el.offsetWidth * .125))) + 'px'; if (el.style.fontSize !== size) el.style.fontSize = size;
  };
  function refresh() {
    if (!document.body.classList.contains('touch')) return;
    const inMatch = G && /game|pause|results|versus/.test(U.screen), pal = inMatch ? G.pal : WORLDS[U.world].pal, css = document.documentElement.style;
    if (worn !== pal.join()) { worn = pal.join(); pal.forEach((c, i) => css.setProperty('--c' + i, c)); }
    const p = me(), s = p && SKINS[p.cls] ? p.cls : -1;
    if (s !== skin) {
      skin = s; const k = SKINS[s];
      for (const el of root.querySelectorAll('.round')) { el.style.setProperty('--shape', k ? SHAPE[k[0]] : SHAPE.circle); ['--face', '--rim', '--ink'].forEach((v, i) => k ? el.style.setProperty(v, k[i + 1]) : el.style.removeProperty(v)); }
      const em = btn('attack').querySelector('img'); em.style.display = k ? '' : 'none'; if (k) em.src = emblem(s);
    }
    for (const n of ['select', 'start']) set(n, btn(n).dataset.label, playing());
    set('nextw', btn('nextw').dataset.label, playing() && !!G.lab);   // changing warrior only exists in the Combat Lab
    if (!p) {
      set('attack', 'SELECT', true); set('block', 'BACK', true); set('swap', '', false); set('interact', '', false); set('alt', '', false);
      for (const n of ['attack', 'swap', 'alt']) btn(n).style.setProperty('--q', '0%');
      return;
    }
    const chest = G.W.chests.some(c => c.state === 0 && Math.hypot(c.x * TS + 8 - p.x, c.y * TS + 8 - p.y) < 18);
    // main shows the warrior's own move, alternate shows what was picked up and how many uses are left
    const other = p.weapons.length > 1 && !p.aw ? p.weapons[1] : null, hand = p.wi > 0 && other ? 'alt' : 'attack', step = hand === 'attack' && p.charge > .12 ? 'charged' : 'normal';
    set('attack', p.aw ? abilityFor(p, step).n : kitOf(p)[step].n, true);
    set('alt', other ? WEAPONS[other].name + ' ' + p.uses : 'NO WEAPON', true); btn('alt').style.opacity = other ? 1 : .4;
    const magic = abilityFor(p, p.sCharge > .12 ? 'cmagic' : 'magic');
    set('swap', magic.n, true); btn('swap').style.opacity = magic.mp && p.mana < magic.mp ? .45 : 1;
    set('block', kitOf(p).def.n, true); set('interact', chest ? 'OPEN' : 'USE', true);
    btn(hand === 'alt' ? 'attack' : 'alt').style.setProperty('--q', '0%');
    for (const [n, b, v] of [[hand, 'attack', 'charge'], ['swap', 'spec', 'sCharge']]) btn(n).style.setProperty('--q', Math.round((p[v] > .12 ? Math.min(1, p[v] / chargeTime(p, b)) : 0) * 100) + '%');
  }
  setInterval(() => { try { refresh(); } catch (e) { } }, 50);
})();
