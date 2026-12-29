'use strict';
// ===== The standings: the running total and who leads, shown after every stage and on the road =====
const Standings = (() => {
  // what stands after this stage, copied out: a finished expedition has no run to read any more
  function snap(p, rep) {
    const F = p.fw, R = F.run; if (!R) return;
    if (R.champ) {
      const C = R.champ, log = C.log, total = (L, t) => L.reduce((a, r) => a + r.pts[t], 0), before = log.slice(0, -1), was = [0, 1, 2, 3].sort((a, b) => total(before, b) - total(before, a) || a - b);
      const rows = Champ.table(C).map((t, i) => ({ t, name: Champ.short(C, t), hue: t ? C.rivals[t - 1].hue : TeamHue.mine(Expedition.hero.fw), her: typeof ForgeStore === 'undefined' ? null : t ? C.rivals[t - 1].her : ForgeStore.arms(Expedition.hero.fw), pts: log.map(r => r.pts[t]), got: log.length ? log[log.length - 1].pts[t] : 0, total: total(log, t), moved: before.length ? was.indexOf(t) - i : 0 }));
      rep.standings = { champ: true, rows, fought: log.length, of: Expedition.long(R) };
    } else {
      const past = (F.hall || []).filter(h => !h.adv), party = Fellow.party(p);
      rep.standings = { champ: false, total: R.score, of: Expedition.long(R), stages: R.log.map(l => Object.assign({}, l)), rank: 1 + past.filter(h => h.score > R.score).length, roads: past.length + 1,
        warriors: party.map((cls, i) => ({ cls, cos: i ? 0 : p.cos, i, score: (R.tally || [])[i] || 0 })).sort((a, b) => b.score - a.score) };
    }
  }
  // where this road's total stands among those walked before
  const place = R => { const past = (Expedition.hero.fw.hall || []).filter(h => !h.adv); return past.length ? ORDINAL_(1 + past.filter(h => h.score > R.score).length) + ' BEST OF ' + (past.length + 1) + ' ROADS' : 'YOUR FIRST ROAD'; };
  const ORDINAL_ = n => n + (n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH');

  // the page after a stage. t: seconds since it opened, so the figures count up
  function draw(s, pal, rep, t) {
    const S = rep.standings, grow = Math.min(1, Math.max(0, (t - .3) / 1.1)), count = (to, add) => Math.round(to - add * (1 - grow));
    const head = rep.done ? 'FINAL STANDINGS' : 'STANDINGS AFTER STAGE ' + rep.stage + ' OF ' + S.of;
    rectF(pal[0], 0, 0, VW, VH); rectF(pal[1], 12, 8, 744, 3); T2(head, VW / 2, 24, pal[2], 4, pal, 'c');
    const card = (y, h, lead) => { rectF(lead ? pal[2] : pal[1], 24, y, 720, h); rectF(pal[0], 27, y + 3, 714, h - 6); if (lead) rectF(pal[1], 30, y + 6, 708, h - 12); };
    if (S.champ) {
      T2('TRIAL', 420, 68, pal[1], 1, pal); for (let k = 0; k < 6; k++) T2(String(k + 1), 478 + k * 30, 68, k === S.fought - 1 ? pal[2] : pal[1], 1, pal, 'c'); T2('TOTAL', 728, 68, pal[1], 1, pal, 'r');
      S.rows.forEach((r, i) => {
        const y = 82 + i * 88, mine = !r.t, shown = Math.round(72 * Math.min(1, Math.max(0, t * 4 - i * .5))); if (shown < 12) return;
        card(y, 80, mine);
        T2(ORDINAL_(i + 1), 44, y + 28, pal[2], 3, pal); rectF(PCOL[r.hue], 126, y + 28, 22, 22); if (r.her) Heraldry.mark(r.her, 128, y + 30, 18);
        const nm = r.name; let k = 3; while (k > 1 && textW(nm, k) > 250) k--; T2(nm, 160, y + 20, pal[2], k, pal);
        T2(r.moved > 0 ? 'UP ' + r.moved : r.moved < 0 ? 'DOWN ' + -r.moved : S.fought > 1 ? 'HOLDS' : '', 160, y + 52, r.moved > 0 ? pal[2] : pal[1], 2, pal);
        for (let q = 0; q < 6; q++) T2(q < r.pts.length ? String(r.pts[q]) : '-', 478 + q * 30, y + 33, q === S.fought - 1 ? pal[2] : mine ? pal[2] : pal[1], 2, pal, 'c');
        T2(String(count(r.total, r.got)), 728, y + 20, pal[2], 5, pal, 'r'); if (r.got) T2('+' + r.got, 728, y + 62, pal[2], 1, pal, 'r');
      });
      const top = S.rows[0], me = S.rows.find(r => !r.t), gap = top.total - me.total;
      T2(rep.done ? '' : gap ? gap + (gap === 1 ? ' POINT' : ' POINTS') + ' BEHIND THE LEADERS' : S.rows[1] && S.rows[1].total === me.total ? 'LEVEL AT THE TOP' : 'YOU LEAD BY ' + (me.total - S.rows[1].total), VW / 2, 440, pal[2], 2, pal, 'c');
    } else {
      const last = S.stages[S.stages.length - 1] || { score: 0 };
      card(66, 96, true); T2('EXPEDITION SCORE', 48, 80, pal[2], 2, pal); T2('+' + last.score + ' THIS STAGE', 48, 126, pal[2], 2, pal); T2(String(count(S.total, last.score)), 720, 82, pal[2], 8, pal, 'r');
      T2(S.roads > 1 ? (S.rank === 1 ? 'YOUR BEST ROAD YET' : ORDINAL_(S.rank) + ' BEST OF YOUR ' + S.roads + ' ROADS') : 'YOUR FIRST ROAD', VW / 2, 170, pal[2], 2, pal, 'c');
      // every stage walked so far
      for (let q = 0; q < S.of; q++) { const x = 24 + q * (720 / S.of), w = 720 / S.of - 6, l = S.stages[q], now = l && q === S.stages.length - 1; rectF(now ? pal[2] : pal[1], x, 192, w, 78); rectF(pal[0], x + 3, 195, w - 6, 72);
        T2('STAGE ' + (q + 1), x + w / 2, 201, pal[1], 1, pal, 'c'); if (l) { const O = OBJ[l.type] || { name: '' }; let n = O.name; while (textW(n, 1) > w - 10) n = n.slice(0, -1); T2(n, x + w / 2, 215, pal[1], 1, pal, 'c'); T2(String(l.score), x + w / 2, 231, pal[2], 2, pal, 'c'); T2(l.win ? 'WON' : 'LOST', x + w / 2, 254, l.win ? pal[2] : pal[1], 1, pal, 'c'); } else T2('?', x + w / 2, 225, pal[1], 3, pal, 'c'); }
      T2(Champ.own(), VW / 2, 282, pal[1], 1, pal, 'c');
      const most = Math.max(1, S.warriors[0].score);
      S.warriors.forEach((r, i) => { const y = 296 + i * 52; card(y, 48, i === 0); T2(ORDINAL_(i + 1), 42, y + 17, pal[2], 2, pal); warrior(KEEPPAL, r.cls, r.cos, 122, y + 4, 40, fellowCol(Expedition.hero.fw)); T2(cname(r.cls), 154, y + 17, pal[2], 2, pal);
        rectF(pal[0], 360, y + 18, 240, 12); rectF(pal[2], 362, y + 20, Math.round(236 * grow * r.score / most), 8); T2(String(r.score), 728, y + 13, pal[2], 3, pal, 'r'); });
    }
  }
  return { snap, draw, place, ordinal: ORDINAL_ };
})();
