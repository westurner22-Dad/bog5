
// ============================================================================================================
// BoG V side quest: The Camp of Unreasonable Calm (calm_01 .. calm_07). Built ahead of time from the storyboard Wes sent
// on Dec 21 2026 ("Build it now"), to be played only after Main Quest 2 (splurt_rescue) is finished and the party is back at
// Mags's bar. Nothing here is opened, listed on the board, or linked from an existing scene: the GM opens calm_01_tankard_notice
// by id (gm open <n> --scene calm_01_tankard_notice) after MQ2, the same way L.A.I.D. Arc 3 D.O.G.E. waits behind its own ids.
// Story nights have no routine skill checks (moves carry no check). Each battle room is a staging scene (battle: false) whose
// resolve starts the fight (after.startBattle), followed by 10 round scenes, as in the D.O.G.E. build.
// SRD 5.2.1 has no Orc, Thug or Orc Eye of Gruumsh, so name overlays use the closest chassis: Orc -> tough (CR 1/2), Thug -> tough
// (CR 1/2, 32 HP), Orc Eye of Gruumsh -> priest (CR 2 caster); Cult Fanatic -> cultist_fanatic.
// calm_clan_awake is a counter; engine flags are booleans, so each +1 is its own flag (calm_clan_awake_1 from calm_01,
// calm_clan_awake_2 from calm_02, calm_clan_awake_pit from calm_05b).
// ============================================================================================================
export const CALM_QUEST_ID = 'iron_belch_calm';
export const CALM_QUEST_TITLE = 'The Camp of Unreasonable Calm';
const CALM_PARTY_POS = [[2, 4], [2, 5], [1, 6], [1, 3]]; // party order Biggus, Gorlock, Boobington, Yaest
const CALM_ROUNDS = 10;
const Q = { quest: { id: CALM_QUEST_ID, status: 'started', title: CALM_QUEST_TITLE } };

