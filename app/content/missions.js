// BoG V · Current Missions, Teslandia guild-hall board stock, and write-in suggestions.
// Derived from content + existing story flags / story.quests. No new save fields.
import { questBoard } from './sidequests.js';
import { GUILD_QUEST_XP, QUEST_XP_NIGHT } from '../../engine/src/character.js';

export const SIDE_QUEST_CAP = 2;
export const GUILD_SHOP_ID = 'capital'; // The Guildhall Bazaar, Teslandia · the capital
export const MAIN_QUEST_ID = 'harold_urn';
// Done only when a future resolve sets this flag. The older harold_urn flag is lore, not "recovered".
export const MAIN_QUEST_DONE = 'urn_recovered';

export const MAIN_QUEST = {
  id: MAIN_QUEST_ID,
  kind: 'main',
  title: "Harold's Urn",
  pitch: "Recover Harold's urn from Commissar Gulpwell's office at the counting hall in Thimbleby before it's melted down. Comptroller Tally Brisk signs every page under him.",
  place: 'Thimbleby \u00b7 the counting hall',
  writeIn: "Scout the counting hall from the square and look for a way at Harold's urn in Gulpwell's office before it is melted down.",
};

// Main Quest 2 (Wes, Dec 5 2026: "When we get back to mags bar, I want to be able to accept main quest 2 if we want to ... Make the
// option clear it would start the main quest, though, so we don't accidentally start it. If the group wants to keep doing side quests
// then so be it."). Turned on Dec 5 2026 after Wes approved the MQ2 Travel and Dungeon Pages ("You can turn it on").
// Nothing here writes to the save. The offer is a "Tonight" Idea that only fills the write-in box; MQ2 starts only when the GM resolves
// a night in which the table chose it, by applying MQ2_START_EFFECTS (an existing quest effect on story.quests, like any board job).
export const MQ2_OFFER_LIVE = true; // on after Wes approved the MQ2 Pages, Dec 5 2026
export const MAIN_QUEST_2_ID = 'splurt_rescue';
export const MAIN_QUEST_2 = {
  id: MAIN_QUEST_2_ID,
  kind: 'main',
  title: "Where's Splurt?",
  pitch: 'Find out where Splurt went, and bring him home to the Leaking Tankard II.',
  place: 'The Leaking Tankard II \u00b7 the capital',
  writeIn: 'We go after Splurt.',
};
export const MQ2_OFFER_LABEL = 'Ask Mags about Splurt \u2014 STARTS MAIN QUEST 2';
export const MQ2_OFFER_TEXT = 'Ask Mags about Splurt. (This STARTS MAIN QUEST 2: we would leave the side jobs and go after him.)';
export const MQ2_OFFER_HINT = 'Picking this starts Main Quest 2, the road to Splurt. Pick anything else, or write your own, to keep doing side jobs.';
export const MQ2_START_EFFECTS = [{ quest: { id: MAIN_QUEST_2_ID, status: 'started', title: MAIN_QUEST_2.title } }];
// Mags's bar is the Leaking Tankard II. A content-only scene.magsBar flag also counts. Nothing is written to the save.
export function atMagsBar(scene = {}) {
  if (scene && scene.magsBar === true) return true;
  return /leaking tankard|mags\u2019?'?s (bar|tavern)/i.test(`${scene?.place || ''} ${scene?.title || ''}`);
}
export function mq2Status(story = {}) {
  return story?.quests?.[MAIN_QUEST_2_ID]?.status || (story?.flags?.urn_recovered ? 'offered' : 'locked');
}
// The MQ2 offer appears on a non-battle night at Mags's bar, after Harold's urn is recovered and before MQ2 has started.
export function mq2OfferIdea(story = {}, scene = {}, { live = MQ2_OFFER_LIVE } = {}) {
  if (!live || !scene || scene.battle || !atMagsBar(scene)) return null;
  if (mq2Status(story) !== 'offered') return null;
  return { id: 'mq2:offer', kind: 'idea', missionId: MAIN_QUEST_2_ID, mission: 'Tonight', label: MQ2_OFFER_LABEL, hint: MQ2_OFFER_HINT, text: MQ2_OFFER_TEXT, startsMainQuest: true };
}
export function isMq2OfferText(text) { return String(text || '').trim() === MQ2_OFFER_TEXT; }

// Guild battle jobs (Wes, Nov 28 2026): five board quests that each end in a fight under the Night 20 combat rules
// (10-ft squares, enemy AC Easy 8 / Medium 10 / Hard 13, attack bonuses floor at +0, one round per lock).
// Night 1 is a short prep scene (three skill moves, 25 XP on a success) whose resolve starts the fight; the next night
// plays round 1, and a new night follows each round until it ends. Foes are SRD templates with name overlays, sized for the
// 4-hero level-3 party (about 2 to 3 rounds). A win pays the foes' XP (+50% guild battle bonus from Night 55 on, see
// engine BATTLE_XP_BOOST), the foes' purses, a guild bounty, and two rolls on the engine's BOARD_TABLE (low-level enchanted gear).
// Enemy AC from Night 67 on (engine ENEMY_AC_V3, by hit rate for a +5 party attacker): side-board 'Easy' foes 70% = AC 12, main-quest foes 65% = AC 13,
// bosses 60% = AC 14, and acAdj (-1/0/+1) varies it by enemy type. The three unplayed board jobs below are tagged Easy: Foreman Garrow AC 12, the
// Lookout and Crew Hands AC 11 (melt_day); Clerk-Armor and Letter-Opener AC 12, Pen-Wiper AC 11 (day_book); Cellar Spider AC 12, Cellar Rats AC 11 (cellar_rats).
// Fights already played (Nights 1-66) keep their stored AC.
export const BATTLE_JOB_BOARD_ROLLS = 2;
export const BATTLE_JOB_ROUNDS = 6; // continuation scenes available per fight (the GM opens the next one each night)
const bounty = cp => ({ coin: cp, who: 'party', why: 'guild bounty' });
const PARTY_POS = [[2, 3], [2, 4], [2, 5], [1, 4]];
export const BATTLE_JOBS = {
  melt_day: {
    prep: { time: 'Evening', bg: 'city',
      prose: ['The guild assay annex keeps the seized plate in a strongroom behind one night door and one night clerk, and at dawn the melt crew lights the furnace. Someone on the capital market has noticed how thin the night watch is. A foreman who used to work the furnace has been seen counting the annex windows.',
        'Tonight is for getting the annex ready. The fight, if it comes, starts at first light, in the stacks between the strongroom and the furnace yard.'],
      quote: { who: 'The assay annex night clerk', text: '\u201cThe plate is condemned, the door is locked, and the watch is me. I would like very much for that to change.\u201d' },
      moves: [
        { id: 'watch', label: 'Watch the annex windows from across the street', skill: 'perception', hint: 'See who has been counting windows.', edge: 'the crew has been seen casing the windows' },
        { id: 'rekey', label: 'Re-pin the strongroom lock so a copied key will not turn', skill: 'sleight_of_hand', hint: 'A good lock costs a thief a minute.', edge: 'the strongroom lock was re-pinned' },
        { id: 'clerk', label: 'Talk the night clerk into leaving every lamp lit', skill: 'persuasion', hint: 'Thieves hate a bright room.', edge: 'the annex lamps are all lit' },
      ] },
    fight: { name: 'The Melt Day', place: 'Teslandia \u00b7 the guild assay annex', bg: 'city', time: 'Dawn',
      map: { w: 12, h: 9, terrain: { '5,2': 'difficult', '5,6': 'difficult' } },
      foes: [
        { monster: 'tough', name: 'Foreman Garrow', pos: [7, 4], uid: 'garrow', tier: 'Easy', acAdj: 0, defeatText: 'Foreman Garrow sits down hard on a crate of condemned spoons and puts his hands up.' },
        { monster: 'scout', name: 'Furnace-Yard Lookout', pos: [8, 2], uid: 'lookout', tier: 'Easy', acAdj: -1, defeatText: 'The lookout comes down off the gantry a good deal faster than she went up.' },
        { monster: 'bandit', name: 'Crew Hand', pos: [6, 3], uid: 'hand1', tier: 'Easy', acAdj: -1, defeatText: 'The crew hand drops his sack of spoons and runs out of ideas.' },
        { monster: 'bandit', name: 'Crew Hand', pos: [6, 5], uid: 'hand2', tier: 'Easy', acAdj: -1, defeatText: 'The second crew hand sits on his sack and lets the guild have the rest.' } ],
      opening: ['Previously: Boobington\u2019s watch across the street caught the crew casing the windows, Biggus and Gorlock could not talk the night clerk into leaving the lamps lit, and Y\u00e4est\u2019s song did not win the yard dogs over.',
        'It is first light at the guild assay annex, and the crew came in through the furnace yard instead of the night door. Foreman Garrow is at the strongroom with his crew, and a lookout has taken the gantry over the stacks.',
        'It is a short, ugly fight in a room that smells of hot lead. Set where you move, what you do, and a standing order for when things go wrong.'],
      previously: { 3: 'Previously: Foreman Garrow and both crew hands are down, Yäest took a mace hit on the way and is at 24 of 27, and only the lookout is left on the gantry, hurt to 5 of 16, with Biggus still holding Bless on Gorlock, Boobington and Yäest.', 2: 'Previously: Yäest\u2019s mockery and Boobington\u2019s Scorching Ray dropped the first crew hand, Foreman Garrow is hurt to 13 of 32 and standing next to Gorlock, Biggus has Bless on Gorlock, Boobington and Yäest, and the lookout on the gantry and the second crew hand are still untouched.' },
      quote: { who: 'Foreman Garrow', text: '\u201cIt is going in the melt anyway. We are only moving the melt a little to the left.\u201d' },
      victory: 'The crew is bound with assay twine, the plate stays in the strongroom, and the annex clerks hold a very small celebration with the lamps finally turned up.' },
    xp: 250, bountyCp: 1000,
    hook: 'Someone has been counting the windows of the guild assay annex, and seized plate melts at dawn.',
    pitch: 'Stand watch over the seized plate in the annex the night before the melt, and stop whoever comes for it.',
    writeIn: "I'll take the annex watch job: guard the seized plate the night before the melt and stop whoever comes for it.",
    place: 'Teslandia \u00b7 the guild assay annex' },
  hold_marks: {
    prep: { time: 'Afternoon', bg: 'city',
      prose: ['Someone is chalking official-looking hold-marks on honest wagons in the guild yard, and two grain carters have already lost a week to a hold that no clerk ever wrote. The marks are good. The hand behind them is better than anyone in the yard likes.',
        'Tonight is for working out whose hand it is and which of the yard guards is taking money to look away. The forger is expected back at dusk tomorrow, and the guards will be with him.'],
      quote: { who: 'A guild yard carter', text: '\u201cThe chalk says hold. The clerk says he never wrote it. The wagon says nothing, and it is my wagon.\u201d' },
      moves: [
        { id: 'hand', label: 'Compare the chalk marks against the guild stamp book', skill: 'investigation', hint: 'A forger has habits.', edge: 'the forger\u2019s hand is known' },
        { id: 'guard', label: 'Watch the yard guards and see which one is not looking', skill: 'insight', hint: 'Bought men look away on a schedule.', edge: 'the bought guards are marked' },
        { id: 'loft', label: 'Spend the night in the wagon-loft, quiet and out of sight', skill: 'stealth', hint: 'See the forger come in before the forger sees you.', edge: 'the party holds the wagon-loft' },
      ] },
    fight: { name: 'False Hold-Marks', place: 'Teslandia \u00b7 the guild yard', bg: 'city', time: 'Dusk',
      map: { w: 12, h: 9, terrain: { '4,2': 'wall', '4,6': 'wall', '7,7': 'difficult' } },
      foes: [
        { monster: 'spy', name: 'The Chalk Hand', pos: [8, 4], uid: 'chalk', tactics: { flee: true }, defeatText: 'The Chalk Hand drops the chalk, then the ledger, then the act, and sits down in the yard.' },
        { monster: 'guard', name: 'Bought Guard', pos: [6, 3], uid: 'guard1', defeatText: 'The bought guard takes off his badge and hands it over like a man returning a coat.' },
        { monster: 'guard', name: 'Bought Guard', pos: [6, 5], uid: 'guard2', defeatText: 'The second bought guard decides this is not worth what he was paid.' },
        { monster: 'bandit', name: 'Yard Hand', pos: [7, 2], uid: 'yard1', defeatText: 'The yard hand leaves his chalk bucket where it fell.' } ],
      previously: { 5: 'Previously: Boobington\u2019s Scorching Ray dropped the Chalk Hand, and only the Yard Hand (2 of 11) is still standing in the guild yard.', 4: 'Previously: both Bought Guards are down, the Chalk Hand cut Biggus to 6 before he healed back up, Yäest\u2019s Suggestion never cast, and Boobington still has his turn to take in round 2.', 3: 'Previously: Boobington\u2019s Ice Knife missed the Chalk Hand, but its frost burst caught Biggus (9 cold, Shield of Faith lost) and the Yard Hand (2 of 11 left); one Bought Guard is down, the other has 6, and the Chalk Hand is unhurt.', 2: 'Previously: the forger and his crew met the party in the guild yard at dusk, one Bought Guard fell to Gorlock and Biggus, the other is hurt, Biggus holds the gap at E4, and Boobington has yet to take his turn.' },
      opening: ['Previously: Biggus sprinted the yard and mostly learned that paladins are noticed, but an invisible Boobington trailed the forger and a disguised Yäest found the two bought guards at the east gate, so the party knows whose hand it is and who looks away.',
        'Dusk settles on the guild yard, and the forger came in the way the yard guards were paid to let him. The Chalk Hand stands among the wagons with a ledger under one arm, two bought guards in front of him and a yard hand with a bucket behind.',
        'It is a fight between hay carts and chalk dust. Set where you move, what you do, and a standing order for when things go wrong.'],
      quote: { who: 'The Chalk Hand', text: '\u201cIt is a perfectly valid hold. I wrote it myself, for a good reason, which is money.\u201d' },
      victory: 'The Chalk Hand and the bought guards are in the yard cells before the lamps are lit, and the carters get their wagons and an apology in the same breath.' },
    xp: 275, bountyCp: 1000,
    hook: 'Someone is chalking official hold-marks on honest wagons in the guild yard, and the yard guards are not looking.',
    pitch: 'Find the forger and the guards who look away, then catch them in the yard when they come back.',
    writeIn: "I'll take the hold-marks job: find the forger in the guild yard and catch him when he comes back.",
    place: 'Teslandia \u00b7 the guild yard' },
  day_book: {
    prep: { time: 'Afternoon', bg: 'city',
      prose: ['Previously: the temple of Waukeen identified the party\u2019s potions for 10 gp after Biggus haggled, Boobington learned his pouch of dust was Dust of Disappearance, and the table took the Walking Day-Book off the guild board, two votes to one, with the Melt Day left pinned.',
        'A clerk\u2019s day-book walked out of the guild annex last week and has been seen since, a long way from its shelf, apparently under its own power. The annex keeps a back stack of old filing armor and enchanted letter-openers from a clerk-mage\u2019s tidy-up spell, and every one of them has the same bad habit now: they guard whatever they are standing next to.',
        'Tonight is for tracking the day-book to the annex\u2019s dusty back stacks and working out what the tidy-up spell actually did. The stacks come alive after the last bell tomorrow.'],
      quote: { who: 'A guild annex clerk', text: '\u201cThe tidy-up spell was only meant to put things back. Nobody told it where \u2018back\u2019 was.\u201d' },
      moves: [
        { id: 'ward', label: 'Read the half-faded tidy-up ward on the stack door', skill: 'arcana', hint: 'Old clerk magic is mostly bureaucracy.', edge: 'the tidy-up ward has been read' },
        { id: 'ink', label: 'Follow the ink trail the day-book left across the annex floor', skill: 'investigation', hint: 'A book leaves a trail.', edge: 'the ink trail leads straight to the stacks' },
        { id: 'prop', label: 'Wedge the stack door so it opens inward, quietly', skill: 'athletics', hint: 'Go in under your own terms.', edge: 'the stack door is wedged open' },
      ] },
    fight: { name: 'The Walking Day-Book', place: 'Teslandia \u00b7 the guild annex back stacks', bg: 'city', time: 'Evening',
      map: { w: 12, h: 9, terrain: { '5,1': 'wall', '5,2': 'wall', '5,6': 'wall', '5,7': 'wall', '8,4': 'difficult' } },
      foes: [
        { monster: 'animated_armor', name: 'The Clerk-Armor', pos: [8, 3], uid: 'clerkarmor', tier: 'Easy', acAdj: 0, defeatText: 'The Clerk-Armor folds up with a long clerical sigh, and a day-book slides out from under its breastplate.' },
        { monster: 'animated_flying_sword', name: 'Letter-Opener', pos: [7, 5], uid: 'opener', tier: 'Easy', acAdj: 0, defeatText: 'The letter-opener clatters to the floor, unopened to the last.' },
        { monster: 'homunculus', name: 'Pen-Wiper', pos: [9, 5], uid: 'penwiper', tier: 'Easy', acAdj: -1, defeatText: 'The pen-wiper goes still, mid-flap, on top of the day-book.' } ],
      opening: ['Previously: Biggus followed the ink trail to the stack door, Gorlock wedged the door open on the party\u2019s terms, Y\u00e4est\u2019s new friend the annex rat led him to the same door, and Boobington could make nothing of the faded tidy-up ward.',
        'The back stacks of the guild annex come alive after the last bell. A suit of filing armor stands over a day-book that is plainly trying to leave, a letter-opener hovers with the air of a very small guard, and an ink-stained homunculus the clerks call the pen-wiper keeps flapping between them.',
        'It is a fight in the aisles, between shelves that do not want to be knocked over. Set where you move, what you do, and a standing order for when things go wrong.'],
      quote: { who: 'The Clerk-Armor', text: '\u201cNO ONE LEAVES WITH A DAY-BOOK THAT HAS NOT BEEN SIGNED OUT.\u201d' },
      victory: 'The day-book is home on its shelf, the stack door is shut, and the clerks have already begun to form a committee about the tidy-up spell.' },
    xp: 260, bountyCp: 800,
    hook: 'A clerk\u2019s day-book has walked out of the guild annex and its old filing armor is guarding it.',
    pitch: 'Follow the day-book to the annex\u2019s back stacks and take it back from whatever the tidy-up spell woke up.',
    writeIn: "I'll take the day-book job: follow the walking day-book to the annex stacks and take it back.",
    place: 'Teslandia \u00b7 the guild annex' },
  cellar_rats: {
    prep: { time: 'Afternoon', bg: 'underground',
      prose: ['Previously: three of the four chose Something Under the Bazaar off the guild board, Boobington won the unidentified dust and potion, Yäest got a stall-keeper\u2019s guess about them, and Biggus stocked up on rations and bullets.',
        'Three stall cellars under the Guildhall Bazaar have lost their stock in a week, and the stall-keepers say the cellars are full of scratching. The Bazaar steward would like it dealt with before the next market day, quietly, because customers dislike the word \u201cspider\u201d.',
        'Tonight is for working out what is actually down there, and how to get a party of four and a lot of barrels into the cellar without bringing the Bazaar down on everyone.'],
      quote: { who: 'The Bazaar steward', text: '\u201cThere is a small matter below the stalls. Small is the word I would like you to keep using.\u201d' },
      moves: [
        { id: 'webs', label: 'Read the webbing and the droppings at the cellar stair', skill: 'nature', hint: 'Tell how many, and how big.', edge: 'the nest has been read' },
        { id: 'barrels', label: 'Shift the stacked barrels so the cellar stair opens wide', skill: 'athletics', hint: 'More room to swing a weapon.', edge: 'the cellar stair is cleared' },
        { id: 'scratch', label: 'Follow the scratching through the cellars with a shuttered lantern', skill: 'perception', hint: 'It should lead to the nest.', edge: 'the nest has been found' },
      ] },
    fight: { name: 'Something Under the Bazaar', place: 'Teslandia \u00b7 the Bazaar cellars', bg: 'underground', time: 'Night',
      map: { w: 12, h: 9, terrain: { '5,3': 'difficult', '5,5': 'difficult', '6,1': 'wall', '6,7': 'wall' } },
      foes: [
        { monster: 'giant_spider', name: 'The Cellar Spider', pos: [8, 4], uid: 'spider', tier: 'Easy', acAdj: 0, defeatText: 'The cellar spider curls up under a barrel with a last, offended click.' },
        { monster: 'giant_rat', name: 'Cellar Rat', pos: [6, 3], uid: 'rat1', tier: 'Easy', acAdj: -1, defeatText: 'The first cellar rat bolts for the wall and does not make it.' },
        { monster: 'giant_rat', name: 'Cellar Rat', pos: [6, 5], uid: 'rat2', tier: 'Easy', acAdj: -1, defeatText: 'The second cellar rat goes the way of the first.' },
        { monster: 'giant_rat', name: 'Cellar Rat', pos: [7, 6], uid: 'rat3', tier: 'Easy', acAdj: -1, defeatText: 'The last cellar rat gives up and looks very much like a rat that wanted to be somewhere else.' } ],
      opening: ['Previously: the urchins and the stall-keepers told the same story, three small scratchers and one big one by the far arch, Biggus paid 5 sp for it, and Boobington re-prepared his spells.',
        'The Bazaar cellars are low and cold and full of stacked barrels. A big spider has webbed the far arch, and three rats the size of dogs are doing the thing rats do when something larger is in charge.',
        'It is a fight between barrels and webs, in the dark. Set where you move, what you do, and a standing order for when things go wrong.'],
      quote: { who: 'The Bazaar steward (from the top of the stair)', text: '\u201cKeep it down. The stalls are open above you.\u201d' },
      previously: { 2: 'Previously: Boobington\u2019s Fire Bolt dropped the first cellar rat, a second rat bit him down to 22, Biggus has Bless on Gorlock, Boobington and Yäest, and the spider and two rats are still closing in through the barrels.', 3: 'Previously: Biggus and Boobington dropped the last two cellar rats, the Cellar Spider is still unhurt up along the north wall, Boobington is at 17 after two more bites, and Bless is still on Gorlock, Boobington and Yäest.' },
      victory: 'The cellars are clear, the barrels are back upright, and the steward is already telling the stalls it was a leaky pipe.' },
    xp: 275, bountyCp: 1200,
    hook: 'Three Bazaar cellars have lost their stock, and the stall-keepers say the cellars are full of scratching.',
    pitch: 'Clear whatever is nesting under the Guildhall Bazaar before the next market day, and keep the word spider out of it.',
    writeIn: "I'll take the Bazaar cellar job: clear whatever is nesting under the Guildhall Bazaar before market day.",
    place: 'Teslandia \u00b7 the Bazaar cellars' },
  grain_wagons: {
    prep: { time: 'Morning', bg: 'forest',
      prose: ['Three guild grain wagons were stopped on the grain road a mile outside Teslandia\u2019s walls and politely relieved of their grain. The raiders left a receipt, which is how the guild knows they are goblins. The guild wants the next convoy to arrive, and the raiders to be stopped, in that order.',
        'Tonight is for riding the wagons out, picking where the road is narrow, and calming the draft horses. The wagon-master takes any hands the party brings, signed on the board or not, and the raiders will come at the narrow point once the convoy reaches it.'],
      quote: { who: 'The guild wagon-master', text: '\u201cThe receipt says \u2018free trade\u2019. I would like to meet the goblin who thinks the road is free.\u201d' },
      moves: [
        { id: 'horses', label: 'Calm the draft horses and park the wagons crosswise', skill: 'animal_handling', hint: 'A wagon-wall is a very good wall.', edge: 'the wagons are parked crosswise' },
        { id: 'road', label: 'Read the road for the narrow point where raiders would wait', skill: 'survival', hint: 'Goblins are not original.', edge: 'the ambush point is known' },
        { id: 'line', label: 'Talk the wagoneers into holding the line instead of running', skill: 'persuasion', hint: 'A brave carter is worth three guards.', edge: 'the wagoneers will hold the line' },
      ] },
    fight: { name: 'The Grain Wagons', place: 'Teslandia \u00b7 the grain road outside the walls', bg: 'forest', time: 'Morning',
      map: { w: 12, h: 9, terrain: { '4,3': 'difficult', '4,5': 'difficult', '6,0': 'wall', '6,8': 'wall' } },
      foes: [
        { monster: 'goblin_boss', name: 'Boss Snagtooth', pos: [8, 4], uid: 'snagtooth', defeatText: 'Boss Snagtooth throws down his receipt book and takes cover behind a grain sack.' },
        { monster: 'goblin_warrior', name: 'Wagon Raider', pos: [6, 3], uid: 'raider1', defeatText: 'The first wagon raider goes over the hedge head first.' },
        { monster: 'goblin_warrior', name: 'Wagon Raider', pos: [6, 5], uid: 'raider2', defeatText: 'The second wagon raider decides the free-trade business was not for him.' },
        { monster: 'goblin_warrior', name: 'Wagon Raider', pos: [7, 6], uid: 'raider3', defeatText: 'The third wagon raider drops his sack of grain and is not seen again.' } ],
      opening: ['Morning on the grain road, a mile out from the capital\u2019s walls. The goblins came out of the hedge at the narrow bend: Boss Snagtooth stands in the road at 8, 4 with a receipt book in one hand and a short sword in the other, and his three wagon raiders are in front of him at 6, 3, 6, 5 and 7, 6. The horses are still skittish, and the spooked wagon has left the road at 3, 4 rough going.',
        'The party is ready for them. Biggus is at 2, 3, Gorlock at 2, 4 and Y\u00e4est at 1, 4. Boobington is hidden in the hedge at 5, 1, ahead of the others and out of sight of the goblins, and he acts first. Y\u00e4est has rigged the trees on both sides of the narrow bend: at the start of round 1 they come down on the raiders. It is a fight around a pair of wagons, on a road with a hedge on both sides. Set where you move, what you do, and a standing order for when things go wrong.'],
      quote: { who: 'Boss Snagtooth', text: '\u201cNothing personal. It is only a toll, and we are the toll.\u201d' },
      victory: 'The grain gets through to Teslandia, the goblins get a long walk with a guild escort, and the wagon-master gets his receipt book back, to everyone\u2019s irritation.' },
    xp: 350, bountyCp: 1500,
    hook: 'Goblin raiders are stopping guild grain wagons a mile outside the capital and leaving receipts.',
    pitch: 'Escort the next grain convoy out of Teslandia and stop the raiders at the narrow bend of the road.',
    writeIn: "I'll take the grain road job: escort the next convoy out of Teslandia and stop the raiders at the narrow bend.",
    place: 'Teslandia \u00b7 the grain road outside the walls' },
};
const BATTLE_ORDER = ['melt_day', 'hold_marks', 'day_book', 'cellar_rats', 'grain_wagons'];
// base XP of a fight and the +50% guild bonus, split four ways (what each hero banks on a win)
export const battleXpEach = (base, heroes = 4) => Math.floor(Math.floor(base * 1.5) / heroes);

