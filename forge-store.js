'use strict';
// ===== The Fellowship's identity in the save: p.fw.identity. It travels with the warrior, to the cloud too =====
// The name is kept as written beside the ids it was made from, so a later change to the word bank never alters it.
const IDENTITY = 1;
const ForgeStore = {
  uid: () => 'f' + Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36),
  plain: text => ({ display: text, templateId: '', wordIds: [], familyIds: [] }),
  blank: (name, heraldry, foundedAt) => ({ identityVersion: IDENTITY, fellowshipId: ForgeStore.uid(), name, heraldry, foundedAt, unlocks: { words: [], emblems: [], borders: [], crests: [], banners: [] }, records: {} }),
  // a save of any age, made whole. Nothing that is there is thrown away
  check(F) {
    const id = F && F.identity; if (!id) return null;
    if (!id.identityVersion) id.identityVersion = IDENTITY; if (!id.fellowshipId) id.fellowshipId = ForgeStore.uid();
    const n = id.name; if (!n || typeof n.display !== 'string' || !n.display) id.name = ForgeStore.plain(String(F.name || 'THE FELLOWSHIP'));
    else { if (!Array.isArray(n.wordIds)) n.wordIds = []; if (!Array.isArray(n.familyIds)) n.familyIds = []; }
    id.name.display = String(id.name.display).slice(0, 60);
    id.heraldry = Heraldry.clean(id.heraldry); if (!id.unlocks) id.unlocks = { words: [], emblems: [], borders: [], crests: [], banners: [] }; if (!id.records) id.records = {};
    if (id.foundedAt === undefined) id.foundedAt = null;
    return id;
  },
  // the Forge is finished with: S.cur the name, S.her the arms
  found(p, S) {
    const F = p.fw, was = ForgeStore.check(F), made = S.cur.kept && was ? was.name : S.cur.words.length ? ForgeNames.identity(S.cur) : ForgeStore.plain(S.cur.text), her = Heraldry.clean(FellowForge.arms());
    F.identity = was ? Object.assign(was, { name: made, heraldry: her }) : ForgeStore.blank(made, her, S.mode === 'found' ? new Date().toISOString() : null);   // an older campaign's founding day is not known, and is not invented
    F.name = made.display; F.hue = S.hue; F.forgeOffered = true; SaveManager.save();
  },
  // somewhere to keep the records of a campaign that has not been through the Forge
  hold(F) { if (!F || !F.name) return null; F.identity = ForgeStore.blank(ForgeStore.plain(F.name), Heraldry.suggest(['brotherhood', 'honor'], F.name), null); return F.identity; },
  // an older campaign that keeps its name is still given arms
  keep(p) {
    const F = p.fw; if (!ForgeStore.check(F)) F.identity = ForgeStore.blank(ForgeStore.plain(F.name), Heraldry.suggest(['brotherhood', 'honor'], F.name), null);
    F.forgeOffered = true; SaveManager.save();
  },
  // the arms to show for a campaign, whether or not it has been through the Forge
  arms(F) { const id = ForgeStore.check(F); return id ? id.heraldry : Heraldry.suggest(['brotherhood', 'honor'], F.name || ''); },
  // once for each older campaign
  offer(p, slot) {
    if (p.fw.forgeOffered || (p.fw.identity && p.fw.identity.name.templateId)) { ForgeStore.check(p.fw); return false; }
    FellowForge.open({ p, mode: 'upgrade', done: () => openKeep(slot) }); return true;
  }
};
