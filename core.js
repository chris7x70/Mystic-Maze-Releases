'use strict';
// ===== Mystic Maze core: constants, RNG, input, audio, bitmap font =====
const TS = 16, AW = 48, AH = 32, VW = AW * TS;   // AW x AH: the arena, which is also the part of any maze the screen can show at once
let MW = AW, MH = AH;                            // the size of the maze being played: an adventure is far larger than the arena
function setDims(w, h) { MW = w; MH = h; }
let SW = VW;   // how wide the picture is: wider than the arena only while two players share the screen
let HUDH = 32, VH = AH * TS + HUDH, OY = HUDH, FH = AH * TS;   // FH: how much of the screen the maze is seen through (view.js can make it taller)
//   // the HUD layout (hud.js) can make the screen taller while a match is on
// directions 0..3 = up, right, down, left (facing, movement, sprites); 4..7 = up-right, down-right, down-left, up-left (aim only); 8 and up: any angle (below)
const DX = [0, 1, 0, -1, 1, 1, -1, -1], DY = [-1, 0, 1, 0, -1, 1, 1, -1];
const DSP = [1, 1, 1, 1, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2];          // unit length of each direction
const DCOMP = [null, null, null, null, [0, 1], [2, 1], [2, 3], [0, 3]];                        // the two cardinal sides of each diagonal
const OCT8 = [0, 4, 1, 5, 2, 6, 3, 7];                                                         // clockwise from up -> direction index
function octOf(dx, dy) { const k = Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)); return OCT8[((k % 8) + 8) % 8]; }
// where a warrior's attacks go: the exact aim, as long as it still agrees with the way they face
function aimOf(p) { const a = p.aim; return a !== undefined && a >= 4 && DCOMP[a].includes(p.dir) ? a : p.dir; }
// directions 8..367: every whole degree, clockwise from up. DX/DY keep the longer side at 1, DSP makes them unit length, exactly as for the eight above
for (let k = 0; k < 360; k++) { const x = Math.sin(k * Math.PI / 180), y = -Math.cos(k * Math.PI / 180), m = Math.max(Math.abs(x), Math.abs(y)); DX.push(x / m); DY.push(y / m); DSP.push(m); DCOMP.push([y < 0 ? 0 : 2, x >= 0 ? 1 : 3]); }
const degOf = d => d < 4 ? d * 90 : d < 8 ? 45 + (d - 4) * 90 : d - 8;
const dirOfDeg = a => { a = ((Math.round(a) % 360) + 360) % 360; return a % 45 === 0 ? OCT8[a / 45] : 8 + a; };
const degTo = (dx, dy) => Math.atan2(dx, -dy) * 180 / Math.PI;
const turnDir = (d, by) => dirOfDeg(degOf(d) + by);
const near8 = d => d < 8 ? d : OCT8[Math.round((d - 8) / 45) % 8];                              // the nearest of the eight
const faceOf = d => d < 4 ? d : Math.abs(DX[d]) >= Math.abs(DY[d]) ? (DX[d] > 0 ? 1 : 3) : (DY[d] > 0 ? 2 : 0);   // which way a warrior looks while aiming there
// straight at a spot. Only a truly level or upright line becomes one of the four; anything else keeps its own angle
const dirTo360 = (dx, dy) => Math.abs(dy) < 1.5 ? (dx > 0 ? 1 : 3) : Math.abs(dx) < 1.5 ? (dy > 0 ? 2 : 0) : 8 + ((Math.round(degTo(dx, dy)) % 360) + 360) % 360;
// the stick: any angle, resting gently on the four main ways and the diagonals so a corridor is easy to shoot down
function stickDir(mx, my) { const a = degTo(mx, my), n = Math.round(a / 45), off = Math.abs(a - n * 45); return off <= (n % 2 ? 7 : 11) ? dirOfDeg(n * 45) : dirOfDeg(a); }
function setAim(p, d) { p.aim = d; if (d < 4) p.dir = d; else if (!DCOMP[d].includes(p.dir) || Math.min(Math.abs(DX[d]), Math.abs(DY[d])) < .7) p.dir = faceOf(d); }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
class RNG {
  constructor(s) { this.f = mulberry32(s >>> 0); }
  next() { return this.f(); }
  int(a, b) { return a + Math.floor(this.f() * (b - a + 1)); }
  pick(arr) { return arr[Math.floor(this.f() * arr.length)]; }
  chance(p) { return this.f() < p; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}
const mrand = new RNG((Date.now() ^ 0x5bd1e995) >>> 0); // non-gameplay randomness

// ---------- Input (keyboard, Android native key forwarding, gamepad, touch) ----------
// nothing of ours saved yet: a first run (read before any other script has had the chance to save)
const FIRST_RUN = (() => { try { return !Object.keys(localStorage).some(k => k.startsWith('mm_')); } catch (e) { return false; } })();
const BTN = ['up', 'down', 'left', 'right', 'attack', 'block', 'swap', 'interact', 'start', 'select', 'prevw', 'nextw', 'alt'];
const Input = (() => {
  const src = { kb: new Set(), nat: new Set(), touch: new Set(), pad: new Set() };
  let held = new Set(), prev = new Set();
  let natAx = 0, natAy = 0, joyAx = 0, joyAy = 0, padAx = 0, padAy = 0, stickX = 0, stickY = 0;
  // DEFAULT CONTROL SETUP
  const KB = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyZ: 'attack', KeyJ: 'attack', Space: 'attack', KeyX: 'block', KeyK: 'block', ShiftLeft: 'block', ShiftRight: 'block',
    KeyC: 'swap', KeyL: 'swap', Tab: 'swap', KeyV: 'interact', KeyI: 'interact', KeyE: 'interact',
    Enter: 'start', Escape: 'select', KeyQ: 'prevw', KeyR: 'alt', KeyT: 'orup', KeyF: 'ordn', KeyG: 'lockt', KeyH: 'tgt'
  };
  // Android KeyEvent codes (handheld gamepads such as MagicX)
  const NAT = {
    19: 'up', 20: 'down', 21: 'left', 22: 'right', 23: 'attack',
    96: 'attack',   // A
    97: 'block',    // B
    99: 'swap',     // X
    100: 'interact',// Y
    98: 'interact', 101: 'interact', // C / Z
    102: 'prevw',   // L1
    103: 'alt',     // R1
    104: 'block',   // L2
    105: 'attack',  // R2
    108: 'start', 82: 'start', 66: 'start',
    109: 'select', 110: 'select'
  };
  // your own keys, kept on this device. One key to an action; arrows, Enter and Escape stay as they are
  const KB0 = Object.assign({}, KB), FIXED = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape'];
  let own = {};
  const rekey = () => {
    for (const c in KB) delete KB[c]; Object.assign(KB, KB0);
    for (const [btn, code] of Object.entries(own)) { for (const c in KB) if (KB[c] === btn && !FIXED.includes(c)) delete KB[c]; }
    for (const [btn, code] of Object.entries(own)) KB[code] = btn;
  };
  try { const o = JSON.parse(localStorage.getItem('mm_keys') || '{}'); for (const [b, c] of Object.entries(o)) if (typeof c === 'string' && !FIXED.includes(c) && Object.values(KB0).includes(b)) own[b] = c; rekey(); } catch (e) { own = {}; }
  const keys = {
    of: btn => Object.keys(KB).filter(c => KB[c] === btn),
    // a key taken from another action leaves that one with its usual keys
    set(btn, code) { if (FIXED.includes(code)) return false; for (const b in own) if (own[b] === code) delete own[b]; own[btn] = code; rekey(); src.kb.clear(); try { localStorage.setItem('mm_keys', JSON.stringify(own)); } catch (e) { } return true; },
    reset() { own = {}; rekey(); src.kb.clear(); try { localStorage.removeItem('mm_keys'); } catch (e) { } }
  };
  addEventListener('keydown', e => { const b = KB[e.code]; if (b) { src.kb.add(b); e.preventDefault(); Sfx.unlock(); use('kb'); } });
  addEventListener('keyup', e => { const b = KB[e.code]; if (b) { src.kb.delete(b); e.preventDefault(); } });
  addEventListener('blur', () => { src.kb.clear(); src.touch.clear(); });
  const pendingUp = new Set(); // releases are deferred one tick so even a 1-frame tap is seen
  window.__k = (code, down) => { const b = NAT[code]; if (!b) return; if (down) { src.nat.add(b); pendingUp.delete(b); Sfx.unlock(); use('pad'); } else pendingUp.add(b); };
  window.__axis = (x, y) => { natAx = x; natAy = y; if (Math.hypot(x, y) > .5) use('pad'); };
  window.__joy = (x, y) => { joyAx = x; joyAy = y; };   // on-screen joystick, -1..1
  const JD = 0.18, joyDir = () => { const m = Math.hypot(joyAx, joyAy); return m < JD ? [0, 0] : [joyAx, joyAy]; };
  // ---- gamepad (Flydigi Vader 3 Pro and any XInput / DInput / Switch-mode pad) ----
  let DZ = 0.28;                                     // radial stick dead-zone (the controller test can change it)
  // which kind of control spoke last: 'touch', 'kb' or 'pad'. Listeners hear about changes and about controllers coming and going
  let device = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'kb';
  const profiles = {}, hearers = [], tell = (what, data) => { for (const f of hearers) try { f(what, data); } catch (e) { console.warn('input', e.message); } };
  const use = d => { if (d !== device) { device = d; tell('device', d); } };
  let padName = '', padAnalog = null, rumbleOK = false, lastPadT = 0;
  const stickVec = (x, y) => { const m = Math.hypot(x, y); if (m < DZ) return [0, 0]; const k = Math.min(1, (m - DZ) / (1 - DZ)) / m; return [x * k, y * k]; };
  const hatDir = v => { // DInput hat-on-axis encoding: -1,-.71,-.43,-.14,.14,.43,.71,1 = N,NE,E,SE,S,SW,W,NW ; ~1.29 = centred
    if (v === undefined || v > 1.1 || v < -1.1) return null; const i = Math.round((v + 1) * 3.5); return [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][i] || null; };
  // one controller's buttons as game buttons; returns its pushed left stick, if any
  function readPad(p, add) {
    const std = p.mapping === 'standard', inMatch = typeof U !== 'undefined' && U.screen === 'game';
    const raw = i => { const x = p.buttons[i]; return !!x && (x.pressed || x.value > .5); };
    // a controller the player has remapped: those buttons do what they were given, in a match only (menus never change)
    const own = inMatch ? profiles[p.id] : null, b = i => !(own && own[i]) && raw(i);
    if (own) for (const i in own) if (raw(+i)) add(own[i]);
    const R = flicks[p.index] || (flicks[p.index] = [0, 0]);
    let analog = null;
      if (std && inMatch) {
        // in a match: A attack, X special, B alternate item, Y use/open, LT defend, RT target (tap: switch, hold: lock on), R1 lock on/off, L1 battle order, START zoom, SELECT menu
        if (b(0)) add('attack'); if (b(2)) add('swap'); if (b(1)) add('alt'); if (b(3)) add('interact');
        if (b(4)) add('ordn'); if (b(5)) add('lockt'); if (b(6)) add('block'); if (b(7)) add('tgt');
        if (b(8) || b(16)) add('start'); if (b(9)) add('select');
        const quest = typeof G !== 'undefined' && G && (G.stage || G.coop);
        if (b(10) || b(11)) { if (quest) add('swchar'); else { if (b(10)) add('swap'); if (b(11)) add('interact'); } }
        for (let i = 17; i < p.buttons.length; i++) if (b(i)) add(i === 17 ? 'interact' : i === 18 ? 'swap' : i === 19 ? 'attack' : 'block');
        if (b(12)) add('up'); if (b(13)) add('down'); if (b(14)) add('left'); if (b(15)) add('right');
        const [lx, ly] = stickVec(p.axes[0] || 0, p.axes[1] || 0); if (lx || ly) analog = [lx, ly];
        // right stick left/right: switch warrior in a quest stage, cycle weapons elsewhere
        const rx = p.axes[2] || 0; if (Math.abs(rx) > .7) { if (!R[0]) add(rx > 0 ? 'nextw' : 'prevw'); R[0] = 1; } else if (Math.abs(rx) < .4) R[0] = 0;
      } else if (std) {
        if (b(0)) add('attack'); if (b(1)) add('block'); if (b(2)) add('swap'); if (b(3)) add('interact');
        if (b(4)) add('prevw'); if (b(5)) add('alt'); if (b(6)) add('block'); if (b(7)) add('attack');
        if (b(8)) add('select'); if (b(9) || b(16)) add('start');
        const quest = typeof G !== 'undefined' && G && (G.stage || G.coop) && typeof U !== 'undefined' && U.screen === 'game';
        if (b(10) || b(11)) { if (quest) add('swchar'); else { if (b(10)) add('swap'); if (b(11)) add('interact'); } }   // stick clicks: switch warrior in a quest stage
        for (let i = 17; i < p.buttons.length; i++) if (b(i)) add(i === 17 ? 'interact' : i === 18 ? 'swap' : i === 19 ? 'attack' : 'block'); // C / Z / paddles
        if (b(12)) add('up'); if (b(13)) add('down'); if (b(14)) add('left'); if (b(15)) add('right');
        const [lx, ly] = stickVec(p.axes[0] || 0, p.axes[1] || 0); if (lx || ly) analog = [lx, ly];
        // right stick: flick left/right to cycle weapons
        const rx = p.axes[2] || 0; if (Math.abs(rx) > .7) { if (!R[0]) { add(rx > 0 ? 'nextw' : 'prevw'); } R[0] = 1; } else if (Math.abs(rx) < .4) R[0] = 0; else if (R[0]) { /* hold */ }
        // right stick up/down: change the companions' battle order
        const ry = p.axes[3] || 0; if (Math.abs(ry) > .7) { if (!R[1]) add(ry < 0 ? 'orup' : 'ordn'); R[1] = 1; } else if (Math.abs(ry) < .4) R[1] = 0;
      } else {
        // generic / DInput layout: face buttons 0-3, shoulders 4-7, 8/9 = select/start; d-pad on a hat axis
        if (b(0) || b(1)) add(b(1) ? 'attack' : 'block'); if (b(2)) add('swap'); if (b(3)) add('interact');
        if (b(4)) add('prevw'); if (b(5)) add('alt'); if (b(6)) add('block'); if (b(7)) add('attack');
        if (b(8)) add('select'); if (b(9)) add('start');
        const h = hatDir(p.axes[9]); if (h) { if (h[0] < 0) add('left'); if (h[0] > 0) add('right'); if (h[1] < 0) add('up'); if (h[1] > 0) add('down'); }
        const [lx, ly] = stickVec(p.axes[0] || 0, p.axes[1] || 0); if (lx || ly) analog = [lx, ly];
      }
    return analog;
  }
  // ---- couch play: the first controller (with the keyboard and touch) is player 1; each further one has a seat of its own ----
  const seats = [1, 2, 3].map(n => ({ n, on: false, id: '', held: new Set(), prev: new Set(), ax: 0, ay: 0, nat: new Set(), natUp: new Set(), natAx: 0, natAy: 0, native: false }));
  const flicks = {};
  let first = -1;   // player 1's controller
  function pollPad() {
    src.pad.clear(); padAx = padAy = 0; padAnalog = null;
    for (const s of seats) { s.prev = s.held; s.held = new Set(); s.ax = s.ay = 0; if (!s.native) s.on = false; }
    if (document.hidden) return;
    const pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected);
    if (!pads.length) padName = '';
    // a controller keeps its place for as long as it stays plugged in, so unplugging one never moves the others along
    const here = new Set(pads.map(p => p.index));
    if (!here.has(first)) { const p = pads.find(p => !seats.some(s => s.index === p.index)); first = p ? p.index : -1; }
    pads.forEach(p => {
      if (p.index === first) {
        padName = p.id; padAnalog = readPad(p, n => src.pad.add(n));
        rumbleOK = !!(p.vibrationActuator && p.vibrationActuator.playEffect);
        if (padAnalog || src.pad.size) { lastPadT = performance.now(); use('pad'); }
        return;
      }
      if (window.MMNative) return;   // the Android app hands further controllers over itself
      const s = seats.find(s => s.index === p.index) || seats.find(s => s.index === undefined) || seats.find(s => !here.has(s.index)); if (!s) return;
      s.index = p.index; s.on = true; s.id = p.id;
      const a = readPad(p, n => s.held.add(n)); if (a) { s.ax = a[0]; s.ay = a[1]; }
    });
  }
  function pollSeats() {
    for (const s of seats) {
      if (s.native) { s.on = true; for (const b of s.nat) s.held.add(b); [s.ax, s.ay] = stickVec(s.natAx, s.natAy); for (const b of s.natUp) s.nat.delete(b); s.natUp.clear(); }
      if (s.ax < -.5) s.held.add('left'); if (s.ax > .5) s.held.add('right'); if (s.ay < -.5) s.held.add('up'); if (s.ay > .5) s.held.add('down');
      // a match in progress may be paused from any controller
      if (s.held.has('start') && typeof U !== 'undefined' && U.screen === 'game') src.pad.add('start');
    }
  }
  window.__pk = (n, code, down) => { const s = seats[n - 1], b = NAT[code]; if (!s || !b) return; s.native = true; if (down) { s.nat.add(b); s.natUp.delete(b); } else s.natUp.add(b); };
  window.__pa = (n, x, y) => { const s = seats[n - 1]; if (!s) return; s.natAx = x; s.natAy = y; };
  addEventListener('gamepadconnected', e => { padName = e.gamepad.id; Sfx.unlock(); tell('connected', e.gamepad); });
  addEventListener('gamepaddisconnected', e => {
    const mine = !e.gamepad || e.gamepad.index === first || first < 0; padName = '';
    if (mine) { src.pad.clear(); src.touch.clear(); padAx = padAy = 0; padAnalog = null; }   // nothing stays held
    tell('disconnected', { mine, pad: e.gamepad });
  });
  return {
    src, keys,
    profiles: () => profiles,
    on: f => hearers.push(f), device: () => device, use, deadZone: v => { if (v !== undefined) DZ = Math.max(.08, Math.min(.5, v)); return DZ; },
    update() {
      pollPad(); pollSeats();
      prev = held; held = new Set();
      for (const k in src) for (const b of src[k]) held.add(b);
      for (const b of pendingUp) src.nat.delete(b); pendingUp.clear();
      let [ax, ay] = stickVec(natAx, natAy); if (padAnalog) { ax = padAnalog[0]; ay = padAnalog[1]; }
      if (joyAx || joyAy) { const m = Math.hypot(joyAx, joyAy); if (m >= JD) { const k = Math.min(1, (m - JD) / (1 - JD)) / m; ax = joyAx * k; ay = joyAy * k; } }
      stickX = ax; stickY = ay;
      if (ax < -0.5) held.add('left'); if (ax > 0.5) held.add('right'); if (ay < -0.5) held.add('up'); if (ay > 0.5) held.add('down');
    },
    down: b => held.has(b),
    seat(n) { const s = seats[n - 1]; return !s ? null : { on: s.on, down: b => s.held.has(b), pressed: b => s.held.has(b) && !s.prev.has(b), vec() { const dx = (s.held.has('right') ? 1 : 0) - (s.held.has('left') ? 1 : 0), dy = (s.held.has('down') ? 1 : 0) - (s.held.has('up') ? 1 : 0); if (s.ax || s.ay) { const m = Math.hypot(s.ax, s.ay), k = m > 1 ? 1 / m : 1; return [s.ax * k, s.ay * k]; } return [dx, dy]; }, same: () => [...s.held].join() === [...held].join() }; },
    pressed: b => held.has(b) && !prev.has(b),
    // 4-way direction vector from held d-pad
    // movement vector: analog stick magnitudes when a stick is pushed (precise diagonals), otherwise the digital d-pad / keys
    vec() {
      const dx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0), dy = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
      if ((stickX || stickY) && !(src.kb.size && (dx || dy))) { const m = Math.hypot(stickX, stickY), k = m > 1 ? 1 / m : 1; return [stickX * k, stickY * k]; }
      return [dx, dy];
    },
    padName: () => padName,
    rumble(ms, strong, weak) { try { const a = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); const v = a && a.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) { } }
  };
})();

