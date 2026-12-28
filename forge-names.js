'use strict';
// ===== The Fellowship Forge: grammar, ranking and choosing. No lists of finished names, no network, the same seed gives the same names =====
// In a template the capitals are slots (one word each, from the family chosen for that slot); everything else is free.
const FORGE_TEMPLATES = [
  // two words
  'The M I', 'The M G', 'The M O', 'The C I', 'The C G', 'I of C', 'G of C', 'I of the O', 'G of the O', 'C I', 'The I of C', 'I of the M', 'The O of C', 'M I',
  // three
  'The M C I', 'The M C G', 'I of C and C', 'I of the M O', 'I of the M C', 'The M G of C', 'G of the M O', 'The C I of C', 'The M I of C', 'G of C and C',
  'The I of the C G', 'The G of the M C', 'The C G of C', 'The M I of the O', 'The M O of C', 'G of the M C', 'I of the C O', 'The M M I', 'The C and C G',
  // four
  'The M I of the M G', 'The M I of C and C', 'The M G of the M C', 'The M I of the M O', 'The M C I of C', 'The M G of C and C', 'The C I of the M O', 'The M C G of C',
  'I of the M C and C', 'The M O of the M G', 'G of the M C and C', 'The M I of the C G', 'The M I of the M C', 'The I of the M C G', 'The C G of the M O', 'The M M I of C'
].map((text, i) => ({ id: 't' + i + '_' + text.toLowerCase().replace(/ /g, '_'), text, parts: text.split(' '), slots: text.split(' ').filter(p => /^[MCIOG]$/.test(p)) }));
// words that pull against each other
const FORGE_CLASH = [['Holy', 'Unholy'], ['Sacred', 'Unholy'], ['Silent', 'Roaring'], ['Silent', 'Howling'], ['Lucky', 'Doom'], ['Frozen', 'Burning'], ['Honest', 'Thieves'], ['United', 'Discord']];

const ForgeNames = {
  MOST: 46,
  templates: n => FORGE_TEMPLATES.filter(t => t.slots.length === n),
  template: id => FORGE_TEMPLATES.find(t => t.id === id),
  rng(seed) { let a = (seed >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  text(tpl, words) { let k = 0; return tpl.parts.map((p, i) => /^[MCIOG]$/.test(p) ? words[k++].text : i === 0 ? p : p.toLowerCase()).join(' '); },
  root: w => w.text.toLowerCase().replace(/(born|bound|walkers|guards|wardens|ing|ed|ers|es|s)$/, '').slice(0, 5),
  // higher is better; null is refused
  score(tpl, words) {
    const t = ForgeNames.text(tpl, words); if (t.length > ForgeNames.MOST) return null;
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) { const a = ForgeNames.root(words[i]), b = ForgeNames.root(words[j]); if (words[i].text === words[j].text || a.startsWith(b) || b.startsWith(a)) return null; }
    let s = 10 - Math.max(0, t.length - 30) * .25;
    const beat = w => Math.max(1, (w.text.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g) || []).length);
    for (let i = 1; i < words.length; i++) {
      if (words[i].text[0] === words[i - 1].text[0]) s += .9;                 // alliteration
      if (beat(words[i]) + beat(words[i - 1]) > 6) s -= .7;                   // a mouthful
      if (words[i].text.slice(-3) === words[i - 1].text.slice(-3)) s -= .8;    // a jingle
    }
    const all = words.map(w => w.text); for (const [a, b] of FORGE_CLASH) if (all.includes(a) && all.includes(b)) s -= 2;
    if (tpl.slots.join('') === 'CI' && tpl.parts.length === 2) s -= .5; if (tpl.parts[0] === 'The') s += .4; if (tpl.text.includes('M M')) s -= 1;
    return s;
  },
  // a concept that stands directly before another slot must be one that reads well there
  front(tpl, i) { let k = -1; for (let p = 0; p < tpl.parts.length; p++) if (/^[MCIOG]$/.test(tpl.parts[p]) && ++k === i) return tpl.parts[p] === 'C' && /^[MCIOG]$/.test(tpl.parts[p + 1] || ''); return false; },
  holds: (tpl, i, w) => w.roles.includes(tpl.slots[i]) && (w.attr || !ForgeNames.front(tpl, i)),
  // can this template hold the locked words where they are?
  fits: (tpl, lock) => !lock || lock.every((w, i) => !w || ForgeNames.holds(tpl, i, w)),
  // o: families (one per slot), seed, lock [word|null per slot], template (kept arrangement), open (deeds done), count
  suggest(o) {
    const n = o.families.length, lock = o.lock || [], count = o.count || 16, rnd = ForgeNames.rng(o.seed), pick = L => L[Math.floor(rnd() * L.length)];
    let T = o.template ? [ForgeNames.template(o.template)] : ForgeNames.templates(n);
    T = T.filter(t => t && t.slots.length === n && ForgeNames.fits(t, lock));
    if (!T.length) return [];
    const pools = new Map(), pool = (tpl, i) => { const front = ForgeNames.front(tpl, i), k = i + tpl.slots[i] + front; let L = pools.get(k); if (!L) pools.set(k, L = ForgeWords.of(o.families[i], tpl.slots[i], o.open).filter(w => !front || w.attr)); return L; };
    const found = new Map();
    for (let tries = 0; tries < 60 * count; tries++) {
      const tpl = pick(T), words = tpl.slots.map((r, i) => lock[i] || pick(pool(tpl, i))); if (words.some(w => !w)) continue;
      const text = ForgeNames.text(tpl, words); if (found.has(text)) continue;
      const s = ForgeNames.score(tpl, words); if (s === null) continue;
      found.set(text, { text, template: tpl.id, words, score: s + rnd() * 2.5 });
    }
    // the best first, but never a page of one shape or one word
    const out = [], used = {}, shape = {}, L = [...found.values()].sort((a, b) => b.score - a.score), most = o.template ? count : Math.max(2, Math.ceil(count / 6));
    for (let pass = 0; pass < 3 && out.length < count; pass++) for (const c of L) {
      if (out.length >= count) break; if (out.includes(c)) continue;
      const free = c.words.filter((w, i) => !lock[i]);
      if (pass < 2 && ((shape[c.template] || 0) >= most + pass * 2 || free.some(w => (used[w.id] || 0) >= 2 + pass * 2))) continue;
      out.push(c); shape[c.template] = (shape[c.template] || 0) + 1; for (const w of free) used[w.id] = (used[w.id] || 0) + 1;
    }
    return out;
  },
  // a saved name is kept as it was written; the ids say how it was made
  identity: c => ({ display: c.text, templateId: c.template, wordIds: c.words.map(w => w.id), familyIds: c.words.map(w => w.family) })
};
