'use strict';
// ===== Mystic Arcade: local-network play. The host runs the only simulation; other devices send buttons and draw its state. =====
// Devices never stream video. A tiny relay (PC: launcher/lan-relay.js, Android: LanServer.java) passes text between them.
const LAN = { PORT: 8766, role: null, ws: null, G: null, peers: new Map(), slots: [], ips: [], msg: '', status: '', tick: 0, uid: 0, sfx: [], tv: false, kind: 'player' };
const lanHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const LAN_VER = lanHash('net2' + JSON.stringify(KITS) + JSON.stringify(CFG) + JSON.stringify(MODES.map(m => m.id)) + WORLDS.length);   // both ends must run the same rules
const lanStore = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const lanToken = (() => { let t = lanStore('mm_lan_id'); if (!t) { t = Math.random().toString(36).slice(2, 12); lanStore('mm_lan_id', t); } return t; })();

// ---------- state <-> text ----------
const SKIP = { cl: 1, b: 1, a: 1, ab: 1, path: 1, aiPath: 1, aiGoal: 1, plan: 1, done: 1, hit: 1, fn: 1, net: 1, trail: 1, home: 0, px: 1, py: 1, nx: 1, ny: 1 };
function lanPack() {
  for (const list of [G.enemies, G.projs, G.minions]) for (const e of list) if (!e.uid) e.uid = ++LAN.uid;
  const tiles = []; for (let i = 0; i < G.t.length; i++) if (G.t[i] !== LAN.base[i]) tiles.push(i, G.t[i]);
  const s = {
    time: G.time, bonusTime: G.bonusTime, exitOpen: G.exitOpen, over: G.over, endT: G.endT, frenzy: G.frenzy, shake: G.shake, banner: G.banner,
    players: G.players, enemies: G.enemies, items: G.items, projs: G.projs, fx: G.fx, fires: G.fires, orbs: G.orbs, drops: G.drops, minions: G.minions, fields: G.fields, mines: G.mines, warns: G.warns,
    traps: G.W.traps, chests: G.W.chests, spawners: G.W.spawners, secrets: G.W.secrets, tiles,
    winner: G.winner ? G.winner.id : null, ranking: G.ranking ? G.ranking.map(p => p.id) : null, paused: U.screen === 'pause'
  };
  return JSON.stringify(s, function (k, v) {
    if (SKIP[k]) return undefined;
    if ((k === 'own' || k === 'from') && v && v.isPlayer) return { $p: v.id };
    return typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v;
  });
}
function lanApply(s) {
  const P = G.players;
  const link = o => { if (o) for (const k of ['own', 'from']) if (o[k] && o[k].$p !== undefined) o[k] = P[o[k].$p]; return o; };
  const merge = (cur, inc) => { // keep object identity so movement can be smoothed
    const by = new Map(cur.map(e => [e.uid, e]));
    return inc.map(n => { link(n); const o = by.get(n.uid); if (!o) { n.nx = n.x; n.ny = n.y; return n; } const x = o.x, y = o.y; Object.assign(o, n); o.nx = n.x; o.ny = n.y; o.x = x; o.y = y; return o; });
  };
  s.players.forEach((n, i) => { const o = P[i], x = o.x, y = o.y, away = o.nx === undefined; Object.assign(o, n); o.cl = CLASSES[o.cls]; o.nx = n.x; o.ny = n.y; if (!away) { o.x = x; o.y = y; } });
  G.enemies = merge(G.enemies, s.enemies); for (const e of G.enemies) e.b = BEST[e.id];
  G.projs = merge(G.projs, s.projs); G.minions = merge(G.minions, s.minions);
  for (const k of ['items', 'fx', 'fires', 'orbs', 'drops', 'fields', 'mines', 'warns']) { s[k].forEach(link); G[k] = s[k]; }
  G.W.traps = s.traps; G.W.chests = s.chests; G.W.spawners = s.spawners; G.W.secrets = s.secrets;
  const redraw = G.exitOpen !== s.exitOpen; G.exitOpen = s.exitOpen;
  for (let i = 0; i < s.tiles.length; i += 2) if (G.t[s.tiles[i]] !== s.tiles[i + 1]) { const at = s.tiles[i]; setTile(at % MW, (at / MW) | 0, s.tiles[i + 1]); }
  if (redraw) G.redrawAll();
  for (const k of ['time', 'bonusTime', 'over', 'endT', 'frenzy', 'shake', 'banner', 'paused']) G[k] = s[k];
  G.winner = s.winner === null ? null : P[s.winner]; G.ranking = s.ranking ? s.ranking.map(i => P[i]) : undefined;
}
function lanSmooth() {
  for (const list of [G.players, G.enemies, G.projs, G.minions]) for (const e of list) {
    if (e.nx === undefined) continue; const dx = e.nx - e.x, dy = e.ny - e.y;
    if (Math.abs(dx) > 40 || Math.abs(dy) > 40) { if (e.isPlayer && e.alive) NET.jump(); e.x = e.nx; e.y = e.ny; } else { e.x += dx * .45; e.y += dy * .45; }
  }
}

