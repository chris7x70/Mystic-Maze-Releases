'use strict';
// ===== Online Quest: what the game and the server must agree on. No drawing, no network. =====
const QUEST_NET = { proto: 'q3', seats: 3, reserve: 30, away: 90, protect: 2, foes: 18, pack: 8 };
const questBuild = lanVer => QUEST_NET.proto + '-' + lanVer;   // both ends must run the same rules
Object.defineProperty(OBJ, 'online', { value: { family: 'adventure', name: 'HAUNTED CRYPT', tip: 'BREAK THE INVASION' }, enumerable: false });
// the short crypt that is played online. Not offered offline, so it is kept out of the list of contracts
Object.defineProperty(CONTRACTS, 'gate', { value: { name: 'THE SEALED THRONE', desc: 'PASS THE GATEKEEPER AND FACE THE REAPER', tip: 'THE OWNER OPENS THE LAST GATE AT THE ALTAR', done: 'THE LAST GATE STANDS OPEN' }, enumerable: false });
Object.defineProperty(CONTRACTS, 'bell', { value: { name: 'THE BELL OF ASH', desc: 'SILENCE THE BELL THAT WAKES THE DEAD', tip: 'THE OWNER OPENS THE LAST GATE AT THE ALTAR', done: 'THE LAST GATE STANDS OPEN' }, enumerable: false });
// everyone plays online with the same standard warrior: level 5, no equipment. Nobody's own campaign is read for it
const questHero = party => {
  const p = { cls: party[0].cls, cos: party[0].cos, level: 5, xp: 0, sp: 0, gold: 0, stats: { kills: 0 } }, roster = {}; for (let i = 0; i < 16; i++) roster[i] = Object.assign(Fellow.member(), { level: 5 });
  p.fw = { name: '', comps: [party[1].cls, party[2].cls], roster, recruited: [], exp: 1, advs: 0, run: null, bank: 0, inv: [], hall: [], total: { score: 0, kills: 0, best: 0, done: 0, legend: 0 } }; return p;
};
const questRun = (seed, contract, diff) => ({ seed, contract: contract || 'bell', diff: diff === undefined ? 1 : diff, name: AdvGen.names(seed), at: 0, done: [], keys: [], shards: 0, seen: '', time: 0, gold: 0, items: 0, xp: 0, kills: 0, falls: 0, captive: -1 });
