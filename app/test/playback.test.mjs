import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  heroSlug, resolveCutin, compilePlayback, finisherBeats, hasFinisher, playbackControlsHtml,
  manifestAssetFiles, collectBeatAssetUrls, listedAssetPath, CUTIN_ASSET_ROOT,
  normalizeActionKey, slotForAction,
  recapNarrationOf, splitRecapCaptions, distributeCaptions, captionHoldMs, canAutoPlayBattleRecap,
  recapOutcomeLabel, TIMING, slideshowSlides, playCompiled, expandPlayBeats,
  normalizeRecapText, recapSlideTarget, selectRecapVisuals, packCaptionGroups,
  RECAP_SLIDE_MIN, RECAP_SLIDE_MAX,
} from '../playback.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets/cutins/manifest.json'), 'utf8'));

const partyBattle = (over = {}) => ({
  name: 'Wet Whistle scrap',
  round: 1,
  status: 'awaiting_orders',
  combatants: [
    { uid: 'hero-p1', cid: 'hero-p1', name: 'Biggus Dickus', kind: 'pc', side: 'party', hp: 22, max: 28 },
    { uid: 'hero-p2', cid: 'hero-p2', name: 'Gorlock the Queerslayer', kind: 'pc', side: 'party', hp: 24, max: 28 },
    { uid: 'hero-p3', cid: 'hero-p3', name: 'Boobington', kind: 'pc', side: 'party', hp: 20, max: 26 },
    { uid: 'hero-p4', cid: 'hero-p4', name: 'Yäest of Nutrient', kind: 'pc', side: 'party', hp: 18, max: 21 },
    { uid: 'f1', name: 'Sergeant Brask', kind: 'npc', side: 'foe', hp: 8, max: 22 },
  ],
  lines: [],
  ...over,
});

test('hero slug mapping works for L.A.I.D. and BoG V names, independent of seat id', () => {
  assert.equal(heroSlug('Biggus Dickus'), 'biggus');
  assert.equal(heroSlug('Biggus'), 'biggus');
  assert.equal(heroSlug('Boobington'), 'boobington');
  assert.equal(heroSlug('Gorlock'), 'gorlock');
  assert.equal(heroSlug('Gorlock the Queerslayer'), 'gorlock');
  assert.equal(heroSlug('G.O.R.L.O.C.K. Mk. IV'), 'gorlock');
  assert.equal(heroSlug('Yäest of Nutrient'), 'yaest');
  assert.equal(heroSlug('Yaest of Nutrient'), 'yaest');
  assert.equal(heroSlug('Yaest'), 'yaest');
  assert.equal(heroSlug('Edgington'), null);
  assert.equal(heroSlug('hero-p2'), null);
});

test('asset resolution prefers listed clips, then signature still, then the matching still, else null', () => {
  const melee = resolveCutin(manifest, 'Biggus Dickus', 'melee_primary');
  assert.equal(melee.kind, 'still');
  assert.equal(melee.src, 'assets/cutins/biggus/melee_primary.webp');

  const highlightNoClip = resolveCutin(manifest, 'Biggus Dickus', 'melee_primary', { highlight: true, clipSlot: 'signature_crit_finisher' });
  assert.equal(highlightNoClip.kind, 'still');
  assert.equal(highlightNoClip.src, 'assets/cutins/biggus/signature_crit_finisher.webp');

  const yaestHi = resolveCutin(manifest, 'Yäest of Nutrient', 'spell_ranged', { highlight: true, clipSlot: 'signature_lute_drop' });
  assert.equal(yaestHi.src, 'assets/cutins/yaest/signature_lute_drop.webp');

  const withClip = {
    heroes: {
      biggus: {
        stills: { ...manifest.heroes.biggus.stills },
        clips: { signature_crit_finisher: 'signature_crit_finisher.mp4' },
      },
    },
  };
  const clip = resolveCutin(withClip, 'biggus', 'melee_primary', { highlight: true, clipSlot: 'signature_crit_finisher' });
  assert.equal(clip.kind, 'clip');
  assert.equal(clip.src, 'assets/cutins/biggus/signature_crit_finisher.mp4');
  assert.equal(clip.poster, 'assets/cutins/biggus/signature_crit_finisher.webp');

  const missing = resolveCutin(manifest, 'Edgington', 'melee_primary');
  assert.equal(missing.kind, 'badge');
  assert.equal(missing.src, null);

  assert.equal(listedAssetPath(manifest, 'biggus', 'not-in-manifest.webp'), null);
  assert.equal(listedAssetPath(manifest, 'nobody', 'melee_primary.webp'), null);
});

test('every file path referenced by the real cut-in manifest exists on disk', () => {
  const files = manifestAssetFiles(manifest);
  assert.equal(manifest.version, 2);
  assert.equal(files.filter(f => f.kind === 'still').length, 32);
  for (const row of files) {
    const disk = join(root, 'assets/cutins', row.slug, row.file);
    assert.ok(existsSync(disk), disk);
  }
  assert.deepEqual(Object.keys(manifest.heroes).sort(), ['biggus', 'boobington', 'gorlock', 'yaest']);
  for (const hero of Object.values(manifest.heroes)) assert.deepEqual(hero.clips, {});
});