// ---------- connection ----------
function lanOpen(addr, onOpen, onText) {
  lanCloseSocket();
  let ws; try { ws = new WebSocket('ws://' + addr + ':' + LAN.PORT); } catch (e) { LAN.status = 'BAD ADDRESS'; return; }
  LAN.ws = ws;
  ws.onopen = () => { if (LAN.ws === ws) onOpen(); };
  ws.onmessage = ev => { if (LAN.ws === ws) { try { onText(String(ev.data)); } catch (e) { console.error('lan', e.message, e.stack); } } };
  ws.onclose = () => { if (LAN.ws === ws) { LAN.ws = null; lanLost(); } };
  ws.onerror = () => { };
}
function lanCloseSocket() { const w = LAN.ws; LAN.ws = null; if (w) { try { w.onclose = null; w.close(); } catch (e) { } } }
function lanLeave() {
  lanCloseSocket(); clearTimeout(LAN.retry);
  const n = MN(); if (LAN.role === 'host' && n && n.lanStop) n.lanStop();
  NET.end(); LAN.role = null; LAN.G = null; LAN.peers.clear(); LAN.status = ''; LAN.msg = ''; LAN.rtt = null; LAN.room = '';
}
function lanLost() {
  if (LAN.role === 'host') { LAN.status = 'CANNOT HOST ON THIS DEVICE - UPDATE THE APP'; if (LAN.opened) { LAN.status = 'THE LAN SERVICE STOPPED'; } for (const p of LAN.peers.keys()) lanGone(p); LAN.opened = false; return; }
  if (LAN.role === 'client' && !LAN.refused) { NET.drop(); LAN.rtt = null; LAN.status = 'CONNECTION LOST - RETRYING'; LAN.retry = setTimeout(() => { if (LAN.role === 'client' && !LAN.ws) lanConnect(); }, 1500); }
}
const lanTo = (id, o) => { if (LAN.ws && LAN.ws.readyState === 1) LAN.ws.send(id + '|' + JSON.stringify(o)); };
const lanUp = o => { if (LAN.ws && LAN.ws.readyState === 1) LAN.ws.send(JSON.stringify(o)); };