// Short 1–2 night jobs for the Teslandia guild board. Authored DCs use the v2 numbers (9/14/19);
// applyDcScale remaps them when a scene is opened (v3: Easy 6 / Medium 11 / Hard 16 from Night 38 on).
export const BOARD_QUESTS = [
  ...BATTLE_ORDER.map(id => { const j = BATTLE_JOBS[id]; const t = { melt_day: 'The Melt Day', hold_marks: 'False Hold-Marks', day_book: 'The Walking Day-Book', cellar_rats: 'Something Under the Bazaar', grain_wagons: 'The Grain Wagons' }[id];
    const gp = j.bountyCp / 100;
    return { id, title: t, nights: 3, span: 'about 3 nights (a prep night, then the fight)', battle: true, place: j.place, hook: j.hook, pitch: j.pitch,
      skill: j.prep.moves[0].skill, dc: 14, word: 'Medium', xp: j.xp, bountyCp: j.bountyCp,
      reward: `a battle \u00b7 ${battleXpEach(j.xp)} XP each (incl. +50%), plus ${GUILD_QUEST_XP} XP each for finishing it \u00b7 ${gp} gp each \u00b7 ${BATTLE_JOB_BOARD_ROLLS} rolls on the guild gear table`,
      writeIn: j.writeIn, needs: 'guild_hall', scenes: [`q_board_${id}`, ...Array.from({ length: BATTLE_JOB_ROUNDS }, (_, i) => `q_board_${id}_f${i + 1}`)] }; }),
  { id: 'late_hours', title: 'Office Hours', nights: 1, place: 'Teslandia \u00b7 a tavern near the guild hall',
    hook: 'A junior guild clerk will talk about the Bazaar if someone buys the next round.',
    pitch: 'Learn when Tally Brisk keeps the guild store, and when the Teslandia board is posted.',
    skill: 'persuasion', dc: 14, word: 'Medium', reward: '25 XP and a clear read on store hours',
    writeIn: "I'll buy a junior guild clerk a drink and learn when Tally keeps the guild store, and when the board is posted.",
    needs: 'guild_hall', scenes: ['q_board_late_hours'] },
  { id: 'short_weights', title: 'Short Weights', nights: 1, place: 'Teslandia \u00b7 the market',
    hook: 'A baker on the capital market swears the guild\'s grain weights come up light.',
    pitch: 'Check the guild\'s grain weights against an honest measure and see who has been shorting the sacks.',
    skill: 'investigation', dc: 14, word: 'Medium', reward: '25 XP and 2 gp',
    writeIn: "I'll check the baker's complaint that the guild's grain weights come up light.",
    needs: 'guild_hall', scenes: ['q_board_short_weights'] },
  { id: 'pump_rights', title: 'The Pump Dispute', nights: 1, place: 'Teslandia \u00b7 the Bazaar well',
    hook: 'Two stalls claim the same hour at the well under the Guildhall Bazaar and are about to come to blows.',
    pitch: 'Settle the well-hour dispute before someone tips a stall into the trough.',
    skill: 'persuasion', dc: 14, word: 'Medium', reward: '25 XP and a quieter Bazaar',
    writeIn: "I'll settle the dispute between the two stalls that both claim the same hour at the Bazaar well.",
    needs: 'guild_hall', scenes: ['q_board_pump_rights'] },
  { id: 'lame_horse', title: 'A Lame Horse in the Yard', nights: 1, place: 'Teslandia \u00b7 the guild yard',
    hook: 'A carter\'s horse went lame in the guild yard and will not take the afternoon post.',
    pitch: 'See to the lame horse, and earn a favor that still keeps the party in the capital.',
    skill: 'medicine', dc: 14, word: 'Medium', reward: '25 XP and a carter\'s favor',
    writeIn: "I'll see to the lame horse in the guild yard and get it standing if I can.",
    needs: 'guild_hall', scenes: ['q_board_lame_horse'] },
  { id: 'night_stamp', title: 'The Dusk Stamp', nights: 1, place: 'Teslandia \u00b7 the guild hall',
    hook: 'A traveler needs a guild stamp before the doors close, and the clerks have already gone in.',
    pitch: 'Get a guild-hall stamp for a traveler before dusk, by asking or by slipping in.',
    skill: 'persuasion', dc: 14, word: 'Medium', reward: '25 XP and 1 gp',
    writeIn: "I'll try to get a guild stamp for the traveler who needs one before the doors close at dusk.",
    needs: 'guild_hall', scenes: ['q_board_night_stamp'] },
]


