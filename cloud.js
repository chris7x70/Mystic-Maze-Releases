'use strict';
// ===== Cloud saves: keeps the Quest campaign the same on every device signed in to one account =====
// The copy on the device is always the working copy; the game never needs a connection.
// Stored in the Supabase "saves" table: slot 1 = current campaign, slot 2 = the copy from before this session.
const Cloud = (() => {
  const STATE = 'mm_cloud';
  const C = { status: 'off', err: '', conflict: null, at: 0 };          // off | syncing | synced | waiting | conflict | offline | error
  const SAFE = ['title', 'start', 'questmenu', 'quest', 'nosaves', 'play', 'settings'];   // screens where saves may be replaced
  let busy = null, backed = false, timer = null;
  const mem = () => { try { return JSON.parse(localStorage.getItem(STATE)) || null; } catch (e) { return null; } };
  const mark = (stamp, hash, core) => { try { localStorage.setItem(STATE, JSON.stringify({ uid: ONLINE.account().uid, stamp, hash, core: core || coreOf(SaveManager.data) })); } catch (e) { } C.status = 'synced'; C.conflict = null; C.at = Date.now(); };
  // the database reorders object keys, so compare with sorted keys; "rev" counts local writes and is not content
  const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v);
  const hashOf = d => SaveManager._hash(stable({ slots: d.slots, meta: d.meta }));
  // the campaign without the Mystic Collection: collections are always joined, so only the rest can be in conflict
  const coreOf = d => { const m = Object.assign({}, d.meta); delete m.hunt; return SaveManager._hash(stable({ slots: d.slots, meta: m })); };
  const used = d => !!d && d.slots.some(Boolean), any = d => used(d) || !!d && Collection.used(d.meta.hunt);
  // what the other copy has caught is added to this one. True if this one now knows more
  function fold(d) { const m = SaveManager.data.meta, h = d && d.meta.hunt; if (!Collection.used(h) || U.screen === 'game') return false; const all = Collection.merge(m.hunt, h); if (m.hunt && Collection.same(all, m.hunt)) return false; m.hunt = all; write(); return true; }
  const safe = () => SAFE.includes(U.screen) || (U.screen === 'camp' && U.camp && U.camp.make === cloudPage);
  const where = slot => 'saves?user_id=eq.' + ONLINE.account().uid + '&slot=eq.' + slot;
  const fetchRow = async slot => (await ONLINE.db(where(slot) + '&select=data,updated_at'))[0] || null;
  // a cloud copy goes through the same checks as a save read from disk
  function open(row) {
    if (row.data.ver > SaveManager.VERSION) throw new Error('UPDATE THE GAME TO SYNC');
    const d = SaveManager._parse(SaveManager._pack(row.data)); if (!d) throw new Error('THE CLOUD SAVE CANNOT BE READ');
    return d;
  }
  const upsert = (slot, data) => ONLINE.db('saves', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: { user_id: ONLINE.account().uid, slot, data, updated_at: new Date().toISOString() } });

  // replace the cloud campaign, but only if it is still the one we looked at
  async function upload(row) {
    const data = JSON.parse(JSON.stringify(SaveManager.data)), hash = hashOf(data), core = coreOf(data);
    if (!row) {
      const made = await ONLINE.db('saves', { method: 'POST', headers: { Prefer: 'return=representation' }, body: { user_id: ONLINE.account().uid, slot: 1, data, updated_at: new Date().toISOString() } });
      return mark(made[0].updated_at, hash, core);
    }
    if (!backed) { await upsert(2, row.data); backed = true; }
    const done = await ONLINE.db(where(1) + '&updated_at=eq.' + encodeURIComponent(row.updated_at), { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: { data, updated_at: new Date().toISOString() } });
    if (!done.length) throw new Error('THE CLOUD SAVE CHANGED. TRY AGAIN');
    mark(done[0].updated_at, hash, core);
  }
  function take(d, row, apart) {
    if (!safe()) { C.status = 'waiting'; return; }
    const was = hashOf(d), stamp = row.updated_at; if (!Backup.adopt(d, apart)) throw new Error('THE DEVICE COULD NOT STORE IT');
    if (hashOf(SaveManager.data) !== was) return upload(row);   // creatures only this device knew about go back up
    mark(stamp, was);
  }
  async function run() {
    const row = await fetchRow(1), st = mem(), local = SaveManager.data, lh = hashOf(local), same = !!st && st.uid === ONLINE.account().uid;
    if (!row) {
      // saves that belong to another account are never sent to this one without asking
      if (st && !same && any(local)) { C.status = 'conflict'; C.conflict = { cloud: null }; return; }
      if (!any(local) && !same) { C.status = 'synced'; C.at = Date.now(); return; }
      return upload(null);
    }
    const cloud = open(row);
    if (hashOf(cloud) === lh) return mark(row.updated_at, lh);
    if (st && !same && any(local)) { C.status = 'conflict'; C.conflict = { cloud, apart: true }; return; }
    fold(cloud); const here = coreOf(SaveManager.data), there = coreOf(cloud); if (here === there) return hashOf(SaveManager.data) === hashOf(cloud) ? mark(row.updated_at, hashOf(SaveManager.data)) : upload(row);
    const changedHere = same ? st.core ? here !== st.core : lh !== st.hash : used(local), changedThere = !same || (st.core ? there !== st.core : row.updated_at !== st.stamp);
    if (!changedHere) return take(cloud, row);
    if (!changedThere) return upload(row);
    C.status = 'conflict'; C.conflict = { cloud };
  }
  // runs one job at a time and turns failures into a status
  function job(fn) {
    if (!ONLINE.account()) { C.status = ONLINE.expired ? 'error' : 'off'; C.err = ONLINE.expired ? 'SIGN IN AGAIN' : ''; C.conflict = null; return Promise.resolve(C.status); }
    const next = (busy || Promise.resolve()).then(async () => {
      if (!ONLINE.account()) return C.status;
      C.status = 'syncing'; C.err = '';
      try { await fn(); } catch (e) { C.status = e.status || /^[A-Z .]+$/.test(e.message || '') ? 'error' : 'offline'; C.err = C.status === 'error' ? String(e.message).toUpperCase() : ''; }
      return C.status;
    });
    busy = next; return next;
  }
  C.sync = () => job(run);
  // the player settles a conflict: 'device' sends this device's saves, 'cloud' replaces them
  C.choose = which => job(async () => {
    const row = await fetchRow(1);
    if (which === 'cloud') { if (!row) return mark('', hashOf(SaveManager.data)); return take(open(row), row, C.conflict && C.conflict.apart); }
    if (row) { backed = false; if (!(C.conflict && C.conflict.apart)) fold(open(row)); }
    await upload(row);
  });
  C.earlier = async () => { const row = await fetchRow(2); return row ? open(row) : null; };
  C.restoreEarlier = () => job(async () => { const old = await C.earlier(); if (!old) throw new Error('NO EARLIER COPY YET'); Backup.adopt(old); backed = true; await upload(await fetchRow(1)); });
  C.signOut = async () => { close(); await ONLINE.signOut(); C.status = 'off'; C.conflict = null; backed = false; };
  C.label = () => !ONLINE.account() ? (ONLINE.expired ? 'SIGN IN AGAIN' : 'SIGN IN TO SHARE SAVES ACROSS DEVICES') :
    ({ syncing: 'SYNCING...', synced: 'SAVES ARE UP TO DATE', waiting: 'NEW CLOUD SAVE WAITING', conflict: 'CHOOSE WHICH SAVE TO KEEP', offline: 'OFFLINE. SAVED ON THIS DEVICE', error: C.err }[C.status] || 'SIGNED IN');

  // the short note in the corner of the title screen; nothing for players without an account
  C.badge = () => ONLINE.expired ? 'CLOUD: SIGN IN AGAIN' : !ONLINE.account() || C.status === 'off' ? '' : 'CLOUD: ' + ({ syncing: 'SYNCING', synced: 'SAVED', waiting: 'NEW SAVE', conflict: 'CHOOSE A SAVE', offline: 'OFFLINE', error: 'PROBLEM' }[C.status] || '');

  // every campaign save is sent shortly afterwards
  const write = SaveManager.save;
  SaveManager.save = () => { const ok = write(); if (ONLINE.account() && typeof clearTimeout === 'function') { clearTimeout(timer); timer = setTimeout(C.sync, 4000); } return ok; };

  // the email and password boxes are real HTML so that phones can type in them
  let box = null;
  const close = () => { if (box) box.remove(); box = null; };
  const FORMS = {
    create: { text: 'CREATE AN ACCOUNT. STEP 1: ENTER YOUR EMAIL. WE SEND YOU A LINK.', fields: ['email'], ok: 'SEND LINK', run: async v => { await ONLINE.register(v.email); panel('finish'); return ''; } },
    finish: { text: 'STEP 2: OPEN THE LINK IN THE EMAIL. THEN CHOOSE A PASSWORD HERE (8 OR MORE CHARACTERS).', fields: ['password'], ok: 'FINISH', run: async v => { if (v.password.length < 8) throw new Error('USE 8 OR MORE CHARACTERS'); await ONLINE.finishRegister(v.password); await C.sync(); return 'ACCOUNT CREATED.'; } },
    signin: { text: 'SIGN IN.', fields: ['email', 'password'], ok: 'SIGN IN', run: async v => { await ONLINE.signIn(v.email, v.password); await C.sync(); return 'SIGNED IN.'; } },
    forgot: { text: 'FORGOTTEN PASSWORD: WE EMAIL YOU A LINK TO CHOOSE A NEW ONE.', fields: ['email'], ok: 'SEND LINK', run: async v => { await ONLINE.recover(v.email); return 'IF THAT ACCOUNT EXISTS, THE EMAIL IS ON ITS WAY.'; } }
  };
  function panel(kind) {
    close(); const F = FORMS[kind];
    box = document.createElement('form'); box.id = 'cloud';
    box.style.cssText = 'position:fixed;inset:0;z-index:999;background:#000;color:#eee;font:16px monospace;display:flex;flex-direction:column;gap:10px;padding:12px max(12px,env(safe-area-inset-left));box-sizing:border-box;overflow:auto;touch-action:auto';
    const el = (tag, parent, text, css) => { const n = document.createElement(tag); if (text) n.textContent = text; if (css) n.style.cssText = css; parent.appendChild(n); return n; };
    el('div', box, F.text);
    const inputs = {};
    for (const f of F.fields) {
      const i = inputs[f] = el('input', box, '', 'font:18px monospace;padding:12px;background:#111;color:#eee;border:2px solid #888;max-width:520px;user-select:text;-webkit-user-select:text');
      i.type = f; i.required = true; i.placeholder = f.toUpperCase(); i.autocapitalize = 'off'; i.autocomplete = f === 'email' ? 'email' : kind === 'finish' ? 'new-password' : 'current-password';
    }
    const msg = el('div', box, ' ', 'min-height:20px'), bar = el('div', box, '', 'display:flex;gap:8px;flex-wrap:wrap');
    const button = (label, type) => { const b = el('button', bar, label, 'font:bold 16px monospace;padding:12px 18px;background:#333;color:#fff;border:2px solid #aaa'); b.type = type; return b; };
    const go = button(F.ok, 'submit'); button('CLOSE', 'button').onclick = close;
    if (kind === 'create') button('I ALREADY OPENED THE LINK', 'button').onclick = () => panel('finish');
    box.onsubmit = async ev => {
      ev.preventDefault(); if (go.disabled) return; go.disabled = true; msg.textContent = 'PLEASE WAIT...';
      const v = {}; for (const f in inputs) v[f] = f === 'email' ? inputs[f].value.trim() : inputs[f].value;
      try { msg.textContent = await F.run(v); } catch (e) { msg.textContent = String(e.message || 'NO CONNECTION').toUpperCase(); }
      go.disabled = false;
    };
    for (const n of ['keydown', 'keyup', 'pointerdown', 'touchstart']) box.addEventListener(n, e => e.stopPropagation());
    document.body.appendChild(box); const first = inputs[F.fields[0]]; if (first) first.focus();
  }

  // in the browser: sync at start-up, when the connection or the window comes back, and retry what is pending
  if (typeof document !== 'undefined' && document.addEventListener) {
    C.sync();
    addEventListener('online', C.sync);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) C.sync(); });
    let ticks = 0;
    setInterval(() => { ticks++; if ((C.status === 'waiting' && safe()) || (C.status === 'offline' && ticks % 6 === 0)) C.sync(); }, 5000);
  }
  return Object.assign(C, { panel, close, mem, stable, hashOf, get open() { return !!box; } });
})();

