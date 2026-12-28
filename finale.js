'use strict';
// ===== The finishing blow: the last hit of a match seen slowly and close, and the death of a boss =====
// Drawing and timing only. Nothing here changes who won or what was earned.
const Finale = (() => {
  const F = { g: null, on: false, t: 0, spot: null, word: '', sub: '', boss: null, shards: [], coins: [] };
  const rnd = (a, b) => a + Math.random() * (b - a), ease = u => u * u * (3 - 2 * u), cut = u => Math.max(0, Math.min(1, u));
  const BREAK = 1.5, FAST = .3;   // when a boss comes apart: at the end of a match, and in the middle of one
  function mine() { if (F.g !== G) Object.assign(F, { g: G, on: false, t: 0, spot: null, boss: null, shards: [], coins: [] }); }

  // a boss has been struck down (monsters.js)
  function bossDown(e) { mine(); const B = e.b; F.boss = { x: e.x, y: e.y, w: e.boss - 1, name: B.name, at: G.time, t: 0, broke: false }; G.stop = Math.max(G.stop || 0, .3); G.shake = Math.max(G.shake, .4); sfx('slam'); }
  // a warrior or a monster has fallen: remembered in case it was the last thing that happened
  function fell(x, y) { mine(); F.last = { g: G, x, y, at: G.time }; }

  function start() {
    F.on = true; F.t = 0; G.banner = null;
    const B = F.boss && G.time - F.boss.at < 2.5 ? F.boss : null, L = F.last && F.last.g === G && G.time - F.last.at < 1.2 ? F.last : null;
    const who = G.winner || G.players[G.me || 0], last = G.report && G.report.done, verdict = !G.stage && typeof Verdict !== 'undefined' && !G.champ ? Verdict.of(G) : null, won = G.stage ? G.stageWin : verdict ? verdict.kind === 'win' : !(G.failed || G.lost);
    F.spot = B ? { x: B.x, y: B.y } : L ? { x: L.x, y: L.y } : who ? { x: who.x, y: who.y } : { x: MW * TS / 2, y: MH * TS / 2 };
    if (B) { B.final = true; B.t = 0; B.broke = false; F.shards = []; F.coins = []; }
    F.word = B ? B.name : last ? (G.report.win ? 'EXPEDITION COMPLETE' : 'THE ROAD ENDS HERE') : G.stage ? (G.stageWin ? 'STAGE CLEARED' : G.why || 'STAGE LOST') : G.champ ? 'TRIAL OVER' : L ? 'FINAL BLOW' : verdict ? verdict.word : won ? 'VICTORY' : 'DEFEAT';   // a trial is judged on the next screen
    F.sub = B ? (won ? 'HAS FALLEN' : 'FALLS, BUT THE DAY IS LOST') : last ? (G.why || '') : '';
    if (!B) sfx('boom'); G.shake = Math.max(G.shake, .25);
  }
  // how long the maze stays on screen after the end
  const hold = (base = 2.2) => F.g === G && F.boss && F.boss.final ? 5 : Math.max(base, 2.4);
  const skip = () => { if (F.on && F.t > (F.boss && F.boss.final ? 2.2 : 1)) G.endT = 99; };

  function shatter(B) {
    B.broke = true; const spr = bossSprite(B.w, G.pal), n = 4;
    for (let y = 0; y < spr.height; y += n) for (let x = 0; x < spr.width; x += n) {
      const px = B.x - 12 + x, py = B.y - 16 + y, a = Math.atan2(py - B.y, px - B.x) + rnd(-.5, .5), v = rnd(30, 130);
      F.shards.push({ spr, sx: x, sy: y, n, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rnd(30, 90), floor: B.y + rnd(-2, 22), life: rnd(1.6, 3) });
    }
    for (let i = 0; i < 46; i++) F.coins.push({ x: B.x, y: B.y - 6, vx: rnd(-90, 90), vy: rnd(-170, -40), floor: B.y + rnd(-10, 34), life: rnd(2, 3.4) });
    G.shake = .7; sfx('boom'); sfx('collapse'); if (B.final) sfx('win');
  }
  const fly = (L, dt) => { for (const s of L) { s.life -= dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > s.floor) { s.y = s.floor; s.vy *= -.38; s.vx *= .6; } } };

  // called every step, over or not
  function tick(dt) {
    mine();
    if (G.over && !F.on) start();
    const B = F.boss;
    if (B) {
      B.t += dt; const due = B.final ? BREAK : FAST;
      if (!B.broke && B.t >= due) shatter(B);
      else if (!B.broke && B.final && Math.floor(B.t * 7) !== Math.floor((B.t - dt) * 7)) { G.shake = Math.max(G.shake, .12); sfx('hammer'); }
    }
    // the shards drift while the camera is close, then drop at their own speed
    const slow = F.on && B && B.final ? (B.t - BREAK < .9 ? .35 : 1) : 1;
    fly(F.shards, dt * slow); fly(F.coins, dt * slow);
    F.shards = F.shards.filter(s => s.life > 0); F.coins = F.coins.filter(s => s.life > 0);
    if (!F.on) return;
    F.t += dt; const k = .22;   // the last moment, at a fifth of its speed
    for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.t -= dt * k; if (f.k === 'text' || f.t <= 0) G.fx.splice(i, 1); }   // no lettering over the last moment
    for (const p of G.players) { if (p.atkT > 0) p.atkT = Math.max(0, p.atkT - dt * k); if (p.flash > 0) p.flash -= dt * k; if (p.inv > 0) p.inv -= dt * k; }
    for (const e of G.enemies) if (e.flash > 0) e.flash -= dt * k;
    G.shake = Math.max(0, G.shake - dt);
  }

  // the camera: how much closer, and where to look
  function view(z, mid) {
    if (F.g !== G || !F.on || !F.spot || U.screen !== 'game') return { z, mid };
    const u = ease(cut(F.t / .55)), p = mid || G.players[G.follow !== undefined ? G.follow : G.me || 0] || F.spot;
    return { z: z * (1 + (F.boss && F.boss.final ? .9 : .6) * u), mid: { x: p.x + (F.spot.x - p.x) * u, y: p.y + (F.spot.y - p.y) * u } };
  }

  // in the maze's own measure
  function world() {
    if (F.g !== G) return;
    const c = ctx, pal = G.pal, B = F.boss, calm = !!DISP.flash, box_ = (x, y, s, col) => rectF(col, Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    const ring = (x, y, r, col, s) => { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; box_(x + Math.cos(a) * r, y + Math.sin(a) * r * .72, s, col); } };
    const ray = (x, y, a, r0, r1, col, s) => { for (let r = r0; r < r1; r += s) box_(x + Math.cos(a) * r, y + Math.sin(a) * r, s, col); };
    if (B && !B.broke) {
      // struck: it rears, flickers and splits with light
      const u = B.final ? cut(B.t / BREAK) : cut(B.t / FAST), on = Math.floor(B.t * (6 + u * 18)) % 2, p = on && !calm ? [pal[2], pal[0], pal[1]] : pal;
      for (let i = 0; i < Math.floor(u * 9) + 1; i++) ray(B.x, B.y - 4, i * 2.4 + .4, 4, 12 + u * 30, i % 2 ? pal[2] : pal[1], 2);
      c.drawImage(bossSprite(B.w, p), Math.round(B.x - 12 + (on ? 1 : -1) * u * 2), Math.round(B.y - 16));
      for (let i = 0; i < 5; i++) { const k = (B.t * 3 + i * .37) % 1, a = i * 2.1 + Math.floor(B.t * 3 + i * .37) * 1.7; ring(B.x + Math.cos(a) * 9, B.y - 4 + Math.sin(a) * 9, 2 + k * 9, k < .5 ? pal[2] : pal[1], 2); }
    } else if (B) {
      const k = B.t - (B.final ? BREAK : FAST);
      if (k < 1.4) { for (let i = 0; i < 3; i++) { const r = (k - i * .18) * 130; if (r > 0) ring(B.x, B.y, r, i ? pal[1] : pal[2], i ? 2 : 3); } }
      if (B.final && k < 2.6) for (let i = 0; i < 10; i++) ray(B.x, B.y - 4, i * .628 + k * .7, 10 + k * 18, 10 + k * 18 + Math.max(0, 70 - k * 26), i % 2 ? pal[2] : pal[1], 2);
    }
    for (const s of F.shards) if (s.life > .5 || Math.floor(s.life * 16) % 2) c.drawImage(s.spr, s.sx, s.sy, s.n, s.n, Math.round(s.x), Math.round(s.y), s.n, s.n);
    for (const s of F.coins) if (s.life > .5 || Math.floor(s.life * 16) % 2) { box_(s.x, s.y, 3, '#C9841E'); box_(s.x, s.y - 1, 1, '#FFE7A0'); }
    // the blow itself, when it was not a boss: a star that opens slowly
    if (F.on && !(B && B.final) && F.t < 1.3) { const u = F.t / 1.3, r = 6 + u * 24; for (let i = 0; i < 8; i++) ray(F.spot.x, F.spot.y - 2, i * .785 + .2, r, r + 12 * (1 - u), i % 2 ? pal[1] : pal[2], 2); ring(F.spot.x, F.spot.y - 2, r * .8, pal[2], 1); }
  }

  // over the top of the whole picture, 768 wide
  function screen() {
    if (F.g !== G || !F.on) return;
    const B = F.boss && F.boss.final ? F.boss : null, pal = G.pal, calm = !!DISP.flash;
    const flash = B ? (B.broke && !calm ? 1 - (B.t - BREAK) / .35 : 0) : !calm ? 1 - F.t / .22 : 0;
    if (flash > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, flash) * (B ? .85 : .5); rectF(pal[2], 0, 0, VW, VH); ctx.restore(); }
    // two dark bars close in, as at the pictures
    const h = Math.round(46 * ease(cut(F.t / .4))); rectF('#000', -200, 0, VW + 400, h); rectF('#000', -200, VH - h, VW + 400, h);
    const at = B ? F.t - BREAK - .25 : F.t - .35; if (at < 0) return;
    const y = VH - 128 - Math.round((1 - ease(cut(at / .25))) * -60), fit = (s, k) => { while (k > 2 && textW(s, k) > VW - 60) k--; return k; };
    const k = fit(F.word, B ? 6 : 5), w = Math.max(textW(F.word, k), F.sub ? textW(F.sub, 2) : 0) + 48, x = Math.round((VW - w) / 2), tall = F.sub ? 82 : 58;
    rectF(pal[2], x - 3, y - 3, w + 6, tall + 6); rectF(pal[1], x, y, w, tall); rectF(pal[0], x + 4, y + 4, w - 8, tall - 8);
    T2(F.word, VW / 2, y + (58 - 7 * k) / 2, pal[2], k, pal, 'c'); if (F.sub) T2(F.sub, VW / 2, y + 56, pal[1], 2, pal, 'c');
  }
  return { bossDown, fell, tick, view, world, screen, hold, skip, state: () => F };
})();