function sceneTxt(q, part = 1) {
  const dc = q.dc;
  const last = part === q.nights || q.nights === 1;
  const id = q.scenes[part - 1] || (q.scenes[0] + '_2');
  return {
    id, quest: q.id, board: true, adventure: 'a1', title: last && q.nights > 1 ? q.title + ' (finish)' : q.title, place: q.place, bg: /inn/.test(q.place) ? 'tavern' : 'city', time: 'Afternoon',
    prose: [
      part === 1 ? (q.hook + ' ' + q.pitch) : ('The job is still open: ' + q.pitch),
      'This is a short guild-board job in Teslandia\u2019s capital. Harold is already home. Take the job, wrap it in a night or two, and come back to the board when you want another.',
    ],
    quote: { who: 'A guild notice', text: `\u201c${q.title}. ${q.nights === 1 ? 'A day\'s work.' : 'A day or two, no more.'} Pay on proof.\u201d` },
    moves: [
      { id: 'job', label: q.writeIn, check: { skill: q.skill, dc }, success: { text: last ? 'The job comes off, more or less the way a short job should.' : 'You get a solid start on the job. One more short night should finish it.', effects: [{ xp: 25, who: 'self', why: 'guild-board job' }] }, failure: { text: 'It does not come off today, though the notice is still on the board tomorrow.', effects: [] } },
    ],
    freeDc: dc, absentText: 'Stays with the party and keeps an eye on the street.',
    after: { effects: [{ quest: { id: q.id, status: last ? 'done' : 'started', title: q.title } }] },
    next: last ? 'Back to the guild hall, and the board, when they want another short job.' : 'One more short night should finish this, then back to the guild hall.',
  };
}
// A battle job: scene 1 is the prep night (skill moves; its resolve starts the fight), then one scene per round.
// Every fight scene carries the same victory pay-out, so the quest closes on whichever night the last foe falls.
function battleScenes(q) {
  const j = BATTLE_JOBS[q.id]; const f = j.fight;
  const victory = { effects: [
    { quest: { id: q.id, status: 'done', title: q.title } },
    { xp: GUILD_QUEST_XP, who: 'party', why: 'guild quest complete', fromNight: QUEST_XP_NIGHT }, // +100 XP each from Night 67 on
    bounty(j.bountyCp),
    { flag: q.id + '_done', flagText: f.victory },
  ] };
  const loot = { board: BATTLE_JOB_BOARD_ROLLS };
  const startBattle = { name: f.name, kind: 'battle', loot, map: f.map, partyPos: PARTY_POS, foes: f.foes, ...(f.script ? { script: f.script } : {}) };
  const prep = {
    id: q.scenes[0], quest: q.id, board: true, adventure: 'a1', title: q.title, place: j.place, bg: j.prep.bg, time: j.prep.time,
    prose: [...j.prep.prose, 'This is a guild-board job in Teslandia\u2019s capital with a fight at the end of it. Tonight is the prep; the fight starts when this night resolves, and battle orders are due the night after.'],
    quote: j.prep.quote,
    moves: j.prep.moves.map(m => ({ id: m.id, label: m.label, check: { skill: m.skill, dc: 14 }, hint: m.hint,
      success: { text: 'That goes well, and the fight to come will start on better terms.', effects: [{ xp: 25, who: 'self', why: 'job prep' }, { flag: q.id + '_edge_' + m.id, flagText: m.edge }] },
      failure: { text: 'It does not quite come off, though no harm done. The fight will start on the terms it starts on.', effects: [] } })),
    freeDc: 14, absentText: 'Stays with the party and helps carry things. No roll.',
    after: { effects: [{ quest: { id: q.id, status: 'started', title: q.title } }], startBattle },
    next: `Tomorrow: ${f.name}. Battle orders stay open until everyone locks.`,
  };
  const rounds = q.scenes.slice(1).map((id, i) => {
    const r = i + 1;
    return {
      id, quest: q.id, board: true, adventure: 'a1', battle: true, title: r === 1 ? f.name : `${f.name} (cont.)`, place: f.place, bg: f.bg, time: f.time,
      prose: r === 1 ? [...f.opening] : [...(f.previously?.[r] ? [f.previously[r]] : []), `The fight (${f.name}) goes on at ${f.place}. The table has stopped for new orders: set where you move, what you do, and a standing order for when things go wrong. The fight picks up where it stopped and plays to the end of that round, then the table stops again.`],
      ...(r === 1 ? { quote: f.quote } : {}),
      moves: [], freeDc: 14, absentText: 'Fights on their preset stance.',
      after: { victory },
      next: `The fight goes on. Orders for the next round are due after this one resolves.`,
    };
  });
  return [prep, ...rounds];
}
function allBoardScenes() {
  const out = [];
  for (const q of BOARD_QUESTS) {
    if (q.battle) { out.push(...battleScenes(q)); continue; }
    const scenes = q.scenes.slice();
    if (q.nights > 1 && scenes.length < 2) scenes.push(scenes[0] + '_2');
    q.scenes = scenes;
    for (let part = 1; part <= q.nights; part++) out.push(sceneTxt(q, part));
  }
  return out;
}
export const BOARD_SCENES = allBoardScenes();