test('compile melee, spell/ranged, speech bubble, enemy HP drop, crit/signature, and hero KO', () => {
  const result = {
    entries: [
      { name: 'Biggus Dickus', say: 'For Waukeen and the tab!' },
      { name: 'Yäest of Nutrient', say: 'Hear this chorus!' },
    ],
    battle: partyBattle({
      lines: [
        'Biggus Dickus (this round): hold position; attack → Sergeant Brask',
        'Biggus Dickus → Sergeant Brask (Longsword of Massive Girth): d20 20 +6 = 26 vs AC 15 — CRITICAL HIT! 12 slashing + 18 radiant (Divine Smite).',
        'Sergeant Brask → Biggus Dickus (Mace): d20 18 +5 = 23 vs AC 19 — hit. 11 bludgeoning.',
        'Yäest of Nutrient casts Vicious Mockery.',
        'Yäest of Nutrient → Sergeant Brask (Vicious Mockery): d20 16 +5 = 21 vs AC 15 — hit. 6 psychic.',
        'Boobington → Sergeant Brask (Fire Bolt): d20 14 +5 = 19 vs AC 15 — hit. 7 fire.',
        'Gorlock the Queerslayer → Sergeant Brask (Club): d20 4 +5 = 9 vs AC 15 — miss.',
        'Ogre 1 → Yäest of Nutrient (Greatclub): d20 19 +6 = 25 vs AC 13 — CRITICAL HIT! 22 bludgeoning.',
        'Yäest of Nutrient drops to 0 HP and is dying!',
      ],
    }),
  };
  const compiled = compilePlayback(result, manifest);
  const kinds = compiled.beats.map(b => b.kind);
  assert.ok(kinds.includes('highlight'), kinds.join(','));
  assert.ok(compiled.beats.some(b => b.signature === 'Divine Smite' && b.stamp === 'DIVINE SMITE!'));
  assert.ok(compiled.beats.some(b => b.say === 'For Waukeen and the tab!'));
  assert.ok(compiled.beats.some(b => b.kind === 'hero_spell' && b.actor === 'Yäest of Nutrient' && b.say === 'Hear this chorus!'));
  assert.ok(compiled.beats.some(b => b.kind === 'hero_spell' && b.actor === 'Boobington' && b.asset.src === 'assets/cutins/boobington/spell_ranged.webp'));
  assert.ok(compiled.beats.some(b => b.kind === 'hero_attack' && b.actor.startsWith('Gorlock')));
  const hit = compiled.beats.find(b => b.kind === 'hero_hit' && b.actor === 'Biggus Dickus');
  assert.ok(hit);
  assert.equal(hit.damage, 11);
  assert.equal(hit.asset.src, 'assets/cutins/biggus/taking_hit.webp');
  const drop = compiled.beats.find(b => b.kind === 'enemy_impact' && b.damage === 12 + 18);
  assert.ok(drop);
  assert.ok(drop.hpBefore > drop.hpAfter);
  const ko = compiled.beats.find(b => b.kind === 'hero_ko');
  assert.ok(ko);
  assert.equal(ko.asset.src, 'assets/cutins/yaest/knocked_out.webp');
  assert.equal(ko.stamp, 'KO!');
  for (const url of collectBeatAssetUrls(compiled.beats)) {
    if (url.startsWith(CUTIN_ASSET_ROOT)) {
      const rel = url.slice(CUTIN_ASSET_ROOT.length + 1);
      const [slug, file] = rel.split('/');
      assert.ok(listedAssetPath(manifest, slug, file), url);
    }
  }
});

test('unknown heroes compile to badge beats with no cut-in URL', () => {
  const compiled = compilePlayback({
    battle: {
      combatants: [
        { uid: 'hero-p9', name: 'Edgington', kind: 'pc', side: 'party', hp: 12, max: 16 },
        { uid: 'f1', name: 'Goblin', kind: 'npc', side: 'foe', hp: 4, max: 7 },
      ],
      lines: ['Edgington → Goblin (Fire Bolt): d20 15 +5 = 20 vs AC 12 — hit. 5 fire.'],
    },
  }, manifest);
  const beat = compiled.beats.find(b => b.actor === 'Edgington');
  assert.equal(beat.kind, 'badge');
  assert.equal(beat.asset.src, null);
  assert.ok(!collectBeatAssetUrls(compiled.beats).some(u => String(u).includes('/cutins/edgington')));
});

