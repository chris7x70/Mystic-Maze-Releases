'use strict';
// ===== Universal battle screen: one full-screen frame with the maze in its window, the same five sockets for every warrior =====
const Skin = (function () {
  const touch = document.getElementById('touch'), safe = document.getElementById('safe');
  const el = (tag, css, parent) => { const e = document.createElement(tag); e.style.cssText = css; parent.appendChild(e); return e; };
  const root = el('div', 'position:fixed;left:0;top:0;width:0;height:0;display:none;z-index:2', document.body);
  const layer = () => el('canvas', 'position:absolute;pointer-events:none;background:none', root);
  const frame = layer(), lowC = layer(), leftC = layer(), rightC = layer(), highC = layer();
  lowC.style.imageRendering = highC.style.imageRendering = 'auto';
  const pads = [0, 1, 2].map(() => el('div', 'position:absolute;touch-action:none', root));   // left panel, right panel, and the stick's spill into the maze
  const base = el('div', 'position:absolute;display:none;pointer-events:none;width:130px;height:130px;margin:-65px 0 0 -65px;box-sizing:border-box;border-radius:50%;border:4px solid var(--c2);background:radial-gradient(circle,rgba(0,0,0,.2) 40%,rgba(0,0,0,.65));box-shadow:0 0 22px var(--c1),inset 0 0 18px var(--c0)', root);
  const knob = el('div', 'position:absolute;width:60px;height:60px;margin:-30px 0 0 -30px;box-sizing:border-box;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--c2),var(--c1) 55%,var(--c0));border:3px solid var(--c2);box-shadow:0 0 16px var(--c2)', base);
  const pics = {}; for (const n in SKIN_ART) { pics[n] = new Image(); pics[n].src = SKIN_ART[n].png; }
  // socket -> game command
  const CMD = { main: 'attack', special: 'swap', defend: 'block', alt: 'alt', use: 'interact', pause: 'start', zoom: 'select', hero: 'nextw' };
  let on = false, name = 'iPhone14', L = SKIN_ART.iPhone14, view = { s: 1, x: 0, y: 0 }, inset = 0;
  const owners = new Map();   // pointer id -> socket
  let sector = -1, frameKey = '', leftKey = '', rightKey = '';

  const wanted = () => {
    const a = innerWidth / innerHeight;
    return document.body.classList.contains('touch') && !(window.TouchNav && TouchNav.menu()) && DISP.skin !== 'classic' && (DISP.skin !== 'modern' || typeof LAN !== 'undefined' && LAN.pad) && DISP.hand !== 'left' && (a >= 1.45 && a <= 2.7 || squarish());
  };
  // an iPad is nearly square: it gets a frame of its own, with the HUD above and below the maze
  const squarish = () => { const a = innerWidth / innerHeight; return a > 1.15 && a < 1.57 && innerHeight >= 600; };
  // called by fit(): returns true when this screen is laid out, with the game canvas sitting in the frame's window
  function place() {
    const was = on; on = wanted();
    document.body.classList.toggle('skin', on); root.style.display = on ? 'block' : 'none';
    if (!on) { if (was) { drop(); cv.style.position = cv.style.left = cv.style.top = ''; } return false; }
    const a = innerWidth / innerHeight;
    name = squarish() ? 'iPad' : Object.keys(SKIN_ART).filter(n => n !== 'iPad').reduce((b, n) => Math.abs(Math.log(a / (SKIN_ART[n].screen[0] / SKIN_ART[n].screen[1]))) < Math.abs(Math.log(a / (SKIN_ART[b].screen[0] / SKIN_ART[b].screen[1]))) ? n : b);
    L = SKIN_ART[name];
    // the tablet keeps clear of the clock and battery line along the top
    const tab = name === 'iPad' && safe && safe.clientWidth, aw = tab ? safe.clientWidth : innerWidth, ah = tab ? safe.clientHeight : innerHeight;
    const [W, H] = L.screen, s = Math.min(aw / W, ah / H);
    view = { s, x: Math.round((aw - W * s) / 2) + (tab ? safe.offsetLeft : 0), y: Math.round((ah - H * s) / 2) + (tab ? safe.offsetTop : 0) };
    const css = (e, x, y, w, h) => { e.style.left = view.x + x * s + 'px'; e.style.top = view.y + y * s + 'px'; e.style.width = w * s + 'px'; e.style.height = h * s + 'px'; };
    const [wx, wy, ww, wh] = L.window;
    css(frame, 0, 0, W, H); for (const c of [lowC, highC]) { css(c, 0, 0, W, H); const cw = Math.round(W / 2), ch = Math.round(H / 2); if (c.width !== cw) { c.width = cw; c.height = ch; } } css(leftC, 0, 0, wx, H); css(rightC, wx + ww, 0, W - wx - ww, H);
    css(pads[0], 0, 0, wx, H); css(pads[1], wx + ww, 0, W - wx - ww, H);
    // the phones fill their window; on the tablet the picture keeps its own shape inside it (menus are wider than the match screen)
    const k = name === 'iPad' ? Math.min(ww / cv.width, wh / cv.height) : 0, pw = k ? cv.width * k : ww, ph = k ? cv.height * k : wh;
    Object.assign(cv.style, { position: 'fixed', margin: '0', left: view.x + (wx + (ww - pw) / 2) * s + 'px', top: view.y + (wy + (wh - ph) / 2) * s + 'px', width: pw * s + 'px', height: ph * s + 'px' });
    // a thumb that lands just inside the maze, low on the left, still gets the stick
    const low = L.portrait[1] + L.portrait[3];
    css(pads[2], wx, low, 70 / s, H - low);
    // how far the notch or rounded edge reaches in from the right, in artwork pixels
    const sr = safe && safe.clientWidth ? innerWidth - safe.offsetLeft - safe.clientWidth : 0;
    inset = Math.max(0, Math.round((sr - view.x) / s));
    frameKey = leftKey = rightKey = '';
    return true;
  }

  // ---------- touch ----------
  const inRect = (r, x, y) => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];
  const inPoly = (p, x, y) => p.every(([a, b], j) => { const [c, d] = p[(j + 1) % p.length]; return (c - a) * (y - b) - (d - b) * (x - a) >= -1e-6; });
  function hit(x, y) {
    if (inRect(L.panel, x, y)) for (const id of L.priority) if (inPoly(L.zones[id].touch, x, y)) return id;
    if (x >= L.window[0]) return null;
    for (const id of ['pause', 'zoom', 'full']) if (inRect(L.left[id], x, y)) return id;
    if (G && (G.lab || G.coop) && inRect(L.portrait, x, y)) return 'hero';
    return y > L.portrait[1] + L.portrait[3] ? 'stick' : null;   // the whole lower left steers
  }
  const at = e => [(e.clientX - view.x) / view.s, (e.clientY - view.y) / view.s];
  const digital = list => ['right', 'down', 'left', 'up'].forEach(d => list.includes(d) ? Input.src.touch.add(d) : Input.src.touch.delete(d));
  // the stick centres where the thumb lands and is dragged along by it, so turning back is instant; it may sit over the maze
  const R = 46, ON = 14, OFF = 9;   // screen points
  let cx = 0, cy = 0;
  const float = (kx, ky) => {
    base.style.display = 'block'; base.style.left = cx + 'px'; base.style.top = cy + 'px';
    knob.style.left = 62 + kx + 'px'; knob.style.top = 62 + ky + 'px';
  };
  function aim(x, y) {
    window.__joy(x, y);
    digital([x > .5 && 'right', x < -.5 && 'left', y > .5 && 'down', y < -.5 && 'up'].filter(Boolean));
  }
  function steer(e) {
    let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy);
    if (m > R) { cx += dx * (1 - R / m); cy += dy * (1 - R / m); dx *= R / m; dy *= R / m; }
    float(dx, dy);
    if (m < (sector < 0 ? ON : OFF)) { if (sector >= 0) { sector = -1; aim(0, 0); } return; }
    const ways = U.screen === 'game' && G ? 1 : 2, turn = Math.atan2(dy, dx) / (Math.PI / 4);   // menus take four directions only
    let o = (Math.round(turn / ways) * ways + 8) % 8;
    if (sector >= 0 && sector % ways === 0 && Math.abs(((turn - sector + 12) % 8) - 4) < .5 * ways + .2) o = sector;
    if (o === sector) return;
    sector = o; const x = Math.round(Math.cos(o * Math.PI / 4)), y = Math.round(Math.sin(o * Math.PI / 4)), n = Math.hypot(x, y);
    aim(x / n, y / n);
  }
  const pulse = cmd => { Input.src.touch.add(cmd); setTimeout(() => Input.src.touch.delete(cmd), 70); };
  function release(pid, ev) {
    const o = owners.get(pid); if (!o) return;
    owners.delete(pid);
    if (o.key === 'stick') { sector = -1; base.style.display = 'none'; aim(0, 0); return; }
    rightKey = leftKey = '';
    if (o.key === 'hero') {
      // swipe left or right: previous or next warrior. swipe up or down: previous or next battle order
      if (ev && ev.type === 'pointercancel') return;
      const ex = ev && ev.type === 'pointerup' ? ev.clientX : o.lx === undefined ? o.sx : o.lx, ey = ev && ev.type === 'pointerup' ? ev.clientY : o.ly === undefined ? o.sy : o.ly;
      const dx = ex - o.sx, dy = ey - o.sy, min = Math.max(24, innerHeight * .05);
      if (Math.abs(dx) >= min && Math.abs(dx) > Math.abs(dy)) pulse(dx > 0 ? 'nextw' : 'prevw');
      else if (Math.abs(dy) >= min) pulse(dy < 0 ? 'orup' : 'ordn');
      return;
    }
    const cmd = CMD[o.key]; if (!cmd) return;
    // a very quick tap still has to be seen by the next game step
    const wait = 40 - (performance.now() - o.t), up = () => { if (![...owners.values()].some(v => v.key === o.key)) Input.src.touch.delete(cmd); };
    if (wait > 0) setTimeout(up, wait); else up();
  }
  function drop() { for (const id of [...owners.keys()]) release(id); }
  pads.forEach((pad, side) => {
    pad.addEventListener('pointerdown', e => {
      e.preventDefault(); Sfx.unlock();
      const key = side === 2 ? 'stick' : hit(...at(e)); if (!key) return;
      if (key === 'full') { toggleFS(); taps.push({ id: 'full', x: 0, y: 0, t: performance.now() }); return; }
      for (const [id, o] of owners) if (o.key === key) owners.delete(id);   // the newest finger takes over, so nothing stays stuck
      try { pad.setPointerCapture(e.pointerId); } catch (x) { }
      owners.set(e.pointerId, { key, pad, t: performance.now(), sx: e.clientX, sy: e.clientY }); rightKey = leftKey = '';
      if (key !== 'stick' && key !== 'hero') { const [tx_, ty_] = at(e); taps.push({ id: key, x: tx_, y: ty_, t: performance.now() }); if (SK[key]) SK[key].tp = 1; burst(tx_, ty_, key in SK && L.zones[key] ? 12 : 6); }
      if (key === 'stick') { sector = -1; cx = e.clientX; cy = e.clientY; steer(e); } else if (key !== 'hero') Input.src.touch.add(CMD[key]);   // the portrait answers to swipes only, never to a stray tap
    });
    pad.addEventListener('pointermove', e => { const o = owners.get(e.pointerId); if (o && o.key === 'stick') { e.preventDefault(); steer(e); } else if (o) { o.lx = e.clientX; o.ly = e.clientY; } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => release(e.pointerId, e));
  });
  // phones sometimes never report a finger lifting: trust the list of fingers still down
  const sync = e => { const t = [...e.touches].map(x => x.target); for (const [id, o] of [...owners]) if (!t.includes(o.pad)) release(id); };
  for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, e => { if (on) sync(e); }, { capture: true, passive: true });
  addEventListener('blur', drop); addEventListener('pagehide', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });

  // ---------- drawing ----------
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const flood = document.createElement('canvas');
  function paintFrame(pal) {
    const img = pics[name], key = name + pal.join();
    if (key === frameKey || !img.complete || !img.width) return;
    frame.width = img.width; frame.height = img.height;
    const g = frame.getContext('2d'); g.drawImage(img, 0, 0);
    // the art stores a tone number (0-7) in the red channel; the same wall, stone and gold tones as the menus come from the world's palette
    const d = g.getImageData(0, 0, img.width, img.height), a = d.data, [pd, pm, pl] = pal, tone = [pd, mix(pd, pm, .05), mix(pd, pm, .14), mix(pd, pm, .28), mix(pd, pm, .5), mix(pm, pd, .18), mix(pm, pl, .6), pl].map(rgb);
    const wall = new Uint8Array(a.length >> 2);
    for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const t = Math.min(7, Math.round(a[i] / 30)); wall[i >> 2] = t === 1 ? 1 : 0; const c = tone[t]; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; }
    g.putImageData(d, 0, 0); frameKey = key;
    const mid = rgb(mix(pm, pd, .18));
    for (let i = 0; i < a.length; i += 4) { const dark = wall[i >> 2]; a[i] = mid[0]; a[i + 1] = mid[1]; a[i + 2] = mid[2]; a[i + 3] = dark ? 255 : 0; }
    flood.width = img.width; flood.height = img.height; flood.getContext('2d').putImageData(d, 0, 0);
  }
  // text in the game's own pixel font, as large as the box allows, on one or two lines
  function write(g, str, cx, cy, w, h, col, max, floor, shade) {
    if (!str || w <= 0) return;
    const words = str.split(' '), options = [[str]];
    for (let i = 1; i < words.length; i++) options.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
    let best = [str], k = 0;
    for (const lines of options) {
      const s = Math.min(max || 6, Math.floor(w / Math.max(...lines.map(t => textW(t, 1)))), Math.floor(h / (lines.length * 9)));
      if (s > k) { k = s; best = lines; }
    }
    k = Math.max(1, k);
    if (floor) cy = Math.max(cy, floor + best.length * 9 * k / 2);   // a two-line name grows downward, clear of the meter
    best.forEach((t, i) => { const c = textCanvas(t, col, k); if (shade) g.drawImage(textCanvas(t, shade, k), Math.round(cx - c.width / 2) + k, Math.round(cy - best.length * 9 * k / 2 + i * 9 * k + k) + k); g.drawImage(c, Math.round(cx - c.width / 2), Math.round(cy - best.length * 9 * k / 2 + i * 9 * k + k)); });
  }
  function sprite(g, spr, x, y, w, h) { const k = Math.floor(Math.min(w, h) / 16); g.drawImage(spr, Math.round(x + (w - 16 * k) / 2), Math.round(y + (h - 16 * k) / 2), 16 * k, 16 * k); }
  function art(g, rows, x, y, w, h, pal) { const k = Math.floor(Math.min(w, h) / 16), ox = Math.round(x + (w - 16 * k) / 2), oy = Math.round(y + (h - 16 * k) / 2); rows.forEach((line, j) => [...line].forEach((v, i) => { if (v !== '.') { g.fillStyle = pal[+v]; g.fillRect(ox + i * k, oy + j * k, k, k); } })); }
  const BURST = ['.......22.......', '..2....22....2..', '..22........22..', '...2..2222..2...', '.....211112.....', '....21122112....', '...2112222112...', '22.2122222212.22', '22.2122222212.22', '...2112222112...', '....21122112....', '.....211112.....', '...2..2222..2...', '..22........22..', '..2....22....2..', '.......22.......'];
  const GUARD = ['................', '..222222222222..', '..211111111112..', '..211111111112..', '..211112211112..', '..211112211112..', '..211222222112..', '..211112211112..', '..211112211112..', '...2111221112...', '...2111111112...', '....21111112....', '.....211112.....', '......2112......', '.......22.......', '................'];
  function magicIcon(g, a, r, pal) {
    if (a.g === 'burst') return art(g, BURST, ...r, pal);
    const spr = a.g === 'summon' ? Spr.get('m_skeleton', pal, { f: 0 })
      : a.g === 'proj' && a.kind === 'arrow' ? Spr.get('arrows', pal)
        : Spr.get('wicon', pal, { w: a.g === 'mines' ? 'flask' : a.g === 'beam' ? 'lightning' : a.g === 'dash' ? 'dagger' : a.kind === 'skull' ? 'bone' : a.kind === 'ice' ? 'ice' : 'orb' });
    sprite(g, spr, ...r);
  }
  // where a socket has room for its name at this height, keeping clear of the frame lines and the notch
  function nameBox(z, cy) {
    const span = y => { const xs = []; z.touch.forEach(([a, b], j) => { const [c, d] = z.touch[(j + 1) % z.touch.length]; if (b !== d && y >= Math.min(b, d) && y <= Math.max(b, d)) xs.push(a + (c - a) * (y - b) / (d - b)); }); return [Math.min(...xs), Math.max(...xs)]; };
    // both lines of a two-line name have to fit, so take the narrower of the socket above and below the middle
    const a = span(cy - 32), b = span(cy + 32);
    const k = name === 'iPad' ? .25 : 1;   // the tablet's sockets are narrower, so names may run closer to the seams
    const l = Math.max(a[0], b[0]) + 30 * k, r = Math.min(a[1] - 24 * k, b[1] - 24 * k, L.screen[0] - Math.max(Math.min(inset, 96), 40 * k));
    return [(l + r) / 2, cy, r - l];
  }
  function socket(g, id, o, pal) {
    const z = L.zones[id], P = z.touch, ys = P.map(p => p[1]), top = Math.min(...ys), bot = Math.max(...ys);
    const path = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    g.save(); path(); g.clip();
    // charging floods the socket from the bottom; pressing tints it
    if (false && o.q > 0 && flood.width) { const y = Math.round(bot - (bot - top) * o.q); g.drawImage(flood, 0, y, flood.width, bot - y, 0, y, flood.width, bot - y); }
    if (false) { g.globalAlpha = .3; g.fillStyle = pal[2]; path(); g.fill(); g.globalAlpha = 1; }
    if (o.dim) { g.strokeStyle = rgba(pal[0], .4); g.lineWidth = 9; const xs = P.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs); g.beginPath(); for (let k = -(bot - top); k < x1 - x0; k += 30) { g.moveTo(x0 + k, bot); g.lineTo(x0 + k + (bot - top), top); } g.stroke(); }
    g.restore();
    const [ix, iy, iw, ih] = z.icon;
    medallion(g, ix - 12, iy - 12, iw + 24, ih + 24, pal);
    g.globalAlpha = o.dim ? .4 : 1; if (o.icon) o.icon(g, [ix, iy, iw, ih]); g.globalAlpha = 1;
    if (o.level !== undefined) meter(g, ix - 12, iy - 48, iw + 24, o.level, pal, o.dim);
    const [cx, cy, w] = nameBox(z, id === 'special' ? iy + ih + 40 : z.label[1] + z.label[3] / 2);
    write(g, o.text, cx, cy, w, 92, pal[2], 6, id === 'special' ? iy + ih + 6 : 0, pal[0]);
  }
  // a stepped plate in the same pixel steps as the menus
  function steps(g, x, y, w, h, col, u = 6) { g.fillStyle = col; g.fillRect(x + u, y, w - 2 * u, h); g.fillRect(x, y + u, w, h - 2 * u); g.fillRect(x + u / 2, y + u / 2, w - u, h - u); }
  function medallion(g, x, y, w, h, pal) {
    steps(g, x - 6, y - 6, w + 12, h + 12, pal[0]); steps(g, x, y, w, h, mix(pal[1], pal[2], .6)); steps(g, x + 6, y + 6, w - 12, h - 12, mix(pal[0], pal[1], .14));
    g.fillStyle = pal[0]; g.fillRect(x + 12, y + 6, w - 24, 6); g.fillRect(x + 6, y + 12, 6, h - 24);                     // shadow cast by the rim
    g.fillStyle = mix(pal[0], pal[1], .3); g.fillRect(x + 12, y + h - 12, w - 24, 6); g.fillRect(x + w - 12, y + 12, 6, h - 24);   // light caught on the far edge
    g.fillStyle = pal[2]; for (const [px, py] of [[x + 3, y + 3], [x + w - 9, y + 3], [x + 3, y + h - 9], [x + w - 9, y + h - 9]]) g.fillRect(px, py, 6, 6);   // corner studs
  }
  // sixteen gems that fill from the left
  function meter(g, x, y, w, level, pal, dim) {
    steps(g, x, y, w, 30, mix(pal[1], pal[2], .6), 6); steps(g, x + 3, y + 3, w - 6, 24, pal[0], 3);
    const n = 16, gap = 2, sw = (w - 14 - gap * (n - 1)) / n, lit = level * n;
    for (let i = 0; i < n; i++) {
      const on = i + 1 <= lit + .001, part = !on && i < lit, sx = Math.round(x + 7 + i * (sw + gap));
      g.fillStyle = on ? (dim ? mix(pal[1], pal[0], .4) : i / n > .6 ? pal[2] : mix(pal[1], pal[2], .5)) : part ? pal[1] : mix(pal[0], pal[1], .22);
      g.fillRect(sx, y + 7, Math.max(2, Math.round(sw)), 16);
      if (on && !dim) { g.fillStyle = pal[2]; g.fillRect(sx, y + 7, Math.max(2, Math.round(sw)), 4); }
    }
  }
  const wicon = (pal, w) => (g, r) => sprite(g, Spr.get('wicon', pal, { w }), ...r);
  // the weapon in use wears its five steps of power along its upper edge
  const armed = (pal, w, rank) => (g, r) => { wicon(pal, w)(g, r); const u = Math.max(4, Math.floor(r[2] / 28)), x0 = r[0] + (r[2] - u * 23) / 2, y = r[1] + 2; for (let k = 0; k < 5; k++) { g.fillStyle = pal[0]; g.fillRect(x0 + k * u * 5 - 3 + u * -.5, y - 3, u * 4 + 6, u * 2 + 6); g.fillStyle = k < rank ? pal[2] : pal[1]; g.fillRect(x0 + k * u * 5 - u * .5, k < rank ? y : y + u, u * 4, k < rank ? u * 2 : u); } };
  function sockets(pal, p) {
    if (!p) return { main: { text: 'SELECT' }, defend: { text: 'BACK' } };
    const near = G.W.chests.some(c => c.state === 0 && Math.hypot(c.x * TS + 8 - p.x, c.y * TS + 8 - p.y) < 18);
    const door = !near && G.W.spawners.some(s => !s.sealed && s.x === tx(p) + DX[p.dir] && s.y === ty(p) + DY[p.dir]);
    const other = p.weapons.length > 1 && !p.aw ? p.weapons[1] : null, hand = p.wi > 0 && other ? 'alt' : 'attack';
    const part = (v, b) => p[v] > .12 ? Math.round(Math.min(1, p[v] / chargeTime(p, b)) * 8) / 8 : 0, q = part('charge', 'attack'), sq = part('sCharge', 'spec');
    const magic = abilityFor(p, p.sCharge > .12 ? 'cmagic' : 'magic'), broken = p.shieldBreak > 0, def = defOf(p), wait = G.runes && p.gCd > 0;
    const move = p.aw ? abilityFor(p, hand === 'attack' && p.charge > .12 ? 'charged' : 'normal') : kitOf(p)[hand === 'attack' && p.charge > .12 ? 'charged' : 'normal'];
    const rank = powerOf(p), show = G.runes ? 1 : 0;
    const spent = p.aw && magic === kitOf(p).ult && p.aw.used;
    return {
      main: { sig: p.weapons[0] + (p.aw ? 'A' : ''), text: move.n, q: hand === 'attack' ? q : 0, pw: rank * show, icon: show && hand === 'attack' ? armed(pal, p.weapons[0], rank) : wicon(pal, p.weapons[0]) },
      special: { sig: (p.aw ? 'A' : 'N') + p.cls, text: spent ? 'ULTIMATE USED' : magic.n, q: sq, level: Math.round(p.mana / CFG.mana * 20) / 20, dim: spent || !!(magic.mp && p.mana < magic.mp), icon: (g, r) => magicIcon(g, magic, r, pal) },
      defend: { sig: def.n, text: broken ? 'BROKEN' : def.n, wait, level: broken || wait ? 0 : Math.round(p.shieldE / p.shieldMax * 20) / 20, dim: broken || wait, icon: (g, r) => def.t === 'evade' || ['wind', 'quick', 'smoke', 'keg'].includes(def.k) ? sprite(g, Spr.get('boots', pal), ...r) : art(g, GUARD, ...r, pal) },
      alt: { sig: other || 'none', text: other ? WEAPONS[other].name + ' ' + p.uses : 'EMPTY', q: hand === 'alt' ? q : 0, pw: hand === 'alt' ? 1 + rank * show : 0, icon: other ? (show && hand === 'alt' ? armed(pal, other, rank) : wicon(pal, other)) : null, w: other },
      use: typeof MysticArms !== 'undefined' && MysticArms.near(p) ? { text: 'TAKE', icon: (g, r) => sprite(g, MysticArms.sprite(MysticArms.near(p)), ...r) } : G.hunt && Hunter.chip(p) ? { text: Hunter.chip(p).text, dim: !Hunter.chip(p).ok, icon: (g, r) => sprite(g, Spr.get('mcrystal', pal), ...r) } : G.jail && Jail.chip(p) ? { text: 'UNLOCK', dim: !Jail.chip(p).ok, icon: (g, r) => sprite(g, Spr.get('key', pal, { k: 'jail' }), ...r) } : G.brk && Breakout.chip(p) ? { text: 'UNLOCK', dim: !Breakout.chip(p).ok, icon: (g, r) => sprite(g, Spr.get('key', pal, { k: 'jail' }), ...r) } : Vaults.chip(p) ? { text: Vaults.chip(p).text, dim: !Vaults.chip(p).ok, icon: (g, r) => sprite(g, Vaults.chip(p).text === 'OPEN' ? Spr.get('chest', pal, { s: 0 }) : Spr.get('key', pal, { k: 'vault' }), ...r) } : { text: near ? 'OPEN' : door ? 'SEAL' : G.seals && G.seals.act === 2 && Seals.near(p) >= 0 ? 'TURN KEY' : 'USE', dim: !near && !door && !(G.seals && p.key === 'mystic' && Seals.near(p) >= 0), icon: (g, r) => sprite(g, door ? Spr.get('sealmark', pal) : Spr.get('chest', pal, { s: 0 }), ...r) }
    };
  }
  function draw() {
    if (!on) return;
    const playing = U.screen === 'game' && !!G, p = playing ? G.players[G.me || 0] : null;
    const pal = G && /game|pause|results|versus/.test(U.screen) ? G.pal : WORLDS[U.world].pal;
    paintFrame(pal);
    const cls = p ? p.cls : U.screen === 'select' ? U.sel : -1, cos = p ? p.cos || 0 : U.cos || 0, held = k => [...owners.values()].some(v => v.key === k);
    const [wx, , ww, wh] = L.window, [W, H] = L.screen, lab = playing && !!G.lab, steering = held('stick');
    pal.forEach((c, i) => root.style.setProperty('--c' + i, c));
    pads[2].style.display = U.screen === 'game' ? 'block' : 'none';   // menus keep the maze area tappable
    // left: utility captions, portrait and stick
    const war = p && G.teams && !G.stage && G.teams[p.team] ? G.teams[p.team].order : undefined, ord = p && G.stage && G.coop ? ORDERS[G.order] : war !== undefined && name !== 'iPad' ? WARORDERS[war] : '';
    const lk = [name, pal.join(), cls, cos, !!p, lab, steering, ord, G && G.pcolors && p ? p.id : -1, held('pause'), held('zoom')].join();
    if (lk !== leftKey) {
      leftKey = lk; leftC.width = wx; leftC.height = H; const g = leftC.getContext('2d'); g.imageSmoothingEnabled = false;
      for (const id of p ? ['full', 'zoom', 'pause'] : ['full']) { const [x, y, w, h] = L.left[id]; write(g, (id === 'pause' ? 'menu' : id).toUpperCase(), x + w / 2, y + h / 2, w - 36, h - 36, pal[held(id) ? 0 : 2], 4); }
      if (cls >= 0) { const [x, y, w, h] = L.portrait; sprite(g, Spr.get('warrior', G && G.pcolors && p ? [pal[0], colOf(p), pal[2]] : pal, { cls, cos, dir: 2, frame: 0 }), x + 16, y + 16, w - 32, h - 32); if (lab || LAN.pad && G && G.coop) write(g, lab ? 'SWIPE: HERO' : 'SWIPE: SWITCH', x + w / 2, y + h - 30, w - 40, 30, pal[2], 3);
        if (ord) { g.fillStyle = pal[2]; orderPix(ord, x + 14, y + 14, 5, (a, b, c, d) => g.fillRect(a, b, c, d)); write(g, ord, x + w / 2, y + h - 26, w - 40, 28, pal[2], 3); } }
      const j = L.left.joystick, kx = j.center[0], ky = j.center[1], dot = (r, c) => { g.fillStyle = c; for (let y = -r; y < r; y += 6) { const half = Math.round(Math.sqrt(r * r - (y + 3) * (y + 3)) / 6) * 6; g.fillRect(kx - half, ky + y, half * 2, 6); } };
      if (!steering) { dot(j.knobRadius + 12, pal[0]); dot(j.knobRadius, mix(pal[1], pal[2], .6)); dot(j.knobRadius - 12, pal[1]); dot(j.knobRadius - 30, mix(pal[1], pal[2], .3)); g.fillStyle = pal[2]; g.fillRect(kx - 30, ky - 30, 12, 12); g.fillRect(kx - 18, ky - 36, 18, 6); }
    }
    // right: nameplate and the five sockets
    const s = sockets(pal, p);
    for (const k in s) { const sg = (s[k].sig === undefined ? 'x' : s[k].sig) + (p ? 'p' : 'm'); if (SK[k] && fsig[k] !== sg) { if (fsig[k] !== undefined) forge(k); fsig[k] = sg; } }
    const title = cls < 0 ? 'MYSTIC MAZE' : p && p.aw ? kitOf(p).form : CLASSES[cls].name;
    const rk = [name, pal.join(), title, inset, JSON.stringify(s, (k, v) => k === 'q' || k === 'held' ? undefined : v), p ? p.weapons.join() + (p.aw ? 1 : 0) : ''].join();
    if (rk !== rightKey) {
      rightKey = rk; rightC.width = W - wx - ww; rightC.height = H; const g = rightC.getContext('2d'); g.imageSmoothingEnabled = false; g.translate(-(wx + ww), 0);
      const [nx, ny, nw, nh] = L.nameplate; write(g, title, nx + nw / 2, ny + nh / 2, nw - 92, nh + 4, pal[2], 6);
      for (const k in s) socket(g, k, s[k], pal);
    }
  }
  // ---------- life: press light, smooth charging, sparks, forging in new gear ----------
  // Two see-through layers at half size: one under the icons (the charge fills here) and one over everything (light and sparks).
  const low = lowC.getContext('2d'), high = highC.getContext('2d');
  const rgba = (h, a) => { const [r, g, b] = rgb(h); return 'rgba(' + r + ',' + g + ',' + b + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; };
  const IDS = ['main', 'defend', 'special', 'alt', 'use'];
  const SK = {}; for (const k of [...IDS, 'full', 'zoom', 'pause']) SK[k] = { pr: 0, qs: 0, ready: 0, rp: 0, fg: 1, delay: 0, attn: 0, tp: 0 };
  const taps = [], parts = [], MAXP = 240, fsig = {}; let stickA = 0, lastT = 0, drawn = false, tmr = 0, lowOn = true, highOn = true;
  let rs = 987654321; const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const look = () => { const classic = DISP.look === 'classic'; return { gk: classic ? 0 : .5 + DISP.light, pk: classic ? 0 : .2 + DISP.part * 2.2, calm: !!DISP.flash }; };
  const curPal = () => G && /game|pause|results|versus/.test(U.screen) ? G.pal : WORLDS[U.world].pal;
  const center = id => { const [x, y, w, h] = L.zones[id].icon; return [x + w / 2, y + h / 2]; };
  function spawn(o) { if (parts.length >= MAXP) parts.shift(); parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, life: .5, s: 6, c: 2, drag: 0 }, o)); }
  function burst(x, y, n, o = {}) { n = Math.round(n * look().pk); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = rr(o.v0 || 180, o.v1 || 460); spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + (o.up || 0), g: o.g === undefined ? 700 : o.g, life: rr(.25, .55), s: rnd() < .35 ? 12 : 6, c: rnd() < .6 ? 2 : 1, drag: 1.2 }); } }
  function forge(k) { const s = SK[k], i = IDS.indexOf(k); s.fg = 0; s.delay = Math.max(0, i) * .07; s.forged = false; }
  function liveQ() {
    const p = U.screen === 'game' && G ? G.players[G.me || 0] : null, o = { main: 0, alt: 0, special: 0, dim: {}, attn: {} };
    if (!p) return o;
    const other = p.weapons.length > 1 && !p.aw ? p.weapons[1] : null, hand = p.wi > 0 && other ? 'alt' : 'attack';
    const part = (v, b) => p[v] > .12 ? Math.min(1, p[v] / Math.max(.01, chargeTime(p, b))) : 0;
    o[hand === 'alt' ? 'alt' : 'main'] = part('charge', 'attack'); o.special = part('sCharge', 'spec');
    const near = G.W.chests.some(c => c.state === 0 && Math.hypot(c.x * TS + 8 - p.x, c.y * TS + 8 - p.y) < 18), door = !near && G.W.spawners.some(s => !s.sealed && s.x === tx(p) + DX[p.dir] && s.y === ty(p) + DY[p.dir]);
    o.attn.use = near || door || typeof MysticArms !== 'undefined' && MysticArms.near(p) ? 1 : 0;
    return o;
  }
  function polyPath(g, P) { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
  const sectorNow = () => sector;
  function frameTick(now) {
    requestAnimationFrame(frameTick);
    if (!on || !L) return; if (ASCV.lean && now - lastT < 30) return;   // when the match needs the time, the glow of the buttons makes do with thirty pictures a second
    const dt = Math.min(.05, Math.max(0, (now - (lastT || now)) / 1000)); lastT = now; tmr += dt;
    const V = look(), pal = curPal(), held = k => [...owners.values()].some(v => v.key === k), lq = liveQ();
    let busy = parts.length > 0 || taps.length > 0 || stickA > .01;
    for (const k in SK) {
      const s = SK[k], h = held(k) ? 1 : 0, q = lq[k] || 0;
      s.pr += (h - s.pr) * Math.min(1, dt * (h ? 22 : 6)); s.tp = Math.max(0, s.tp - dt * 4);
      s.qs += (q - s.qs) * Math.min(1, dt * (q > s.qs ? 14 : 22)); if (s.qs < .004) s.qs = 0;
      const was = s.ready; s.ready = s.qs > .985 ? 1 : 0;
      if (s.ready && !was) { s.rp = 1; const [cx, cy] = center(k); burst(cx, cy, 20, { v0: 140, v1: 380, g: 300 }); taps.push({ id: k, x: cx, y: cy, t: now, big: 1 }); }
      s.rp = Math.max(0, s.rp - dt * 2.2);
      s.attn += ((lq.attn[k] || 0) - s.attn) * Math.min(1, dt * 6);
      if (s.fg < 1) { if (s.delay > 0) s.delay -= dt; else { s.fg = Math.min(1, s.fg + dt / .6); if (!s.forged) { s.forged = true; const [cx, cy] = center(k); for (let i = 0; i < Math.round(14 * V.pk); i++) { const a = rnd() * 6.283, r = rr(110, 170); spawn({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, tx: cx, ty: cy, x0: cx + Math.cos(a) * r, y0: cy + Math.sin(a) * r, life: rr(.3, .5), s: 6, c: 2, mode: 'seek' }); } } } }
      if (s.pr > .01 || s.qs > 0 || s.rp > .01 || s.fg < 1 || s.attn > .01 || s.tp > .01) busy = true;
    }
    // each of these sheets covers the whole screen: one with nothing on it is taken away, so the device need not lay it over the picture
    const pool = IDS.some(k => SK[k].qs > 0); if (pool !== lowOn) { lowOn = pool; lowC.style.display = pool ? '' : 'none'; } if (busy !== highOn) { highOn = busy; highC.style.display = busy ? '' : 'none'; }
    if (!busy) { if (drawn) { low.setTransform(1, 0, 0, 1, 0, 0); low.clearRect(0, 0, lowC.width, lowC.height); high.setTransform(1, 0, 0, 1, 0, 0); high.clearRect(0, 0, highC.width, highC.height); drawn = false; } return; }
    drawn = true;
    const calm = V.calm ? .5 : 1, hot = pal[2], warm = pal[1], dim = mix(pal[0], pal[1], .5);
    for (const g of [low, high]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, lowC.width, lowC.height); g.setTransform(.5, 0, 0, .5, 0, 0); }
    // ---- sockets ----
    for (const k of IDS) {
      const s = SK[k], z = L.zones[k], P = z.touch, xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), [cx, cy] = center(k);
      // the charge: a rising pool with a lively surface
      if (s.qs > 0) {
        low.save(); polyPath(low, P); low.clip();
        const surf = y1 - (y1 - y0) * s.qs, full = s.ready;
        const gr = low.createLinearGradient(0, full ? y0 : surf, 0, y1); gr.addColorStop(0, rgba(warm, .95)); gr.addColorStop(1, rgba(mix(pal[0], pal[1], .55), .9));
        low.fillStyle = gr; low.beginPath(); low.moveTo(x0, y1);
        for (let x = x0; x <= x1 + 24; x += 24) low.lineTo(Math.min(x, x1), (full ? y0 - 12 : surf) + Math.sin(x * .03 + tmr * 7) * (full ? 0 : 6));
        low.lineTo(x1, y1); low.closePath(); low.fill();
        if (!full) { low.strokeStyle = rgba(hot, .85); low.lineWidth = 6; low.beginPath(); for (let x = x0; x <= x1 + 24; x += 24) { const yy = surf + Math.sin(Math.min(x, x1) * .03 + tmr * 7) * 6; x === x0 ? low.moveTo(x, yy) : low.lineTo(Math.min(x, x1), yy); } low.stroke(); }
        if (V.pk > 0 && rnd() < dt * 26 * V.pk && !full) { const px = rr(x0, x1); if (P.length && [px].every(() => true)) spawn({ x: px, y: surf, vx: rr(-30, 30), vy: rr(-190, -90), g: -30, life: rr(.5, 1), s: 6, c: rnd() < .5 ? 2 : 1 }); }
        low.restore();
      }
      const I = Math.min(1, Math.max(s.pr * .8, s.qs * .35 + (s.ready ? .3 + .2 * Math.sin(tmr * 9) * calm : 0), s.rp * .9, (1 - s.fg) * .8, s.attn * (.28 + .12 * Math.sin(tmr * 4))));
      if (I < .01 && !taps.some(t => t.id === k)) continue;
      if (V.gk > 0) {
        high.save(); polyPath(high, P); high.clip(); high.globalCompositeOperation = 'lighter';
        const rg = high.createRadialGradient(cx, cy, 0, cx, cy, 190); rg.addColorStop(0, rgba(hot, .42 * I * V.gk)); rg.addColorStop(1, rgba(warm, 0)); high.fillStyle = rg; high.fillRect(x0, y0, x1 - x0, y1 - y0);
        high.strokeStyle = rgba(hot, .5 * I * V.gk * calm); high.lineWidth = 34; polyPath(high, P); high.stroke();
        if (s.fg < 1 && s.delay <= 0) { const f = s.fg, c0 = x0 - 120 + (x1 - x0 + 240) * f, sg = high.createLinearGradient(c0 - 70, y0, c0 + 70, y1); sg.addColorStop(0, rgba(hot, 0)); sg.addColorStop(.5, rgba(hot, .7 * (1 - f) * V.gk * calm)); sg.addColorStop(1, rgba(hot, 0)); high.fillStyle = sg; high.fillRect(x0, y0, x1 - x0, y1 - y0); }
        high.restore();
        // light that spills onto the frame around it
        high.save(); high.globalCompositeOperation = 'lighter'; const sp = high.createRadialGradient(cx, cy, 20, cx, cy, 300); sp.addColorStop(0, rgba(warm, .22 * I * V.gk)); sp.addColorStop(1, rgba(warm, 0)); high.fillStyle = sp; high.fillRect(cx - 300, cy - 300, 600, 600); high.restore();
      } else if (s.pr > .01) { high.save(); polyPath(high, P); high.clip(); high.globalAlpha = .3 * s.pr; high.fillStyle = hot; high.fillRect(x0, y0, x1 - x0, y1 - y0); high.restore(); }
    }
    // ---- ripples from each touch ----
    for (let i = taps.length - 1; i >= 0; i--) {
      const t = taps[i], age = (now - t.t) / 1000, life = t.big ? .55 : .4; if (age > life) { taps.splice(i, 1); continue; }
      const P = L.zones[t.id] && L.zones[t.id].touch; if (!P) { const r = L.left[t.id]; if (r) { high.save(); high.globalCompositeOperation = 'lighter'; high.globalAlpha = (1 - age / life) * .6 * calm * (V.gk ? 1 : .5); high.fillStyle = hot; high.fillRect(r[0], r[1], r[2], r[3]); high.restore(); } taps.splice(i, 1); continue; }
      if (V.gk <= 0) continue;
      high.save(); polyPath(high, P); high.clip(); high.globalCompositeOperation = 'lighter'; high.strokeStyle = rgba(hot, (1 - age / life) * .75 * calm); high.lineWidth = t.big ? 16 : 10;
      high.beginPath(); high.arc(t.x, t.y, age / life * (t.big ? 300 : 230), 0, 6.283); high.stroke(); high.restore();
    }
    // ---- the stick ----
    const steering = held('stick'); stickA += ((steering ? 1 : 0) - stickA) * Math.min(1, dt * (steering ? 16 : 6)); if (stickA < .01) stickA = 0;
    if (stickA > 0 && V.gk > 0) {
      const [jx, jy] = L.left.joystick.center, R = L.left.joystick.radius; high.save(); high.globalCompositeOperation = 'lighter';
      high.strokeStyle = rgba(hot, .3 * stickA * V.gk * calm); high.lineWidth = 26; high.beginPath(); high.arc(jx, jy, R - 22, 0, 6.283); high.stroke();
      const sc = sectorNow();
      if (sc >= 0) { const a = sc * Math.PI / 4, mx = jx + Math.cos(a) * (R - 78), my = jy + Math.sin(a) * (R - 78), gr = high.createRadialGradient(mx, my, 0, mx, my, 90); gr.addColorStop(0, rgba(hot, .75 * V.gk)); gr.addColorStop(1, rgba(warm, 0)); high.fillStyle = gr; high.fillRect(mx - 90, my - 90, 180, 180); }
      high.restore();
    }
    // ---- sparks ----
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts.splice(i, 1); continue; }
      if (p.mode === 'seek') { const u = p.t / p.life, e = u * u * (3 - 2 * u); p.x = p.x0 + (p.tx - p.x0) * e; p.y = p.y0 + (p.ty - p.y0) * e; }
      else { p.vy += p.g * dt; if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; } p.x += p.vx * dt; p.y += p.vy * dt; }
      const u = p.t / p.life; high.fillStyle = u > .7 ? warm : p.c === 2 ? hot : warm; high.globalAlpha = Math.min(1, (1 - u) * 1.6);
      const sz = u > .5 ? p.s / 2 | 0 || 3 : p.s; high.fillRect(Math.round(p.x / 6) * 6, Math.round(p.y / 6) * 6, Math.max(3, sz), Math.max(3, sz));
    }
    high.globalAlpha = 1;
  }
  requestAnimationFrame(frameTick);
  setInterval(() => { try { draw(); } catch (e) { console.warn('skin', e.message); } }, 40);
  return { place, draw, sockets, get on() { return on; }, get layout() { return name; } };
})();
window.Skin = Skin;
fit();
