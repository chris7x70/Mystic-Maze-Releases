'use strict';
// ===== Treasure Rush: pictures. Three colours and square pixels, as everywhere. A shut room never shows what it holds. =====
Object.assign(GLYPH, { leaf: '..22.|.2212|22122|2122.|1.2..', coin: '.222.|22122|22122|.222.', wing: '22...22|.22.22.|..222..', confetti: '2.1|.2.|1.2' });
D.pile = g => { g.r(1, 2, 12, 12, 2); g.r(2, 3, 10, 5, 3); g.r(2, 8, 10, 5, 3); g.r(2, 5, 7, 6, 4); g.r(1, 4, 11, 3, 1); g.r(1, 9, 11, 3, 1); g.r(0, 7, 8, 2, 2); g.r(2, 7, 4, 2, 3); };
D.bag = g => { g.r(0, 2, 2, 12, 14); g.r(2, 5, 2, 6, 2); g.r(1, 6, 4, 4, 1); g.r(2, 4, 5, 8, 9); g.r(2, 3, 7, 10, 6); g.r(0, 6, 7, 4, 1); g.r(0, 6, 9, 4, 1); g.r(0, 6, 11, 4, 1); g.r(0, 7, 6, 2, 7); };
D.crown = g => { g.r(0, 2, 4, 12, 9); g.r(2, 3, 9, 10, 3); g.r(2, 3, 5, 2, 4); g.r(2, 7, 4, 2, 5); g.r(2, 11, 5, 2, 4); g.r(1, 5, 7, 2, 2); g.r(1, 9, 7, 2, 2); g.r(1, 4, 11, 8, 1); };
const hoards = new Map();
// 24 wide, 26 high, its foot on one tile. state 0 chained, 1 ready, 2 open and empty
function hoardSprite(w, tier, state, pal) {
  const key = [w, tier, state, pal.join()].join('|'); let s = hoards.get(key); if (s) return s; if (hoards.size > 90) hoards.clear();
  s = document.createElement('canvas'); s.width = 24; s.height = 26; const q = s.getContext('2d'), r = (c, x, y, a, b) => { q.fillStyle = pal[c]; q.fillRect(x, y, a, b); }, m = (c, x, y, a, b) => { r(c, x, y, a, b); r(c, 24 - x - a, y, a, b); }, wide = tier ? 24 : 20, x = (24 - wide) / 2;
  r(0, x, 11, wide, 15); r(1, x + 1, 14, wide - 2, 11); r(2, x + 1, 24, wide - 2, 1); m(2, x + 1, 14, 1, 11);                                                   // the box
  const top = state === 2 ? 2 : tier === 2 ? 1 : 6, h = state === 2 ? 7 : 14 - top; r(0, x, top - 1, wide, h + 2); r(1, x + 1, top, wide - 2, h); r(2, x + 1, top, wide - 2, 1); r(2, x + 1, 13, wide - 2, 1);   // the lid
  if (state === 2) { r(0, x + 2, 10, wide - 4, 6); r(1, x + 3, 15, wide - 6, 1); }
  if (tier === 1) { m(2, 6, state === 2 ? 2 : 6, 2, state === 2 ? 7 : 8); m(2, 6, 16, 2, 8); m(2, 0, 11, 3, 3); m(2, 0, 22, 3, 3); m(2, 1, 9, 1, 2); }               // twin bands, raised corners
  if (tier === 2) { m(2, 0, 11, 2, 14); m(2, 3, 16, 1, 8); if (state < 2) { const A = HOARDS[w][3].split('|'); r(0, 5, 2, 14, 11); A.forEach((row, j) => { for (let i = 0; i < 6; i++) if (row[i] !== '.') m(+row[i], 6 + i, 3 + j, 1, 1); }); } m(2, 1, state === 2 ? 0 : -1, 2, 3); }   // the world's own emblem
  if (state < 2) { r(0, 8, 14, 8, 7); r(state ? 2 : 1, 9, 15, 6, 5); r(0, 11, 16, 2, 3); if (!tier) { r(2, 7, 13, 10, 2); } }                                         // the latch
  if (!state) for (let k = 0; k < 24; k++) { const y = 11 + Math.round(k * .55); if (k % 3 < 2) { r(0, k, y - 1, 1, 4); r(2, k, y, 1, 2); r(0, 23 - k, y - 1, 1, 4); r(2, 23 - k, y, 1, 2); } }   // chains across
  if (state === 1) r(2, 10, 21, 4, 2); hoards.set(key, s); return s;
}
Object.assign(Vaults, {
  // which of three locks: the same for all while shut
  lock(v, x, y, pal) {
    if (!v.open) { rectF(pal[1], x + 3, y, 6, 2); rectF(pal[1], x + 2, y + 1, 2, 5); rectF(pal[1], x + 8, y + 1, 2, 5); rectF(pal[1], x + 1, y + 5, 10, 8); rectF(pal[0], x + 5, y + 7, 2, 4); return; }
    const c = v.looted ? 1 : 2; rectF(pal[c], x + 1, y + 5, 10, 8); rectF(pal[0], x + 2, y + 6, 8, v.looted ? 6 : 1); for (let k = 0; k <= v.tier; k++) rectF(pal[v.looted ? 1 : 0], x + 6 - (v.tier + 1) * 1.5 + k * 3 + .5 | 0, y + 9, 2, 2);
    if (v.tier === 2) { rectF(pal[c], x + 1, y + 1, 2, 3); rectF(pal[c], x + 5, y, 2, 4); rectF(pal[c], x + 9, y + 1, 2, 3); } else if (v.tier === 1) { rectF(pal[c], x + 1, y + 2, 2, 2); rectF(pal[c], x + 9, y + 2, 2, 2); }
  },
  bank(x, y, hot) {
    const pal = G.pal, X = x * TS - 16, Y = y * TS - 16, on = Realms.still() ? 1 : Math.floor(G.time * 4) % 2, c = pal[hot && on ? 2 : 1]; rectF(pal[0], X, Y, 48, 48);
    for (const k of [0, 3]) { rectF(k ? pal[1] : c, X + k, Y + k, 48 - 2 * k, 2); rectF(k ? pal[1] : c, X + k, Y + 46 - k, 48 - 2 * k, 2); rectF(k ? pal[1] : c, X + k, Y + k, 2, 48 - 2 * k); rectF(k ? pal[1] : c, X + 46 - k, Y + k, 2, 48 - 2 * k); }
    rectF(pal[2], X + 16, Y + 18, 16, 14); rectF(pal[2], X + 18, Y + 16, 12, 18); rectF(pal[0], X + 19, Y + 19, 10, 12); rectF(pal[2], X + 21, Y + 21, 6, 8); rectF(pal[0], X + 23, Y + 22, 2, 6);   // a great coin in the floor
    for (const s of [7, 36]) { rectF(pal[2], X + s, Y + 6, 5, 9); rectF(pal[1], X + s + 1, Y + 8, 1, 7); rectF(pal[1], X + s - 1, Y + 14, 7, 2); } rectF(pal[2], X + 7, Y + 3, 34, 4); rectF(pal[2], X + 12, Y + 1, 24, 2); rectF(pal[1], X + 12, Y + 7, 24, 1); rectF(pal[0], X + 22, Y + 3, 4, 3);   // the arch behind it
  },
  ground() {
    const R = G.rush, pal = G.pal, on = Realms.still() ? 1 : Math.floor(G.time * 4) % 2, me = G.players[G.follow !== undefined ? G.follow : G.me || 0], late = Vaults.left() <= RUSH.warn && Vaults.left() > RUSH.warn - 6;
    for (const [x, y] of R.banks) { Vaults.bank(x, y, me.pouch > 0 || late); if (me.pouch >= 600 || late) beacon(x * TS + 8, y * TS - 14); }
    R.vaults.forEach((v, i) => {
      const X = v.x * TS, Y = v.y * TS;
      if (!v.open) {
        rectF(pal[0], X, Y, 80, 80); rectF(pal[1], X + 4, Y + 4, 72, 1); rectF(pal[1], X + 4, Y + 75, 72, 1); rectF(pal[1], X + 4, Y + 4, 1, 72); rectF(pal[1], X + 75, Y + 4, 1, 72);   // the cover, the same on every room
        for (let k = 0; k < 3; k++) { rectF(pal[1], X + 30 - k * 2, Y + 26 + k, 20 + k * 4, 1); } rectF(pal[1], X + 26, Y + 29, 28, 26); rectF(pal[0], X + 28, Y + 31, 24, 22); rectF(pal[1], X + 36, Y + 35, 8, 7); rectF(pal[1], X + 38, Y + 42, 4, 7);
        v.doors.forEach(([a, b], k) => { const x = a * TS, y = b * TS, hz = DX[v.side] === 0; rectF(pal[0], x, y, TS, TS); if (hz) { rectF(pal[1], x, y + 3, TS, 10); rectF(pal[2], x, y + 3, TS, 1); rectF(pal[2], x, y + 12, TS, 1); for (let j = 1; j < 16; j += 5) rectF(pal[0], x + j, y + 5, 2, 6); } else { rectF(pal[1], x + 3, y, 10, TS); rectF(pal[2], x + 3, y, 1, TS); rectF(pal[2], x + 12, y, 1, TS); for (let j = 1; j < 16; j += 5) rectF(pal[0], x + 5, y + j, 6, 2); } });
        const cx = (v.doors[0][0] + v.doors[1][0]) * TS / 2 + 8, cy = (v.doors[0][1] + v.doors[1][1]) * TS / 2 + 8, hot = me.key === 'vault' && on; rectF(pal[0], cx - 6, cy - 7, 12, 14); rectF(pal[2], cx - 3, cy - 6, 6, 2); rectF(pal[2], cx - 4, cy - 5, 2, 4); rectF(pal[2], cx + 2, cy - 5, 2, 4); rectF(pal[2], cx - 5, cy - 2, 10, 8); rectF(pal[0], cx - 1, cy, 2, 4);
        if (hot) { const f = v.front; for (const [a, b] of f) { rectF(pal[2], a * TS + 6, b * TS + 6, 4, 4); } } return;
      }
      for (const [a, b] of v.doors) { const hz = DX[v.side] === 0; if (hz) rectF(pal[1], a * TS, b * TS + 7, TS, 2); else rectF(pal[1], a * TS + 7, b * TS, 2, TS); }   // the threshold stays marked
      const cx = v.cx * TS + 8, cy = v.cy * TS + 8; rectF(pal[1], cx - 13, cy + 6, 26, 3); if (v.ready && !v.looted) { const r = on ? 17 : 15; rectF(pal[2], cx - r, cy - r, 6, 2); rectF(pal[2], cx + r - 6, cy - r, 6, 2); rectF(pal[2], cx - r, cy + r - 2, 6, 2); rectF(pal[2], cx + r - 6, cy + r - 2, 6, 2); }
    });
    for (const a of R.arrive) { const c = pal[on || a.t < .25 ? 2 : 1], X = a.x * TS, Y = a.y * TS; for (const [x, y, w, h] of [[0, 0, 5, 2], [0, 0, 2, 5], [11, 0, 5, 2], [14, 0, 2, 5], [0, 14, 5, 2], [0, 11, 2, 5], [11, 14, 5, 2], [14, 11, 2, 5]]) rectF(c, X + x, Y + y, w, h); rectF(c, X + 7, Y + 4, 2, 5); rectF(c, X + 7, Y + 11, 2, 2); }
    if (R.hint) { const [x, y] = R.hint, r = on ? 14 : 11; for (const [a, b, w, h] of [[-r, -r, r * 2, 2], [-r, r - 2, r * 2, 2], [-r, -r, 2, r * 2], [r - 2, -r, 2, r * 2]]) rectF(pal[2], Math.round(x + a), Math.round(y + b), w, h); beacon(Math.round(x), Math.round(y)); }
    for (const it of G.items) if (it.type === 'key' || it.type === 'bag') { const r = on ? 11 : 9, x = Math.round(it.x), y = Math.round(it.y), c = pal[it.type === 'key' ? 2 : 1]; rectF(c, x - r, y - r, 4, 2); rectF(c, x + r - 4, y - r, 4, 2); rectF(c, x - r, y + r - 2, 4, 2); rectF(c, x + r - 4, y + r - 2, 4, 2); }
  },
  // sorted among the warriors
  chest_(i) {
    const v = G.rush.vaults[i], pal = G.pal, x = v.cx * TS + 8, y = v.cy * TS + 8; ctx.drawImage(hoardSprite(G.worldIdx, v.tier, v.looted ? 2 : v.ready ? 1 : 0, pal), x - 12, y - 19);
    if (v.ready && !v.looted && !Realms.still() && typeof plainLook === 'function' && !plainLook()) { const k = Math.floor(G.time * 9) % 26; if (k < 11) for (let j = 0; j < 5; j++) rectF(pal[2], x - 11 + k * 2 + j, y + 5 - j * 3, 1, 2); }
    const age = G.time - v.at; if (v.tier === 2 && (v.looted || !v.ready) && age < 1.6) Vaults.burst(x, y, age, v.looted ? 14 : 8); else if (v.looted && age < .8) for (let k = 0; k < 6; k++) glyph('coin', x + (k - 2.5) * 12 * age, y - 10 - Math.sin(age * 3.9) * (14 + k % 3 * 7), 1, pal[2], pal[1]);
  },
  burst(x, y, age, n) {
    const [, g, how] = HOARDS[G.worldIdx], pal = G.pal, u = age / 1.6; for (let k = 0; k < n; k++) {
      if (u > .75 && k % 2) continue; const a = k * 6.283 / n + (how === 'spin' ? G.time * 3 : 0), r = how === 'in' ? 44 * (1 - u) : 8 + 38 * u; let X = x + Math.cos(a) * r, Y = y - 6 + Math.sin(a) * r * .8; if (how === 'rise') { X = x + (k * 37 % 45 - 22); Y = y + 2 - u * (26 + k * 13 % 22); } else if (how === 'fall') { X = x + (k * 37 % 61 - 30) + Math.sin(G.time * 5 + k) * 3; Y = y - 38 + u * (34 + k * 13 % 18); }
      glyph(g, X, Y, k % 3 ? 1 : 2, pal[u > .7 ? 1 : 2], pal[1]);
    }
  },
  // what everybody can see on a warrior: a sack that grows, and the crown
  wear(p) {
    const pal = G.pal, x = Math.round(p.x), y = Math.round(p.y); if (p.favor > 0 && (p.favor > 3 || Math.floor(G.time * 6) % 2)) ctx.drawImage(Spr.get('crown', pal), x - 8, y - 32);
    if (p.pouch >= 250) { const s = p.pouch >= 2000 ? 14 : p.pouch >= 800 ? 11 : 8; ctx.drawImage(Spr.get('bag', pal), x - 5 - s, y - 1 - (s >> 1), s, s); }
  },
  marks(me) { const L = []; if (me.pouch > 0 || Vaults.left() < RUSH.warn) for (const b of G.rush.banks) L.push([b[0] * TS + 8, b[1] * TS + 8]); for (const v of G.rush.vaults) if (!v.looted && (v.open || me.key === 'vault')) L.push([v.cx * TS + 8, v.cy * TS + 8]); if (G.rush.hint) L.push(G.rush.hint); return L; },
  tip(me) {
    const R = G.rush; if (G.stage && R.met) return 'GOAL MET! KEEP LOOTING, OR FINISH IN THE MENU. IF ALL FALL, ALL IS LOST'; if (me.pouch >= 600 || me.pouch && Vaults.left() < RUSH.warn) return 'CARRY IT TO A BANK! IF YOU FALL, YOU DROP IT ALL'; if (me.key === 'vault') return 'USE THE KEY ON ANY LOCKED VAULT';
    if (R.vaults.some(v => v.ready && !v.looted)) return 'A VAULT CHEST STANDS READY. BE THE ONE WHO OPENS IT'; if (R.vaults.some(v => v.open && !v.ready)) return 'DEFEAT THE GUARDS TO FREE THE CHEST'; if (!R.vaults.some(v => !v.open)) return 'ALL VAULTS ARE EMPTY. GATHER WHAT IS LEFT AND BANK IT'; return G.stage ? 'BANK ' + G.goal.need + ' TOGETHER' : 'FIND KEYS. RAID THREE VAULTS. ONLY BANKED TREASURE WINS.';
  },
  // banked first, then what is still at risk, the key, the three locks and the crown
  hud(me) {
    const pal = G.pal, R = G.rush, a = G.stage ? Vaults.banked() + '/' + G.goal.need : String(me.bank), b = String(me.pouch), crown = me.favor > 0 ? String(Math.ceil(me.favor)) : '', hot = me.pouch > 0 && Vaults.left() <= RUSH.panic && Math.floor(G.time * 5) % 2, lab = hudFull() ? 'BANK ' : '';
    const w = 22 + textW(lab + a, 2) + 14 + 18 + textW(b, 2) + 10 + (me.key === 'vault' ? 20 : 0) + 48 + (crown ? 22 + textW(crown, 2) : 0) + 4, x0 = Math.round((VW - w) / 2); let x = x0; rectF(pal[0], x, HUDH, w, 19);
    x += 5; rectF(pal[2], x, HUDH + 4, 13, 3); rectF(pal[2], x + 1, HUDH + 7, 3, 7); rectF(pal[2], x + 9, HUDH + 7, 3, 7); rectF(pal[1], x + 5, HUDH + 9, 3, 4); rectF(pal[2], x, HUDH + 14, 13, 1); x += 17; T2(lab + a, x, HUDH + 3, 2, 2, pal); x += textW(lab + a, 2) + 14;
    if (hot) rectF(pal[2], x - 3, HUDH, 24 + textW(b, 2), 19); ctx.drawImage(Spr.get('bag', pal), x - 1, HUDH + 1); x += 18; T2(b, x, HUDH + 3, hot ? 0 : me.pouch ? 2 : 1, 2, pal); x += textW(b, 2) + 10; if (me.key === 'vault') { ctx.drawImage(Spr.get('key', pal, { k: 'vault' }), x, HUDH + 1); x += 20; }
    R.vaults.forEach((v, i) => Vaults.lock(v, x + i * 15, HUDH + 3, pal)); x += 48; if (crown) { ctx.drawImage(Spr.get('crown', pal), x, HUDH + 1); T2(crown, x + 19, HUDH + 3, 2, 2, pal); }
  },
  // under each name on the results page
  line: p => 'BEST DEPOSIT ' + p.bestDep + '   BAGS STOLEN ' + p.stolen + '   VAULTS OPENED ' + p.opened + (G.rush.jackpot === p.id ? '   JACKPOT' : '') + (p.pouch ? '   NOT BANKED ' + p.pouch : ''),
  menu: () => !!(G.rush && G.rush.met && !G.over)
});
