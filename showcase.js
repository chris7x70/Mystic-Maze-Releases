'use strict';
// ===== Warrior Select: the arcade showcase. Up to four players, each with a controller of their own =====
// Player 1 is the keyboard, touch and first controller. Another controller joins with START ("a new challenger").

// ---------- ratings, worked out from the numbers the warriors really fight with ----------
// Each is set against the other fifteen: 3 is the lowest of the sixteen, 10 the highest. Every warrior has the same
// health, mana and guard, so the differences come from their attacks, their speed and their kind of defense.
const RATE_NAMES = ['POWER', 'SPEED', 'DEFENSE', 'MAGIC'];
let RATINGS = null;
function ratings() {
  if (RATINGS) return RATINGS;
  const reach = a => 1 + .04 * Math.min(a.r, 10), dps = a => a.d / (a.cd + (a.ch || 0));
  const spread = a => 1 + (a.lanes ? (a.lanes - 1) * .25 : 0) + (a.dirs ? .5 : 0) + (a.rad || a.g === 'burst' || a.g === 'field' ? .3 : 0) + (a.pierce ? .15 : 0) + (a.count ? (a.count - 1) * .3 : 0) + (a.st ? .25 : 0);
  const DODGES = { bone: 3, ice: 1.8, bark: 1.2, smoke: 1.4, wind: 1.2 };   // blows one use of a defense that is not held turns aside
  const raw = KITS.map((k, i) => {
    const D = DEFENSES[i];
    return [(dps(k.normal) * reach(k.normal) + dps(k.charged) * reach(k.charged)) / 2 + k.charged.d * .3,
      k.speed + .35 * Math.min(3, 1 / k.normal.cd),
      D.hold ? D.red * 100 / D.hit + (D.all ? 2 : 0) + (D.noKb ? 1.5 : 0) : 100 / D.cost * (DODGES[D.k] || 1),   // blows stopped by a full guard bar
      (k.magic.d * spread(k.magic) * 20 / k.magic.mp + k.cmagic.d * spread(k.cmagic) * 40 / k.cmagic.mp) / 2 + (k.magic.r + k.cmagic.r) * .8];
  });
  const lo = [0, 1, 2, 3].map(j => Math.min(...raw.map(r => r[j]))), hi = [0, 1, 2, 3].map(j => Math.max(...raw.map(r => r[j])));
  return RATINGS = raw.map(r => r.map((v, j) => Math.round(3 + 7 * (v - lo[j]) / (hi[j] - lo[j] || 1))));
}

// ---------- couch play: the extra controllers in a match ----------
const Couch = {
  // hand the chosen warriors to their controllers once a match has been set up
  seat(list, war) {
    list.forEach((h, k) => { const q = war ? G.players.find(p => p.pn && p.slot === h.seat) : G.players[k]; if (!q) return; q.ai = false; q.seat = h.seat; });
    if (list.length > 1) { if (U.zoomWas === undefined) U.zoomWas = U.zoom; U.zoom = 0; }   // everybody on one screen: the whole maze
  },
  restore() { if (U.zoomWas !== undefined) { U.zoom = U.zoomWas; U.zoomWas = undefined; } },
  control(p) {
    const s = Input.seat(p.seat);
    if (!s || !s.on) { announce('P' + (p.id + 1) + ' UNPLUGGED: CPU TAKES OVER', 2.5); p.ai = true; p.seat = 0; return { mx: 0, my: 0, attack: false, spec: false, block: false, alt: false, swap: 0, interact: false }; }
    if (G.teams && !G.stage && (s.pressed('orup') || s.pressed('ordn'))) Teams.command(p, s.pressed('orup') ? -1 : 1);
    const [mx, my] = s.vec();
    return { mx, my, attack: s.down('attack'), block: s.down('block'), swap: s.pressed('nextw') ? 1 : s.pressed('prevw') ? -1 : 0, spec: s.down('swap'), alt: s.down('alt'), interact: s.pressed('interact'), use: s.down('interact'), tgt: s.down('tgt'), lockt: s.pressed('lockt') };
  }
};
{
  const first = humanControl;
  humanControl = function () { return this && this.seat ? Couch.control(this) : first.call(this); };
  const update = updatePlayer;
  updatePlayer = (p, dt) => {   // player 1's controller never buzzes for someone else
    if (!p.seat || typeof LAN === 'undefined') return update(p, dt);
    const was = LAN.muteRumble; LAN.muteRumble = true; try { update(p, dt); } finally { LAN.muteRumble = was; }
  };
}

