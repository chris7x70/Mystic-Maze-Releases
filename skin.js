'use strict';
// ===== Universal battle screen: one full-screen frame with the maze in its window, the same five sockets for every warrior =====
const Skin = (function () {
  const touch = document.getElementById('touch'), safe = document.getElementById('safe');
  const el = (tag, css, parent) => { const e = document.createElement(tag); e.style.cssText = css; parent.appendChild(e); return e; };
  const root = el('div', 'position:fixed;left:0;top:0;width:0;height:0;display:none;z-index:2', document.body);
  const layer = () => el('canvas', 'position:absolute;pointer-events:none;background:none', root);
  const frame = layer(), leftC = layer(), rightC = layer();
  const pads = [0, 1, 2].map(() => el('div', 'position:absolute;touch-action:none', root));   // left panel, right panel, and the stick's spill into the maze
  const base = el('div', 'position:absolute;display:none;pointer-events:none;width:130px;height:130px;margin:-65px 0 0 -65px;box-sizing:border-box;border-radius:50%;border:3px solid var(--c2)', root);
  const knob = el('div', 'position:absolute;width:60px;height:60px;margin:-30px 0 0 -30px;box-sizing:border-box;border-radius:50%;background:var(--c1);border:3px solid var(--c2)', base);
  const pics = {}; for (const n in SKIN_ART) { pics[n] = new Image(); pics[n].src = SKIN_ART[n].png; }
  // socket -> game command
  const CMD = { main: 'attack', special: 'swap', defend: 'block', alt: 'alt', use: 'interact', pause: 'start', zoom: 'select', hero: 'nextw' };
  let on = false, name = 'iPhone14', L = SKIN_ART.iPhone14, view = { s: 1, x: 0, y: 0 }, inset = 0;
  const owners = new Map();   // pointer id -> socket
  let sector = -1, frameKey = '', leftKey = '', rightKey = '';

  const wanted = () => {
    const a = innerWidth / innerHeight;
    return document.body.classList.contains('touch') && DISP.skin !== 'classic' && DISP.hand !== 'left' && a >= 1.45 && a <= 2.7;
  };
  // called by fit(): returns true when this screen is laid out, with the game canvas sitting in the frame's window
  function place() {
    const was = on; on = wanted();
    document.body.classList.toggle('skin', on); root.style.display = on ? 'block' : 'none';
    if (!on) { if (was) { drop(); cv.style.position = cv.style.left = cv.style.top = ''; } return false; }
    const a = innerWidth / innerHeight;
    name = Object.keys(SKIN_ART).reduce((b, n) => Math.abs(Math.log(a / (SKIN_ART[n].screen[0] / SKIN_ART[n].screen[1]))) < Math.abs(Math.log(a / (SKIN_ART[b].screen[0] / SKIN_ART[b].screen[1]))) ? n : b);
    L = SKIN_ART[name];
    const [W, H] = L.screen, s = Math.min(innerWidth / W, innerHeight / H);
    view = { s, x: Math.round((innerWidth - W * s) / 2), y: Math.round((innerHeight - H * s) / 2) };
    const css = (e, x, y, w, h) => { e.style.left = view.x + x * s + 'px'; e.style.top = view.y + y * s + 'px'; e.style.width = w * s + 'px'; e.style.height = h * s + 'px'; };
    const [wx, wy, ww, wh] = L.window;
    css(frame, 0, 0, W, H); css(leftC, 0, 0, wx, H); css(rightC, wx + ww, 0, W - wx - ww, H);
    css(pads[0], 0, 0, wx, H); css(pads[1], wx + ww, 0, W - wx - ww, H);
    Object.assign(cv.style, { position: 'fixed', margin: '0', left: view.x + wx * s + 'px', top: view.y + wy * s + 'px', width: ww * s + 'px', height: wh * s + 'px' });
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
    window.__joy(x, y); leftKey = '';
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
  function release(pid) {
    const o = owners.get(pid); if (!o) return;
    owners.delete(pid);
    if (o.key === 'stick') { sector = -1; base.style.display = 'none'; aim(0, 0); return; }
    rightKey = leftKey = '';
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
      if (key === 'full') { toggleFS(); return; }
      for (const [id, o] of owners) if (o.key === key) owners.delete(id);   // the newest finger takes over, so nothing stays stuck
      try { pad.setPointerCapture(e.pointerId); } catch (x) { }
      owners.set(e.pointerId, { key, pad, t: performance.now() }); rightKey = leftKey = '';
      if (key === 'stick') { sector = -1; cx = e.clientX; cy = e.clientY; steer(e); } else Input.src.touch.add(CMD[key]);
    });
    pad.addEventListener('pointermove', e => { const o = owners.get(e.pointerId); if (o && o.key === 'stick') { e.preventDefault(); steer(e); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => release(e.pointerId));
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
    const d = g.getImageData(0, 0, img.width, img.height), a = d.data, cols = pal.map(rgb);
    for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const c = cols[a[i] < 100 ? 0 : a[i + 1] < 120 ? 1 : 2]; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; }
    g.putImageData(d, 0, 0); frameKey = key;
    const mid = cols[1], base = cols[0];
    for (let i = 0; i < a.length; i += 4) { const dark = a[i + 3] && a[i] === base[0] && a[i + 1] === base[1] && a[i + 2] === base[2]; a[i] = mid[0]; a[i + 1] = mid[1]; a[i + 2] = mid[2]; a[i + 3] = dark ? 255 : 0; }
    flood.width = img.width; flood.height = img.height; flood.getContext('2d').putImageData(d, 0, 0);
  }
  // text in the game's own pixel font, as large as the box allows, on one or two lines
  function write(g, str, cx, cy, w, h, col, max, floor) {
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
    best.forEach((t, i) => { const c = textCanvas(t, col, k); g.drawImage(c, Math.round(cx - c.width / 2), Math.round(cy - best.length * 9 * k / 2 + i * 9 * k + k)); });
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
    const l = Math.max(a[0], b[0]) + 30, r = Math.min(a[1] - 24, b[1] - 24, L.screen[0] - Math.max(Math.min(inset, 96), 40));
    return [(l + r) / 2, cy, r - l];
  }
  function socket(g, id, o, pal) {
    const z = L.zones[id], P = z.touch, ys = P.map(p => p[1]), top = Math.min(...ys), bot = Math.max(...ys);
    const path = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    g.save(); path(); g.clip();
    // charging floods the socket from the bottom; pressing tints it
    if (o.q > 0 && flood.width) { const y = Math.round(bot - (bot - top) * o.q); g.drawImage(flood, 0, y, flood.width, bot - y, 0, y, flood.width, bot - y); }
    if (o.held) { g.globalAlpha = .3; g.fillStyle = pal[2]; path(); g.fill(); g.globalAlpha = 1; }
    if (o.q >= 1) { g.strokeStyle = pal[2]; g.lineWidth = 36; path(); g.stroke(); }
    g.restore();
    const [ix, iy, iw, ih] = z.icon;
    g.globalAlpha = o.dim ? .35 : 1; if (o.icon) o.icon(g, [ix, iy, iw, ih]); g.globalAlpha = 1;
    if (o.level !== undefined) { g.fillStyle = pal[2]; g.fillRect(ix, iy - 16, iw, 12); g.fillStyle = pal[0]; g.fillRect(ix + 3, iy - 13, iw - 6, 6); g.fillStyle = pal[1]; g.fillRect(ix + 3, iy - 13, Math.round((iw - 6) * o.level), 6); }
    const [cx, cy, w] = nameBox(z, id === 'special' ? iy + ih + 40 : z.label[1] + z.label[3] / 2);
    write(g, o.text, cx, cy, w, 92, pal[2], 6, id === 'special' ? iy + ih + 6 : 0);
  }
  const wicon = (pal, w) => (g, r) => sprite(g, Spr.get('wicon', pal, { w }), ...r);
  function sockets(pal, p) {
    if (!p) return { main: { text: 'SELECT' }, defend: { text: 'BACK' } };
    const near = G.W.chests.some(c => c.state === 0 && Math.hypot(c.x * TS + 8 - p.x, c.y * TS + 8 - p.y) < 18);
    const door = !near && G.W.spawners.some(s => !s.sealed && s.x === tx(p) + DX[p.dir] && s.y === ty(p) + DY[p.dir]);
    const other = p.weapons.length > 1 && !p.aw ? p.weapons[1] : null, hand = p.wi > 0 && other ? 'alt' : 'attack';
    const part = (v, b) => p[v] > .12 ? Math.round(Math.min(1, p[v] / chargeTime(p, b)) * 8) / 8 : 0, q = part('charge', 'attack'), sq = part('sCharge', 'spec');
    const magic = abilityFor(p, p.sCharge > .12 ? 'cmagic' : 'magic'), broken = p.shieldBreak > 0, def = kitOf(p).def;
    const move = p.aw ? abilityFor(p, hand === 'attack' && p.charge > .12 ? 'charged' : 'normal') : kitOf(p)[hand === 'attack' && p.charge > .12 ? 'charged' : 'normal'];
    const spent = p.aw && magic === kitOf(p).ult && p.aw.used;
    return {
      main: { text: move.n, q: hand === 'attack' ? q : 0, icon: wicon(pal, p.weapons[0]) },
      special: { text: spent ? 'ULTIMATE USED' : magic.n, q: sq, level: Math.round(p.mana / CFG.mana * 20) / 20, dim: spent || !!(magic.mp && p.mana < magic.mp), icon: (g, r) => magicIcon(g, magic, r, pal) },
      defend: { text: broken ? 'BROKEN' : def.n, level: broken ? 0 : Math.round(p.shieldE / p.shieldMax * 20) / 20, dim: broken, icon: (g, r) => def.t === 'evade' ? sprite(g, Spr.get('boots', pal), ...r) : art(g, GUARD, ...r, pal) },
      alt: { text: other ? WEAPONS[other].name + ' ' + p.uses : 'EMPTY', q: hand === 'alt' ? q : 0, icon: other ? wicon(pal, other) : null, w: other },
      use: { text: near ? 'OPEN' : door ? 'SEAL' : 'USE', dim: !near && !door, icon: (g, r) => sprite(g, door ? Spr.get('sealmark', pal) : Spr.get('chest', pal, { s: 0 }), ...r) }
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
    const lk = [name, pal.join(), cls, cos, !!p, lab, steering, G && G.pcolors && p ? p.id : -1, held('pause'), held('zoom')].join();
    if (lk !== leftKey) {
      leftKey = lk; leftC.width = wx; leftC.height = H; const g = leftC.getContext('2d'); g.imageSmoothingEnabled = false;
      for (const id of p ? ['full', 'zoom', 'pause'] : ['full']) { const [x, y, w, h] = L.left[id]; write(g, id.toUpperCase(), x + w / 2, y + h / 2, w - 36, h - 36, pal[held(id) ? 0 : 2], 4); }
      if (cls >= 0) { const [x, y, w, h] = L.portrait; sprite(g, Spr.get('warrior', G && G.pcolors && p ? [pal[0], PCOL[p.id], pal[2]] : pal, { cls, cos, dir: 2, frame: 0 }), x + 16, y + 16, w - 32, h - 32); if (lab) write(g, 'TAP: HERO', x + w / 2, y + h - 30, w - 40, 30, pal[2], 3); }
      const j = L.left.joystick, kx = j.center[0], ky = j.center[1], dot = (r, c) => { g.fillStyle = c; for (let y = -r; y < r; y += 6) { const half = Math.round(Math.sqrt(r * r - (y + 3) * (y + 3)) / 6) * 6; g.fillRect(kx - half, ky + y, half * 2, 6); } };
      if (!steering) { dot(j.knobRadius, pal[2]); dot(j.knobRadius - 12, pal[1]); }
    }
    // right: nameplate and the five sockets
    const s = sockets(pal, p);
    for (const k in s) s[k].held = held(k);
    const title = cls < 0 ? 'MYSTIC MAZE' : p && p.aw ? kitOf(p).form : CLASSES[cls].name;
    const rk = [name, pal.join(), title, inset, JSON.stringify(s)].join();
    if (rk !== rightKey) {
      rightKey = rk; rightC.width = W - wx - ww; rightC.height = H; const g = rightC.getContext('2d'); g.imageSmoothingEnabled = false; g.translate(-(wx + ww), 0);
      const [nx, ny, nw, nh] = L.nameplate; write(g, title, nx + nw / 2, ny + nh / 2, nw - 48, nh + 6, pal[2], 6);
      for (const k in s) socket(g, k, s[k], pal);
    }
  }
  setInterval(() => { try { draw(); } catch (e) { console.warn('skin', e.message); } }, 40);
  return { place, draw, get on() { return on; }, get layout() { return name; } };
})();
window.Skin = Skin;
fit();