test('mop-up modes compile solo MVP, party pile-on, and comedic surrender', () => {
  const base = partyBattle({
    status: 'victory',
    combatants: [
      { uid: 'hero-p1', cid: 'hero-p1', name: 'Biggus Dickus', kind: 'pc', side: 'party', hp: 22, max: 28 },
      { uid: 'hero-p2', cid: 'hero-p2', name: 'Gorlock the Queerslayer', kind: 'pc', side: 'party', hp: 24, max: 28 },
      { uid: 'f1', name: 'Grey-Sash Thug', kind: 'npc', side: 'foe', hp: 0, max: 16 },
    ],
    lines: ['Biggus Dickus takes the Dodge action.'],
  });

  const solo = compilePlayback({
    battle: {
      ...base,
      mopUp: { mode: 'solo_mvp', label: 'Finisher', foeUid: 'f1', foeName: 'Grey-Sash Thug', foeHpBefore: 3, foeMaxHp: 16, mvpUid: 'hero-p1', mvpName: 'Biggus Dickus', participants: ['hero-p1'], summary: 'Biggus Dickus finishes Grey-Sash Thug with a clean mop-up.' },
    },
  }, manifest);
  assert.ok(solo.beats.some(b => b.kind === 'mopup_solo' && b.asset.src === 'assets/cutins/biggus/signature_crit_finisher.webp'));
  assert.ok(solo.beats.some(b => b.kind === 'enemy_impact' && b.stamp === 'KO!' && b.hpAfter === 0));
  assert.equal(hasFinisher({ battle: { ...base, mopUp: solo.mopUp } }, solo), true);
  assert.ok(finisherBeats(solo).some(b => b.kind === 'mopup_solo'));

  const pile = compilePlayback({
    battle: {
      ...base,
      mopUp: { mode: 'party_pile_on', label: 'Pile on!', foeUid: 'f1', foeName: 'Grey-Sash Thug', foeHpBefore: 4, foeMaxHp: 16, mvpUid: 'hero-p1', mvpName: 'Biggus Dickus', participants: ['hero-p1', 'hero-p2'], summary: 'The party piles on Grey-Sash Thug and ends the fight.' },
    },
  }, manifest);
  const pileBeat = pile.beats.find(b => b.kind === 'mopup_pile');
  assert.ok(pileBeat);
  assert.equal(pileBeat.pile.length, 2);
  assert.equal(pileBeat.stamp, 'KO!');
  assert.ok(pile.beats.some(b => b.stamp === 'KO!' && b.kind === 'enemy_impact'));

  const quit = compilePlayback({
    battle: {
      ...base,
      mopUp: { mode: 'comedic_surrender', label: 'I QUIT!', foeUid: 'f1', foeName: 'Grey-Sash Thug', foeHpBefore: 2, foeMaxHp: 16, mvpUid: 'hero-p1', mvpName: 'Biggus Dickus', participants: ['hero-p1'], summary: 'Grey-Sash Thug throws down arms and yells "I QUIT!"' },
    },
  }, manifest);
  const surrender = quit.beats.find(b => b.kind === 'mopup_quit');
  assert.ok(surrender);
  assert.equal(surrender.stamp, 'I QUIT!');
  assert.equal(surrender.flee, true);
});

test('playback controls appear on resolved battles and stay off the initiative splash', () => {
  const html = playbackControlsHtml({ battle: partyBattle({ mopUp: { mode: 'solo_mvp' } }) });
  assert.match(html, /Replay Round/);
  assert.match(html, /Play Finisher/);
  const plain = playbackControlsHtml({ battle: partyBattle() });
  assert.match(plain, /Replay Round/);
  assert.doesNotMatch(plain, /Play Finisher/);
  assert.equal(playbackControlsHtml({ battle: { started: true, lines: [] } }), '');
});

test('compiled beats never point at a cut-in file missing from the manifest', () => {
  const compiled = compilePlayback({
    entries: [{ name: 'Boobington', say: 'Taste lightning!' }],
    battle: partyBattle({
      lines: [
        'Boobington casts Sorcerous Burst.',
        'Boobington → Sergeant Brask (Sorcerous Burst): d20 20 +5 = 25 vs AC 15 — CRITICAL HIT! 14 fire (Sorcerous Burst).',
        'Sergeant Brask falls.',
      ],
    }),
  }, manifest);
  assert.ok(compiled.beats.some(b => b.highlight && /SORCEROUS BURST/.test(b.stamp || '')));
  for (const url of collectBeatAssetUrls(compiled.beats).filter(u => String(u).includes('/cutins/'))) {
    const [, slug, file] = url.match(/cutins\/([^/]+)\/([^/?]+)/) || [];
    assert.ok(listedAssetPath(manifest, slug, file), url);
    assert.ok(existsSync(join(root, 'assets/cutins', slug, file)), url);
  }
});

test('splitRecapCaptions keeps full sentences and does not shatter clauses on commas', () => {
  const text = 'Biggus held the Wet Whistle door. Yäest mocked Sergeant Brask, and the mace missed. The grey sashes left one notice on the wood.';
  const caps = splitRecapCaptions(text);
  assert.equal(caps.length, 3);
  assert.match(caps[0], /Wet Whistle door/);
  assert.match(caps[1], /mocked Sergeant Brask, and the mace missed/);
  assert.match(caps[2], /one notice/);
  const long = 'Gorlock stepped in on the List-Coat Clerk and put a Champion critical through him: a 19 plus 5, a 24 against AC 10, 13 slashing, and the clerk is at 14 of 27 HP, still in the road.';
  assert.deepEqual(splitRecapCaptions(long), [long]);
  assert.deepEqual(splitRecapCaptions(''), []);
  assert.equal(recapNarrationOf({ recap: 'Fallback recap line.' }), 'Fallback recap line.');
  assert.equal(recapNarrationOf({ narration: 'Published GM prose.', recap: 'ignored' }), 'Published GM prose.');
});

test('splitRecapCaptions keeps a Previously lead-in on the opening caption', () => {
  const caps = splitRecapCaptions('Previously: Biggus set Shield of Faith on Yäest. The south sash was already down.');
  assert.equal(caps.length, 2);
  assert.match(caps[0], /^Previously: Biggus set Shield of Faith/);
  assert.doesNotMatch(caps[1], /^Previously:/);
});