// ---------- host ----------
const newSlot = i => ({ kind: 'cpu', cls: [0, 2, 9, 7][i], cos: i, ready: false, peer: 0, token: '' });
function lanHost() {
  lanLeave(); LAN.role = 'host'; LAN.opened = false; LAN.ips = []; LAN.status = 'STARTING...';
  LAN.room = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
  LAN.slots = [0, 1, 2, 3].map(newSlot); Object.assign(LAN.slots[0], { kind: 'host', cls: U.sel, cos: U.cos });
  const n = MN(); if (n && n.lanHost) n.lanHost();
  const connect = tries => lanOpen('127.0.0.1', () => LAN.ws.send('H'), t => {
    if (t[0] === 'W') { LAN.opened = true; LAN.ips = t.slice(1).split(',').filter(Boolean); LAN.status = ''; }
    else if (t[0] === '+') LAN.peers.set(+t.slice(1), { id: +t.slice(1), q: [], last: null, role: null, slot: -1 });
    else if (t[0] === '-') lanGone(+t.slice(1));
    else if (t[0] === 'M') { const i = t.indexOf('|'), p = LAN.peers.get(+t.slice(1, i)); if (p) { let m; try { m = JSON.parse(t.slice(i + 1)); } catch (e) { return; } lanFromPeer(p, m); } }
  });
  setTimeout(() => { if (LAN.role === 'host') connect(); }, n && n.lanHost ? 400 : 0);
}
const lanMs = id => { const p = LAN.peers.get(id); return p && p.rtt != null ? ' ' + Math.round(p.rtt) + 'MS' : ''; };
function lanFromPeer(p, m) {
  if (m.t === 'ping') { p.rtt = m.rtt; lanTo(p.id, { t: 'pong', at: m.at }); return; }
  if (m.t === 'hello') {
    if (m.ver !== LAN_VER) { lanTo(p.id, { t: 'no', why: 'DIFFERENT GAME VERSION - UPDATE BOTH' }); return; }
    p.role = m.role === 'tv' ? 'tv' : 'player'; p.token = String(m.token).slice(0, 20);
    if (p.role === 'player') {
      let i = LAN.slots.findIndex(s => s.token === p.token);
      if (i < 0 && !LAN.G) i = LAN.slots.findIndex(s => s.kind === 'cpu');
      if (i < 0) { lanTo(p.id, { t: 'no', why: LAN.G ? 'MATCH IN PROGRESS - TRY AFTER IT' : 'THE ARENA IS FULL' }); return; }
      for (const o of LAN.peers.values()) if (o !== p && o.slot === i) o.slot = -1;   // the same tablet reconnecting
      const s = LAN.slots[i]; p.slot = i; s.peer = p.id; s.token = p.token; s.kind = 'human';
      if (!LAN.G) { s.cls = clamp(m.cls | 0, 0, 15); s.cos = clamp(m.cos | 0, 0, 3); s.ready = false; }
      else { const q = G.players[i]; q.ai = false; q.net = p; }
    }
    if (LAN.G) lanSendStart(p.id);
    lanSendLobby();
  } else if (m.t === 'pick' && p.slot >= 0 && !LAN.G) { const s = LAN.slots[p.slot]; s.cls = clamp(m.cls | 0, 0, 15); s.cos = clamp(m.cos | 0, 0, 3); s.ready = !!m.ready; lanSendLobby(); }
  else if (m.t === 'in') { p.q.push(m.c); if (p.q.length > 30) p.q.splice(0, p.q.length - 30); }
}
function lanGone(id) {
  const p = LAN.peers.get(id); if (!p) return; LAN.peers.delete(id); if (p.role) NET.drop();
  if (p.slot >= 0) {
    const s = LAN.slots[p.slot]; s.peer = 0;
    if (LAN.G) { const q = G.players[p.slot]; q.ai = true; q.net = null; q.plan = null; s.kind = 'away'; announce('P' + (p.slot + 1) + ' DROPPED - CPU TAKES OVER', 2.5); }
    else Object.assign(s, newSlot(p.slot));
    lanSendLobby();
  }
}
const lanTvHere = () => LAN.tv || [...LAN.peers.values()].some(p => p.role === 'tv');
function lanSendLobby() {
  for (const p of LAN.peers.values()) if (p.role) lanTo(p.id, { t: 'lobby', room: LAN.room, mode: U.mode, world: U.world, you: p.slot, tv: lanTvHere(), playing: !!LAN.G, slots: LAN.slots.map(s => ({ kind: s.kind, cls: s.cls, cos: s.cos, ready: s.ready, rtt: (LAN.peers.get(s.peer) || {}).rtt })) });
}
function lanSendStart(to) {
  const p = LAN.peers.get(to);
  lanTo(to, { t: 'start', seed: G.seed, world: G.worldIdx, mode: G.mode, pcolors: G.pcolors, you: p.slot, tv: lanTvHere(), players: G.players.map(q => ({ cls: q.cls, cos: q.cos })) });
}
function lanStartMatch() {
  if (LAN.slots.some(s => s.kind === 'human' && !s.ready)) { LAN.msg = 'WAITING FOR EVERYONE TO BE READY'; sfx('hurt'); return; }
  LAN.msg = ''; const me = LAN.tv ? -1 : 0;
  if (LAN.tv && LAN.slots[0].kind === 'host') Object.assign(LAN.slots[0], newSlot(0));
  if (!LAN.tv) LAN.slots[0].kind = 'host';
  startMatch({ cls: LAN.slots[0].cls, cos: LAN.slots[0].cos, seed: 0 });
  LAN.slots.forEach((s, i) => {
    const human = s.kind === 'host' || s.kind === 'human';
    const q = G.players[i] = makePlayer(i, s.cls, s.cos, !human);
    if (s.kind === 'human') q.net = LAN.peers.get(s.peer) || null;
    if (s.kind === 'human' && !q.net) q.ai = true;
  });
  G.me = me < 0 ? 0 : me; G.tv = me < 0; LAN.G = G; LAN.base = null; lanBase();
  for (const p of LAN.peers.values()) { p.q.length = 0; p.last = null; p.sw = p.it = undefined; if (p.role) lanSendStart(p.id); }
}
function lanBase() { LAN.base = G.t.slice(); }
// a remote warrior's buttons, one queued change per simulation step so quick taps are never merged away
function lanControl(p) {
  const n = p.net, c = n.q.length ? (n.last = n.q.shift()) : n.last;
  if (!c) return { mx: 0, my: 0, attack: false, spec: false, block: false, swap: 0, interact: false };
  const swap = n.sw === undefined ? 0 : Math.sign(c.sw - n.sw), interact = n.it !== undefined && c.it > n.it; n.sw = c.sw; n.it = c.it;
  return { mx: clamp(+c.mx || 0, -1, 1), my: clamp(+c.my || 0, -1, 1), attack: !!c.a, spec: !!c.s, block: !!c.b, swap, interact };
}
{
  const local = humanControl;
  humanControl = function () { return this && this.net ? lanControl(this) : local.call(this); };
  const rumble = Input.rumble;
  Input.rumble = (...a) => { if (!LAN.muteRumble) rumble(...a); };
  const update = updatePlayer;
  updatePlayer = (p, dt) => { LAN.muteRumble = !!p.net; try { update(p, dt); } finally { LAN.muteRumble = false; } };   // the host never buzzes for someone else
  const play = Sfx.play;
  Sfx.play = n => { if (LAN.role === 'host' && LAN.G && LAN.sfx.length < 24 && !LAN.sfx.includes(n)) LAN.sfx.push(n); play(n); };
}

