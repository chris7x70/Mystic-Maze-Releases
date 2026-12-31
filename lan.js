'use strict';
// ===== Mystic Arcade: local-network play. The host runs the only simulation; other devices send buttons and draw its state. =====
// Devices never stream video. A tiny relay (PC: launcher/lan-relay.js, Android: LanServer.java) passes text between them.
const LAN = { PORT: 8766, role: null, ws: null, G: null, peers: new Map(), slots: [], ips: [], msg: '', status: '', tick: 0, uid: 0, sfx: [], tv: false, kind: 'player', split: true, duo: false, pad: false, at: null };   // at: which warrior each of the four places plays (nothing: the one with the same number)
const lobbyFormat = () => teamPlay() ? FORMATS[QUICK.f] : FORMATS[0], lanAt = i => LAN.at && LAN.at[i] !== undefined ? LAN.at[i] : i;
const lanHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const LAN_VER = lanHash('net21' + JSON.stringify(DEFENSES) + JSON.stringify(ULT) + JSON.stringify(POWER_UP) + JSON.stringify(KITS) + JSON.stringify(CFG) + JSON.stringify(MODES.map(m => m.id)) + WORLDS.length);   // both ends must run the same rules
const lanStore = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const lanToken = (() => { let t = lanStore('mm_lan_id'); if (!t) { t = Math.random().toString(36).slice(2, 12); lanStore('mm_lan_id', t); } return t; })();