test('distributeCaptions packs narration onto the chosen slides without dropping a caption', () => {
  const compiled = compilePlayback({
    entries: [{ name: 'Biggus Dickus', say: 'Hold the door!' }],
    battle: partyBattle({
      lines: [
        'Biggus Dickus → Sergeant Brask (Longsword): d20 18 +6 = 24 vs AC 15 — hit. 8 slashing.',
        'Sergeant Brask → Biggus Dickus (Mace): d20 12 +5 = 17 vs AC 19 — miss.',
        'Yäest of Nutrient → Sergeant Brask (Vicious Mockery): d20 16 +5 = 21 vs AC 15 — hit. 6 psychic.',
      ],
    }),
  }, manifest);
  assert.ok(compiled.beats.length >= 3);
  const captions = splitRecapCaptions('Biggus cut Brask at the door. The sergeant swung and missed. Yäest mocked the last grey sash.');
  const mapped = distributeCaptions(compiled.beats.slice(0, 3), captions);
  assert.equal(mapped.length, 3);
  assert.ok(mapped.every(b => b.caption));
  assert.ok(captionHoldMs(captions[0], TIMING.standard) >= compiled.beats[0].durationMs);
  const joined = mapped.map(b => b.caption).join(' ');
  for (const cap of captions) assert.ok(joined.includes(cap), cap);
});

test('slideshowSlides packs leftover narration onto 4–6 fuller slides instead of one slide per clause', () => {
  const beats = [
    { kind: 'hero_attack', actor: 'Biggus Dickus', slug: 'biggus', slot: 'melee_primary', durationMs: TIMING.standard },
    { kind: 'enemy_impact', actor: 'Sergeant Brask', durationMs: TIMING.standard, damage: 8 },
    { kind: 'hero_spell', actor: 'Yäest of Nutrient', slug: 'yaest', slot: 'spell_ranged', durationMs: TIMING.standard },
  ];
  const captions = [
    'The door held.',
    'Brask swung wide.',
    'Yäest answered with a chorus.',
    'The grey sashes broke.',
    'The Wet Whistle went quiet.',
  ];
  const mapped = distributeCaptions(beats, captions);
  assert.equal(mapped.length, beats.length);
  const joined = mapped.map(b => b.caption).join(' ');
  for (const cap of captions) assert.ok(joined.includes(cap), cap);
  const slides = slideshowSlides({ beats }, { captions });
  assert.ok(slides.length >= RECAP_SLIDE_MIN && slides.length <= RECAP_SLIDE_MAX, slides.length);
  assert.equal(slides.map(b => b.caption).join(' '), captions.join(' '));
  assert.ok(slides.some(s => s.slug === 'yaest' || /Yäest/.test(s.actor || '')));
  assert.equal(expandPlayBeats(beats).length, 3);
});

const MULTI_RECAP = `Previously: The clerks still hold the taps.

Yäest's Hideous Laughter ended: Stamp Clerk 3 had already made one of the Wisdom saves, so the spell dropped. The clerk stays prone until they stand, but the laughter is gone. Yäest then put Heat Metal on that nearest clerk. The 2d8 came up 6 and 5, but the clerk's Constitution save was 14 + 1 = 15 versus DC 12, and they took no fire. Gorlock's scimitar found Stamp Clerk 1: a Champion critical on a 19 (19 + 5 = 24 versus AC 12), Savage Attacker kept 11, 14 slashing, and the clerk dropped. Biggus walked the length of the bar to reach Gorlock; Clerk 3 took a disadvantaged opportunity swing on the way (3 / 18, 3 + 3 = 6 versus AC 19, a miss). Healing Hands put 7 hit points back on Gorlock (2d4: 3 and 4; 15 to 22). Boobington, leather off, attacked the nearest clerk with Poison Spray and missed (9 / 2 with disadvantage, 2 + 4 = 6 versus AC 12).

The late clerks are still in the doorway. The Requisition Sergeant is up next.`;

test('Yäest gets a yaest cut-in on save, buff, utility, and attack spells', () => {
  const compiled = compilePlayback({
    entries: [{ name: 'Yäest of Nutrient', say: 'Hear this chorus!' }],
    battle: partyBattle({
      lines: [
        'Biggus Dickus casts Bless.',
        'Gorlock the Queerslayer → Stamp Clerk 3 (Scimitar): d20 19 +5 = 24 vs AC 12 — CRITICAL HIT! 14 slashing.',
        'Yäest of Nutrient casts Vicious Mockery.',
        'Stamp Clerk 3 fails (9 vs DC 12): 6 psychic.',
        'Yäest of Nutrient casts Heat Metal at level 2.',
        'Stamp Clerk 3 takes 11 fire from the red-hot metal (CON 15 vs DC 12: keeps hold of it).',
        'Yäest of Nutrient casts Tasha\'s Hideous Laughter.',
        'Stamp Clerk 3 resists Tasha\'s Hideous Laughter (14 vs DC 12).',
        'Yäest of Nutrient casts Longstrider.',
        'Yäest of Nutrient\'s Speed increases by 10 feet (Longstrider).',
        'Boobington casts Poison Spray.',
        'Stamp Clerk 3 saves (16 vs DC 12): 0 poison.',
        'Boobington casts Magic Missile.',
        'Magic Missile dart → Stamp Clerk 3: 3 force.',
        'Yäest of Nutrient casts True Strike.',
        'Yäest of Nutrient → Stamp Clerk 3 (Quarterstaff, True Strike): d20 16 +5 = 21 vs AC 12 — hit. 5 bludgeoning.',
      ],
    }),
  }, manifest);
  const yaest = compiled.beats.filter(b => b.slug === 'yaest' && b.kind !== 'hero_hit' && b.kind !== 'hero_ko');
  assert.ok(yaest.length >= 4, compiled.beats.map(b => `${b.kind}:${b.actor}:${b.slot}`).join(' | '));
  assert.ok(yaest.every(b => String(b.asset?.src || '').includes('/yaest/')));
  assert.ok(yaest.some(b => b.say === 'Hear this chorus!'));
  assert.ok(yaest.some(b => b.asset.src === 'assets/cutins/yaest/spell_psychic_hex.webp'));
  assert.ok(compiled.beats.some(b => b.slug === 'biggus' && b.kind === 'hero_spell' && b.asset.src === 'assets/cutins/biggus/buff_sacred_aura.webp'));
  assert.ok(compiled.beats.some(b => b.slug === 'gorlock' && b.asset.src?.includes('/gorlock/')));
  assert.ok(compiled.beats.some(b => b.slug === 'boobington' && b.kind === 'hero_spell' && b.asset.src === 'assets/cutins/boobington/spell_elemental_control.webp'));
  assert.equal(heroSlug('Yäest of Nutrient'), 'yaest');
  const slides = slideshowSlides(compiled, { captions: splitRecapCaptions(MULTI_RECAP) });
  assert.ok(slides.some(s => s.slug === 'yaest' && String(s.asset?.src || '').includes('/yaest/')), slides.map(s => `${s.actor}:${s.slug}:${s.asset?.src}`).join(' | '));
});