// A guild-board day (Wes, Nov 29 2026: "start a new guild quest the next day"). Same pattern as Night 55: the party is at the capital's
// guild hall with the Guildhall Bazaar open (shop: 'capital'), nobody has picked a job yet, and the table chooses from the board (Gear tab,
// tap a job to fill the write-in box) or by writing it in. The GM opens the picked job's prep night after this one resolves.
// It starts no quest, sets no flag, awards nothing and starts no battle: picking is the players' call.
export const GUILD_BOARD_DAY_SCENE = {
  id: 'a2_board_day', adventure: 'a1', title: 'The Guild Board', place: 'Teslandia \u00b7 the guild hall', bg: 'city', time: 'Morning', shop: 'capital',
  prose: [
    'Previously: The Melt Day is done. The crew is bound with assay twine, the plate stays in the strongroom, and the party was paid the guild bounty and 193 XP each.',
    'The party walks back from the assay annex to the guild hall in a bright capital morning, a little singed and mostly in one piece. The yard is busy, the clerks are arguing happily about the furnace, and the Guildhall Bazaar is open.',
    'The mission board on the wall of the Bazaar has been picked clean. The big battle jobs are all gone, and only a few short one-night notices are still pinned up: **Office Hours**, **Short Weights**, **The Pump Dispute**, **A Lame Horse in the Yard** and **The Dusk Stamp**.',
    'Nothing is signed. Look the board over, spend some coin at the Bazaar if you like, split the loot from the annex, and tell the table which job you want. Tap a job on the board in the Gear tab to put it in tonight\u2019s write-in box, or write your own. Whichever job the table picks is the next night.',
  ],
  quote: { who: 'The guild hall clerk, pinning up a notice', text: '\u201cTake your time, but not all of it. The notices that get read first get taken first, and the big ones are gone.\u201d' },
  moves: [],
  freeDc: 14, absentText: 'Reads the board with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'Whichever job the table picks, its prep night is next.',
};
export const CELLAR_RETURN_SCENE = {
  id: 'a2_cellar_return', adventure: 'a1', title: 'Up from the Cellars', place: 'Teslandia \u00b7 the Guildhall Bazaar', bg: 'city', time: 'Night',
  prose: [
    'Previously: the last two cellar rats went down, and then the Cellar Spider curled up under a barrel with a last, offended click. The guild paid 12 gp and 203 XP each, and two unidentified potions are waiting to be divided.',
    'The party comes up the cellar stair into the Bazaar, which is closing for the night and smells of wet rope, lamp oil and a steward who would very much like the word spider not to have been used. He is already telling the stall-keepers it was a leaky pipe, and the barrels are going back upright, and nobody is looking too closely at anyone\u2019s boots.',
    'Tonight is for catching your breath and dividing what turned up in the dark. Two unidentified potions are on the table; coin is already split. The mission board will still be there in the morning. This is not the night to start a new road.',
  ],
  quote: { who: 'The Bazaar steward, already halfway up the stair', text: '\u201cA leaky pipe. That is the phrase. You look like people who have never heard of a spider in your lives.\u201d' },
  moves: [],
  freeDc: 14, absentText: 'Comes up the stair with the others and is good company on the way to a late drink. No roll.',
  after: { effects: [] },
  next: 'The find is waiting to be divided. The board will still be there in the morning.',
};
export const CELLAR_MORNING_SCENE = {
  id: 'a2_cellar_morning', adventure: 'a1', title: 'A Morning in Teslandia', place: 'Teslandia \u00b7 the guild hall', bg: 'city', time: 'Morning', shop: 'capital',
  prose: [
    'Previously: the two unidentified potions from the cellars went to Gorlock and Boobington on Greed rolls (Boobington\u2019s a natural 20), Gorlock could not find a late spice stall in the closing Bazaar, the party slept at the Leaking Tankard II, and Y\u00e4est studied the unidentified potions in his own pack: a Potion of Climbing and a Potion of Healing.',
    'They wake at the Tankard to a bright capital morning, rested and fed, with every skin filled at the pump. Boobington is himself again. The Guildhall Bazaar is open, and the store will sell to anyone who has coin and a list. The spice stalls are open too, if Gorlock wants another look in daylight.',
    'The mission board on the wall has been rearranged. The Something Under the Bazaar notice is gone. Two battle jobs are left on it: **The Melt Day** and **The Walking Day-Book**. There are a few short one-night notices pinned among them too. Nothing is signed. Look the board over, spend some coin if you like, and tell the table what you want to do. The next long road is not this morning unless you choose it.',
  ],
  quote: { who: 'Mags, already halfway through the breakfast dishes', text: '\u201cYou look less like people who have been in a cellar. Try to keep it that way until lunch.\u201d' },
  moves: [],
  freeDc: 14, absentText: 'Breakfasts with the others, reads the board, and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'The board and the Bazaar are open. Whatever the table picks, that is next. The next main road is not started unless you choose it.',
};
// Morning at Mags's bar after the Night 84/85 long rest (rewritten Dec 6 2026). Non-battle.
// The moves are side-job prompts that fill the write-in box. The rest-up option was reworded
// to Bucky's crate, because the party has already slept. The Main Quest 2 offer is added by
// mq2OfferIdea only when it is live. Scene id is unchanged so the already-open Night 85 keeps it.
export const TANKARD_EVENING_SCENE = {
  id: 'a2_tankard_evening', adventure: 'a1', title: 'Morning at the Tankard', place: 'The Leaking Tankard II \u00b7 the capital', bg: 'tavern', time: 'Morning', shop: 'tankard', magsBar: true,
  prose: [
    'Previously: the morning at Mags\u2019s went by without a job taken. Biggus handed his Shield scroll to Y\u00e4est, Gorlock found a small paying lead at the end of the bar, Boobington\u2019s Detect Magic showed Gorlock\u2019s shield is magical but not what it does, and Bucky\u2019s crate stayed shut.',
    'It is still a bright capital morning at Mags\u2019s, and the party is rested and fed. Mags is behind the bar. Bucky is under table six with his crate of odd things. Knuckles is making a noisy start on the day. The mop is still leaning where Splurt usually is, and nobody has picked it up.',
    'The guild board is a short walk away, and there is always somebody at the Tankard with a small, paid problem. Follow Gorlock\u2019s lead, look the board over, see what Bucky has, or tell the table what you want to do today. The next long road is not this morning unless you choose it.',
  ],
  quote: { who: 'Mags, already halfway through the breakfast dishes', text: '\u201cYou look like you actually slept. Try to keep that look until lunch.\u201d' },
  moves: [
    { id: 'board', label: 'Take the next job off the guild board (side quest)', tags: ['work'], check: { skill: 'investigation', dc: 14 }, hint: 'The Melt Day notice is down. The board has been rearranged.',
      success: { text: 'A quiet read of the board turns up the notice worth taking: a fair rate, a real hook, and no one else has noticed it yet. The party knows which job to go for today.', effects: [{ xp: 25, who: 'self', why: 'read the guild board' }] },
      failure: { text: 'The board is a thicket of stamps and pinned scraps, and nothing on it jumps out. The party will be back at it later.', effects: [] } },
    { id: 'odd', label: 'Ask around the Tankard for short, paid work (side quest)', tags: ['talk'], check: { skill: 'persuasion', dc: 14 }, hint: 'Somebody here always has a small problem and a few coins.',
      success: { text: 'A regular at the end of the bar has a small, paying problem and a good opinion of anyone who asks nicely. The coin is modest and the work will keep.', effects: [{ xp: 25, who: 'self', why: 'found short work at the Tankard' }] },
      failure: { text: 'Everyone at the Tankard has a problem, and none of them has coin for it. A round of sympathy is all it costs.', effects: [] } },
    { id: 'rest', label: 'Look through Bucky\u2019s crate this morning', tags: [], check: { skill: 'perception', dc: 9 }, hint: 'A look into Bucky\u2019s crate: one honest bargain and one thing nobody should buy.',
      success: { text: 'A good look into Bucky\u2019s crate turns up one honest bargain and one thing nobody should buy. He is in no hurry, and neither is the crate.', effects: [] },
      failure: { text: 'Bucky\u2019s crate stays shut this morning. Nothing is lost.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Breakfasts at the Tankard and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'Whatever the table picks, that is next. Main Quest 2 starts only if the table chose it today.',
};
// Main Quest 2, Travel night 1 ("The Empty Wagon"), built from the Travel Page Wes approved on Dec 5 2026.
// Opened only after the table chose the MQ2 offer and Wes approved the start (Dec 7 2026). Non-battle. Its three moves
// are the Page's clue-gathering beats: read the stamped paper, look over the wagon, ask the regulars. Each success only
// sets a story flag that makes the checkpoint on the Ale Road easier. Names and twists stay hidden, as on the Page.
export const MQ2_EMPTY_WAGON_SCENE = {
  id: 'mq2_empty_wagon', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Empty Wagon', place: 'The Leaking Tankard II \u00b7 the capital', bg: 'tavern', time: 'Late Morning', shop: 'tankard', magsBar: true,
  prose: [
    'Previously: the temple of Waukeen named Gorlock\u2019s shield, and Boobington asked Mags about Splurt, which starts Main Quest 2: Where\u2019s Splurt?',
    'Mags\u2019s ale wagon stands in the yard behind the Tankard where it came back without its driver\u2019s goblin. The kegs are gone. A stamped paper is still nailed to the tailboard, and Splurt\u2019s mop is still leaning at the end of the bar where nobody has touched it.',
    'This is the day to find out where he went. Read the paper, look the wagon over, and ask the regulars what they saw. Stock up at Bucky\u2019s crate if you like. Good reads now will make the road easier. The party sets out on the Ale Road when the table is ready.',
  ],
  quote: { who: 'Mags, not looking at the mop', text: '\u201cMy floors are sticky and nobody else knows where the good bucket is. That\u2019s all this is.\u201d' },
  moves: [
    { id: 'paper', label: 'Read the stamped paper on the tailboard', tags: ['clue'], check: { skill: 'investigation', dc: 14 }, hint: 'It is written in the grey lands\u2019 favorite language: forms.',
      success: { text: 'Under the stamps and the counter-stamps, the paper is a seizure notice. It names a place the seized goods are taken, and the road the wagon was stopped on. The party knows where to start.', effects: [{ cid: 'story', flag: 'mq2_paper_read', flagText: 'the party read the seizure notice and knows where seized goods are taken' }] },
      failure: { text: 'The paper is three pages of stamps pretending to be one. It says the kegs were taken lawfully, and very little else that anyone can follow.', effects: [] } },
    { id: 'wagon', label: 'Look the wagon over for tracks and tags', tags: ['clue'], check: { skill: 'perception', dc: 14 }, hint: 'The wagon came back by itself. Something on it remembers where it went.',
      success: { text: 'Grey road dust in the wheel rims, a torn customs tag under the bench, and small boot prints in the bed where somebody stood his ground. The wagon went down the old ale road to a checkpoint, and Splurt was in it when it got there.', effects: [{ cid: 'story', flag: 'mq2_wagon_read', flagText: 'the party found the customs tag and knows the wagon went down the ale road to the checkpoint' }] },
      failure: { text: 'It is a wagon. It has wheels, a bench and a smell of spilled ale, and none of them is talking.', effects: [] } },
    { id: 'regulars', label: 'Ask the regulars what they saw on the last ale run', tags: ['talk'], check: { skill: 'persuasion', dc: 14 }, hint: 'Somebody at the bar always noticed something, and wants a drink for it.',
      success: { text: 'The driver of the last run is at the end of the bar, and two drinks in he remembers the checkpoint, the hour it changes guards, and a clerk who wanted Splurt\u2019s name for a form. The party knows when to try the checkpoint.', effects: [{ cid: 'story', flag: 'mq2_regulars_heard', flagText: 'the party knows when the ale-road checkpoint changes guards' }] },
      failure: { text: 'The regulars have opinions about the grey lands, the price of ale and goblins in general. None of it is about where Splurt went.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Helps load the wagon and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'The Ale Road is next: the smuggling route and a grey-lands checkpoint that takes paperwork very seriously.',
};
// Main Quest 2, Travel night 2 ("The Ale Road"), built from the approved Travel Page: the smuggling route and a grey-lands
// checkpoint that takes paperwork very seriously. Non-battle: the party reaches the checkpoint and chooses how to get past
// (bluff, smuggle, or scout first). A fight at the checkpoint is a write-in the GM would stage as its own battle night.
// The clues from the Empty Wagon (mq2_paper_read, mq2_regulars_heard) are story flags; the GM rules them as easier calls.
export const MQ2_ALE_ROAD_SCENE = {
  id: 'mq2_ale_road', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Ale Road', place: 'The Ale Road \u00b7 the grey-lands checkpoint', bg: 'forest', time: 'Afternoon',
  prose: [
    'Previously: the party read what the wagon had to say, and the regulars of the Tankard told them when the checkpoint changes guards.',
    'The Ale Road is the back road Mags\u2019s runs have always used, two ruts and a ditch between hedges that stop being green about a mile out. The grey lands begin where the colors do. Ahead, across the road, stands a striped barrier, a hut with a stove pipe, and a notice board so crowded with stamps that it has started to lean.',
    'This is the checkpoint on the seizure notice. A clerk in a grey coat is writing something at a desk set up in the open air, and two guards stand by the barrier with the patient look of men who have never been surprised by paperwork. The party can bluff the clerk, slip past at the change of guard, or take a careful look from the hedge first. Say what you want to do.',
  ],
  quote: { who: 'The clerk at the barrier, without looking up', text: '\u201cState your business, your cargo, and your form number, in that order.\u201d' },
  moves: [
    { id: 'papers', label: 'Bluff the clerk with forged papers', tags: ['talk'], check: { skill: 'deception', dc: 14 }, hint: 'What the party learned at the wagon helps here: the notice and the guard change.',
      success: { text: 'The forged papers carry the right stamps in the right order, and the clerk, who has been wanting somebody to be correct all day, waves the party through with a sigh of relief.', effects: [{ cid: 'story', flag: 'mq2_checkpoint_bluffed', flagText: 'the party bluffed through the grey-lands checkpoint with forged papers' }] },
      failure: { text: 'The clerk holds the forms to the light, finds one stamp too many, and calls the guards over to look at it too.', effects: [] } },
    { id: 'sneak', label: 'Slip past at the change of guard', tags: ['sneak'], check: { skill: 'stealth', dc: 14 }, hint: 'The regulars said when the guards change. That is the moment to go.',
      success: { text: 'The guards are busy handing over a clipboard when the party goes by in the hedge shadow, one at a time, and nobody sees a thing.', effects: [{ cid: 'story', flag: 'mq2_checkpoint_sneaked', flagText: 'the party slipped past the grey-lands checkpoint at the change of guard' }] },
      failure: { text: 'A dry twig and a dry cough give the party away, and the guards turn from the clipboard with their hands on their sticks.', effects: [] } },
    { id: 'scout', label: 'Scout the checkpoint from the hedge first', tags: ['clue'], check: { skill: 'perception', dc: 14 }, hint: 'A careful look at the barrier, the hut and the patrol before anyone moves.',
      success: { text: 'From the hedge the party counts two guards at the barrier, one more asleep in the hut, and a patrol that walks the ditch every quarter hour. The best time and the best gap are plain.', effects: [{ cid: 'story', flag: 'mq2_checkpoint_scouted', flagText: 'the party scouted the checkpoint and knows the patrol\u2019s rounds' }] },
      failure: { text: 'The hedge is thick and the view is thin. The party sees a barrier, a hut and a great many stamps, and not much else.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Walks the road with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'Past the checkpoint is the grey village, where seized things, and people, are taken. If the party fights at the barrier instead, the GM stages it as a battle.',
};
// Main Quest 2, Travel night 3 ("The Grey Village"), built from the approved Travel Page: a tired village under heavy quotas,
// where locals who saw a small green "volunteer" can point the party to where confiscated goods are taken. Non-battle.
// Moves set story flags only; helping or paying the locals is a write-in the GM can rule.
export const MQ2_GREY_VILLAGE_SCENE = {
  id: 'mq2_grey_village', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Grey Village', place: 'The grey lands \u00b7 the village past the checkpoint', bg: 'forest', time: 'Late Afternoon',
  prose: [
    'Previously: the party slipped past the grey-lands checkpoint at the change of guard, and the clerk never looked up.',
    'The village past the checkpoint has one street, one well, and a great many notices. They are pinned to the doors, nailed to the trees and stuck on the well rope. Every window is shuttered for the quota inspector, and the people who are out wear the careful look of folk who have been counted too often. Somebody has hung a laundry line of grey shirts between two posts. Nobody is singing.',
    'This is the place the seizure notice named, and it is where the seized goods and the seized people are taken. A woman by the well keeps looking at the party and away again. Ask who saw a small green volunteer, lend a hand with the quota cart, read the notices, or tell the table what you want to do. The way in to the Works is somewhere in this village, and the villagers know it.',
  ],
  quote: { who: 'The woman at the well, very quietly', text: '\u201cSmall. Green. Sang the whole way up the street, and they took him anyway. We do not say it loud.\u201d' },
  moves: [
    { id: 'ask', label: 'Ask the villagers who saw a small green volunteer', tags: ['talk'], check: { skill: 'persuasion', dc: 14 }, hint: 'The locals saw him come through. They have to trust you first.',
      success: { text: 'A baker, a carter and the woman at the well each add a piece: the green volunteer was marched up the street to the Works, singing, and the delivery door at the back is the one the quota carts use.', effects: [{ cid: 'story', flag: 'mq2_village_asked', flagText: 'the villagers told the party where the small green volunteer was taken and which door the carts use' }] },
      failure: { text: 'The villagers hear a stranger asking about a prisoner, and the shutters close one by one.', effects: [] } },
    { id: 'help', label: 'Lend a hand with the quota cart', tags: ['work'], check: { skill: 'athletics', dc: 14 }, hint: 'Helping with the quota buys more trust than any speech.',
      success: { text: 'The cart is stuck to the axle in the ditch and the quota inspector is due at dusk. A shoulder to the wheel gets it out, and the village starts to look at the party differently.', effects: [{ cid: 'story', flag: 'mq2_village_helped', flagText: 'the party helped the village with its quota cart and earned its trust' }] },
      failure: { text: 'The cart does not move, the party gets muddy, and the villagers are polite about it.', effects: [] } },
    { id: 'notices', label: 'Read the notices on every tree', tags: ['clue'], check: { skill: 'investigation', dc: 14 }, hint: 'The notices say what the grey lands think of fun, and how they punish it.',
      success: { text: 'The notices are a long list of banned things, and near the bottom, in small print, a standing order that every \u201cdecadent\u201d instrument must be handed in at the Works. The party knows what the Works does with them.', effects: [{ cid: 'story', flag: 'mq2_village_notices', flagText: 'the party read the notices and knows instruments are handed in at the Works' }] },
      failure: { text: 'The notices are a thicket of numbers and clauses that all say no, and none of them says where.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Walks the street with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'The way into the Confiscation Works is next. How the party gets in depends on what it did here and on the checkpoint.',
};
// Per-hero override for an open scene (Night 89): the hero's ONLY idea is this one. It lives in content, keyed by scene id and
// player id, so the published scene, its seed and its move DCs are untouched. The idea is a no-roll write-in the GM rules at resolve.
export const HERO_ONLY_IDEAS = {
  mq2_grey_village: {
    p3: {
      id: 'hero:portal', label: 'Step through the strange portal', hint: 'It hums, and it hums only for you.', text: 'I step through the strange portal.',
      prose: [
        'Behind the well, where the street runs out against a wall of grey stone, the air has a seam in it. It hangs a hand above the ground, as tall as a door and as thin as a held breath, and its edges are the color of a candle seen through a wet window. Something on the far side is moving, slow and warm, like lamplight in a room where someone is awake.',
        'It hums. It is one low, patient note, and nobody else in the village turns a head toward it. Boobington hears it as clearly as a name being called. The woman by the well keeps her eyes on her bucket, the carters keep their eyes on the road, and the seam waits, and it does not look like it will wait for long.',
      ],
    },
  },
};
export function heroOnlyIdea(scene = {}, pid = null) { return (pid && HERO_ONLY_IDEAS[scene?.id]?.[pid]) || null; }

// Main Quest 2, Dungeon night 1 ("The Delivery Door"): the approach to Room 1, the Intake Hall of the Confiscation Works, from the
// approved Dungeon Page (sorting line, clerks and guards). Non-battle: how the party gets through the sorting line is decided here.
// Moves set story flags only; the fight, if there is one, is a later night.
export const MQ2_DELIVERY_DOOR_SCENE = {
  id: 'mq2_delivery_door', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Delivery Door', place: 'The Confiscation Works \u00b7 the back of the Intake Hall', bg: 'underground', time: 'Dusk',
  prose: [
    'Previously: the party talked and fumbled its way through the grey village, and Biggus got the answer that mattered: the small green volunteer was marched up the street to the Works, and the carts all use the delivery door at the back.',
    'The Confiscation Works is a long grey warehouse with no windows and a great many doors, every one of them numbered. The delivery door is at the end of an alley that smells of wet paper. It is propped open with a stack of ledgers, and through it comes the clatter of a sorting line: stamps coming down, tags going on, a chain of tables carrying ale, hats, paintings and instruments past a row of clerks who do not look up. Two guards lean on the wall inside, and they have the look of men who have been counting the same crate since noon.',
    'The party can see the line from the alley, and the line can very nearly see the party. The way in is through the Intake Hall. Fall in with the delivery crew, slip along the back wall, read the tags to learn where things go, or tell the table what you want to do.',
  ],
  quote: { who: 'A clerk, to no one, without looking up', text: '\u201cItem. Item. Item. Missing a stamp. Item. Who sent this one without a stamp?\u201d' },
  moves: [
    { id: 'blend', label: 'Fall in with the delivery crew and walk in', tags: ['talk'], check: { skill: 'deception', dc: 14 }, hint: 'The line only looks at what it expects to see.',
      success: { text: 'A quota tag, a cart and a tired face are everything the line needs. The clerks wave the party past without once looking up, and the guards count them as crates.', effects: [{ cid: 'story', flag: 'mq2_works_blended', flagText: 'the party walked into the Intake Hall with the delivery crew' }] },
      failure: { text: 'A clerk looks up from the stamp for the first time in an hour, and does not look pleased about it.', effects: [] } },
    { id: 'sneak', label: 'Slip along the back wall past the sorting line', tags: ['sneak'], check: { skill: 'stealth', dc: 14 }, hint: 'The guards are tired, and the tables make a lot of cover.',
      success: { text: 'The back wall is all shadow and stacked crates. The party goes along it one at a time, between one stamp and the next, and comes out beside the inner door without a single raised head.', effects: [{ cid: 'story', flag: 'mq2_works_sneaked', flagText: 'the party slipped along the back wall of the Intake Hall unseen' }] },
      failure: { text: 'A crate shifts, a guard turns, and a stamp comes down in the silence that follows.', effects: [] } },
    { id: 'tags', label: 'Read the sorting tags to see where things go', tags: ['clue'], check: { skill: 'investigation', dc: 14 }, hint: 'Every item on the line is tagged for a room.',
      success: { text: 'The tags are colored and numbered, and the colors are a map. Instruments go to the vault, drink goes down a side stair, and anything tagged with a person\u2019s name and a mop goes to the scullery.', effects: [{ cid: 'story', flag: 'mq2_works_tags', flagText: 'the party read the sorting tags and knows where the instruments, the drink and the people are sent' }] },
      failure: { text: 'The tags are a mess of numbers and colors, and nobody is sure whether green means ale or goblin.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Waits in the alley with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'The sorting line is next. What the party does about it depends on tonight.',
};
// Main Quest 2, Dungeon night 2 ("The Sorting Line"): the rest of Room 1, the Intake Hall, from the approved Dungeon Page (sorting line,
// clerks and guards, "the paperwork can fight back" kept light). Non-battle. Moves set story flags only; the vault, the side stair
// and any fight are later nights.
export const MQ2_SORTING_LINE_SCENE = {
  id: 'mq2_sorting_line', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Sorting Line', place: 'The Confiscation Works \u00b7 the Intake Hall', bg: 'underground', time: 'Evening',
  prose: [
    'Previously: the party got into the Intake Hall by four doors at once: Biggus with the delivery crew, Yäest unseen under Boobington\u2019s Invisibility, Gorlock along the back wall behind a crate, and Boobington reading the sorting tags from the doorway.',
    'The Intake Hall is as long as a street and as loud as a market. A line of tables runs the length of it, and on the tables go the things the grey lands took: kegs and casks, hats and paintings, and a great many instruments in cases that have been stamped shut. Clerks stand at every table with a stamp in one hand and a tag in the other, and they do not stop. Forms rustle on the hooks along the walls as if they were listening. At the far end are two doors: a wide one for the instrument carts, with a stair beside it that goes down toward the smell of ale, and a narrow one with a mop leaning on the frame.',
    'The tags have told the party where things go. The line is long, the guards are tired, and nobody has been looked at twice yet. Ride the instrument carts toward the vault door, ask a clerk to stamp the party through, take the side stair toward the ale, or tell the table what you want to do.',
  ],
  quote: { who: 'A clerk, stamping, to the clerk beside him', text: '\u201cThree more crates and then it is nine, and I have not had a thing to eat since the Tuesday quota.\u201d' },
  moves: [
    { id: 'carts', label: 'Ride the instrument carts toward the vault door', tags: ['sneak'], check: { skill: 'stealth', dc: 14 }, hint: 'The carts go where the instruments go, and nobody checks the carts.',
      success: { text: 'The carts roll the length of the hall with a few extra shadows riding along, and the vault door is a stamp away.', effects: [{ cid: 'story', flag: 'mq2_works_carts', flagText: 'the party rode the instrument carts down the Intake Hall toward the vault door' }] },
      failure: { text: 'A wheel squeals, a clerk looks up from his stamp, and the carts have to pretend very hard to be carts.', effects: [] } },
    { id: 'stamp', label: 'Ask a clerk to stamp the party through', tags: ['talk'], check: { skill: 'persuasion', dc: 14 }, hint: 'Clerks love a clean form, and they hate a long line.',
      success: { text: 'The clerk looks at the form, looks at the line behind it, and stamps. Forms stamped here go anywhere in the Works.', effects: [{ cid: 'story', flag: 'mq2_works_stamped', flagText: 'a clerk stamped the party through the Intake Hall' }] },
      failure: { text: 'The clerk sends the party to another table, and the other table sends them back.', effects: [] } },
    { id: 'stair', label: 'Take the side stair toward the smell of ale', tags: ['clue'], check: { skill: 'perception', dc: 14 }, hint: 'Somewhere down there are kegs, and the people who guard them.',
      success: { text: 'The stair is narrow and wet, and the smell at the bottom is the smell of the Tankard. Whoever is down there is in no hurry to come up.', effects: [{ cid: 'story', flag: 'mq2_works_stair', flagText: 'the party found the side stair to the seized-ale cellar' }] },
      failure: { text: 'The stair bends twice and the smell comes from everywhere, and the party comes back up where it started.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Waits at the end of the line with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'The vault door, the side stair and the mop marks are the next steps. What the party does about them depends on tonight.',
};
// Main Quest 2, Dungeon night 3 ("The Instrument Vault"): Room 2 of the approved Dungeon Page, reached by the clerk's stamp (the route the
// party took on Night 91): a sealed room of seized instruments with a hazard that hates music, where the lute is. Non-battle opener:
// the party gets the door open and reads the room first. Moves set story flags only; the guardian, the lute and any fight are later nights.
export const MQ2_INSTRUMENT_VAULT_SCENE = {
  id: 'mq2_instrument_vault', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Instrument Vault', place: 'The Confiscation Works \u00b7 the Instrument Vault', bg: 'underground', time: 'Night',
  prose: [
    'Previously: Yäest asked a clerk very politely, the clerk stamped the party\u2019s form, and the stamp carried the party down the Intake Hall to the vault door.',
    'The vault door is wide and grey and as plain as a ledger, with a window at the height of a clerk\u2019s eyes and a slot for forms. The stamped form goes into the slot, and the door thinks about it, and swings open on a hush so complete that it feels like a hand over the ears. Inside, shelves of instruments run back into the dark: lutes, fiddles, horns, drums and harps in rows, every one of them wrapped in grey cloth and stamped shut. Nothing in here makes a sound, not a footstep and not a breath, and a bard in a room like that can feel it in his teeth.',
    'Somewhere on these shelves is a lute that sounds far too good to have been made in the grey lands, and Yäest has been hearing it in his head since the village. The party can see the room and the rows. Present the form to whoever keeps the vault, study the hush that swallows every sound, search the shelves for the lute, or tell the table what you want to do.',
  ],
  quote: { who: 'A stamp on the vault door, in small grey letters', text: '\u201cSILENCE IS A KIND OF ORDER.\u201d' },
  moves: [
    { id: 'present', label: 'Present the stamped form to whoever keeps the vault', tags: ['talk'], check: { skill: 'persuasion', dc: 14 }, hint: 'A stamped form goes anywhere, as long as the person reading it agrees.',
      success: { text: 'The form is read, turned over, and stamped a second time. Whoever keeps the vault decides the party belongs here, and the shelves open up.', effects: [{ cid: 'story', flag: 'mq2_vault_form', flagText: 'the party presented the stamped form and was let into the Instrument Vault' }] },
      failure: { text: 'The form is read, turned over, and sent back for a second stamp that nobody here is allowed to give.', effects: [] } },
    { id: 'hush', label: 'Study the hush that swallows every sound', tags: ['clue'], check: { skill: 'arcana', dc: 14 }, hint: 'The silence has edges, and somebody put them there.',
      success: { text: 'The hush has edges, and they run along the floor in a line of grey chalk. Inside the line nothing sounds, and outside it everything does.', effects: [{ cid: 'story', flag: 'mq2_vault_hush', flagText: 'the party studied the hush in the Instrument Vault and found where its edges lie' }] },
      failure: { text: 'The hush is a thick, dull weight, and nobody can tell where it starts or why.', effects: [] } },
    { id: 'shelves', label: 'Search the shelves for a lute that sounds too good', tags: ['search'], check: { skill: 'perception', dc: 14 }, hint: 'Yäest can hear it in his head. The room does not make it easy.',
      success: { text: 'Between a grey drum and a grey harp is a lute wrapped a little less tightly than the rest, and under the cloth it hums to itself like a kettle.', effects: [{ cid: 'story', flag: 'mq2_vault_lute', flagText: 'the party found where the good lute is shelved in the Instrument Vault' }] },
      failure: { text: 'The shelves go on, and every cloth looks like every other cloth.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Waits at the door with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'The lute, the guardian and the way to the scullery are the next steps. What the party does about them depends on tonight.',
};
// Main Quest 2, Dungeon night 4 ("The Good Lute"): the rest of Room 2 of the approved Dungeon Page, reached by presenting the stamped form to
// the vault keeper (the route the party took on Night 92). The lute is here, the hazard hates music, and getting it out is a puzzle as much
// as a fight. Non-battle: the party reads the hazard and decides how to lift the lute. Moves set story flags only; any fight is a later night.
export const MQ2_GOOD_LUTE_SCENE = {
  id: 'mq2_good_lute', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Good Lute', place: 'The Confiscation Works \u00b7 the Instrument Vault', bg: 'underground', time: 'Night',
  prose: [
    'Previously: Gorlock slid the stamped form through the slot, Boobington leaned on the counter, and the keeper of the vault decided the form was in order and let the party in.',
    'The first row of shelves is open, and the room is just as quiet from the inside as it looked from the door. The instruments lie in grey cloth like sleepers, and the only sign of anything alive is a hum at the back of the room that Yäest has been hearing since the village. It comes from a lute on a low shelf, wrapped a little less tightly than the rest, and it sounds like a kettle that is about to sing.',
    'The hush does not like music. Anything played in the vault is swallowed, and from the way the cloths shiver along the nearest shelf, something in here is awake to every note that is not meant to be heard. The party is free to look around, to work out how the hush behaves, to ask the keeper, or to lift the lute and leave. Tell the table what you want to do.',
  ],
  quote: { who: 'The keeper of the vault, from the window', text: '\u201cStamped goods may be viewed. Stamped goods may not be played. The shelves can tell the difference.\u201d' },
  moves: [
    { id: 'lift', label: 'Lift the good lute off its shelf without a sound', tags: ['sneak'], check: { skill: 'sleight_of_hand', dc: 14 }, hint: 'A lute is easier to lift than to play, and the room cares about the difference.',
      success: { text: 'The lute comes off the shelf the way a sleeping cat does, all at once and without a sound, and the cloths along the row do not stir.', effects: [{ cid: 'story', flag: 'mq2_vault_lifted', flagText: 'the party lifted the good lute from its shelf in the Instrument Vault' }] },
      failure: { text: 'The cloth catches, the lute hums, and every cloth along the row turns toward the sound.', effects: [] } },
    { id: 'hazard', label: 'Work out what wakes when a note is played', tags: ['clue'], check: { skill: 'investigation', dc: 14 }, hint: 'The shelves keep a record of what has been played and what happened next.',
      success: { text: 'A ledger on the nearest shelf lists every note ever played in the vault, and what answered it. The note that does not wake anything is a very low one.', effects: [{ cid: 'story', flag: 'mq2_vault_hazard', flagText: 'the party worked out what wakes in the Instrument Vault when a note is played' }] },
      failure: { text: 'The ledgers go back a long way and say the same thing a hundred times: do not play.', effects: [] } },
    { id: 'keeper', label: 'Ask the keeper about the lute and what it is for', tags: ['talk'], check: { skill: 'insight', dc: 14 }, hint: 'A keeper that has kept a vault all night has a lot to say about what it is not allowed to say.',
      success: { text: 'The keeper does not say anything it should not, but the way it does not say it tells the party more than most answers would.', effects: [{ cid: 'story', flag: 'mq2_vault_keeper', flagText: 'the party read the keeper of the Instrument Vault and learned something about the lute' }] },
      failure: { text: 'The keeper is polite and complete and says nothing at all, in the tone of a clerk with a full desk.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Stands among the shelves with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'What the party does about the lute, and about whatever the hush is guarding, is the next step. What happens next depends on tonight.',
};
// Main Quest 2, Dungeon night 5 ("The Mop Marks"): from Room 2 toward Room 3 of the approved Dungeon Page ("follow the mop marks"), after the
// party lifted the good lute on Night 93. The scullery is steam, suds and endless floors, with overseers; Splurt is somewhere inside and the
// situation there is held back. Non-battle: the party reaches the scullery door and reads it first. Moves set story flags only.
export const MQ2_MOP_MARKS_SCENE = {
  id: 'mq2_mop_marks', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Mop Marks', place: 'The Confiscation Works \u00b7 the back passage to the scullery', bg: 'underground', time: 'Night',
  prose: [
    'Previously: Yäest lifted the good lute off its shelf without a sound, the party left the Instrument Vault with the keeper none the wiser, and Biggus made a joke about it.',
    'Past the vault door the grey floor is damp, and across the damp floor runs a line of wet, round marks, as if somebody had been dragging a mop through the Works at a run. The marks bend left twice and then straight on, along a passage where the air gets warmer and the walls start to sweat. At the end is a pair of swinging doors with steam seeping through the crack, and from behind the doors comes a sloshing, a scraping and, very faintly and very off key, somebody humming.',
    'This is the way to the scullery. The party can follow the marks to the doors, listen to what is on the other side, take a careful look through the steam, or tell the table what you want to do. Yäest has the lute wrapped in his arm, and it has stopped humming.',
  ],
  quote: { who: 'A voice behind the doors, in a bored monotone', text: '\u201cMop. Bucket. Floor. Mop. Bucket. Floor. And no, we are not on break.\u201d' },
  moves: [
    { id: 'follow', label: 'Follow the mop marks the rest of the way to the doors', tags: ['clue'], check: { skill: 'survival', dc: 14 }, hint: 'The marks are fresh, and a mop leaves more of a story than its owner meant to.',
      success: { text: 'The marks are a small, quick mop with a bad habit of leaning left, and at the doors they run both in and out a great many times. Whoever it is has not stopped moving since the Works took him in.', effects: [{ cid: 'story', flag: 'mq2_mop_followed', flagText: 'the party followed the mop marks to the scullery doors and read them' }] },
      failure: { text: 'The marks cross, double back and cross again, and the passage is full of other wet footprints besides.', effects: [] } },
    { id: 'listen', label: 'Listen at the doors through the steam', tags: ['clue'], check: { skill: 'perception', dc: 14 }, hint: 'The steam hides a lot, but it carries sound.',
      success: { text: 'Two bored voices, a long slosh and a thin little song with the words all wrong. The voices call the song \u201cunauthorized\u201d and the singer does not stop.', effects: [{ cid: 'story', flag: 'mq2_scullery_heard', flagText: 'the party listened at the scullery doors and heard overseers and a singer' }] },
      failure: { text: 'The steam turns every sound into the same warm blur, and nothing can be made out of it.', effects: [] } },
    { id: 'peek', label: 'Take a careful look through the steam', tags: ['sneak'], check: { skill: 'stealth', dc: 14 }, hint: 'The doors swing, and the steam is thick enough to hide a person behind it.',
      success: { text: 'A crack at the hinge is wide enough for one eye. Beyond is a long floor of suds and steam, a row of grey-coated overseers with clipboards, and a lot of mops.', effects: [{ cid: 'story', flag: 'mq2_scullery_seen', flagText: 'the party peeked into the scullery and saw the overseers and the long floor' }] },
      failure: { text: 'The door swings a hand\u2019s width farther than it should, and a clipboard turns toward the draft.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Waits in the passage with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'The scullery doors are next, and what is behind them. What happens next depends on tonight.',
};
// Main Quest 2, Dungeon night 6 ("The Scullery Doors"): the start of Room 3 of the approved Dungeon Page, reached by listening at the doors
// on Night 94 (the route the party took). The scullery is steam, suds and endless floors with overseers (AC 13), and Splurt is found here; the
// situation inside is held back. Non-battle: the party decides how to go through the doors. Moves set story flags only. The third option
// ("overseers") only records that the party means to take the overseers on; it does not open a battle, which is Wes's call.
export const MQ2_SCULLERY_DOORS_SCENE = {
  id: 'mq2_scullery_doors', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Scullery Doors', place: 'The Confiscation Works \u00b7 the scullery doors', bg: 'underground', time: 'Night',
  prose: [
    'Previously: the party followed the mop marks to the scullery doors, and Gorlock listened at the crack and heard two bored voices, a long slosh and a thin little song that the voices called unauthorized.',
    'The scullery doors are two grey leaves that swing both ways, with a brass kick plate worn thin by a great many mops. The steam seeping through the crack is warm and smells of soap and boiled paper. Behind the doors the floor is wet and endless, and on it are overseers in grey coats with clipboards, who count every mop stroke and stop for nothing. Somewhere in the middle of all that, small and quick and very much off key, somebody is singing, and the overseers are pretending not to hear.',
    'The singer is the one the marks belong to, and the party has come a long way for him. The way in is through the doors. Walk in as an inspection team and ask for him, join his song so he knows the party is here, take the overseers on head-on, or tell the table what you want to do.',
  ],
  quote: { who: 'An overseer, to the other overseer, without lifting his clipboard', text: '\u201cUnauthorized. And tell him the third verse is also unauthorized.\u201d' },
  moves: [
    { id: 'inspect', label: 'Walk in as an inspection team and ask for the small green volunteer', tags: ['talk'], check: { skill: 'deception', dc: 14 }, hint: 'Overseers love an inspector, and nobody argues with a clipboard.',
      success: { text: 'A clipboard and a stern face are all an inspection team needs. The overseers stand a little straighter and point out the quickest way to the far end of the floor, and nobody asks for papers.', effects: [{ cid: 'story', flag: 'mq2_scullery_inspection', flagText: 'the party walked into the scullery as an inspection team' }] },
      failure: { text: 'The overseers look at the clipboard, at the mud on the boots, and at each other, and the nearest one finds a form he would like to see.', effects: [] } },
    { id: 'sing', label: 'Join the singing so he knows the party is here', tags: ['talk'], check: { skill: 'performance', dc: 14 }, hint: 'The tune is bad, but the singer will know it anywhere.',
      success: { text: 'The song comes back through the steam on the second verse, a little louder, and a small voice cracks on a high note with joy. The overseers cannot agree who is singing.', effects: [{ cid: 'story', flag: 'mq2_scullery_sang', flagText: 'the party joined the song and let the singer know it was here' }] },
      failure: { text: 'The tune comes out a verse behind and a key too high, and the overseers turn their clipboards toward the sound.', effects: [] } },
    { id: 'overseers', label: 'Burst in and take on the overseers head-on', tags: ['fight'], check: { skill: 'intimidation', dc: 14 }, hint: 'This is a fight with the overseers and not a tactic. The GM will check before it begins.',
      success: { text: 'The doors bang open, and every overseer on the floor turns at once. Nobody is quite sure who throws the first mop.', effects: [{ cid: 'story', flag: 'mq2_scullery_fight', flagText: 'the party chose to take on the scullery overseers head-on' }] },
      failure: { text: 'The doors bang open and a great many clipboards turn at once, and for a moment nobody moves.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Waits at the doors with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'What is behind the doors, and what the party does about it, is the next step. What happens next depends on tonight.',
};
// Main Quest 2, Dungeon night 7 on ("The Scullery Overseers"): the fight the party picked at the scullery doors on Night 95 (every hero chose to
// burst in and take on the overseers head-on, and Wes approved the fight on Dec 13 2026). Room 3 of the approved Dungeon Page: steam, suds and endless
// floors, overseers at AC 12 to 13. Four SRD templates with name overlays, main-quest tier (Medium AC 13, acAdj -1 on the three soft ones = AC 12), foe fix
// on (SRD attack bonuses, real ranges, foes path and shoot). No new names, no twists. The encounter is started by a logged GM step after Night 95 resolves
// (this scene only plays the rounds); a win pays the foes' XP with the battle bonus and their purses, and sets mq2_scullery_cleared.
export const MQ2_SCULLERY_FIGHT = {
  name: 'The Scullery Overseers', place: 'The Confiscation Works \u00b7 the scullery', bg: 'underground', time: 'Night',
  map: { w: 12, h: 9, terrain: { '3,1': 'wall', '3,7': 'wall', '4,3': 'difficult', '4,4': 'difficult', '4,5': 'difficult', '8,1': 'wall', '8,7': 'wall' } },
  partyPos: [[2, 3], [2, 4], [2, 5], [1, 4]],
  loot: { coin: 0 },
  foes: [
    { monster: 'tough', name: 'Overseer', pos: [6, 3], uid: 'over1', tier: 'Medium', acAdj: -1, defeatText: 'The overseer sits down in the suds with his clipboard on his knees and stops counting.' },
    { monster: 'tough', name: 'Overseer', pos: [6, 5], uid: 'over2', tier: 'Medium', acAdj: -1, defeatText: 'The second overseer lets go of his mace, and then of his clipboard.' },
    { monster: 'guard', name: 'Overseer', pos: [7, 4], uid: 'over3', tier: 'Medium', acAdj: -1, defeatText: 'The third overseer drops his spear and writes something down, probably his resignation.' },
    { monster: 'priest', name: 'Tallying Overseer', pos: [9, 3], uid: 'tally', tier: 'Medium', acAdj: 0, defeatText: 'The tallying overseer\u2019s count stops at a number nobody will ever learn.' } ],
  opening: ['Previously: all four of you burst in on the scullery overseers head-on, and Biggus and Y\u00e4est threw their weight behind the doors so hard that the grey coats stopped counting, even though Gorlock\u2019s own shove came to almost nothing.',
    'The scullery floor is wet to the far wall. Three overseers in grey coats stand on it with their clipboards: one at 6, 3, one at 6, 5, and one at 7, 4 behind them with a spear. Another, who keeps the tally, stands back at 9, 3 with a stick of chalk and a long pointer. A band of soap suds at 4, 3 to 4, 5 is rough going between the doors and the line, and the vats at 3, 1 and 3, 7 and the racks at 8, 1 and 8, 7 are in the way.',
    'The party is through the doors: Biggus is at 2, 3, Gorlock at 2, 4, Boobington at 2, 5 and Y\u00e4est at 1, 4. It is a **main-quest fight**, one round tonight, then new orders. Set where you move, what you do, and a standing order for when things go wrong.'],
  quote: { who: 'An overseer, without looking up', text: '\u201cNobody authorized a door that opens that fast. Count them, and then count them again.\u201d' },
  victory: 'The scullery goes quiet except for the dripping, and the grey coats sit in the suds with their clipboards in their laps.',
  previously: { 2: 'Previously: Boobington\u2019s Scorching Ray and Y\u00e4est\u2019s True Strike left the first overseer at 4 of 32 next to Biggus, Gorlock went forward through two critical mace hits and is at 10 of 28 with two overseers on him, Biggus has Bless on Y\u00e4est, and the tallying overseer has not moved from the back of the room.',
    3: 'Previously: nobody was hit on either side. Gorlock is at 21 of 28 after his Second Wind and has Shield of Faith and Dragon\u2019s Breath on him, Boobington has spent his last second-level slot, Biggus has traded Bless for Shield of Faith, and the overseers are where they were: 4 of 32 at 3, 3, 11 of 11 at 5, 5, 32 of 32 at 5, 6, and the tallying overseer 38 of 38 at the back.',
    4: 'Previously: Y\u00e4est finished the first overseer with a True Strike dagger and now stands at 2, 4, Gorlock is at 10 of 28 after the tallying overseer\u2019s critical Radiant Flame, with Shield of Faith and Dragon\u2019s Breath still on him, the spear overseer at 5, 5 is hurt to 9 of 11, the overseer at 5, 6 is at 32 of 32, and the tallying overseer is at 38 of 38 at the back.',
    5: 'Previously: Y\u00e4est\u2019s Vicious Mockery and a Magic Missile dart finished the spear overseer, so two overseers are out, Gorlock\u2019s two swings took the overseer beside him to 15 of 32, the tallying overseer\u2019s Radiant Flame dropped Gorlock to 3 before Biggus\u2019s Cure Wounds brought him to 9 of 28, with Shield of Faith and Dragon\u2019s Breath still on him, Gorlock\u2019s Second Wind and Action Surge are spent, and the tallying overseer is at 38 of 38 at the back.',
    6: 'Previously: Y\u00e4est\u2019s Healing Word and Biggus\u2019s Lay on Hands put Gorlock back at 28 of 28 while he dodged, Y\u00e4est\u2019s Phantasmal Force fizzled because Healing Word had already used his one spell with a slot, Boobington let Dragon\u2019s Breath end, moved up and hit the Tallying Overseer with a poison Sorcerous Burst, nobody on the foe side landed a hit, the overseer beside Gorlock is at 15 of 32, and the Tallying Overseer is at 32 of 38 at the back.',
    7: 'Previously: Boobington\u2019s Magic Missile and Gorlock\u2019s scimitar left the overseer beside Gorlock at 2 of 32, Y\u00e4est\u2019s Phantasmal Force was shaken off, Biggus\u2019s pistol shot at the Tallying Overseer went wide, nobody on either side was hurt otherwise, every hero is at full hit points, and the Tallying Overseer is at 32 of 38 at the back.',
    8: 'Previously: Biggus\u2019s longsword and free Divine Smite finished the overseer beside Gorlock, so three overseers are out, Boobington\u2019s fiery Sorcerous Burst scorched the Tallying Overseer to 19 of 38, Y\u00e4est\u2019s True Strike and Gorlock\u2019s scimitar missed, nobody on the party side was hurt, and every hero is at full hit points.',
    9: 'Previously: Y\u00e4est\u2019s Phantasmal Force, Boobington\u2019s Sorcerous Burst and Biggus\u2019s longsword left the Tallying Overseer at 2 of 38, the last overseer standing, Gorlock closed in but could not reach him, the Tallying Overseer hit Y\u00e4est twice with Radiant Flame and broke his concentration, leaving Y\u00e4est at 9 of 27, and Biggus, Gorlock and Boobington are at full hit points.' },
};
export const MQ2_SCULLERY_FIGHT_ROUNDS = 10; // one scene per round, the GM opens the next each night
export const MQ2_SCULLERY_FIGHT_SCENES = Array.from({ length: MQ2_SCULLERY_FIGHT_ROUNDS }, (_, i) => {
  const r = i + 1, f = MQ2_SCULLERY_FIGHT;
  return {
    id: `mq2_scullery_battle_${r}`, adventure: 'a1', quest: MAIN_QUEST_2_ID, battle: true, title: r === 1 ? f.name : `${f.name} (cont.)`, place: f.place, bg: f.bg, time: f.time,
    prose: r === 1 ? [...f.opening] : [...(f.previously?.[r] ? [f.previously[r]] : []), `The fight (${f.name}) goes on in the scullery. The table has stopped for new orders: set where you move, what you do, and a standing order for when things go wrong. The fight picks up where it stopped and plays to the end of that round, then the table stops again.`],
    ...(r === 1 ? { quote: f.quote } : {}),
    moves: [], freeDc: 14, absentText: 'Fights on their preset stance.',
    after: { victory: { effects: [{ flag: 'mq2_scullery_cleared', flagText: 'the scullery overseers are beaten and the floor is the party\u2019s' }] } },
    next: 'The fight goes on. Orders for the next round are due after this one resolves.',
  };
});
// Main Quest 2, Dungeon night 105 ("Employee of the Month"): post-fight scullery scene reached after the party cleared the Scullery Overseers
// on Night 104 (mq2_scullery_cleared). Splurt appears in a Works smock with his Employee of the Month lanyard and refuses to leave without a
// stamped Form 9-C release from the Head Official upstairs; the stolen lute leaps into Yaest's off-hand (Magical Lute of Percussion). Non-battle:
// moves set story flags only and lead to the crossroads between the seized-ale cellar and the Head Office upstairs.
export const MQ2_SCULLERY_RESCUE_SCENE = {
  id: 'mq2_scullery_rescue', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'Employee of the Month', place: 'The Confiscation Works \u00b7 the scullery', bg: 'underground', time: 'Night',
  prose: [
    'Previously: Boobington\u2019s Fire Bolt finished the Tallying Overseer and ended the fight in the scullery. Y\u00e4est healed himself with Healing Word and took a parting mace blow, leaving him at 8 of 27 hit points, while Biggus, Gorlock and Boobington are at full strength.',
    'As the steam clears, Splurt steps out from behind the vats in an oversized grey Works smock, wearing a laminated \u201cFloor Sanitation Specialist (Probationary)\u201d lanyard across his chest. He blinks at the puddle of overseers, frets over the boot scuffs on his freshly waxed corner, and pats his double-wringer mop bucket with enormous pride. He is dim, earnest, and utterly thrilled to be \u201cEmployee of the Month,\u201d and though he misses Mags terribly, he refuses to walk out without a Form 9-C release stamped by the Head Official upstairs\u2014a smug little clerk he describes as wearing tiny spectacles and terrible facial hair. On the way, he casually mentions that the guards have been sampling Mags\u2019s seized kegs down a side stair. Before anyone can answer, the humming stolen lute jumps straight into Y\u00e4est\u2019s off-hand, knocking aside his spare dagger and settling in like it belongs there (the \u201cMagical Lute of Percussion\u201d).',
    'The scullery is quiet, and the overseers\u2019 wet ledger lies open beside the suds. You can talk Splurt out of the lanyard to get what he knows about the Head Official and the cellar, audit the wet ledger for a filing loophole to void his transfer, use your Works credentials to officially requisition him for his pass-key, or write your own move.',
  ],
  quote: { who: 'Splurt, beaming and adjusting his lanyard', text: '\u201cEmployee of the Month, two weeks running. Nobody touches the double-wringer. I miss Mags, sure, but I can\u2019t leave till Form 9-C is stamped.\u201d' },
  moves: [
    { id: 'convince', label: 'Talk Splurt out of the lanyard and ask about the Head Official and the cellar', tags: ['talk'], check: { skill: 'persuasion', dc: 14 }, hint: 'He loves being praised, and he misses Mags more than he lets on.',
      success: { text: 'Splurt sighs, unclips the laminated lanyard with both hands, and whispers everything he knows about the Head Official\u2019s habits upstairs and the side stair where the guards tap Mags\u2019s kegs.', effects: [{ cid: 'story', flag: 'mq2_splurt_convinced', flagText: 'the party talked Splurt out of his lanyard and learned about the Head Official and the cellar' }] },
      failure: { text: 'Splurt puffs out his chest and polishes the lanyard on his sleeve, repeating that rules are rules.', effects: [] } },
    { id: 'loophole', label: 'Audit the overseer\u2019s wet ledger for a filing loophole', tags: ['clue'], check: { skill: 'investigation', dc: 14 }, hint: 'Bad paperwork is the one thing the Works truly fears.',
      success: { text: 'Half-smeared ink reveals a missing countersignature on Splurt\u2019s transfer sheet. That voids his assignment on paper and gives the party real leverage to carry up to the Head Office.', effects: [{ cid: 'story', flag: 'mq2_office_leverage', flagText: 'the party found a filing loophole in the wet ledger to void Splurt\u2019s transfer and gain leverage for Room 4' }] },
      failure: { text: 'The suds have turned half the columns into grey soup, and the rest only repeat the same dull tally.', effects: [] } },
    { id: 'requisition', label: 'Use your Works credentials to officially requisition Splurt', tags: ['talk'], check: { skill: 'deception', dc: 14 }, hint: 'Nobody in the Works argues with a proper reassignment order.',
      success: { text: 'Splurt snaps to attention, salutes with his mop handle, and hands over his pass-key to both the seized-ale cellar and the Head Office upstairs.', effects: [{ cid: 'story', flag: 'mq2_splurt_requisitioned', flagText: 'the party requisitioned Splurt with Works credentials and got his pass-key to the cellar and Head Office' }] },
      failure: { text: 'Splurt squints very hard at the credentials, upside down, and decides he had better check with upstairs first.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Stands clear of the wet floor with the others and lets the table decide. No roll.',
  after: { effects: [{ cid: 'hero-p4', item: { reskin: 'lute_of_percussion' }, why: 'the stolen lute leapt into Y\u00e4est\u2019s off-hand' }] },
  next: 'Next is a crossroads between the seized-ale cellar and the Head Office upstairs.',
};
// Main Quest 2, after Night 105 ("Employee of the Month"): the crossroads the rescue scene's `next` names, between the seized-ale cellar
// and the Head Office upstairs. The requisition path won on Night 105 (mq2_splurt_requisitioned): Splurt handed over his pass-key to both.
// DRAFT scene built only from details already in the approved Night 105 scene (the side stair where the guards tap Mags's seized kegs, the
// Head Official upstairs, Form 9-C, the pass-key). New details are changeable; nothing is opened until Wes says so. Non-battle, flag-only moves.
export const MQ2_WORKS_CROSSROADS_SCENE = {
  id: 'mq2_works_crossroads', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Pass-Key Crossroads', place: 'The Confiscation Works \u00b7 between the scullery and the stairs', bg: 'underground', time: 'Night',
  prose: [
    'Previously: Y\u00e4est requisitioned Splurt with Works credentials, and Splurt saluted with his mop handle and handed over his pass-key to the seized-ale cellar and the Head Office upstairs.',
    'The scullery is quiet behind you, and the passage ahead splits in two. A narrow side stair goes down toward the seized-ale cellar, where, Splurt mentioned, the guards have been sampling Mags\u2019s kegs. Another stair climbs toward the Head Office upstairs, where the Head Official sits with his tiny spectacles, his terrible facial hair and the stamp for Form 9-C. Splurt\u2019s pass-key fits both doors.',
    'Splurt stays close to his double-wringer and waits to see which way the party goes. You can take the side stair down to the seized-ale cellar, climb to the Head Office, try the pass-key and see which locks it knows, ask Splurt what waits on each stair, or write your own move.',
  ],
  quote: { who: 'Splurt, holding his mop like a spear and looking hopeful', text: '\u201cThat key opens the cellar and the office. I\u2019m not allowed to say which one has the good biscuits.\u201d' },
  moves: [
    { id: 'cellar', label: 'Take the side stair down to the seized-ale cellar', tags: ['sneak'], check: { skill: 'stealth', dc: 14 }, hint: 'Guards who have been sampling kegs may not be watching the stair, but they are still guards.',
      success: { text: 'The side stair is narrow and smells of spilled ale. Below, the seized kegs stand in rows, and the guards\u2019 voices are loud enough to cover a careful step.', effects: [{ cid: 'story', flag: 'mq2_cellar_stair', flagText: 'the party went down the side stair toward the seized-ale cellar' }] },
      failure: { text: 'A step creaks, and somewhere below a voice stops mid-song and asks who is there.', effects: [] } },
    { id: 'office', label: 'Climb the stair to the Head Office upstairs', tags: ['sneak'], check: { skill: 'stealth', dc: 14 }, hint: 'The Head Official likes paperwork in order, and visitors who arrive quietly.',
      success: { text: 'The stair climbs to a landing with a frosted door marked HEAD OFFICE. Through the glass, a small shape sits behind a desk stacked with forms.', effects: [{ cid: 'story', flag: 'mq2_office_stair', flagText: 'the party climbed the stair toward the Head Office upstairs' }] },
      failure: { text: 'The stair is louder than it looks, and a bell on the landing gives a small, disapproving ring.', effects: [] } },
    { id: 'key', label: 'Try the pass-key and see which locks it knows', tags: ['clue'], check: { skill: 'investigation', dc: 14 }, hint: 'A Works key usually has a tag, and Works tags are very proud of themselves.',
      success: { text: 'The key\u2019s little tag lists two doors, CELLAR and OFFICE, and a third line scratched out so thoroughly that only the word RELEASE can still be read.', effects: [{ cid: 'story', flag: 'mq2_passkey_read', flagText: 'the party read the pass-key\u2019s tag: cellar, office, and a scratched-out release' }] },
      failure: { text: 'The tag is smudged with mop water, and the key looks like every other key in the Works.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Stands at the split in the passage with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'What the party does about the cellar, the Head Office and Splurt\u2019s Form 9-C depends on tonight.',
};
// Main Quest 2, Night 107 on ("The Cellar Watch"): Wes approved a fight on Dec 19 2026 (7:24 AM PT, "Fight") as the consequence of Night 106,
// where Biggus creaked a step on the narrow side stair down to the seized-ale cellar and a voice below stopped mid-song and asked who was there.
// The Works cellar watch comes out of the barrel vaults. Four SRD templates with name overlays, main-quest tier (Medium AC 13, acAdj -1 on the
// soft ones), foe fix on. Total foe HP 91 (Medium). Map 16 x 9 of 10-ft squares; enemy placement follows Wes's Dec 18 2026 rule: only the
// sergeant (vanguard) can reach the back line on turn 1, even Dashing; the other three start 12 to 13 squares from Boobington and Yäest.
// The encounter is started by a logged GM step before Night 107 opens (this scene only plays the rounds); a win pays the foes' XP with the
// battle bonus and sets mq2_cellar_watch_beaten.
export const MQ2_CELLAR_FIGHT = {
  name: 'The Cellar Watch', place: 'The Confiscation Works \u00b7 the seized-ale cellar stair', bg: 'underground', time: 'Night',
  map: { w: 16, h: 9, terrain: { '6,1': 'wall', '6,7': 'wall', '10,0': 'wall', '10,8': 'wall', '9,4': 'difficult', '9,5': 'difficult' } },
  partyPos: [[3, 3], [3, 5], [1, 3], [1, 5]],
  loot: { coin: 0 },
  foes: [
    { monster: 'tough', name: 'Cellar Watch Sergeant', pos: [8, 4], uid: 'sergeant', tier: 'Medium', acAdj: 0, defeatText: 'The sergeant sits down on the stair, hiccups, and asks who authorized any of this.' },
    { monster: 'tough', name: 'Barrel Watchman', pos: [13, 2], uid: 'watch1', tier: 'Medium', acAdj: -1, defeatText: 'The barrel watchman drops his mace and leans on a keg as if he meant to all along.' },
    { monster: 'scout', name: 'Cellar Crossbowman', pos: [14, 4], uid: 'xbow', tier: 'Medium', acAdj: 0, defeatText: 'The crossbowman lowers his bow and decides this is above his pay grade.' },
    { monster: 'guard', name: 'Keg Guard', pos: [13, 6], uid: 'kegguard', tier: 'Medium', acAdj: -1, defeatText: 'The keg guard drops his spear, and a confiscated mug rolls away from his belt.' } ],
  opening: ['Previously: on the narrow side stair down to the seized-ale cellar a step creaked under Biggus, and a voice below stopped mid-song and asked who was there.',
    'The answer comes up the stair in boots. The Cellar Watch, who guard Mags\u2019s confiscated kegs and have been sampling them, storm out of the barrel vaults: the Cellar Watch Sergeant at 8, 4 with his mace already swinging, a Barrel Watchman back at 13, 2, the Cellar Crossbowman at 14, 4, and a Keg Guard at 13, 6 with a spear and a guilty mug. Stacked barrels at 6, 1 and 6, 7 and keg racks at 10, 0 and 10, 8 are in the way, and a spill of ale at 9, 4 to 9, 5 is slippery going.',
    'The party is on the stair: Biggus at 3, 3 and Gorlock at 3, 5 in front, with Boobington at 1, 3 and Y\u00e4est at 1, 5 behind them. It is a **main-quest fight**, round 1 tonight, then new orders. Set where you move, what you do, and a standing order for when things go wrong.'],
  quote: { who: 'The Cellar Watch Sergeant, squinting up the stair', text: '\u201cWho\u2019s there? Whoever it is, you are not on the keg list, and nobody touches the kegs without being on the keg list.\u201d' },
  victory: 'The stair goes quiet, the sergeant snores against a barrel, and the seized kegs are unguarded.',
  previously: { 2: 'Previously: nobody on the party side was hit in the first round, Y\u00e4est is at 12 of 27 after Biggus\u2019s Healing Hands, Gorlock charged forward to 7, 3 with the Cellar Watch Sergeant right beside him at 8, 4 and the Keg Guard at 8, 2, Boobington\u2019s Sorcerous Burst singed the Keg Guard to 10 of 11, and the Barrel Watchman at 11, 2 and the Cellar Crossbowman at 15, 5 are still shooting from the back.' ,
    3: 'Previously: the Keg Guard is down, dropped by Y\u00e4est\u2019s dart and Gorlock\u2019s scimitar, nobody on the party side has been hit, Y\u00e4est is back to 27 of 27 at 2, 4 after Healing Word and Biggus\u2019s Lay on Hands, Gorlock is at 7, 3 with the Cellar Watch Sergeant at 8, 4 and the Barrel Watchman at 8, 2 beside him, and the Cellar Crossbowman is still at 15, 5.',
    4: 'Previously: nobody on either side fell in round 3 and nobody on the party side has been hit, Y\u00e4est\u2019s ranged True Strike and Gorlock\u2019s scimitar both missed the Cellar Watch Sergeant, Biggus dashed to 7, 4, beside the Cellar Watch Sergeant, Boobington moved to 5, 1 and his Sorcerous Burst grazed the Cellar Crossbowman to 15 of 16, Gorlock is still at 7, 3 with the sergeant at 8, 4 and the Barrel Watchman at 8, 2 beside him, and Y\u00e4est is at 2, 4.',
    5: 'Previously: Gorlock\u2019s scimitar and Biggus\u2019s longsword battered the Cellar Watch Sergeant down to 12 of 32 at 8, 4, Boobington moved to 8, 1 and hammered the Cellar Crossbowman down to 5 of 16 at 15, 5 with Magic Missile, the Barrel Watchman at 8, 2 clubbed Boobington down to 27 of 34, Y\u00e4est moved to 4, 4, gave Gorlock Bardic Inspiration and missed a long-range sling True Strike at the crossbowman, and Biggus\u2019s Shield of Faith faded beside the sergeant at 7, 4.',
    6: 'Previously: Biggus’s longsword battered the Cellar Watch Sergeant down to 2 of 32 at 8, 4, Yäest moved up to 7, 5 beside the sergeant, gave Biggus Bardic Inspiration and missed a long-range sling True Strike at the Cellar Crossbowman, Gorlock’s scimitar missed the sergeant, Boobington moved to 9, 1 and his Sorcerous Burst missed the Cellar Crossbowman, who is still at 5 of 16 at 15, 5, and the Barrel Watchman at 8, 2 clipped Boobington down to 26 of 34.',
    7: 'Previously: Gorlock’s scimitar dropped the Cellar Watch Sergeant, who sits hiccuping on the stair at 8, 4, Yäest moved up to 10, 3 and grazed the Cellar Crossbowman with a dart, leaving him at 2 of 16 at 15, 5, the crossbowman hit Yäest twice and left him at 19 of 27, Biggus stepped to 8, 3 and cut the Barrel Watchman at 8, 2 down to 21 of 32, and Boobington’s Poison Spray did nothing to the watchman while Boobington stays at 26 of 34 at 9, 1.',
    8: 'Previously: Yäest healed himself back up to 26 of 27, stepped to 13, 3, and dropped the Cellar Crossbowman at 15, 5 with a dart, Gorlock’s scimitar and Biggus’s Sacred Weapon longsword hammered the Barrel Watchman at 8, 2 down to 7 of 32 while Biggus holds 8, 3 at 36 of 36 and Gorlock holds 7, 3 at 36 of 36, and Boobington’s Fire Bolt at the watchman missed from 9, 1 where Boobington stays at 26 of 34.',
  },
};
export const MQ2_CELLAR_FIGHT_ROUNDS = 10; // one scene per round, the GM opens the next each night
export const MQ2_CELLAR_FIGHT_SCENES = Array.from({ length: MQ2_CELLAR_FIGHT_ROUNDS }, (_, i) => {
  const r = i + 1, f = MQ2_CELLAR_FIGHT;
  return {
    id: `mq2_cellar_battle_${r}`, adventure: 'a1', quest: MAIN_QUEST_2_ID, battle: true, title: r === 1 ? f.name : `${f.name} (cont.)`, place: f.place, bg: f.bg, time: f.time,
    prose: r === 1 ? [...f.opening] : [...(f.previously?.[r] ? [f.previously[r]] : []), `The fight (${f.name}) goes on at the seized-ale cellar stair. The table has stopped for new orders: set where you move, what you do, and a standing order for when things go wrong. The fight picks up where it stopped and plays to the end of that round, then the table stops again.`],
    ...(r === 1 ? { quote: f.quote } : {}),
    moves: [], freeDc: 14, absentText: 'Fights on their preset stance.',
    after: { victory: { effects: [{ flag: 'mq2_cellar_watch_beaten', flagText: 'the cellar watch is beaten and the seized-ale cellar is open' }] } },
    next: 'The fight goes on. Orders for the next round are due after this one resolves.',
  };
});
// Main Quest 2, after the Cellar Watch (Night 114 victory, mq2_cellar_watch_beaten): the seized-ale cellar is clear,
// and the party turns upstairs toward the Head Office and Splurt's Form 9-C. Wes approved opening Night 115 on Dec 26 2026.
// Non-battle, flag-only moves. Split-path: each hero rolls their own choice; the highest successful total sets the path.
export const MQ2_CELLAR_AFTERMATH_SCENE = {
  id: 'mq2_cellar_aftermath', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Unguarded Kegs', place: 'The Confiscation Works \u00b7 the seized-ale cellar', bg: 'underground', time: 'Night',
  prose: [
    'Previously: Biggus\u2019s longsword dropped the last Barrel Watchman, the Cellar Watch was beaten, and the seized-ale cellar was left quiet and unguarded.',
    'The stair down into the seized-ale cellar smells of spilled ale and old wood, and it is wonderfully quiet now that the Cellar Watch has stopped arguing with the party. The sergeant snores against a barrel with his mace beside him, the barrel watchman is still leaning on a keg as if he meant to all along, and the rows of seized kegs stand in the cool dark with Mags\u2019s mark burned into the staves, waiting for somebody kinder than a clipboard. At the far end a second stair climbs back up toward the passage, and past that the way upstairs leads to the Head Office, where the Head Official keeps his tiny spectacles, his terrible facial hair, and the stamp for Splurt\u2019s Form 9-C.',
    'Nobody is left to stop you, which is either a kindness or a pause before the paperwork upstairs notices. You can take a quick breather and sweep the cellar for anything useful, slip up the stair toward the Head Office, go up as Works staff with the proper papers, march up and make yourselves known, or write your own move.',
  ],
  quote: { who: 'The Cellar Watch Sergeant, snoring against a barrel', text: '\u201cNobody touches the kegs\u2026 without being on the keg list\u2026\u201d' },
  moves: [
    { id: 'breather', label: 'Take a quick breather and sweep the cellar for anything useful', tags: ['clue'], check: { skill: 'investigation', dc: 14 }, hint: 'The guards have been sampling, and a quiet cellar is a good place to catch a breath and look around before the stairs.',
      success: { text: 'A quiet minute among the kegs is enough to catch a breath, and a look along the racks shows Mags\u2019s mark still burned into the staves, stacked and waiting for the road home.', effects: [{ cid: 'story', flag: 'mq2_cellar_swept', flagText: 'the party took a breather and swept the seized-ale cellar' }] },
      failure: { text: 'The sweep finds spilled ale, a snoring sergeant, and very little else, and the minute of quiet is pleasant but not especially informative.', effects: [] } },
    { id: 'sneak', label: 'Slip up the stair toward the Head Office', tags: ['sneak'], check: { skill: 'stealth', dc: 14 }, hint: 'The cellar is quiet, but the stairs above may not be.',
      success: { text: 'The stair climbs without a creak worth mentioning, and the passage above stays empty long enough for the party to see the way toward the Head Office.', effects: [{ cid: 'story', flag: 'mq2_office_sneak', flagText: 'the party slipped up the stair toward the Head Office' }] },
      failure: { text: 'A board complains underfoot, and somewhere above a door latch clicks as if someone upstairs has started listening.', effects: [] } },
    { id: 'bluff', label: 'Go upstairs as Works staff with the proper papers', tags: ['talk'], check: { skill: 'deception', dc: 14 }, hint: 'Nobody in the Works argues with a person who looks like they belong on a list.',
      success: { text: 'A borrowed air of official business carries the party up the stair, and the way toward the Head Office opens as if the papers had already been approved.', effects: [{ cid: 'story', flag: 'mq2_office_bluff', flagText: 'the party went upstairs as Works staff toward the Head Office' }] },
      failure: { text: 'The official manner holds for a few steps, and then someone wants to see the form that says you are allowed to be holding a form.', effects: [] } },
    { id: 'storm', label: 'March upstairs and make yourselves known at the Head Office', tags: ['fight'], check: { skill: 'intimidation', dc: 14 }, hint: 'This is a loud approach, not a fight by itself. The GM will check before any fight begins.',
      success: { text: 'The party comes up the stair like people who have already beaten the cellar watch, and the way to the Head Office does not feel like a place that wants to argue.', effects: [{ cid: 'story', flag: 'mq2_office_storm', flagText: 'the party marched upstairs toward the Head Office' }] },
      failure: { text: 'The march is loud enough to be impressive, and loud enough that upstairs has time to decide what to do about visitors.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Stays with the others among the quiet kegs and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'What the party does about the Head Office and Splurt\u2019s Form 9-C depends on tonight.',
};
// Main Quest 2, after The Unguarded Kegs (Night 115, mq2_office_sneak): Gorlock's quiet climb set the path, so the party
// reaches the landing outside the frosted HEAD OFFICE door with the Head Official still unalerted behind his desk.
// Wes approved writing and opening this scene for Night 116 on Dec 28 2026 ("Sure"). Non-battle, flag-only moves.
// Split-path: each hero rolls their own choice; the highest successful total sets the path.
export const MQ2_HEAD_OFFICE_DOOR_SCENE = {
  id: 'mq2_head_office_door', adventure: 'a1', quest: MAIN_QUEST_2_ID, title: 'The Frosted Glass', place: 'The Confiscation Works \u00b7 the landing outside the Head Office', bg: 'underground', time: 'Night',
  prose: [
    'Previously: Gorlock slipped quietly up the stair from the seized-ale cellar, and the rest of the party followed him upstairs toward the Head Office.',
    'The stair ends at a small landing, and there stands the door Splurt described: frosted glass in a dark wooden frame, with HEAD OFFICE painted across it in stern black letters. Through the glass the room is all soft shapes and lamplight, and one small shape sits behind a desk stacked high with forms, bent over its paperwork with the patience of someone who intends to finish every page. Somewhere on that desk, beside the tiny spectacles and beneath the terrible facial hair, are Splurt\u2019s Form 9-C and the official stamp that would set him free, and the party still carries Splurt\u2019s pass-key, the one that opens this very door.',
    'The landing is quiet, and nobody upstairs seems to know that the Cellar Watch is snoring among the kegs below, which is a lovely thing to keep true for as long as possible. You can peek through the frosted glass to study the room, the stamp and the desk, try the pass-key quietly on the Head Office door, slip inside while the Head Official\u2019s head is down and lift Form 9-C and the stamp, walk right in posing as Works staff delivering cellar paperwork, or write your own move.',
  ],
  quote: { who: 'The Head Official, muttering behind the frosted glass', text: '\u201cStamp, stamp, initial. Stamp, stamp, initial. Nobody comes in without a form, and nobody leaves without a stamp.\u201d' },
  moves: [
    { id: 'peek', label: 'Peek through the frosted glass to study the room, the stamp and the desk', tags: ['clue'], check: { skill: 'perception', dc: 14 }, hint: 'Frosted glass hides faces better than furniture, and a careful look can still map the desk. A closer study of the shapes can use Investigation instead.',
      success: { text: 'Through the frost, the desk comes into focus: leaning stacks of forms, a brass stamp resting by the Head Official\u2019s elbow, and one sheet set apart at the corner that looks very much like a Form 9-C, while the little clerk stays bent over his page.', effects: [{ cid: 'story', flag: 'mq2_office_peeked', flagText: 'the party peeked through the frosted glass and studied the Head Office desk' }] },
      failure: { text: 'The frost turns everything into soft blobs of lamplight, and the only clear thing is the small shape at the desk, still bent over its forms.', effects: [] } },
    { id: 'passkey', label: 'Try the pass-key quietly on the Head Office door', tags: ['sneak'], check: { skill: 'sleight_of_hand', dc: 14 }, hint: 'Splurt\u2019s pass-key fits this lock, but a quiet turn matters more than a perfect fit. Thieves\u2019 tools or a careful, quiet hand on the latch can do the same job.',
      success: { text: 'Splurt\u2019s pass-key slides into the lock and turns with barely a click, and the latch gives without announcing anyone on the landing.', effects: [{ cid: 'story', flag: 'mq2_office_unlocked', flagText: 'the party quietly unlocked the Head Office door with Splurt\u2019s pass-key' }] },
      failure: { text: 'The key turns, but the old lock answers with a small metallic tick, and inside the scratching of the pen pauses for a moment.', effects: [] } },
    { id: 'lift', label: 'Slip inside while the Head Official\u2019s head is down and lift Form 9-C and the stamp', tags: ['sneak'], check: { skill: 'stealth', dc: 14 }, hint: 'His head is down in the forms, which is the best moment to cross the room. Taking the paper and the stamp cleanly off the desk can use Sleight of Hand.',
      success: { text: 'The door opens on a quiet hinge, and while the Head Official stays buried in his stack, a careful step carries someone to the desk, where Form 9-C and the brass stamp wait within easy reach.', effects: [{ cid: 'story', flag: 'mq2_office_lifted', flagText: 'the party slipped into the Head Office and reached Form 9-C and the stamp' }] },
      failure: { text: 'A floorboard sighs underfoot halfway to the desk, and the small shape behind the forms lifts its head and pushes up its tiny spectacles.', effects: [] } },
    { id: 'pose', label: 'Walk right in posing as Works staff delivering cellar paperwork', tags: ['talk'], check: { skill: 'deception', dc: 14 }, hint: 'Nobody in the Works argues with a person carrying cellar paperwork and looking like they belong on a list.',
      success: { text: 'A confident knock and a borrowed air of official delivery earn a distracted wave from behind the desk, and the Head Official keeps his eyes on his forms while the party comes in as Works staff.', effects: [{ cid: 'story', flag: 'mq2_office_delivery', flagText: 'the party walked into the Head Office posing as Works staff delivering cellar paperwork' }] },
      failure: { text: 'The Head Official looks up over his tiny spectacles and asks, very politely, which form authorizes a delivery from a cellar nobody was supposed to visit.', effects: [] } },
  ],
  freeDc: 14, absentText: 'Waits on the landing outside the frosted door with the others and lets the table decide. No roll.',
  after: { effects: [] },
  next: 'What happens to Splurt\u2019s Form 9-C and the Head Official\u2019s stamp depends on tonight.',
};
// Main Quest 2, after The Frosted Glass (Night 116, mq2_head_office_door) was spoiled: Biggus's pass-key ticked in the lock and the
// Head Official stopped writing and listened. Wes approved making the party pay for it on Dec 31 2026 ("Nah make us pay for the failure
// somehow and progress the story"): the Head Official yanks the alarm cord and escapes through the back hatch with Splurt's Form 9-C
// (flag mq2_official_fled_with_form, set by the logged GM step that starts this fight before Night 117 opens), leaving the stamp on the desk.
// Two Works wardens hold the office. SRD templates with name overlays, main-quest tier (Medium AC 13), foe fix on: the Senior Works Warden is the
// bandit captain (52 HP, two attacks), the Works Warden is the tough (32 HP). Total foe HP 84, 550 XP (Cellar Watch was 91 HP, 325 XP).
// Map 16 x 9 of 10-ft squares. Placement follows Wes's Dec 18 2026 rule: only the Works Warden (vanguard, just inside the door) can reach the
// back line on turn 1; the Senior Works Warden starts by the hatch 9 to 10 squares from every hero, out of reach even Dashing (6 squares + reach 1).
// The party starts on the landing where Night 116 left them: Biggus, Boobington and Yaest at the lock, Gorlock at the frosted glass.
// A win pays the foes' XP with the battle bonus and their purses, and sets mq2_wardens_beaten and mq2_stamp_recovered. Victory leads to the
// chase after the Head Official (scene id mq2_official_chase, not written yet).
export const MQ2_WARDENS_FIGHT = {
  name: 'The Alarm Cord', place: 'The Confiscation Works \u00b7 the Head Office', bg: 'underground', time: 'Night',
  map: { w: 16, h: 9, terrain: { '6,0': 'wall', '6,1': 'wall', '6,2': 'wall', '6,6': 'wall', '6,7': 'wall', '6,8': 'wall', '10,4': 'wall', '10,5': 'wall', '8,0': 'wall', '12,8': 'wall', '8,6': 'difficult', '12,2': 'difficult' } },
  partyPos: [[5, 4], [5, 2], [4, 3], [4, 5]],
  loot: { coin: 0 },
  foes: [
    { monster: 'tough', name: 'Works Warden', pos: [8, 4], uid: 'warden', tier: 'Medium', acAdj: 0, defeatText: 'The Works Warden sits down hard on a drift of forms and asks, very politely, for a different shift.' },
    { monster: 'bandit_captain', name: 'Senior Works Warden', pos: [14, 4], uid: 'senior', tier: 'Medium', acAdj: 0, defeatText: 'The Senior Works Warden drops his pistol, salutes the empty hatch, and lies down in front of it.' } ],
  opening: ['Biggus\u2019s pass-key ticks in the Head Office lock, and the Head Official yanks the alarm cord, sweeps up Splurt\u2019s Form 9-C and vanishes through the back hatch, leaving only his stamp on the desk. Before anyone can follow him, two Works wardens burst out of the side room, one with a mace and one with a pistol.',
    'For one long second nothing happens. Then a bell cord behind the desk gets yanked so hard that the alarm bell over the landing nearly leaves the wall, and through the glass the small shape with the tiny spectacles sweeps Splurt\u2019s Form 9-C off the desk, tucks it under his arm and is gone through a hatch in the back wall with the speed of a man who has rehearsed this. He leaves his stamp on the desk, which, for a man who loves stamps, must have hurt.',
    'The office door bangs open before anyone can try the key again. A Works Warden in a grey coat comes through the side room at 8, 4 with a mace, already shouting the relevant regulation, while the Senior Works Warden plants himself by the hatch at 14, 4 with a pistol and the calm of a man paid by the hour. The office wall runs along 6, 0 to 6, 2, where the frosted pane is, and 6, 6 to 6, 8, with the doorway open between them. The desk at 10, 4 and 10, 5 and the filing cabinets at 8, 0 and 12, 8 are in the way, and drifts of spilled forms at 8, 6 and 12, 2 are slippery going.',
    'The party is on the landing: Biggus at 5, 4 with the key still in his hand, Boobington at 4, 3 and Y\u00e4est at 4, 5 right behind him, and Gorlock at 5, 2 with his nose still on the glass. It is a **main-quest fight**, round 1 tonight, then new orders. Set where you move, what you do, and a standing order for when things go wrong.'],
  quote: { who: 'The Senior Works Warden, over the clanging bell', text: '\u201cThe Head Official has stepped out. Please take a number. The number is this pistol.\u201d' },
  victory: 'The bell finally stops, the wardens are sitting on their own paperwork, and the Head Official\u2019s stamp is still on the desk. The hatch in the back wall hangs open, and somewhere beyond it small, hurried footsteps are getting away with Splurt\u2019s Form 9-C.',
  victoryNext: 'mq2_official_chase',
  previously: {},
};
export const MQ2_WARDENS_FIGHT_ROUNDS = 10; // one scene per round, the GM opens the next each night
export const MQ2_WARDENS_FIGHT_SCENES = Array.from({ length: MQ2_WARDENS_FIGHT_ROUNDS }, (_, i) => {
  const r = i + 1, f = MQ2_WARDENS_FIGHT;
  return {
    id: 'mq2_wardens_battle_' + r, adventure: 'a1', quest: MAIN_QUEST_2_ID, battle: true, title: r === 1 ? f.name : f.name + ' (cont.)', place: f.place, bg: f.bg, time: f.time,
    prose: r === 1 ? [...f.opening] : [...(f.previously?.[r] ? [f.previously[r]] : []), 'The fight (' + f.name + ') goes on in the Head Office. The table has stopped for new orders: set where you move, what you do, and a standing order for when things go wrong. The fight picks up where it stopped and plays to the end of that round, then the table stops again.'],
    ...(r === 1 ? { quote: f.quote } : {}),
    moves: [], freeDc: 14, absentText: 'Fights on their preset stance.',
    after: { victory: { effects: [{ flag: 'mq2_wardens_beaten', flagText: 'the Works wardens are beaten and the Head Office is the party\u2019s' }, { flag: 'mq2_stamp_recovered', flagText: 'the party picked up the Head Official\u2019s stamp from his desk' }] } },
    next: 'The fight goes on. Orders for the next round are due after this one resolves.',
  };
});
export const MQ2_SCENES = [MQ2_EMPTY_WAGON_SCENE, MQ2_ALE_ROAD_SCENE, MQ2_GREY_VILLAGE_SCENE, MQ2_DELIVERY_DOOR_SCENE, MQ2_SORTING_LINE_SCENE, MQ2_INSTRUMENT_VAULT_SCENE, MQ2_GOOD_LUTE_SCENE, MQ2_MOP_MARKS_SCENE, MQ2_SCULLERY_DOORS_SCENE, MQ2_SCULLERY_RESCUE_SCENE, MQ2_WORKS_CROSSROADS_SCENE, ...MQ2_CELLAR_FIGHT_SCENES, MQ2_CELLAR_AFTERMATH_SCENE, MQ2_HEAD_OFFICE_DOOR_SCENE, ...MQ2_WARDENS_FIGHT_SCENES];
export const GUILD_BOARD_SCENES = [GUILD_BOARD_DAY_SCENE, CELLAR_RETURN_SCENE, CELLAR_MORNING_SCENE, TANKARD_EVENING_SCENE, MQ2_EMPTY_WAGON_SCENE, MQ2_ALE_ROAD_SCENE, MQ2_GREY_VILLAGE_SCENE, MQ2_DELIVERY_DOOR_SCENE, MQ2_SORTING_LINE_SCENE, MQ2_INSTRUMENT_VAULT_SCENE, MQ2_GOOD_LUTE_SCENE, MQ2_MOP_MARKS_SCENE, MQ2_SCULLERY_DOORS_SCENE, MQ2_SCULLERY_RESCUE_SCENE, MQ2_WORKS_CROSSROADS_SCENE, ...MQ2_SCULLERY_FIGHT_SCENES, ...MQ2_CELLAR_FIGHT_SCENES, MQ2_CELLAR_AFTERMATH_SCENE, MQ2_HEAD_OFFICE_DOOR_SCENE, ...MQ2_WARDENS_FIGHT_SCENES];

export const TOWN_LOOT = {
  fenwick: { shop: 'fenwick', typical: 'Common village stock; two potions of healing; no uncommon magic.', coinHint: 'A light purse if a job pays in town, 1\u20132 gp each.' },
  tollford: { shop: 'tollford', typical: 'Post-town stock, a cure-wounds scroll, two potions of healing; no uncommon magic.', coinHint: 'A clerk\'s purse or a post-bag spill, 2\u20134 gp each.' },
};

export function inSettlement(scene = {}) {
  const p = `${scene.place || ''} ${scene.shop || ''} ${scene.bg || ''}`.toLowerCase();
  return !!(scene.shop || /thimbleby|capital|tankard|guild|city|town|hamlet|fenwick|tollford|square|inn|bazaar/.test(p));
}

// The Teslandia mission board is only at the capital guild hall, never in Thimbleby or "any town".
// Gate on the scene's place/title (or a content-only scene.guildHall flag). shop: 'capital' is the
// Guildhall Bazaar and is not enough. Nothing is written to the save.
export function atGuildHall(scene = {}) {
  if (scene && scene.guildHall === true) {
    return !/thimbleby/i.test(`${scene.place || ''} ${scene.title || ''}`);
  }
  const p = `${scene.place || ''} ${scene.title || ''}`.toLowerCase();
  if (!p || /thimbleby/.test(p) || /bazaar/.test(p)) return false;
  return /guild\s*hall|guildhall/.test(p);
}

// The job list is only under the Teslandia guild shop catalog (shop id capital), never by place alone.
export function atGuildShop(scene = {}) {
  return scene.shop === GUILD_SHOP_ID;
}

export function mainQuestStatus(story = {}) {
  const f = story.flags || {};
  return f[MAIN_QUEST_DONE] ? 'done' : 'started';
}

export function startedSideCount(story = {}) {
  const longform = questBoard(story).filter(q => q.status === 'started').length;
  const q = story.quests || {};
  const board = BOARD_QUESTS.filter(b => q[b.id]?.status === 'started').length;
  return longform + board;
}

export function boardQuestStatus(q, story = {}, scene = {}) {
  const st = story.quests?.[q.id]?.status;
  if (st) return st;
  const open = (q.needs === 'guild_hall' || q.needs === 'settlement') ? atGuildShop(scene) : (q.needs || []).every(k => story.flags?.[k]);
  return open ? 'available' : 'locked';
}

export function listedBoardQuests(story = {}, scene = {}) {
  return BOARD_QUESTS.map(q => ({ ...q, kind: 'side', status: boardQuestStatus(q, story, scene) }));
}

export function currentMissions(story = {}, scene = {}) {
  const q2 = story?.quests?.[MAIN_QUEST_2_ID]?.status;
  const main = q2 ? { ...MAIN_QUEST_2, status: q2 } : { ...MAIN_QUEST, status: mainQuestStatus(story) };
  const longform = questBoard(story).filter(q => q.status === 'started').map(q => ({
    id: q.id, kind: 'side', title: q.title, pitch: q.pitch, reward: q.reward, status: q.status,
    writeIn: `We take the job: ${q.title}.`,
  }));
  const board = listedBoardQuests(story, scene);
  const sides = [...longform, ...board.filter(q => q.status === 'started' || q.status === 'available')];
  const started = sides.filter(q => q.status === 'started');
  const available = board.filter(q => q.status === 'available');
  const cap = SIDE_QUEST_CAP;
  return { main, active: started, available: atGuildShop(scene) ? available : [], cap, atCap: started.length >= cap, startedCount: started.length, showBoard: atGuildShop(scene) };
}

export function ideaById(id, story = {}, scene = {}, opts = {}) {
  if (heroOnlyIdea(scene, opts.pid)) return suggestedIdeas(story, scene, opts).find(x => x.id === id) || null;
  return suggestedIdeas(story, scene).find(x => x.id === id) || listedBoardQuests(story, scene).find(x => x.id === id) || null;
}

export function suggestedIdeas(story = {}, scene = {}, opts = {}) {
  const only = heroOnlyIdea(scene, opts.pid);
  if (only) return [{ id: only.id, kind: 'idea', missionId: MAIN_QUEST_2_ID, mission: 'Tonight', label: only.label, hint: only.hint, text: only.text, heroOnly: true }];
  const m = currentMissions(story, scene);
  const out = [];
  const moves = Array.isArray(scene?.moves) ? scene.moves : [];
  if (moves.length) {
    for (const mv of moves.slice(0, 3)) {
      out.push({ id: 'move:' + mv.id, kind: 'idea', missionId: MAIN_QUEST_ID, mission: 'Tonight', label: mv.label, hint: mv.hint || m.main.pitch, text: mv.label });
    }
  }
  if (!out.length && m.main.status !== 'done') {
    out.push({ id: 'main', kind: 'idea', missionId: MAIN_QUEST_ID, mission: 'Main quest', label: m.main.writeIn, hint: m.main.pitch, text: m.main.writeIn });
  }
  for (const q of m.active) {
    if (out.length >= 3) break;
    const text = q.writeIn || `We keep at the job: ${q.title}.`;
    out.push({ id: 'side:' + q.id, kind: 'idea', missionId: q.id, mission: q.title, label: text, hint: q.pitch, text });
  }
  // Board day (and any night at the guild shop with no authored moves): if the main quest is already done and
  // nothing is started, the Ideas list used to go blank — the Night 74 gate only covered scenes that have moves.
  // Available board jobs become tonight's Ideas so a future board night can't hide them the same way.
  if (!out.length && m.showBoard) {
    for (const q of m.available) {
      const text = q.writeIn || `We take the job: ${q.title}.`;
      out.push({ id: 'side:' + q.id, kind: 'idea', missionId: q.id, mission: 'Tonight', label: q.title, hint: q.hook || q.pitch, text });
    }
  }
  const ideas = out[0]?.mission === 'Tonight' && out[0]?.id?.startsWith('side:') ? out : out.slice(0, 3);
  // Main Quest 2 offer at Mags's bar: added after the usual three, so the side-job options stay on the list.
  const offer = mq2OfferIdea(story, scene, opts);
  if (offer) ideas.push(offer);
  return ideas;
}

export function pickWriteIn(id, story = {}, scene = {}, opts = {}) {
  const idea = ideaById(id, story, scene, opts);
  if (idea?.text) return idea.text;
  if (idea?.writeIn) return idea.writeIn;
  return '';
}

const SKILL_NAME = { athletics: 'Athletics', acrobatics: 'Acrobatics', sleight_of_hand: 'Sleight of Hand', stealth: 'Stealth', arcana: 'Arcana', history: 'History', investigation: 'Investigation', nature: 'Nature', religion: 'Religion', animal_handling: 'Animal Handling', insight: 'Insight', medicine: 'Medicine', perception: 'Perception', survival: 'Survival', deception: 'Deception', intimidation: 'Intimidation', performance: 'Performance', persuasion: 'Persuasion' };

export function skillName(skill) {
  const s = String(skill || '').trim();
  if (!s) return '';
  return SKILL_NAME[s] || s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// Recap line: "Stealth \u00b7 Medium (DC 11)"
export function ruledCheckLine(entry) {
  const c = entry?.check; if (!c) return null;
  const skill = skillName(c.skill || c.label);
  const word = entry.dcCall?.word || c.word;
  const dc = entry.dcCall?.dc ?? c.dc;
  if (!skill || word == null || dc == null) return null;
  return `${skill} \u00b7 ${word} (DC ${dc})`;
}

export function recapScope(result = {}) {
  const entries = result.entries || [];
  const battle = result.battle;
  const bigBattle = !!(battle && (battle.started || battle.round || battle.status || battle.cleared));
  const nat = entries.some(e => e.check && (e.check.nat === 20 || e.check.nat === 1));
  const namedBoss = /gulpwell|tally brisk|dylan|counting thing|director of subversion/i.test(`${battle?.name || ''} ${result.title || ''}`);
  if (bigBattle || namedBoss || nat) return 'full';
  return 'short';
}

export function isBossFight(result = {}, scene = {}) {
  if (scene?.battle && (scene.after?.startBattle?.foes || []).some(f => f.boss)) return true;
  const name = `${result?.battle?.name || ''} ${scene?.title || ''} ${result?.title || ''}`;
  return /gulpwell|director of subversion|counting thing/i.test(name) || !!(result?.battle && (result.battle.boss || result.battle.hasBoss));
}