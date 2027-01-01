'use strict';
// ===== Adaptive display: a match takes the shape of the screen, pixels stay square and the maze keeps its size =====
// The maze is the same 768x512 world on every device. What changes is only how much room there is around it, and how much
// of it the camera shows. Menus keep their own 768x544 picture, with dungeon stone behind them out to the edges.
const View = (() => {
  const MAXW = 1500, MAXH = 720;
  const mode = () => DISP.view || (DISP.scale === 'stretch' ? 'stretch' : 'auto');   // a saved Stretch stays Stretch
  const NAMES = ['auto', 'adaptive', 'classic', 'stretch'];
  const playing = () => (U.screen === 'game' || U.screen === 'pause') && typeof G !== 'undefined' && !!G && !!G.players;
  const applies = () => (mode() === 'auto' || mode() === 'adaptive') && playing() && !(typeof LAN !== 'undefined' && LAN.pad) && !(window.Skin && Skin.on);
  // the room there is for the picture, in screen points
  function room() {
    const safe = document.getElementById('safe'), sw = (safe && safe.clientWidth) || innerWidth, sh = (safe && safe.clientHeight) || innerHeight;
    const panels = document.body.classList.contains('touch') && !(window.Modern && Modern.on) && !(window.TouchNav && TouchNav.menu());
    return [sw - (panels ? Math.round(clamp(sw * .13, 118, 200)) + Math.round(clamp(Math.min(sw * .24, sh * .5), 150, 300)) : 0), sh];
  }
  // the picture's size for a match with this much HUD above and below
  function size(top, bot) {
    const h = AH * TS + top + bot, [w, sh] = room(), a = w > 0 && sh > 0 ? w / sh : VW / h;
    if (a >= VW / h) return [Math.min(MAXW, Math.round(h * a / 2) * 2), h];
    return [VW, Math.min(MAXH, Math.round(VW / a / 2) * 2)];
  }
  const off = () => Math.round((SW - VW) / 2);   // where the middle 768 columns start

  // ---------- what stands beside the maze when the screen is wider than it ----------
  const SIDES = new Map();
  function stone(w, width, height) {
    const key = [w, width, height].join(); let c = SIDES.get(key); if (c) return c;
    const s = shades(w); c = document.createElement('canvas'); c.width = width; c.height = height;
    const g = c.getContext('2d'), r = (col, x, y, ww, hh) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
    r(s.bg, 0, 0, width, height);
    for (let y = 0; y < height; y += 20) for (let x = -((y / 20) % 2) * 20, i = 0; x < width; x += 40, i++) { const k = hash(i * 131 + y * 7 + w); r(mix(s.d, s.m, .06 + k * .09), x + 1, y + 1, 38, 18); r(mix(s.d, s.m, .16 + k * .09), x + 1, y + 1, 38, 2); }
    if (SIDES.size > 6) SIDES.clear(); SIDES.set(key, c); return c;
  }
  // what is happening to a warrior right now, the most pressing first
  function states(p) {
    const L = [];
    if (p.aw) L.push('AWAKENED'); if (p.frozen > 0) L.push('FROZEN'); if (p.poison > 0) L.push('POISONED'); if (p.root > 0) L.push('ROOTED'); if (p.slow > 0 || p.chill > 0) L.push('SLOWED'); if (p.shieldBreak > 0) L.push('GUARD BROKE');
    return L.concat(hudBuffs(p));
  }
  // lines that belong to the game being played, at most three
  function facts(p) {
    const L = [];
    const C = (G.champ || G.championship) && typeof Expedition !== 'undefined' && Expedition.hero && Expedition.hero.fw.run && Expedition.hero.fw.run.champ;
    if (C) { const t = G.champ ? p.id : p.team, order = Champ.table(C), pts = Champ.total(C, t); L.push(['CUP ' + pts + (pts === 1 ? ' PT' : ' PTS'), 2]); if (C.log.length) L.push(['STANDS ' + ORDINAL[order.indexOf(t) + 1], 1]); }
    if (G.rush) L.push(['CARRY ' + thousands(p.pouch || 0), p.pouch ? 2 : 1]);
    if (G.hunt) L.push(['EMPTIES ' + (p.xtal || 0), p.xtal ? 2 : 1], ['CAUGHT ' + (p.sec || 0), 2]);
    if (G.jail) L.push(['FREED ' + (p.freed || 0), 2]);
    if (G.seals) L.push(['SEALS ' + (p.seals || 0), 2]);
    if (p.key) L.push([p.key === 'gold' ? 'GOLD KEY!' : 'MYSTIC KEY!', Math.floor(G.time * 4) % 2 ? 2 : 1]);
    if (G.teams && !G.stage) { const crew = Teams.crew(p.team).filter(q => !q.benched); if (crew.length > 1) L.push(['ALLIES UP ' + crew.filter(q => q !== p && q.alive && !q.out).length + '/' + (crew.length - 1), 1]); }
    return L.slice(0, 3);
  }
  // one warrior beside the maze: who, how they are, what they hold and what they have done
  function card(p, cx, y, cw, h) {
    const pal = G.pal, s = shades(G.worldIdx), col = G.pcolors ? colOf(p) : pal[2], down = !p.alive || p.out || p.escaped, x = cx - cw / 2, L = states(p), blink = Math.floor(G.time * 5) % 2;
    const say = (t, yy, c, big) => T2(t, cx, yy, c, big && textW(t, 2) <= cw - 10 ? 2 : 1, pal, 'c');
    const bar = (yy, f, c) => { rectF(s.lo, x + 8, yy, cw - 16, 7); rectF(c, x + 8, yy, Math.round((cw - 16) * clamp(f, 0, 1)), 7); };
    plate(x, y, cw, h, p.aw && blink ? pal[2] : s.stone, s.bg);
    rectF(col, x + 8, y + 5, cw - 16, 17); T2(p.pn ? 'P' + p.pn : p.ai ? 'CPU' : 'P' + (p.id + 1), cx, y + 7, 0, 2, pal, 'c');
    // the portrait wears what is happening: a glow when awakened, a flicker when poisoned, ice when frozen
    if (p.aw && !down) { const r = 27 + Math.round(3 * Math.sin(G.time * 8)); ctx.globalAlpha = .3; rectF(pal[2], cx - r, y + 50 - r, r * 2, r * 2); ctx.globalAlpha = 1; for (let i = 0; i < 6; i++) { const a = G.time * 2 + i * 1.047; rectF(pal[2], Math.round(cx + Math.cos(a) * 30) - 1, Math.round(y + 50 + Math.sin(a) * 26) - 1, 3, 3); } }
    if (p.frozen > 0) { rectF(pal[2], cx - 28, y + 24, 56, 54); rectF(pal[0], cx - 25, y + 27, 50, 48); }
    const sick = p.poison > 0 && blink;
    ctx.globalAlpha = down ? .35 : 1; ctx.drawImage(Spr.get('warrior', [pal[0], sick ? pal[1] : col, pal[2]], { cls: p.cls, cos: p.cos || 0, dir: 2, frame: Math.floor(G.time * 2) % 2 }), Math.round(cx - 24), y + 26, 48, 48); ctx.globalAlpha = 1;
    say(CLASSES[p.cls].name, y + 79, s.l, true);
    if (down) say(p.escaped ? 'ESCAPED' : p.out ? 'OUT' : p.respawnT > 0 ? 'BACK IN ' + Math.ceil(p.respawnT) : 'FALLEN', y + 96, pal[1]);
    else if (L.length) say(L[Math.floor(G.time / 1.2) % L.length], y + 96, blink ? pal[2] : pal[1]);
    bar(y + 107, down ? 0 : p.hp / p.maxhp, col); bar(y + 116, down ? 0 : p.mana / 100, pal[1]);
    say(thousands(G.ms || G.rush ? p.ms : p.score), y + 128, s.gold, true);
    say('KILLS ' + p.stats.kills + (cw >= 120 ? '   FALLS ' + p.stats.deaths : ''), y + 147, s.l); if (cw < 120) say('FALLS ' + p.stats.deaths, y + 156, s.dim);
    // the two weapons, the one in hand lit, with what is left in it
    [0, 1].forEach(i => hudWeapon(p, i, cx - 33 + i * 35, y + 168, 31, pal, false));
    if (p.weapons[1] !== undefined && p.uses > 0) T2(String(p.uses), cx + 17, y + 202, 2, 1, pal, 'c');
    hudStones(p, cx - 16, y + 208, pal);
    facts(p).forEach(([t, c], i) => T2(t, cx, y + 219 + i * 10, c, 1, pal, 'c'));
  }
  // x, width: one side of the maze. who: the warriors shown on it
  function side(x, width, who, inner) {
    const w = G.worldIdx, s = shades(w);
    ctx.drawImage(stone(w, width, FH), x, OY);
    rectF(s.gold, inner, OY, 4, FH);
    if (width < 96 || (window.Modern && Modern.on)) return;   // under the glass controls: plain stone
    const cx = x + width / 2, cw = Math.min(150, width - 12), h = Math.floor((FH - 12) / 2);
    who.forEach((p, i) => card(p, cx, OY + 4 + i * (h + 4), cw, h));
  }
  // called with the maze already drawn in the window (vx, vy, vw, vh): fill what is left of the screen
  function surround(vx, vy, vw, vh) {
    const s = shades(G.worldIdx);
    if (vy > OY) { ctx.drawImage(stone(G.worldIdx, SW, vy - OY), 0, OY); rectF(s.gold, vx, vy - 4, vw, 4); }
    if (vy + vh < OY + FH) { ctx.drawImage(stone(G.worldIdx, SW, OY + FH - vy - vh), 0, vy + vh); rectF(s.gold, vx, vy + vh, vw, 4); }
    if (vx <= 0) return;
    const P = (G.teams && !G.stage ? Teams.shown() : G.players).slice(0, 4).filter(Boolean);
    side(0, vx, [P[0], P[2]].filter(Boolean), vx - 4); side(SW - vx, vx, [P[1], P[3]].filter(Boolean), SW - vx);
  }
  // the HUD is drawn 768 wide in the middle: its bars are carried on to the edges
  function bars() {
    if (SW <= VW) return;
    const pal = G.pal;
    for (const [y, h, line] of [[0, OY, OY - 2], [OY + FH, VH - OY - FH, OY + FH]]) if (h > 0) { rectF(pal[0], 0, y, SW, h); rectF(pal[2], 0, line, SW, 2); }
  }

  // ---------- the page around the picture ----------
  let backKey = '';
  function backdropPage() {
    const key = mode() === 'classic' ? 'none' : String(playing() ? G.worldIdx : U.world | 0);
    if (key === backKey) return; backKey = key;
    try { const s = document.body.style; if (key === 'none') { s.backgroundImage = ''; return; }
      const c = stone(+key, 240, 160); s.backgroundImage = 'linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url(' + c.toDataURL() + ')'; } catch (e) { }
  }

  // ---------- small notices over the picture ----------
  const el = (css, text) => { const e = document.createElement('div'); e.style.cssText = css; if (text) e.textContent = text; document.body.appendChild(e); return e; };
  const LOOK = 'position:fixed;left:50%;transform:translateX(-50%);z-index:9;display:none;font:bold 15px monospace;letter-spacing:2px;padding:10px 16px;background:#000;color:#fff;border:3px solid #fff;white-space:nowrap';
  const note = el(LOOK + ';top:12%;pointer-events:none'), chip = el(LOOK + ';top:8px;cursor:pointer;touch-action:none');
  let noteT = 0, chipT = 0;
  function say(text) { note.textContent = text; note.style.display = 'block'; clearTimeout(noteT); noteT = setTimeout(() => { note.style.display = 'none'; }, 2200); }
  // a touch while a controller is in charge does not bring the buttons back by itself: it offers to
  function offer(yes) { chip.textContent = 'SHOW TOUCH CONTROLS'; chip.style.display = 'block'; clearTimeout(chipT); chipT = setTimeout(() => { chip.style.display = 'none'; }, 3200); chip.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); chip.style.display = 'none'; yes(); }; }

  Input.on((what, data) => {
    if (what === 'connected') say('CONTROLLER CONNECTED');
    if (what === 'disconnected' && data.mine) {
      say('CONTROLLER DISCONNECTED');
      Input.use(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'kb');
      if (window.applyTouch) applyTouch(true);
      // a match against the computer on this screen alone can wait; one that others are playing goes on
      if (U.screen === 'game' && G && !G.over && !G.online && !G.auto && !(typeof LAN !== 'undefined' && LAN.G === G) && !U.couch) { U.screen = 'pause'; U.pauseCur = 0; }
    }
  });
  // on a phone the first match starts with the closer camera; a zoom the player chose is never overridden
  try { if (localStorage.getItem('mm_zoom') === null && Math.min(innerWidth, innerHeight) < 500 && matchMedia('(pointer: coarse)').matches) U.zoom = 1; } catch (e) { }

  return { mode, NAMES, applies, size, off, surround, bars, backdropPage, say, offer };
})();