// ---------- the screen ----------
const Showcase = (() => {
  let S = null;
  const INK = '#fff4d8', GOLD = '#ffd860', SOFT = '#b8a8c8';
  // each warrior's own place: sky, ground, what drifts through it and how
  const PLACES = [
    ['#3a1420', '#180810', '#ff9040', 'embers'], ['#12301c', '#06140c', '#8ad050', 'leaves'], ['#1a1450', '#0a0824', '#80e0ff', 'runes'], ['#1c1428', '#08060e', '#6a5090', 'smoke'],
    ['#3a2414', '#140c08', '#c0a080', 'rubble'], ['#4a3c18', '#1c1608', '#fff0a0', 'rays'], ['#0c2418', '#04100a', '#60ff90', 'wisps'], ['#1c2c30', '#0a1416', '#60ffc0', 'bubbles'],
    ['#1c3418', '#0a1608', '#d8ff70', 'leaves'], ['#103450', '#061624', '#ffd040', 'sea'], ['#183458', '#0a1830', '#e8f8ff', 'snow'], ['#4a1408', '#1c0602', '#ffb030', 'fire'],
    ['#181222', '#060408', '#805080', 'smoke'], ['#301c10', '#120a06', '#ffd040', 'sparks'], ['#2a1248', '#10061e', '#d8a0ff', 'stars'], ['#260810', '#0a0206', '#ff3840', 'fire']];
  const SOUND = ['block', 'swing', 'ice', 'swing', 'block', 'block', 'ice', 'pick', 'pick', 'swing', 'ice', 'rush', 'swing', 'block', 'pick', 'rush'];

  const txt = (s, x, y, col, k, align) => { T2(s, x + Math.max(1, k - 1), y + Math.max(1, k - 1), '#08040c', k, null, align); return T2(s, x, y, col, k, null, align); };
  const fitTxt = (s, x, y, col, k, width, align) => { while (k > 1 && textW(s, k) > width) k--; return txt(s, x, y, col, k, align); };
  const taken = (cls, but) => S.P.some(p => p !== but && p.ready && p.cls === cls);

  function open() { Couch.restore(); U.couch = null; S = { P: [{ seat: 0, cls: U.sel, cos: U.cos, ready: false, fx: 0 }], count: 0, hail: 0, t: 0 }; }
  function leave() { S = null; U.screen = U.selFrom || 'quick'; sfx('menu'); }
  function go() {
    const list = S.P.map(p => ({ seat: p.seat, cls: p.cls, cos: p.cos })); U.sel = list[0].cls; U.cos = list[0].cos;
    U.couch = list.length > 1 ? list : null; S = null; startQuick();
  }
  function pick(p, cls) { if (p.cls === cls) return; p.cls = cls; p.ready = false; p.fx = 0; if (!p.seat) U.sel = cls; sfx('menu'); }
  function dress(p, by) { p.cos = (p.cos + by + 4) % 4; if (!p.seat) U.cos = p.cos; sfx('menu'); }
  function random(p) { const free = [...Array(16).keys()].filter(c => c !== p.cls && !taken(c, p)); pick(p, free[mrand.int(0, free.length - 1)]); }
  function confirm(p) {
    if (p.ready) { if (S.count) go(); return; }   // pressed again: start at once
    if (taken(p.cls, p)) return sfx('hurt');
    p.ready = true; p.fx = .7; sfx('ok'); sfx(SOUND[p.cls]);
  }
  function join(n) {
    if (S.P.length >= 4) return;
    const used = new Set(S.P.map(p => p.cls)); let cls = [11, 10, 9, 5, 0, 2].find(c => !used.has(c)); if (cls === undefined) cls = 0;
    S.P.push({ seat: n, cls, cos: 0, ready: false, fx: 0 }); S.count = 0; S.hail = 1.8; sfx('stir'); sfx('rush');
  }

  // one player's buttons, whichever controller they come from
  function play(p, I) {
    const k = p.cls, col = k % 8, row = k >> 3;
    if (!p.ready) {
      if (I.pressed('left')) pick(p, row * 8 + (col + 7) % 8);
      if (I.pressed('right')) pick(p, row * 8 + (col + 1) % 8);
      if (I.pressed('up') || I.pressed('down')) pick(p, (k + 8) % 16);
      if (I.pressed('swap') || I.pressed('prevw')) dress(p, 1);
      if (I.pressed('interact')) random(p);
    }
    if (I.pressed('block') || I.pressed('select')) {
      if (p.ready) { p.ready = false; S.count = 0; sfx('menu'); }
      else if (!p.seat) leave();
      else { S.P.splice(S.P.indexOf(p), 1); sfx('menu'); }
      return;
    }
    if (I.pressed('attack') || p.ready && I.pressed('start') || !p.seat && I.pressed('start')) confirm(p);
  }

  function update(dt) {
    if (!S) open();
    S.t += dt; S.hail = Math.max(0, S.hail - dt); for (const p of S.P) p.fx = Math.max(0, p.fx - dt);
    for (const p of S.P.slice()) {
      if (!S) return;
      const I = p.seat ? Input.seat(p.seat) : Input;
      if (p.seat && !I.on) { S.P.splice(S.P.indexOf(p), 1); continue; }
      play(p, I);
    }
    if (!S) return;
    for (let n = 1; n <= 3; n++) { const I = Input.seat(n); if (I.on && !S.P.some(p => p.seat === n) && (I.pressed('start') || I.pressed('attack')) && !I.same()) join(n); }   // the same pad reporting twice is not a challenger
    if (S.P.every(p => p.ready)) { S.count = S.count || (S.P.length > 1 ? 2.4 : .9); if ((S.count -= dt) <= 0) go(); } else S.count = 0;
  }

  // ---------- drawing ----------
  function place(cls, x, y, w, h, t) {
    const [top, bot, col, kind] = PLACES[cls];
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const floor = y + h - 54;
    for (let i = 0; i < Math.ceil(w / 64); i++) {   // shapes on the horizon
      const X = x + i * 64 + 14, k = hash(i * 17 + cls); ctx.globalAlpha = .45;
      if (kind === 'leaves') { rectF(bot, X + 10, floor - 90, 10, 90); for (let j = 0; j < 3; j++) rectF(bot, X - 10 + j * 6, floor - 90 - j * 18, 50 - j * 12, 22); }
      else if (kind === 'sea') { ctx.globalAlpha = .6; for (let j = 0; j < 3; j++) rectF(mix(top, col, .12), x + i * 64 + Math.sin(t * 1.3 + j + i) * 10, floor - 26 + j * 14, 46, 5); }
      else if (kind === 'runes' || kind === 'stars') { rectF(bot, X, floor - 70 - k * 30, 26, 70 + k * 30); }
      else if (kind === 'snow') { for (let j = 0; j < 4; j++) rectF(mix(top, '#ffffff', .25), X + j * 4, floor - 16 - j * 16, 34 - j * 8, 16); }
      else { rectF(bot, X, floor - 110 - k * 20, 20, 130); rectF(bot, X - 4, floor - 112 - k * 20, 28, 8); if (cls === 0 || cls === 5) { ctx.globalAlpha = .8; rectF(cls ? '#806018' : '#80202c', X + 3, floor - 90, 14, 48); } }
      ctx.globalAlpha = 1;
    }
    rectF(mix(bot, top, .5), x, floor, w, 3); rectF(bot, x, floor + 3, w, h - (floor - y) - 3);
    if (kind === 'rays') { ctx.globalAlpha = .1; ctx.fillStyle = col; for (let i = 0; i < 7; i++) { const a = x + w / 2 + (i - 3) * 60 + Math.sin(t * .5 + i) * 10; ctx.beginPath(); ctx.moveTo(x + w / 2 - 8, y); ctx.lineTo(x + w / 2 + 8, y); ctx.lineTo(a + 24, y + h); ctx.lineTo(a - 24, y + h); ctx.fill(); } ctx.globalAlpha = 1; }
    glow(x + w / 2, floor - 40, 130, mix(top, col, .45), .5);
    const up = { embers: 1, runes: 1, wisps: 1, bubbles: 1, fire: 1, stars: 1, sparks: 1, rays: 1 }[kind], n = Math.round(w / 12);
    for (let i = 0; i < n; i++) {
      const sp = 14 + hash(i + 9) * (kind === 'sparks' ? 90 : 34), p = (hash(i + 77) * h + t * sp) % h, Y = up ? y + h - p : y + p;
      const X = x + (hash(i + cls * 31) * w + Math.sin(t * (.6 + hash(i + 3)) + i) * 14 + w) % w, sz = hash(i + 5) > .75 ? 4 : 2;
      ctx.globalAlpha = .35 + hash(i + 2) * .55;
      if (kind === 'smoke') { ctx.globalAlpha *= .3; rectF(col, X - 14, Y, 28 + sz * 4, 10); }
      else if (kind === 'runes') { rectF(col, X, Y, 2, 8); rectF(col, X - 3, Y + (i % 3) * 3, 8, 2); }
      else if (kind === 'bubbles') { rectF(col, X, Y, sz + 3, 1); rectF(col, X, Y + sz + 3, sz + 3, 1); rectF(col, X, Y, 1, sz + 3); rectF(col, X + sz + 3, Y, 1, sz + 3); }
      else if (kind === 'leaves') rectF(i % 3 ? col : mix(col, '#c08030', .5), X, Y, sz + 3, sz);
      else if (kind === 'sparks') rectF(col, X, Y, 2, 4 + sz);
      else rectF(col, X, Y, sz, sz);
    }
    ctx.globalAlpha = 1;
    if (kind === 'fire') for (let i = 0; i < w / 14; i++) {   // tongues of flame along the floor
      const hgt = 14 + Math.abs(Math.sin(t * 5 + i * 1.7)) * 24 * (.4 + hash(i)), X = x + i * 14 + 7, lean = Math.sin(t * 7 + i * 2.3) * 6;
      for (const [c, k, a] of [[col, 1, .5], [GOLD, .55, .6]]) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X - 9 * k, y + h); ctx.lineTo(X + lean * k, y + h - hgt * k); ctx.lineTo(X + 9 * k, y + h); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }
  function meter(label, v, x, y, k, seg) {
    txt(label, x, y, SOFT, k); const bx = x + textW('DEFENSE', k) + 8, hgt = 7 * k;
    for (let i = 0; i < 10; i++) { rectF('#08040c', bx + i * seg, y - 1, seg - 1, hgt + 2); rectF(i < v ? (v > 7 ? GOLD : v > 4 ? '#f0a050' : '#d86050') : '#3a2c44', bx + i * seg, y, seg - 3, hgt); }
  }
  const guardName = c => DISP.runes !== 0 ? DEFENSES[c].n : KITS[c].def.n;
  function figure(p, x, y, scale) {
    const w = Math.round(Portraits.W * scale), h = Math.round(Portraits.H * scale), bob = p.ready ? 0 : Math.round(Math.sin(S.t * 2.6 + p.seat) * 2), lunge = p.fx > .45 ? Math.round((.7 - p.fx) * 40) : Math.round(Math.max(0, p.fx - .2) * 40);
    ctx.globalAlpha = .45; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h - 8 * scale, 40 * scale, 7 * scale, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.drawImage(Portraits.get(p.cls, p.cos), x, y + bob - lunge, w, h);
    if (p.fx > 0) {   // the signature flash as the choice is made
      const t = 1 - p.fx / .7, col = Portraits.dyes(p.cls, p.cos)[1];
      ctx.globalAlpha = 1 - t; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 20 + t * 130 * scale / 1.5; rectF(i % 2 ? col : INK, x + w / 2 + Math.cos(a) * r, y + h / 2 + Math.sin(a) * r, 8, 8); }
      ctx.globalAlpha = Math.max(0, p.fx - .5) * 4; rectF(INK, x, y, w, h); ctx.globalAlpha = 1;
    }
  }
  function readyMark(p, x, y, w) {
    if (!p.ready) return false; const col = PCOL[S.P.indexOf(p)];
    plate(x + w / 2 - 60, y, 120, 26, INK, col); txt('READY', x + w / 2, y + 6, INK, 2, 'c'); return true;
  }
  function costumeLine(p, x, y, w) {
    const name = COSTUMES[p.cls][p.cos];
    fitTxt('< ' + name + ' >', x + w / 2, y, INK, 2, w - 8, 'c'); for (let i = 0; i < 4; i++) rectF(i === p.cos ? GOLD : '#4a3c54', x + w / 2 - 26 + i * 14, y + 18, 8, 5);
    hit(x, y - 6, w, 34, () => dress(p, 1));
  }
  function panel(p, x, w, n) {
    const i = S.P.indexOf(p), col = PCOL[i], Y = 42, H = 292, cl = CLASSES[p.cls], R = ratings()[p.cls];
    ctx.save(); ctx.beginPath(); ctx.rect(x, Y, w, H); ctx.clip(); place(p.cls, x, Y, w, H, S.t + i * 3);
    if (n === 1) {
      figure(p, x + 8, Y + 26, 2);
      const tx = x + 258, tw = w - 266, mid = tx + tw / 2;
      ctx.globalAlpha = .55; rectF('#08040c', tx - 10, Y + 8, tw + 14, H - 16); ctx.globalAlpha = 1;
      fitTxt(cl.name, mid, Y + 18, INK, 3, tw, 'c'); fitTxt(KITS[p.cls].form, mid, Y + 44, GOLD, 2, tw, 'c');
      R.forEach((v, j) => meter(RATE_NAMES[j], v, tx, Y + 70 + j * 22, 2, 13));
      [['WEAPON', KITS[p.cls].normal.n], ['MAGIC', KITS[p.cls].magic.n], ['GUARD', guardName(p.cls)]].forEach(([a, b], j) => { const y = Y + 164 + j * 22; txt(a, tx, y, SOFT, 2); fitTxt(b, tx + tw, y, INK, 2, tw - 74, 'r'); });
      if (!readyMark(p, tx, Y + 242, tw)) costumeLine(p, tx, Y + 244, tw);
      txt('P1', x + 12, Y + 10, col, 3);
    } else if (n === 2) {
      figure(p, x + 2, Y + 36, 1.5);
      fitTxt(cl.name, x + w / 2 + 14, Y + 10, INK, 3, w - 80, 'c'); txt('P' + (i + 1), x + 10, Y + 10, col, 3);
      const tx = x + 188, tw = w - 194;
      ctx.globalAlpha = .55; rectF('#08040c', tx - 6, Y + 44, tw + 8, 164); ctx.globalAlpha = 1;
      R.forEach((v, j) => meter(RATE_NAMES[j], v, tx, Y + 54 + j * 20, 1, 12));
      [KITS[p.cls].normal.n, KITS[p.cls].magic.n, guardName(p.cls)].forEach((b, j) => fitTxt(b, tx, Y + 142 + j * 20, j === 2 ? GOLD : INK, 2, tw, 'l'));
      if (!readyMark(p, x, Y + 244, w)) costumeLine(p, x, Y + 244, w);
    } else {
      figure(p, x + Math.round(w / 2 - 90), Y + 26, 1.5);
      fitTxt('P' + (i + 1) + ' ' + cl.name, x + w / 2, Y + 8, col, 2, w - 8, 'c');
      ctx.globalAlpha = .6; rectF('#08040c', x + 4, Y + 212, w - 8, 46); ctx.globalAlpha = 1;
      R.forEach((v, j) => { const mx = x + 8 + (j % 2) * ((w - 8) / 2), my = Y + 218 + (j >> 1) * 22; txt(['POW', 'SPD', 'DEF', 'MAG'][j], mx, my, SOFT, 1); txt(String(v), mx + 26, my - 3, v > 7 ? GOLD : INK, 2); });
      if (!readyMark(p, x, Y + 262, w)) costumeLine(p, x, Y + 264, w);
    }
    ctx.restore();
    rectF(col, x, Y, w, 3); rectF(col, x, Y + H - 3, w, 3); rectF(col, x, Y, 3, H); rectF(col, x + w - 3, Y, 3, H);
  }
  function joinPanel(x, w) {
    const Y = 42, H = 292;
    ctx.fillStyle = '#100a18'; ctx.fillRect(x, Y, w, H); rectF('#3a2c44', x, Y, w, 3); rectF('#3a2c44', x, Y + H - 3, w, 3); rectF('#3a2c44', x, Y, 3, H); rectF('#3a2c44', x + w - 3, Y, 3, H);
    ctx.globalAlpha = .16; ctx.drawImage(Portraits.get((Math.floor(S.t / 1.5) + 8) % 16, 0), x + w / 2 - 90, Y + 40, 180, 192); ctx.globalAlpha = 1;
    txt('PLAYER 2', x + w / 2, Y + 60, PCOL[1], 3, 'c');
    if (Math.floor(S.t * 2) % 2) txt('PRESS START', x + w / 2, Y + 132, INK, 3, 'c');
    txt('TO JOIN', x + w / 2, Y + 166, INK, 2, 'c'); txt('ON A SECOND', x + w / 2, Y + 226, SOFT, 2, 'c'); txt('CONTROLLER', x + w / 2, Y + 248, SOFT, 2, 'c');
  }
  function grid() {
    for (let c = 0; c < 16; c++) {
      const x = 36 + (c % 8) * 88, y = 342 + (c >> 3) * 84, here = S.P.filter(p => p.cls === c), lock = S.P.find(p => p.ready && p.cls === c);
      rectF('#08040c', x - 2, y - 2, 84, 84); rectF(here.length ? mix(PLACES[c][0], '#ffffff', .14) : PLACES[c][0], x, y, 80, 80);
      const f = Portraits.face(c), lead = lock || here[0];
      ctx.drawImage(Portraits.get(c, lead ? lead.cos : 0), f[0] - 18, f[1] - 18, 36, 36, x + 4, y + 2, 72, 72);
      ctx.globalAlpha = .75; rectF('#08040c', x, y + 69, 80, 11); ctx.globalAlpha = 1;
      fitTxt(CLASSES[c].name, x + 40, y + 71, here.length ? INK : SOFT, 1, 80, 'c');
      here.forEach((p, k) => {
        const i = S.P.indexOf(p), col = PCOL[i], d = k * 4, t = p.ready ? 4 : 3, a = p.ready ? 1 : .7 + .3 * Math.sin(S.t * 7);
        ctx.globalAlpha = a; rectF(col, x - 2 + d, y - 2 + d, 84 - d * 2, t); rectF(col, x - 2 + d, y + 82 - t - d, 84 - d * 2, t); rectF(col, x - 2 + d, y - 2 + d, t, 84 - d * 2); rectF(col, x + 82 - t - d, y - 2 + d, t, 84 - d * 2); ctx.globalAlpha = 1;
        const bx = i % 2 ? x + 62 : x - 2, by = i > 1 ? y + 48 : y - 2; rectF(col, bx, by, 20, 16); T2(String(i + 1), bx + 10, by + 2, '#08040c', 2, null, 'c');
      });
      if (lock && here.length === 1 && S.P.length > 1) { ctx.globalAlpha = .35; rectF(PCOL[S.P.indexOf(lock)], x + 4, y + 4, 72, 66); ctx.globalAlpha = 1; }
      hit(x, y, 80, 80, () => { const p = S.P[0]; if (p.cls === c) confirm(p); else { p.ready = false; pick(p, c); } });
    }
  }
  function draw() {
    if (!S) open();
    const n = S.P.length, s = shades(U.world);
    rectF(s.bg, 0, 0, VW, VH); ctx.drawImage(backdrop(U.world), 0, 0); ctx.globalAlpha = .55; rectF('#08040c', 0, 0, VW, VH); ctx.globalAlpha = 1;
    txt('SELECT YOUR WARRIOR', VW / 2, 10, INK, 3, 'c');
    hit(0, 0, 130, 40, () => { if (S.P[0].ready) { S.P[0].ready = false; S.count = 0; } else leave(); }); txt('< BACK', 10, 14, SOFT, 2);
    hit(VW - 140, 0, 140, 40, () => random(S.P[0])); txt('RANDOM', VW - 10, 14, SOFT, 2, 'r');
    if (n === 1) { panel(S.P[0], 8, 500, 1); joinPanel(512, 248); }
    else {
      const order = n === 3 ? [0, 2, 1] : [...Array(n).keys()], w = Math.floor((VW - 8 - (n + 1) * 0) / n) - 4;   // player 2 keeps the right; a third takes the middle
      order.forEach((i, k) => panel(S.P[i], 6 + k * (w + 4), w, n));
      if (n === 2) {   // the two sides meet in the middle
        for (let i = 0; i < 18; i++) { const y = 46 + (i * 47 + S.t * (30 + i * 3)) % 284, dx = Math.sin(S.t * 3 + i) * 14; rectF(PLACES[S.P[i % 2].cls][2], VW / 2 - 2 + dx, y, 4, 4); }
      }
    }
    grid();
    hints(n > 1 ? 'A: LOCK IN   B: BACK   X: COSTUME   Y: RANDOM' : 'A: CONFIRM   B: BACK   X: COSTUME   Y: RANDOM', s, 522);
    if (S.hail > 0) {
      const t = 1.8 - S.hail;
      if (t < .5) { ctx.globalAlpha = 1 - t * 2; let x = VW / 2; for (let y = 0; y < VH; y += 24) { const nx = VW / 2 + (hash(y + Math.floor(S.t * 20)) - .5) * 90; rectF(INK, Math.min(x, nx), y, Math.abs(nx - x) + 7, 7); rectF(INK, nx, y, 7, 26); x = nx; } rectF(INK, 0, 0, VW, VH); ctx.globalAlpha = 1; }
      plate(64, 150, VW - 128, 56, GOLD, '#48101c'); txt('A NEW CHALLENGER APPROACHES!', VW / 2, 168, INK, 3, 'c');
    } else if (S.count > 0 && n > 1) { plate(VW / 2 - 100, 150, 200, 66, GOLD, '#48101c'); txt('GET READY', VW / 2, 160, INK, 2, 'c'); txt(String(Math.ceil(S.count)), VW / 2, 186, GOLD, 3, 'c'); }
  }
  return { open, update, draw, state: () => S };
})();
