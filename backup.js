'use strict';
// ===== Campaign backup: export / import as a text code (or file), and restore an earlier copy =====
const Backup = (() => {
  const PREV = 'mm_quest_prev', UNDO = 'mm_quest_undo';
  const read = k => { try { return SaveManager._parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, d) => { try { localStorage.setItem(k, SaveManager._pack(d)); } catch (e) { } };
  const used = d => !!d && (d.slots.some(Boolean) || Collection.used(d.meta.hunt));
  // a copy of the campaign as it was when the game last started: protects against a bad update
  if (used(SaveManager.data)) write(PREV, SaveManager.data);

  const code = () => 'MM1:' + btoa(unescape(encodeURIComponent(SaveManager._pack(SaveManager.data))));
  const decode = text => {
    try { const s = String(text).replace(/\s+/g, ''); if (!s.startsWith('MM1:')) return null; const d = SaveManager._parse(decodeURIComponent(escape(atob(s.slice(4))))); return used(d) ? d : null; }
    catch (e) { return null; }
  };
  // replace the live campaign; the one being replaced is kept so it can be brought back
  // the Mystic Collection of both is joined: an older copy never takes away a creature that was caught. apart: saves of another account
  function adopt(d, apart) {
    const cur = SaveManager.data; if (used(cur)) write(UNDO, cur);
    d = JSON.parse(JSON.stringify(d)); if (!apart && Collection.used(cur.meta.hunt)) d.meta.hunt = Collection.merge(d.meta.hunt, cur.meta.hunt); const rev = Math.max(d.rev, cur.rev);
    for (const k of Object.keys(cur)) delete cur[k]; Object.assign(cur, d); cur.rev = rev;
    U.keep = null; U.found = null; return SaveManager.save();
  }
  const describe = d => d.slots.filter(Boolean).map(p => CLASSES[p.cls].name + ' LV ' + p.level + (p.fw ? ', EXPEDITION ' + p.fw.exp : '')).join('  /  ') + (Collection.used(d.meta.hunt) ? (d.slots.some(Boolean) ? '  /  ' : '') + 'COLLECTION ' + Collection.stats(d.meta.hunt).found + '/102' : '');

  // the text box is real HTML so that phones can copy, paste and pick files
  let box = null;
  const close = () => { if (box) box.remove(); box = null; };
  function panel(mode) {
    close(); const app = /^file:/.test(location.protocol) && /android/i.test(navigator.userAgent);
    box = document.createElement('div'); box.id = 'backup';
    box.style.cssText = 'position:fixed;inset:0;z-index:999;background:#000;color:#eee;font:16px monospace;display:flex;flex-direction:column;gap:8px;padding:12px max(12px,env(safe-area-inset-left));box-sizing:border-box;touch-action:auto';
    const el = (tag, text, css) => { const n = document.createElement(tag); if (text) n.textContent = text; if (css) n.style.cssText = css; box.appendChild(n); return n; };
    el('div', mode === 'out' ? 'YOUR CAMPAIGN CODE. Copy it and keep it somewhere safe (notes, email to yourself).' : 'PASTE A CAMPAIGN CODE, THEN PRESS IMPORT. It replaces all three warrior slots.');
    const ta = el('textarea', '', 'flex:1;min-height:60px;background:#111;color:#eee;border:2px solid #888;font:12px monospace;user-select:text;-webkit-user-select:text');
    const msg = el('div', ' ', 'min-height:20px');
    const bar = el('div', '', 'display:flex;gap:8px;flex-wrap:wrap');
    const button = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'font:bold 16px monospace;padding:12px 18px;background:#333;color:#fff;border:2px solid #aaa'; b.onclick = fn; bar.appendChild(b); return b; };
    if (mode === 'out') {
      ta.value = code(); ta.readOnly = true;
      button('COPY', () => { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); const done = ok => { msg.textContent = ok ? 'COPIED.' : 'SELECT THE TEXT AND COPY IT BY HAND.'; }; if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(() => done(true), () => done(document.execCommand('copy'))); else done(document.execCommand('copy')); });
      if (!app) button('SAVE AS FILE', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ta.value], { type: 'text/plain' })); a.download = 'mystic-maze-campaign.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); msg.textContent = 'FILE SAVED TO YOUR DOWNLOADS.'; });
    } else {
      let armed = false; ta.oninput = () => { armed = false; msg.textContent = ' '; };
      if (!app) { const f = el('input'); f.type = 'file'; f.accept = '.txt,text/plain'; f.style.display = 'none'; f.onchange = () => { const r = new FileReader(); r.onload = () => { ta.value = r.result; ta.oninput(); }; if (f.files[0]) r.readAsText(f.files[0]); }; button('OPEN FILE', () => f.click()); }
      button('IMPORT', () => {
        const d = decode(ta.value); if (!d) { msg.textContent = 'THAT IS NOT A COMPLETE CAMPAIGN CODE. NOTHING CHANGED.'; return; }
        if (!armed) { armed = true; msg.textContent = 'FOUND: ' + describe(d) + '.  PRESS IMPORT AGAIN TO REPLACE YOUR SAVES.'; return; }
        msg.textContent = adopt(d) ? 'IMPORTED.' : 'THE DEVICE COULD NOT STORE IT.'; armed = false;
      });
    }
    button('CLOSE', close);
    for (const n of ['keydown', 'keyup', 'pointerdown', 'touchstart']) box.addEventListener(n, e => e.stopPropagation());
    document.body.appendChild(box);
  }
  return { code, decode, adopt, describe, panel, close, prev: () => read(PREV), undo: () => read(UNDO), get open() { return !!box; } };
})();

function backupPage() {
  const restore = (label, d, key) => [U.restore === key ? 'PRESS A AGAIN TO RESTORE' : label, Backup.describe(d), () => { if (U.restore !== key) { U.restore = key; sfx('menu'); return; } U.restore = ''; Backup.adopt(d); sfx('win'); }];
  const prev = Backup.prev(), undo = Backup.undo(), rows = [
    ['EXPORT CAMPAIGN', 'GET A CODE OR FILE TO KEEP OR MOVE TO ANOTHER DEVICE', () => { U.restore = ''; Backup.panel('out'); sfx('ok'); }],
    ['IMPORT CAMPAIGN', 'PASTE A CODE OR OPEN A FILE', () => { U.restore = ''; Backup.panel('in'); sfx('ok'); }]];
  if (prev) rows.push(restore('RESTORE: WHEN THE GAME STARTED', prev, 'prev'));
  if (undo) rows.push(restore('RESTORE: BEFORE LAST IMPORT', undo, 'undo'));
  rows.push(backRow());
  return { title: 'SAVE BACKUP', info: ['SAVES LIVE ON THIS DEVICE ONLY. EXPORT NOW AND THEN.'], rows };
}
