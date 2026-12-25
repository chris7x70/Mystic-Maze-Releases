'use strict';
// ===== Online Quest, the player's side: one hub to host, join and come back, the party page, and playing in a room the server runs. =====
// Hidden until it is switched on (open the game once with ?onlinequest=1, off again with ?onlinequest=0). Offline quests are never read or changed here.
const QN = (() => {
  const args = new URLSearchParams(location.search), get = (k, s) => { try { return (s || localStorage).getItem(k); } catch (e) { return null; } }, put = (k, v, s) => { try { (s || localStorage).setItem(k, v); } catch (e) { } };
  if (args.has('onlinequest')) put('mm_onlinequest', args.get('onlinequest') === '1' ? '1' : '0');
  const SET = window.SETTINGS || {}, on = get('mm_onlinequest') === '1' || (!!SET.questOn && get('mm_onlinequest') !== '0');
  // Without a server in the settings: a copy opened over plain http at home talks to the test server on the same PC, with test names only: a real account is never sent there
  const safe = /^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(SET.quest || ''), home = location.protocol === 'http:' && !safe, base = safe ? SET.quest : home ? 'http://' + location.hostname + ':8767' : '', build = questBuild(LAN_VER);
  let as = (args.get('as') || get('mm_qn_as', sessionStorage) || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12); if (home && !as) as = 'hero' + Math.floor(Math.random() * 900 + 100); if (as) put('mm_qn_as', as, sessionStorage);
  const Q = { on, base, live: false, party: null, runs: [], msg: '', busy: '', ws: null, G: null, sw: 0, it: 0, seq: 0, sent: '', since: 0, rtt: null, tries: 0, invite: '', phase: '', ask: '', mute: new Set(), sigs: [], cards: [], ppl: null };
  const SIGNS = ['HERE', 'DANGER', 'NEED HELP', 'FOUND SOMETHING'], WHY = ['SPOILS THE GAME', 'BAD NAME', 'CHEATING', 'SOMETHING ELSE'], QNAME = { bell: 'THE BELL OF ASH', short: 'THE SHORT CRYPT', arena: 'TEST ARENA' }, HARD = ['GENTLE', 'NORMAL', 'DEADLY'], ACCESS = { invite: 'INVITATION ONLY', friends: 'FRIENDS', public: 'EVERYONE' }, tagged = p => p.name + (p.tag ? '#' + p.tag : '');
  try { const p = JSON.parse(get('mm_qn_pick') || 'null'); if (p && p.length === 3 && p.every(c => Number.isInteger(c) && c >= 0 && c < 16) && new Set(p).size === 3) Q.pick = p; } catch (e) { }
  if (!Q.pick) { const p = [0, 1, 2].map(i => Characters.get(i)).find(c => c && c.fw); Q.pick = p ? Fellow.party(p).slice() : [5, 2, 9]; }
  Q.cos = 0;
  const m = /^#join=([\w-]{20,40})$/.exec(location.hash); if (m && on) { Q.invite = m[1]; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } }   // an invitation is kept, and leaves the address bar

  const name = () => home ? as : ONLINE.name();
  async function call(what, body) {
    if (!base) throw new Error('ONLINE QUEST HAS NO SERVER YET');
    let token = 'test:' + as; if (!home) { if (!ONLINE.account()) throw new Error('SIGN IN FIRST: QUEST MODE > CLOUD SAVE'); await ONLINE.connect(); token = JSON.parse(get('mm_sess') || '{}').at; }
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 7000); let r;
    try { r = await fetch(base + '/quest/' + what, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(Object.assign({ build, name: name(), req: Math.random().toString(36).slice(2) }, body)) }); } catch (e) { throw new Error('THE QUEST SERVER CANNOT BE REACHED'); } finally { clearTimeout(to); }
    const a = await r.json().catch(() => ({ why: 'NO ANSWER' })); if (r.status === 503) throw new Error(a.why || 'THE QUEST SERVER CANNOT BE REACHED'); if (!r.ok || !a.ok) throw Object.assign(new Error(a.why || 'NO ANSWER'), { more: a }); return a;
  }
  async function run(text, f) { if (Q.busy) return; Q.busy = text; Q.msg = ''; try { return await f(); } catch (e) { Q.msg = e.message; Q.more = e.more; sfx('denied'); } finally { Q.busy = ''; } }
  Q.refresh = async () => { try { Q.runs = (await call('mine', {})).runs; Q.down = ''; Q.box = (await call('inbox', {})).rewards; Q.ppl = await call('people', {}); } catch (e) { Q.runs = []; Q.down = e.message; } };

  // ---------- the connection ----------
  function open(ticket) {
    shut(); const ws = new WebSocket(base.replace(/^http/, 'ws') + '/quest'); Q.ws = ws; Q.ended = '';
    const say = o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
    Q.say = say; ws.onopen = () => say({ t: 'hello', ticket, build });
    ws.onmessage = ev => { if (Q.ws !== ws) return; try { take(JSON.parse(ev.data)); } catch (e) { console.error('quest', e.stack); } };
    ws.onclose = () => { if (Q.ws !== ws) return; Q.ws = null; if (Q.run && !Q.ended) again(); };
  }
  function shut() { const w = Q.ws; Q.ws = null; if (w) { w.onclose = null; try { w.close(); } catch (e) { } } }
  // lost: ask for the same seat again for as long as the server keeps it
  function again() {
    if (++Q.tries > 40) return stop('CONNECTION LOST. USE REJOIN TO CONTINUE');
    Q.lost = true; setTimeout(async () => { if (!Q.run || Q.ws || Q.ended) return; try { const a = await call('rejoin', { run: Q.run }); if (Q.run) open(a.ticket); } catch (e) { if (e.more) stop(e.message); else again(); } }, Math.min(4000, 400 * Q.tries));
  }
  function stop(why) { shut(); if (Q.hero0 !== undefined) { Expedition.hero = Q.hero0; Q.hero0 = undefined; } Q.ended = why || 'x'; Q.run = null; Q.live = false; Q.party = null; Q.lost = false; Q.G = null; Q.tries = 0; Q.msg = why || ''; Q.ask = ''; if (G && G.online) { G = null; } hub(); }
  function take(m) {
    if (m.t === 'pong') { const r = performance.now() - m.at; Q.rtt = Q.rtt == null ? r : Q.rtt * .6 + r * .4; }
    else if (m.t === 'party') { const was = Q.party; Q.party = m; Q.partyAt = performance.now(); Q.run = m.run; Q.lost = false; Q.tries = 0; if (m.phase === 'lobby' && !Q.live && (!was || U.screen !== 'camp')) openPage(gatePage, gateBack); }
    else if (m.t === 'baseline') {
      const crypt = m.quest !== 'arena'; Spr.cache.clear(); Q.w = { ch: {}, pl: [] }; Q.sigs = []; Q.next = null; Q.closeAt = 0;
      if (crypt) { if (Q.hero0 === undefined) Q.hero0 = Expedition.hero || null; Expedition.hero = questHero(m.players); }   // a stand-in with standard strength: no campaign is touched
      newGame({ cls: m.players[0].cls, cos: m.players[0].cos, world: m.world, mode: 'rush', seed: m.seed, pcolors: true, plain: true, adv: crypt ? questRun(m.seed, m.quest === 'short' ? 'gate' : 'bell', m.diff) : undefined });
      G.players = m.players.map((q, i) => makePlayer(i, q.cls, q.cos, false)); G.enemies.length = 0; G.items.length = 0; G.me = m.you; G.rules = null;
      G.online = true; if (!crypt) G.stage = { type: 'online', mods: [], world: m.world }; G.coop = true; G.order = 0; G.goal = { have: 0, need: 1 }; G.stageGold = 0; G.haul = 0; G.dur = 1e9; initLayer();
      Q.G = G; Q.live = true; Q.seq = 0; Q.sent = ''; Q.fin = null; U.screen = 'game'; Q.say({ t: 'ack', tick: m.tick });
    }
    else if (m.t === 's') { if (!Q.live || Q.G !== G) return; Q.phase = m.phase; Q.snapAt = performance.now(); if (G.adv) crypt(m); else lanApply(JSON.parse(m.s)); G.goal = m.goal; for (const n of m.fx) sfx(n); }
    else if (m.t === 'pouch') { Q.pouch = m; carry(); }
    else if (m.t === 'receipt') { if (m.gold || m.items.length) flash('SECURED FOR YOU: ' + m.gold + ' GOLD' + (m.items.length ? ', ' + m.items.length + (m.items.length > 1 ? ' ITEMS' : ' ITEM') : '')); }
    else if (m.t === 'page') { if (U.screen === 'game') openPage(() => ({ title: 'AN OLD INSCRIPTION', info: m.info, rows: [['CONTINUE', 'KEPT WITH YOUR MAP. THE QUEST GOES ON', resume]] }), resume); }
    else if (m.t === 'ev') { Q.saving = m.k === 'saving' ? m.on : Q.saving; if (m.k === 'wipe') flash('WHAT YOU CARRIED IS LOST. SECURED TREASURE IS SAFE'); if (m.k === 'restored') flash('THE QUEST CONTINUES WHERE IT WAS'); if (m.k === 'finish') { Q.fin = m; setTimeout(() => { if (Q.fin === m) openPage(endPage, leave); }, 2500); } }
    else if (m.t === 'sig') { const s = Q.party && Q.party.seats[m.seat]; if (!s || Q.mute.has(s.pid) || !m.at) return; Q.sigs = Q.sigs.filter(q => q.seat !== m.seat); Q.sigs.push({ seat: m.seat, k: m.k, at: m.at, till: performance.now() + 5000 }); sfx('gate'); }
    else if (m.t === 'closing') { Q.closeAt = m.left === null ? 0 : performance.now() + m.left; Q.closeEnds = m.ends; if (Q.closeAt) { flash(m.ends ? 'SERVER UPDATE SOON. THIS QUEST ENDS THEN: REACH A SANCTUARY' : 'SERVER UPDATE SOON. YOUR QUEST WILL BE SAVED'); sfx('page'); } else flash('THE UPDATE WAS PUT OFF'); }
    else if (m.t === 'next') { Q.next = m; sfx('page'); }
    else if (m.t === 'bye') { Q.ended = m.why; const line = m.you; stop(m.why + (line && line.secs ? '. YOU HELPED FOR ' + Math.max(1, Math.round(line.secs / 60)) + ' MIN, ' + line.kills + ' KILLS' : '')); }
  }
  const flash = t => { Q.flash = t; Q.flashT = performance.now() + 4000; };
  const carry = () => { const A = G && G.online && G.adv, b = Q.pouch; if (!A || !b) return; A.pack = b.items; A.gold = b.gold; A.run.gold = b.safe.gold; A.run.items = b.safe.items; };
  // the server sends what moves every time, and the rest only when it changed
  function crypt(m) {
    const A = G.adv, s = JSON.parse(m.s), w = JSON.parse(m.w), K = Q.w, tiles = []; if (w.traps) K.traps = w.traps; if (w.crypt) K.crypt = w.crypt; if (!K.traps || !K.crypt) return Q.say({ t: 'resync' });
    // the map comes in pieces of 16 by 16 tiles, and only the ones that changed: tiles, things lying there, opened chests, found secrets
    if (w.ch) { const cols = Math.ceil(MW / 16), here = (o, c) => (o.y >> 4) * cols + (o.x >> 4) === +c; for (const c in w.ch) { const n = w.ch[c]; K.ch[c] = n; tiles.push(...n.t); G.W.chests.forEach((o, i) => { if (here(o, c)) { const at = n.c.indexOf(i); o.state = at >= 0 && at % 2 === 0 ? n.c[at + 1] : 0; } }); G.W.secrets.forEach((o, i) => { if (here(o, c)) o.found = n.s.includes(i); }); } K.items = [].concat(...Object.values(K.ch).map(c => c.i)); }
    s.players = s.players.map((d, i) => Object.assign(K.pl[i] || (K.pl[i] = {}), d));   // only what changed is sent
    for (const [i, st, t, hot] of s.tr) if (K.traps[i]) Object.assign(K.traps[i], { s: st, t, hot: !!hot });
    if (m.seen) G.seen = Adventure.unpack(m.seen);
    lanApply(Object.assign(s, { items: K.items || [], chests: G.W.chests, secrets: G.W.secrets, spawners: G.W.spawners, traps: K.traps, tiles, exitOpen: false, winner: null })); if (m.seen) G.redrawAll();
    A.clock = s.ck; if (s.order !== undefined) G.order = s.order; if (w.crypt) { const c = w.crypt, old = A.enc; A.done = new Set(c.dn); A.keys = new Set(c.keys); A.lit = c.lit; A.bellT = c.bellT; A.run.at = c.at; A.run.falls = c.falls; A.enc = c.enc ? { s: Adventure.site(c.enc.s), waves: [{ boss: c.enc.boss }], curse: c.enc.curse } : null;
      if (A.enc && !old) { const e = A.enc.s; for (let y = e.y0 - 1; y <= e.y1 + 1; y++) for (let x = e.x0 - 1; x <= e.x1 + 1; x++) { G.seen[idx(x, y)] = 1; G.redrawTile(x, y); } } }
    carry();
  }
  // the map draws itself from what the party walks past
  function explore(dt) { const A = G.adv; if (!A) return; A.reg = Adventure.regionAt(ty(G.players[G.me])).i; Q.seeT = (Q.seeT || 0) - dt; if (Q.seeT > 0) return; Q.seeT = .15; for (const p of G.players.slice(0, 3)) if (p.alive) Adventure.look(tx(p), ty(p)); }
  const leave = () => { Q.say({ t: 'leave' }); if (Q.party && Q.party.role === 'owner' && Q.party.phase === 'settled') stop(''); else if (Q.party && Q.party.phase === 'settled') stop(''); };

  // ---------- pages. They use the keep's own list pages, so keys, controller and touch all work ----------
  const step = i => { let c = Q.pick[i]; do c = (c + 1) % 16; while (Q.pick.includes(c)); Q.pick[i] = c; put('mm_qn_pick', JSON.stringify(Q.pick)); sfx('menu'); };
  const hub = () => { Q.refresh(); openPage(hubPage, () => { U.screen = 'play'; }); };
  const enter = (what, body) => run('CONNECTING...', async () => { try { const a = await call(what, body); Q.run = a.run; Q.tries = 0; open(a.ticket); sfx('ok'); } catch (e) { if (e.more && e.more.free) { Q.last = body; Q.why = e.message; openPage(pickPage, hub); } throw e; } });
  const join = body => enter('reserve', Object.assign({ cls: Q.pick[0], cos: Q.cos }, body));
  // the open quests: asked for again every few seconds while the list is on screen, and the cursor stays on the same party
  const list = async () => { try { const was = U.camp && Q.cards[U.camp.cur], L = (await call('open', {})).cards; Q.cards = L; Q.down = ''; if (was && Date.now() - Q.listing < 1000) { const i = L.findIndex(c => c.open === was.open); if (i >= 0) U.camp.cur = i; } } catch (e) { Q.down = e.message; } };
  function openPage_() {
    Q.listing = Date.now(); return { title: 'OPEN QUESTS', info: [Q.busy || Q.msg || Q.down || (Q.cards.length ? 'YOU JOIN AS THE ' + cname(Q.pick[0]) : 'NO OPEN QUESTS RIGHT NOW. THIS LIST LOOKS AGAIN BY ITSELF')], rows: Q.cards.map(c => [(c.aid ? 'CALLS FOR AID: ' : c.friend ? 'FRIEND: ' : '') + tagged({ name: c.owner, tag: c.tag }), QNAME[c.quest] + ', ' + HARD[c.diff] + ', ' + c.stage + ', ' + c.humans + ' OF 3' + (c.aid ? ', ' + c.aid + ' SECONDS LEFT' : ''), () => join({ open: c.open }).then(() => { if (!Q.run) list(); })]).concat([['MY WARRIOR: ' + cname(Q.pick[0]), 'PRESS A FOR ANOTHER', () => step(0)], backRow()]) };
  }
  const act = (text, what, body, note) => run(text, async () => { const a = await call(what, body); Q.ppl = await call('people', {}); Q.msg = note || a.note || ''; sfx('ok'); });
  // friends: only people who both said yes. Your own code is what you give to somebody to be found
  function friendsPage() {
    const P = Q.ppl || { friends: [], asks: [], sent: [], recent: [], blocked: [], me: {} };
    return { title: 'FRIENDS', info: [Q.busy || Q.msg || 'YOU ARE ' + tagged({ name: P.me.name || name(), tag: P.me.tag }).toUpperCase() + '. YOUR FRIEND CODE: ' + (P.me.code || '...')], rows: P.asks.map(p => ['REQUEST FROM ' + tagged(p), 'ANSWER YES OR NO', () => sub(() => ({ title: tagged(p), info: ['WANTS TO BE YOUR FRIEND. FRIENDS CAN SEE WHEN YOU PLAY.'], rows: [['YES', '', () => { act('ANSWERING...', 'answer', { pid: p.pid, yes: true }); U.camp.back(); }], ['NO', '', () => { act('ANSWERING...', 'answer', { pid: p.pid, yes: false }); U.camp.back(); }], personRow(p, 'block'), backRow()] }))]).concat(
      [['ADD A FRIEND BY CODE', 'THEY FIND THEIR CODE ON THIS PAGE', () => askCode('THE FRIEND CODE', c => act('ASKING...', 'friend', { code: c }))]],
      P.friends.map(p => [tagged(p) + (p.open ? ': JOIN' : p.on ? ': ONLINE' : ''), p.open ? 'THEIR QUEST HAS A FREE PLACE' : p.on ? 'NO OPEN PLACE RIGHT NOW' : 'NOT ONLINE', () => p.open ? join({ open: p.open }) : sub(() => ({ title: tagged(p), info: [''], rows: [[Q.ask === 'un' ? 'PRESS A AGAIN' : 'END THE FRIENDSHIP', '', () => { if (Q.ask !== 'un') { Q.ask = 'un'; sfx('menu'); return; } Q.ask = ''; act('...', 'unfriend', { pid: p.pid }, 'DONE'); U.camp.back(); }], personRow(p, 'block'), backRow()] }))]),
      P.sent.map(p => ['ASKED ' + tagged(p), 'WAITING FOR AN ANSWER. PRESS A TO TAKE IT BACK', () => act('...', 'unfriend', { pid: p.pid }, 'REQUEST TAKEN BACK')]), P.recent.map(p => ['PLAYED WITH ' + tagged(p), 'FRIEND, BLOCK OR REPORT', () => sub(() => personPage(p))]), P.blocked.map(p => ['BLOCKED: ' + tagged(p), 'PRESS A TO UNBLOCK', () => act('...', 'block', { pid: p.pid, on: false }, 'UNBLOCKED')]), [backRow()]) };
  }
  const personRow = (p, k) => k === 'friend' ? ['ASK TO BE FRIENDS', 'THEY MUST SAY YES', () => act('ASKING...', 'friend', { pid: p.pid })] : k === 'block' ? [Q.ask === 'bl' + p.pid ? 'PRESS A AGAIN TO BLOCK ' + p.name : 'BLOCK', 'YOU WILL NEVER MEET IN A QUEST AGAIN', () => { if (Q.ask !== 'bl' + p.pid) { Q.ask = 'bl' + p.pid; sfx('menu'); return; } Q.ask = ''; act('BLOCKING...', 'block', { pid: p.pid }, p.name + ' IS BLOCKED'); }] : ['REPORT', 'TELL US WHAT HAPPENED', () => sub(() => ({ title: 'REPORT ' + p.name, info: [Q.busy || Q.msg || 'CHOOSE A REASON'], rows: WHY.map((w, i) => [w, '', () => act('SENDING...', 'report', { pid: p.pid, why: i })]).concat([backRow()]) }))];
  const personPage = p => ({ title: tagged(p), info: [Q.busy || Q.msg || ''], rows: [personRow(p, 'friend'), personRow(p, 'block'), personRow(p, 'report'), backRow()] });
  const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function recordsPage() {
    const L = Q.records || []; return { title: 'CO-OP RECORDS', info: [Q.busy || Q.msg || (L.length ? 'YOUR LAST QUESTS WITH OTHERS OR WITH THE COMPUTER' : 'NO FINISHED QUESTS YET')], rows: L.map(r => [(r.win ? 'WON: ' : 'LOST: ') + QNAME[r.quest] + ', ' + HARD[r.diff], clock(r.secs) + ', ' + r.party.map(p => p.name).join(' AND '), () => sub(() => ({ title: r.win ? 'A VICTORY' : 'A DEFEAT', info: [QNAME[r.quest] + ', ' + HARD[r.diff] + ', ' + clock(r.secs)], rows: r.party.map(p => [p.name + ' THE ' + cname(p.cls), p.kills + ' KILLS, ' + p.revives + ' REVIVED, ' + p.deeds + ' DISCOVERIES', () => { }]).concat(r.tale ? [['CHESTS ' + r.tale.chests + ', SECRETS ' + r.tale.secrets, 'THE PARTY FELL ' + r.tale.falls + ' TIMES' + (r.tale.bells ? ', RANG THE CHAPEL BELLS' : ''), () => { }]] : [], r.haul ? [['BROUGHT HOME ' + r.haul.gold + ' GOLD', r.haul.items + ' ITEMS, ' + r.haul.xp + ' EXPERIENCE', () => { }]] : [], [['DUNGEON NUMBER ' + r.seed, new Date(r.at).toLocaleDateString(), () => { }], backRow()]) }))]).concat([backRow()]) };
  }
  function hubPage() {
    const rows = Q.runs.filter(r => !r.old).map(r => ['REJOIN: ' + (r.role === 'owner' ? 'YOUR QUEST' : r.owner), (QNAME[r.quest] || 'HAUNTED CRYPT') + (r.phase === 'paused' ? ', SAVED' : r.phase === 'lobby' ? ', AT THE GATE' : ', UNDER WAY'), () => enter('rejoin', { run: r.run })]), own = Q.runs.find(r => r.role === 'owner');
    if (Q.invite) rows.unshift(['ACCEPT THE INVITATION', 'JOIN AS THE ' + cname(Q.pick[0]), () => { const i = Q.invite; join({ invite: i }).then(() => { if (Q.run) Q.invite = ''; }); }]);
    if (!own) rows.push(['MY QUEST', 'OPEN THE GATE AND INVITE A FRIEND', () => enter('create', { party: Q.pick.map((c, i) => ({ cls: c, cos: i ? 0 : Q.cos })) })]);
    const P = Q.ppl, near = P ? P.friends.filter(f => f.open) : [];
    for (const f of near.slice(0, 2)) rows.push(['JOIN ' + tagged(f), 'YOUR FRIEND HAS A FREE PLACE', () => join({ open: f.open })]);
    rows.push(['JOIN WITH A CODE', 'SIX LETTERS FROM A FRIEND', () => askCode()], ['QUICK JOIN', 'THE BEST OPEN QUEST FOR THE ' + cname(Q.pick[0]), () => enter('quick', { cls: Q.pick[0], cos: Q.cos })], ['OPEN QUESTS' + (P && P.open ? ': ' + P.open : ''), 'PARTIES THAT WELCOME ANYONE', () => { Q.msg = ''; list(); sub(openPage_); }], ['FRIENDS' + (P && P.asks.length ? ': ' + P.asks.length + ' REQUEST' + (P.asks.length > 1 ? 'S' : '') : ''), P && P.friends.length ? P.friends.filter(f => f.on).length + ' OF ' + P.friends.length + ' ONLINE' : 'ADD SOMEONE BY THEIR CODE', () => { Q.msg = ''; sub(friendsPage); }], ['MY WARRIOR: ' + cname(Q.pick[0]), 'PRESS A FOR ANOTHER', () => step(0)]);
    if (!own) rows.push(['COMPANIONS: ' + cname(Q.pick[1]) + ', ' + cname(Q.pick[2]), 'FOR A QUEST OF YOUR OWN', () => sub(() => ({ title: 'YOUR COMPANIONS', info: ['A FRIEND WHO JOINS TAKES ONE OF THESE PLACES'], rows: [['FIRST: ' + cname(Q.pick[1]), 'PRESS A FOR ANOTHER', () => step(1)], ['SECOND: ' + cname(Q.pick[2]), 'PRESS A FOR ANOTHER', () => step(2)], backRow()] }))]);
    else rows.push([Q.ask === 'end' ? 'PRESS A AGAIN TO END IT' : own.old ? 'CLEAR MY OLD QUEST' : 'END MY QUEST', own.old ? 'IT WAS SAVED BY AN OLDER VERSION. SECURED REWARDS ARE SAFE' : 'IT CANNOT BE CONTINUED AFTERWARDS', () => { if (Q.ask !== 'end') { Q.ask = 'end'; sfx('menu'); return; } Q.ask = ''; run('ENDING...', async () => { await call('end', { run: own.run }); await Q.refresh(); }); }]);
    if (Q.box && Q.box.length) rows.push(['REWARDS WAITING: ' + Q.box.length, 'WHAT YOU SECURED IN CO-OP QUESTS', () => sub(boxPage)]);
    rows.push(['CO-OP RECORDS', 'QUESTS YOU FINISHED', () => { sub(recordsPage); run('LOADING...', async () => { Q.records = (await call('records', {})).records; }); }], backRow()); return { title: 'QUEST CO-OP', info: [Q.busy || Q.msg || Q.down || 'PLAYING AS ' + name().toUpperCase() + '. TEST VERSION: REWARDS ARE FOR TESTING ONLY.'], rows };
  }
  // rewards are taken once. The claim number is kept until the answer arrives, so asking again after a lost connection gives the same receipt
  const tally = L => { const sum = k => L.filter(r => r.kind === k).reduce((a, r) => a + r.amount, 0), gear = L.filter(r => r.kind === 'gear').map(r => gearById(r.item)).filter(Boolean); return [[sum('gold') + ' GOLD, ' + sum('xp') + ' EXPERIENCE', gear.length + ' ITEMS', () => { }], ...gear.map(g => [g.name + ' ' + ROMAN[g.tier], fxText(g.fx), () => { }])]; };
  function boxPage() {
    const got = Q.got; return { title: got ? 'COLLECTED' : 'REWARDS', info: [Q.busy || Q.msg || 'TEST REWARDS: THEY ARE NOT ADDED TO YOUR CAMPAIGN YET'], rows: (got ? [] : [['COLLECT EVERYTHING', 'EACH REWARD CAN BE TAKEN ONCE', () => run('COLLECTING...', async () => { let id = get('mm_qn_claim'); if (!id) { id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); put('mm_qn_claim', id); } const a = await call('claim', { claim: id }); try { localStorage.removeItem('mm_qn_claim'); } catch (e) { } Q.got = a.receipt.got; Q.box = []; sfx('win'); })]]).concat(tally(got || Q.box || []), [['BACK', '', () => { Q.got = null; hub(); }]]) };
  }
  // the chosen warrior is not free: say why, and offer what is
  function pickPage() {
    const M = Q.more || {}, go = c => { Q.pick[0] = c; join({ invite: Q.last.invite, code: Q.last.code, open: Q.last.open }); };
    return { title: 'CHOOSE A WARRIOR', info: [Q.busy || Q.why || ''], rows: (M.companions || []).map(c => ['PLAY THE ' + cname(c), 'TAKE OVER THIS COMPANION AT ONCE', () => go(c)]).concat((M.companions || []).length ? (M.free || []).map(c => ['JOIN AS THE ' + cname(c), CLASSES[c].hint || '', () => go(c)]) : [['TRY AGAIN', '', () => join({ invite: Q.last.invite, code: Q.last.code, open: Q.last.open })]], [backRow()]) };
  }
  const who = s => s.who === 'cpu' ? 'COMPUTER' : s.name + (s.who === 'away' ? ' (RECONNECTING)' : s.who === 'joining' ? ' (JOINING)' : '');
  // an installed app has no web address of its own, so the link needs the one in the settings
  const site = SET.site ? SET.site + '/' : /^https?:/.test(location.protocol) ? location.origin + location.pathname : '', link = () => site + '?onlinequest=1#join=' + Q.party.invite;
  const copy = async () => { if (!site) { Q.note = 'NO WEB ADDRESS YET. SHARE THE CODE INSTEAD'; sfx('denied'); return; } try { await navigator.clipboard.writeText(link()); Q.note = 'LINK COPIED. SEND IT TO YOUR FRIEND'; } catch (e) { Q.note = 'COPYING IS NOT ALLOWED HERE. USE THE CODE'; } sfx('ok'); };
  const mine = () => Q.party && Q.party.role === 'owner';
  const inviteRows = () => !mine() ? [] : [['COPY INVITE LINK', 'OR SHARE THE CODE ' + (Date.now() < Q.party.codeEnds ? Q.party.code : '(EXPIRED: MAKE A NEW ONE)'), copy], ['NEW CODE', 'THE OLD LINK AND CODE STOP WORKING', () => { Q.say({ t: 'invite' }); Q.note = ''; sfx('ok'); }], [Q.party.locked ? 'THE DOOR IS LOCKED' : 'THE DOOR IS OPEN', Q.party.locked ? 'NOBODY NEW CAN COME IN' : 'PRESS A TO KEEP EVERYONE ELSE OUT', () => { Q.say({ t: 'lock', on: !Q.party.locked }); sfx('menu'); }]];
  const accessRow = () => { const L = ['invite'].concat(Q.party.pals ? ['friends'] : [], ['public']), at = L.indexOf(Q.party.access); return ['WHO MAY JOIN: ' + ACCESS[Q.party.access], Q.party.access === 'public' ? 'YOUR NAME IS SHOWN IN THE OPEN QUESTS' : 'PRESS A TO CHANGE', () => { Q.say({ t: 'access', v: L[(at + 1) % L.length] }); sfx('menu'); }]; };
  const aidLeft = () => Math.max(0, Math.ceil((Q.party.aid - (performance.now() - Q.partyAt)) / 1000)), full = () => Q.party.seats.every(s => s.name);
  const aidRow = () => aidLeft() ? ['CANCEL THE CALL FOR AID: ' + aidLeft(), 'NOBODY NEW MAY ANSWER', () => { Q.say({ t: 'aid', on: false }); sfx('menu'); }] : ['CALL FOR AID', 'SHOWS YOUR FREE PLACE TO EVERYONE FOR 90 SECONDS', () => { if (full()) { Q.note = 'EVERY PLACE IS TAKEN'; sfx('denied'); return; } Q.say({ t: 'aid', on: true }); sfx('ok'); }];
  const invitePage = () => Q.party ? { title: 'INVITE', info: [Q.note || 'WHAT YOU SHARE HERE OPENS THIS QUEST ONLY', partyLine()], rows: inviteRows().concat([accessRow(), aidRow(), backRow()]) } : gatePage();
  const peers = () => Q.party.seats.map((s, i) => [s, i]).filter(([s, i]) => s.pid && i !== Q.party.you);
  const peerPage = i => () => {
    const s = Q.party && Q.party.seats[i]; if (!s || !s.pid) return { title: 'PLAYER', info: ['THEY HAVE LEFT'], rows: [backRow()] }; const m = Q.mute.has(s.pid);
    return { title: tagged(s), info: [Q.busy || Q.msg || cname(s.cls) + (s.share ? ', SHARES IN THE TREASURE' : ', HAS NOT HELPED ENOUGH TO SHARE YET')], rows: [personRow(s, 'friend'), [m ? 'SIGNALS MUTED' : 'SIGNALS SHOWN', 'PRESS A TO CHANGE', () => { if (m) Q.mute.delete(s.pid); else Q.mute.add(s.pid); sfx('menu'); }]].concat(mine() ? [[s.bound ? 'MAY NOT TOUCH PUZZLES' : 'MAY SOLVE PUZZLES', 'PRESS A TO CHANGE', () => { Q.say({ t: 'bind', seat: i, on: !s.bound }); sfx('menu'); }], ...removeRows(i)] : [], [personRow(s, 'block'), personRow(s, 'report'), backRow()]) };
  };
  const peerRows = () => peers().map(([s, i]) => [tagged(s), 'FRIEND, SIGNALS' + (mine() ? ', PUZZLES, REMOVE' : '') + ', BLOCK, REPORT', () => { Q.msg = ''; sub(peerPage(i)); }]);
  const signPage = () => ({ title: 'SIGNAL', info: ['EVERYONE SEES IT WHERE YOU STAND'], rows: SIGNS.map((s, k) => [s, '', () => { Q.say({ t: 'sig', k }); resume(); }]).concat([backRow()]) });
  const setupRows = () => !mine() || Q.party.quest === 'arena' ? [] : [['QUEST: ' + QNAME[Q.party.quest], Q.party.quest === 'bell' ? 'THE WHOLE CRYPT, ABOUT HALF AN HOUR' : 'SIX ROOMS, ABOUT TEN MINUTES', () => { Q.say({ t: 'setup', quest: Q.party.quest === 'bell' ? 'short' : 'bell' }); sfx('menu'); }], ['DIFFICULTY: ' + HARD[Q.party.diff], 'PRESS A TO CHANGE', () => { Q.say({ t: 'setup', diff: (Q.party.diff + 1) % 3 }); sfx('menu'); }]];
  const removeRows = only => !mine() ? [] : Q.party.seats.map((s, i) => [s, i]).filter(([s, i]) => i && s.name && (only === undefined || i === only)).map(([s, i]) => [Q.ask === 'rm' + i ? 'PRESS A AGAIN TO REMOVE ' + s.name : 'REMOVE ' + s.name, 'THEY CANNOT RETURN TO THIS QUEST', () => { if (Q.ask !== 'rm' + i) { Q.ask = 'rm' + i; sfx('menu'); return; } Q.ask = ''; Q.say({ t: 'remove', seat: i }); }]);
  const partyLine = () => Q.party.seats.map(s => cname(s.cls) + ': ' + who(s)).join(' / ');
  const gateBack = () => { Q.note = ''; Q.say({ t: 'leave' }); };
  function gatePage() {
    if (!Q.party) return { title: 'HAUNTED CRYPT', info: ['CONNECTING...'], rows: [['BACK', '', () => stop('')]] };
    return { title: QNAME[Q.party.quest] || 'HAUNTED CRYPT', info: [Q.lost ? 'CONNECTION LOST. TRYING AGAIN...' : Q.note || (mine() ? 'BEGIN WHEN YOU LIKE. FRIENDS CAN ALSO JOIN LATER.' : 'WAITING FOR THE OWNER TO BEGIN'), partyLine()], rows: (mine() ? [['BEGIN QUEST', 'THE COMPUTER PLAYS THE EMPTY PLACES', () => { Q.note = ''; Q.say({ t: 'begin' }); sfx('ok'); }]] : [['DIFFICULTY: ' + HARD[Q.party.diff], 'THE OWNER CHOOSES', () => { }]]).concat(setupRows(), mine() ? [['INVITE', ACCESS[Q.party.access] + (aidLeft() ? ', CALLING FOR AID' : ''), () => sub(invitePage)]] : [], peerRows(), [[mine() ? 'CLOSE THE GATE' : 'LEAVE', '', gateBack]]) };
  }
  // the world goes on behind this page
  function partyPage() {
    if (!Q.party) return gatePage();
    return { title: 'PARTY', info: [Q.note || 'THE QUEST GOES ON WHILE YOU READ THIS', partyLine()], rows: [['CONTINUE', '', resume]].concat(G && G.adv ? [['MAP', Adventure.objective(), Adventure.openMap], ['BACKPACK  ' + G.adv.pack.length + ' OF ' + QUEST_NET.pack, G.adv.gold + ' GOLD CARRIED, ' + G.adv.run.gold + ' SECURED', () => sub(bagPage)]] : [], [['SIGNAL', 'HERE, DANGER, NEED HELP, FOUND SOMETHING', () => sub(signPage)]], G && G.adv ? [['COMPANIONS: ' + ORDERS[G.order || 0], 'PRESS A FOR ANOTHER ORDER', () => { order(1); sfx('menu'); }]] : [], mine() ? [['INVITE', ACCESS[Q.party.access] + (aidLeft() ? ', CALLING FOR AID: ' + aidLeft() : ''), () => sub(invitePage)]] : [], peerRows(), [[Q.ask === 'go' ? 'PRESS A AGAIN' : mine() ? 'SAVE AND LEAVE' : 'LEAVE THE QUEST', mine() ? 'PAUSES THE QUEST FOR EVERYONE. REJOIN LATER' : 'YOUR COMPANION RETURNS TO THE PARTY', () => { if (Q.ask !== 'go') { Q.ask = 'go'; sfx('menu'); return; } Q.ask = ''; leave(); }]]) };
  }
  const order = d => Q.say({ t: 'order', v: ((G.order || 0) + d + ORDERS.length) % ORDERS.length });
  // on together: the owner opens a new gate and the others are asked, never moved
  const onward = (what, body) => { stop(''); return enter(what, body); };
  const bagPage = () => ({ title: 'YOUR BACKPACK', info: ['REACH A SANCTUARY TO KEEP WHAT YOU CARRY', 'EVERY PLAYER HAS THEIR OWN SHARE'], rows: G.adv.pack.map(q => [Adventure.label(q), q.k === 'gear' ? Equip.text(gearById(q.id)) : 'TREASURE, ' + q.gold + ' GOLD', () => { }]).concat([['CONTINUE', '', resume]]) });
  const resume = () => { Q.ask = ''; Q.note = ''; U.screen = 'game'; sfx('menu'); };
  function endPage() {
    const f = Q.fin || { party: [] }; return { title: f.win ? 'THE CRYPT IS FREE' : 'THE PARTY HAS FALLEN', info: f.party.map(p => p.name + ' THE ' + cname(p.cls) + ': ' + p.kills + ' KILLS, ' + p.revives + ' REVIVED, ' + p.deeds + ' DISCOVERIES' + (p.helped ? '' : ', TOO LITTLE HELP TO SHARE')).concat(Q.pouch && Q.pouch.safe ? 'YOU SECURED ' + Q.pouch.safe.gold + ' GOLD, ' + Q.pouch.safe.items + ' ITEMS, ' + Q.pouch.safe.xp + ' EXPERIENCE' : []), rows: (Q.next ? [['GO ON WITH ' + Q.next.owner, 'A NEW QUEST, THE SAME WARRIOR', () => { const i = Q.next.invite, me = Q.party && Q.party.seats[Q.party.you]; Q.next = null; onward('reserve', { cls: me ? me.cls : Q.pick[0], cos: Q.cos, invite: i }); }]] : []).concat(mine() ? [['STAY TOGETHER', 'OPENS A NEW GATE AND ASKS THE OTHERS', () => { const P = Q.party; onward('create', { quest: P.quest, diff: P.diff, with: P.run, party: Q.pick.map((c, i) => ({ cls: c, cos: i ? 0 : Q.cos })) }); }]] : [], [['RETURN TO THE KEEP', 'YOUR REWARDS WAIT UNDER QUEST CO-OP', () => { leave(); const i = [0, 1, 2].find(i => { const c = Characters.get(i); return c && c.fw; }); if (i !== undefined) openKeep(i); }], ['QUEST CO-OP', 'YOUR REWARDS ARE HERE', leave]]) };
  }
  // typing a code: a real text box, so phones show their keyboard. A controller can use the letter wheel below it
  let boxEl = null;
  function askCode(title, then) {
    if (boxEl) boxEl.remove(); const b = boxEl = document.createElement('form'); b.style.cssText = 'position:fixed;inset:0;z-index:999;background:#000;color:#eee;font:18px monospace;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;touch-action:auto';
    const el = (tag, text, css, to) => { const n = document.createElement(tag); if (text) n.textContent = text; n.style.cssText = css || ''; (to || b).appendChild(n); return n; };
    el('div', title || 'ENTER THE SIX-CHARACTER CODE'); const i = el('input', '', 'font:bold 32px monospace;width:8em;text-align:center;padding:10px;background:#111;color:#eee;border:2px solid #aaa;text-transform:uppercase;user-select:text;-webkit-user-select:text'); i.maxLength = 7; i.autocapitalize = 'characters'; i.autocomplete = 'off'; i.spellcheck = false;
    const bar = el('div', '', 'display:flex;gap:10px'), css = 'font:bold 18px monospace;padding:12px 22px;background:#333;color:#fff;border:2px solid #aaa', ok = el('button', 'JOIN', css, bar), no = el('button', 'BACK', css, bar); ok.type = 'submit'; no.type = 'button';
    el('div', 'CONTROLLER: UP/DOWN LETTER, LEFT/RIGHT MOVE, A JOIN, B BACK', 'font-size:12px;opacity:.7'); const close = () => { b.remove(); boxEl = null; };
    no.onclick = close; b.onsubmit = e => { e.preventDefault(); const c = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 6) { i.focus(); return; } close(); then ? then(c) : join({ code: c }); };
    for (const n of ['keydown', 'keyup', 'pointerdown', 'touchstart']) b.addEventListener(n, e => { if (n === 'keydown' && e.key === 'Escape') close(); e.stopPropagation(); }); document.body.appendChild(b); i.focus(); Q.codeBox = { i, at: 0, close, ok: () => b.requestSubmit() }; sfx('page');
  }
  function wheel() {
    const w = Q.codeBox, A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', v = w.i.value.toUpperCase().padEnd(w.at + 1, 'A').split(''), d = (Input.pressed('up') ? 1 : 0) - (Input.pressed('down') ? 1 : 0), h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0);
    if (d) { v[w.at] = A[(A.indexOf(v[w.at]) + d + 32) % 32]; w.i.value = v.join(''); } if (h) { w.at = Math.max(0, Math.min(5, w.at + h)); if (h > 0) w.i.value = v.join('').padEnd(w.at + 1, 'A'); } if (Input.pressed('attack') || Input.pressed('start')) w.ok(); else if (Input.pressed('block')) w.close();
  }
  Q.typing = () => !!boxEl;

  // ---------- playing ----------
  // the signal wheel: one button opens it, a direction chooses
  const DIRS4 = ['up', 'right', 'down', 'left'];
  function signs() {
    if (Q.signT > performance.now()) { const k = DIRS4.findIndex(d => Input.pressed(d)); if (k >= 0) { Q.signT = 0; Q.hush = performance.now() + 250; Q.say({ t: 'sig', k }); } else if (Input.pressed('block')) Q.signT = 0; }
    else if (['swchar', 'lockt', 'tgt'].some(k => Input.pressed(k))) { Q.signT = performance.now() + 3000; sfx('menu'); }
    if (Input.pressed('orup')) order(-1); if (Input.pressed('ordn')) order(1);
  }
  function send() {
    const idle = U.screen !== 'game' || Q.signT > performance.now() || Q.hush > performance.now(), [mx, my] = idle ? [0, 0] : Input.vec(), b = k => !idle && Input.down(k) ? 1 : 0;
    if (!idle) { if (Input.pressed('nextw')) Q.sw++; if (Input.pressed('prevw')) Q.sw--; if (Input.pressed('interact')) Q.it++; }
    const c = { mx: Math.round(mx * 100) / 100, my: Math.round(my * 100) / 100, a: b('attack'), b: b('block'), s: b('swap'), l: b('alt'), sw: Q.sw, it: Q.it }, s = JSON.stringify(c);
    if (s !== Q.sent || ++Q.since >= 15) { Q.sent = s; Q.since = 0; Q.say({ t: 'in', seq: ++Q.seq, c }); }
  }
  Q.update = dt => {
    U.menuT += dt; try { musicTick(dt); } catch (e) { } if (Q.typing()) return;
    if (U.screen === 'game') { if (Input.pressed('start')) { Q.ask = ''; Q.note = ''; openPage(partyPage, resume); } if (Input.pressed('select')) lanZoom(); lanSpectate(); signs(); }
    else if (U.screen === 'camp') updateCamp();
    else if (U.screen === 'advmap') Adventure.updateMap();
    if (Q.live && G && G.online) { lanSmooth(); explore(dt); send(); }
  };
  // names over the party cards' world: who is who, and what a newcomer waits for
  Q.draw = () => {
    if (!Q.live || !Q.party || U.screen !== 'game' || !G) return; const pal = G.pal, P = Q.party; let x = 6;
    P.seats.forEach((s, i) => { const t = who(s), w = textW(t, 1) + 20; rectF(pal[0], x, OY + 4, w, 13); rectF(PCOL[i], x + 3, OY + 7, 7, 7); T2(t, x + 14, OY + 7, i === P.you ? 2 : 1, 1, pal); x += w + 6; });
    const z = ZOOMS[U.zoom] || 1, now = performance.now(); Q.sigs = Q.sigs.filter(q => q.till > now);
    for (const q of Q.sigs) { const s = P.seats[q.seat]; if (!s) continue; const t = SIGNS[q.k] + (q.seat === P.you ? '' : ': ' + s.name), w = textW(t, 1) + 16, sx = (q.at[0] - G.cx) * z, sy = OY + (q.at[1] - G.cy) * z - 22, X = Math.round(clamp(sx - w / 2, 4, VW - w - 4)), Y = Math.round(clamp(sy, OY + 22, OY + AH * TS - 18)), far = sx < 0 || sx > VW || sy < OY || sy > OY + AH * TS; rectF(pal[0], X, Y, w, 14); if (!(far && Math.floor(now / 200) % 2)) rectF(PCOL[q.seat], X + 3, Y + 4, 6, 6); T2(t, X + 12, Y + 4, 2, 1, pal); if (!far) rectF(PCOL[q.seat], Math.round(sx) - 1, Y + 14, 3, 6); }
    if (Q.signT > now) { const cx = VW / 2, cy = OY + AH * TS / 2; [[0, -44], [96, 0], [0, 44], [-96, 0]].forEach(([a, b], k) => { const w = textW(SIGNS[k], 1) + 16; rectF(pal[2], cx + a - w / 2 - 1, cy + b - 10, w + 2, 20); rectF(pal[0], cx + a - w / 2, cy + b - 9, w, 18); T2(SIGNS[k], cx + a, cy + b - 3, 2, 1, pal, 'c'); }); }
    if (aidLeft() && mine()) { const t = 'CALLING FOR AID: ' + aidLeft(), w = textW(t, 1) + 12; rectF(pal[0], VW - w - 6, OY + 4, w, 13); T2(t, VW - w, OY + 7, 2, 1, pal); }
    if (Q.closeAt) { const s = Math.max(0, Math.ceil((Q.closeAt - now) / 1000)), t = (Q.closeEnds ? 'QUEST ENDS IN ' : 'SERVER UPDATE IN ') + clock(s), w = textW(t, 1) + 12; rectF(pal[0], VW - w - 6, OY + 20, w, 13); T2(t, VW - w, OY + 23, 2, 1, pal); }
    const note = Q.lost ? 'CONNECTION LOST. TRYING AGAIN...' : Q.saving ? 'SAVING PENDING. KEEP PLAYING' : performance.now() < Q.flashT ? Q.flash : P.state === 'waiting' && P.wait ? 'YOU JOIN SOON: ' + P.wait : P.state === 'syncing' ? 'LOADING...' : ''; if (note) { const w = textW(note, 2) + 20; rectF(pal[0], (VW - w) / 2, OY + 60, w, 24); T2(note, VW / 2, OY + 65, 2, 2, pal, 'c'); }
  };
  setInterval(() => { if (Q.listing && Date.now() - Q.listing < 1000 && U.screen === 'camp' && !Q.busy) list(); }, 4000);
  Object.assign(Q, { hub, partyPage, call, wheel, take, stop });
  Object.defineProperty(Q, 'active', { get: () => !!(Q.ws || Q.lost || Q.live) }); return Q;
})();
if (QN.on) {
  const row = ['QUEST CO-OP', 'INVITE A FRIEND INTO YOUR QUEST (TEST)', () => { sfx('ok'); QN.msg = ''; QN.hub(); }], play = MENUS.play.rows, quest = MENUS.questmenu.rows;
  MENUS.play.rows = () => [row, ...play()];
  MENUS.questmenu.rows = () => { const r = quest(); r.splice(2, 0, ['JOIN QUEST', 'HELP A FRIEND IN THEIR QUEST (TEST)', row[2]]); return r; };
  const update = updateUI, draw = render;
  updateUI = dt => { if (QN.typing()) return QN.wheel(); if (QN.active && ['game', 'camp', 'advmap'].includes(U.screen)) return QN.update(dt); update(dt); };
  render = () => { draw(); QN.draw(); };
  setInterval(() => { if (QN.ws) QN.say({ t: 'ping', at: performance.now() }); const n = MN(); if (QN.active && n && n.setBusy) n.setBusy(true); }, 1000);   // no update may restart the app during a quest
  if (QN.invite) setTimeout(() => { if (U.screen === 'title') QN.hub(); }, 1200);   // a link opens the join page, never on top of a game being played
}