test('full multi-paragraph recaps produce 4–6 slides and keep every sentence', () => {
  const compiled = compilePlayback({
    battle: partyBattle({
      combatants: [
        { uid: 'hero-p1', cid: 'hero-p1', name: 'Biggus Dickus', kind: 'pc', side: 'party', hp: 22, max: 28 },
        { uid: 'hero-p2', cid: 'hero-p2', name: 'Gorlock the Queerslayer', kind: 'pc', side: 'party', hp: 24, max: 28 },
        { uid: 'hero-p3', cid: 'hero-p3', name: 'Boobington', kind: 'pc', side: 'party', hp: 20, max: 26 },
        { uid: 'hero-p4', cid: 'hero-p4', name: 'Yäest of Nutrient', kind: 'pc', side: 'party', hp: 18, max: 21 },
        { uid: 'f1', name: 'Stamp Clerk 1', kind: 'npc', side: 'foe', hp: 0, max: 12 },
        { uid: 'f2', name: 'Stamp Clerk 3', kind: 'npc', side: 'foe', hp: 8, max: 12 },
      ],
      lines: [
        'Yäest of Nutrient casts Tasha\'s Hideous Laughter.',
        'Stamp Clerk 3 fails (8 vs DC 12): 0 psychic.',
        'Yäest of Nutrient casts Heat Metal.',
        'Stamp Clerk 3 takes 11 fire from the red-hot metal (CON 15 vs DC 12: keeps hold of it).',
        'Gorlock the Queerslayer → Stamp Clerk 1 (Scimitar): d20 19 +5 = 24 vs AC 12 — CRITICAL HIT! 14 slashing.',
        'Stamp Clerk 1 falls.',
        'Stamp Clerk 3 → Biggus Dickus (Unarmed Strike): d20 3/18 dis +3 = 6 vs AC 19 — miss.',
        'Biggus Dickus casts Cure Wounds.',
        'Gorlock the Queerslayer regains 7 HP (Cure Wounds).',
        'Boobington casts Poison Spray.',
        'Stamp Clerk 3 saves (16 vs DC 12): 0 poison.',
      ],
    }),
  }, manifest);
  assert.ok(compiled.beats.length >= 7, compiled.beats.map(b => b.kind + ':' + b.actor).join(','));
  const captions = splitRecapCaptions(MULTI_RECAP);
  assert.ok(captions.length >= 8, captions.length);
  assert.ok(captions.every(c => !/^The tale continues$/i.test(c)));
  const slides = slideshowSlides(compiled, { captions });
  assert.ok(slides.length >= RECAP_SLIDE_MIN && slides.length <= RECAP_SLIDE_MAX, `slide count ${slides.length}`);
  assert.ok(slides.every(s => s.caption && s.caption !== 'The tale continues'));
  assert.ok(slides.some(s => (s.caption.match(/[.!?]/g) || []).length >= 2), slides.map(s => s.caption).join(' || '));
  const packed = slides.map(s => s.caption).join(' ');
  for (const sentence of captions) assert.ok(packed.includes(sentence), sentence);
  assert.equal(normalizeRecapText(packed), normalizeRecapText(captions.join(' ')));
  assert.ok(slides.some(s => s.slug === 'yaest' && String(s.asset?.src || '').includes('assets/cutins/yaest/')));
  assert.ok(recapSlideTarget(captions.length, compiled.beats.length) <= RECAP_SLIDE_MAX);
  const groups = packCaptionGroups(captions, slides.length);
  assert.equal(groups.join(' '), captions.join(' '));
  const visuals = selectRecapVisuals(compiled.beats, slides.length);
  assert.ok(visuals.some(v => v.slug === 'yaest'));
});