export const CALM_01_TANKARD_NOTICE_SCENE = {
  id: 'calm_01_tankard_notice', adventure: 'a1', quest: CALM_QUEST_ID, title: 'The Final Notice', place: 'The Leaking Tankard II \u00b7 Teslandia', bg: 'tavern', time: 'Evening', shop: 'tankard', magsBar: true,
  prose: [
    'Previously: With Splurt safely back behind the bar and Harold\u2019s urn gleaming on its shelf, the party settled into a celebratory round at Mags\u2019s tavern to let the dust of the Confiscation Works settle.',
    'The heavy oak doors fly off their latch with a bang that rattles every mug behind the bar. In stomps Kragga, Gorlock\u2019s scarred, seven-foot older cousin, wearing a torn sheepskin vest and a look that could curdle ale. She ignores Bucky under the table, nods respectfully at Mags, and slaps a thick grey parchment stamped DELINQUENT \u2014 PRIORITY HOLD dead-center in front of Gorlock\u2019s mug.',
    'Mystery solved on why the Committee underlined Gorlock\u2019s name back at the border river gate: his ancestral orc war-camp, Iron-Belch Hold, defaulted on its "Compliance and Harmony Taxes," and Gorlock is still the last living Champion listed on the clan deed. Worse, while he was busy dying and getting reforged, a Committee officer named Warden Thaddeus Loom moved in and converted the clan\u2019s sacred brawling hall into a mandatory Re-Education and Wellness Retreat. They locked up the clan\u2019s gruff master smith, Bram the Iron-Bender, and hung the clan\u2019s heirloom war-club on a wall as an exhibit of "toxic aggression."',
    'Kragga leans over the table, grabs Gorlock by both shoulders, and immediately reminds the entire tavern of Gorlock\u2019s famous coming-of-age trial\u2014when the young orc stared at the clan weapon rack for three solid days trying to decide between an axe and a club while his elders went home, slept, ate dinner, and came back to find him still squinting at the handles. She begs him to make up his mind a little faster this time before the Committee turns the whole clan into herbal-tea drinkers.',
  ],
  quote: { who: 'Cousin Kragga', text: '\u201cThey put Uncle Grut in a lavender robe and made him apologize to a turnip, Gorlock! Grab your friends and move your green ass\u2014this is not a three-day decision!\u201d' },
  moves: [
    { id: 'slam_mug', label: 'Slam your mug down, swear to crush the retreat, and let Kragga hype up the Tankard regulars', tags: ['talk'], hint: 'Loud, proud, and very much noticed.',
      success: { text: 'Mags slides over a free round for the road and Kragga cheers loud enough to shake dust off the rafters, firing up the party for the march north.', effects: [{ cid: 'story', flag: 'calm_clan_awake_1', flagText: 'calm_clan_awake +1: Kragga hyped up the Tankard regulars' }] } },
    { id: 'grill_kragga', label: 'Grill Kragga about Warden Thaddeus Loom and how he keeps a whole war-camp docile', tags: ['talk'], hint: 'Find out what waits behind the retreat gate.',
      success: { text: 'Kragga lowers her voice and warns that Loom is no pushover\u2014he runs the place like a military prison behind a wall of sedative incense and armed Committee Orderlies.', effects: [{ cid: 'story', flag: 'calm_loom_intel', flagText: 'Kragga warned the party how Loom keeps the war-camp docile' }] } },
    { id: 'road_dice', label: 'Pull out Gorlock\u2019s gaming dice and settle who pays for the road horses before marching out', tags: ['choice'], hint: 'Gorlock\u2019s lucky dice decide the bill.',
      success: { text: 'Kragga groans at Gorlock\u2019s glacial pacing, loses two coppers on a crooked roll, and shoves everyone out into the crisp Teslandian night.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Finishes their drink and follows Gorlock and Kragga out the door. No roll.',
  after: { effects: [Q] },
  next: 'The road north to Iron-Belch Hold, renamed "Serenity Pines", is next (calm_02_wellness_road).',
};

export const CALM_02_WELLNESS_ROAD_SCENE = {
  id: 'calm_02_wellness_road', adventure: 'a1', quest: CALM_QUEST_ID, title: 'The Check-In Desk', place: 'The Pine Gate of Iron-Belch Hold, renamed "Serenity Pines"', bg: 'forest', time: 'Morning',
  prose: [
    'Previously: Gorlock\u2019s cousin Kragga burst into Mags\u2019s tavern with a Committee tax notice, revealing that Warden Thaddeus Loom had turned Gorlock\u2019s ancestral war-camp into a mandatory wellness retreat and confiscated the clan\u2019s heirloom club.',
    'By morning, the party crests the ridge above Iron-Belch Hold\u2014and stops dead in their tracks. The spiked timber palisade has been painted soothing pastel sage. Wind chimes dangle from the old watchtowers, and a massive wooden banner over the gate reads SERENITY PINES: BREATHE OUT THE INDIVIDUAL, BREATHE IN THE COLLECTIVE. Thick, sweet-smelling clouds of grey sedative incense drift down from brass braziers along the wall.',
    'Standing behind a folding wooden podium at the gate are two massive Iron-Belch orc warriors wearing matching beige linen tunics and tiny smiling sun pins. The bigger one squints through a blissful haze and recognizes Gorlock right away\u2014greeted him with a slow, gentle golf-clap and loudly recalling the summer Gorlock tried to wrestle a greased boar, froze up deciding which leg to grab, and got dragged sideways through three cook-fires.',
    'They offer the party bamboo clipboards and politely ask everyone to surrender their weapons into a wicker "Anger Basket" before attending Warden Loom\u2019s morning seminar. Behind them, through the open gate, a crisp, uniformed Committee officer watches silently from the upper balcony, taking notes without blinking.',
  ],
  quote: { who: 'Wellness Greeter Grut', text: '\u201cWelcome home, Cousin Gorlock. I sense a lot of unexamined tension in your shield-arm today. Would you like to share why you\u2019re still holding onto that metal?\u201d' },
  moves: [
    { id: 'roast_grut', label: 'Roast Uncle Grut\u2019s beige linen tunic and shove Gorlock\u2019s weirdest tavern trinkets under his nose to shock him awake', tags: ['talk'], hint: 'Pure, unfiltered vulgarity against the incense haze.',
      success: { text: 'Caught off-guard by pure, unfiltered vulgarity, Grut blinks hard through the incense fog, mutters that the tunic really does chafe, and quietly leaves the side gate unlatched.', effects: [{ cid: 'story', flag: 'calm_clan_awake_2', flagText: 'calm_clan_awake +1: Uncle Grut was shocked awake at the gate' }] } },
    { id: 'play_along', label: 'Play along with the check-in forms to walk right through the gate with your gear concealed', tags: ['choice'], hint: 'Fake titles, hidden weapons, no fuss.',
      success: { text: 'Boobington signs everyone in under wildly fake bureaucratic titles and Biggus stuffs his pistol under his cloak, letting the party stroll into the courtyard before the Orderlies spot them.', effects: [{ cid: 'story', flag: 'calm_quiet_entry', flagText: 'the party walked in through the check-in desk with their gear concealed (the Committee Intake Orderly starts surprised in the courtyard fight)' }] } },
    { id: 'kick_basket', label: 'Kick the wicker Anger Basket into the bushes and march straight through the pastel archway', tags: ['fight'], hint: 'No forms, no basket, no calm.',
      success: { text: 'The wind chimes rattle furiously, Grut gasps at the "negative energy," and whistles shriek across the courtyard as the retreat\u2019s security teams converge.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Hands over a clipboard and follows the others through the gate. No roll.',
  after: { effects: [] },
  next: 'Inside the gate is the Serenity Courtyard, where the retreat\u2019s security teams are waiting (calm_03_intake_courtyard).',
};

export const CALM_03_FIGHT = {
  "name": "Dungeon Room 1: The Serenity Courtyard",
  "place": "Iron-Belch Hold · The Repainted Brawling Yard",
  "bg": "underground",
  "time": "Morning",
  "map": {
    "w": 12,
    "h": 10,
    "terrain": {
      "5,2": "wall",
      "5,8": "wall",
      "8,2": "wall",
      "8,8": "wall"
    }
  },
  "partyPos": [
    [
      2,
      4
    ],
    [
      2,
      5
    ],
    [
      1,
      6
    ],
    [
      1,
      3
    ]
  ],
  "foes": [
    {
      "monster": "tough",
      "name": "Wellness Coach",
      "pos": [
        8,
        4
      ],
      "uid": "coach1",
      "tier": "Medium",
      "acAdj": 0,
      "defeatText": "The Wellness Coach drops his padded baton, sits down on a yoga mat, and finally relaxes."
    },
    {
      "monster": "tough",
      "name": "Wellness Coach",
      "pos": [
        9,
        6
      ],
      "uid": "coach2",
      "tier": "Medium",
      "acAdj": 0,
      "defeatText": "The second Wellness Coach folds onto the gravel like a badly stacked yoga mat."
    },
    {
      "monster": "tough",
      "name": "Committee Intake Orderly",
      "pos": [
        9,
        3
      ],
      "uid": "orderly",
      "tier": "Medium",
      "acAdj": -1,
      "defeatText": "The Committee Intake Orderly drops his weighted truncheon and writes himself a sick note."
    },
    {
      "monster": "berserker",
      "name": "Senior Calmness Facilitator",
      "pos": [
        10,
        5
      ],
      "uid": "facilitator",
      "tier": "Medium",
      "acAdj": -1,
      "defeatText": "The Senior Calmness Facilitator topples into his own gravel garden, still insisting that he is serene."
    }
  ],
  "loot": {
    "coin": 12000
  }
};
export const CALM_03_FIGHT_START = { name: "Dungeon Room 1: The Serenity Courtyard", kind: 'battle', loot: {"coin":12000}, map: CALM_03_FIGHT.map, partyPos: CALM_03_FIGHT.partyPos, foes: CALM_03_FIGHT.foes };
export const CALM_03_SCENE = {
  id: "calm_03_intake_courtyard", adventure: 'a1', quest: CALM_QUEST_ID, battle: false, title: "Dungeon Room 1: The Serenity Courtyard", place: "Iron-Belch Hold · The Repainted Brawling Yard", bg: 'underground', time: "Morning",
  prose: [
  "Previously: Passing the pastel-painted gate of Iron-Belch Hold, the party faced Gorlock’s incense-fogged relatives and pushed inside the former war-camp now operating as Serenity Pines.",
  "The once-muddy sparring yard has been tiled with neat gravel zen-paths and ringed by glowing incense braziers. A dozen folded yoga mats sit stacked beside the old trophy rack—which is now empty except for a laminated placard reading FORMER WEAPONRY REMOVED FOR EMOTIONAL SAFETY. Heavy timber doors at the far side lead straight into the old Great Hall.",
  "The instant the party clears the archway, a sharp brass whistle cuts through the wind chimes. Two hulking brainwashed orc \"Wellness Coaches\" jog onto the gravel hefting heavily padded—yet still bone-breaking—wooden batons, lecturing the party about personal boundaries. Behind them, a stony-faced Committee Orderly levels a weighted truncheon, while the Senior Calmness Facilitator—an enormous scarred orc twitching with barely suppressed fury beneath a pastel shawl—screams at everyone to relax immediately.",
  "Before anyone can reply, the facilitator kicks over a meditation bench and charges across the zen garden, roaring about inner peace. Say how you go in; the battle starts on ten-foot squares when this night resolves."
],
  quote: {"who":"Senior Calmness Facilitator","text":"“I AM SO SERENE RIGHT NOW! HOLD STILL SO I CAN BEAT THE STRESS OUT OF YOUR SPINE!”"},
  gmNote: "Staging scene (no checks): say how you go in; the fight starts when this night resolves (after.startBattle), then round 1 is calm_03_intake_courtyard_r1. Gravel zen-paths, incense braziers at [5,2], [5,8], [8,2], [8,8] (lightly obscured within 10 ft; tipping one with an Action removes the haze and leaves hot coals dealing 1d4 fire to anyone entering), low stone meditation benches at [6,4] and [6,6] (half cover), double hall doors east at [11,5]. Foes: Wellness Coach vanguard at [8,4] (only enemy able to Dash-reach the back line Turn 1), Wellness Coach at [9,6], Committee Intake Orderly at [9,3], Senior Calmness Facilitator at [10,5]. Rooms AC 12-13. If calm_quiet_entry was set in calm_02, the Committee Intake Orderly starts surprised on Round 1 (GM ruling; the engine has no surprise flag). On victory: 120 gp total (30 gp each) from the confiscated \"Retreat Tuition Lockbox\"; award Biggus (hero-p1) Greaves of the Unmoved Line (calm_greaves_of_the_unmoved_line, feet slot). Short Rest available (NO Long Rest yet, 1 of 2 dungeon battles complete). Optional Short Rest Trivia #1: \"In the most famous underground brawling society in cinema history, what are BOTH the first rule and the second rule?\" Pass (\"You do not talk about Fight Club!\"): the Feelings Bell cracks clean down the middle; each hero gains 10 temporary HP and regains one expended 1st-level spell slot (or one use of Second Wind for Gorlock). Fail (any other answer; Wes kept trivia failure damage): each hero takes 5 psychic damage and suffers -1 to their first attack roll in the next combat. Next scene: calm_04_harmony_hall.",
  moves: [
    { id: "facilitator", label: "Meet the Senior Calmness Facilitator head on before he reaches the benches", tags: ['fight'], hint: "The enormous scarred orc charging across the zen garden.",
      success: { text: "You meet the Senior Calmness Facilitator head on before he reaches the benches.", effects: [] } },
    { id: "coaches", label: "Take down the Wellness Coaches and their padded batons", tags: ['fight'], hint: "The vanguard coach is the one closest to the back line.",
      success: { text: "You take down the Wellness Coaches and their padded batons.", effects: [] } },
    { id: "braziers", label: "Use the incense braziers and meditation benches for cover", tags: ['fight'], hint: "Braziers smoke within 10 ft; the benches give half cover.",
      success: { text: "You use the incense braziers and meditation benches for cover.", effects: [] } },
  ],
  freeDc: 14, absentText: 'Stays with the party and readies for the fight. No roll.',
  after: { effects: [], startBattle: CALM_03_FIGHT_START },
  next: "The battle begins (calm_03_intake_courtyard_r1).",
};
export const CALM_03_ROUND_SCENES = Array.from({ length: CALM_ROUNDS }, (_, i) => {
  const r = i + 1;
  return {
    id: "calm_03_intake_courtyard" + '_r' + r, adventure: 'a1', quest: CALM_QUEST_ID, battle: true, title: r === 1 ? "Dungeon Room 1: The Serenity Courtyard" : "Dungeon Room 1: The Serenity Courtyard (cont.)", place: "Iron-Belch Hold · The Repainted Brawling Yard", bg: 'underground', time: "Morning",
    prose: r === 1 ? ["The fight (Dungeon Room 1: The Serenity Courtyard) begins on ten-foot squares. The gravel zen-paths, smoking incense braziers and overturned meditation benches still break up the courtyard, and the Wellness Coaches, the Committee Intake Orderly and the Senior Calmness Facilitator are still trying to beat the stress out of everyone.", 'Set where you move, what you do, and a standing order for when things go wrong. One round plays tonight, then the table stops for new orders.'] : ['The fight (' + "Dungeon Room 1: The Serenity Courtyard" + ') goes on. The table has stopped for new orders: set where you move, what you do, and a standing order for when things go wrong. The fight picks up where it stopped and plays to the end of that round, then the table stops again.'],
    ...(r === 1 ? { quote: {"who":"Senior Calmness Facilitator","text":"“I AM SO SERENE RIGHT NOW! HOLD STILL SO I CAN BEAT THE STRESS OUT OF YOUR SPINE!”"} } : {}),
    moves: [], freeDc: 14, absentText: 'Fights on their preset stance.',
    after: { victory: {"effects":[{"cid":"story","flag":"calm_03_intake_courtyard_cleared","flagText":"Dungeon Room 1: The Serenity Courtyard is cleared"}]} },
    next: "The fight goes on. Orders for the next round are due after this one resolves. When it is won: calm_04_harmony_hall.",
  };
});

export const CALM_05A_FIGHT = {
  "name": "Dungeon Room 3A: The Confiscated Forge (Branch A)",
  "place": "Iron-Belch Hold · The Clan Smithy",
  "bg": "underground",
  "time": "Evening",
  "map": {
    "w": 12,
    "h": 10,
    "terrain": {
      "6,4": "wall",
      "6,5": "wall",
      "5,2": "wall",
      "8,7": "wall"
    }
  },
  "partyPos": [
    [
      2,
      4
    ],
    [
      2,
      5
    ],
    [
      1,
      6
    ],
    [
      1,
      3
    ]
  ],
  "foes": [
    {
      "monster": "tough",
      "name": "Forge Minder",
      "pos": [
        8,
        4
      ],
      "uid": "minder1",
      "tier": "Medium",
      "acAdj": 0,
      "defeatText": "The Forge Minder drops his blacksmith tongs into the cooling trough with a hiss."
    },
    {
      "monster": "tough",
      "name": "Forge Minder",
      "pos": [
        9,
        6
      ],
      "uid": "minder2",
      "tier": "Medium",
      "acAdj": 0,
      "defeatText": "The second Forge Minder backs into a stack of soup ladles and goes down with them."
    },
    {
      "monster": "scout",
      "name": "Committee Quartermaster",
      "pos": [
        10,
        3
      ],
      "uid": "quartermaster",
      "tier": "Medium",
      "acAdj": 0,
      "defeatText": "The Committee Quartermaster lowers his crossbow and decides the inventory can wait."
    },
    {
      "monster": "ogre",
      "name": "Bellows Brute",
      "pos": [
        10,
        6
      ],
      "uid": "brute",
      "tier": "Medium",
      "acAdj": -1,
      "defeatText": "The Bellows Brute sits down in his floral apron, hugs a wind chime, and stops feeding swords to the furnace."
    }
  ],
  "loot": {
    "coin": 12000
  }
};
export const CALM_05A_FIGHT_START = { name: "Dungeon Room 3A: The Confiscated Forge (Branch A)", kind: 'battle', loot: {"coin":12000}, map: CALM_05A_FIGHT.map, partyPos: CALM_05A_FIGHT.partyPos, foes: CALM_05A_FIGHT.foes };
export const CALM_05A_SCENE = {
  id: "calm_05a_confiscated_forge", adventure: 'a1', quest: CALM_QUEST_ID, battle: false, title: "Dungeon Room 3A: The Confiscated Forge (Branch A)", place: "Iron-Belch Hold · The Clan Smithy", bg: 'underground', time: "Evening",
  prose: [
  "Previously: Inside the Great Hall, the party heard Bram the Iron-Bender yelling profanities through the smithy grate and voted to storm the left archway into the Confiscated Forge.",
  "Heat blasts out of the brick-lined smithy, where the Committee has been busy trying to melt down Iron-Belch Hold’s weapons into sensible soup ladles and wind chimes. Locked inside a heavy iron tool-cage at the back of the room is Bram the Iron-Bender, a compact, soot-caked veteran smith furiously shaking the bars. Mounted in an armored display rack right beside the cooling trough sits the clan’s heirloom war-club—a dense, iron-banded hunk of lightning-struck oak built for a true Champion.",
  "Standing guard over the crucible is a sharp-eyed Committee Quartermaster with a loaded crossbow, two stern orc Forge Minders swinging heavy blacksmith tongs, and an enormous, slack-jawed Ogre wearing a floral apron labeled BELLOWS ASSISTANT who has been hired to feed swords into the furnace.",
  "The moment Gorlock steps into the doorway, Bram grins through his beard and yells for him to grab the club off the rack before the big idiot melts it into spoons. Say how you go in; the battle starts on ten-foot squares when this night resolves."
],
  quote: {"who":"Bram the Iron-Bender","text":"“Break that padlock, Gorlock! That big lug just melted my favorite warhammer into a wind chime, and I am about two minutes from biting through iron!”"},
  gmNote: "Staging scene (no checks): say how you go in; the fight starts when this night resolves (after.startBattle), then round 1 is calm_05a_confiscated_forge_r1. Glowing 10-ft x 20-ft brick forge furnace at [6,4..5] (full cover; any creature shoved into the open hearth takes 2d6 fire damage), heavy iron anvils at [5,2] and [8,7] (half cover), Bram’s iron cage at [11,2], stairwell to the amphitheater at [11,5]. Foes: Forge Minder vanguard at [8,4] (Dash-reaches the back line Turn 1), Forge Minder at [9,6], Committee Quartermaster at [10,3] (ranged), Bellows Brute (Ogre, speed 40) at [10,6], which can also Dash-reach the back line Turn 1, so two foes can (allowed for a tough challenge). Rooms AC 12-13. On victory: 120 gp total (30 gp each) in uncut Committee silver bars; award Gorlock (hero-p2) the Iron-Belch Skull-Thumper (iron_belch_skull_thumper, +1 club, main hand); Bram freed early: everyone gains +1 damage on their first hit in the boss fight (set calm_bram_honed). Gorlock also gains club weapon mastery when he reclaims the heirloom (GM ruling, Wes asked Dec 21 2026): before calm_06_seminar_amphitheater opens, add “club” to Gorlock (hero-p2) choices.masteries by a logged GM ruling, keeping his other masteries, so the Skull-Thumper’s Slow applies; Gorlock working the old grip back into his hands is told at the start of calm_06. Long Rest UNLOCKED (2 of 2 dungeon battles complete), or Short Rest, before calm_06_seminar_amphitheater.",
  moves: [
    { id: "club", label: "Get Gorlock to the heirloom war-club on the display rack", tags: ['fight'], hint: "The clan’s iron-banded oak club, beside the cooling trough.",
      success: { text: "You get Gorlock to the heirloom war-club on the display rack.", effects: [] } },
    { id: "brute", label: "Bring down the Bellows Brute before more of Bram’s steel goes into the furnace", tags: ['fight'], hint: "An enormous ogre in a floral apron.",
      success: { text: "You bring down the Bellows Brute before more of Bram’s steel goes into the furnace.", effects: [] } },
    { id: "cage", label: "Fight toward Bram’s iron tool-cage and break the padlock", tags: ['fight'], hint: "Bram is locked up at the back of the smithy.",
      success: { text: "You fight toward Bram’s iron tool-cage and break the padlock.", effects: [] } },
  ],
  freeDc: 14, absentText: 'Stays with the party and readies for the fight. No roll.',
  after: { effects: [], startBattle: CALM_05A_FIGHT_START },
  next: "The battle begins (calm_05a_confiscated_forge_r1).",
};
export const CALM_05A_ROUND_SCENES = Array.from({ length: CALM_ROUNDS }, (_, i) => {
  const r = i + 1;
  return {
    id: "calm_05a_confiscated_forge" + '_r' + r, adventure: 'a1', quest: CALM_QUEST_ID, battle: true, title: r === 1 ? "Dungeon Room 3A: The Confiscated Forge (Branch A)" : "Dungeon Room 3A: The Confiscated Forge (Branch A) (cont.)", place: "Iron-Belch Hold · The Clan Smithy", bg: 'underground', time: "Evening",
    prose: r === 1 ? ["The fight (Dungeon Room 3A: The Confiscated Forge (Branch A)) begins on ten-foot squares. The brick forge furnace and iron anvils still break up the smithy, Bram is still shaking the bars of his tool-cage, and the Forge Minders, the Committee Quartermaster and the Bellows Brute are still guarding the crucible.", 'Set where you move, what you do, and a standing order for when things go wrong. One round plays tonight, then the table stops for new orders.'] : ['The fight (' + "Dungeon Room 3A: The Confiscated Forge (Branch A)" + ') goes on. The table has stopped for new orders: set where you move, what you do, and a standing order for when things go wrong. The fight picks up where it stopped and plays to the end of that round, then the table stops again.'],
    ...(r === 1 ? { quote: {"who":"Bram the Iron-Bender","text":"“Break that padlock, Gorlock! That big lug just melted my favorite warhammer into a wind chime, and I am about two minutes from biting through iron!”"} } : {}),
    moves: [], freeDc: 14, absentText: 'Fights on their preset stance.',
    after: { victory: {"effects":[{"cid":"story","flag":"calm_05a_confiscated_forge_cleared","flagText":"Dungeon Room 3A: The Confiscated Forge (Branch A) is cleared"}]} },
    next: "The fight goes on. Orders for the next round are due after this one resolves. When it is won: calm_06_seminar_amphitheater.",
  };
});

export const CALM_05B_FIGHT = {
  "name": "Dungeon Room 3B: The Trust-Fall Pit (Branch B)",
  "place": "Iron-Belch Hold · The Padded Brawling Pit",
  "bg": "underground",
  "time": "Evening",
  "map": {
    "w": 12,
    "h": 10,
    "terrain": {
      "5,2": "difficult",
      "5,3": "difficult",
      "5,4": "difficult",
      "5,5": "difficult",
      "5,6": "difficult",
      "5,7": "difficult",
      "6,2": "difficult",
      "6,3": "difficult",
      "6,4": "difficult",
      "6,5": "difficult",
      "6,6": "difficult",
      "6,7": "difficult",
      "7,2": "difficult",
      "7,3": "difficult",
      "7,4": "difficult",
      "7,5": "difficult",
      "7,6": "difficult",
      "7,7": "difficult",
      "8,2": "difficult",
      "8,3": "difficult",
      "8,4": "difficult",
      "8,5": "difficult",
      "8,6": "difficult",
      "8,7": "difficult",
      "9,2": "wall",
      "9,3": "difficult",
      "9,4": "difficult",
      "9,5": "difficult",
      "9,6": "difficult",
      "9,7": "difficult",
      "4,2": "wall",
      "4,8": "wall",
      "9,8": "wall"
    }
  },
  "partyPos": [
    [
      2,
      4
    ],
    [
      2,
      5
    ],
    [
      1,
      6
    ],
    [
      1,
      3
    ]
  ],
  "foes": [
    {
      "monster": "tough",
      "name": "Spotter Coach",
      "pos": [
        8,
        5
      ],
      "uid": "spotter1",
      "tier": "Medium",
      "acAdj": 0,
      "defeatText": "The Spotter Coach falls backward onto a lavender mattress and nobody catches him."
    },
    {
      "monster": "tough",
      "name": "Spotter Coach",
      "pos": [
        9,
        3
      ],
      "uid": "spotter2",
      "tier": "Medium",
      "acAdj": 0,
      "defeatText": "The second Spotter Coach sinks into the mattresses and stays there."
    },
    {
      "monster": "tough",
      "name": "Clipboard Monitor",
      "pos": [
        9,
        7
      ],
      "uid": "monitor",
      "tier": "Medium",
      "acAdj": -1,
      "defeatText": "The Clipboard Monitor drops his binder titled EMBRACING VULNERABILITY and embraces the floor."
    },
    {
      "monster": "priest",
      "name": "Lead Trust Facilitator",
      "pos": [
        10,
        5
      ],
      "uid": "facilitator",
      "tier": "Medium",
      "acAdj": 0,
      "defeatText": "The Lead Trust Facilitator’s censer swings once more and goes still, and the safe space is officially closed."
    }
  ],
  "loot": {
    "coin": 12000
  }
};
export const CALM_05B_FIGHT_START = { name: "Dungeon Room 3B: The Trust-Fall Pit (Branch B)", kind: 'battle', loot: {"coin":12000}, map: CALM_05B_FIGHT.map, partyPos: CALM_05B_FIGHT.partyPos, foes: CALM_05B_FIGHT.foes };
export const CALM_05B_SCENE = {
  id: "calm_05b_trust_fall_pit", adventure: 'a1', quest: CALM_QUEST_ID, battle: false, title: "Dungeon Room 3B: The Trust-Fall Pit (Branch B)", place: "Iron-Belch Hold · The Padded Brawling Pit", bg: 'underground', time: "Evening",
  prose: [
  "Previously: Inside the Great Hall, the party voted to storm the right archway into the old brawling pit to break up the Committee’s mandatory re-education drills and wake the clan up for good.",
  "The legendary sunken fighting pit of Iron-Belch Hold has been carpeted in plush lavender mattresses. Around the rim, a dozen bleary-eyed Iron-Belch warriors sit cross-legged on cushions, half-asleep while a Committee monitor reads aloud from a thick grey binder titled EMBRACING VULNERABILITY. Dangling from a spotlight rope dead-center over the pit—tagged EXHIBIT A: UNRESOLVED MASCULINITY—is the clan’s heirloom iron-banded war-club.",
  "At the center of the mattresses stands the Lead Trust Facilitator, a sharp-eyed orc priestess in pressed Committee grey waving an iron censer, flanked by two burly Spotter Coaches and a sour-faced Clipboard Monitor. The second Gorlock kicks the door open, one of the seated clan warriors squints up, groans, and loudly shouts out that Gorlock once spent an entire feast staring at two mutton legs until the dogs ate both of them.",
  "The joke breaks the room’s sleepy spell in half a second—the seated warriors start snickering, and the furious Lead Trust Facilitator snaps her fingers to silence the intruders before the whole pit wakes up. Say how you go in; the battle starts on ten-foot squares when this night resolves."
],
  quote: {"who":"Lead Trust Facilitator","text":"“Who broke the safe space?! Spotters—restrain the Champion and put him in the reflection corner immediately!”"},
  gmNote: "Staging scene (no checks): say how you go in; the fight starts when this night resolves (after.startBattle), then round 1 is calm_05b_trust_fall_pit_r1. Sunken central pit spans x = 5..9, y = 2..7 (bouncy mattresses: difficult terrain to climb out of, falls into it deal zero damage), wooden viewing pillars at [4,2], [4,8], [9,2], [9,8] (half cover; [9,2] and [9,8] sit on the pit edge), heirloom club hangs over [7,5], broad stone steps at [11,5] rise to calm_06_seminar_amphitheater. Foes: Spotter Coach vanguard at [8,5] (only enemy able to Dash-reach the back line Turn 1), Spotter Coach at [9,3], Clipboard Monitor at [9,7], Lead Trust Facilitator at [10,5] (casts Command and Spiritual Weapon). Rooms AC 12-13. On victory: 120 gp total (30 gp each) from the confiscated \"Swear Jar\"; award Gorlock (hero-p2) the Iron-Belch Skull-Thumper (iron_belch_skull_thumper, +1 club, main hand); the seated clan warriors snap fully awake (calm_clan_awake +1: set calm_clan_awake_pit, guaranteeing the extra clan guard walks out on Loom if the party earned even 1 point earlier). Gorlock also gains club weapon mastery when he reclaims the heirloom (GM ruling, Wes asked Dec 21 2026): before calm_06_seminar_amphitheater opens, add “club” to Gorlock (hero-p2) choices.masteries by a logged GM ruling, keeping his other masteries, so the Skull-Thumper’s Slow applies; Gorlock working the old grip back into his hands is told at the start of calm_06. Long Rest UNLOCKED (2 of 2 dungeon battles complete), or Short Rest, before calm_06_seminar_amphitheater.",
  moves: [
    { id: "facilitator", label: "Silence the Lead Trust Facilitator before she settles the pit back down", tags: ['fight'], hint: "The orc priestess with the iron censer casts Command and Spiritual Weapon.",
      success: { text: "You silence the Lead Trust Facilitator before she settles the pit back down.", effects: [] } },
    { id: "club", label: "Cut down the heirloom war-club hanging over the middle of the pit", tags: ['fight'], hint: "It hangs over [7,5] and can be snagged once the pit is cleared.",
      success: { text: "You cut down the heirloom war-club hanging over the middle of the pit.", effects: [] } },
    { id: "spotters", label: "Take down the Spotter Coaches and the Clipboard Monitor", tags: ['fight'], hint: "The vanguard Spotter Coach is the closest threat to the back line.",
      success: { text: "You take down the Spotter Coaches and the Clipboard Monitor.", effects: [] } },
  ],
  freeDc: 14, absentText: 'Stays with the party and readies for the fight. No roll.',
  after: { effects: [], startBattle: CALM_05B_FIGHT_START },
  next: "The battle begins (calm_05b_trust_fall_pit_r1).",
};
export const CALM_05B_ROUND_SCENES = Array.from({ length: CALM_ROUNDS }, (_, i) => {
  const r = i + 1;
  return {
    id: "calm_05b_trust_fall_pit" + '_r' + r, adventure: 'a1', quest: CALM_QUEST_ID, battle: true, title: r === 1 ? "Dungeon Room 3B: The Trust-Fall Pit (Branch B)" : "Dungeon Room 3B: The Trust-Fall Pit (Branch B) (cont.)", place: "Iron-Belch Hold · The Padded Brawling Pit", bg: 'underground', time: "Evening",
    prose: r === 1 ? ["The fight (Dungeon Room 3B: The Trust-Fall Pit (Branch B)) begins on ten-foot squares. The lavender mattresses of the sunken pit, the viewing pillars and the heirloom club hanging overhead are still where they were, and the Spotter Coaches, the Clipboard Monitor and the Lead Trust Facilitator are still trying to keep the pit quiet.", 'Set where you move, what you do, and a standing order for when things go wrong. One round plays tonight, then the table stops for new orders.'] : ['The fight (' + "Dungeon Room 3B: The Trust-Fall Pit (Branch B)" + ') goes on. The table has stopped for new orders: set where you move, what you do, and a standing order for when things go wrong. The fight picks up where it stopped and plays to the end of that round, then the table stops again.'],
    ...(r === 1 ? { quote: {"who":"Lead Trust Facilitator","text":"“Who broke the safe space?! Spotters—restrain the Champion and put him in the reflection corner immediately!”"} } : {}),
    moves: [], freeDc: 14, absentText: 'Fights on their preset stance.',
    after: { victory: {"effects":[{"cid":"story","flag":"calm_05b_trust_fall_pit_cleared","flagText":"Dungeon Room 3B: The Trust-Fall Pit (Branch B) is cleared"}]} },
    next: "The fight goes on. Orders for the next round are due after this one resolves. When it is won: calm_06_seminar_amphitheater.",
  };
});

export const CALM_06_FIGHT = {
  "name": "Dungeon Room 4: The Mandatory Seminar (Boss)",
  "place": "Iron-Belch Hold · The Upper Council Amphitheater",
  "bg": "underground",
  "time": "Night",
  "map": {
    "w": 14,
    "h": 10,
    "terrain": {
      "10,2": "wall",
      "10,7": "wall"
    }
  },
  "partyPos": [
    [
      2,
      4
    ],
    [
      2,
      5
    ],
    [
      1,
      6
    ],
    [
      1,
      3
    ]
  ],
  "foes": [
    {
      "monster": "knight",
      "name": "Warden Thaddeus Loom",
      "pos": [
        12,
        5
      ],
      "uid": "loom",
      "boss": true,
      "tier": "Hard",
      "acAdj": 0,
      "defeatText": "Warden Thaddeus Loom stays composed to the very end, dropping his spectacles with a quiet \"The Committee remembers your names.\""
    },
    {
      "monster": "cultist_fanatic",
      "name": "Senior Compliance Therapist",
      "pos": [
        11,
        3
      ],
      "uid": "therapist",
      "tier": "Hard",
      "acAdj": -1,
      "defeatText": "The Senior Compliance Therapist’s rune-etched silver bell rolls off the stage and rings once."
    },
    {
      "monster": "tough",
      "name": "Committee Orderly Enforcer",
      "pos": [
        10,
        4
      ],
      "uid": "enforcer1",
      "tier": "Hard",
      "acAdj": -1,
      "defeatText": "The Committee Orderly Enforcer’s shield clatters down the stage steps."
    },
    {
      "monster": "tough",
      "name": "Committee Orderly Enforcer",
      "pos": [
        10,
        6
      ],
      "uid": "enforcer2",
      "tier": "Hard",
      "acAdj": -1,
      "defeatText": "The second Committee Orderly Enforcer drops his shield and sits down on the stage steps."
    }
  ],
  "loot": {
    "coin": 16000
  }
};
export const CALM_06_FIGHT_START = { name: "Dungeon Room 4: The Mandatory Seminar (Boss)", kind: 'battle', loot: {"coin":16000}, map: CALM_06_FIGHT.map, partyPos: CALM_06_FIGHT.partyPos, foes: CALM_06_FIGHT.foes };
export const CALM_06_BOSS_FIGHT_WITH_GUARD = { ...CALM_06_FIGHT, foes: [...CALM_06_FIGHT.foes, {"monster":"tough","name":"Brainwashed Clan Guard","pos":[10,5],"uid":"clan_guard","tier":"Hard","acAdj":-1,"defeatText":"The brainwashed clan guard shakes his head clear, looks at his club, and remembers who he is."}] };
export const CALM_06_BOSS_FIGHT_WITH_GUARD_START = { ...CALM_06_FIGHT_START, foes: CALM_06_BOSS_FIGHT_WITH_GUARD.foes };
export const CALM_06_SCENE = {
  id: "calm_06_seminar_amphitheater", adventure: 'a1', quest: CALM_QUEST_ID, battle: false, title: "Dungeon Room 4: The Mandatory Seminar (Boss)", place: "Iron-Belch Hold · The Upper Council Amphitheater", bg: 'underground', time: "Night",
  prose: [
  "Previously: With Gorlock’s heirloom war-club reclaimed and the party freshly rested after clearing the lower wing, the four heroes climbed the broad timber stairs toward Warden Thaddeus Loom’s command stage.",
  "Before the climb, while the party rested after the lower wing, Gorlock sat with the reclaimed heirloom across his knees and worked the old Iron-Belch grip back into his hands. The clan’s Champions always swung the Skull-Thumper low and patient, a heavy, deliberate blow that knocks a foe’s legs out from under him and leaves him a step too slow to answer, and swing by swing the motion came back to Gorlock as if the Reforging had never taken it. By the time the others were ready to climb, the club moved with him as though it had never left the clan, and Gorlock knew he could carry it the way it was meant to be carried.",
  "Whether arriving from the Forge or the Trust-Fall Pit, the steps converge outside the upper Council Amphitheater. There are no wind chimes here, no floral aprons, and no foolish slogans—only cold, orderly Committee power. Tiered stone benches ring a raised wooden stage lit by harsh white alchemical lamps, while two towering iron censers hiss thin ribbons of pale calming fog across the floor.",
  "Standing calmly at the lectern is Warden Thaddeus Loom. Gaunt, ramrod-straight, iron-grey uniform pressed to a razor crease, brass spectacles catching the white light. He does not flinch when the doors bang open. He calmly closes his leather binder, adjusts his cuffs, and remarks in a flat, cultured baritone that Iron-Belch Hold was an undisciplined relic—and that broken warriors make far more obedient citizens than dead ones.",
  "With one sharp gesture, Loom draws a narrow, weighted steel baton from beneath his coat as his Senior Compliance Therapist raises a rune-etched silver bell and two disciplined Committee Orderlies lock shields across the stage steps. Say how you go in; the battle starts on ten-foot squares when this night resolves."
],
  quote: {"who":"Warden Thaddeus Loom","text":"“You are late, Champion. Unsurprising, given your record. Take your seats—your adjustment begins now.”"},
  gmNote: "Staging scene (no checks): say how you go in; the fight starts when this night resolves (after.startBattle), then round 1 is calm_06_seminar_amphitheater_r1. Curved tiered stone benches along [5..8, 1..2] and [5..8, 8..9] (half cover; elevated by 5 ft), raised wooden lecture stage x = 10..13, y = 2..7, two towering Iron Sedative Censers at [10,2] and [10,7] (any hero ending their turn within 10 ft of an active censer makes a DC 12 Constitution save or loses 10 ft of speed until next turn; each censer AC 12, 12 HP, shatters when struck). Foes: Warden Thaddeus Loom (Knight chassis, boss, AC 14; Knight chassis has 52 HP; GM ruling (Wes, Dec 21 2026): set Warden Thaddeus Loom to 84 HP when the boss fight opens). Gorlock’s club mastery (GM ruling, Wes asked Dec 21 2026): if “club” is not yet in Gorlock (hero-p2) choices.masteries after the branch fight, add it by a logged GM ruling before this boss fight opens, keeping his other masteries, so the Skull-Thumper’s Slow applies. Senior Compliance Therapist at [11,3], two Committee Orderly Enforcers at [10,4] and [10,6]. Zero enemies can Dash-reach the back line Turn 1. Conditional reinforcement: if calm_clan_awake < 2 (fewer than two of calm_clan_awake_1, calm_clan_awake_2, calm_clan_awake_pit), start CALM_06_BOSS_FIGHT_WITH_GUARD instead, which adds the Brainwashed Clan Guard at [10,5]; otherwise the guard rips off his Committee armband and walks off the stage. If calm_schedule_memo was set in calm_04, the Senior Compliance Therapist starts surprised on Round 1 (GM ruling). If calm_bram_honed is set, everyone deals +1 damage on their first hit. On victory: 160 gp total (40 gp each) from Warden Loom’s locked Committee payroll case, plus Commissar #2’s Wax-Sealed Dispatch (calm_commissar2_dispatch, slotless quest item; hooks Main Quest 3). If Loom drops, he stays composed to the end. If the party skipped Branch A, they unlock Bram the Iron-Bender from the forge immediately afterward. Next scene: calm_07_forge_rekindled.",
  moves: [
    { id: "loom", label: "Take the fight to Warden Thaddeus Loom on his command stage", tags: ['fight'], hint: "Weighted steel baton, two swings, and a Leadership aura.",
      success: { text: "You take the fight to Warden Thaddeus Loom on his command stage.", effects: [] } },
    { id: "censers", label: "Shatter the Iron Sedative Censers before the calming fog slows everyone down", tags: ['fight'], hint: "Each censer has AC 12 and 12 HP.",
      success: { text: "You shatter the Iron Sedative Censers before the calming fog slows everyone down.", effects: [] } },
    { id: "therapist", label: "Drop the Senior Compliance Therapist and her silver bell", tags: ['fight'], hint: "She casts Hold Person, Command and Spiritual Weapon.",
      success: { text: "You drop the Senior Compliance Therapist and her silver bell.", effects: [] } },
  ],
  freeDc: 14, absentText: 'Stays with the party and readies for the fight. No roll.',
  after: { effects: [], startBattle: CALM_06_FIGHT_START },
  next: "The battle begins (calm_06_seminar_amphitheater_r1).",
};
export const CALM_06_ROUND_SCENES = Array.from({ length: CALM_ROUNDS }, (_, i) => {
  const r = i + 1;
  return {
    id: "calm_06_seminar_amphitheater" + '_r' + r, adventure: 'a1', quest: CALM_QUEST_ID, battle: true, title: r === 1 ? "Dungeon Room 4: The Mandatory Seminar (Boss)" : "Dungeon Room 4: The Mandatory Seminar (Boss) (cont.)", place: "Iron-Belch Hold · The Upper Council Amphitheater", bg: 'underground', time: "Night",
    prose: r === 1 ? ["The fight (Dungeon Room 4: The Mandatory Seminar (Boss)) begins on ten-foot squares. The tiered stone benches, the raised lecture stage and the hissing Iron Sedative Censers are still in place, and Warden Thaddeus Loom, his Senior Compliance Therapist and the Committee Orderly Enforcers are still holding the stage.", 'Set where you move, what you do, and a standing order for when things go wrong. One round plays tonight, then the table stops for new orders.'] : ['The fight (' + "Dungeon Room 4: The Mandatory Seminar (Boss)" + ') goes on. The table has stopped for new orders: set where you move, what you do, and a standing order for when things go wrong. The fight picks up where it stopped and plays to the end of that round, then the table stops again.'],
    ...(r === 1 ? { quote: {"who":"Warden Thaddeus Loom","text":"“You are late, Champion. Unsurprising, given your record. Take your seats—your adjustment begins now.”"} } : {}),
    moves: [], freeDc: 14, absentText: 'Fights on their preset stance.',
    after: { victory: {"effects":[{"cid":"story","flag":"calm_06_seminar_amphitheater_cleared","flagText":"Dungeon Room 4: The Mandatory Seminar (Boss) is cleared"}]} },
    next: "The fight goes on. Orders for the next round are due after this one resolves. When it is won: calm_07_forge_rekindled.",
  };
});

export const CALM_04_HARMONY_HALL_SCENE = {
  id: 'calm_04_harmony_hall', adventure: 'a1', quest: CALM_QUEST_ID, title: 'Dungeon Room 2: The Hall of Affirmations (Majority-Vote Split)', place: 'Iron-Belch Hold \u00b7 The Rebranded Great Hall', bg: 'underground', time: 'Morning',
  prose: [
    'Previously: The party smashed through the Serenity Courtyard, knocking the aggressive tranquility out of the Wellness Coaches and sending the Senior Calmness Facilitator sprawling into his own gravel garden.',
    'Inside the old Iron-Belch Great Hall, the mammoth battle-trophies and charred feasting tables have been draped in grey canvas. Hanging in their place are tidy bulletin boards reading EMPATHY QUOTAS and REPORT UNAPPROVED GRUNTING. A handful of dazed Iron-Belch clan youths sit slumped on wooden stools, blinking sluggishly as the fresh air from the smashed courtyard clears the incense from their heads.',
    'At the far end of the hall, two iron-bound archways split the retreat. To the left, the muffled clang of a hammer and a string of creative dwarven-grade profanity drifts out of The Confiscated Forge, where Bram the Iron-Bender is locked up beside the clan\u2019s seized weapons. To the right, loud rhythmic clapping and miserable groans echo from The Trust-Fall Pit\u2014the clan\u2019s old blood-ring, now lined with thick mattresses where captured warriors are being forced to fall backward into each other\u2019s arms.',
    'Pinned to a brass clipboard beside the central pillar is Warden Thaddeus Loom\u2019s daily seminar itinerary, stamped with the Committee\u2019s wax circle.',
  ],
  quote: { who: 'Bram the Iron-Bender (shouting through the left forge grate)', text: '\u201cIs that Gorlock out there?! If you stand around deciding which door to open until Tuesday, I swear on the anvil I\u2019m melting down your shield myself!\u201d' },
  gmNote: 'Story night (no checks). BRANCHING (Wes, Dec 21 2026: keep the storyboard’s majority vote): the left/right split resolves by majority vote. left_forge -> calm_05a_confiscated_forge; right_pit -> calm_05b_trust_fall_pit; itinerary -> sets calm_schedule_memo (Senior Compliance Therapist surprised on Round 1 of calm_06) and the scene stays open next night so the party can vote Left vs. Right; no majority (tie) -> stay on calm_04_harmony_hall and vote again. Optional Short Rest (NO Long Rest yet, 1 of 2 dungeon battles complete) Trivia #2: "When George Costanza\u2019s father felt his blood pressure spiking to lethal levels, what two-word relaxation mantra did he scream at the top of his lungs?" Pass ("Serenity now!"): each hero regains 2d4 + 2 HP and gains +2 to initiative for the rest of the retreat. Fail (any other answer; trivia failure damage kept): each hero takes 5 psychic damage and loses 5 ft of walking speed on Round 1 of the next fight.',
  moves: [
    { id: 'left_forge', label: 'Take the left archway into the Confiscated Forge to free Bram and grab the clan\u2019s heirloom war-club', tags: ['fight'], hint: 'Branch A (calm_05a_confiscated_forge): Bram freed early and the clan\u2019s steel.',
      success: { text: 'Majority vote sends the party left into the hot, soot-blackened smithy to break Bram out and reclaim the clan\u2019s steel.', effects: [{ cid: 'story', flag: 'calm_vote_forge', flagText: 'voted for Branch A: the Confiscated Forge' }] } },
    { id: 'right_pit', label: 'Take the right archway into the Trust-Fall Pit to shatter the re-education drill and rally the clan warriors', tags: ['fight'], hint: 'Branch B (calm_05b_trust_fall_pit): the clan warriors wake up (calm_clan_awake +1).',
      success: { text: 'Majority vote sends the party right into the padded brawling pit to wake the rest of Iron-Belch Hold up for good.', effects: [{ cid: 'story', flag: 'calm_vote_pit', flagText: 'voted for Branch B: the Trust-Fall Pit' }] } },
    { id: 'itinerary', label: 'Grab Warden Loom\u2019s seminar itinerary and quiz the half-awake clan youths on his room layout first', tags: ['choice'], hint: 'Sets calm_schedule_memo; the scene stays open next night so the party can vote Left vs. Right.',
      success: { text: 'Majority vote uncovers Loom\u2019s exact amphitheater routine\u2014catching his Senior Compliance Therapist off-guard when the boss fight opens.', effects: [{ cid: 'story', flag: 'calm_schedule_memo', flagText: 'the party learned Loom\u2019s amphitheater routine (Senior Compliance Therapist off-guard in the boss fight)' }] } },
  ],
  freeDc: 14, absentText: 'Stands between the two archways with the others and goes along with the table\u2019s pick. No roll.',
  after: { effects: [] },
  next: 'The split is decided between the Confiscated Forge (calm_05a_confiscated_forge) and the Trust-Fall Pit (calm_05b_trust_fall_pit); if there is no decision, the party stays in the Hall of Affirmations (calm_04_harmony_hall).',
};

export const CALM_07_FORGE_REKINDLED_SCENE = {
  id: 'calm_07_forge_rekindled', adventure: 'a1', quest: CALM_QUEST_ID, title: 'Iron and Ale', place: 'Iron-Belch Hold & The Leaking Tankard II \u00b7 Teslandia', bg: 'tavern', time: 'Evening', shop: 'tankard', magsBar: true,
  prose: [
    'Previously: On the amphitheater stage, the four heroes shattered the sedative censers, broke Warden Thaddeus Loom\u2019s re-education command, and pulled a wax-sealed dispatch from Commissar #2 off his lectern.',
    'Within an hour, the pastel sage banners are burning in a glorious bonfire in the middle of Iron-Belch courtyard. Uncle Grut has traded his linen tunic back for scarred leather, Cousin Kragga is loudly arm-wrestling anyone who stands still, and the entire clan raises battered mugs to hail Gorlock as the rightful Champion of the Hold\u2014even if Kragga still insists on timing how long it takes him to pick his chair at the victory feast.',
    'Down at the smithy, Bram the Iron-Bender packs up his finest hammers, tongs, and masterwork moulds. With the clan safely back in Kragga\u2019s capable hands and Committee tax-collectors sure to keep hunting the borderlands, Bram declares he is hauling his anvil south to the Teslandia Guild Hall\u2014right alongside Tally Brisk\u2019s store\u2014so real fighters in the last free kingdom never run short of properly forged steel.',
    'Two days later, the doors of The Leaking Tankard II swing wide to the smell of fresh forge-smoke and roasted meat. Mags pours four tall tankards, Splurt slides over a clean rag with his old grin back, and Bram unveils four freshly tempered pieces of gear hammered specifically for the crew who brought the Hold back to life.',
  ],
  quote: { who: 'Bram the Iron-Bender', text: '\u201cGuild store sells rope and tin pans. Starting tomorrow, Teslandia\u2019s got a real smithy\u2014bring me coin and monster hide, and I\u2019ll forge you steel that puts the Committee in the ground.\u201d' },
  gmNote: 'Story night (no checks). Epilogue rewards: 400 gp total (100 gp each; the storyboard\u2019s battle rewards of 120 + 120 + 160 gp are separate, so the quest pays 800 gp as written (Wes, Dec 21 2026: keep all gold rewards as written); its closing line says "Total Quest Gold Verified: 400 gp"). Tailored items: Gorlock (hero-p2) Champion\u2019s Slow-Cooker Cinch (calm_champions_slow_cooker_cinch, belt); Biggus (hero-p1) Mantle of the Unbent Knee (calm_mantle_of_the_unbent_knee, cloak); Boobington (hero-p3) Bram\u2019s Smelter-Band (calm_brams_smelter_band, ring); Y\u00e4est (hero-p4) Headband of the Unquiet Crowd (calm_headband_of_the_unquiet_crowd, head). Permanent Guild Hall unlock: Bram\u2019s Anvil & Mastery (set calm_bram_forge_unlocked). Level 5 milestone if earned.',
  moves: [
    { id: 'kragga_chief', label: 'Name Cousin Kragga acting War-Chief of Iron-Belch Hold and claim a permanent champion\u2019s table at the Tankard', tags: ['talk'], hint: 'The clan watches the northern border road for Teslandia.',
      success: { text: 'Kragga booms with pride, Mags reserves the sturdier booth by the hearth, and the clan swears to watch the northern border road for Teslandia.', effects: [] } },
    { id: 'dispatch', label: 'Hand Commissar #2\u2019s sealed dispatch over to Mags and Abbot Tallymere to start tracking the next Anchor', tags: ['choice'], hint: 'Unlocks the trail toward Main Quest 3.',
      success: { text: 'Mags\u2019s smile fades into steel as she pins the Committee seal beside Harold\u2019s urn, unlocking the trail toward Main Quest 3.', effects: [{ cid: 'story', flag: 'calm_mq3_hook', flagText: 'the trail toward Main Quest 3 is unlocked' }] } },
    { id: 'dice_bram', label: 'Challenge Bram to a celebratory dice game with Gorlock\u2019s lucky set before his Guild Hall forge opens', tags: ['choice'], hint: 'A standing clan discount at Bram\u2019s new forge.',
      success: { text: 'Gorlock actually rolls before midnight, Bram loses his shirt and laughs himself hoarse, and the smith promises the party a standing 10% clan discount at his new Guild Hall forge.', effects: [{ cid: 'story', flag: 'calm_bram_discount', flagText: 'Bram promised a standing 10% clan discount at his Guild Hall forge' }] } },
  ],
  freeDc: 14, absentText: 'Raises a tankard to Iron-Belch Hold and Bram\u2019s new forge. No roll.',
  after: { effects: [{ quest: { id: CALM_QUEST_ID, status: 'done', title: CALM_QUEST_TITLE } }, { cid: 'story', flag: 'calm_bram_forge_unlocked', flagText: 'Bram\u2019s Anvil & Mastery is permanently open at the Teslandia Guild Hall' }] },
  next: 'The Camp of Unreasonable Calm is finished, and Bram\u2019s forge is open at the Teslandia Guild Hall.',
};

export const CALM_SCENES = [CALM_01_TANKARD_NOTICE_SCENE, CALM_02_WELLNESS_ROAD_SCENE, CALM_03_SCENE, ...CALM_03_ROUND_SCENES, CALM_04_HARMONY_HALL_SCENE, CALM_05A_SCENE, ...CALM_05A_ROUND_SCENES, CALM_05B_SCENE, ...CALM_05B_ROUND_SCENES, CALM_06_SCENE, ...CALM_06_ROUND_SCENES, CALM_07_FORGE_REKINDLED_SCENE];
