import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  heroSlug, resolveCutin, compilePlayback, finisherBeats, hasFinisher, playbackControlsHtml,
  manifestAssetFiles, collectBeatAssetUrls, listedAssetPath, CUTIN_ASSET_ROOT,
  recapNarrationOf, splitRecapCaptions, distributeCaptions, captionHoldMs, canAutoPlayBattleRecap,
  recapOutcomeLabel, TIMING, slideshowSlides, playCompiled, expandPlayBeats,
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

  const yaestHi = resolveCutin(manifest, 'Yäest of Nutrient', 'spell_ranged', { highlight: true, clipSlot: 'signature_crit_finisher' });
  assert.equal(yaestHi.src, 'assets/cutins/yaest/spell_ranged.webp');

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
  assert.equal(files.filter(f => f.kind === 'still').length, 17);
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
  assert.ok(compiled.beats.some(b => b.kind === 'hero_spell' && b.actor === 'Boobington' && b.slot === 'spell_ranged'));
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

test('splitRecapCaptions breaks GM narration into readable sentence captions', () => {
  const text = 'Biggus held the Wet Whistle door. Yäest mocked Sergeant Brask, and the mace missed. The grey sashes left one notice on the wood.';
  const caps = splitRecapCaptions(text);
  assert.equal(caps.length, 3);
  assert.match(caps[0], /Wet Whistle door/);
  assert.match(caps[1], /mocked Sergeant Brask/);
  assert.match(caps[2], /one notice/);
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

test('distributeCaptions rotates narration across playback beats without dropping a caption', () => {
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
  const mapped = distributeCaptions(compiled.beats, captions);
  assert.equal(mapped.length, compiled.beats.length);
  assert.ok(mapped.every(b => b.caption));
  assert.equal(mapped[0].caption, captions[0]);
  assert.ok(mapped.some(b => b.caption === captions[captions.length - 1]));
  assert.ok(captionHoldMs(captions[0], TIMING.standard) >= compiled.beats[0].durationMs);
  const joined = mapped.map(b => b.caption).join(' ');
  for (const cap of captions) assert.ok(joined.includes(cap), cap);
});

test('distributeCaptions gives leftover narration its own slides when captions outnumber beats', () => {
  const beats = [
    { kind: 'hero_attack', actor: 'Biggus Dickus', durationMs: TIMING.standard },
    { kind: 'enemy_impact', actor: 'Sergeant Brask', durationMs: TIMING.standard },
  ];
  const captions = [
    'The door held.',
    'Brask swung wide.',
    'Yäest answered with a chorus.',
    'The grey sashes broke.',
    'The Wet Whistle went quiet.',
  ];
  const mapped = distributeCaptions(beats, captions);
  assert.equal(mapped.length, captions.length);
  assert.deepEqual(mapped.map(b => b.caption), captions);
  const actors = new Set(mapped.map(b => b.actor));
  assert.ok(actors.has('Biggus Dickus'));
  assert.ok(actors.has('Sergeant Brask'));
  const slides = slideshowSlides({ beats }, { captions });
  assert.equal(slides.length, captions.length);
  assert.equal(expandPlayBeats(beats).length, 2);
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
