// Online layer: Supabase auth (anonymous, or an email account), profile/level, leaderboard, and a self-healing Realtime room channel.
// Only the public (publishable) key lives here; the database rules (RLS) keep each player's data theirs.
const ONLINE = (() => {
  const URL = 'https://klebcacwefvarnklppmx.supabase.co', KEY = 'sb_publishable_Tqh9RHCM6H5J-7DhDSGO9g_jfz4rxOa';
  const LS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, LSET = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  let sess = null; try { sess = JSON.parse(LS('mm_sess') || 'null'); } catch (e) { }
  const O = { state: 'offline', profile: null, err: '' };           // state: offline | connecting | ready
  const now = () => Math.floor(Date.now() / 1000);

  async function raw(path, opt = {}, token) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), opt.timeout || 9000);
    try {
      const r = await fetch(URL + path, { method: opt.method || 'GET', signal: ctl.signal, body: opt.body ? JSON.stringify(opt.body) : undefined, headers: Object.assign({ apikey: KEY, Authorization: 'Bearer ' + (token || KEY), 'Content-Type': 'application/json' }, opt.headers || {}) });
      const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
      if (!r.ok) { const e = new Error((j && (j.msg || j.message || j.error_description)) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
      return j;
    } finally { clearTimeout(to); }
  }
  const drop = () => { sess = null; try { localStorage.removeItem('mm_sess'); } catch (e) { } O.profile = null; O.state = 'offline'; };
  function keep(j) { sess = { at: j.access_token, rt: j.refresh_token, exp: j.expires_at || (now() + (j.expires_in || 3600)), uid: j.user.id, email: j.user.is_anonymous ? '' : (j.user.email || '') }; LSET('mm_sess', JSON.stringify(sess)); }
  // always returns a valid access token (refresh / re-register as needed)
  // one request at a time: a refresh token can only be used once
  let pending = null;
  const token = () => (sess && sess.exp > now() + 60) ? Promise.resolve(sess.at) : (pending = pending || renew().finally(() => { pending = null; }));
  async function renew() {
    if (sess && sess.rt) {
      try { keep(await raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: sess.rt } })); return sess.at; }
      catch (e) {
        if (![400, 401, 403].includes(e.status)) throw e;     // no network or a server fault: keep the session
        if (sess.email) { drop(); O.expired = true; const x = new Error('SIGN IN AGAIN'); x.status = 401; throw x; }   // never swap an account for a new anonymous player
      }
    }
    keep(await raw('/auth/v1/signup', { method: 'POST', body: {} })); return sess.at;
  }
  async function db(path, opt) { const t = await token(); try { return await raw('/rest/v1/' + path, opt, t); } catch (e) { if (e.status === 401 && sess) { if (sess.email) sess.exp = 0; else sess = null; return raw('/rest/v1/' + path, opt, await token()); } throw e; } }

  // retry wrapper: flaky Wi-Fi shouldn't lose a score
  async function retry(fn, n = 3) { let last; for (let i = 0; i < n; i++) { try { return await fn(); } catch (e) { last = e; if (e.status >= 400 && e.status < 500) throw e; await new Promise(r => setTimeout(r, 700 * (i + 1))); } } throw last; }

  O.connect = async () => {
    if (O.state === 'connecting') return; O.state = 'connecting'; O.err = '';
    try {
      await retry(token);
      let p = await retry(() => db('profiles?id=eq.' + sess.uid + '&select=*'));
      if (!p.length) p = await db('profiles', { method: 'POST', headers: { Prefer: 'return=representation' }, body: { id: sess.uid, name: (LS('mm_name') || 'WARRIOR').slice(0, 12) } });
      O.profile = p[0]; if (O.profile.name && !LS('mm_name')) LSET('mm_name', O.profile.name); O.state = 'ready';
    } catch (e) { O.state = 'offline'; O.err = e.message || 'NO CONNECTION'; }
    return O.state;
  };
  O.name = () => (O.profile && O.profile.name) || LS('mm_name') || 'WARRIOR';
  O.setName = async n => { n = (n || 'WARRIOR').trim().slice(0, 12) || 'WARRIOR'; LSET('mm_name', n); if (O.profile) { O.profile.name = n; try { await db('profiles?id=eq.' + sess.uid, { method: 'PATCH', body: { name: n, updated_at: new Date().toISOString() } }); } catch (e) { } } };
  O.levelOf = xp => Math.floor(Math.sqrt(xp / 120)) + 1;
  // ---------- email account ----------
  const PAGE_URL = 'https://mystic-maze.vercel.app/account.html';      // where the links in the emails land
  const mail = path => path + '?redirect_to=' + encodeURIComponent(PAGE_URL);
  const signedIn = async j => { keep(j); O.expired = false; O.profile = null; O.state = 'offline'; await O.connect(); };
  O.account = () => sess && sess.email ? { email: sess.email, uid: sess.uid } : null;
  // step 1: attach the email to this player (keeping the anonymous profile) and send the confirmation link
  O.register = async email => { const t = await token(); await raw(mail('/auth/v1/user'), { method: 'PUT', body: { email } }, t); };
  // step 2, after the link was opened: set the password
  O.finishRegister = async password => {
    const t = await token(), user = await raw('/auth/v1/user', {}, t);
    if (!user.email || user.is_anonymous) throw new Error('OPEN THE LINK IN THE EMAIL FIRST');
    await raw('/auth/v1/user', { method: 'PUT', body: { password } }, t);
    await signedIn(await raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: user.email, password } }));
  };
  O.signIn = async (email, password) => signedIn(await raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }));
  O.recover = async email => { await raw(mail('/auth/v1/recover'), { method: 'POST', body: { email } }); };
  O.signOut = async () => { const at = sess && sess.at; drop(); if (at) { try { await raw('/auth/v1/logout?scope=local', { method: 'POST' }, at); } catch (e) { } } };
  O.db = db;

  // post a finished match: leaderboard row + XP/level on the profile
  O.submit = async ({ mode, world, warrior, score }) => {
    if (O.state !== 'ready') await O.connect(); if (O.state !== 'ready') return null;
    score = Math.max(0, Math.min(1000000, Math.floor(score)));
    await retry(() => db('scores', { method: 'POST', body: { user_id: sess.uid, name: O.name(), mode, world, warrior, score } }));
    const gain = Math.floor(score / 8) + 20, xp = (O.profile.xp || 0) + gain, level = O.levelOf(xp), up = level > (O.profile.level || 1);
    Object.assign(O.profile, { xp, level });
    try { await db('profiles?id=eq.' + sess.uid, { method: 'PATCH', body: { xp, level, updated_at: new Date().toISOString() } }); } catch (e) { }
    return { gain, xp, level, up };
  };
  O.board = (mode, world, n = 10) => retry(() => db('scores?mode=eq.' + encodeURIComponent(mode) + '&world=eq.' + world + '&select=name,score,warrior&order=score.desc&limit=' + n));

  // ---------- realtime room: Phoenix-protocol websocket with heartbeat, auto-reconnect and auto-rejoin ----------
  O.room = null;
  O.join = (code, handlers = {}) => {
    O.leave();
    const R = { code, members: {}, status: 'connecting', ws: null, ref: 0, dead: false, tries: 0, hb: null, lastRx: 0, handlers, topic: 'realtime:mm-' + code, joinRef: null };
    const send = (event, payload, topic) => { if (R.ws && R.ws.readyState === 1) R.ws.send(JSON.stringify({ topic: topic || R.topic, event, payload, ref: String(++R.ref), join_ref: R.joinRef })); };
    R.send = (event, payload) => send('broadcast', { type: 'broadcast', event, payload });
    R.setStatus = s => { if (R.status !== s) { R.status = s; if (handlers.status) handlers.status(s); } };
    R.track = async meta => { R.meta = meta; send('presence', { type: 'presence', event: 'track', payload: meta }); };
    async function open() {
      if (R.dead) return;
      R.setStatus(R.tries ? 'reconnecting' : 'connecting');
      let at; try { at = await token(); } catch (e) { return retryLater(); }
      const ws = new WebSocket(URL.replace('https', 'wss') + '/realtime/v1/websocket?apikey=' + KEY + '&vsn=1.0.0'); R.ws = ws;
      ws.onopen = () => {
        R.lastRx = Date.now(); R.joinRef = String(R.ref + 1);
        send('phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: sess.uid }, postgres_changes: [], private: false }, access_token: at });
        clearInterval(R.hb); R.hb = setInterval(() => { if (Date.now() - R.lastRx > 40000) { try { ws.close(); } catch (e) { } return; } send('heartbeat', {}, 'phoenix'); }, 15000);
      };
      ws.onmessage = ev => {
        R.lastRx = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.event === 'phx_reply' && m.topic === R.topic) { const isJoin = m.payload.response && 'postgres_changes' in m.payload.response; if (isJoin) { if (m.payload.status === 'ok') { R.tries = 0; R.setStatus('open'); if (R.meta) R.track(R.meta); } else R.setStatus('error'); } }
        else if (m.event === 'presence_state') { R.members = {}; for (const k in m.payload) R.members[k] = (m.payload[k].metas[0] || {}); if (handlers.members) handlers.members(R.members); }
        else if (m.event === 'presence_diff') { for (const k in (m.payload.leaves || {})) delete R.members[k]; for (const k in (m.payload.joins || {})) R.members[k] = (m.payload.joins[k].metas[0] || {}); if (handlers.members) handlers.members(R.members); }
        else if (m.event === 'broadcast') { if (handlers.msg) handlers.msg(m.payload.event, m.payload.payload); }
        else if (m.event === 'phx_close' || m.event === 'phx_error') { try { ws.close(); } catch (e) { } }
      };
      ws.onclose = () => { clearInterval(R.hb); if (!R.dead) retryLater(); };
      ws.onerror = () => { try { ws.close(); } catch (e) { } };
    }
    function retryLater() { if (R.dead) return; R.setStatus('reconnecting'); R.tries++; setTimeout(open, Math.min(8000, 400 * Math.pow(1.8, R.tries))); }
    R.close = () => { R.dead = true; clearInterval(R.hb); try { R.ws && R.ws.close(); } catch (e) { } };
    O.room = R; open(); return R;
  };
  O.leave = () => { if (O.room) { O.room.close(); O.room = null; } };
  O.uid = () => sess && sess.uid;
  O.code = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
  return O;
})();