// ---------- Audio (square-wave chiptune blips) ----------
const Sfx = (() => {
  let ac = null;
  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol || 0.05, t); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, delay) {
    const a = ctx(); if (!a) return;
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; g.gain.value = vol || 0.08;
    s.connect(g); g.connect(a.destination); s.start(a.currentTime + (delay || 0));
  }
  const S = {
    menu: () => { tone(660, 660, .035, 'square', .035); tone(990, 990, .025, 'triangle', .025, .02); },
    page: () => { noise(.09, .025); tone(330, 495, .09, 'triangle', .05); },
    door: () => { noise(.16, .045); tone(110, 70, .18, 'square', .045); },
    equip: () => { noise(.05, .05); tone(1500, 1500, .04, 'square', .035, .03); tone(2000, 2000, .09, 'triangle', .035, .07); },
    train: () => { [392, 523, 659].forEach((f, i) => tone(f, f, .11, 'triangle', .06, i * .07)); },
    denied: () => { tone(160, 150, .09, 'square', .045); tone(130, 120, .12, 'square', .045, .1); },
    stir: () => { noise(.5, .03); [98, 147, 196, 294].forEach((f, i) => tone(f, f * 1.01, .5, 'triangle', .045, .25 + i * .28)); },
    ok: () => { tone(520, 520, .06, 'square', .05); tone(780, 780, .08, 'square', .05, .06); },
    swing: () => noise(.07, .04),
    hit: () => { tone(220, 90, .09, 'square', .06); },
    shoot: () => tone(900, 300, .1, 'square', .04),
    zap: () => { tone(1400, 200, .18, 'sawtooth', .05); noise(.1, .04); },
    fire: () => { noise(.25, .05); tone(200, 100, .2, 'triangle', .05); },
    ice: () => tone(1200, 1800, .15, 'triangle', .05),
    boom: () => { noise(.35, .12); tone(120, 40, .3, 'square', .07); },
    gold: () => { tone(988, 988, .05, 'square', .04); tone(1319, 1319, .08, 'square', .04, .05); },
    pick: () => { tone(600, 900, .09, 'square', .05); },
    heart: () => { tone(500, 700, .08, 'triangle', .06); tone(700, 1000, .1, 'triangle', .06, .08); },
    chest: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .09, 'square', .05, i * .07)); },
    warn: () => { tone(300, 300, .1, 'square', .05); tone(300, 300, .1, 'square', .05, .15); },
    alarm: () => { [440, 330, 440, 330].forEach((f, i) => tone(f, f, .12, 'square', .06, i * .13)); },
    die: () => { tone(400, 60, .5, 'sawtooth', .07); },
    hurt: () => { tone(180, 70, .15, 'square', .07); },
    block: () => { tone(1500, 1500, .03, 'square', .04); noise(.04, .04); },
    spike: () => tone(150, 150, .05, 'square', .04),
    gate: () => { noise(.2, .06); tone(80, 80, .2, 'square', .05); },
    win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .14, 'square', .06, i * .13)); },
    drop: () => tone(1000, 400, .4, 'triangle', .05),
    unlock: () => { tone(700, 700, .06, 'square', .05); tone(1400, 1400, .1, 'square', .05, .07); }
  };
  return { unlock() { ctx(); }, play(n) { try { S[n] && S[n](); } catch (e) { } } };
})();
const sfx = n => Sfx.play(n);