function cloudPage() {
  const a = ONLINE.account(), confirm = (label, key, fn) => [U.cloudSure === key ? 'PRESS A AGAIN TO CONFIRM' : label[0], label[1], () => { if (U.cloudSure !== key) { U.cloudSure = key; sfx('menu'); return; } U.cloudSure = ''; fn(); sfx('ok'); }];
  const form = (label, text, kind) => [label, text, () => { U.cloudSure = ''; Cloud.panel(kind); sfx('ok'); }];
  if (!a) return {
    title: 'CLOUD SAVE', info: [ONLINE.expired ? 'YOU WERE SIGNED OUT. SIGN IN AGAIN.' : 'ONE ACCOUNT KEEPS YOUR CAMPAIGN ON EVERY DEVICE.'],
    rows: [form('SIGN IN', 'I ALREADY HAVE AN ACCOUNT', 'signin'), form('CREATE ACCOUNT', 'NEEDS AN EMAIL ADDRESS', 'create'), form('FORGOT PASSWORD', '', 'forgot'), backRow()]
  };
  const rows = [], k = Cloud.conflict;
  if (k) {
    rows.push(confirm(["KEEP THIS DEVICE'S SAVES", Backup.describe(SaveManager.data) || 'NO WARRIORS'], 'device', () => Cloud.choose('device')));
    if (k.cloud) rows.push(confirm(['USE THE CLOUD SAVES', Backup.describe(k.cloud) || 'NO WARRIORS'], 'cloud', () => Cloud.choose('cloud')));
  } else rows.push(['SYNC NOW', Cloud.label(), () => { Cloud.sync(); sfx('ok'); }]);
  rows.push(confirm(['RESTORE EARLIER CLOUD COPY', 'FROM BEFORE THIS SESSION'], 'old', () => Cloud.restoreEarlier()));
  rows.push(confirm(['SIGN OUT', 'SAVES STAY ON THIS DEVICE'], 'out', () => Cloud.signOut()));
  rows.push(backRow());
  return { title: 'CLOUD SAVE', info: [a.email.toUpperCase(), k ? 'THIS DEVICE AND THE CLOUD DIFFER. CHOOSE ONE.' : Cloud.label()], rows };
}
