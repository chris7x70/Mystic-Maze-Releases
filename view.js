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
    const panels = document.body.classList.contains('touch') && !(window.Modern && Modern.on);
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
  // x, width: one side of the maze. who: the warriors shown on it
  function side(x, width, who, inner) {
    const w = G.worldIdx, s = shades(w), pal = G.pal;
    ctx.drawImage(stone(w, width, FH), x, OY);
    rectF(s.gold, inner, OY, 4, FH);
    if (width < 96 || (window.Modern && Modern.on)) return;   // under the glass controls: plain stone
    const cx = x + width / 2, cw = Math.min(150, width - 16);
    torch(cx, OY + 34, s, inner % 3, 1);
    who.forEach((p, i) => {
      const y = OY + 90 + i * Math.floor((FH - 100) / 2), col = G.pcolors ? colOf(p) : pal[2], down = !p.alive || p.out;
      plate(cx - cw / 2, y, cw, 160, s.stone, s.bg);
      rectF(col, cx - cw / 2 + 8, y + 6, cw - 16, 20); T2(p.pn ? 'P' + p.pn : p.ai ? 'CPU' : 'P' + (p.id + 1), cx, y + 9, 0, 2, pal, 'c');
      ctx.globalAlpha = down ? .35 : 1; ctx.drawImage(Spr.get('warrior', [pal[0], col, pal[2]], { cls: p.cls, cos: p.cos || 0, dir: 2, frame: Math.floor(G.time * 2) % 2 }), Math.round(cx - 32), y + 32, 64, 64); ctx.globalAlpha = 1;
      const name = CLASSES[p.cls].name; T2(name, cx, y + 102, s.l, textW(name, 2) > cw - 8 ? 1 : 2, pal, 'c');
      rectF(s.lo, cx - cw / 2 + 12, y + 122, cw - 24, 8); if (!down) rectF(col, cx - cw / 2 + 12, y + 122, Math.round((cw - 24) * clamp(p.hp / p.maxhp, 0, 1)), 8);
      T2(String(G.ms || G.rush ? p.ms : p.score), cx, y + 138, s.gold, 2, pal, 'c');
    });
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