// ---------- Bitmap 5x7 font (crisp, binary pixels) ----------
const FONT = (() => {
  const raw = {
    A: '01110/10001/10001/11111/10001/10001/10001', B: '11110/10001/10001/11110/10001/10001/11110', C: '01110/10001/10000/10000/10000/10001/01110',
    D: '11110/10001/10001/10001/10001/10001/11110', E: '11111/10000/10000/11110/10000/10000/11111', F: '11111/10000/10000/11110/10000/10000/10000',
    G: '01110/10001/10000/10111/10001/10001/01111', H: '10001/10001/10001/11111/10001/10001/10001', I: '01110/00100/00100/00100/00100/00100/01110',
    J: '00111/00010/00010/00010/00010/10010/01100', K: '10001/10010/10100/11000/10100/10010/10001', L: '10000/10000/10000/10000/10000/10000/11111',
    M: '10001/11011/10101/10101/10001/10001/10001', N: '10001/11001/10101/10011/10001/10001/10001', O: '01110/10001/10001/10001/10001/10001/01110',
    P: '11110/10001/10001/11110/10000/10000/10000', Q: '01110/10001/10001/10001/10101/10010/01101', R: '11110/10001/10001/11110/10100/10010/10001',
    S: '01111/10000/10000/01110/00001/00001/11110', T: '11111/00100/00100/00100/00100/00100/00100', U: '10001/10001/10001/10001/10001/10001/01110',
    V: '10001/10001/10001/10001/10001/01010/00100', W: '10001/10001/10001/10101/10101/11011/10001', X: '10001/10001/01010/00100/01010/10001/10001',
    Y: '10001/10001/01010/00100/00100/00100/00100', Z: '11111/00001/00010/00100/01000/10000/11111',
    0: '01110/10001/10011/10101/11001/10001/01110', 1: '00100/01100/00100/00100/00100/00100/01110', 2: '01110/10001/00001/00010/00100/01000/11111',
    3: '11110/00001/00001/01110/00001/00001/11110', 4: '00010/00110/01010/10010/11111/00010/00010', 5: '11111/10000/11110/00001/00001/10001/01110',
    6: '00110/01000/10000/11110/10001/10001/01110', 7: '11111/00001/00010/00100/01000/01000/01000', 8: '01110/10001/10001/01110/10001/10001/01110',
    9: '01110/10001/10001/01111/00001/00010/01100',
    '.': '00000/00000/00000/00000/00000/01100/01100', ',': '00000/00000/00000/00000/01100/00100/01000', ':': '00000/01100/01100/00000/01100/01100/00000',
    '!': '00100/00100/00100/00100/00100/00000/00100', '?': '01110/10001/00001/00110/00100/00000/00100', '-': '00000/00000/00000/11111/00000/00000/00000',
    '+': '00000/00100/00100/11111/00100/00100/00000', '/': '00001/00010/00010/00100/01000/01000/10000', "'": '00100/00100/01000/00000/00000/00000/00000',
    '(': '00010/00100/01000/01000/01000/00100/00010', ')': '01000/00100/00010/00010/00010/00100/01000', '=': '00000/00000/11111/00000/11111/00000/00000',
    '*': '00000/10101/01110/11111/01110/10101/00000', '>': '10000/01000/00100/00010/00100/01000/10000', '<': '00001/00010/00100/01000/00100/00010/00001',
    '%': '11001/11010/00010/00100/01000/01011/10011', '_': '00000/00000/00000/00000/00000/00000/11111', '#': '01010/11111/01010/01010/11111/01010/00000', '@': '01110/10001/10111/10101/10111/10000/01111'
  };
  const f = {};
  for (const k in raw) f[k] = raw[k].split('/').map(r => r.split('').map(c => c === '1'));
  return f;
})();
const textCache = new Map();
function textCanvas(str, color, scale) {
  const key = str + '|' + color + '|' + scale;
  let c = textCache.get(key); if (c) return c;
  if (textCache.size > 600) textCache.clear();
  c = document.createElement('canvas'); c.width = Math.max(1, str.length * 6 * scale); c.height = 8 * scale;
  const x = c.getContext('2d'); x.fillStyle = color;
  for (let i = 0; i < str.length; i++) {
    const g = FONT[str[i].toUpperCase()]; if (!g) continue;
    for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r][q]) x.fillRect((i * 6 + q) * scale, r * scale, scale, scale);
  }
  textCache.set(key, c); return c;
}
function textW(str, scale) { return str.length * 6 * (scale || 1); }