test('actionMap normalizes spell names and resolves hero-specific still slots', () => {
  assert.equal(normalizeActionKey("Tasha's Hideous Laughter"), 'tashas_hideous_laughter');
  assert.equal(normalizeActionKey('Healing Word'), 'healing_word');
  assert.equal(normalizeActionKey('Bardic Inspiration'), 'bardic_inspiration');
  assert.equal(normalizeActionKey('Lute of Percussion'), 'lute_of_percussion');
  assert.equal(normalizeActionKey('Shield (reaction): AC 24'), 'shield');

  assert.equal(slotForAction(manifest, 'Yäest of Nutrient', "Tasha's Hideous Laughter", { spell: true }), 'spell_psychic_hex');
  assert.equal(slotForAction(manifest, 'Yäest of Nutrient', 'Healing Word', { spell: true }), 'spell_heal_inspire');
  assert.equal(slotForAction(manifest, 'Yäest of Nutrient', 'Bardic Inspiration', { spell: true }), 'spell_heal_inspire');
  assert.equal(slotForAction(manifest, 'Yäest of Nutrient', 'Thunderwave', { spell: true }), 'signature_lute_drop');
  assert.equal(slotForAction(manifest, 'Yäest of Nutrient', 'Vicious Mockery', { spell: true }), 'spell_ranged');
  assert.equal(slotForAction(manifest, 'Yäest of Nutrient', 'Heat Metal', { spell: true }), 'spell_ranged');
  assert.equal(slotForAction(manifest, 'Yäest of Nutrient', 'Dart', { attack: true }), 'dash_dart_hazard');
  assert.equal(slotForAction(manifest, 'Yäest of Nutrient', 'crit', { crit: true }), 'signature_lute_drop');

  assert.equal(slotForAction(manifest, 'Biggus Dickus', 'Bless', { spell: true }), 'buff_sacred_aura');
  assert.equal(slotForAction(manifest, 'Biggus Dickus', 'Lay on Hands', { spell: true }), 'heal_lay_on_hands');
  assert.equal(slotForAction(manifest, 'Biggus Dickus', 'Longsword of Massive Girth', { attack: true }), 'melee_primary');
  assert.equal(slotForAction(manifest, 'Biggus Dickus', 'Divine Smite', { crit: true }), 'signature_crit_finisher');
  assert.equal(slotForAction(manifest, 'Biggus Dickus', 'Unknown Hexblade Curse', { spell: true }), 'spell_ranged');
  assert.equal(slotForAction(manifest, 'Biggus Dickus', 'Mystery Flail', { attack: true }), 'melee_primary');

  assert.equal(slotForAction(manifest, 'Boobington', 'Poison Spray', { spell: true }), 'spell_elemental_control');
  assert.equal(slotForAction(manifest, 'Boobington', 'Fireball', { spell: true }), 'spell_aoe_fire');
  assert.equal(slotForAction(manifest, 'Boobington', 'Shield', { spell: true }), 'defend_shield_ward');
  assert.equal(slotForAction(manifest, 'Boobington', 'Misty Step', { spell: true }), 'dash_misty_hazard');
  assert.equal(slotForAction(manifest, 'Boobington', 'Made Up Cantrip', { spell: true }), 'spell_ranged');

  assert.equal(slotForAction(manifest, 'Gorlock the Queerslayer', 'Action Surge', { attack: true }), 'signature_action_surge');
  assert.equal(slotForAction(manifest, 'Gorlock the Queerslayer', 'Second Wind', { spell: true }), 'heal_second_wind');
  assert.equal(slotForAction(manifest, 'Gorlock the Queerslayer', 'Shove', { attack: true }), 'shove_hazard');
  assert.equal(slotForAction(manifest, 'Gorlock the Queerslayer', 'Dodge', { attack: true }), 'dash_guard');
  assert.equal(slotForAction(manifest, 'Gorlock the Queerslayer', 'Scimitar', { attack: true }), 'melee_primary');
  assert.equal(slotForAction(manifest, 'Gorlock the Queerslayer', 'taking_hit', { takingHit: true }), 'taking_hit');
  assert.equal(slotForAction(manifest, 'Gorlock the Queerslayer', 'knocked_out', { knockedOut: true }), 'knocked_out');
  assert.equal(slotForAction(manifest, 'Gorlock the Queerslayer', 'mop_up', { mopUp: true }), 'signature_action_surge');
});

test('compilePlayback uses action-specific stills for Yäest, Biggus, Boobington, and Gorlock', () => {
  const compiled = compilePlayback({
    battle: partyBattle({
      lines: [
        'Biggus Dickus casts Bless.',
        'Biggus Dickus invokes Sacred Weapon (+3 to hit).',
        'Yäest of Nutrient casts Healing Word.',
        'Gorlock the Queerslayer regains 6 HP (Healing Word).',
        'Yäest of Nutrient inspires Biggus Dickus (1d8).',
        "Yäest of Nutrient casts Tasha's Hideous Laughter.",
        'Sergeant Brask resists Tasha\'s Hideous Laughter (15 vs DC 12).',
        'Yäest of Nutrient casts Thunderwave.',
        'Sergeant Brask fails (7 vs DC 12): 8 thunder.',
        'Boobington casts Poison Spray.',
        'Sergeant Brask saves (16 vs DC 12): 0 poison.',
        'Boobington casts Shield.',
        'Gorlock the Queerslayer uses Action Surge!',
        'Gorlock the Queerslayer → Sergeant Brask (Club): d20 18 +5 = 23 vs AC 15 — hit. 7 bludgeoning.',
        'Gorlock the Queerslayer regains 9 HP (Second Wind).',
        'Yäest of Nutrient casts Made Up Ballad.',
        'Sergeant Brask takes the Dodge action.',
      ],
    }),
  }, manifest);
  const src = (slug, file) => compiled.beats.some(b => b.slug === slug && b.asset?.src === `assets/cutins/${slug}/${file}`);
  assert.ok(src('biggus', 'buff_sacred_aura.webp'), compiled.beats.map(b => `${b.actor}:${b.slot}:${b.asset?.src}`).join(' | '));
  assert.ok(src('yaest', 'spell_heal_inspire.webp'));
  assert.ok(src('yaest', 'spell_psychic_hex.webp'));
  assert.ok(src('yaest', 'signature_lute_drop.webp'));
  assert.ok(src('yaest', 'spell_ranged.webp'));
  assert.ok(src('boobington', 'spell_elemental_control.webp'));
  assert.ok(src('boobington', 'defend_shield_ward.webp'));
  assert.ok(src('gorlock', 'signature_action_surge.webp'));
  assert.ok(src('gorlock', 'heal_second_wind.webp'));
  for (const url of collectBeatAssetUrls(compiled.beats).filter(u => String(u).includes('/cutins/'))) {
    const [, slug, file] = url.match(/cutins\/([^/]+)\/([^/?]+)/) || [];
    assert.ok(listedAssetPath(manifest, slug, file), url);
    assert.ok(existsSync(join(root, 'assets/cutins', slug, file)), url);
  }
});