// ---------- client ----------
const C = { addr: lanStore('mm_lan_host') || (location.protocol.startsWith('http') ? location.hostname : '192.168.1.'), lobby: null, cls: 0, cos: 0, ready: false, cur: 0, sw: 0, it: 0, sent: '', since: 0, quit: false };
function lanJoin(addr, kind) {
  lanLeave(); LAN.role = 'client'; LAN.kind = kind; LAN.refused = false; C.addr = addr; C.lobby = null; C.ready = false; C.cls = U.sel; C.cos = U.cos; C.quit = false;
  lanStore('mm_lan_host', addr); U.screen = 'arclobby'; lanConnect();
}
function lanConnect() {
  LAN.status = 'CONNECTING TO ' + C.addr + '...';
  lanOpen(C.addr, () => { LAN.ws.send('J'); lanUp({ t: 'hello', ver: LAN_VER, role: LAN.kind, token: lanToken, cls: C.cls, cos: C.cos }); C.sent = ''; }, t => {
    if (t === 'N') { LAN.status = 'NO MATCH IS BEING HOSTED THERE'; return; }
    const m = JSON.parse(t);
    if (m.t === 'pong') { const r = performance.now() - m.at; LAN.rtt = LAN.rtt == null ? r : LAN.rtt * .6 + r * .4; LAN.pongAt = performance.now(); NET.rtt(r); return; }
    if (m.t === 'no') { LAN.refused = true; LAN.status = m.why; }
    else if (m.t === 'lobby') {
      LAN.status = ''; C.lobby = m; LAN.tvHere = m.tv; LAN.room = m.room; U.mode = m.mode; U.world = m.world;
      if (m.you >= 0) { C.ready = m.slots[m.you].ready; }
      if (!m.playing && (U.screen === 'results' || U.screen === 'game' || U.screen === 'versus' || U.screen === 'pause')) { LAN.G = null; U.screen = 'arclobby'; }
    } else if (m.t === 'start') {
      LAN.status = ''; LAN.tvHere = m.tv; Spr.cache.clear();
      newGame({ cls: m.players[0].cls, cos: m.players[0].cos, world: m.world, mode: m.mode, seed: m.seed, pcolors: m.pcolors });
      G.players = m.players.map((q, i) => makePlayer(i, q.cls, q.cos, false));
      G.enemies.length = 0; G.items.length = 0; G.me = Math.max(0, m.you); G.tv = LAN.kind === 'tv'; initLayer(); LAN.G = G; startVersus(); C.sent = '';
    } else if (m.t === 's' && LAN.G === G) {
      NET.snap(); lanApply(JSON.parse(m.s)); for (const n of m.fx) sfx(n);
      if (U.screen === 'versus' || U.screen === 'arclobby') U.screen = 'game';
      if (G.over && G.endT > 2.2 && U.screen === 'game') U.screen = 'results';
    }
  });
}
function lanSendInput() {
  const idle = U.screen !== 'game' || C.quit;
  const [mx, my] = idle ? [0, 0] : Input.vec();
  if (!idle) { if (Input.pressed('nextw')) C.sw++; if (Input.pressed('prevw')) C.sw--; if (Input.pressed('interact')) C.it++; }
  const c = { mx: Math.round(mx * 100) / 100, my: Math.round(my * 100) / 100, a: !idle && Input.down('attack') ? 1 : 0, b: !idle && Input.down('block') ? 1 : 0, s: !idle && Input.down('swap') ? 1 : 0, sw: C.sw, it: C.it };
  const s = JSON.stringify(c);
  if (s !== C.sent || ++C.since >= 15) { C.sent = s; C.since = 0; lanUp({ t: 'in', c }); }
}

// ---------- camera choice ----------
function lanSpectate() { // TV screens and fallen warriors can follow anyone
  if (!G.tv && G.players[G.me].alive && !G.players[G.me].escaped) { G.follow = undefined; return; }
  const h = Input.pressed('nextw') || Input.pressed('right') ? 1 : Input.pressed('prevw') || Input.pressed('left') ? 3 : 0;
  if (G.follow === undefined) G.follow = G.me;
  if (h) { for (let k = 0; k < 4; k++) { G.follow = (G.follow + h) % 4; const p = G.players[G.follow]; if (p.alive && !p.escaped) break; } }
}

