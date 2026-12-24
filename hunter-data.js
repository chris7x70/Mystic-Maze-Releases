'use strict';
// ===== The 102 Mystic Monsters: six for every world, in the order lesser, lesser, lesser, greater, exceptional, legendary =====
// Each line: name | native monster it is drawn and built from | temperament | value of a perfect specimen | emblem | lore.
// The number of a species (world * 6 + place) is what saves and other devices know it by: never reorder a line, only change its words.
const HUNTLINES = [
  // Infernal Dungeon
  ['EMBER BAT|bat|timid|420|ember|IT NESTS IN DYING COALS AND CARRIES SPARKS TO ITS YOUNG.', 'CINDER GREMLIN|gremlin|curious|480|flame|IT COLLECTS WARM THINGS AND HAS NEVER BEEN BURNED.', 'ASHEN SKELETON|skeleton|defensive|560|bone|A GUARD WHO FORGOT THE WAR BUT NOT THE POST.', 'BRIMSTONE IMP|imp|trickster|860|flame|IT LEAVES A LAUGH WHERE IT STOOD A MOMENT AGO.', 'MAGMA MINOTAUR|minotaur|territorial|1340|ember|IT WALKS ONE STRETCH OF HALL AND CALLS IT A KINGDOM.', 'HELLFANG|wolf|proud|1880|flame|THE FIRST HOUND OF THE PIT. IT BOWS TO NO MASTER.'],
  // Crystal Caverns
  ['MYSTIC ICE BAT|bat|timid|400|shard|ITS WINGS CHIME WHEN IT TURNS.', 'AZURE WOLF|wolf|curious|540|wind|IT FOLLOWS LANTERNS, AND SOMETIMES THE HAND THAT HOLDS THEM.', 'MYSTIC FROZEN SKELETON|skeleton|defensive|600|bone|THE ICE KEPT EVERYTHING BUT ITS NAME.', 'FROST WRAITH|ghost|trickster|900|ghost|BREATH ON A COLD PANE, GONE WHEN YOU LOOK TWICE.', 'GLACIAL GOLEM|golem|territorial|1400|rock|IT MOVES A HAND A YEAR, UNLESS YOU STAND ON ITS LEDGE.', 'DIAMOND YETI|yeti|defensive|1820|shard|A HEART OF CLEAR STONE UNDER A WINTER COAT.'],
  // Haunted Forest
  ['MOTH SPIDER|spider|timid|430|web|IT SPINS BY MOONLIGHT AND HIDES BY DAY.', 'MYSTIC WOLF|wolf|curious|560|leaf|IT KNOWS EVERY PATH AND WILL SHOW YOU THE WRONG ONE.', 'WHISPER GHOST|ghost|trickster|590|ghost|IT REPEATS THE LAST THING YOU SAID.', 'MOSSBACK TROLL|troll|territorial|940|leaf|BIRDS NEST ON IT. IT HAS NOT NOTICED.', 'THORN SERPENT|snake|defensive|1280|root|IT COILS INTO A BRIAR AND WAITS.', 'PHANTOM STAG|wolf|proud|1950|leaf|WHERE IT STEPS, OLD TREES REMEMBER SPRING.'],
  // Haunted Crypt
  ['BONE BAT|bat|timid|410|bone|IT RATTLES WHEN IT IS NERVOUS. IT IS ALWAYS NERVOUS.', 'GRAVE LANTERN|ghost|curious|530|ember|IT LIGHTS THE WAY FOR THOSE WHO ARE NOT LOST YET.', 'HOLLOW KNIGHT|skeleton|defensive|610|sword|THE ARMOR IS EMPTY. THE OATH IS NOT.', 'WEEPING SHADE|ghost|timid|820|drop|IT IS SAID THAT ITS TEARS ARE WARM.', 'CATACOMB KEEPER|zombie|territorial|1250|bars|IT COUNTS THE TOMBS EVERY NIGHT AND MAKES SURE.', 'SILVER WRAITH|reaper|trickster|2020|ghost|IT WAS SENT FOR A KING AND NEVER WENT BACK.'],
  // Pirate's Cove
  ['BILGE RAT|rat|timid|400|wave|IT LEAVES THE SHIP LAST AND SWIMS HOME.', 'TIDE GREMLIN|gremlin|curious|500|coin|IT TRADES BUTTONS FOR SILVER AND FEELS CLEVER.', 'REEF SNAKE|snake|trickster|570|bubble|ONE BEND IN THE WATER, THEN NONE.', 'DROWNED CORSAIR|zombie|proud|880|sword|IT STILL SALUTES WHEN A SHIP GOES DOWN.', 'STORM SERPENT|serpent|territorial|1360|wind|SAILORS SET THEIR COURSE AROUND ITS TEMPER.', 'GOLDEN CRAB|scorpion|defensive|1790|coin|IT WEARS A FORTUNE AND CANNOT SPEND IT.'],
  // Pharaoh's Tomb
  ['SAND ASP|snake|timid|440|sand|IT WRITES ITS NAME ON THE DUNES EVERY MORNING.', 'JACKAL SHADE|wolf|curious|570|ankh|IT WAITS AT DOORS TO SEE WHO COMES OUT.', 'PAINTED MUMMY|mummy|defensive|600|ankh|THE PICTURES ON ITS WRAPPINGS CHANGE AT DUSK.', 'DESERT WRAITH|ghost|trickster|910|sand|HEAT ABOVE THE SAND, UNTIL IT LOOKS BACK.', 'ONYX GOLEM|golem|territorial|1420|rock|CARVED TO GUARD A DOOR THAT NO LONGER EXISTS.', 'SACRED SCARAB|scorpion|proud|1920|ray|IT ROLLED THE FIRST SUN OVER THE EDGE OF THE WORLD.'],
  // Goblin Mines
  ['LAMP RAT|rat|timid|400|ember|MINERS FEED IT. IT KNOWS THE WAY OUT.', 'COPPER GOBLIN|goblin|curious|520|gear|IT TAKES THINGS APART TO MEET THE PIECES.', 'GEM SPIDER|spider|defensive|580|shard|ITS WEB HOLDS WHAT THE PICKS MISSED.', 'BLAST GREMLIN|gremlin|trickster|870|ember|SHORT FUSE. SHORTER MEMORY.', 'ORE MINOTAUR|minotaur|proud|1300|rock|EVERY TUNNEL ENDS WHERE IT TURNED AROUND.', 'IRONBACK TROLL|troll|territorial|1760|gear|THE MOUNTAIN GREW A HIDE AND WENT FOR A WALK.'],
  // Dragon's Keep
  ['SCALE BLOB|blob|timid|420|bubble|IT WEARS SHED SCALES AND FEELS VERY FIERCE.', 'HEARTH WOLF|wolf|curious|550|flame|IT SLEEPS WHERE THE FLOOR IS WARMEST.', 'CHARRED SENTRY|skeleton|defensive|600|spike|IT STOOD ITS GROUND ONCE. LOOK HOW THAT WENT.', 'FIRE SPIRIT|imp|trickster|950|flame|A FLAME THAT LEARNED TO GO WHERE IT LIKES.', 'BASALT GOLEM|golem|territorial|1450|rock|LAVA THAT CHANGED ITS MIND.', 'CRIMSON DRAKE|dragon|proud|2080|wing|LAST OF A CLUTCH THAT KINGS WENT TO WAR FOR.'],
  // The Poison Marsh
  ['DEW BLOB|blob|timid|400|drop|IT IS MOSTLY MORNING.', 'REED SNAKE|snake|curious|490|leaf|IT PRETENDS TO BE A STICK. YOU ARE SUPPOSED TO PLAY ALONG.', 'BOG ZOMBIE|zombie|defensive|560|bubble|MUSHROOMS GROW ON ITS SHOULDERS AND IT WATERS THEM.', 'MIRE SPIDER|spider|trickster|840|web|ITS WEB LIES FLAT ON THE WATER.', 'VENOM SCORPION|scorpion|territorial|1260|spike|IT DRAWS ITS BORDER WITH ONE CLAW.', 'EMERALD SERPENT|serpent|curious|1850|leaf|IT ANSWERS ONE QUESTION FOR ANYONE WHO CATCHES IT.'],
  // Vampire's Castle
  ['VELVET BAT|bat|timid|450|bat|IT SLEEPS IN THE CURTAINS OF THE EAST WING.', 'PORTRAIT GHOST|ghost|curious|560|bars|THE FRAME IN THE LONG HALL IS EMPTY.', 'BUTLER OF BONES|skeleton|defensive|610|bone|DINNER WAS AT EIGHT, FOUR HUNDRED YEARS AGO.', 'CRIMSON DUELIST|vampire|proud|1020|sword|IT WILL ALWAYS LET YOU DRAW FIRST.', 'GARDEN GARGOYLE|gargoyle|territorial|1380|rock|THE ROSES ARE ITS OWN. IT COUNTS THEM.', 'BLOODWING|bat|trickster|1980|drop|THE COUNT KEEPS A PERCH FOR IT AND A WINDOW OPEN.'],
  // The Sunken Kingdom
  ['BUBBLE BLOB|blob|timid|410|bubble|IT RISES WHEN IT IS HAPPY AND HAS TO BE FETCHED DOWN.', 'LANTERN EEL|snake|curious|520|ray|IT SWIMS TOWARD VOICES.', 'CORAL ZOMBIE|zombie|defensive|590|root|A REEF THAT USED TO HAVE A NAME.', 'FOAM SPIRIT|ghost|trickster|830|wave|LAST SEEN ON THE CREST OF THE WAVE BEFORE THIS ONE.', 'ABYSS SERPENT|serpent|territorial|1430|wave|WHERE THE STAIRS GO DARK, IT BEGINS.', 'PEARL SERPENT|serpent|timid|1880|drop|IT HAS CARRIED THE SAME PEARL SINCE THE CITY SANK.'],
  // The Wizard's Tower
  ['INK BLOB|blob|curious|430|rune|IT READS BY ROLLING OVER THE PAGE.', 'SPELL GREMLIN|gremlin|trickster|580|rune|IT IS WHY THE SECOND WORD NEVER WORKS.', 'PAPER BAT|bat|timid|450|wind|SOMEBODY FOLDED IT AND SAID A WORD THEY SHOULD NOT HAVE.', 'QUILL PHANTOM|ghost|defensive|900|rune|IT IS STILL CORRECTING THE FIRST DRAFT.', 'MIRROR MAGE|warlock|trickster|1500|warp|IT CAST A REFLECTION AND THE REFLECTION STAYED.', 'ARCANE FAMILIAR|imp|curious|1820|ray|IT CHOSE ITS LAST NINE MASTERS AND OUTLIVED THEM.'],
  // The Iron Citadel
  ['RIVET RAT|rat|timid|400|gear|IT KEEPS A COLLECTION OF VERY SMALL BOLTS.', 'BRASS GOBLIN|goblin|curious|530|gear|IT SALUTES EVERY STATUE, JUST IN CASE.', 'IRON SENTINEL|skeleton|defensive|620|bars|RELIEVED OF DUTY LONG AGO. NOBODY TOLD IT.', 'STEEL WOLF|wolf|proud|980|sword|IT RAN WITH THE CAVALRY AND NEVER LEARNED TO WALK.', 'SIEGE MINOTAUR|minotaur|territorial|1320|spike|THE GATE BROKE FIRST.', 'ADAMANT GOLEM|golem|defensive|1950|sword|THE SMITHS MADE ONE AND BROKE THE MOLD ON IT.'],
  // The Spider's Nest
  ['SILK RAT|rat|timid|420|web|THE SPIDERS LET IT PASS. IT HAS AN AGREEMENT.', 'DUST SNAKE|snake|curious|500|sand|IT LEAVES ITS SKIN AT THE DOOR.', 'AMBER SCORPION|scorpion|defensive|600|spike|SOMETHING SMALL AND OLD SLEEPS IN ITS SHELL.', 'WEAVER SPIDER|spider|trickster|920|web|IT TIES A KNOT IN THE AIR AND IS GONE.', 'QUEENS GUARD|spider|territorial|1240|sword|EIGHT LEGS, ONE ORDER.', 'MOONLIGHT SPIDER|spider|timid|1790|ray|ITS THREAD IS SPUN FROM WHAT SHINES ON STILL WATER.'],
  // The Celestial Temple
  ['STARLING WISP|ghost|timid|460|ray|A STAR TOO SMALL TO HANG.', 'CLOUD GARGOYLE|gargoyle|curious|600|wind|IT CLIMBED TO SEE THE TEMPLE ROOF AND STAYED.', 'MARBLE ACOLYTE|skeleton|defensive|620|ankh|IT KNEELS UNTIL SPOKEN TO.', 'CELESTIAL SPIRIT|ghost|trickster|1000|ray|IT STEPS BETWEEN THE NOTES OF THE EVENING BELL.', 'DAWN GOLEM|golem|territorial|1480|ray|IT FACES EAST AND WILL NOT BE MOVED BEFORE NOON.', 'STAR PHOENIX|bat|proud|2050|flame|IT BURNS OUT ONCE AN AGE AND IS NEVER LATE.'],
  // The Cursed Carnival
  ['BALLOON BLOB|blob|timid|410|confetti|ONE PIN AND THE WHOLE EVENING IS RUINED.', 'WIND UP GOBLIN|goblin|curious|510|toy|THE KEY IN ITS BACK TURNS BY ITSELF.', 'CANDY ZOMBIE|zombie|defensive|570|toy|IT WAITED IN LINE SO LONG THAT THE LINE WENT HOME.', 'MASKED PHANTOM|ghost|trickster|890|confetti|FIVE FACES. NONE OF THEM LOST.', 'RINGMASTERS BEAST|troll|proud|1270|toy|IT JUMPED THROUGH THE HOOP ONCE, AS A FAVOR.', 'MYSTIC JESTER|gremlin|trickster|1850|toy|THE ONLY ONE WHO KNOWS HOW THE SHOW ENDS.'],
  // The Void
  ['NULL WISP|ghost|timid|480|warp|YOU SEE IT BEST BY LOOKING NEXT TO IT.', 'VOID FAMILIAR|imp|curious|620|warp|IT FOLLOWED SOMEONE HERE AND THEN THERE WAS NO HERE.', 'ECHO GARGOYLE|gargoyle|defensive|640|rock|STONE FROM A CATHEDRAL THAT WAS NEVER BUILT.', 'RIFT WARLOCK|warlock|trickster|1050|rune|IT IS HALFWAY THROUGH A DOOR AND LIKES IT THERE.', 'HORIZON REAVER|reaper|territorial|1600|wind|IT KEEPS THE EDGE. SOMEONE HAS TO.', 'ASTRAL PHANTOM|ghost|proud|2080|ray|WHAT THE STARS DREAM OF WHEN THEY CLOSE.']
];
// which places of a world answer each other: any two of a pair in one crystal resonate
const HUNTPAIRS = [
  [[5, 3], [0, 1]], [[5, 3], [0, 1]], [[5, 1], [0, 4]], [[5, 1], [0, 3]], [[5, 4], [0, 2]], [[5, 3], [0, 1]], [[5, 4], [0, 2]], [[5, 3], [1, 2]], [[5, 1], [0, 3]],
  [[5, 0], [1, 2]], [[5, 1], [0, 3]], [[5, 1], [0, 3]], [[5, 2], [0, 1]], [[5, 3], [1, 2]], [[5, 3], [0, 1]], [[5, 1], [2, 3]], [[5, 1], [0, 3]]
];
// what sets a legendary apart from its kin: a drawing laid over it, mirrored like the seals
const HUNTMARK = {
  fangs: '2.......|22......|.2......|........|........|.....2..|.....2..', crown: '...2..2.|...22.22|...22222|....2222', antlers: '.2...2..|.2.2.2..|.222.2..|...2222.|.....222', cowl: '....2222|...2...2|..2.....|..2.....|..2.....', shell: '.2......|22......|2.......|2.......|22......|.2......',
  rays: '2..2..2.|.2.2..2.|..2.....|22......|........|2.......', plates: '........|........|........|........|222.....|2.2.....|222.....', wings: '2.......|22......|222.....|2222....|222.....|.2......', orb: '......22|.....2..|.....2..|......22', bells: '2.......|22......|.22.....|..22..2.|...2.22.', moon: '......2.|.....2..|....2...|....2...|.....2..'
};
const HUNTLOOK = ['fangs', 'crown', 'antlers', 'cowl', 'shell', 'rays', 'plates', 'wings', 'crown', 'wings', 'orb', 'orb', 'plates', 'moon', 'wings', 'bells', 'rays'];
const RARITY = [{ name: 'LESSER', stars: 1, hp: 72, band: [400, 650] }, { name: 'GREATER', stars: 2, hp: 100, band: [700, 1050] }, { name: 'EXCEPTIONAL', stars: 3, hp: 140, band: [1100, 1600] }, { name: 'LEGENDARY', stars: 4, hp: 230, band: [1700, 2100] }];
const TEMPERS = {
  timid: { tip: 'FLEES AT THE FIRST BLOW', skill: 'QUICK BOLT' }, curious: { tip: 'COMES TO LOOK, RUNS WHEN HURT', skill: 'STARTLED LEAP' }, territorial: { tip: 'WARNS, STRIKES BACK, WITHDRAWS', skill: 'GROUND STOMP' },
  defensive: { tip: 'BRACES, THEN WITHDRAWS', skill: 'BRACE' }, proud: { tip: 'ANSWERS ONCE, THEN LEAVES', skill: 'COUNTERBLOW' }, trickster: { tip: 'STEPS ASIDE AND LEAVES AN IMAGE', skill: 'MIRROR STEP' }
};
const SPECIES = HUNTLINES.flatMap((L, w) => L.map((line, k) => {
  const [name, base, temper, value, glyph, lore] = line.split('|'), rare = k < 3 ? 0 : k - 2, id = w * 6 + k, mates = HUNTPAIRS[w].filter(p => p.includes(k)).map(p => w * 6 + p[p[0] === k ? 1 : 0]);
  return { id, world: w, slot: k, key: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, base, temper, rare, value: +value, hp: RARITY[rare].hp, glyph, lore, tags: [glyph, base], mates, mark: rare === 3 ? HUNTLOOK[w] : null };
}));
