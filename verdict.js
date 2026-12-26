'use strict';
// The end of a match: one look for VICTORY, one for DEFEAT, one for a place in between.
// It has its own colours on purpose, so it never looks like the world it was fought in.
const VERD = { win: ['#1A0C02', '#C9841E', '#FFE7A0'], place: ['#070B16', '#5C78AA', '#E8F0FF'], lose: ['#09070B', '#6E3A44', '#CFC4C8'] };
const Verdict = {
  pal: k => VERD[k] || VERD.lose,
  // how this match ended for the people at this screen
  of(g) {
    const guest = typeof LAN !== 'undefined' && LAN.role === 'client' ? g.players[g.me || 0] : null, me = guest || g.players.find(p => !p.ai) || g.players[0];
    const out = (kind, sub, word) => ({ kind, sub: sub || '', word: word || (kind === 'win' ? 'VICTORY' : kind === 'lose' ? 'DEFEAT' : ORDINAL[g.teams ? Verdict.team(g, me).place : 2] + ' PLACE'), me });
    if (g.teams) {
      const q = Verdict.team(g, me);
      if (g.stage && !g.championship) return out(g.stageWin ? q.place === 1 ? 'win' : 'place' : 'lose');
      return out(q.place === 1 && !g.failed ? 'win' : g.championship && q.place < g.teams.length && !g.failed ? 'place' : 'lose');
    }
    if (g.stage) return out(g.stageWin ? 'win' : 'lose', g.stageWin ? '' : g.why);
    if (g.failed) return out('lose', g.mode === 'key' || g.mode === 'jail' ? 'NOBODY ESCAPED' : g.siege ? Siege.failed() : g.mode === 'relic' ? 'NO ALTAR WAS RAISED' : 'THE MAZE WINS');
    if (g.lost) return out('lose', 'THE MAZE WINS');
    if (g.mode === 'survival') { const up = g.players.filter(p => p.alive).length; return out(up ? 'win' : 'lose', up === 4 ? 'ALL FOUR SURVIVED' : up ? up + ' OF 4 SURVIVED' : 'NOBODY SURVIVED'); }
    const w = g.winner, name = p => 'P' + (p.id + 1) + ' ' + CLASSES[p.cls].name;
    if (w && !w.ai && (!guest || w === guest)) return out('win', name(w) + ' WINS');
    if (!w && (g.hunt || g.rush && g.players.some(p => !p.ai && p.bank))) return out('win', 'A SHARED VICTORY');
    return out('lose', w ? name(w) + ' TOOK THE MATCH' : 'NOBODY WON');
  },
  team(g, me) { return g.teams[g.stage ? 0 : me && g.teams[me.team] ? me.team : 0]; },
  back(k, t) {
    const pal = Verdict.pal(k), still = typeof Realms !== 'undefined' && Realms.still(); rectF(pal[0], 0, 0, VW, VH); if (still) t = 9;
    if (k !== 'lose') {
      // light from behind the champion
      ctx.save(); ctx.translate(VW / 2, 170); ctx.rotate(still ? 0 : t * .12); ctx.fillStyle = pal[1];
      for (let i = 0; i < 14; i++) { ctx.globalAlpha = k === 'win' ? .2 : .11; ctx.rotate(Math.PI / 7); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(620, -62); ctx.lineTo(620, 62); ctx.fill(); }
      ctx.restore(); ctx.globalAlpha = 1;
      const n = k === 'win' ? 90 : 30;
      for (let i = 0; i < n; i++) { const x = (i * 97 + 13) % VW + Math.sin(t * 2 + i) * 14, y = (i * 61 + t * (34 + i % 7 * 13)) % (VH + 20) - 10, c = k === 'win' && i % 3 ? PCOL[i % 4] : pal[2]; rectF(c, x, y, i % 2 ? 6 : 3, (Math.floor(t * 6 + i) % 2) ? 3 : 6); }
    } else {
      // rain on a lost field
      ctx.globalAlpha = .45;
      for (let i = 0; i < 80; i++) { const y = (i * 71 + t * (220 + i % 5 * 40)) % (VH + 40) - 20, x = (i * 89 + 7) % VW - y * .12; rectF(pal[1], x, y, 2, 14); }
      ctx.globalAlpha = .6; rectF('#000000', 0, 0, VW, 6); rectF('#000000', 0, VH - 6, VW, 6); ctx.globalAlpha = 1;
    }
  },
  // the word itself, which drops in
  word(v, t, y, scale) {
    const pal = Verdict.pal(v.kind), still = typeof Realms !== 'undefined' && Realms.still(), e = still ? 1 : clamp(t / .35, 0, 1), s = Math.min(scale, Math.floor(700 / (v.word.length * 6))), Y = y - Math.round((1 - e) * (1 - e) * 90), x = VW / 2 + 3;
    T2(v.word, x + 4, Y + 6, v.kind === 'lose' ? '#000000' : '#3A1C00', s, pal, 'c'); T2(v.word, x, Y, v.kind === 'lose' ? '#D8404C' : pal[2], s, pal, 'c');
    const w = textW(v.word, s) / 2 + 24; if (VW / 2 - w > 30) for (const d of [-1, 1]) { const X = VW / 2 + d * w; rectF(pal[1], d < 0 ? 24 : X, Y + s * 3, Math.abs((d < 0 ? X - 24 : VW - 24 - X)), 4); rectF(pal[2], X - 4, Y + s * 3 - 3, 9, 9); }
  },
  // the warriors it happened to: on their feet with a crown, or on their backs beside a stone
  warrior(p, cx, y, size, k, t, crown) {
    const pal = Verdict.pal(k), col = p.col || (G.pcolors ? colOf(p) : pal[1]), img = Spr.get('warrior', [pal[0], col, pal[2]], { cls: p.cls, cos: p.cos || 0, dir: 2, frame: k === 'win' ? Math.floor(t * 4) % 2 : 0 });
    ctx.imageSmoothingEnabled = false;
    if (k === 'lose') {
      const sx = cx + size * .5, sw = size * .5; rectF(pal[1], sx - sw / 2, y + size * .3, sw, size * .7); rectF(pal[1], sx - sw / 2 + 6, y + size * .2, sw - 12, size * .12); rectF(pal[0], sx - 3, y + size * .42, 6, size * .34); rectF(pal[0], sx - size * .1, y + size * .52, size * .2, 6);
      ctx.save(); ctx.translate(cx - size * .2, y + size * .72); ctx.rotate(-Math.PI / 2); ctx.globalAlpha = .85; ctx.drawImage(img, -size * .4, -size * .4, size * .8, size * .8); ctx.restore(); ctx.globalAlpha = 1;
      rectF(pal[1], cx - size, y + size, size * 2, 4); return;
    }
    const hop = k === 'win' ? Math.round(Math.abs(Math.sin(t * 4)) * 8) : 0; rectF(pal[1], cx - size * .6, y + size, size * 1.2, 8); ctx.drawImage(img, Math.round(cx - size / 2), y - hop, size, size);
    if (crown) { const c = '#FFD040', u = Math.max(3, Math.round(size / 18)), X = Math.round(cx - u * 4.5), Y = y - hop - u * 4; rectF(c, X, Y + u * 2, u * 9, u * 2); for (const i of [0, 4, 8]) rectF(c, X + u * i, Y, u, u * 2); rectF('#E8423A', X + u * 4, Y + u * 2, u, u); }
  },
  time() { if (G.verdT === undefined || U.menuT < G.verdT) G.verdT = U.menuT; return U.menuT - G.verdT; },
  // one line of text, made smaller and then shortened so that it never wraps or runs over its neighbour
  line(str, x, y, w, ci, scale, pal, align) { let s = String(str), k = scale; while (k > 1 && textW(s, k) > w) k--; if (textW(s, k) > w) s = s.slice(0, Math.max(1, Math.floor(w / (6 * k)) - 2)).replace(/[ ,]+$/, '') + '..'; T2(s, x, y, ci, k, pal, align); return k; }
};