// ---------- state <-> text ----------
const SKIP = { cl: 1, b: 1, a: 1, ab: 1, path: 1, out: 1, aiPath: 1, aiGoal: 1, plan: 1, done: 1, hit: 1, fn: 1, net: 1, trail: 1, home: 0, px: 1, py: 1, nx: 1, ny: 1, U: 1, mk: 1, mood: 1, paid: 1, way: 1, hk: 1, cast: 1, kept: 1, tie: 1, behind: 1, want: 1, holds_: 1 };
function lanPack() {
  for (const list of [G.enemies, G.projs, G.minions]) for (const e of list) if (!e.uid) e.uid = ++LAN.uid;
  const tiles = []; for (let i = 0; i < G.t.length; i++) if (G.t[i] !== LAN.base[i]) tiles.push(i, G.t[i]);
  const s = {
    time: G.time, lms: !!G.lms, eco: G.eco && { id: G.eco.id, left: G.eco.left }, bonusTime: G.bonusTime, lost: !!G.lost, failed: !!G.failed, overtime: !!G.overtime, wave: G.wave, exitOpen: G.exitOpen, over: G.over, endT: G.endT, frenzy: G.frenzy, shake: G.shake, banner: G.banner,
    players: G.players, enemies: G.enemies, items: G.items, projs: G.projs, fx: G.fx, fires: G.fires, orbs: G.orbs, drops: G.drops, minions: G.minions, fields: G.fields, mines: G.mines, warns: G.warns, wards: G.wards, webs: G.webs || [], ground: G.ground || null,
    traps: G.W.traps, chests: G.W.chests, spawners: G.W.spawners, secrets: G.W.secrets, tiles,
    seals: G.seals, rush: G.rush, hunt: G.hunt, jail: G.jail, brk: G.brk, siege: G.siege, royale: G.royale, teams: G.teams, winner: G.winner ? G.winner.id : null, ranking: G.ranking ? G.ranking.map(p => p.id) : null, paused: U.screen === 'pause'
  };
  return JSON.stringify(s, function (k, v) {
    if (SKIP[k] || (k === 'move' && v && v.mv)) return undefined;   // a boss's planned attack stays on the host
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
  s.players.forEach((n, i) => { const o = P[i], x = o.x, y = o.y, away = o.nx === undefined, stood = o.alive; Object.assign(o, n); if (stood && !n.alive && !n.benched && !away && (s.lms || G.mode === 'last' || G.mode === 'survival') && typeof Fallen !== 'undefined') Fallen.fall(o, true); o.cl = CLASSES[o.cls]; o.nx = n.x; o.ny = n.y; if (!away) { o.x = x; o.y = y; } });
  G.enemies = merge(G.enemies, s.enemies); for (const e of G.enemies) e.b = BEST[e.id];
  G.projs = merge(G.projs, s.projs); G.minions = merge(G.minions, s.minions);
  for (const k of ['items', 'fx', 'fires', 'orbs', 'drops', 'fields', 'mines', 'warns', 'wards', 'webs']) { s[k].forEach(link); G[k] = s[k]; }
  G.W.traps = s.traps; G.W.chests = s.chests; G.W.spawners = s.spawners; G.W.secrets = s.secrets;
  G.eco = s.eco || null; G.ground = s.ground || null;
  const redraw = G.exitOpen !== s.exitOpen; G.exitOpen = s.exitOpen;
  const was = G.lanTiles || [], now = G.lanTiles = s.tiles.filter((v, i) => i % 2 === 0), still = new Set(now); if (LAN.base) for (const at of was) if (!still.has(at) && G.t[at] !== LAN.base[at]) setTile(at % MW, (at / MW) | 0, LAN.base[at]);   // back to how the maze began, such as a gate that opened again
  for (let i = 0; i < s.tiles.length; i += 2) if (G.t[s.tiles[i]] !== s.tiles[i + 1]) { const at = s.tiles[i]; setTile(at % MW, (at / MW) | 0, s.tiles[i + 1]); }
  if (s.rush) G.rush = s.rush; if (s.hunt) { const kept = G.hunt && G.hunt.kept; G.hunt = s.hunt; if (kept) G.hunt.kept = kept; }
  if (s.brk) G.brk = s.brk; if (s.siege) G.siege = s.siege; if (s.royale) G.royale = s.royale; if (s.teams) G.teams = s.teams;
  if (s.jail) { const was = G.jail && G.jail.men; G.jail = s.jail; if (s.jail.exit) G.W.exit = s.jail.exit; s.jail.men.forEach((m, i) => { m.nx = m.x; m.ny = m.y; if (was && was[i] && m.st === 1) { m.x = was[i].x; m.y = was[i].y; } }); }
  if (s.seals) { G.seals = s.seals; if (s.seals.exit) G.W.exit = s.seals.exit; } if (redraw) G.redrawAll();
  for (const k of ['lost', 'failed', 'overtime', 'wave', 'time', 'bonusTime', 'over', 'endT', 'frenzy', 'shake', 'banner', 'paused']) G[k] = s[k];
  G.winner = s.winner === null ? null : P[s.winner]; G.ranking = s.ranking ? s.ranking.map(i => P[i]) : undefined; if (G.hunt && G.hunt.result && !G.hunt.kept) Hunter.keep();   // this device keeps what its own player caught
}
// what a controller shows: its own warrior, nothing about the maze
const PADKEYS = ['x', 'y', 'dir', 'hp', 'maxhp', 'mana', 'alive', 'escaped', 'out', 'respawnT', 'weapons', 'wi', 'uses', 'power', 'boots', 'rangeB', 'score', 'ms', 'key', 'stones', 'aw', 'shieldE', 'shieldMax', 'shieldBreak', 'charge', 'sCharge', 'cd', 'gCd', 'xtal', 'aimT', 'pouch', 'bank', 'jail', 'pk'];
function lanPadCard(p) { const o = {}; for (const k of PADKEYS) if (p[k] !== undefined && typeof p[k] !== 'function') o[k] = typeof p[k] === 'number' ? Math.round(p[k] * 100) / 100 : p[k]; if (o.aw) o.aw = { t: Math.round((p.aw.t || 0) * 10) / 10, used: !!p.aw.used }; return o; }
function lanSmooth() {
  for (const list of [G.players, G.enemies, G.projs, G.minions, G.jail ? G.jail.men : []]) for (const e of list) {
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
  if (LAN.role === 'host' && DESK()) DESK().closeScreens(); LAN.arena = LAN.board = 0; LAN.stopAsk = 0; LAN.help = false; clearTimeout(LAN.slow);
  LAN.wasUp = false; NET.end(); LAN.role = null; LAN.at = null; LAN.pad = false; LAN.quest = false; LAN.G = null; LAN.peers.clear(); LAN.status = ''; LAN.msg = ''; LAN.rtt = null; LAN.room = '';
}
function lanLost() {
  if (LAN.role === 'host') { // the server went away without being asked to: start it again, the lobby stays
    LAN.status = LAN.opened ? 'SERVER STOPPED - RESTARTING' : 'CANNOT START SERVER - RETRYING';
    for (const p of [...LAN.peers.keys()]) lanGone(p);
    LAN.opened = false; clearTimeout(LAN.retry); LAN.retry = setTimeout(() => { if (LAN.role === 'host' && !LAN.ws) lanServe(); }, 2000); return;
  }
  if (LAN.role === 'client' && !LAN.refused) {
    NET.drop(); LAN.rtt = null; clearTimeout(LAN.slow);
    if (C.lobby) LAN.status = 'LOST CONNECTION - RECONNECTING...';
    else if (!LAN.noHost) { LAN.status = 'NO ANSWER FROM THAT ADDRESS'; LAN.help = true; }
    LAN.retry = setTimeout(() => { if (LAN.role === 'client' && !LAN.ws) lanConnect(); }, 1500);
  }
}
const lanTo = (id, o) => { if (LAN.ws && LAN.ws.readyState === 1) LAN.ws.send(id + '|' + JSON.stringify(o)); };
const lanUp = o => { if (LAN.ws && LAN.ws.readyState === 1) LAN.ws.send(JSON.stringify(o)); };

// ---------- host ----------
const newSlot = i => ({ kind: 'cpu', pad: false, cls: [0, 2, 9, 7][i], cos: i, ready: false, peer: 0, token: '' });
function lanHost(duo) {
  lanLeave(); LAN.duo = !!duo; LAN.handed = false; if (duo) { LAN.tv = false; LAN.split = true; } LAN.role = 'host'; LAN.web = false; LAN.opened = false; LAN.ips = []; LAN.status = 'STARTING...';
  LAN.room = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
  LAN.slots = [0, 1, 2, 3].map(newSlot); if (!LAN.tv) Object.assign(LAN.slots[0], { kind: 'host', cls: U.sel, cos: U.cos });
  lanServe();
}
function lanServe() {
  const n = MN(); if (n && n.lanHost) { if (n.lanStop && LAN.wasUp) n.lanStop(); n.lanHost(); }
  const connect = () => lanOpen('127.0.0.1', () => LAN.ws.send('H'), t => {
    if (t[0] === 'W') { LAN.opened = LAN.wasUp = true; lanCard(); LAN.ips = t.slice(1).split(',').filter(Boolean); LAN.status = ''; }
    else if (t[0] === 'P') LAN.web = true;   // this relay hands the controller page to phones
    else if (t[0] === '+') LAN.peers.set(+t.slice(1), { id: +t.slice(1), q: [], last: null, role: null, slot: -1 });
    else if (t[0] === '-') lanGone(+t.slice(1));
    else if (t[0] === 'M') { const i = t.indexOf('|'), p = LAN.peers.get(+t.slice(1, i)); if (p) { let m; try { m = JSON.parse(t.slice(i + 1)); } catch (e) { return; } lanFromPeer(p, m); } }
  });
  setTimeout(() => { if (LAN.role === 'host' && !LAN.ws) connect(); }, n && n.lanHost ? 400 : 0);
}
const lanMs = id => { const p = LAN.peers.get(id); return p && p.rtt != null ? ' ' + Math.round(p.rtt) + 'MS' : ''; };
function lanFromPeer(p, m) {
  if (m.t === 'ping') { p.rtt = m.rtt; lanTo(p.id, { t: 'pong', at: m.at }); return; }
  if (m.t === 'hello') {
    if (m.ver !== LAN_VER) { lanTo(p.id, { t: 'no', why: 'ALL PLAYERS MUST UPDATE TO THE SAME VERSION' }); return; }
    p.role = m.role === 'tv' ? 'tv' : 'player'; p.pad = m.role === 'pad'; p.token = String(m.token).slice(0, 20); if (LAN.quest) return Coop.join(p, m);
    if (p.role === 'player') {
      let i = LAN.slots.findIndex(s => s.token === p.token);
      if (i < 0 && !LAN.G && p.pad && LAN.duo && !LAN.tv && LAN.slots.some(s => s.pad)) { lanSeat(false); LAN.handed = true; }   // the second controller takes over from the PC, which becomes the shared screen
      if (i < 0 && !LAN.G) i = LAN.slots.findIndex(s => s.kind === 'cpu');
      if (i < 0) { lanTo(p.id, { t: 'no', why: LAN.G ? 'MATCH IN PROGRESS - TRY AFTER IT' : 'ALL FOUR PLAYER SLOTS ARE OCCUPIED' }); return; }
      for (const o of LAN.peers.values()) if (o !== p && o.slot === i) o.slot = -1;   // the same tablet reconnecting
      const s = LAN.slots[i]; p.slot = i; s.peer = p.id; s.token = p.token; s.kind = 'human'; s.pad = p.pad;
      if (!LAN.G) { s.cls = clamp(m.cls | 0, 0, 15); s.cos = clamp(m.cos | 0, 0, 3); s.ready = false; }
      else { const q = G.players[lanAt(i)]; q.ai = false; q.net = p; }
    }
    if (LAN.G) lanSendStart(p.id);
    lanSendLobby();
  } else if (m.t === 'pick' && p.slot >= 0 && !LAN.G) { const s = LAN.slots[p.slot]; s.cls = clamp(m.cls | 0, 0, 15); s.cos = clamp(m.cos | 0, 0, 3); s.ready = !!m.ready; lanSendLobby(); }
  else if (m.t === 'in' && m.c) { // a stick on the move only ever needs its newest position: queued up, it would lag further and further behind
    const l = p.q[p.q.length - 1], c = m.c; if (l && ['a', 'b', 's', 'l', 'u', 'sw', 'it', 'or'].every(k => l[k] === c[k])) p.q[p.q.length - 1] = c; else p.q.push(c);
    if (p.q.length > 12) p.q.splice(0, p.q.length - 12);
  } else if (m.t === 'go' && p.pad && LAN.G === G && U.screen === 'results') LAN.go = m.d === -1 ? 'back' : m.d === 2 ? 'skip' : true;
}
function lanGone(id) {
  const p = LAN.peers.get(id); if (!p) return; LAN.peers.delete(id); if (p.role) NET.drop(); if (LAN.quest) return Coop.gone(p);
  if (p.slot >= 0) {
    const s = LAN.slots[p.slot]; s.peer = 0;
    if (LAN.G) { const q = G.players[lanAt(p.slot)]; q.ai = true; q.net = null; q.plan = null; s.kind = 'away'; announce('P' + (p.slot + 1) + ' DROPPED - CPU TAKES OVER', 2.5); }
    else { Object.assign(s, newSlot(p.slot)); if (LAN.handed && LAN.slots.filter(q => q.pad).length < 2) { LAN.handed = false; lanSeat(true); } }
    lanSendLobby();
  }
}
// the host's own seat: taken (this PC plays) or given up (this PC only shows the match). Whoever sat in the first place moves along
function lanSeat(play) {
  if (play) {
    const a = LAN.slots[0];
    if (a.kind === 'human') { const j = LAN.slots.findIndex((s, i) => i && s.kind === 'cpu'); if (j < 0) return false; LAN.slots[j] = Object.assign({}, a); const p = LAN.peers.get(a.peer); if (p) p.slot = j; }
    LAN.slots[0] = Object.assign(newSlot(0), { kind: 'host', cls: U.sel, cos: U.cos });
  } else if (LAN.slots[0].kind === 'host') LAN.slots[0] = newSlot(0);
  LAN.tv = !play; return true;
}
const lanTvHere = () => LAN.tv || [...LAN.peers.values()].some(p => p.role === 'tv');
function lanSendLobby() {
  for (const p of LAN.peers.values()) if (p.role) lanTo(p.id, { t: 'lobby', room: LAN.room, mode: U.mode, world: U.world, format: lobbyFormat().name, you: p.slot, tv: lanTvHere(), auto: LAN.tv, quest: !!LAN.quest, playing: !!LAN.G, slots: LAN.slots.map(s => ({ kind: s.kind, cls: s.cls, cos: s.cos, ready: s.ready, rtt: (LAN.peers.get(s.peer) || {}).rtt })) });
}
function lanSendStart(to) {
  const p = LAN.peers.get(to);
  lanTo(to, { t: 'start', seed: G.seed, world: G.worldIdx, mode: G.mode, runes: G.runes, pcolors: G.pcolors, you: LAN.quest ? p.at : lanAt(p.slot), tv: lanTvHere(), coop: !!LAN.quest, war: !!G.teams, shape: G.shape, staged: !!G.stage, ms: G.ms, sides: G.teams && !G.stage ? G.teams : null, format: G.format, players: G.players.map(q => ({ cls: q.cls, cos: q.cos, team: q.team, no: q.no, pn: q.pn })) });
}
function lanStartMatch() {
  if (LAN.slots.some(s => s.kind === 'human' && !s.ready)) { LAN.msg = 'WAITING FOR EVERYONE TO BE READY'; sfx('hurt'); return; }
  LAN.msg = ''; const me = LAN.tv ? -1 : 0;
  if (LAN.tv && LAN.slots[0].kind === 'host') Object.assign(LAN.slots[0], newSlot(0));
  if (!LAN.tv) LAN.slots[0].kind = 'host';
  const F_ = lobbyFormat(), heads = LAN.slots.map((s, i) => ({ cls: s.cls, cos: s.cos, slot: i, live: s.kind === 'host' || s.kind === 'human' })).filter(h => h.live); heads.forEach((h, k) => { h.pn = h.slot + 1; });
  const war = F_.id !== 'free' && heads.length > 0; startMatch({ format: war ? F_.id : 'free', heads, together: QUICK.together, cls: LAN.slots[0].cls, cos: LAN.slots[0].cos, seed: 0, roster: LAN.slots.map(s => ({ cls: s.cls, cos: s.cos })) });   // the mode sets up these very warriors, so they are never replaced afterwards
  LAN.at = war ? LAN.slots.map((s, i) => { const p = G.players.find(p => p.pn && p.slot === i); return p ? p.id : -1; }) : null;
  LAN.slots.forEach((s, i) => {
    const human = s.kind === 'host' || s.kind === 'human'; if (war && !human) return;
    const q = G.players[lanAt(i)]; q.ai = !human;
    if (s.kind === 'human') q.net = LAN.peers.get(s.peer) || null;
    if (s.kind === 'human' && !q.net) q.ai = true;
  });
  const here = LAN.slots.map((s, i) => s.kind === 'host' || s.kind === 'human' && s.pad ? lanAt(i) : -1).filter(i => i >= 0);   // who plays by looking at this screen
  G.split = LAN.split && here.length === 2 ? here : null;
  G.me = me < 0 ? 0 : lanAt(me); G.tv = me < 0; if (G.split) U.zoom = 1; else if (here.length > 1 || G.tv && here.length !== 1) U.zoom = 0; else if (G.tv) { U.zoom = 1; G.follow = here[0]; } LAN.G = G; LAN.base = null; lanBase();
  for (const p of LAN.peers.values()) { p.q.length = 0; p.last = null; p.sw = p.it = p.or = undefined; if (p.role) lanSendStart(p.id); }
}
// when this screen is only the TV nobody needs to stand at it: two or more ready players start the match, and the results go back to the lobby
function lanAutoStart(dt) {
  const L = LAN.slots.filter(s => s.kind === 'human'), was = LAN.auto;
  LAN.auto = LAN.tv && !U.ed && L.length > 1 && L.every(s => s.ready) ? (was || 4) - dt : 0;
  if (LAN.auto > 0) LAN.msg = 'EVERYONE IS READY: STARTING IN ' + Math.ceil(LAN.auto);
  else if (was) { LAN.msg = ''; if (LAN.auto < 0) { LAN.auto = 0; lanStartMatch(); } }
}
function lanAutoLeave(dt) {
  LAN.seen = U.screen === 'results' ? (LAN.seen || 0) + dt : 0;
  if (LAN.go) { const go = LAN.go; LAN.go = false; if (LAN.seen > 1.2) { if (G.hunt && G.hunt.result && Hunter.showing()) Hunter[go === 'back' ? 'back' : go === 'skip' ? 'skip' : 'press'](); else if (G.teams) { if (go === true) Teams.press(); } else if (go === true && !LAN.quest) leaveResults(); } }   // a controller pressed A on the results
  if (!LAN.tv || U.screen !== 'results') { LAN.resT = 0; return; }
  if (G.hunt && G.hunt.result && Hunter.showing() && !Hunter.beat().done) return;   // the appraisal is shown to its end
  if ((LAN.resT += dt) > 15) { LAN.resT = 0; if (G.hunt && G.hunt.result && Hunter.showing()) Hunter.press(); if (U.screen === 'results') leaveResults(); }
}
function lanBase() { LAN.base = G.t.slice(); }
// a remote warrior's buttons, one queued change per simulation step so quick taps are never merged away
function lanControl(p) {
  const n = p.net, c = n.q.length ? (n.last = n.q.shift()) : n.last;
  if (!c) return { mx: 0, my: 0, attack: false, spec: false, block: false, alt: false, swap: 0, interact: false };
  const swap = n.sw === undefined ? 0 : Math.sign(c.sw - n.sw), interact = n.it !== undefined && c.it > n.it; if (n.or !== undefined && c.or > n.or && !LAN.quest) Teams.command(p, 1); n.or = c.or; n.sw = c.sw; n.it = c.it;
  return { mx: clamp(+c.mx || 0, -1, 1), my: clamp(+c.my || 0, -1, 1), attack: !!c.a, spec: !!c.s, block: !!c.b, alt: !!c.l, swap, interact, use: !!c.u };
}
{
  const local = humanControl;
  humanControl = function () { return this && this.net ? lanControl(this) : local.call(this); };
  const rumble = Input.rumble;
  Input.rumble = (...a) => { if (!LAN.muteRumble) rumble(...a); };
  const update = updatePlayer;
  updatePlayer = (p, dt) => { if (!p.net) return update(p, dt); LAN.muteRumble = true; try { update(p, dt); } finally { LAN.muteRumble = false; } };   // the host never buzzes for someone else
  const play = Sfx.play;
  Sfx.play = n => { if (LAN.role === 'host' && LAN.G && LAN.sfx.length < 24 && !LAN.sfx.includes(n)) LAN.sfx.push(n); play(n); };
}

// ---------- client ----------
const C = { addr: lanStore('mm_lan_host') || (location.protocol.startsWith('http') ? location.hostname : '192.168.1.'), lobby: null, cls: 0, cos: 0, ready: false, cur: 0, sw: 0, it: 0, or: 0, sent: '', since: 0, quit: false };
function lanJoin(addr, kind) {
  lanLeave(); LAN.role = 'client'; LAN.kind = kind; LAN.pad = kind === 'pad'; LAN.refused = false; C.addr = addr; C.lobby = null; C.ready = false; C.cls = U.sel; C.cos = U.cos; C.quit = false;
  if (!LAN.view) lanStore('mm_lan_host', addr); LAN.noHost = false; U.screen = 'arclobby'; lanConnect();
}
function lanConnect() {
  if (!LAN.help) LAN.status = 'CONNECTING TO ' + C.addr + '...'; clearTimeout(LAN.slow);   // keep the advice up while retrying
  LAN.slow = setTimeout(() => { if (LAN.role === 'client' && !C.lobby && !LAN.refused) { LAN.help = true; LAN.status = 'NO ANSWER FROM THAT ADDRESS'; lanCloseSocket(); LAN.retry = setTimeout(() => { if (LAN.role === 'client' && !LAN.ws) lanConnect(); }, 1500); } }, 6000);
  lanOpen(C.addr, () => { LAN.ws.send('J'); lanUp({ t: 'hello', ver: LAN_VER, role: LAN.kind, token: lanToken, cls: C.cls, cos: C.cos }); C.sent = ''; }, t => {
    if (t === 'N') { LAN.noHost = true; LAN.help = true; LAN.status = 'NO MYSTIC MAZE HOST FOUND'; return; }
    LAN.noHost = false; LAN.help = false; clearTimeout(LAN.slow);
    const m = JSON.parse(t);
    if (m.t === 'pong') { const r = performance.now() - m.at; LAN.rtt = LAN.rtt == null ? r : LAN.rtt * .6 + r * .4; LAN.pongAt = performance.now(); NET.rtt(r); return; }
    if (m.t === 'no') { LAN.refused = true; LAN.status = m.why; }
    else if (m.t === 'lobby') {
      LAN.status = ''; C.lobby = m; LAN.tvHere = m.tv; LAN.room = m.room; U.mode = m.mode; U.world = m.world;
      if (m.you >= 0) { C.ready = m.slots[m.you].ready; }
      if (!m.playing && (U.screen === 'results' || U.screen === 'game' || U.screen === 'versus' || U.screen === 'pause')) { LAN.G = null; U.screen = 'arclobby'; }
    } else if (m.t === 'start') {
      LAN.status = ''; LAN.tvHere = m.tv; Spr.cache.clear();
      newGame({ cls: m.players[0].cls, cos: m.players[0].cos, world: m.world, mode: m.mode, seed: m.seed, pcolors: m.pcolors, runes: m.runes, war: m.war, shape: m.shape, plain: m.staged }); if (m.staged) G.ms = m.ms;
      G.players = m.players.map((q, i) => makePlayer(i, q.cls, q.cos, false)); if (m.sides) { G.teams = m.sides; G.format = m.format; G.friendly = true; m.players.forEach((q, i) => Object.assign(G.players[i], { team: q.team, no: q.no, pn: q.pn })); }
      G.enemies.length = 0; G.items.length = 0; G.me = Math.max(0, m.you); G.tv = LAN.kind === 'tv'; if (G.tv) U.zoom = 0; if (!LAN.pad) initLayer(); LAN.G = G; G.coop = !!m.coop; if (LAN.pad) U.screen = 'game'; else startVersus(); C.sent = ''; C.done = false;
    } else if (m.t === 'p' && LAN.G === G && G) {
      G.me = m.you;
      const q = G.players[G.me], aw = q.aw; Object.assign(q, m.p); if (q.aw && aw) q.aw = Object.assign(aw, m.p.aw); G.time = m.time; G.over = m.over; G.paused = m.paused; C.done = m.done;
      if (U.screen !== 'game' && U.screen !== 'results') U.screen = 'game'; if (m.done) U.screen = 'results'; else if (U.screen === 'results') U.screen = 'game';
    } else if (m.t === 's' && LAN.G === G) {
      NET.snap(); lanApply(JSON.parse(m.s)); for (const n of m.fx) sfx(n);
      if (U.screen === 'versus' || U.screen === 'arclobby') U.screen = 'game';
      if (G.over && G.endT > (typeof Finale !== 'undefined' ? Finale.hold() : 2.2) && U.screen === 'game') U.screen = 'results';
    }
  });
}
function lanSendInput() {
  const idle = U.screen !== 'game' || C.quit;
  const [mx, my] = idle ? [0, 0] : Input.vec();
  if (!idle) { if (Input.pressed('nextw') || C.lobby && C.lobby.quest && Input.pressed('swchar')) C.sw++; if (Input.pressed('prevw')) C.sw--; if (Input.pressed('interact')) C.it++; if (Input.pressed('ordn') || Input.pressed('orup')) C.or++; }
  const c = { mx: Math.round(mx * 100) / 100, my: Math.round(my * 100) / 100, a: !idle && Input.down('attack') ? 1 : 0, b: !idle && Input.down('block') ? 1 : 0, s: !idle && Input.down('swap') ? 1 : 0, l: !idle && Input.down('alt') ? 1 : 0, u: !idle && Input.down('interact') ? 1 : 0, sw: C.sw, it: C.it, or: C.or };
  const s = JSON.stringify(c);
  if (s !== C.sent || ++C.since >= 15) { C.sent = s; C.since = 0; lanUp({ t: 'in', c }); }
}

// ---------- camera choice ----------
function lanSpectate() { // TV screens and fallen warriors can follow anyone
  if (!G.tv && G.players[G.me].alive && !G.players[G.me].escaped) { G.follow = undefined; return; }
  const h = Input.pressed('nextw') || Input.pressed('right') ? 1 : Input.pressed('prevw') || Input.pressed('left') ? 3 : 0;
  if (G.follow === undefined) G.follow = G.me;
  if (h) { const n = G.players.length; for (let k = 0; k < n; k++) { G.follow = (G.follow + (h > 1 ? n - 1 : 1)) % n; const p = G.players[G.follow]; if (p.alive && !p.escaped) break; } }
}

// ---------- menus ----------
const ARC = { cur: 0, addrEdit: false, found: [], tap: false };
// a tap on a row chooses it and presses A
const arcTap = (y, h, set) => hit(84, y, 600, h, () => { if (U.ed) return; set(); ARC.tap = true; });
const arcGo = () => ARC.tap || Input.pressed('attack') || Input.pressed('start');
const arcRows = () => window.MMPAD ? ['USE AS CONTROLLER'] : MN() ? ['USE AS CONTROLLER', 'FIND GAMES', 'HOST GAME', 'CONNECT MANUALLY', 'ARENA DISPLAY'] : ['TWO PLAYERS - SPLIT SCREEN', 'QUEST CO-OP - SPLIT SCREEN', 'HOST GAME', 'FIND GAMES', 'USE AS CONTROLLER', 'CONNECT MANUALLY', 'ARENA DISPLAY'];
const canSearch = () => { const n = MN(); return !!(DESK() || (n && n.lanFound)) || location.protocol.startsWith('http'); };
// hosts heard on the network: [{ip, info}] where info is the host's room card (null from older hosts)
function lanRooms() {
  const card = s => { try { const c = typeof s === 'string' ? JSON.parse(s) : null; return c && typeof c.name === 'string' ? c : null; } catch (e) { return null; } };
  try {
    const n = MN(), d = DESK();
    if (n && n.lanRooms) return JSON.parse(n.lanRooms()).map(r => ({ ip: r.ip, info: card(r.info) }));
    if (d) return d.rooms().map(r => ({ ip: r.ip, info: card(r.info) }));
    if (n && n.lanFound) return JSON.parse(n.lanFound()).map(ip => ({ ip, info: null }));
  } catch (e) { return []; }
  return location.protocol.startsWith('http') ? [{ ip: location.hostname, info: null }] : [];   // a browser page served by the host
}
function lanCard() {
  if (LAN.role !== 'host' || !LAN.ws || LAN.ws.readyState !== 1) return;
  const people = LAN.slots.filter(s => s.kind === 'host' || s.kind === 'human').length;
  LAN.ws.send('b|' + JSON.stringify({ v: LAN_VER, name: LAN.name, players: people, open: LAN.slots.filter(s => s.kind === 'cpu').length, mode: MODES[U.mode].name, state: LAN.G ? 'PLAYING' : 'LOBBY', dev: DESK() ? 'WINDOWS PC' : MN() ? 'ANDROID' : 'BROWSER' }));
}
function updateArcade() {
  if (U.ed) { const r = edUpdate(); if (r === 'ok') { C.addr = edText().trim(); U.ed = null; if (C.addr) lanJoin(C.addr, 'player'); } else if (r === 'cancel') U.ed = null; return; }
  if (Input.pressed('block') || Input.pressed('select')) { lanLeave(); U.screen = 'play'; sfx('menu'); return; }
  const rows = arcRows(), pick = rows[ARC.cur], d = menuNav(); if (d) { ARC.cur = (ARC.cur + d + rows.length) % rows.length; sfx('menu'); return; }
  if (arcGo()) {
    sfx('ok');
    if (window.MMPAD) lanJoin(location.hostname, 'pad');
    else if (pick[0] === 'Q') Coop.host();
    else if (pick === 'HOST GAME' || pick[0] === 'T') { lanHost(pick[0] === 'T'); U.screen = 'archost'; LAN.cur = 0; }
    else if (pick === 'CONNECT MANUALLY') edStart('addr', C.addr, 15, ' .0123456789');
    else { ARC.kind = pick === 'ARENA DISPLAY' ? 'tv' : pick === 'USE AS CONTROLLER' ? 'pad' : 'player'; ARC.auto = ARC.kind === 'pad' ? 90 : 0; ARC.found = []; ARC.pick = 0; lanRooms(); U.screen = 'arcfind'; }
  }
}
// ---------- searching for a host ----------
const findRows = () => ARC.found.length + 2;   // the games, then REFRESH and CONNECT MANUALLY
function updateFind() {
  if (U.ed) { const r = edUpdate(); if (r === 'ok') { const a = edText().trim(); U.ed = null; if (a) lanJoin(a, ARC.kind); } else if (r === 'cancel') U.ed = null; return; }
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'arcade'; sfx('menu'); return; }
  if (++LAN.tick % 20 === 0) {
    const was = ARC.found[ARC.pick], onGame = ARC.pick < ARC.found.length; ARC.found = lanRooms();
    const i = was ? ARC.found.findIndex(r => r.ip === was.ip) : -1;
    ARC.pick = i >= 0 ? i : onGame || !was ? Math.min(ARC.pick, findRows() - 1) : ARC.found.length + (ARC.pick - ARC.rows);
    ARC.pick = Math.max(0, Math.min(findRows() - 1, ARC.pick));
  }
  ARC.rows = ARC.found.length;
  if (ARC.auto > 0 && ARC.found.length === 1 && ARC.found[0].info && ARC.found[0].info.v === LAN_VER && --ARC.auto === 0) { sfx('ok'); return lanJoin(ARC.found[0].ip, 'pad'); }   // one game in the house: join it
  const d = menuNav(); if (d) { ARC.pick = (ARC.pick + d + findRows()) % findRows(); sfx('menu'); }
  if (arcGo()) {
    sfx('ok'); const r = ARC.found[ARC.pick];
    if (r) lanJoin(r.ip, ARC.kind);
    else if (ARC.pick === ARC.found.length) { ARC.found = []; ARC.pick = 0; }
    else edStart('addr', C.addr, 15, ' .0123456789');
  }
}
function drawFind() {
  const pal = arcFrame('FIND LOCAL GAMES'), dots = '...'.slice(0, 1 + (U.menuT * 2 | 0) % 3), n = Math.min(3, ARC.found.length);
  T2(!canSearch() ? 'THIS APP CANNOT SEARCH - UPDATE IT' : n ? 'PICK A GAME AND PRESS A' : 'SCANNING LOCAL NETWORK' + dots, VW / 2, 98, 2, 2, pal, 'c');
  ARC.found.slice(0, 3).forEach((r, i) => {
    const y = 134 + i * 58, sel = ARC.pick === i, c = r.info; arcTap(y - 6, 54, () => { ARC.pick = i; });
    if (sel) rectF(pal[1], 84, y - 6, 600, 48);
    T2((sel ? '>' : ' ') + (c ? c.name.slice(0, 16) : 'MYSTIC MAZE GAME'), 92, y, sel ? 0 : 2, 3, pal);
    T2('JOIN', 676, y + 4, sel ? 0 : 2, 2, pal, 'r');
    T2(!c ? 'HOST AT ' + r.ip : c.v !== LAN_VER ? 'DIFFERENT VERSION - UPDATE ALL DEVICES' : c.players + '/4 PLAYERS  ' + String(c.mode).slice(0, 16) + '  ' + (c.state === 'PLAYING' ? 'MATCH ON' : c.open ? 'OPEN' : 'FULL') + '  ' + String(c.dev).slice(0, 10), 104, y + 26, sel ? 0 : 1, 1, pal);
  });
  let y = 134 + n * 58 + 4;
  ['REFRESH', 'CONNECT MANUALLY'].forEach((t, i) => { arcRow(pal, y + i * 28, ARC.pick === ARC.found.length + i, t); arcTap(y - 7 + i * 28, 28, () => { ARC.pick = ARC.found.length + i; }); });
  if (!n) ['NO GAME YET? CHECK THAT:', 'THE HOST LOBBY IS STILL OPEN', 'BOTH ARE ON THE SAME WI-FI', 'A PC HOST IS ALLOWED IN ITS FIREWALL'].forEach((t, i) => T2(t, VW / 2, y + 90 + i * 26, i ? 1 : 2, 2, pal, 'c'));
  if (U.ed) { box(150, 300, 468, 96, pal); T2('HOST ADDRESS', VW / 2, 312, 2, 2, pal, 'c'); drawEd(219, 342, pal); T2('UP/DOWN: DIGIT   LEFT/RIGHT: MOVE   A: OK', VW / 2, 378, 1, 1, pal, 'c'); }
  T2('A (ATTACK): SELECT   B (GUARD): BACK', VW / 2, 478, 1, 1, pal, 'c');
}
const HOSTBASE = ['START MATCH', 'ADD A CONTROLLER', 'ROOM NAME', 'MODE', 'WORLD', 'THIS SCREEN', 'SPLIT SCREEN', 'MY WARRIOR', 'MY COSTUME'];
const hostRows = () => { const L = HOSTBASE.slice(); if (teamPlay()) L.splice(L.indexOf('WORLD') + 1, 0, 'TEAMS', ...(QUICK.f ? ['PLAYERS'] : [])); return DESK() ? L.concat('ARENA WINDOW', 'SCORE WINDOW') : L; };
function updateHostLobby() {
  if (U.ed) { const r = edUpdate(); if (r === 'ok') { LAN.name = edText().trim() || 'MYSTIC ARCADE'; lanStore('mm_lan_name', LAN.name); U.ed = null; lanCard(); } else if (r === 'cancel') U.ed = null; return; }
  if (Input.pressed('block') || Input.pressed('select')) { // hosting only ends on purpose: ask twice
    if (performance.now() < LAN.stopAsk) { lanLeave(); U.screen = 'arcade'; } else LAN.stopAsk = performance.now() + 3000;
    sfx('menu'); return;
  }
  const rows = hostRows(); LAN.cur = Math.min(LAN.cur, rows.length - 1); const d = menuNav(); if (d) { LAN.cur = (LAN.cur + d + rows.length) % rows.length; sfx('menu'); }
  const h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), go = arcGo(), k = rows[LAN.cur], me = LAN.slots[0];
  const step = h || (go && k !== 'START MATCH' && k !== 'ADD A CONTROLLER' && k !== 'ROOM NAME' ? 1 : 0);
  if (k === 'START MATCH' && go) lanStartMatch();
  else if (k === 'ADD A CONTROLLER') { if (step || go) { const back = () => { U.screen = 'archost'; }; Phone.open(back, back); } }
  else if (k === 'ROOM NAME' && go) edStart('room', LAN.name, 16, " ABCDEFGHIJKLMNOPQRSTUVWXYZ'0123456789");
  else if (step && (k === 'ARENA WINDOW' || k === 'SCORE WINDOW')) {
    const kind = k === 'ARENA WINDOW' ? 'arena' : 'board', many = DESK().displays().length;
    LAN[kind] = ((LAN[kind] || 0) + step + many + 1) % (many + 1); if (LAN[kind]) DESK().screen(kind, LAN[kind]); else DESK().screen(kind, 0); sfx('menu');
  }
  else if (step) {
    if (k === 'TEAMS') { QUICK.f = (QUICK.f + step + FORMATS.length) % FORMATS.length; quickStore(); } else if (k === 'PLAYERS') { QUICK.together = !QUICK.together; quickStore(); }
    else if (k === 'MODE') U.mode = (U.mode + step + MODES.length) % MODES.length;
    else if (k === 'WORLD') U.world = (U.world + step + WORLDS.length) % WORLDS.length;
    else if (k === 'THIS SCREEN') { LAN.handed = false; if (!lanSeat(LAN.tv)) LAN.msg = 'ALL FOUR PLACES ARE TAKEN'; }
    else if (k === 'SPLIT SCREEN') LAN.split = !LAN.split;
    else if (k === 'MY WARRIOR' && !LAN.tv) me.cls = U.sel = (me.cls + step + 16) % 16;
    else if (k === 'MY COSTUME' && !LAN.tv) me.cos = U.cos = (me.cos + step + 4) % 4;
    sfx('menu'); lanSendLobby();
  }
}
function updateClientLobby() {
  if (Input.pressed('block') || Input.pressed('select')) { if (C.ready) { C.ready = false; lanUp({ t: 'pick', cls: C.cls, cos: C.cos, ready: false }); } else { lanLeave(); U.screen = 'arcade'; } sfx('menu'); return; }
  const L = C.lobby; if (!L || LAN.kind === 'tv' || L.you < 0 || L.quest) return;
  const d = menuNav(); if (d) { C.cur = (C.cur + d + 3) % 3; sfx('menu'); }
  const h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), go = arcGo();
  const step = h || (go && C.cur < 2 ? 1 : 0);
  if (step && C.cur < 2) { if (C.cur === 0) C.cls = U.sel = (C.cls + step + 16) % 16; else C.cos = U.cos = (C.cos + step + 4) % 4; C.ready = false; }
  else if (go && C.cur === 2) C.ready = !C.ready; else return;
  sfx('menu'); lanUp({ t: 'pick', cls: C.cls, cos: C.cos, ready: C.ready });
}
function arcFrame(title) {
  const pal = WORLDS[U.world].pal; page(U.world, title, 64, 24, 640, 486); return pal;
}
function arcRow(pal, y, sel, label, value, h) { if (sel) rectF(pal[1], 84, y - (h < 18 ? 1 : 4), 600, h < 18 ? 16 : 22); T2((sel ? '>' : ' ') + label, 92, y, sel ? 0 : 2, 2, pal); if (value !== undefined) T2(value, 676, y, sel ? 0 : 2, 2, pal, 'r'); }
function drawArcade() {
  const pal = arcFrame('LOCAL ARCADE');
  T2('PLAY ON THE SAME WI-FI. NO INTERNET NEEDED.', VW / 2, 100, 1, 2, pal, 'c');
  arcRows().forEach((r, i) => { arcRow(pal, 132 + i * 30, ARC.cur === i, r, r === 'CONNECT MANUALLY' ? C.addr : undefined); arcTap(125 + i * 30, 30, () => { ARC.cur = i; }); });
  if (U.ed) { box(150, 310, 468, 96, pal); T2('HOST ADDRESS', VW / 2, 322, 2, 2, pal, 'c'); drawEd(219, 352, pal); T2('UP/DOWN: DIGIT   LEFT/RIGHT: MOVE   A: OK', VW / 2, 388, 1, 1, pal, 'c'); }
  else (MN() ? ['CONTROLLER: LOOK AT THE BIG SCREEN', 'FIND GAMES: PLAY ON THIS SCREEN', 'START THE GAME ON THE PC FIRST'] : ['PC AND ONE CONTROLLER, OR TWO CONTROLLERS', 'ON THE OTHER DEVICE: USE AS CONTROLLER', 'THE CPU FILLS THE EMPTY PLACES']).forEach((l, i) => T2(l, VW / 2, 352 + i * 30, i === 2 ? 1 : 2, 2, pal, 'c'));
  T2('A (ATTACK): OK   B (GUARD): BACK', VW / 2, 478, 1, 1, pal, 'c');
}
const SLOTNAME = { host: 'HOST', human: 'PLAYER', cpu: 'CPU', away: 'CPU (AWAY)' };
function arcSlots(pal, slots, y, you) {
  slots.forEach((s, i) => { const Y = y + i * 24; rectF(PCOL[i], 92, Y, 14, 14); T2('P' + (i + 1) + '  ' + CLASSES[s.cls].name, 116, Y, 2, 2, pal); T2((i === you ? 'YOU ' : '') + SLOTNAME[s.kind] + (s.kind === 'human' ? (s.ready ? ' READY' : ' ...') + lanMs(s.peer) : ''), 676, Y, s.kind === 'cpu' ? 1 : 2, 2, pal, 'r'); });
}
function drawHostLobby() {
  const pal = arcFrame('HOSTING - ACTIVE'), me = LAN.slots[0], rows = hostRows();
  T2(LAN.status || LAN.name, VW / 2, 88, 2, LAN.status ? 2 : 3, pal, 'c');
  const win = k => !LAN[k] ? 'OFF' : 'MONITOR ' + LAN[k];
  const val = { 'ADD A CONTROLLER': 'PHONE, TABLET', 'ROOM NAME': 'CHANGE', MODE: MODES[U.mode].name, WORLD: WORLDS[U.world].name, TEAMS: FORMATS[QUICK.f].name, PLAYERS: QUICK.together ? 'ON THE SAME SIDE' : 'LEAD RIVAL SIDES', 'THIS SCREEN': LAN.tv ? 'ONLY SHOWS THE GAME' : 'I PLAY TOO', 'SPLIT SCREEN': LAN.split ? 'ON FOR TWO PLAYERS' : 'OFF', 'MY WARRIOR': LAN.tv ? '-' : CLASSES[me.cls].name, 'MY COSTUME': LAN.tv ? '-' : String(me.cos + 1), 'ARENA WINDOW': win('arena'), 'SCORE WINDOW': win('board') };
  const rh = rows.length > 12 ? 16 : rows.length > 11 ? 17 : rows.length > 10 ? 18 : rows.length > 9 ? 20 : 22; rows.forEach((r, i) => { arcRow(pal, 118 + i * rh, LAN.cur === i, r, val[r], rh); arcTap(114 + i * rh, rh, () => { LAN.cur = i; }); });
  const y = 118 + rows.length * rh + 6;
  LAN.slots.forEach((s, i) => { const Y = y + i * 20; rectF(PCOL[i], 92, Y, 14, 14); T2('P' + (i + 1) + '  ' + (s.kind === 'cpu' ? 'OPEN SLOT' : CLASSES[s.cls].name), 116, Y, 2, 2, pal); T2(s.kind === 'host' ? 'HOST - READY' : s.kind === 'human' ? (s.pad ? 'CONTROLLER ' : '') + (s.ready ? 'READY' : 'CHOOSING') + lanMs(s.peer) : s.kind === 'away' ? 'CPU (AWAY)' : 'CPU IF EMPTY', 676, Y, s.kind === 'cpu' ? 1 : 2, 2, pal, 'r'); });
  const tvs = [...LAN.peers.values()].filter(p => p.role === 'tv').length, joined = LAN.slots.filter(s => s.kind === 'human').length;
  T2(LAN.duo ? 'OTHER DEVICE: LOCAL ARCADE > USE AS CONTROLLER' : 'SAME WI-FI: LOCAL ARCADE > FIND GAMES', VW / 2, 420, 2, 2, pal, 'c');
  T2(LAN.ips.length ? 'OR CONNECT MANUALLY: ' + LAN.ips.slice(0, 2).join(' OR ') : 'NO WI-FI ADDRESS FOUND', VW / 2, 440, 1, 2, pal, 'c');
  T2(LAN.msg || (joined || tvs ? joined + ' PLAYER' + (joined === 1 ? '' : 'S') + ' JOINED' + (tvs ? ' + ' + tvs + ' SCREEN' + (tvs === 1 ? '' : 'S') : '') : 'WAITING FOR PLAYERS TO JOIN. NO TIME LIMIT'), VW / 2, 462, 1, 1, pal, 'c');
  T2(performance.now() < LAN.stopAsk ? 'PRESS B AGAIN TO STOP HOSTING' : 'LEFT/RIGHT: CHANGE   A: OK   B: STOP HOSTING', VW / 2, 478, performance.now() < LAN.stopAsk ? 2 : 1, 1, pal, 'c');
  if (U.ed) { box(150, 250, 468, 96, pal); T2('ROOM NAME', VW / 2, 262, 2, 2, pal, 'c'); drawEd(208, 292, pal); T2('UP/DOWN: LETTER   LEFT/RIGHT: MOVE   A: OK', VW / 2, 328, 1, 1, pal, 'c'); }
}
function drawClientLobby() {
  const pal = arcFrame(LAN.kind === 'tv' ? 'TV ARENA' : LAN.pad ? 'CONTROLLER' : 'ARCADE LOBBY'), L = C.lobby;
  if (LAN.status) T2(LAN.status, VW / 2, 120, 2, 2, pal, 'c');
  if (LAN.help && !L) ['KEEP THE HOST LOBBY OPEN', 'CHECK THE ADDRESS: ' + C.addr, 'USE THE SAME WI-FI', 'ON A PC HOST, ALLOW MYSTIC MAZE', 'ON PRIVATE NETWORKS IN THE FIREWALL', '', 'STILL TRYING...'].forEach((t, i) => T2(t, VW / 2, 180 + i * 28, 1, 2, pal, 'c'));
  if (L) {
    T2(L.quest ? 'QUEST CO-OP' : MODES[L.mode].name + (L.format && L.format !== FORMATS[0].name ? '  -  ' + L.format : '') + '  -  ' + WORLDS[L.world].name, VW / 2, 140, 1, 2, pal, 'c');
    T2('ROOM ' + L.room + '   HOST ' + C.addr, VW / 2, 98, 2, 2, pal, 'c'); NET.badge(pal, VW / 2 - 70, 446);
    if (L.quest) { ['YOU ARE IN THE FELLOWSHIP!', '', 'YOU FIGHT AS A COMPANION OF THE HOST', 'YOUR WARRIOR COMES FROM THEIR PARTY', '', 'WAITING FOR THE NEXT STAGE'].forEach((t, i) => T2(t, VW / 2, 190 + i * 30, i ? 1 : 2, i ? 2 : 3, pal, 'c')); T2('B: LEAVE', VW / 2, 478, 1, 1, pal, 'c'); return; }
    if (LAN.kind !== 'tv' && L.you >= 0) { arcRow(pal, 180, C.cur === 0, 'WARRIOR', CLASSES[C.cls].name); arcRow(pal, 208, C.cur === 1, 'COSTUME', String(C.cos + 1)); arcRow(pal, 236, C.cur === 2, C.ready ? 'READY!' : 'TAP HERE OR PRESS A WHEN READY'); for (let i = 0; i < 3; i++) arcTap(173 + i * 28, 28, () => { C.cur = i; }); }
    else T2(L.playing ? 'MATCH IN PROGRESS' : 'WAITING FOR THE HOST TO START', VW / 2, 200, 2, 2, pal, 'c');
    arcSlots(pal, L.slots, 296, L.you);
  }
  T2('B: ' + (C.ready ? 'NOT READY' : 'LEAVE'), VW / 2, 478, 1, 1, pal, 'c');
}