test('battle-night auto-recap eligibility requires a resolved fight with beats and skips reduced motion', () => {
  const battle = partyBattle({
    lines: ['Biggus Dickus → Sergeant Brask (Longsword): d20 18 +6 = 24 vs AC 15 — hit. 8 slashing.'],
  });
  const result = { narration: 'Biggus held the door.', battle };
  const compiled = compilePlayback(result, manifest);
  assert.equal(canAutoPlayBattleRecap(result, compiled), true);
  assert.equal(canAutoPlayBattleRecap(result, compiled, { reducedMotion: true }), false);
  assert.equal(canAutoPlayBattleRecap(result, compiled, { norecap: true }), false);
  assert.equal(canAutoPlayBattleRecap({ narration: 'A quiet night at the bar.' }, { beats: [] }), false);
  assert.equal(canAutoPlayBattleRecap({ battle: { started: true, lines: [] } }, { beats: [{ kind: 'hero_attack' }] }), false);
  assert.equal(canAutoPlayBattleRecap({ battle }, { beats: [] }), false);
  assert.equal(recapOutcomeLabel({ battle: { status: 'victory', round: 3 } }), 'Victory');
  assert.equal(recapOutcomeLabel({ battle: { unfinished: true, round: 2, status: 'awaiting_orders' } }), 'Round 2 complete');
});

function installFakeDom() {
  const docListeners = { keydown: [] };
  const matchSel = (node, sel) => {
    if (!node || !sel) return false;
    if (sel.includes(',')) return sel.split(',').some(part => matchSel(node, part.trim()));
    if (sel.startsWith('.')) return String(node.className || '').split(/\s+/).includes(sel.slice(1));
    if (sel.startsWith('[') && sel.endsWith(']')) {
      const body = sel.slice(1, -1);
      const eq = body.indexOf('=');
      if (eq < 0) return node.attrs[body] != null;
      const key = body.slice(0, eq);
      const val = body.slice(eq + 1).replace(/^['"]|['"]$/g, '');
      return node.attrs[key] === val;
    }
    return node.tagName === sel.toUpperCase();
  };
  class FakeEl {
    constructor(tag) {
      this.tagName = String(tag || 'div').toUpperCase();
      this.children = [];
      this.parentNode = null;
      this.attrs = {};
      this.dataset = {};
      this.className = '';
      this.hidden = false;
      this.disabled = false;
      this.textContent = '';
      this.style = {};
      this._html = '';
      this._listeners = {};
      const self = this;
      this.classList = {
        add: (...cs) => {
          const set = new Set(String(self.className || '').split(/\s+/).filter(Boolean));
          cs.forEach(c => set.add(c));
          self.className = [...set].join(' ');
        },
        remove: (...cs) => {
          const set = new Set(String(self.className || '').split(/\s+/).filter(Boolean));
          cs.forEach(c => set.delete(c));
          self.className = [...set].join(' ');
        },
        contains: c => String(self.className || '').split(/\s+/).includes(c),
      };
    }
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        this.dataset[camel] = String(v);
      }
    }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    remove() {
      if (!this.parentNode) return;
      this.parentNode.children = this.parentNode.children.filter(c => c !== this);
      this.parentNode = null;
    }
    addEventListener(type, fn) { (this._listeners[type] ||= []).push(fn); }
    dispatch(type, extra = {}) {
      const event = { type, target: extra.target || this, preventDefault() {}, ...extra };
      for (const fn of this._listeners[type] || []) fn(event);
      return event;
    }
    get innerHTML() { return this._html; }
    set innerHTML(v) { this._html = String(v ?? ''); }
    querySelectorAll(sel) {
      const out = [];
      const walk = node => {
        if (node !== this && matchSel(node, sel)) out.push(node);
        for (const child of node.children) walk(child);
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    closest(sel) {
      let node = this;
      while (node) {
        if (matchSel(node, sel)) return node;
        node = node.parentNode;
      }
      return null;
    }
    focus() {}
  }
  const body = new FakeEl('body');
  const document = {
    body,
    createElement: tag => new FakeEl(tag),
    querySelector: sel => body.querySelector(sel) || (matchSel(body, sel) ? body : null),
    addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); },
    removeEventListener: (type, fn) => { docListeners[type] = (docListeners[type] || []).filter(f => f !== fn); },
    key(key, target) {
      const event = { key, target: target || body, preventDefault() {} };
      for (const fn of docListeners.keydown || []) fn(event);
    },
  };
  globalThis.document = document;
  return document;
}

