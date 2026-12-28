'use strict';
// ===== The Fellowship Forge, part one: the symbolic language =====
// Twenty-four families, each with five kinds of word:
//   M modifiers ("Burning ...")   C concepts ("... of Fire")   I identities, plural ("Firebrands")
//   O objects, plural ("Torches") G groups, one company ("... Legion")
// A word is known for good by its id (family_word), never by its place in a list, so words may be added later.
const FORGE_ROLES = ['M', 'C', 'I', 'O', 'G'];
const FORGE_FAMILIES = [
  ['fire', 'FIRE', 'FLAME', 'fierce',
    'Burning Blazing Scorched Molten Fiery Infernal Smoldering Emberbound Flameborn Searing Ashen Kindled Charred',
    'Fire Hellfire Inferno Ash Cinder Flame Pyre Wildfire Embers Brimstone Smoke',
    'Firebrands Ashwalkers Flamekeepers Pyromancers Hellraisers Emberlords Forgemasters Phoenixes Cinderwolves Torchbearers Salamanders Fireborn Kindlers',
    'Torches Braziers Furnaces Forges Beacons Coals Sparks Crucibles Censers',
    'Conflagration Forge Pyrehouse Foundry'],
  ['frost', 'FROST', 'SNOWFLAKE', 'cold',
    'Frozen Frostborn Glacial Icy Wintry Rimed Pale Hoarfrost Snowbound Bitter Crystalline Northern Boreal',
    'Frost Winter Ice Snow Sleet Blizzard Rime Hail Permafrost Chill Yule',
    'Frostguards Winterfolk Icewalkers Snowstalkers Northmen Rimewardens Frostbinders Sleetrunners Glaciers Huskarls Wintercallers Icebreakers Frostlings',
    'Icicles Sleds Furs Spears Shards Hearthstones Snowshoes Lanterns Horns',
    'Vigil Drift Longhouse Watchfire'],
  ['shadow', 'SHADOW', 'CRESCENT', 'secret',
    'Black Dark Silent Hidden Midnight Phantom Veiled Twilight Umbral Nocturnal Murky Dusky Unseen',
    'Shadow Darkness Night Dusk Eclipse Silence Obsidian Gloom Secrets Moonfall Nightfall',
    'Assassins Rogues Stalkers Nightwalkers Thieves Phantoms Wraiths Watchers Lurkers Whisperers Cutpurses Shades Prowlers',
    'Daggers Masks Cloaks Veils Mirrors Hoods Keys Moons Shrouds',
    'Cabal Syndicate Hand Conclave'],
  ['death', 'DEATH', 'SKULL', 'grim',
    'Undying Deathless Grave Mortal Ghastly Funereal Cadaverous Skeletal Sepulchral Withered Morbid Buried Immortal',
    'Death Bone Doom Decay Graves Ruin Mourning Perdition Ossuaries Rot Requiem',
    'Reapers Gravediggers Undertakers Mourners Ghouls Lichborn Boneguards Executioners Deathwatchers Revenants Skeletons Cryptkeepers Pallbearers',
    'Skulls Bones Scythes Coffins Tombs Urns Headstones Hourglasses Shovels',
    'Crypt Wake Charnel Cortege'],
  ['divinity', 'DIVINITY', 'SUN', 'holy',
    'Holy Sacred Blessed Divine Hallowed Radiant Anointed Sainted Consecrated Seraphic Pious Luminous Sanctified',
    'Light Grace Faith Heaven Dawn Mercy Miracles Glory Salvation Sunfire Devotion',
    'Paladins Clerics Templars Pilgrims Saints Seraphs Inquisitors Confessors Lightbringers Dawnguards Apostles Friars Zealots',
    'Halos Chalices Censers Bells Candles Scriptures Altars Icons Relics',
    'Order Chapel Choir Ministry'],
  ['royalty', 'ROYALTY', 'CROWN', 'noble',
    'Royal Golden Noble Imperial Majestic Sovereign Crowned Regal Exalted Princely Lordly Gilded Courtly',
    'Kingdom Thrones Empire Crown Dominion Dynasty Majesty Legacy Splendour Reign Royalty',
    'Kings Queens Lords Knights Nobles Monarchs Barons Regents Princes Sovereigns Dukes Heralds Courtiers',
    'Crowns Scepters Seals Banners Jewels Standards Crests Signets Orbs',
    'Court Dynasty Regency House'],
  ['war', 'WAR', 'SWORDS', 'fierce',
    'Iron Steel Armored Embattled Victorious Martial Ruthless Veteran Bannered Armed Relentless Warlike Stalwart',
    'War Battle Conquest Valor Siege Combat Triumph Slaughter Strife Victory Iron',
    'Warriors Soldiers Warlords Gladiators Berserkers Lancers Mercenaries Raiders Vanguards Conquerors Spearmen Archers Sellswords',
    'Swords Shields Axes Spears Bows Helms Hammers Lances Drums',
    'Legion Brigade Regiment Vanguard'],
  ['chaos', 'CHAOS', 'JESTER', 'wild',
    'Wild Wicked Reckless Twisted Savage Unholy Unruly Crazed Riotous Rabid Lawless Turbulent Rowdy',
    'Mayhem Chaos Havoc Anarchy Discord Destruction Pandemonium Trouble Bedlam Upheaval Mischief',
    'Renegades Scoundrels Marauders Outlaws Rebels Tricksters Misfits Ruffians Brigands Troublemakers Hooligans Vandals Rascals',
    'Dice Cards Chains Bombs Talismans Fuses Crowbars Barrels Matches',
    'Rabble Mob Riot Ruckus'],
  ['storm', 'STORM', 'BOLT', 'fierce',
    'Stormborn Thundering Tempestuous Charged Howling Raging Swift Windswept Galvanic Roaring Electric Squalling Ceaseless',
    'Storm Lightning Thunder Tempest Gale Winds Squalls Rain Skyfire Cyclones Monsoon',
    'Stormcallers Thunderers Skyriders Windrunners Tempests Stormguards Boltslingers Galebreakers Stormbringers Cloudwalkers Weathermen Harbingers Hurricanes',
    'Bolts Anvils Spires Kites Vanes Sails Javelins Horns Weathercocks',
    'Squall Front Deluge Thunderhead'],
  ['nature', 'NATURE', 'TREE', 'calm',
    'Verdant Mossy Elderwood Thorned Green Rooted Leafy Blooming Overgrown Sylvan Primal Autumn Briar',
    'Thorns Oak Willow Moss Roots Seasons Harvest Bramble Spring Forests Wilds',
    'Druids Rangers Wardens Foresters Gardeners Woodfolk Huntsmen Greencloaks Treesingers Herbalists Poachers Beekeepers Shepherds',
    'Acorns Branches Staffs Seeds Antlers Sickles Mushrooms Vines Blossoms',
    'Grove Thicket Orchard Glade'],
  ['ocean', 'OCEAN', 'ANCHOR', 'bold',
    'Drowned Deepwater Salt Tidal Briny Abyssal Coral Seaborn Sunken Marine Stormtossed Azure Nautical',
    'Sea Tides Abyss Depths Brine Foam Reefs Waves Harbors Maelstrom Deep',
    'Corsairs Sailors Buccaneers Mariners Privateers Harpooners Deckhands Tidecallers Krakens Smugglers Admirals Castaways Leviathans',
    'Anchors Harpoons Compasses Cutlasses Cannons Pearls Oars Nets Lanterns',
    'Fleet Armada Crew Flotilla'],
  ['earth', 'EARTH', 'MOUNTAIN', 'steady',
    'Stone Granite Flint Mountain Rugged Craggy Basalt Deeprock Clay Unyielding Quarried Subterranean Adamant',
    'Stone Mountains Earth Granite Marble Caverns Peaks Crags Bedrock Gravel Depths',
    'Miners Masons Stonewardens Dwellers Quarrymen Highlanders Sculptors Delvers Golems Tunnelers Smiths Hillfolk Cragsmen',
    'Pickaxes Hammers Anvils Pillars Boulders Gems Chisels Lodestones Gates',
    'Hold Bastion Quarry Clan'],
  ['beasts', 'BEASTS', 'CLAW', 'wild',
    'Feral Fanged Horned Clawed Snarling Prowling Beastly Untamed Shaggy Ravenous Tawny Winged Scaled',
    'Fang Claw Tooth Talon Fur Instinct Hunger Howls Feathers Hide Scales',
    'Wolves Ravens Dragons Bears Lions Boars Stags Hounds Serpents Badgers Wyverns Falcons Otters',
    'Antlers Horns Tusks Collars Pelts Snares Whistles Nests Eggs',
    'Pack Pride Flock Menagerie'],
  ['mysticism', 'MYSTICISM', 'CRYSTAL', 'arcane',
    'Mystic Arcane Astral Ethereal Enchanted Occult Runic Spellbound Charmed Otherworldly Cryptic Glimmering Eldritch',
    'Sorcery Magic Mysteries Enchantment Alchemy Spells Visions Omens Wonder Divination Aether',
    'Wizards Sorcerers Magicians Seers Mystics Alchemists Warlocks Enchanters Oracles Conjurers Sages Witches Diviners',
    'Wands Orbs Grimoires Crystals Potions Amulets Scrolls Cauldrons Sigils',
    'Coven Circle Academy Lodge'],
  ['ancient', 'ANCIENT', 'RUNE', 'old',
    'Ancient Forgotten Eternal Elder Primeval Timeless Ageless Antique Fabled Lost Weathered Hoary Bygone',
    'Ages Antiquity Lore Ruins Yore Time Epochs Memory Myth Dust Legend',
    'Keepers Scribes Archivists Ancients Historians Curators Loremasters Excavators Forefathers Titans Chroniclers Antiquarians Remnants',
    'Tablets Runes Relics Ruins Obelisks Tomes Maps Sundials Idols',
    'Archive Elders Dynasty Vault'],
  ['honor', 'HONOR', 'SHIELD', 'noble',
    'Valiant Brave Gallant Honest Loyal Steadfast Worthy Righteous Chivalrous Dauntless Upright Resolute Proud',
    'Honor Courage Virtue Justice Truth Duty Valour Integrity Oaths Merit Promises',
    'Guardians Defenders Protectors Champions Sentinels Squires Avengers Paragons Warders Heroes Sworn Vindicators Stewards',
    'Shields Oaths Banners Gauntlets Medals Pennants Vows Laurels Bulwarks',
    'Guard Watch Fellowship Bulwark'],
  ['fortune', 'FORTUNE', 'CHALICE', 'bright',
    'Lucky Gleaming Lavish Silver Opulent Jeweled Glittering Prosperous Coined Shining Wealthy Costly Fortunate',
    'Treasure Fortune Gold Wealth Riches Plenty Chance Luck Bounty Profit Coin',
    'Merchants Treasurers Gamblers Looters Goldseekers Bankers Traders Hoarders Jewelers Collectors Moneylenders Prospectors Spendthrifts',
    'Coins Chalices Chests Purses Ledgers Scales Rubies Sovereigns Trinkets',
    'Guild Company Exchange Syndicate'],
  ['madness', 'MADNESS', 'SPIRAL', 'odd',
    'Mad Insane Raving Giddy Peculiar Daft Unhinged Frantic Manic Batty Bewildered Cackling Addled',
    'Madness Insanity Folly Delirium Frenzy Lunacy Nonsense Babble Nightmares Whimsy Hysteria',
    'Jesters Lunatics Madmen Fools Oddballs Dreamers Babblers Ravers Mummers Buffoons Eccentrics Sleepwalkers Clowns',
    'Puppets Bells Riddles Kettles Turnips Spoons Buckets Trumpets Socks',
    'Carnival Circus Asylum Parade'],
  ['vengeance', 'VENGEANCE', 'BROKENBLADE', 'grim',
    'Vengeful Wrathful Unforgiving Scorned Grim Merciless Spiteful Aggrieved Furious Remorseless Implacable Scarred Seething',
    'Vengeance Wrath Fury Retribution Revenge Spite Reckoning Malice Grudges Rancor Payback',
    'Hunters Nemeses Punishers Furies Headsmen Exiles Stalwarts Retaliators Grudgebearers Hangmen Judges Bailiffs Accusers',
    'Blades Nooses Verdicts Debts Arrows Thorns Manacles Warrants Gibbets',
    'Reckoning Tribunal Vendetta Posse'],
  ['blood', 'BLOOD', 'DROP', 'fierce',
    'Crimson Scarlet Sanguine Bloodbound Gory Ruby Carmine Vermilion Bloodied Redhanded Visceral Fervent Deepred',
    'Blood Sacrifice Veins Hearts Wounds Survival Carnage Kinship Sinew Marrow Gore',
    'Bloodsworn Butchers Leeches Fangbearers Survivors Redcaps Martyrs Duelists Barbarians Bleeders Cutthroats Savages Bloodhounds',
    'Fangs Goblets Lancets Cleavers Vials Drops Thorns Knives Hearts',
    'Bloodline Pact Covenant Brood'],
  ['celestial', 'CELESTIAL', 'STAR', 'bright',
    'Starry Celestial Cosmic Lunar Solar Heavenly Stellar Meteoric Zodiac Silverlit Skyborn Twinkling Auroral',
    'Stars Cosmos Moonlight Comets Constellations Skies Starfire Meteors Infinity Aurora Heavens',
    'Stargazers Astronomers Moonriders Starchildren Skywatchers Astrologers Cometchasers Sunbearers Voyagers Starwardens Mooncallers Starlings Navigators',
    'Stars Astrolabes Telescopes Comets Charts Lenses Prisms Lamps Halos',
    'Constellation Observatory Zenith Galaxy'],
  ['void', 'VOID', 'ECLIPSE', 'grim',
    'Hollow Empty Endless Voidborn Formless Nameless Starless Bottomless Blank Vacant Silent Faceless Unmade',
    'Oblivion Void Nothingness Emptiness Nowhere Absence Entropy Chasms Echoes Limbo Stillness',
    'Voidwalkers Nobodies Unwritten Drifters Devourers Outsiders Nullifiers Erasers Specters Echoes Strangers Hermits Nomads',
    'Portals Rifts Husks Shells Voids Mirrors Gateways Cages Doors',
    'Abyss Hush Expanse Nothing'],
  ['brotherhood', 'BROTHERHOOD', 'LINKED', 'warm',
    'United Sworn Kindred Faithful Trusty Merry Jolly Allied Bonded Wandering Humble Old Unbroken',
    'Fellowship Unity Kinship Trust Friendship Loyalty Hearth Company Bonds Comrades Home',
    'Sons Daughters Brothers Sisters Comrades Companions Kinsmen Friends Fellows Cousins Mates Partners Allies',
    'Tankards Lanterns Hearths Tables Knots Cups Flags Torches Boots',
    'Brotherhood Sisterhood Union Band'],
  ['adventure', 'ADVENTURE', 'COMPASS', 'bold',
    'Roving Daring Intrepid Restless Fearless Roaming Far Curious Trailworn Footsore Bold Errant Uncharted',
    'Journeys Quests Horizons Discovery Freedom Roads Frontiers Wonders Danger Peril Distance',
    'Wanderers Seekers Explorers Pathfinders Vagabonds Adventurers Wayfarers Trailblazers Scouts Rovers Spelunkers Cartographers Tourists',
    'Compasses Maps Backpacks Ropes Lanterns Boots Keys Spyglasses Signposts',
    'Expedition Caravan Trek Society']
];
// concepts that can stand in front of another word ("Hellfire Legion"). The rest only follow "of"
const FORGE_ATTR = new Set(('Fire Hellfire Inferno Ash Cinder Flame Pyre Wildfire Brimstone Smoke Frost Winter Ice Snow Sleet Blizzard Rime Hail Shadow Night Dusk Eclipse Obsidian Gloom Moonfall Nightfall ' +
  'Death Bone Doom Ruin Ossuaries Light Grace Faith Heaven Dawn Sunfire Glory Crown War Battle Siege Valor Iron Triumph Mayhem Chaos Havoc Discord Bedlam Mischief Storm Lightning Thunder Tempest Gale Rain Skyfire Monsoon ' +
  'Oak Willow Moss Bramble Harvest Spring Forests Sea Brine Foam Reefs Maelstrom Deep Stone Mountain Earth Granite Marble Bedrock Gravel Fang Claw Tooth Talon Fur Sorcery Magic Spells Aether Lore Myth Dust Legend ' +
  'Honor Justice Truth Oaths Treasure Fortune Gold Bounty Coin Madness Folly Frenzy Lunacy Nightmares Vengeance Wrath Fury Spite Reckoning Malice Blood Carnage Marrow Gore Starfire Moonlight Comets Meteors Aurora Star ' +
  'Void Oblivion Entropy Limbo Hearth Freedom Discovery Danger Peril').split(' '));
