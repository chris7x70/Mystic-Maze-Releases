'use strict';
// ===== Modern touch controls: see-through pixel buttons lying over a picture that fills the whole screen =====
// The retro toolbelt (skin.js) is the other style and is untouched. Icons are the game's own, drawn by the same code.
const Modern = (() => {
  const safe = document.getElementById('safe');
  const root = document.createElement('div'); root.style.cssText = 'position:fixed;z-index:3;display:none;pointer-events:none;touch-action:none'; document.body.appendChild(root);
  // id, command, size in units, distance in from the edge and up from the foot (units), left side
  const B = [
    { id: 'main', cmd: 'attack', d: 1.15, x: 2.0, y: 1.6 }, { id: 'special', cmd: 'swap', d: .95, x: .75, y: 1.65 },
    { id: 'defend', cmd: 'block', d: 1.0, x: 1.35, y: .6 }, { id: 'alt', cmd: 'alt', d: .85, x: 1.95, y: 2.8 },
    { id: 'use', cmd: 'interact', d: .8, x: .7, y: 2.8 },
    { id: 'pause', cmd: 'start', d: .55, x: .45, top: .95, left: true }, { id: 'zoom', cmd: 'select', d: .55, x: 1.15, top: .95, left: true },
    { id: 'hero', cmd: 'nextw', d: .55, x: 1.85, top: .95, left: true }, { id: 'order', cmd: 'orup', d: .55, x: 2.55, top: .95, left: true }
  ];
  const MOVE = ['float', 'fixed', 'dpad'];
  let on = false, u = 80, W = 0, H = 0;
  const el = (tag, parent) => { const e = document.createElement(tag); e.style.cssText = 'position:absolute;touch-action:none;background:none;image-rendering:pixelated'; parent.appendChild(e); return e; };
  const zone = el('div', root), stick = el('canvas', root); stick.style.pointerEvents = 'none';
  for (const b of B) b.c = el('canvas', root);
  const owners = new Map();   // finger -> what it took hold of when it landed
  const opacity = () => clamp(DISP.opac === undefined ? .45 : DISP.opac, .1, 1), bsize = () => clamp(DISP.msize || 1, .7, 1.5);
  const lefty = () => DISP.hand === 'left', move = () => MOVE.includes(DISP.move) ? DISP.move : 'float';
  const wanted = () => document.body.classList.contains('touch') && DISP.skin === 'modern' && !(typeof LAN !== 'undefined' && LAN.pad) && !(window.TouchNav && TouchNav.menu());

  // ---------- movement: eight steady ways ----------
  let sector = -1, cx = 0, cy = 0, home = [0, 0], R = 50;
  const DEAD = .18, FREE = .12, STICKY = 7;   // of the stick's reach, and degrees past the boundary before the way changes
  function aim(o) {
    sector = o; const x = o < 0 ? 0 : Math.round(Math.cos(o * Math.PI / 4)), y = o < 0 ? 0 : Math.round(Math.sin(o * Math.PI / 4)), n = Math.hypot(x, y) || 1;
    window.__joy(x / n, y / n);
    for (const [d, is] of [['right', x > 0], ['left', x < 0], ['down', y > 0], ['up', y < 0]]) if (is) Input.src.touch.add(d); else Input.src.touch.delete(d);
    stickKey = '';
  }
  // which of the ways a thumb at (dx, dy) means, given the one it meant a moment ago. 'ways' is 1 for eight, 2 for four (menus)
  function wayOf(dx, dy, reach, was, ways) {
    const m = Math.hypot(dx, dy) / reach; if (m < (was < 0 ? DEAD : FREE)) return -1;
    const deg = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, step = 45 * ways;
    if (was >= 0 && was % ways === 0 && Math.abs(((deg - was * 45 + 540) % 360) - 180) <= step / 2 + STICKY) return was;
    return (Math.round(deg / step) * ways) % 8;
  }
  function steer(x, y) {
    let dx = x - cx, dy = y - cy; const m = Math.hypot(dx, dy);
    if (m > R) { if (move() === 'float') { cx += dx * (1 - R / m); cy += dy * (1 - R / m); } dx *= R / m; dy *= R / m; }
    knob = [dx, dy]; stickKey = '';
    const o = wayOf(dx, dy, R, sector, U.screen === 'game' ? 1 : 2); if (o !== sector) aim(o);
  }
  let knob = [0, 0];

  // ---------- fingers ----------
  const buzz = () => { if (DISP.haptic !== 0) try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { } };
  function release(pid) {
    const o = owners.get(pid); if (!o) return; owners.delete(pid);
    if (o.key === 'stick') { knob = [0, 0]; aim(-1); return; }
    // a very quick tap still has to be seen by the next game step
    const up = () => { if (![...owners.values()].some(v => v.key === o.key)) Input.src.touch.delete(o.cmd); }, wait = 40 - (performance.now() - o.t);
    if (wait > 0) setTimeout(up, wait); else up();
    stickKey = ''; o.b.key = '';
  }
  function drop() { for (const id of [...owners.keys()]) release(id); }
  function take(e, key, extra) {
    e.preventDefault(); Sfx.unlock(); Input.use('touch');
    for (const [id, o] of owners) if (o.key === key) release(id);   // the newest finger takes over, so nothing stays held
    try { e.target.setPointerCapture(e.pointerId); } catch (x) { }
    owners.set(e.pointerId, Object.assign({ key, t: performance.now() }, extra));
  }
  zone.addEventListener('pointerdown', e => {
    take(e, 'stick'); R = u * .75;
    if (move() === 'float') { cx = e.clientX; cy = e.clientY; } else [cx, cy] = home;
    sector = -1; steer(e.clientX, e.clientY);
  });
  zone.addEventListener('pointermove', e => { const o = owners.get(e.pointerId); if (o && o.key === 'stick') { e.preventDefault(); steer(e.clientX, e.clientY); } });
  for (const b of B) b.c.addEventListener('pointerdown', e => { take(e, b.id, { cmd: b.cmd, b }); Input.src.touch.add(b.cmd); b.key = ''; buzz(); });
  for (const e of [zone, ...B.map(b => b.c)]) for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, ev => release(ev.pointerId));
  addEventListener('blur', drop); addEventListener('pagehide', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });

  // ---------- layout ----------
  function place() {
    const was = on; on = wanted();
    document.body.classList.toggle('modern', on); root.style.display = on ? 'block' : 'none';
    if (!on) { if (was) drop(); return false; }
    W = (safe && safe.clientWidth) || innerWidth; H = (safe && safe.clientHeight) || innerHeight;
    Object.assign(root.style, { left: (safe ? safe.offsetLeft : 0) + 'px', top: (safe ? safe.offsetTop : 0) + 'px', width: W + 'px', height: H + 'px' });
    u = clamp(Math.min(H * .19, W * .1), 48, 110) * bsize();
    if (u * 3.3 > H * .86) u = H * .86 / 3.3;   // the highest button stays on the screen
    for (const b of B) {
      const d = Math.round(u * b.d * 1.12), far = b.x * u, mine = b.left ? lefty() : !lefty();   // on the right-hand side of the screen?
      const x = mine ? W - far : far, y = b.top !== undefined ? b.top * u : H - b.y * u;
      Object.assign(b.c.style, { left: Math.round(x - d / 2) + 'px', top: Math.round(y - d / 2) + 'px', width: d + 'px', height: d + 'px' });
      b.c.width = b.c.height = Math.min(200, Math.round(d * 1.5)); b.key = '';
    }
    const s = Math.round(u * 1.5), ix = lefty() ? W - u * 1.25 : u * 1.25, iy = H - u * 1.25;
    home = [(safe ? safe.offsetLeft : 0) + ix, (safe ? safe.offsetTop : 0) + iy];
    Object.assign(stick.style, { width: s * 1.4 + 'px', height: s * 1.4 + 'px' }); stick.width = stick.height = Math.round(s * 1.4); stickKey = '';
    zoneFor(U.screen);
    draw();
    return true;
  }
  // in a match the whole lower corner steers; in the menus only the stick itself, so what lies behind stays tappable
  let zoned = '';
  function zoneFor(screen) {
    const game = screen === 'game', s = u * 1.8, w = game ? W * .42 : s, h = game ? H * .66 : s;
    Object.assign(zone.style, { pointerEvents: 'auto', width: w + 'px', height: h + 'px', left: (lefty() ? W - w : 0) + 'px', top: H - h + 'px' }); zoned = game ? 'game' : 'menu';
  }

  // ---------- drawing ----------
  const disc = (g, cx_, cy_, r, col, k) => { g.fillStyle = col; for (let y = -r; y < r; y += k) { const half = Math.round(Math.sqrt(Math.max(0, r * r - (y + k / 2) * (y + k / 2))) / k) * k; if (half) g.fillRect(cx_ - half, cy_ + y, half * 2, k); } };
  const ring = (g, n, r, col, k, from, to) => { g.fillStyle = col; const N = 44; for (let i = Math.floor(from * N); i < Math.ceil(to * N); i++) { const a = -Math.PI / 2 + i / N * Math.PI * 2; g.fillRect(Math.round(n + Math.cos(a) * r - k / 2), Math.round(n + Math.sin(a) * r - k / 2), k, k); } };
  function glyph(g, id, n, k, col, w) {
    g.fillStyle = col; const r = (x, y, ww, h) => g.fillRect(Math.round(n + x * k), Math.round(n + y * k), Math.ceil(ww * k), Math.ceil(h * k));
    if (id === 'pause') { r(-3, -3, 2, 6); r(1, -3, 2, 6); }
    else if (id === 'zoom') { r(-3, -3, 4, 1); r(-3, -3, 1, 4); r(-3, 0, 4, 1); r(0, -3, 1, 4); r(0, 0, 4, 1); r(1, 1, 2, 2); }
    else if (id === 'hero') { r(-2, -3, 4, 3); r(-3, 1, 6, 3); }
    else if (id === 'order') { r(-3, -3, 1, 7); r(-2, -3, 5, 3); }
    else { const t = id === 'main' ? 'A' : 'B', c = textCanvas(t, col, Math.max(2, Math.floor(w / 18))); g.drawImage(c, Math.round(n - c.width / 2 + 1), Math.round(n - c.height / 2)); }
  }
  const pal = () => G && /game|pause|results|versus/.test(U.screen) ? G.pal : WORLDS[U.world].pal;
  function shown(b, p, menu) {
    if (menu) return b.id === 'main' || b.id === 'defend';
    if (b.id === 'hero') return !!(G.coop || G.lab);
    if (b.id === 'order') return !!(p && ((G.stage && G.coop) || (G.teams && G.teams[p.team] && G.teams[p.team].order !== undefined)));
    if (b.id === 'alt') return !!p && p.weapons.length > 1 && !p.aw;
    return true;
  }
  let stickKey = '';
  function draw() {
    if (!on) return;
    const game = U.screen === 'game' && !!G, p = game ? G.players[G.me || 0] : null, P = pal(), S = p && window.Skin ? Skin.sockets(P, p) : null, a = opacity(), dyn = DISP.glow !== 0;
    if (zoned !== (U.screen === 'game' ? 'game' : 'menu')) { if (owners.size) drop(); zoneFor(U.screen); }
    for (const b of B) {
      const vis = shown(b, p, !game), held = [...owners.values()].some(v => v.key === b.id), s = S && S[b.id];
      b.c.style.display = vis ? 'block' : 'none'; if (!vis) continue;
      // fully enhanced: the weapon buttons wear a second ring, which flashes white once the greatest blow is gathered
      const mx = !!(p && (b.id === 'main' || b.id === 'alt') && Maximum.can(p)), lit = mx && p.charge >= Maximum.need(p) && (p.wi > 0) === (b.id === 'alt') ? 1 + Math.floor(G.time * 12) % 2 : 0;
      const q = s && s.q || 0, key = [mx, lit, P.join(), held, b.c.width, s ? [s.sig, s.level, s.dim, q, b.id === 'alt' ? p.uses : ''].join() : 'x'].join();
      b.c.style.opacity = String(held && dyn ? Math.min(1, a + .45) : s && s.dim ? a * .7 : a); b.c.style.transform = held ? 'scale(.92)' : ''; b.c.style.pointerEvents = 'auto';
      if (key === b.key) continue; b.key = key;
      const g = b.c.getContext('2d'), w = b.c.width, n = w / 2, k = Math.max(2, Math.round(w / 32)); g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, w);
      const r = w / 2 - k * 2;
      disc(g, n, n, r + k, P[0], k); g.globalAlpha = held ? .75 : .45; disc(g, n, n, r, P[1], k); g.globalAlpha = 1;
      ring(g, n, r, P[2], k + (held ? 2 : 0), 0, 1);
      if (s && s.icon) { const z = Math.round(r * 1.25); g.globalAlpha = s.dim ? .4 : 1; s.icon(g, [n - z / 2, n - z / 2, z, z]); g.globalAlpha = 1; } else glyph(g, b.id, n, Math.max(2, Math.round(w / 16)), P[2], w);
      // mana or guard left round the lower rim; a charging blow lights the whole rim
      if (s && s.level !== undefined) ring(g, n, r - k * 2, P[2], k, 0, s.level);
      if (q) ring(g, n, r + k, '#FFFFFF', k + 1, 0, q);
      if (mx) ring(g, n, r - k * 3, lit === 2 ? '#FFFFFF' : P[2], lit ? k + 2 : k, 0, 1);
      if (b.id === 'alt' && p && p.uses !== undefined) { const t = String(p.uses), c = textCanvas(t, P[2], k); g.fillStyle = P[0]; g.fillRect(n - c.width / 2 - 2, w - c.height - k * 3, c.width + 4, c.height + 2); g.drawImage(c, Math.round(n - c.width / 2), w - c.height - k * 3 + 1); }
    }
    // the stick: where the thumb is, or waiting at home
    const holding = [...owners.values()].some(v => v.key === 'stick'), key = [P.join(), holding, knob.map(Math.round).join(), sector, move(), stick.width].join();
    const at = holding && move() === 'float' ? [cx, cy] : home, half = stick.width / 2;
    stick.style.left = (at[0] - (safe ? safe.offsetLeft : 0) - half) + 'px'; stick.style.top = (at[1] - (safe ? safe.offsetTop : 0) - half) + 'px';
    stick.style.opacity = String(holding && dyn ? Math.min(1, a + .35) : a);
    if (key === stickKey) return; stickKey = key;
    const g = stick.getContext('2d'), w = stick.width, n = w / 2, k = Math.max(2, Math.round(w / 48)), r = w / 2 / 1.4 * 1.0; g.clearRect(0, 0, w, w);
    if (move() === 'dpad') {
      const t = Math.round(r * .36);
      for (const [dx, dy, way] of [[0, -1, 6], [1, 0, 0], [0, 1, 2], [-1, 0, 4]]) {
        const lit = sector >= 0 && (sector === way || (sector + 1) % 8 === way || (sector + 7) % 8 === way), x = n + dx * r * .62, y = n + dy * r * .62;
        g.fillStyle = P[0]; g.fillRect(x - t - k, y - t - k, 2 * t + 2 * k, 2 * t + 2 * k); g.fillStyle = lit ? P[2] : P[1]; g.fillRect(x - t, y - t, 2 * t, 2 * t);
        g.fillStyle = lit ? P[0] : P[2]; for (let i = 0; i < 4; i++) g.fillRect(x + dx * (t * .4 - i * k) - (dy ? i * k : 0), y + dy * (t * .4 - i * k) - (dx ? i * k : 0), dy ? i * 2 * k + k : k, dx ? i * 2 * k + k : k);
      }
    } else {
      g.globalAlpha = .35; disc(g, n, n, r, P[1], k); g.globalAlpha = 1; ring(g, n, r, P[2], k, 0, 1);
      const scale = R ? r * .62 / R : 0, kx = n + knob[0] * scale, ky = n + knob[1] * scale;
      disc(g, Math.round(kx), Math.round(ky), r * .42 + k, P[0], k); disc(g, Math.round(kx), Math.round(ky), r * .42, P[1], k); ring2(g, Math.round(kx), Math.round(ky), r * .3, P[2], k);
    }
  }
  const ring2 = (g, x, y, r, col, k) => { g.fillStyle = col; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * r - k / 2), Math.round(y + Math.sin(a) * r - k / 2), k, k); } };
  setInterval(() => { try { if (on !== wanted()) { if (typeof fit === 'function') fit(); } else draw(); } catch (e) { console.warn('modern', e.message); } }, 50);
  addEventListener('resize', () => { if (on) { drop(); place(); } });

  // a fresh install on a touch screen starts with these; anybody who has played before keeps their own battle screen
  try { if (FIRST_RUN && matchMedia('(pointer: coarse)').matches) DISP.skin = 'modern'; } catch (e) { }
  return { place, drop, draw, wayOf, MOVE, get on() { return on; }, layout: () => ({ u, W, H, buttons: B }) };
})();
window.Modern = Modern;
fit();
