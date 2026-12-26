'use strict';
// ===== Quest for two on one screen: a friend with a controller takes the place of a companion =====
// It is the host's own expedition, saved in the host's own slot. The friend may join, leave and come back at any time;
// while nobody holds the controller the companion thinks for itself, as it always did. The third warrior stays with the CPU.
const Coop = {
  peer: null, want: 0,
  host() { lanHost(true); LAN.quest = true; Coop.peer = null; Coop.want = 0; Phone.open(() => { U.qBack = 'arcade'; U.screen = 'quest'; }, () => { lanLeave(); U.screen = 'arcade'; }); },
  join(p, m) {   // a device says hello
    const no = why => lanTo(p.id, { t: 'no', why });
    if (!p.pad) return no('THIS IS A QUEST: CHOOSE USE AS CONTROLLER');
    if (Coop.peer && Coop.peer !== p) { if (Coop.peer.token !== p.token) return no('A FRIEND IS ALREADY IN THIS QUEST'); Coop.release(); Coop.peer.slot = -1; }   // the same device coming back
    const s = LAN.slots[1]; p.slot = 1; Object.assign(s, { kind: 'human', pad: true, ready: true, peer: p.id, token: p.token, cls: clamp(m.cls | 0, 0, 15), cos: 0 });
    Coop.peer = p; if (LAN.G) { Coop.seat(); lanSendStart(p.id); } lanSendLobby(); sfx('ok');
  },
  gone(p) { if (p !== Coop.peer) return; Coop.release(); Coop.peer = null; Object.assign(LAN.slots[1], newSlot(1)); if (LAN.G) announce('YOUR FRIEND LEFT - THE COMPANION FIGHTS ON', 2.5); },
  friend: () => LAN.quest && G && G.stage ? G.players.find(q => q.friend) : null,
  release() { const q = Coop.friend(); if (q) { q.friend = false; q.net = null; q.ai = true; q.plan = null; q.aiPath = null; q.aiT = 0; q.holdT = 0; q.holdX = tx(q); q.holdY = ty(q); } if (G) G.split = null; },
  free: () => G.players.filter(q => q.team === 0 && q.ai && q.alive && !q.escaped && q.id !== G.me),
  seat() {   // hand the friend a living companion
    const q = Coop.free()[0]; if (!q || !Coop.peer) return false; Coop.release();
    q.friend = true; q.net = Coop.peer; q.ai = false; q.plan = null; q.aiPath = null; Coop.peer.q.length = 0; Coop.peer.last = null; Coop.peer.sw = Coop.peer.it = undefined; Coop.peer.at = q.id;
    floatText(q.x, q.y - 20, 'PLAYER 2', 2); return true;
  },
  tick() {
    const s = U.screen;
    if (s === 'title' || s === 'arcade' || s === 'play') { if (Coop.friend()) Coop.release(); lanLeave(); return; }
    const on = G && G.stage && !G.adv && /^(versus|game|pause|results|settings)$/.test(s) && !(G.over && s === 'settings');
    if (!on) { if (LAN.G) { LAN.G = null; lanSendLobby(); } return; }
    if (LAN.G !== G) { LAN.G = G; if (Coop.peer) { Coop.seat(); if (G.split === undefined || !G.split) U.zoom = Math.max(1, U.zoom); lanSendStart(Coop.peer.id); lanSendLobby(); } }
    if (!Coop.peer) { Coop.want = 0; return; }
    const q = Coop.friend();
    if (!G.over && (!q || Coop.want || !q.alive && !q.escaped)) Coop.seat();   // a fallen friend goes on with a warrior who still stands, if there is one
    Coop.want = 0; const f = Coop.friend(); G.split = f && LAN.split ? [G.me, f.id] : null;
  },
  sign() {   // on the pages between the stages
    const t = Coop.peer ? 'CO-OP: YOUR FRIEND IS READY' : LAN.opened ? 'CO-OP: ON THE OTHER DEVICE, LOCAL ARCADE > USE AS CONTROLLER' : LAN.status || 'CO-OP: STARTING', w = textW(t, 1) + 20, pal = WORLDS[U.world].pal;
    rectF(pal[2], (VW - w) / 2 - 1, VH - 15, w + 2, 15); rectF(pal[0], (VW - w) / 2, VH - 14, w, 14); T2(t, VW / 2, VH - 10, 2, 1, pal, 'c');
  }
};
{
  const update = updateUI; updateUI = dt => { update(dt); if (LAN.quest && LAN.role === 'host') Coop.tick(); };
  const draw = render; render = () => { draw(); if (LAN.quest && LAN.role === 'host' && /^(quest|qsheet|keep|hq|camp)$/.test(U.screen)) Coop.sign(); };
  const control = lanControl; lanControl = p => { const c = control(p); if (p.friend && c.swap) { Coop.want = 1; c.swap = 0; } return c; };
}