// ---------- menus ----------
const ARC = { cur: 0, addrEdit: false, found: [] };
const arcRows = () => ['HOST A GAME', 'FIND A GAME', 'FIND A GAME AS TV SCREEN', 'TYPE THE HOST ADDRESS'];
const canSearch = () => { const n = MN(); return !!(n && n.lanFound) || location.protocol.startsWith('http'); };
function lanFound() { const n = MN(); if (!n || !n.lanFound) return []; try { return JSON.parse(n.lanFound()); } catch (e) { return []; } }
function updateArcade() {
  if (U.ed) { const r = edUpdate(); if (r === 'ok') { C.addr = edText().trim(); U.ed = null; if (C.addr) lanJoin(C.addr, 'player'); } else if (r === 'cancel') U.ed = null; return; }
  if (Input.pressed('block') || Input.pressed('select')) { lanLeave(); U.screen = 'title'; sfx('menu'); return; }
  const d = menuNav(); if (d) { ARC.cur = (ARC.cur + d + 4) % 4; sfx('menu'); }
  if (Input.pressed('attack') || Input.pressed('start')) {
    sfx('ok');
    if (ARC.cur === 0) { lanHost(); U.screen = 'archost'; LAN.cur = 0; }
    else if (ARC.cur === 3) edStart('addr', C.addr, 15, ' .0123456789');
    else { ARC.kind = ARC.cur === 2 ? 'tv' : 'player'; ARC.found = []; ARC.pick = 0; ARC.since = U.menuT; lanFound(); U.screen = 'arcfind'; }
  }
}
// ---------- searching for a host ----------
function updateFind() {
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'arcade'; sfx('menu'); return; }
  if (++LAN.tick % 20 === 0) {
    const was = ARC.found[ARC.pick]; ARC.found = lanFound();
    // a browser page opened from the host already knows where it is
    if (!(MN() && MN().lanFound) && location.protocol.startsWith('http')) ARC.found = [location.hostname];
    ARC.pick = Math.max(0, ARC.found.indexOf(was));
  }
  const d = menuNav(); if (d && ARC.found.length) { ARC.pick = (ARC.pick + d + ARC.found.length) % ARC.found.length; sfx('menu'); }
  if ((Input.pressed('attack') || Input.pressed('start')) && ARC.found[ARC.pick]) { sfx('ok'); lanJoin(ARC.found[ARC.pick], ARC.kind); }
}
function drawFind() {
  const pal = arcFrame('FIND A GAME'), dots = '...'.slice(0, 1 + (U.menuT * 2 | 0) % 3);
  if (ARC.found.length) {
    T2('GAME FOUND! PRESS A TO JOIN', VW / 2, 110, 2, 2, pal, 'c');
    ARC.found.slice(0, 4).forEach((ip, i) => arcRow(pal, 160 + i * 34, ARC.pick === i, 'JOIN THE GAME AT', ip));
  } else {
    T2(canSearch() ? 'SEARCHING THE WI-FI' + dots : 'THIS APP CANNOT SEARCH', VW / 2, 120, 2, 2, pal, 'c');
    (canSearch() ? ['1. ON ONE DEVICE PICK HOST A GAME', '2. LEAVE THAT SCREEN OPEN', '3. KEEP EVERYTHING ON THE SAME WI-FI', '', 'NOTHING AFTER A WHILE? PRESS B AND', 'TYPE THE ADDRESS THE HOST SHOWS.', 'ON A PC HOST, ALLOW IT IN THE FIREWALL.'] : ['INSTALL THE NEWEST MYSTIC MAZE APP,', 'OR PRESS B AND TYPE THE ADDRESS', 'THE HOST SHOWS.']).forEach((l, i) => T2(l, VW / 2, 190 + i * 28, 1, 2, pal, 'c'));
  }
  T2('A (ATTACK): JOIN   B (GUARD): BACK', VW / 2, 478, 1, 1, pal, 'c');
}
const HOSTROWS = ['START MATCH', 'MODE', 'WORLD', 'THIS SCREEN', 'MY WARRIOR', 'MY COSTUME'];
function updateHostLobby() {
  if (Input.pressed('block') || Input.pressed('select')) { lanLeave(); U.screen = 'arcade'; sfx('menu'); return; }
  const d = menuNav(); if (d) { LAN.cur = (LAN.cur + d + HOSTROWS.length) % HOSTROWS.length; sfx('menu'); }
  const h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), go = Input.pressed('attack') || Input.pressed('start'), k = HOSTROWS[LAN.cur], me = LAN.slots[0];
  const step = h || (go && k !== 'START MATCH' ? 1 : 0);
  if (k === 'START MATCH' && go) lanStartMatch();
  else if (step) {
    if (k === 'MODE') U.mode = (U.mode + step + MODES.length) % MODES.length;
    else if (k === 'WORLD') U.world = (U.world + step + WORLDS.length) % WORLDS.length;
    else if (k === 'THIS SCREEN') { LAN.tv = !LAN.tv; Object.assign(me, newSlot(0), LAN.tv ? {} : { kind: 'host', cls: U.sel, cos: U.cos }); }
    else if (k === 'MY WARRIOR' && !LAN.tv) me.cls = U.sel = (me.cls + step + 16) % 16;
    else if (k === 'MY COSTUME' && !LAN.tv) me.cos = U.cos = (me.cos + step + 4) % 4;
    sfx('menu'); lanSendLobby();
  }
}
function updateClientLobby() {
  if (Input.pressed('block') || Input.pressed('select')) { if (C.ready) { C.ready = false; lanUp({ t: 'pick', cls: C.cls, cos: C.cos, ready: false }); } else { lanLeave(); U.screen = 'arcade'; } sfx('menu'); return; }
  const L = C.lobby; if (!L || LAN.kind === 'tv' || L.you < 0) return;
  const d = menuNav(); if (d) { C.cur = (C.cur + d + 3) % 3; sfx('menu'); }
  const h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), go = Input.pressed('attack') || Input.pressed('start');
  const step = h || (go && C.cur < 2 ? 1 : 0);
  if (step && C.cur < 2) { if (C.cur === 0) C.cls = U.sel = (C.cls + step + 16) % 16; else C.cos = U.cos = (C.cos + step + 4) % 4; C.ready = false; }
  else if (go && C.cur === 2) C.ready = !C.ready; else return;
  sfx('menu'); lanUp({ t: 'pick', cls: C.cls, cos: C.cos, ready: C.ready });
}
function arcFrame(title) {
  const pal = WORLDS[U.world].pal; rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(64, 36, 640, 472, pal); T2(title, VW / 2, 52, 2, 4, pal, 'c'); return pal;
}
function arcRow(pal, y, sel, label, value) { if (sel) rectF(pal[1], 84, y - 4, 600, 22); T2((sel ? '>' : ' ') + label, 92, y, sel ? 0 : 2, 2, pal); if (value !== undefined) T2(value, 676, y, sel ? 0 : 2, 2, pal, 'r'); }
function drawArcade() {
  const pal = arcFrame('LOCAL ARCADE');
  T2('PLAY ON THE SAME WI-FI. NO INTERNET NEEDED.', VW / 2, 100, 1, 2, pal, 'c');
  arcRows().forEach((r, i) => arcRow(pal, 150 + i * 34, ARC.cur === i, r, i === 3 ? C.addr : undefined));
  if (U.ed) { box(150, 310, 468, 96, pal); T2('HOST ADDRESS', VW / 2, 322, 2, 2, pal, 'c'); drawEd(219, 352, pal); T2('UP/DOWN: DIGIT   LEFT/RIGHT: MOVE   A: OK', VW / 2, 388, 1, 1, pal, 'c'); }
  else ['ONE DEVICE: HOST A GAME (THE PC IS BEST)', 'EVERY OTHER DEVICE: FIND A GAME', 'UP TO 4 PLAYERS. THE CPU FILLS EMPTY PLACES'].forEach((l, i) => T2(l, VW / 2, 320 + i * 30, i === 2 ? 1 : 2, 2, pal, 'c'));
  T2('A (ATTACK): OK   B (GUARD): BACK', VW / 2, 478, 1, 1, pal, 'c');
}
const SLOTNAME = { host: 'HOST', human: 'PLAYER', cpu: 'CPU', away: 'CPU (AWAY)' };
function arcSlots(pal, slots, y, you) {
  slots.forEach((s, i) => { const Y = y + i * 24; rectF(PCOL[i], 92, Y, 14, 14); T2('P' + (i + 1) + '  ' + CLASSES[s.cls].name, 116, Y, 2, 2, pal); T2((i === you ? 'YOU ' : '') + SLOTNAME[s.kind] + (s.kind === 'human' ? (s.ready ? ' READY' : ' ...') + lanMs(s.peer) : ''), 676, Y, s.kind === 'cpu' ? 1 : 2, 2, pal, 'r'); });
}
function drawHostLobby() {
  const pal = arcFrame('HOSTING'), me = LAN.slots[0];
  T2(LAN.status || (LAN.ips.length ? 'JOIN ' + LAN.ips.slice(0, 2).join(' OR ') + '   ROOM ' + LAN.room : 'NO WI-FI ADDRESS FOUND'), VW / 2, 96, 2, 2, pal, 'c');
  const val = ['', MODES[U.mode].name, WORLDS[U.world].name, LAN.tv ? 'TV ARENA ONLY' : 'I PLAY', LAN.tv ? '-' : CLASSES[me.cls].name, LAN.tv ? '-' : String(me.cos + 1)];
  HOSTROWS.forEach((r, i) => arcRow(pal, 130 + i * 28, LAN.cur === i, r, val[i] || undefined));
  arcSlots(pal, LAN.slots, 304, -1);
  const peers = [...LAN.peers.values()], tvs = peers.filter(p => p.role === 'tv').length, joined = LAN.slots.filter(s => s.kind === 'human').length;
  T2('ON EACH OTHER DEVICE:', VW / 2, 406, 1, 2, pal, 'c');
  T2('LOCAL ARCADE > FIND A GAME', VW / 2, 426, 2, 2, pal, 'c');
  T2(LAN.msg || (joined || tvs ? joined + ' PLAYER' + (joined === 1 ? '' : 'S') + ' JOINED' + (tvs ? ' + TV' : '') + ' - START WHEN ALL ARE READY' : 'WAITING FOR PLAYERS. THIS SCREEN STAYS OPEN'), VW / 2, 450, 1, 1, pal, 'c');
  T2('LEFT/RIGHT: CHANGE   A: OK   B: STOP HOSTING', VW / 2, 478, 1, 1, pal, 'c');
}
function drawClientLobby() {
  const pal = arcFrame(LAN.kind === 'tv' ? 'TV ARENA' : 'ARCADE LOBBY'), L = C.lobby;
  if (LAN.status) T2(LAN.status, VW / 2, 110, 2, 2, pal, 'c');
  if (L) {
    T2(MODES[L.mode].name + '  -  ' + WORLDS[L.world].name, VW / 2, 140, 1, 2, pal, 'c');
    T2('ROOM ' + L.room + '   HOST ' + C.addr, VW / 2, 98, 2, 2, pal, 'c'); NET.badge(pal, VW / 2 - 70, 446);
    if (LAN.kind !== 'tv' && L.you >= 0) { arcRow(pal, 180, C.cur === 0, 'WARRIOR', CLASSES[C.cls].name); arcRow(pal, 208, C.cur === 1, 'COSTUME', String(C.cos + 1)); arcRow(pal, 236, C.cur === 2, C.ready ? 'READY!' : 'PRESS A WHEN READY'); }
    else T2(L.playing ? 'MATCH IN PROGRESS' : 'WAITING FOR THE HOST TO START', VW / 2, 200, 2, 2, pal, 'c');
    arcSlots(pal, L.slots, 296, L.you);
  }
  T2('B: ' + (C.ready ? 'NOT READY' : 'LEAVE'), VW / 2, 478, 1, 1, pal, 'c');
}

