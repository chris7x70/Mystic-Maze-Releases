'use strict';
// ===== Two players on one screen: the left half follows one warrior, the right half the other =====
// The picture grows to 1024x576 (the shape of a TV) while the match is on; every menu keeps the usual size.
const SPLIT = { W: 1024, TOP: 64, GAP: 4, cams: [{}, {}], turn: 0 };
// G.split: the two player numbers, set when the match starts (lan.js)
const splitOn = () => typeof G !== 'undefined' && !!G && !!G.split && U.screen === 'game' && !document.body.classList.contains('touch');
function splitCam(cam, p, z, pw, ph) {   // each half has a camera of its own, moving as the ordinary one does
  const vw = pw / z, vh = ph / z, X = clamp(p.x - vw / 2, 0, MW * TS - vw), Y = clamp(p.y - vh / 2, 0, MH * TS - vh);
  if (cam.z !== z || cam.g !== G || Math.abs(X - cam.x) > 160 || Math.abs(Y - cam.y) > 160) { cam.x = X; cam.y = Y; cam.z = z; cam.g = G; }
  else { const k = 1 - Math.pow(.8, rdtR * 60); cam.x += (X - cam.x) * k; cam.y += (Y - cam.y) * k; }
}
function drawSplit() {
  const pal = G.pal, c = ctx, W = SPLIT.W, ph = AH * TS, pw = (W - SPLIT.GAP) / 2, z = ZOOMS[U.zoom], me = G.me, follow = G.follow;
  rectF('#000', 0, 0, W, VH); SPLIT.turn ^= 1;
  for (let k = 0; k < 2; k++) {
    const i = k ^ SPLIT.turn, p = G.players[G.split[i]], cam = SPLIT.cams[i], x = i * (pw + SPLIT.GAP);   // taking turns to go first shares the drifting embers fairly
    const v = typeof Fallen !== 'undefined' ? Fallen.view(z, p) : { z, mid: p };   // a warrior falling for good is shown to both
    splitCam(cam, v.mid, v.z, pw, ph); G.me = G.follow = p.id;   // what is hidden, aimed and pointed at is this player's own view
    try {
      drawField(v.z, Math.round(cam.x), Math.round(cam.y), x, OY, pw, ph);
      c.save(); c.beginPath(); c.rect(x, 0, pw, VH); c.clip(); c.translate(x + pw / 2 - VW / 2, 0); if (G.stage) drawStageLine(); else drawModeHUD(); drawGuide(pw - 12); c.restore();
      if (!p.alive || p.escaped || p.out) { const t = p.escaped ? 'ESCAPED' : G.teams ? Teams.down(p) : p.out ? 'OUT' : G.stage ? 'FALLEN' : 'BACK IN ' + Math.ceil(p.respawnT), w = textW(t, 3) + 28; box(x + (pw - w) / 2, OY + ph / 2 - 20, w, 40, pal); T2(t, x + pw / 2, OY + ph / 2 - 10, 2, 3, pal, 'c'); }
    } finally { G.me = me; G.follow = follow; }
  }
  rectF(pal[0], pw, OY, SPLIT.GAP, ph); rectF(pal[2], pw + 1, OY, SPLIT.GAP - 2, ph);
  drawSplitHUD(pw);
  c.save(); c.translate((W - VW) / 2, 0); drawBossBar();
  if (G.banner) { const b = G.banner, w = textW(b.text, 2) + 24; box(Math.round((VW - w) / 2), OY + 28, w, 28, pal, Math.floor(G.time * 10) % 2 ? 2 : 1); T2(b.text, VW / 2, OY + 35, 2, 2, pal, 'c'); }
  c.restore();
}
function drawSplitHUD() {
  const pal = G.pal, W = SPLIT.W, [a, b] = G.split.map(i => G.players[i]);
  rectF(pal[0], 0, 0, W, HUDH); rectF(pal[1], 0, HUDH - 3, W, 1); rectF(pal[2], 0, HUDH - 2, W, 1);
  drawCard(a, 4, 6, true); drawCard(b, W - CARD_W - 4, 6, true);
  const left = Math.max(0, Math.ceil(G.dur + G.bonusTime - G.time)), low = left <= 30 && Math.floor(G.time * 3) % 2, m = MODES.find(q => q.id === G.mode);
  hudBox(W / 2 - 80, 6, 160, 50, pal, true); const top = G.stage ? OBJ[G.stage.type].name : m ? m.name : ''; if (top) T2(top, W / 2, 12, 2, 1, pal, 'c');
  T2(Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), W / 2, 25, low ? 1 : 2, 3, pal, 'c');
  if (G.stage) { const x = W / 2 + 90, Q = G.goal; T2('STAGE ' + (Expedition.hero.fw.run ? Expedition.hero.fw.run.stage + 1 : STAGES) + ' OF ' + Expedition.long(Expedition.hero.fw.run), x, 13, 1, 1, pal); T2(G.teams ? ORDINAL[G.teams[0].place] + ' OF 4' : Q.need > 1 ? Math.min(Q.have, Q.need) + '/' + Q.need : ORDERS[G.order], x, 28, 2, 2, pal); if (G.teams) T2((G.teams[0].lives !== undefined ? 'LIVES ' + G.teams[0].lives : Teams.gap(0) < 0 ? 'NEED ' + -Teams.gap(0) : 'SAFE BY ' + Teams.gap(0)), x, 46, 2, 1, pal); else hudBar(x, 46, 104, 7, Q.need ? Q.have / Q.need : 0, pal[2], pal); }
  if (G.teams && !G.stage) { const u = a.team, v = b.team !== a.team ? b.team : Teams.order().find(t => t !== a.team); Teams.beside(u, W / 2 - 80 - 10 - 104); Teams.beside(v, W / 2 + 90); return; }
  G.players.filter(p => !G.split.includes(p.id) && !(G.stage && p.team !== 0)).slice(0, 2).forEach((p, i) => {   // the two rivals, or the third of the Fellowship: name, score and health
    const x = i ? W / 2 + 90 : W / 2 - 80 - 10 - 104; hudBadge(p, x, 12, pal); T2(cname(p.cls).slice(0, 12), x + 21, 13, 1, 1, pal);
    T2(String(hudScore(p)), x, 28, 2, 2, pal); hudBar(x, 46, 104, 7, p.alive ? p.hp / p.maxhp : 0, G.pcolors ? colOf(p) : pal[2], pal);
  });
}