function click(node) {
  const overlay = node.closest('.pb-overlay');
  overlay.dispatch('click', { target: node });
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function slideshowFixture() {
  const compiled = compilePlayback({
    entries: [{ name: 'Biggus Dickus', say: 'Hold the door!' }],
    battle: partyBattle({
      lines: [
        'Biggus Dickus → Sergeant Brask (Longsword): d20 18 +6 = 24 vs AC 15 — hit. 8 slashing.',
        'Sergeant Brask → Biggus Dickus (Mace): d20 12 +5 = 17 vs AC 19 — miss.',
        'Yäest of Nutrient → Sergeant Brask (Vicious Mockery): d20 16 +5 = 21 vs AC 15 — hit. 6 psychic.',
      ],
    }),
  }, manifest);
  const captions = splitRecapCaptions('Biggus cut Brask at the door. The sergeant swung and missed. Yäest mocked the last grey sash.');
  return { compiled, captions };
}

test('slideshow holds each slide until Next, with Back, Skip, summary, and Replay reset', async () => {
  const document = installFakeDom();
  const { compiled, captions } = slideshowFixture();
  const slides = slideshowSlides(compiled, { captions });
  assert.ok(slides.length >= 3);
  const summaryHtml = `<div class="pb-end" data-pbend="1"><div class="title">Night recap</div><div class="card"><span class="r warn">HP −4</span></div><div class="pb-end-actions"><button type="button" class="btn gold" data-pbback="1">Back to the table</button><button type="button" class="btn" data-pbreplay="1">Replay</button><button type="button" class="btn ghost" data-pbread="1">Read full recap</button></div></div>`;
  const player = await playCompiled(compiled, {
    recapMode: true,
    captions,
    summaryHtml,
    reducedMotion: true,
  });
  const overlay = player.overlay;
  const caption = overlay.querySelector('.pb-caption');
  const count = overlay.querySelector('[data-pbcount]');
  const nextBtn = overlay.querySelector('[data-pbnext]');
  const backBtn = overlay.querySelector('[data-pbprev]');
  const skipBtn = overlay.querySelector('[data-pbskip]');

  assert.equal(count.textContent, `1 / ${slides.length}`);
  assert.equal(backBtn.disabled, true);
  assert.equal(nextBtn.textContent, slides.length === 1 ? 'Summary →' : 'Next →');
  assert.equal(caption.hidden, false);
  assert.equal(caption.textContent, slides[0].caption);
  assert.equal(overlay.querySelector('.pb-board').innerHTML.includes('pb-stage'), true);

  await sleep(TIMING.reduced + 250);
  assert.equal(count.textContent, `1 / ${slides.length}`, 'slideshow must not auto-advance after the beat settles');
  assert.equal(caption.textContent, slides[0].caption);

  click(nextBtn);
  assert.equal(count.textContent, `2 / ${slides.length}`);
  assert.equal(backBtn.disabled, false);
  assert.equal(caption.textContent, slides[1].caption);

  click(backBtn);
  assert.equal(count.textContent, `1 / ${slides.length}`);
  assert.equal(caption.textContent, slides[0].caption);

  click(nextBtn);
  click(nextBtn);
  while (count.textContent !== `${slides.length} / ${slides.length}`) click(nextBtn);
  assert.equal(nextBtn.textContent, 'Summary →');
  assert.equal(caption.textContent, slides[slides.length - 1].caption);

  click(nextBtn);
  assert.equal(overlay.classList.contains('pb-ended'), true);
  assert.match(overlay.querySelector('.pb-board').innerHTML, /data-pbend="1"/);
  assert.match(overlay.querySelector('.pb-board').innerHTML, /Replay/);
  assert.equal(overlay.querySelector('.pb-nav').hidden, true);

  overlay.dispatch('click', { target: { closest: sel => (String(sel).includes('data-pbreplay') ? {} : null) } });
  assert.equal(overlay.classList.contains('pb-ended'), false);
  assert.equal(count.textContent, `1 / ${slides.length}`);
  assert.equal(caption.textContent, slides[0].caption);
  assert.equal(backBtn.disabled, true);

  click(skipBtn);
  assert.equal(overlay.classList.contains('pb-ended'), true);
  player.close();
  assert.equal(document.querySelector('.pb-overlay'), null);
});

test('slideshow Next during animation advances immediately and keyboard controls work', async () => {
  const document = installFakeDom();
  const { compiled, captions } = slideshowFixture();
  const slides = slideshowSlides(compiled, { captions });
  const player = await playCompiled(compiled, {
    recapMode: true,
    captions,
    summaryHtml: '<div class="pb-end" data-pbend="1">Summary</div>',
    reducedMotion: false,
  });
  const overlay = player.overlay;
  const count = overlay.querySelector('[data-pbcount]');
  const nextBtn = overlay.querySelector('[data-pbnext]');
  assert.equal(count.textContent, `1 / ${slides.length}`);
  click(nextBtn);
  assert.equal(count.textContent, `2 / ${slides.length}`, 'Next during the beat animation advances without waiting');

  document.key('ArrowLeft');
  assert.equal(count.textContent, `1 / ${slides.length}`);
  document.key('ArrowRight');
  assert.equal(count.textContent, `2 / ${slides.length}`);
  document.key(' ');
  assert.equal(count.textContent, `3 / ${slides.length}`);
  document.key('Escape');
  assert.equal(overlay.classList.contains('pb-ended'), true);
  document.key('Escape');
  assert.equal(document.querySelector('.pb-overlay'), null);
  player.close();
});