// ---------- hooks into the game's screen loop ----------
{
  const update = updateUI, draw = render, music = musicTick;
  musicTick = dt => { // with a TV in the room the tablets leave the soundtrack to it
    if (LAN.role === 'client' && LAN.kind === 'player' && LAN.tvHere && LAN.G) { if (MSE.state() !== 'off') MSE.stop(); return; }
    music(dt);
  };
  updateUI = dt => {
    if (U.screen === 'arcade') { U.menuT += dt; musicTick(dt); return updateArcade(); }
    if (U.screen === 'archost') { U.menuT += dt; musicTick(dt); return updateHostLobby(); }
    if (U.screen === 'arclobby') { U.menuT += dt; musicTick(dt); return updateClientLobby(); }
    if (U.screen === 'arcfind') { U.menuT += dt; musicTick(dt); return updateFind(); }
    if (U.screen === 'netlog') { U.menuT += dt; return updateNetLog(); }
    if (LAN.role === 'client') {
      U.menuT += dt; try { musicTick(dt); } catch (e) { }
      if (U.screen === 'versus') U.vsT += dt;
      if (U.screen === 'game') {
        if (Input.pressed('start')) { C.quit = !C.quit; sfx('menu'); }
        if (C.quit) { if (Input.pressed('attack')) { lanLeave(); U.screen = 'title'; return; } if (Input.pressed('block')) C.quit = false; }
        if (Input.pressed('select')) lanZoom();
        lanSpectate(); lanSmooth();
      } else if (U.screen === 'results' && Input.pressed('block')) { lanLeave(); U.screen = 'title'; return; }
      lanSendInput(); return;
    }
    if (LAN.role === 'host' && LAN.G === G && U.screen === 'game') lanSpectate();
    const was = U.screen;
    update(dt);
    if (LAN.role !== 'host') return;
    if (LAN.G && (U.screen === 'title' || U.screen === 'qsheet') && (was === 'results' || was === 'pause')) { // back to the lobby for the next round
      LAN.G = null; LAN.slots.forEach((s, i) => { if (s.kind === 'away') Object.assign(s, newSlot(i)); s.ready = false; }); U.screen = 'archost'; lanSendLobby();
    }
    if (LAN.G && (U.screen === 'game' || U.screen === 'pause' || U.screen === 'results') && ++LAN.tick % 3 === 0 && LAN.peers.size) {
      lanTo(0, { t: 's', s: lanPack(), fx: LAN.sfx }); LAN.sfx = [];
    } else if (LAN.tick % 3 === 0) ++LAN.tick;
    if (U.screen === 'versus' && ++LAN.tick % 60 === 0) lanSendLobby();   // keeps quiet connections alive
  };
  render = () => {
    if (U.screen === 'arcade') return drawArcade();
    if (U.screen === 'archost') return drawHostLobby();
    if (U.screen === 'arclobby') return drawClientLobby();
    if (U.screen === 'arcfind') return drawFind();
    if (U.screen === 'netlog') return drawNetLog();
    draw();
    if (LAN.role && (U.screen === 'game')) { NET.frame(); if (LAN.role === 'client') NET.badge(G.pal, 4, VH - 14); NET.overlay(G.pal); }
    if (LAN.role === 'client' && G && (U.screen === 'game' || U.screen === 'results')) {
      const pal = G.pal;
      if (C.quit) { box(184, 230, 400, 90, pal); T2('LEAVE THE MATCH?', VW / 2, 248, 2, 3, pal, 'c'); T2('A: LEAVE   B: STAY', VW / 2, 292, 1, 2, pal, 'c'); }
      else if (G.paused) { box(234, 240, 300, 56, pal); T2('HOST PAUSED', VW / 2, 258, 2, 3, pal, 'c'); }
      if (LAN.status) { box(134, 500, 500, 30, pal); T2(LAN.status, VW / 2, 508, 2, 2, pal, 'c'); }
      if (U.screen === 'results') T2('WAITING FOR THE HOST    B: LEAVE', VW / 2, 524, 2, 1, pal, 'c');
    }
  };
}
function lanZoom() { U.zoom = (U.zoom + 1) % ZOOMS.length; U.zoomMsg = 1.2; lanStore('mm_zoom', U.zoom); sfx('menu'); }
// ---------- connection quality and diagnostics ----------
const NET = (() => {
  let ov = lanStore('mm_netov') === '1', rec = null, sec = null, lastSnap = 0;
  const load = () => { try { return JSON.parse(lanStore('mm_netlog') || '[]'); } catch (e) { return []; } };
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
  const fresh = () => ({ at: Date.now(), role: LAN.role === 'host' ? 'HOST' : LAN.kind.toUpperCase(), room: LAN.room, secs: 0, fps: [], rtt: [], gap: 0, jumps: 0, drops: 0 });
  const api = {
    get on() { return ov; }, toggle() { ov = !ov; lanStore('mm_netov', ov ? '1' : '0'); },
    log: load,
    begin() { if (!rec) { rec = fresh(); sec = { t: performance.now(), n: 0 }; lastSnap = 0; } },
    frame() {
      if (!LAN.G) return; api.begin(); sec.n++; const now = performance.now(), d = now - sec.t;
      if (d < 1000) return;
      if (d < 3000) { rec.fps.push(Math.round(sec.n * 1000 / d)); rec.secs++; if (LAN.role === 'host') for (const p of LAN.peers.values()) if (p.rtt != null) { rec.rtt.push(Math.round(p.rtt)); } }
      sec = { t: now, n: 0 };
    },
    rtt(r) { if (rec) rec.rtt.push(Math.round(r)); },
    snap() { const now = performance.now(); if (rec && lastSnap && U.screen === 'game') rec.gap = Math.max(rec.gap, Math.round(now - lastSnap)); lastSnap = now; LAN.gap = 0; LAN.snapAt = now; },
    jump() { if (rec) rec.jumps++; },
    drop() { if (rec) rec.drops++; },
    end() {
      if (!rec) return; const r = rec; rec = null; if (r.secs < 3) return;
      const sum = { at: r.at, role: r.role, room: r.room, secs: r.secs, fps: avg(r.fps), fpsMin: r.fps.length ? Math.min(...r.fps) : null, rtt: avg(r.rtt), rttMax: r.rtt.length ? Math.max(...r.rtt) : null, gap: r.gap, jumps: r.jumps, drops: r.drops };
      lanStore('mm_netlog', JSON.stringify([sum].concat(load()).slice(0, 20))); console.log('MMNET ' + JSON.stringify(sum));
    },
    quality() {
      const now = performance.now(); if (LAN.rtt == null || now - LAN.pongAt > 4000) return 0;
      const stall = U.screen === 'game' && LAN.snapAt ? now - LAN.snapAt : 0;
      return LAN.rtt < 60 && stall < 200 ? 3 : LAN.rtt < 150 && stall < 600 ? 2 : 1;
    },
    badge(pal, x, y) {
      const q = api.quality(); rectF(pal[0], x - 2, y - 3, 140, 14);
      for (let i = 0; i < 3; i++) rectF(i < q ? pal[2] : pal[1], x + i * 6, y + 6 - i * 3, 4, 3 + i * 3);
      T2(q ? ['', 'POOR', 'FAIR', 'GOOD'][q] + ' ' + Math.round(LAN.rtt) + 'MS' : 'NO SIGNAL', x + 22, y + 1, q > 1 ? 2 : 1, 1, pal);
    },
    overlay(pal) {
      if (!ov || !rec) return;
      const lines = ['FPS ' + (rec.fps[rec.fps.length - 1] || '-') + '  JUMPS ' + rec.jumps + '  DROPS ' + rec.drops];
      if (LAN.role === 'host') lines.push([...LAN.peers.values()].map(p => (p.role === 'tv' ? 'TV' : 'P' + (p.slot + 1)) + ' ' + (p.rtt != null ? Math.round(p.rtt) : '-') + 'MS').join('  '));
      else lines.push('WORST GAP ' + rec.gap + 'MS');
      lines.forEach((l, i) => { rectF(pal[0], VW - textW(l, 1) - 8, VH - 26 + i * 11, textW(l, 1) + 6, 10); T2(l, VW - 5, VH - 25 + i * 11, 2, 1, pal, 'r'); });
    }
  };
  return api;
})();
function updateNetLog() { if (Input.pressed('block') || Input.pressed('start') || Input.pressed('select') || Input.pressed('attack')) { U.screen = 'settings'; sfx('menu'); } }
function drawNetLog() {
  const pal = arcFrame('NETWORK LOG'), L = NET.log().slice(0, 8);
  if (!L.length) T2('NO LAN MATCHES RECORDED YET', VW / 2, 200, 1, 2, pal, 'c');
  L.forEach((r, i) => {
    const y = 96 + i * 46, d = new Date(r.at), n = v => v == null ? '-' : v;
    T2(d.getMonth() + 1 + '/' + d.getDate() + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') + '  ' + r.role + '  ROOM ' + r.room + '  ' + r.secs + 'S', 92, y, 2, 2, pal);
    T2('FPS ' + n(r.fps) + ' (LOW ' + n(r.fpsMin) + ')   PING ' + n(r.rtt) + ' (MAX ' + n(r.rttMax) + ')   GAP ' + r.gap + '   JUMPS ' + r.jumps + '   DROPS ' + r.drops, 92, y + 20, 1, 1, pal);
  });
  T2('A OR B: BACK', VW / 2, 478, 1, 1, pal, 'c');
}
// every second: heartbeat and ping, close finished match records, and tell the Android app not to restart for an update mid-game
setInterval(() => {
  if (LAN.role === 'client') lanUp({ t: 'ping', at: performance.now(), rtt: LAN.rtt == null ? null : Math.round(LAN.rtt) });
  else if (LAN.role === 'host') { if (LAN.ws && LAN.ws.readyState === 1) LAN.ws.send('-1|'); if (!LAN.G) lanSendLobby(); }
  if (LAN.role && U.screen !== 'game' && U.screen !== 'pause') NET.end();
  const n = MN(); if (n && n.setBusy) n.setBusy(!!LAN.role || /^(game|pause|versus)$/.test(U.screen));
}, 1000);