// words that must be earned: family, role, word, the deed that opens it (forge-prestige.js)
const FORGE_PRIZES = [['honor', 'I', 'Champions', 'first'], ['brotherhood', 'M', 'Unbroken', 'ten'], ['war', 'I', 'Conquerors', 'bosses'], ['death', 'M', 'Immortal', 'deathless'], ['ancient', 'M', 'Eternal', 'fifty']];

const ForgeWords = (() => {
  const families = FORGE_FAMILIES.map(([id, name, emblem, tone, ...lists]) => ({ id, name, emblem, tone, words: [] }));
  const byId = new Map(), byText = new Map();
  FORGE_FAMILIES.forEach(([id, , , tone, ...lists], f) => lists.forEach((list, r) => {
    for (const text of list.split(' ')) {
      const key = id + '_' + text.toLowerCase(); let w = byId.get(key);
      if (!w) { w = { id: key, text, family: id, families: [id], roles: [], number: r === 2 || r === 3 ? 'plural' : r === 1 ? 'mass' : 'singular', tone: [tone], rarity: 'standard', weight: 1, unlock: null }; byId.set(key, w); families[f].words.push(w); }
      if (!w.roles.includes(FORGE_ROLES[r])) w.roles.push(FORGE_ROLES[r]);
      const same = byText.get(text) || byText.set(text, []).get(text); if (!same.includes(w)) same.push(w);
    }
  }));
  for (const same of byText.values()) if (same.length > 1) { const all = same.map(w => w.family); for (const w of same) w.families = all.slice(); }
  for (const [fam, role, text, deed] of FORGE_PRIZES) { const w = byId.get(fam + '_' + text.toLowerCase()); if (w) { w.unlock = deed; w.rarity = 'prestige'; } }
  for (const w of byId.values()) w.attr = FORGE_ATTR.has(w.text);
  return {
    families, byId,
    family: id => families.find(f => f.id === id),
    word: id => byId.get(id),
    // the words of a family that can stand in a role, and are open to this Fellowship
    of(fam, role, open) { return ForgeWords.family(fam).words.filter(w => w.roles.includes(role) && (!w.unlock || open && open.includes(w.unlock))); }
  };
})();
