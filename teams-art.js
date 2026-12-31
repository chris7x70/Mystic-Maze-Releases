'use strict';
// ===== Fellowships on screen: who is who, the leaderboard, the introduction and the final standings =====
const TALLY = { each: 1.1, count: .8, wait: .4 };   // seconds between two places; for a score to count up; before the first
// a shape for each side, for eyes that do not tell the colors apart: diamond, square, triangle, circle
const MARKS = ['0010001110111110111000100', '1111111111111111111111111', '0010000100011100111011111', '0111011111111111111101110',
  '0010000100111110010000100', '1000101010001000101010001', '0111010001100011000101110', '1111101110011100010000100', '1111100000111110000011111'];
Object.assign(Teams, {
  pics: new Map(),   // every badge is kept as a picture: with twelve warriors they are drawn a dozen times a frame
  bits(s, n, x, y, z, col) {
    const k = s + n + col + z; let c = Teams.pics.get(k);
    if (!c) { if (Teams.pics.size > 120) Teams.pics.clear(); c = document.createElement('canvas'); c.width = n * z; c.height = Math.ceil(s.length / n) * z; const q = c.getContext('2d'); q.fillStyle = col; for (let i = 0; i < s.length; i++) if (s[i] === '1') q.fillRect(i % n * z, Math.floor(i / n) * z, z, z); Teams.pics.set(k, c); }
    ctx.drawImage(c, Math.round(x), Math.round(y));
  },
  mark(t, x, y, z, col) { Teams.bits(MARKS[hueOf(t)], 5, x, y, z, col || PCOL[hueOf(t)]); },
  crest(q, x, y, z, col) { if (q.her) return Heraldry.mark(q.her, x, y, 9 * z); const f = FELLOWSHIPS.find(f => f.id === q.id); if (f) Teams.bits(f.crest, 9, x, y, z, col); else Teams.mark(Math.max(0, G.teams.indexOf(q)), x + 2 * z, y + 2 * z, z, col); },
  // a Fellowship's name beside its arms: two lines large if they fit, else up to three small
  title(name, x, y, w, pal) {
    const wrapAt = most => name.split(' ').reduce((L, word) => { if (L.length && (L[L.length - 1] + ' ' + word).length <= most) L[L.length - 1] += ' ' + word; else L.push(word); return L; }, []);
    let k = 2, L = wrapAt(Math.floor(w / 12)); if (L.length > 2 || L.some(t => t.length * 12 > w)) { k = 1; L = wrapAt(Math.floor(w / 6)); }
    L.slice(0, 3).forEach((t, i) => T2(t, x + w / 2, y + i * (k > 1 ? 17 : 11), 0, k, pal, 'c'));
  },
  face(p, x, y, z, col) { const pal = G.pal; ctx.drawImage(Spr.get('warrior', [pal[0], col || colOf(p), pal[2]], { cls: p.cls, cos: p.cos || 0, dir: 2, frame: Realms.still() ? 0 : Math.floor(U.menuT * 3) % 2 }), Math.round(x), Math.round(y), z, z); },
  // what stands where a fallen warrior's health was
  down: p => p.benched ? 'RESTING' : p.jail >= 0 ? 'LOCKED UP' : p.out ? 'NO LIVES LEFT' : 'BACK IN ' + Math.max(1, Math.ceil(p.respawnT || 0)),
  // over every warrior but the one you play: health in the color of the side. Over yours: a white arrow
  tag(p, me) {
    const x = Math.round(p.x), y = Math.round(p.y); if (p === me) { const h = Realms.still() ? 0 : Math.round(Math.abs(Math.sin(G.time * 4)) * 3); for (let k = 0; k < 6; k++) { rectF('#000', x - 7 + k, y - 32 - h + k, 15 - k * 2, 2); } for (let k = 0; k < 5; k++) rectF('#fff', x - 5 + k, y - 31 - h + k, 11 - k * 2, 1); return; }
    rectF('#000', x - 16, y - 23, 8, 7); Teams.mark(p.team, x - 15, y - 22, 1, colOf(p)); rectF('#000', x - 8, y - 21, 17, 4); rectF('#4a4a50', x - 7, y - 20, 15, 2); rectF(p.hp < p.maxhp * .3 && Math.floor(G.time * 6) % 2 ? '#fff' : colOf(p), x - 7, y - 20, Math.max(1, Math.round(15 * clamp(p.hp / p.maxhp, 0, 1))), 2);
  },
  // under the clock: the four scores in order, then the three altars
  strip(p) {
    const pal = G.pal, L = G.teams.map((q, t) => t).sort((a, b) => G.teams[a].place - G.teams[b].place), me = p.team, split = splitOn(), z = split ? 1 : 2, cw = L.map(t => textW(String(G.teams[t].pts), z) + 22), n = Royale.held(p), gain = n ? '+' + ROYALE.rate[n] : '', gw = gain ? textW(gain, z) + 8 : 0, cap = G.teams[me].lives !== undefined, gap = Teams.gap(me), chase = cap ? String(G.teams[me].lives) : G.teams.some(q => q.pts) ? Teams.chase(gap) : '', hw = cap ? textW(chase, z) + 18 : chase ? textW(chase, 1) + 10 : 0, bw = 32;
    const w = cw.reduce((a, b) => a + b, 0) + gw + hw + (G.royale ? 3 * bw : 0) + 14, y = HUDH; let x = Math.round((VW - w) / 2); rectF(pal[0], x, y, w, 21); x += 6;
    L.forEach((t, i) => { const c = PCOL[hueOf(t)], on = t === me, W = cw[i] - 3; rectF(c, x, y + 2, W, 17); if (!on) rectF(pal[0], x + 14, y + 3, W - 15, 15); T2(String(i + 1), x + 7.5, y + (z > 1 ? 7 : 7), 0, 1, [pal[0], pal[1], pal[2]], 'c'); T2(String(G.teams[t].pts), x + 17, y + (z > 1 ? 4 : 7), on ? 0 : 2, z, pal); if (G.stage && !G.championship && i === TEAMS.top - 1) rectF(pal[2], x + W + 1, y + 1, 1, 19); x += cw[i]; });   // the line between those who go on and those who do not
    if (gain) { T2(gain, x + 4, y + (z > 1 ? 4 : 7), 2, z, pal); x += gw; } if (!cap && chase) { T2(chase, x + 4, y + 7, gap < 0 && Math.floor(G.time * 3) % 2 ? 1 : 2, 1, pal); x += hw; } if (cap) hudIcon('heart', x + 3, y + 6, G.teams[me].lives < 4 && Math.floor(G.time * 4) % 2 ? pal[1] : pal[2], pal); if (cap) { T2(chase, x + 14, y + (z > 1 ? 4 : 7), 2, z, pal); x += hw; }
    if (G.royale) G.royale.altars.forEach((a, i) => { const X = x + 4 + i * bw, on = a.lord >= 0, c = on ? lordCol(a.lord) : pal[1]; rectF(c, X, y + 5, 28, 11); rectF(pal[0], X + 1, y + 6, 26, 9); if (on) rectF(G.time - a.struck < 1 && Math.floor(G.time * 8) % 2 ? pal[2] : c, X + 2, y + 7, Math.max(1, Math.round(24 * clamp(a.hp / (a.max || ROYALE.hp), 0, 1))), 7); else rectF(pal[1], X + 12, y + 10, 4, 1); });
    if (!p.alive && !split && !G.over) { const t = p.out ? 'NO LIVES LEFT' : (G.stage ? 'YOUR FELLOWSHIP RETURNS IN ' : 'BACK IN THE MAZE IN ') + Math.max(1, Math.ceil(p.respawnT)), W = textW(t, 2) + 28; box((VW - W) / 2, OY + AH * TS / 2 - 18, W, 36, pal); T2(t, VW / 2, OY + AH * TS / 2 - 7, 2, 2, pal, 'c'); }
  },
  // Arcade, the four cards of the screen: your side (and the other two in a match of four), or everybody who holds a controller
  shown() { const men = G.tv ? Teams.people() : []; return men.length > 1 ? men.slice(0, 4) : G.players.length === 4 ? Teams.crew(Teams.mine()).concat(G.players.filter(p => p.team !== Teams.mine())) : Teams.crew(Teams.mine()).slice(0, 3); },
  chase: gap => gap < 0 ? (G.stage ? 'NEED ' : 'BEHIND ') + -gap : (G.stage ? 'SAFE BY ' : 'AHEAD ') + gap,
  // the board at the bottom
  board(x, y, w) { const pal = G.pal; G.teams.map((q, t) => t).sort((a, b) => G.teams[a].place - G.teams[b].place).forEach((t, i) => { const q = G.teams[t], Y = y + i * 9, on = t === Teams.mine(); Teams.mark(t, x + 1, Y + 1, 1); T2(q.name.replace('THE ', '').slice(0, 16), x + 11, Y, on ? 2 : 1, 1, pal); T2(String(q.pts), x + w, Y, on ? 2 : 1, 1, pal, 'r'); }); },
  // Arcade: the fourth corner, and the two sides of the clock on a shared screen
  corner4(x, y, w) {
    const pal = G.pal, t = Teams.mine(), q = G.teams[t], g = Teams.gap(t), own = q.order !== undefined && Teams.crew(t).some(p => p.ai); hudBox(x, y, w, 50, pal); Teams.mark(t, x + 10, y + 9, 2); T2(ORDINAL[q.place] + ' OF ' + G.teams.length, x + 26, y + 7, 2, 2, pal);
    T2(!G.teams.some(o => o.pts) ? TeamModes.idle() : Teams.chase(g) + ' ' + TeamModes.unit(), x + 10, y + 27, 2, 1, pal); T2(formatOf(G.format).name, x + 10, y + 39, 1, 1, pal);
    if (own) { rectF(pal[1], x + w - 96, y + 6, 1, 38); T2('COMPANIONS', x + w - 48, y + 8, 1, 1, pal, 'c'); T2(WARORDERS[q.order], x + w - 48, y + 19, 2, 2, pal, 'c'); T2(document.body.classList.contains('touch') ? hudFull() ? 'TAP TO CHANGE' : 'CHANGE IN MENU' : 'F OR L1', x + w - 48, y + 39, 1, 1, pal, 'c'); }
  },
  beside(t, x) { const pal = G.pal, q = G.teams[t]; Teams.mark(t, x, 13, 2); T2(ORDINAL[q.place] + ' OF ' + G.teams.length, x + 16, 13, 2, 1, pal); T2(String(q.pts), x, 28, 2, 2, pal); T2(G.teams.some(o => o.pts) ? Teams.chase(Teams.gap(t)) : '', x, 46, 1, 1, pal); if (q.order !== undefined && Teams.crew(t).some(p => p.ai)) T2(WARORDERS[q.order], x + 104, 46, 2, 1, pal, 'r'); },
  // a monitor that only shows the scores
  wall() {
    const pal = G.pal; Teams.order().forEach((t, i) => { const y = 130 + i * 104, q = G.teams[t]; rectF(PCOL[hueOf(t)], 44, y, 30, 30); if (q.her) Heraldry.mark(q.her, 46, y + 2, 26); else Teams.mark(t, 49, y + 5, 4, pal[0]); T2((i + 1) + '. ' + q.name, 90, y, 2, fitK(q.name + '    ', 430, 3), pal); T2(String(q.pts), 724, y, 2, 4, pal, 'r'); T2(Teams.crew(t).map(p => cname(p.cls)).join('  '), 90, y + 36, 1, 1, pal); T2('FALLS ' + q.fell, 90, y + 56, 1, 2, pal); });
  },
  card(x, y) {   // the fourth corner: your place, your lives, your order
    const pal = G.pal, q = G.teams[0]; T2(ORDINAL[q.place] + ' OF ' + G.teams.length, x + 10, y + 7, 2, 2, pal); const g = Teams.gap(0); T2(!G.teams.some(o => o.pts) ? G.championship ? 'FIRST PLACE SCORES MOST' : 'THE TOP TWO GO ON' : g < 0 ? -g + (G.championship ? ' POINTS TO LEAD' : ' POINTS TO QUALIFY') : (G.championship ? 'LEADING BY ' : 'QUALIFYING BY ') + g, x + 10, y + 27, q.place <= Teams.top() ? 2 : Math.floor(G.time * 3) % 2 ? 2 : 1, 1, pal);
    if (q.lives !== undefined) { hudIcon('heart', x + 138, y + 9, pal[2], pal); T2(String(q.lives), x + 150, y + 7, 2, 2, pal); T2('LIVES', x + 176, y + 11, 1, 1, pal); }
  },

  // ---------- before the battle ----------
  versus(t) {
    const pal = G.pal, N = G.teams.length, size = Math.max(...G.teams.map((q, i) => Teams.crew(i).length)), cw = N < 3 ? 250 : 182, gap = N < 3 ? 60 : 6, x0 = (VW - cw * N - gap * (N - 1)) / 2, ch = 68 + size * 90, y0 = 112 + (338 - ch) / 2, men = Teams.people().length, L = (cw - 158) / 2;
    if (N === 2 && t > .6) T2('VS', VW / 2, y0 + ch / 2 - 14, 2, 4, pal, 'c');
    G.teams.forEach((q, i) => {
      const e = clamp((t - .1 - i * .13) / .35, 0, 1), k = 1 - (1 - e) * (1 - e); if (e <= 0) return; const x = Math.round(x0 + i * (cw + gap)), y = Math.round(y0 + (1 - k) * 60), c = PCOL[hueOf(i)], ours_ = G.stage ? !i : q.human, crew = Teams.crew(i), led = crew.filter(p => p.pn).map(p => p.pn); ctx.globalAlpha = k;
      rectF(ours_ ? pal[2] : pal[1], x, y, cw, ch); rectF(pal[0], x + 3, y + 3, cw - 6, ch - 6); rectF(c, x + 3, y + 3, cw - 6, 54); Teams.crest(q, x + 6, y + 6, 2, pal[0]); Teams.title(q.name, x + 26, y + 8, cw - 30, pal);
      T2(G.stage ? i ? STYLES[q.style] || '' : G.championship ? 'CHAMPIONSHIP' : 'FINISH FIRST OR SECOND' : !q.human ? STYLES[q.style] || '' : men > 1 ? (led.length > 1 ? 'PLAYERS ' : 'PLAYER ') + led.join(' AND ') : 'UNDER YOUR COMMAND', x + cw / 2, y + 45, 0, 1, pal, 'c');
      crew.forEach((p, j) => {
        const Y = y + 64 + j * 90, me = G.stage ? p.id === (G.me || 0) : !!p.pn, X = x + 12 + (N < 3 ? L - 6 : 0); rectF(me ? c : pal[1], X, Y, 78, 84); rectF(pal[0], X + 2, Y + 2, 74, 80); Teams.face(p, X + 7, Y + 9, 64); T2(cname(p.cls), X + 84, Y + 26, 2, 1, pal);
        T2(p.benched ? 'RESTS' : G.brk && p.jail >= 0 ? 'IMPRISONED' : G.brk ? me ? 'YOU: FREE' : 'FREE' : G.stage ? me ? 'YOU' : i ? 'RIVAL' : p.friend ? 'FRIEND' : 'COMPANION' : me ? men > 1 ? 'PLAYER ' + p.pn : 'YOU' : q.human ? 'COMPANION' : 'RIVAL', X + 84, Y + 42, me ? 2 : 1, 1, pal); const r = q.rec; if (i && !j && r) { T2('MET ' + r.met + (r.met > 1 ? ' TIMES' : ' TIME'), X + 84, Y + 58, 2, 1, pal); T2('YOU ' + r.ahead + ' - ' + r.behind, X + 84, Y + 70, 2, 1, pal); }
      });
      ctx.globalAlpha = 1;
    });
    if (t > .6) T2('YOUR HEALTH STAYS THE SAME. IN A BATTLE OF FELLOWSHIPS, BLOWS LAND SOFTER', VW / 2, y0 + ch + 6, 2, 1, pal, 'c');
  },

  // ---------- after it: from the last place up. Every press shows the next at once; nothing leaves the screen by itself ----------
  tally() {   // A.i: places shown for certain when the clock A.t0 started
    const A = G.tallyA || (G.tallyA = { t0: U.menuT + TALLY.wait, i: 0, heard: 0 }), L = Teams.order(), s = U.menuT - A.t0, n = clamp(A.i + (s < 0 ? 0 : 1 + Math.floor(s / TALLY.each)), 0, L.length), last = s - (n - 1 - A.i) * TALLY.each;   // seconds since the newest place appeared
    return { A, L, n, u: n ? clamp(last / TALLY.count, 0, 1) : 0, done: n >= L.length && last >= TALLY.count };
  },
  order: () => G.teams.map((q, t) => t).sort((a, b) => G.teams[a].place - G.teams[b].place),
  goes: t => t === 0 && G.stage ? !!G.stageWin : G.teams[t].place <= Teams.top() && !(G.failed && !G.stage),
  press() { const { A, L, n, u, done } = Teams.tally(); if (done) return G.stage ? stageOver() : leaveResults(); if (u < 1 && n) { A.i = n; A.t0 = U.menuT + TALLY.each - TALLY.count - .01; if (n >= L.length) A.t0 = U.menuT - TALLY.count; } else { A.i = n; A.t0 = U.menuT; } sfx('menu'); },   // the count is finished at once, or the next place shown
  standings() {
    const { A, L, n, u: cnt, done } = Teams.tally(), v = done ? Verdict.of(G) : null, pal = v ? Verdict.pal(v.kind) : G.pal, me = G.teams[0], won = !!G.stageWin, arc = !G.stage, s = arc && G.quick && U.series && U.series.n > 1 ? U.series : null, top = 92 + (4 - L.length) * 34; if (n > A.heard) { A.heard = n; const t = L[L.length - n]; sfx(arc ? n === L.length && !G.failed ? 'win' : 'gem' : t === 0 ? won ? 'win' : 'warn' : 'gem'); }
    if (v) { const t = Verdict.time(); Verdict.back(v.kind, t); Verdict.word(v, t, 14, 8); } else { rectF(pal[0], 0, 0, VW, VH); box(20, 6, 728, VH - 12, pal); } T2((G.brk ? 'PRISON BREAK' : G.lms ? G.lms.toc ? 'TRIAL OF CHAMPIONS' : 'LAST MAN STANDING' : MODES.find(m => m.id === G.mode).name) + (arc ? '  -  ' + formatOf(G.format).name : '') + (s ? '  -  ROUND ' + s.r + ' OF ' + s.n : ''), VW / 2, v ? 74 : 24, v ? 2 : 1, v ? 1 : 2, pal, 'c'); if (!v) T2('THE COUNT', VW / 2, 46, 2, 4, pal, 'c');
    L.forEach((t, i) => {
      const y = top + i * 84, q = G.teams[t], c = PCOL[hueOf(t)], own = arc ? q.human : t === 0, shown = i >= L.length - n, fresh = i === L.length - n && !done, u = fresh ? cnt : 1, go = Teams.goes(t); rectF(shown && own ? pal[2] : pal[1], 40, y, 688, 78); rectF(pal[0], 43, y + 3, 682, 72); T2(String(i + 1), 66, y + 24, shown ? 2 : 1, 4, pal, 'c'); if (!shown) return;
      rectF(c, 92, y + 9, 8, 60); T2(q.name, 112, y + 10, 2, fitK(q.name, 300, 2), pal); Teams.crew(t).forEach((p, k) => Teams.face(p, 112 + k * 46, y + 30, 40)); const P = Teams.crew(t), sum = k => P.reduce((a, p) => a + (p[k] || 0), 0); const own_ = arc && !G.royale && TeamModes.rule().lines(P, t); T2(own_ ? own_[0] : G.lms ? 'STANDING ' + Stand.living(t).length + ' OF ' + G.lms.field[t] : G.brk ? 'ESCAPED ' + G.brk.gone[t] + ' OF 3' : 'ALTARS ' + sum('raised'), 262, y + 36, 1, 1, pal); T2(own_ ? own_[1] : G.lms ? 'FELLED ' + P.reduce((a, p) => a + p.stats.kills, 0) : G.brk ? 'FREED ' + G.brk.rescued[t].length : 'BROKEN ' + sum('broke'), 262, y + 48, 1, 1, pal); T2(G.brk ? 'CAUGHT ' + G.brk.caught[t] : 'FALLS ' + q.fell, 262, y + 60, 1, 1, pal); if (t && q.rec) { T2('YOUR RECORD', 334, y + 48, 1, 1, pal); T2(q.rec.ahead + ' - ' + q.rec.behind, 334, y + 60, 2, 1, pal); }
      T2(thousands(q.pts * u), 552, y + 24, 2, 4, pal, 'r'); if (u >= 1 && arc) { if (go) { rectF(c, 566, y + (s ? 14 : 22), 150, 30); T2('VICTORY', 641, y + (s ? 22 : 30), 0, 2, pal, 'c'); } if (s) T2('+' + s.gain[t] + '   TOTAL ' + s.pts[t], 641, y + 54, go ? 2 : 1, 1, pal, 'c'); } else if (u >= 1) { rectF(go ? c : pal[1], 566, y + 22, 150, 30); if (!go) rectF(pal[0], 568, y + 24, 146, 26); T2(G.championship ? G.lms && G.lms.toc ? q.place === 1 ? 'CHAMPION' : 'FALLEN' : (G.brk ? Breakout.scored(t) : G.lms || q.pts) && CHAMP.points[q.place - 1] ? '+' + CHAMP.points[q.place - 1] + (q.place < 3 ? ' POINTS' : ' POINT') : 'NO POINTS' : go ? 'QUALIFIED' : 'ELIMINATED', 641, y + 30, go ? 0 : 1, 2, pal, 'c'); }
    });
    if (done && arc) {
      const q = G.teams[L[0]], best = s ? Math.max(...s.pts) : 0, champs = s ? G.teams.filter((q, t) => s.pts[t] === best) : [], big = s && s.done ? champs.length > 1 ? 'TIED AT THE TOP!' : champs[0].name : G.failed ? G.royale ? 'NO ALTAR WAS RAISED' : TeamModes.rule().none : q.name; T2(big, VW / 2, 440, 2, fitK(big, 680, 3), pal, 'c');
      T2(s && s.done ? champs.length > 1 ? 'THE CROWN IS SHARED' : 'WINS THE CHAMPIONSHIP' : G.failed ? G.royale ? 'THE DUNGEON BELONGS TO NOBODY' : 'NOBODY TAKES THE VICTORY' : G.royale ? 'COMMANDS THE DUNGEON' : TeamModes.rule().won, VW / 2, 468, 1, 2, pal, 'c'); if (LAN.role !== 'client') T2(s && !s.done ? 'A: ROUND ' + (s.r + 1) : 'A: CONTINUE', VW / 2, 504, 2, 2, pal, 'c');
    } else if (done) {
      const w = ['', 'FIRST', 'SECOND', 'THIRD', 'FOURTH'][me.place], big = G.championship ? 'TRIAL OVER' : won ? 'EXPEDITION CONTINUES' : 'THE EXPEDITION ENDS HERE', f = 'YOUR FELLOWSHIP FINISHED ' + w; T2(big, VW / 2, 436, 2, 3, pal, 'c'); T2(!won && !G.championship && me.place <= TEAMS.top ? 'YOUR FELLOWSHIP HAS NO LIVES LEFT' : f, VW / 2, 464, 1, 2, pal, 'c'); if (won && me.place === 1) T2('MORE GOLD, MORE EXPERIENCE AND A PRIZE FOR THE WINNER', VW / 2, 484, 2, 1, pal, 'c');
      T2('A: CONTINUE', VW / 2, 504, 2, 2, pal, 'c');
    } else T2('A: NEXT', VW / 2, 500, 1, 2, pal, 'c');
  }
});
