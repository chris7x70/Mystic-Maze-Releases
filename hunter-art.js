'use strict';
// ===== Monster Hunter: pictures, the line at the top, and the Grand Appraisal. Three colours and square pixels, as everywhere =====
// Every state has a shape of its own as well as a colour: outline = Mystic, ticks in the bar = the threshold, crystal overhead = ready to catch.
D.mcrystal = g => { g.r(0, 4, 0, 8, 16); g.r(0, 2, 3, 12, 10); g.r(2, 6, 1, 4, 14); g.r(2, 4, 3, 8, 10); g.r(2, 3, 5, 10, 6); g.r(0, 6, 4, 4, 8); g.r(0, 5, 6, 6, 4); g.r(1, 6, 5, 1, 5); g.r(1, 9, 9, 1, 2); };
const preyPics = new Map(), gemPics = new Map();
const sprMark = (q, art, y0, a, b) => art.split('|').forEach((row, j) => { for (let i = 0; i < 8; i++) if (row[i] !== '.') { q.fillStyle = row[i] === '1' ? b : a; q.fillRect(1 + i, y0 + j, 1, 1); q.fillRect(16 - i, y0 + j, 1, 1); } });
// 18 by 18: the native monster in a bright outline, a legendary with its own mark
function preyPic(n, pal, line, f) {
  const key = n + '|' + pal.join() + line + f; let s = preyPics.get(key); if (s) return s; if (preyPics.size > 220) preyPics.clear(); const S = SPECIES[n]; s = document.createElement('canvas'); s.width = s.height = 18; const q = s.getContext('2d'); q.imageSmoothingEnabled = false;
  if (line) { const o = Spr.get('m_' + S.base, [line, line, line], { f }); for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) q.drawImage(o, x, y, 16, 16); } q.drawImage(Spr.get('m_' + S.base, pal, { f }), 1, 1, 16, 16);
  if (S.mark) { const y = { fangs: 9, shell: 8, orb: 1, moon: 2, wings: 5, rays: 0, plates: 4 }[S.mark] || 0; for (const [x, z] of [[1, 0], [-1, 0], [0, 1]]) { q.save(); q.translate(x, z); sprMark(q, HUNTMARK[S.mark], y, pal[0], pal[0]); q.restore(); } sprMark(q, HUNTMARK[S.mark], y, pal[2], pal[1]); }
  preyPics.set(key, s); return s;
}
// a band of light running across the body, eight steps from corner to corner: cut to the shape of the monster itself
const sheenPics = new Map();
function sheenPic(n, pal, f, k) {
  const key = n + '|' + pal[2] + f + k; let s = sheenPics.get(key); if (s) return s; if (sheenPics.size > 400) sheenPics.clear(); s = document.createElement('canvas'); s.width = s.height = 18; const q = s.getContext('2d'); q.drawImage(preyPic(n, pal, pal[2], f), 0, 0); const d = q.getImageData(0, 0, 18, 18), o = d.data, at = k * 5 - 2, [r, g, b] = [1, 3, 5].map(i => parseInt(pal[2].substr(i, 2), 16));
  for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) { const i = (y * 18 + x) * 4, e = Math.abs(x + y - at); if (!o[i + 3] || e > 3) { o[i + 3] = 0; continue; } const w = e < 2; o[i] = w ? 255 : r; o[i + 1] = w ? 255 : g; o[i + 2] = w ? 255 : b; } q.putImageData(d, 0, 0); sheenPics.set(key, s); return s;
}
// a twinkle: opens from a point to a star with long arms and closes again. u 0..1
function twinkle(x, y, u, big, pal) { const s = Math.sin(u * 3.1416), L = Math.round(s * (big ? 5 : 3)); if (L < 1) { if (s > .2) rectF(pal[2], x, y, 1, 1); return; } rectF(pal[2], x - L, y, L * 2 + 1, 1); rectF(pal[2], x, y - L, 1, L * 2 + 1); if (L > 1) { rectF('#ffffff', x - 1, y, 3, 1); rectF('#ffffff', x, y - 1, 1, 3); if (big && L > 3) for (const a of [-1, 1]) for (const b of [-1, 1]) rectF(pal[2], x + a * 2, y + b * 2, 1, 1); } }
// 26 by 26. One: its emblem in the heart. Two: both emblems circling. Three or more: small stars together. Dark flecks in the rim: ordinary monsters came along
function gemPic(sp, ord, pal) {
  const key = sp.join('.') + '|' + Math.min(6, ord) + pal.join(); let s = gemPics.get(key); if (s) return s; if (gemPics.size > 160) gemPics.clear(); s = document.createElement('canvas'); s.width = s.height = 26; const q = s.getContext('2d'), r = (c, x, y, w, h) => { q.fillStyle = pal[c]; q.fillRect(x, y, w, h); };
  const half = y => Math.floor(y < 7 ? 3 + y * 1.2 : y < 18 ? 11 : 11 - (y - 18) * 1.2); for (let y = 0; y < 26; y++) { const h = half(y); r(2, 13 - h, y, h * 2, 1); } for (let y = 2; y < 24; y++) { const h = half(y) - 2; if (h > 0) r(0, 13 - h, y, h * 2, 1); }
  r(1, 4, 8, 1, 9); r(1, 21, 8, 1, 9); r(1, 9, 3, 8, 1); r(1, 9, 22, 8, 1);
  const put = (name, x, y, k) => { const G_ = GLYPH[name].split('|'), X = Math.round(x - G_[0].length * k / 2), Y = Math.round(y - G_.length * k / 2); G_.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1' || row[i] === '2') r(+row[i], X + i * k, Y + j * k, k, k); }); };
  if (sp.length === 1) { const g = GLYPH[SPECIES[sp[0]].glyph].split('|'); put(SPECIES[sp[0]].glyph, 13, 13, g[0].length <= 6 && g.length <= 7 ? 2 : 1); if (SPECIES[sp[0]].rare === 3) { r(2, 12, 3, 2, 2); r(2, 12, 21, 2, 2); } }
  else if (sp.length === 2) { put(SPECIES[sp[0]].glyph, 9, 9, 1); put(SPECIES[sp[1]].glyph, 17, 17, 1); for (const [x, y] of [[15, 5], [18, 8], [7, 17], [10, 20]]) r(1, x, y, 2, 1); }
  else { for (const [x, y] of [[13, 7], [8, 15], [18, 15]]) { r(2, x - 1, y - 2, 2, 5); r(2, x - 3, y, 6, 1); } r(1, 12, 11, 2, 2); for (let i = 3; i < Math.min(7, sp.length); i++) r(2, 8 + (i - 3) * 3, 20, 2, 2); }
  const rim = [[2, 9], [21, 14], [5, 20], [17, 2], [3, 15], [21, 7]]; for (let i = 0; i < Math.min(6, ord); i++) { const [x, y] = rim[i]; r(0, x, y, 3, 3); r(1, x + 1, y + 1, 1, 1); } gemPics.set(key, s); return s;
}
const names = sp => { const n = new Map(); sp.forEach(s => n.set(s, (n.get(s) || 0) + 1)); return [...n].map(([s, k]) => SPECIES[s].name + (k > 1 ? ' X' + k : '')).join(', '); };
const thousands = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const paled = () => typeof plainLook === 'function' && plainLook();

Object.assign(Hunter, {
  ring(x, y, r, c, gap) { const n = Math.round(r * 1.6); ctx.fillStyle = c; for (let i = 0; i < n; i++) if (!gap || (i + (Realms.still() ? 0 : Math.floor(G.time * 8))) % 4 < 2) { const a = i / n * 6.2832; ctx.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 2, 2); } },
  mini(x, y, c) { x = Math.round(x); y = Math.round(y); rectF(G.pal[0], x - 4, y - 6, 9, 12); rectF(c, x - 1, y - 5, 3, 10); rectF(c, x - 3, y - 2, 7, 4); rectF(c, x - 2, y - 3, 5, 6); rectF(G.pal[0], x, y - 2, 1, 4); },
  // under everybody's feet: where a held crystal would land, where thrown ones will, and crystals that did not take
  ground() {
    const H = G.hunt, pal = G.pal, me = G.players[G.me || 0], on = Realms.still() ? 1 : Math.floor(G.time * 6) % 2;
    if (!G.over && me && me.alive && me.aimT > 0 && !(G.follow !== undefined && G.follow !== (G.me || 0))) {
      const q = Hunter.path(me, aimOf(me), Hunter.throwFar(me)), l = Math.hypot(q.x - me.x, q.y - me.y); for (let i = 10; i < l; i += 7) { const X = Math.round(me.x + (q.x - me.x) * i / l), Y = Math.round(me.y + (q.y - me.y) * i / l); rectF(pal[0], X - 2, Y - 2, 4, 4); rectF(pal[2], X - 1, Y - 1, 2, 2); }
      Hunter.ring(q.x, q.y, HUNT.radius, pal[2], true); const X = Math.round(q.x), Y = Math.round(q.y); rectF(pal[2], X - 5, Y - 1, 4, 2); rectF(pal[2], X + 1, Y - 1, 4, 2); rectF(pal[2], X - 1, Y - 5, 2, 4); rectF(pal[2], X - 1, Y + 1, 2, 4);
    }
    for (const t of H.throws) { Hunter.ring(t.x, t.y, HUNT.radius, G.pcolors ? PCOL[t.p] : pal[2], false); }
    for (const d of H.duds) if (on || d.t > .4) { rectF(pal[1], d.x - 4, d.y - 2, 3, 3); rectF(pal[1], d.x + 2, d.y - 3, 2, 4); rectF(pal[2], d.x - 1, d.y + 2, 3, 2); }
    for (const it of G.items) if (it.type === 'mcrystal') { const r = on ? 10 : 9, x = Math.round(it.x), y = Math.round(it.y); rectF(pal[2], x - r, y - 1, 2, 2); rectF(pal[2], x + r - 2, y - 1, 2, 2); }
  },
  // over everybody: the crystal in flight and the binding
  air() {
    const H = G.hunt, pal = G.pal;
    for (const t of H.throws) { const u = clamp(1 - t.t / HUNT.flight, 0, 1), x = t.x0 + (t.x - t.x0) * u, y = t.y0 + (t.y - t.y0) * u - Math.sin(u * 3.1416) * 16; Hunter.mini(x, y - 4, pal[2]); }
    for (const b of H.binds) {
      const u = clamp(1 - b.t / HUNT.bind, 0, 1); if (b.t > 0) {
        for (const e of b.parts) { const k = 1 - u * u, x = b.x + (e.x - b.x) * k, y = b.y + (e.y - b.y) * k - u * 4, s = Math.max(3, Math.round((e.my !== undefined && SPECIES[e.my].rare === 3 ? 24 : 16) * (1 - u * .75))); if (!Realms.still()) for (let i = 1; i < 5; i++) rectF(pal[e.my !== undefined ? 2 : 1], b.x + (x - b.x) * i / 5, b.y + (y - b.y) * i / 5, 2, 2); ctx.drawImage(e.my !== undefined ? preyPic(e.my, pal, pal[2], 0) : Spr.get('m_' + e.id, pal, { f: 0 }), Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
        Hunter.ring(b.x, b.y, HUNT.radius * (1 - u) + 5, pal[2], false); Hunter.mini(b.x, b.y, pal[2]);
      } else { const v = clamp(-b.t / .7, 0, 1), y = b.y - 12 - v * 16; ctx.drawImage(gemPic(b.sp, b.ord, pal), Math.round(b.x - 13), Math.round(y - 13)); if (!b.ord && !Realms.still()) for (let i = 0; i < (b.sp.length > 1 ? 10 : 6); i++) { const a = i * 6.283 / (b.sp.length > 1 ? 10 : 6), r = 14 + v * 14; rectF(pal[2], b.x + Math.cos(a) * r, y + Math.sin(a) * r, 2, 2); } }
    }
  },
  mirage(f) { if (Math.floor(f.t * 14) % 2 && !Realms.still()) return; const p = G.pal; ctx.drawImage(Spr.get('m_' + f.id, [p[1], p[0], p[1]], { f: 0 }), Math.round(f.x - 8), Math.round(f.y - 9)); },
  drawPrey(e) {
    const S = SPECIES[e.my], pal = G.pal, still = Realms.still(), low = Hunter.ready(e), big = S.rare === 3, on = still ? 1 : Math.floor(G.time * (low ? 7 : 2.5)) % 2;
    if (e.tele && e.st === 'warn') for (const [a, b] of e.tele) { rectF(pal[1], a * TS, b * TS, TS, 1); rectF(pal[1], a * TS, b * TS + 15, TS, 1); rectF(pal[1], a * TS, b * TS, 1, TS); rectF(pal[1], a * TS + 15, b * TS, 1, TS); if (Math.floor(G.time * 14) % 2) rectF(pal[1], a * TS + 3, b * TS + 3, 10, 10); }
    let P = pal; if (e.flash > 0) P = [pal[2], pal[0], pal[1]]; else if (e.frz > 0) P = [pal[0], pal[2], pal[2]]; const z = big ? 27 : 18, bob = BEST[S.base].fly && !still ? Math.round(Math.sin(G.time * 8 + e.x)) : 0, x = Math.round(e.x), y = Math.round(e.y) - (big ? 5 : 1) + bob, pic = preyPic(e.my, P, still || paled() ? pal[2] : pal[2], e.f || 0), sh = e.st === 'warn' ? Math.floor(G.time * 30) % 2 : 0;
    const seed = (e.mid || 0) * 1.7 + e.my, put = q => { if (e.dir === 3) { ctx.save(); ctx.translate(x + (z >> 1), y - (z >> 1)); ctx.scale(-1, 1); ctx.drawImage(q, 0, 0, z, z); ctx.restore(); } else ctx.drawImage(q, x - (z >> 1) + sh, y - (z >> 1), z, z); };
    if (S.rare >= 1) { const m = S.rare >= 3 ? 22 : S.rare === 2 ? 16 : 10, R = z * .72 + (still ? 0 : Math.sin(G.time * 3 + seed) * 1.5); for (let i = 0; i < m; i++) { const a = i * 6.2832 / m - (still ? 0 : G.time * .9), out = S.rare >= 2 && i % 2 ? 3 : 0; rectF(pal[i % 3 ? 1 : 2], Math.round(x + Math.cos(a) * (R + out)), Math.round(y + Math.sin(a) * (R + out) * .86), out ? 1 : 2, out ? 1 : 2); } }   // a halo, for the uncommon and up
    put(pic); if (!still && !paled()) { const k = Math.floor((G.time * (.75 + S.rare * .12) + seed) % 1 * 14); if (k < 8 && !(e.flash > 0)) put(sheenPic(e.my, pal, e.f || 0, k)); }
    if (e.brace > 0) { const r = (z >> 1) + 3; rectF(pal[2], x - r, y - 5, 2, 10); rectF(pal[2], x + r - 2, y - 5, 2, 10); rectF(pal[2], x - 5, y - r, 10, 2); }
    const n = S.rare * 2 + (paled() ? 3 : 5); for (let i = 0; i < n; i++) { const T_ = still ? .5 : G.time * (.9 + i % 3 * .22) + i * .618 + seed, cyc = Math.floor(T_), a = (cyc * 2.4 + i * 1.9 + seed) % 6.283, R = z * (.46 + ((cyc * 7 + i * 3) % 5) * .07); twinkle(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R * .9), still ? .5 : T_ % 1, i % 3 === 0, pal); }   // stars opening and closing all over it, more of them for rarer kinds
    const top = y - (z >> 1) - 5, w = big ? 26 : 16; if (e.hp < e.maxhp) { rectF(pal[0], x - w / 2 - 1, top - 1, w + 2, 5); rectF(pal[low ? 2 : 1], x - w / 2, top, Math.max(1, Math.round(w * e.hp / e.maxhp)), 3); rectF(pal[2], x, top - 1, 1, 5); }   // the tick is the threshold
    if (low) { const Y = top - 9 - (still ? 0 : on); Hunter.mini(x, Y, pal[2]); const r = (z >> 1) + 2; for (const a of [-1, 1]) for (const b of [-1, 1]) { rectF(pal[2], x + a * r - (a > 0 ? 4 : 0), y + b * r, 5, 1); rectF(pal[2], x + a * r, y + b * r - (b > 0 ? 4 : 0), 1, 5); } }
    else if (e.st === 'warn') { rectF(pal[2], x - 1, top - 9, 3, 4); rectF(pal[2], x - 1, top - 4, 3, 2); }
  },
  // arrows only to empty crystals, and only for a warrior who has none. A legendary is told by its corner of the maze, never by an arrow
  marks() { const me = G.players[G.follow !== undefined ? G.follow : G.me || 0]; if (!me || me.xtal > 0) return []; return G.items.filter(i => i.type === 'mcrystal').sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, 2).map(i => [i.x, i.y]); },
  tip(me) {
    const H = G.hunt; if (G.stage && H.met) return 'CRYSTALS ARE APPRAISED AT THE END. HUNT ON, OR FINISH IN THE MENU'; if (H.legend) return 'A LEGENDARY ' + SPECIES[H.legend.sp].name + ' ROAMS THE ' + SECTOR[H.legend.sec];
    const L = G.enemies.filter(e => e.my !== undefined && Math.hypot(e.x - me.x, e.y - me.y) < 9 * TS); if (L.some(Hunter.ready)) { const e = L.find(Hunter.ready); if (!(me.xtal > 0)) return 'IT IS WEAK! FIND AN EMPTY CRYSTAL'; return Hunter.company(e, 40).length ? 'WEAK! DRAW THE OTHERS AWAY FIRST FOR A PURE CRYSTAL' : 'WEAK! HOLD USE TO AIM, LET GO TO THROW'; }
    if (L.length) return 'A MYSTIC MONSTER: WEAKEN IT TO HALF. DO NOT KILL IT'; return G.stage ? 'BOUNTY AND CRYSTALS TOGETHER MUST REACH ' + G.goal.need : 'FIGHT FOR BOUNTY. CATCH MYSTICS FOR THE GRAND APPRAISAL';
  },
  // bounty and streak, the empty crystals in the bag, the filled ones, and never what those are worth
  hud(me) {
    const pal = G.pal, H = G.hunt, full = hudFull(), a = G.stage ? Hunter.shared() + '/' + G.goal.need : String(me.ms || 0), mul = me.streak >= 3 ? 'X' + (me.streak >= 10 ? 2 : me.streak >= 5 ? 1.5 : 1.25) : me.streak ? '+' + me.streak : '', c = String(G.stage ? Hunter.caught() : me.sec || 0), lab = full ? 'BOUNTY ' : '';
    const w = 8 + textW(lab + a, 2) + (mul ? textW(mul, 2) + 8 : 0) + 14 + HUNT.cap * 13 + 12 + 18 + textW(c, 2) + 6, x0 = Math.round((VW - w) / 2); let x = x0; rectF(pal[0], x, HUDH, w, 19); x += 6; T2(lab + a, x, HUDH + 3, 2, 2, pal); x += textW(lab + a, 2); if (mul) { x += 8; T2(mul, x, HUDH + 3, 1, 2, pal); x += textW(mul, 2); } x += 16;
    for (let i = 0; i < HUNT.cap; i++) { const X = x + i * 13; if (i < (me.xtal || 0)) Hunter.mini(X + 3, HUDH + 9, pal[2]); else { rectF(pal[1], X + 2, HUDH + 5, 3, 1); rectF(pal[1], X + 2, HUDH + 13, 3, 1); rectF(pal[1], X, HUDH + 7, 1, 5); rectF(pal[1], X + 6, HUDH + 7, 1, 5); } } x += HUNT.cap * 13 + 8; rectF(pal[1], x - 6, HUDH + 3, 1, 13);
    rectF(pal[2], x, HUDH + 3, 13, 13); rectF(pal[0], x + 2, HUDH + 5, 9, 9); rectF(pal[2], x + 5, HUDH + 6, 3, 7); rectF(pal[2], x + 4, HUDH + 8, 5, 3); x += 18; T2(c, x, HUDH + 3, 2, 2, pal);
    let y = HUDH + 21; if (G.stage && Hunter.caught() && full) { const t = 'APPRAISAL REQUIRED'; rectF(pal[0], VW / 2 - textW(t, 1) / 2 - 4, y, textW(t, 1) + 8, 11); T2(t, VW / 2, y + 2, 1, 1, pal, 'c'); y += 13; }
    if (G.banner) y = Math.max(y, OY + 62);   // the alert has this place first
    const n = H.note; if (n && (n.p === me.id || G.stage) && G.time - n.at < HUNT.note && !G.over) { const t = Hunter.kind(n.sp, n.ord) + (n.bond ? '  RESONANCE' : ''), u = names(n.sp) + '   PURITY ' + Math.round(Hunter.purity(n.ord) * 100) + '%', W = Math.max(textW(t, 2), textW(u, 1)) + 52; rectF(pal[2], VW / 2 - W / 2, y, W, 36); rectF(pal[0], VW / 2 - W / 2 + 2, y + 2, W - 4, 32); ctx.drawImage(gemPic(n.sp, n.ord, pal), Math.round(VW / 2 - W / 2 + 7), y + 5); T2(t, VW / 2 + 15, y + 6, 2, 2, pal, 'c'); T2(u, VW / 2 + 15, y + 24, 1, 1, pal, 'c'); }
  },

  // ---------- the Grand Appraisal: the same crystals on every screen, opened from the least to the best ----------
  seat: r => !G.stage || G.players[r.p].team === 0 && !(G.players[r.p].out && !r.total && !r.n),
  // one page for each crystal, then one for those nobody caught. It turns by itself, slowly, until somebody turns it by hand
  show_() {
    const R = G.hunt.result; if (Hunter.A && Hunter.A.id === R.id && Hunter.A.of === R.rows.length) return Hunter.A; const L = R.show.filter(r => !G.stage || G.players[r.p].team === 0), steps = L.map(r => [r]); if (R.wild && R.wild.length) steps.push({ wild: R.wild });
    return Hunter.A = { id: R.id, of: R.rows.length, steps, i: -1, top: -1, t0: U.menuT, hand: false, heard: -1, gone: false, pos: {} };
  },
  showing: () => !Hunter.show_().gone,
  span(A) { const S = A.steps[A.i]; return A.hand ? HUNT.hand : A.i < 0 ? 1.8 : S.wild ? HUNT.wild : HUNT.shake + HUNT.show[Math.max(...S[0].sp.map(s => SPECIES[s].rare))]; },
  turn(i, hand) { const A = Hunter.A; A.i = clamp(i, -1, A.steps.length); A.t0 = U.menuT; A.fresh = A.i > A.top; A.top = Math.max(A.top, A.i); A.hand = !!hand; },
  // which page is open, whether its crystal has opened yet, and how far its value has been counted
  beat() {
    const A = Hunter.show_(), n = A.steps.length; if (A.i < n && U.menuT - A.t0 > Hunter.span(A)) Hunter.turn(A.i + 1, false); const s = U.menuT - A.t0, k = A.i, old = k >= 0 && k < n && !A.fresh;
    return { A, k, open: old || s > HUNT.shake, u: old ? 1 : clamp(s / HUNT.shake, 0, 1), sum: old ? 1 : clamp((s - HUNT.shake) / .7, 0, 1), s, done: k >= n };
  },
  // A opens the crystal at once, then turns the page; LEFT and RIGHT turn it too; B goes to the outcome
  next() { const { A, k, open, done } = Hunter.beat(); if (done) return; if (k >= 0 && !open && !A.steps[k].wild) { A.t0 = U.menuT - HUNT.shake - .01; A.hand = true; return; } Hunter.turn(k + 1, true); sfx('menu'); },
  back() { const { A, k } = Hunter.beat(); if (k > 0) { Hunter.turn(k - 1, true); sfx('menu'); } },
  skip() { const { A, done } = Hunter.beat(); if (!done) { Hunter.turn(A.steps.length, true); sfx('ok'); } },
  press() { const { A, done } = Hunter.beat(); if (!done) return Hunter.next(); A.gone = true; if (G.stage) return stageOver(); if (!(G.quick && U.series && U.series.n > 1)) leaveResults(); else sfx('ok'); },
  // the page of those that were out there and not caught
  wild(L) {
    const pal = G.pal; T2('OUT THERE, BUT NOT CAUGHT', VW / 2, 62, 1, 2, pal, 'c'); const n = Math.min(12, L.length), cols = Math.min(6, n), w = 112, x0 = VW / 2 - cols * w / 2;
    L.slice(0, 12).forEach((q, i) => { const S = SPECIES[q.sp], x = x0 + i % 6 * w + w / 2, y = 82 + (i / 6 | 0) * 66, z = n > 6 ? 34 : 60; ctx.drawImage(preyPic(q.sp, pal, pal[2], 0), Math.round(x - z / 2), y, z, z); T2(S.name, x, y + z + 3, 2, 1, pal, 'c'); T2(RARITY[S.rare].name, x, y + z + 13, 1, 1, pal, 'c'); T2(q.f === 2 ? 'SLAIN' : 'GOT AWAY', x, y + z + 23, q.f === 2 ? 1 : 2, 1, pal, 'c'); });
  },
  appraisal() {
    const { A, k, u, sum: cnt, open: isOpen, done } = Hunter.beat(), v = done ? Verdict.of(G) : null, R = G.hunt.result, pal = v ? Verdict.pal(v.kind) : G.pal, still = Realms.still(), rows = R.rows.filter(Hunter.seat), at = {}, seen = {}; rows.forEach(r => { at[r.p] = r.bounty; seen[r.p] = []; });
    for (let i = 0; i <= Math.min(A.top, A.steps.length - 1); i++) if (!A.steps[i].wild) for (const c of A.steps[i]) { const now = i === k && i === A.top; if (now && !isOpen) continue; seen[c.p].push(c); at[c.p] += c.v * (now ? cnt : 1); }
    if (A.top >= A.steps.length) rows.forEach(r => at[r.p] = r.total); if (k > A.heard && k < A.steps.length && isOpen) { A.heard = k; const c = A.steps[k][0]; if (c) sfx(c.sp.some(s => SPECIES[s].rare === 3) ? 'win' : c.sp.length > 1 && !c.ord ? 'unlock' : 'gem'); } else if (done && A.heard !== 999) { A.heard = 999; sfx('win'); }
    if (v) { const t = Verdict.time(); Verdict.back(v.kind, t); Verdict.word(v, t, 16, 8); } else { rectF(pal[0], 0, 0, VW, VH); box(20, 6, 728, 532, pal); T2('THE GRAND APPRAISAL', VW / 2, 22, 2, 4, pal, 'c'); }
    // the crystal under the glass, or the outcome
    const M = G.stage ? rows.reduce((a, r) => a + at[r.p], 0) : 0;
    if (k < 0) { T2('ORDINARY BOUNTY', VW / 2, 116, 2, 3, pal, 'c'); T2(R.show.length ? 'THE CRYSTALS WILL NOW BE OPENED' : 'NO CRYSTAL WAS SECURED', VW / 2, 154, 1, 2, pal, 'c'); }
    else if (!done && A.steps[k].wild) Hunter.wild(A.steps[k].wild);
    else if (!done) {
      const S = A.steps[k], c = S[S.length - 1], open = isOpen, big = c.sp.some(s => SPECIES[s].rare === 3), X = 150, Y = 146, col = G.pcolors ? PCOL[c.p] : pal[2];
      {
        const z = 104, sh = !open && !still ? Math.round(Math.sin(U.menuT * 45) * (1 + u * 2)) : 0; if (open && (big || c.bond && !c.ord || c.sp.length > 2) && !still) { const n = big ? 16 : 10, r = 62 + cnt * 34; for (let i = 0; i < n; i++) { const a = i * 6.283 / n + (big ? 0 : U.menuT), q = Math.min(r, 74 + i % 2 * 12); rectF(pal[i % 2 + 1], X + Math.cos(a) * q - 2, Y + Math.sin(a) * q * .85 - 2, 5, 5); } } ctx.drawImage(gemPic(open ? c.sp : [c.sp[0]], open ? c.ord : 0, pal), X - z / 2 + sh, Y - z / 2, z, z); if (!open) { rectF(pal[0], X - 26, Y - 26, 52, 52); T2('?', X, Y - 14, 2, 4, pal, 'c'); }
        rectF(col, 260, 78, 14, 14); T2('P' + (c.p + 1) + ' ' + CLASSES[c.cls].name, 282, 78, 2, 2, pal); if (open) { const nm = names(c.sp), one = SPECIES[c.sp[0]]; T2(nm, 260, 102, 2, textW(nm, 3) < 320 ? 3 : textW(nm, 2) < 320 ? 2 : 1, pal); T2(Hunter.kind(c.sp, c.ord), 260, 134, 1, 2, pal); T2((c.sp.length === 1 ? RARITY[one.rare].name + '   ' : '') + 'PURITY ' + Math.round(Hunter.purity(c.ord) * 100) + '%' + (c.ord ? ' (' + c.ord + ' ORDINARY)' : '') + (c.bond ? '   RESONANCE +15%' : ''), 260, 158, 1, 1, pal); T2('+' + thousands(c.v), 260, 176, 2, 4, pal); const m = Math.min(6, c.sp.length), cols = m === 1 ? 1 : m < 5 ? 2 : 3, z2 = m === 1 ? 126 : m === 2 ? 72 : m < 5 ? 62 : 48, hop = still || cnt >= 1 ? 0 : Math.round(Math.sin(cnt * 3.14) * 6); c.sp.slice(0, 6).forEach((s, i) => ctx.drawImage(preyPic(s, pal, pal[2], 0), Math.round(650 - cols * z2 / 2 + i % cols * z2), Math.round(136 - Math.ceil(m / cols) * z2 / 2 + (i / cols | 0) * z2 - hop), z2, z2)); }
      }
      T2('CRYSTAL ' + (k + 1) + ' OF ' + R.show.filter(r => !G.stage || G.players[r.p].team === 0).length, 716, 208, 2, 1, pal, 'r');
    } else if (G.stage) { const ok = G.stageWin; T2(ok ? 'THE GOAL IS MET!' : G.why || 'THE HUNT IS LOST', VW / 2, 96, 2, ok ? 4 : fitK(G.why || 'THE HUNT IS LOST', 680, 2), pal, 'c'); T2(thousands(M) + ' OF ' + thousands(G.goal.need), VW / 2, 144, 2, 4, pal, 'c'); }
    else { const w = G.winner; T2(w ? 'P' + (w.id + 1) + ' ' + CLASSES[w.cls].name + ' WINS THE HUNT' : 'THE HUNT IS SHARED', VW / 2, 90, 2, 3, pal, 'c'); const c = R.show[R.show.length - 1]; if (c) { ctx.drawImage(gemPic(c.sp, c.ord, pal), 90, 128, 78, 78); T2('BEST CRYSTAL OF THE HUNT', 190, 138, 1, 2, pal); T2(names(c.sp), 190, 162, 2, fitK(names(c.sp), 510, 2), pal); T2('P' + (c.p + 1) + '   ' + thousands(c.v), 190, 186, 2, 2, pal); } }
    // the standings move as the totals grow
    const order = rows.slice().sort((a, b) => Math.round(at[b.p]) - Math.round(at[a.p]) || a.p - b.p), hgt = 64, y0 = 226; order.forEach((r, i) => { const want = y0 + i * hgt, was = A.pos[r.p]; A.pos[r.p] = was === undefined || still || done && Math.abs(was - want) < 1 ? want : was + (want - was) * .18; });
    for (const r of rows) {
      const y = Math.round(A.pos[r.p]), p = G.players[r.p], i = order.indexOf(r), L = seen[r.p], place = done && G.hunt.places ? G.hunt.places[r.p] : 1 + order.filter(q => Math.round(at[q.p]) > Math.round(at[r.p])).length; rectF(pal[done && place === 1 && !G.stage ? 2 : 1], 40, y, 688, 60); rectF(pal[0], 43, y + 3, 682, 54); rectF(G.pcolors ? PCOL[r.p] : pal[2], 50, y + 9, 8, 42);
      T2((G.stage ? '' : place + '. ') + 'P' + (r.p + 1) + ' ' + CLASSES[p.cls].name, 70, y + 9, 2, 2, pal); T2('BOUNTY ' + thousands(r.bounty) + (L.length ? '   CRYSTALS ' + thousands(at[r.p] - r.bounty) : ''), 70, y + 34, 1, 1, pal); T2(thousands(at[r.p]), 716, y + 16, 2, 4, pal, 'r'); const show = L.slice(-7); show.forEach((c, j) => ctx.drawImage(gemPic(c.sp, c.ord, pal), 316 + j * 32, y + 16, 28, 28)); if (L.length > 7) T2('+' + (L.length - 7), 544, y + 26, 1, 1, pal);
    }
    const kept = G.hunt.kept, client = typeof LAN !== 'undefined' && LAN.role === 'client'; if (done && kept && (kept.fresh.length || kept.feats.length)) { const t = kept.feats.length ? 'ACHIEVEMENT: ' + kept.feats.join(', ') : 'NEW IN YOUR COLLECTION: ' + names(kept.fresh); T2(t, VW / 2, 486, 2, fitK(t, 690, 2), pal, 'c'); } if (!done) T2('A: NEXT   LEFT: BACK   B: TO THE RESULT', VW / 2, 508, 1, 2, pal, 'c'); else if (!client) T2('A: CONTINUE' + (G.stage ? '' : '   B: MYSTIC COLLECTION') + (A.steps.length ? '   LEFT: LOOK AGAIN' : ''), VW / 2, 508, 1, 2, pal, 'c');
  }
});
