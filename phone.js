'use strict';
// ===== An iPhone (or any phone) as a controller, with nothing to install: the PC hands it this game as a page on the home network =====
// The website cannot do this: browsers do not let a secure page talk to a PC at home. The PC's relay (launcher 1.3) serves the page and
// marks it with MMPAD; a page with that mark joins the PC that served it, as a controller, by itself.
const Phone = {
  // a QR code of the one size a home address needs (version 2, level L, up to 32 letters). Returns 25 rows of 0 and 1
  qr(text) {
    const N = 25, bits = [], put = (v, n) => { while (n--) bits.push(v >> n & 1); }; if (text.length > 32) return null;
    put(4, 4); put(text.length, 8); for (const c of text) put(c.charCodeAt(0) & 255, 8); put(0, Math.min(4, 272 - bits.length)); while (bits.length % 8) bits.push(0);
    const D = []; for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let k = 0; D.length < 34; k++) D.push(k % 2 ? 17 : 236);
    const mul = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = a << 1 ^ (a & 128 ? 285 : 0); } return r; };
    let g = [1], a = 1; for (let i = 0; i < 10; i++) { const n = g.concat(0); g.forEach((v, j) => { n[j + 1] ^= mul(v, a); }); g = n; a = mul(a, 2); }
    const R = D.concat(Array(10).fill(0)); for (let i = 0; i < 34; i++) { const f = R[i]; if (f) g.forEach((v, j) => { R[i + j] ^= mul(v, f); }); }
    const all = D.concat(R.slice(34)), M = Array.from({ length: N }, () => Array(N).fill(null)), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) M[y][x] = v ? 1 : 0; };
    for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(18 + x, 18 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    for (let i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    const F = 0b111011111000100, b = i => F >> i & 1;   // level L, mask 0
    for (let i = 0; i < 6; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
    for (let i = 0; i < 8; i++) set(N - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, b(i)); set(8, N - 8, 1);
    let k = 0; for (let x = N - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--; for (let j = 0; j < N; j++) { const y = up ? N - 1 - j : j; for (const X of [x, x - 1]) if (M[y][X] === null) { const v = k < 352 ? all[k >> 3] >> (7 - (k & 7)) & 1 : 0; k++; M[y][X] = v ^ ((X + y) % 2 === 0 ? 1 : 0); } } }
    return M;
  },
  ip: () => LAN.ips.slice().sort((a, b) => b.startsWith('192.168.') - a.startsWith('192.168.'))[0],   // a VPN has an address too, but no phone can reach it
  url: () => 'http://' + Phone.ip() + ':' + LAN.PORT + '/',
  open(next, back) { Phone.next = next; Phone.back = back; U.screen = 'addphone'; sfx('ok'); },
  update() {
    if (Input.pressed('attack') || Input.pressed('start') || ARC.tap) { sfx('ok'); Phone.next(); } else if (Input.pressed('block') || Input.pressed('select')) { sfx('menu'); Phone.back(); }
  },
  draw() {
    const pal = arcFrame(LAN.quest ? 'QUEST CO-OP' : 'ADD A CONTROLLER'), n = LAN.quest ? Coop.peer ? 1 : 0 : LAN.slots.filter(s => s.pad).length, M = LAN.web && Phone.ip() ? Phone.qr(Phone.url()) : null, k = 8, x = 92, y = 118;
    if (M) { ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 33 * k, 33 * k); ctx.fillStyle = '#000'; M.forEach((r, j) => r.forEach((v, i) => { if (v) ctx.fillRect(x + (i + 4) * k, y + (j + 4) * k, k, k); })); }
    const L = M ? ['IPHONE OR PHONE', '1. USE YOUR HOME WI-FI', '2. POINT THE CAMERA', '   AT THIS CODE', '3. TAP THE LINK', '', 'APP ON HANDHELD', 'OR TABLET', 'LOCAL ARCADE >', 'USE AS CONTROLLER'] : ['APP ON HANDHELD', 'OR TABLET', 'LOCAL ARCADE >', 'USE AS CONTROLLER', '', 'IPHONE', !LAN.opened ? 'STARTING...' : LAN.web ? 'NO WI-FI FOUND' : 'NEEDS A PC WITH', LAN.opened && !LAN.web ? 'LAUNCHER 1.3' : ''];
    L.forEach((t, i) => T2(t, M ? 376 : 200, 122 + i * 26, /^(IPHONE|APP|OR T)/.test(t) ? 2 : 1, 2, pal));
    if (M) T2('OR TYPE IN SAFARI: ' + Phone.url().toUpperCase(), VW / 2, 398, 2, 2, pal, 'c');
    T2(n ? (n > 1 ? n + ' CONTROLLERS ARE' : 'A CONTROLLER IS') + ' CONNECTED!' : LAN.status || 'WAITING FOR A CONTROLLER', VW / 2, 428, n ? 2 : 1, 2, pal, 'c');
    T2(LAN.quest ? 'A: GO ON TO YOUR QUEST (A FRIEND CAN ALSO JOIN LATER)   B: BACK' : 'A: BACK TO THE LOBBY', VW / 2, 474, 1, 1, pal, 'c');
  }
};
{
  const update = updateUI; updateUI = dt => { if (U.screen !== 'addphone') return update(dt); U.menuT += dt; musicTick(dt); Phone.update(); ARC.tap = false; };
  const draw = render; render = () => { if (U.screen !== 'addphone') return draw(); applyHudLayout(); ctx.imageSmoothingEnabled = false; HITS = []; Phone.draw(); };
  if (window.MMPAD) { LAN.PORT = +location.port || LAN.PORT; setTimeout(() => { U.introT = INTRO; lanJoin(location.hostname, 'pad'); }, 300); }
}