// ---------- hooks into the game's screen loop ----------
{
  const update = updateUI, draw = render, music = musicTick;
  musicTick = dt => { // with a TV in the room the tablets leave the soundtrack to it
    if (LAN.role === 'client' && (LAN.pad || LAN.kind === 'player' && LAN.tvHere) && LAN.G) { if (MSE.state() !== 'off') MSE.stop(); return; }
    music(dt);
  };
  updateUI = dt => {
    if (U.screen === 'arcade') { U.menuT += dt; musicTick(dt); updateArcade(); ARC.tap = false; return; }
    if (U.screen === 'archost') { U.menuT += dt; musicTick(dt); lanAutoStart(dt); updateHostLobby(); ARC.tap = false; return; }
    if (U.screen === 'arclobby') { U.menuT += dt; musicTick(dt); updateClientLobby(); ARC.tap = false; return; }
    if (U.screen === 'arcfind') { U.menuT += dt; musicTick(dt); updateFind(); ARC.tap = false; return; }
    if (U.screen === 'netlog') { U.menuT += dt; return updateNetLog(); }
    if (LAN.role === 'client') {
      U.menuT += dt; try { musicTick(dt); } catch (e) { }
      if (U.screen === 'versus') U.vsT += dt;
      if (U.screen === 'game') {
        if (Input.pressed('start')) { C.quit = !C.quit; sfx('menu'); }
        if (C.quit) { if (Input.pressed('attack')) { lanLeave(); U.screen = 'title'; return; } if (Input.pressed('block')) C.quit = false; }
        if (!LAN.pad) { if (Input.pressed('select')) lanZoom(); lanSpectate(); lanSmooth(); if (typeof Fallen !== 'undefined') Fallen.tick(dt); }
      } else if (LAN.pad && U.screen === 'results' && Input.pressed('left')) lanUp({ t: 'go', d: -1 });
      else if (!LAN.pad && U.screen === 'results' && G.hunt && G.hunt.result && Hunter.showing() && (Input.pressed('left') || !Hunter.beat().done && ['attack', 'start', 'right', 'block'].some(b => Input.pressed(b)))) { if (Input.pressed('left')) Hunter.back(); else if (Input.pressed('block')) Hunter.skip(); else Hunter.next();   // everybody turns the pages on their own screen
      } else if (LAN.pad && U.screen === 'results' && (Input.pressed('right') || Input.pressed('attack') || Input.pressed('start'))) { lanUp({ t: 'go' }); sfx('ok');
      } else if (U.screen === 'results' && Input.pressed('block')) { lanLeave(); U.screen = 'title'; return; }
      lanSendInput(); return;
    }
    if (LAN.role === 'host' && LAN.G === G && U.screen === 'game' && !G.split) lanSpectate();
    const was = U.screen;
    update(dt);
    if (LAN.role !== 'host') return;
    if (LAN.G) lanAutoLeave(dt);
    if (LAN.G && !LAN.quest && (U.screen === 'title' || U.screen === 'keep' || U.screen === 'quick' || U.screen === 'world') && (was === 'results' || was === 'pause')) { // back to the lobby for the next round
      LAN.G = null; LAN.at = null; LAN.slots.forEach((s, i) => { if (s.kind === 'away') Object.assign(s, newSlot(i)); s.ready = false; }); U.screen = 'archost'; lanSendLobby();
    }
    if (LAN.G && (U.screen === 'game' || U.screen === 'pause' || U.screen === 'results') && ++LAN.tick % 3 === 0 && LAN.peers.size) {
      const all = [...LAN.peers.values()].filter(p => p.role), see = all.filter(p => !p.pad);   // controllers get no match, only their own warrior now and then
      if (see.length) { const m = { t: 's', s: lanPack(), fx: LAN.sfx }; if (see.length === all.length) lanTo(0, m); else for (const p of see) lanTo(p.id, m); } LAN.sfx = [];
      if (LAN.tick % 12 === 0) for (const p of all) if (p.pad && G.players[LAN.quest ? p.at : lanAt(p.slot)]) lanTo(p.id, { t: 'p', you: LAN.quest ? p.at : lanAt(p.slot), p: lanPadCard(G.players[LAN.quest ? p.at : lanAt(p.slot)]), time: Math.round(G.time), over: G.over, paused: U.screen === 'pause', done: U.screen === 'results' });
    } else if (LAN.tick % 3 === 0) ++LAN.tick;
    if (U.screen === 'versus' && ++LAN.tick % 60 === 0) lanSendLobby();   // keeps quiet connections alive
  };
  const arcDraw = f => { HITS = []; f(); for (const h of HITS) h.scr = U.screen; };
  render = () => {
    if (LAN.pad && LAN.G === G && /^(game|results|versus|pause)$/.test(U.screen)) return drawPadFace();
    if (U.screen === 'arcade') return arcDraw(drawArcade);
    if (U.screen === 'archost') return arcDraw(drawHostLobby);
    if (U.screen === 'arclobby') return arcDraw(drawClientLobby);
    if (U.screen === 'arcfind') return arcDraw(drawFind);
    if (U.screen === 'netlog') return drawNetLog();
    if (LAN.view === 'board' && LAN.G === G && (U.screen === 'game' || U.screen === 'results' || U.screen === 'versus')) return drawMonitorBoard();
    draw();
    if (LAN.role && !LAN.view && (U.screen === 'game')) { NET.frame(); if (LAN.role === 'client') NET.badge(G.pal, 4, OY + AH * TS - 14); NET.overlay(G.pal); }
    if (LAN.role === 'client' && !LAN.view && G && (U.screen === 'game' || U.screen === 'results')) {
      const pal = G.pal;
      if (C.quit) { box(184, 230, 400, 90, pal); T2('LEAVE THE MATCH?', VW / 2, 248, 2, 3, pal, 'c'); T2('A: LEAVE   B: STAY', VW / 2, 292, 1, 2, pal, 'c'); }
      else if (G.paused) { box(234, 240, 300, 56, pal); T2('HOST PAUSED', VW / 2, 258, 2, 3, pal, 'c'); }
      if (LAN.status) { box(134, 500, 500, 30, pal); T2(LAN.status, VW / 2, 508, 2, 2, pal, 'c'); }
      if (U.screen === 'results') T2(C.lobby && C.lobby.auto ? 'NEXT ROUND SOON    B: LEAVE' : 'WAITING FOR THE HOST    B: LEAVE', VW / 2, 524, 2, 1, pal, 'c');
    }
  };
}
// ---------- a controller's own screen: who you are and how you are doing. Drawn five times a second, so nothing gets in the way of the buttons ----------
let padT = 0, padWas = '';
function drawPadFace() {
  const p = G.players[G.me], now = performance.now(), sig = [U.screen, C.quit, G.paused, LAN.status, p.alive].join(); if (now - padT < 200 && sig === padWas) return; padT = now; padWas = sig;
  applyHudLayout(); ctx.imageSmoothingEnabled = false; HITS = []; const pal = G.pal, col = colOf(p), mid = VW / 2;
  rectF(pal[0], 0, 0, VW, VH); rectF(col, 0, 0, VW, 12); rectF(col, 0, VH - 12, VW, 12);
  T2('PLAYER ' + (p.pn || p.id + 1), mid, 34, 2, 6, pal, 'c'); T2(CLASSES[p.cls].name, mid, 92, 1, 4, pal, 'c');
  const spr = Spr.get('warrior', [pal[0], col, pal[2]], { cls: p.cls, cos: p.cos, dir: 2, frame: 0 }); ctx.drawImage(spr, mid - spr.width * 4, 140, spr.width * 8, spr.height * 8);
  if (U.screen === 'results') T2(G.hunt && G.hunt.result ? 'A: SHOW THE RESULT   LEFT: AGAIN' : 'ROUND OVER   A: NEXT', mid, 310, 2, 3, pal, 'c');
  else if (!p.alive) T2(p.escaped ? 'ESCAPED' : C.lobby && C.lobby.quest && !(p.respawnT > 0) ? 'FALLEN' : 'BACK IN ' + Math.ceil(p.respawnT || 0), mid, 310, 2, 4, pal, 'c');
  else { hudBar(134, 306, 500, 26, p.hp / p.maxhp, col, pal); hudBar(134, 340, 500, 16, p.mana / 100, pal[2], pal); }
  T2('LOOK AT THE BIG SCREEN', mid, 392, 1, 3, pal, 'c'); T2('SCORE ' + (p.ms || p.score || 0), mid, 434, 2, 3, pal, 'c'); NET.badge(pal, mid - 70, 480);
  if (C.quit) { box(184, 230, 400, 90, pal); T2('LEAVE THE MATCH?', mid, 248, 2, 3, pal, 'c'); T2('A: LEAVE   B: STAY', mid, 292, 1, 2, pal, 'c'); }
  else if (LAN.status || G.paused) { box(134, 240, 500, 56, pal); T2(LAN.status || 'PAUSED', mid, 260, 2, 2, pal, 'c'); }
}
// ---------- scoreboard for an extra monitor ----------
function drawMonitorBoard() {
  const pal = G.pal, left = Math.max(0, Math.ceil(G.dur + G.bonusTime - G.time)); rectF('#000', 0, 0, VW, VH); box(20, 16, 728, 544, pal);
  T2(U.screen === 'results' ? 'FINAL SCORES' : 'LEADERBOARD', VW / 2, 34, 2, 4, pal, 'c');
  T2((MODES.find(m => m.id === G.mode) || MODES[0]).name + '   ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), VW / 2, 80, 1, 3, pal, 'c');
  if (G.teams) return Teams.wall(); [...G.players].sort((a, b) => b.score - a.score).forEach((p, i) => {
    const y = 130 + i * 104; rectF(PCOL[p.id], 44, y, 30, 30); T2(String(p.id + 1), 52, y + 6, 0, 3, pal);
    T2((i + 1) + '. ' + CLASSES[p.cls].name, 90, y, 2, 3, pal); T2(String(p.score), 724, y, 2, 4, pal, 'r');
    T2('KILLS ' + p.stats.kills + '   FALLS ' + p.stats.deaths + '   CHESTS ' + p.stats.chests + '   STONES ' + p.stones + '/' + CFG.stones.need + (G.runes ? '   POWER ' + powerOf(p) : ''), 90, y + 36, 1, 2, pal);
    T2(p.out ? 'OUT' : p.escaped ? 'ESCAPED' : !p.alive ? 'RESPAWNING' : p.aw ? 'AWAKENED ' + Math.ceil(p.aw.t) + 'S' : 'HEALTH ' + Math.max(0, Math.round(p.hp / p.maxhp * 100)) + '%', 90, y + 62, p.aw ? 2 : 1, 2, pal);
  });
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
      lines.forEach((l, i) => { rectF(pal[0], VW - textW(l, 1) - 8, OY + AH * TS - 26 + i * 11, textW(l, 1) + 6, 10); T2(l, VW - 5, OY + AH * TS - 25 + i * 11, 2, 1, pal, 'r'); });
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
  else if (LAN.role === 'host') { lanCard(); if (!LAN.G) lanSendLobby(); }
  if (LAN.role && U.screen !== 'game' && U.screen !== 'pause') NET.end();
  const n = MN(); if (n && n.setBusy) n.setBusy(!!LAN.role || /^(game|pause|versus)$/.test(U.screen));
}, 1000);

const DESK = () => (typeof window !== 'undefined' && window.MMDesk) || null;
LAN.name = lanStore('mm_lan_name') || 'MYSTIC ARCADE';
// an extra monitor window: join this PC's own game as a screen, never as a player
{
  const args = new URLSearchParams(location.search), q = args.get('screen'); if (+args.get('port')) LAN.PORT = +args.get('port');
  if (q === 'arena' || q === 'board') { LAN.view = q; setTimeout(() => { lanJoin('127.0.0.1', 'tv'); if (q === 'arena') U.zoom = 0; }, 400); }
}
