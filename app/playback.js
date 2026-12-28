// Phase 3: compile a resolved battle night into anime-style playback beats, then play them in the browser.
// Pure compile/resolve helpers run in Node. Overlay playback uses only files listed in manifest.json (zero 404s).
// Combat stays 1 round per lock; this module never writes Firebase or the save.

import { spriteFor } from './content/battle-sprites.js';

export const CUTIN_MANIFEST_URL = 'assets/cutins/manifest.json';
export const CUTIN_ASSET_ROOT = 'assets/cutins';

export const TIMING = {
  standard: 1400,
  highlight: 2500,
  pile: 780,
  finisher: 2600,
  reduced: 450,
  minStandard: 1000,
  maxStandard: 1800,
  minHighlight: 2200,
  maxHighlight: 2800,
  budgetMs: 12000,
  captionMin: 2200,
  captionMax: 4200,
  captionWordMs: 170,
};

const SIGNATURE_RE = /\b(Divine Smite|Searing Smite|Thunderous Smite|Wrathful Smite|Branding Smite|Banishing Smite|Sorcerous Burst|Lute Shockwave|Club Smash|Stunning Strike|Sneak Attack)\b/i;
const RANGED_RE = /\b(bow|crossbow|javelin|sling|dart|musket|pistol|firearm|bolt|arrow|fire bolt|eldritch blast|ray of|guiding bolt|scorching ray|magic missile|vicious mockery|sacred flame|chill touch|toll the dead|acid splash|poison spray|produce flame|starry wisp|true strike)\b/i;
const SPELL_RE = /\b(bolt|blast|burst|missile|mockery|flame|touch|smite|ray|word|wave|sphere|storm|cloud|glyph|hex|curse|bless|shield|armor|armour|ward|heal|cure|prayer)\b/i;

const ATTACK_RE = /^(.+?) → (.+?) \((.+?)\): d20 ([0-9/]+)(?: (adv|dis))? ([+\-−]\d+) = (\d+) vs AC (\d+) — (miss\.|hit\.|CRITICAL HIT!)(?:\s+(.+))?$/;
const CAST_RE = /^(.+?) casts (.+?)(?: at level \d+)?\.$/;
const DART_RE = /^Magic Missile dart → (.+?): (\d+) (\w+)\.$/;
const HEAL_RE = /^(.+?) regains (\d+) HP(?: \((.+?)\))?/;
const DODGE_RE = /^(.+?) takes the (Dodge|Dash|Disengage) action\.$/;
const SURGE_RE = /^(.+?) uses Action Surge!$/;
const INSPIRE_RE = /^(.+?) inspires (.+?) \(/;
const SACRED_RE = /^(.+?) invokes Sacred Weapon\b/;
const USE_RE = /^(.+?) uses (?!up )(.+)\.$/;
export const RECAP_SLIDE_MIN = 4;
export const RECAP_SLIDE_MAX = 6;
const HERO_DOWN_RE = /^(.+?) drops to 0 HP\b/;
const DIES_RE = /^(.+?) DIES\b/;
const FALLS_RE = /^(.+?) falls\.$/;
const HAZARD_RE = /^(.+?) takes (\d+) (\w+) from (.+)\.$/;
const SAVE_RE = /^(.+?) (saves|fails) \((\d+) vs DC (\d+)\): (\d+) (\w+)/;
const ORDER_RE = /\((this round|standing order|Cautious stance|Support stance|Aggressive stance|repeating orders)\)/;

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function foldName(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function normalizeActionKey(name) {
  return String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[''`´’]/g, '')
    .replace(/\(.*?\)/g, ' ')
    .replace(/:.*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
}

function actionMapFor(manifest, heroNameOrId) {
  const slug = heroSlug(heroNameOrId) || (manifest?.heroes?.[heroNameOrId] ? heroNameOrId : null);
  return { slug, map: (slug && manifest?.heroes?.[slug]?.actionMap) || {} };
}

function mappedSlot(map, key) {
  return (key && map?.[key]) || null;
}

function lookupMappedSlot(map, actionName) {
  const raw = String(actionName || '');
  const key = normalizeActionKey(raw);
  if (mappedSlot(map, key)) return map[key];
  for (const part of raw.split(/[,/]/)) {
    const partKey = normalizeActionKey(part);
    if (mappedSlot(map, partKey)) return map[partKey];
  }
  if (!key) return null;
  const tokens = key.split('_').filter(Boolean);
  for (let n = tokens.length - 1; n >= 1; n--) {
    const prefix = tokens.slice(0, n).join('_');
    if (mappedSlot(map, prefix)) return map[prefix];
  }
  for (const tok of tokens) {
    if (mappedSlot(map, tok)) return map[tok];
  }
  return null;
}

export function slotForAction(manifest, heroNameOrId, actionName, {
  spell = false,
  attack = false,
  crit = false,
  finisher = false,
  mopUp = false,
  takingHit = false,
  knockedOut = false,
} = {}) {
  const { map } = actionMapFor(manifest, heroNameOrId);
  if (knockedOut) return mappedSlot(map, 'knocked_out') || mappedSlot(map, 'ko') || 'knocked_out';
  if (takingHit) return mappedSlot(map, 'taking_hit') || mappedSlot(map, 'damaged') || 'taking_hit';
  if (mopUp) {
    const slot = mappedSlot(map, 'mop_up') || mappedSlot(map, 'finisher') || mappedSlot(map, 'crit');
    if (slot) return slot;
  }
  if (finisher) {
    const slot = mappedSlot(map, 'finisher') || mappedSlot(map, 'crit');
    if (slot) return slot;
  }
  if (crit) {
    const slot = mappedSlot(map, 'crit');
    if (slot) return slot;
  }
  const mapped = lookupMappedSlot(map, actionName);
  if (mapped) return mapped;
  if (spell) return mappedSlot(map, 'spell') || mappedSlot(map, 'cantrip') || mappedSlot(map, 'ranged') || 'spell_ranged';
  if (attack || actionName) return mappedSlot(map, 'attack') || mappedSlot(map, 'melee') || 'melee_primary';
  return spell ? 'spell_ranged' : 'melee_primary';
}

export function heroSlug(nameOrId) {
  const raw = String(nameOrId || '').trim();
  if (!raw) return null;
  const folded = foldName(raw);
  if (!folded) return null;
  if (folded === 'biggus' || folded.startsWith('biggus ')) return 'biggus';
  if (folded === 'boobington' || folded.startsWith('boobington ')) return 'boobington';
  if (folded === 'gorlock' || folded.startsWith('gorlock ') || /\bgorlock\b/.test(folded) || folded.replace(/\s+/g, '').includes('gorlock')) return 'gorlock';
  if (folded === 'yaest' || folded.startsWith('yaest ')) return 'yaest';
  if (['biggus', 'boobington', 'gorlock', 'yaest'].includes(folded)) return folded;
  return null;
}

export function listedAssetPath(manifest, slug, file) {
  if (!slug || !file || !manifest?.heroes?.[slug]) return null;
  const hero = manifest.heroes[slug];
  const stills = hero.stills || {};
  const clips = hero.clips || {};
  const listed = [...Object.values(stills), ...Object.values(clips)].filter(Boolean);
  if (!listed.includes(file)) return null;
  return `${CUTIN_ASSET_ROOT}/${slug}/${file}`;
}

function stillFile(hero, slot) {
  const file = hero?.stills?.[slot];
  return file || null;
}

function clipFile(hero, slot) {
  const file = hero?.clips?.[slot];
  return file || null;
}

function fallbackSlot(hero, slot, highlight) {
  if (stillFile(hero, slot) || clipFile(hero, slot)) return slot;
  if (highlight) {
    const critSlot = hero?.actionMap?.crit || 'signature_crit_finisher';
    if (stillFile(hero, critSlot) || clipFile(hero, critSlot)) return critSlot;
  }
  if (stillFile(hero, 'spell_ranged')) return slot && /spell|ranged|heal|buff|inspire|hex/.test(slot) ? 'spell_ranged' : (stillFile(hero, 'melee_primary') ? 'melee_primary' : 'spell_ranged');
  if (stillFile(hero, 'melee_primary')) return 'melee_primary';
  return slot;
}

// Resolution order: listed clip for the slot → matching still → crit/fallback still → null (badge, no fetch).
export function resolveCutin(manifest, heroNameOrId, slot, { highlight = false, clipSlot = null } = {}) {
  const slug = heroSlug(heroNameOrId) || (manifest?.heroes?.[heroNameOrId] ? heroNameOrId : null);
  if (!slug || !manifest?.heroes?.[slug]) {
    return { slug: slug || null, kind: 'badge', src: null, poster: null, slot: slot || null, clipSlot: clipSlot || null };
  }
  const hero = manifest.heroes[slug];
  const wantClip = clipSlot || slot || (highlight ? (slot === 'knocked_out' ? 'ko_or_victory' : (hero.actionMap?.crit || 'signature_crit_finisher')) : null);
  const clipKeys = [...new Set([clipSlot, slot, wantClip].filter(Boolean))];
  for (const key of clipKeys) {
    const clip = clipFile(hero, key);
    const clipSrc = listedAssetPath(manifest, slug, clip);
    if (clipSrc) {
      const posterSlot = (highlight && stillFile(hero, 'signature_crit_finisher') && (key === 'signature_crit_finisher' || slot === 'melee_primary' || slot === 'spell_ranged'))
        ? 'signature_crit_finisher'
        : (stillFile(hero, key) ? key : slot);
      const posterFile = stillFile(hero, posterSlot) || stillFile(hero, slot) || stillFile(hero, key);
      return { slug, kind: 'clip', src: clipSrc, poster: listedAssetPath(manifest, slug, posterFile), slot: posterSlot || slot, clipSlot: key };
    }
  }
  let useSlot = slot;
  if (highlight && (!slot || slot === 'melee_primary' || slot === 'spell_ranged')) {
    const critSlot = hero.actionMap?.crit || (stillFile(hero, 'signature_crit_finisher') ? 'signature_crit_finisher' : null);
    if (critSlot && (stillFile(hero, critSlot) || clipFile(hero, critSlot))) useSlot = critSlot;
  }
  useSlot = fallbackSlot(hero, useSlot, highlight);
  const file = stillFile(hero, useSlot);
  const src = listedAssetPath(manifest, slug, file);
  if (src) return { slug, kind: 'still', src, poster: src, slot: useSlot, clipSlot: wantClip };
  return { slug, kind: 'badge', src: null, poster: null, slot: slot || null, clipSlot: wantClip };
}

export function manifestAssetFiles(manifest) {
  const out = [];
  for (const [slug, hero] of Object.entries(manifest?.heroes || {})) {
    for (const file of Object.values(hero?.stills || {})) if (file) out.push({ slug, file, kind: 'still' });
    for (const file of Object.values(hero?.clips || {})) if (file) out.push({ slug, file, kind: 'clip' });
  }
  return out;
}

export function collectBeatAssetUrls(beats) {
  const urls = [];
  for (const b of beats || []) {
    if (b?.asset?.src) urls.push(b.asset.src);
    if (b?.asset?.poster && b.asset.poster !== b.asset.src) urls.push(b.asset.poster);
    if (b?.enemySprite) urls.push(b.enemySprite);
    for (const p of b?.pile || []) {
      if (p?.asset?.src) urls.push(p.asset.src);
      if (p?.asset?.poster && p.asset.poster !== p.asset.src) urls.push(p.asset.poster);
    }
  }
  return urls;
}

function combatantsOf(battle) {
  const raw = battle?.combatants;
  if (!raw) return [];
  return Array.isArray(raw) ? raw : Object.values(raw);
}

function isPc(c) {
  return !!(c && (c.kind === 'pc' || c.side === 'pc' || (c.side === 'party' && c.kind !== 'npc')));
}

function hpNum(c) {
  if (!c) return 0;
  if (typeof c.hp === 'number') return c.hp;
  return c.hp?.cur ?? 0;
}

function maxNum(c) {
  return c?.max ?? c?.maxHp ?? hpNum(c);
}

function indexRoster(battle, entries) {
  const byName = new Map();
  const byUid = new Map();
  const add = c => {
    if (!c) return;
    const row = {
      uid: c.uid || c.cid || c.name,
      cid: c.cid || null,
      name: c.name || c.uid,
      kind: c.kind || (c.side === 'party' ? 'pc' : 'npc'),
      side: c.side || (c.kind === 'pc' ? 'party' : 'foe'),
      hp: hpNum(c),
      max: maxNum(c),
      type: c.type || null,
      monster: c.monster || null,
      boss: !!c.boss,
    };
    byUid.set(row.uid, row);
    if (row.cid) byUid.set(row.cid, row);
    byName.set(foldName(row.name), row);
    const first = foldName(String(row.name).split(/\s+/)[0]);
    if (first && !byName.has(first)) byName.set(first, row);
  };
  for (const c of combatantsOf(battle)) add(c);
  for (const e of entries || []) add({ uid: e.cid, cid: e.cid, name: e.name, kind: 'pc', side: 'party', hp: 1, max: 1 });
  return { byName, byUid, list: [...byUid.values()].filter((v, i, a) => a.findIndex(x => x.uid === v.uid) === i) };
}

function findWho(roster, name) {
  if (!name) return null;
  const folded = foldName(name);
  if (roster.byName.has(folded)) return roster.byName.get(folded);
  for (const [k, v] of roster.byName) if (k.startsWith(folded) || folded.startsWith(k)) return v;
  const slug = heroSlug(name);
  if (slug) {
    for (const c of roster.list) if (heroSlug(c.name) === slug) return c;
  }
  return { uid: name, name, kind: heroSlug(name) ? 'pc' : 'npc', side: heroSlug(name) ? 'party' : 'foe', hp: 0, max: 0 };
}

function parseDamageBlob(blob) {
  if (!blob) return { total: 0, types: [], extras: [], signature: null };
  const extras = [];
  const paren = blob.match(/\(([^)]+)\)/);
  if (paren) extras.push(...paren[1].split(',').map(s => s.trim()).filter(Boolean));
  const signature = extras.find(x => SIGNATURE_RE.test(x)) || (SIGNATURE_RE.test(blob) ? blob.match(SIGNATURE_RE)[1] : null);
  const cleaned = blob.replace(/\([^)]*\)/g, ' ').replace(/\.$/, '');
  const parts = [...cleaned.matchAll(/(\d+)\s+([a-z]+)/gi)];
  const total = parts.reduce((s, m) => s + (+m[1]), 0);
  return { total, types: parts.map(m => m[2].toLowerCase()), extras, signature };
}

function looksRanged(atkName, pendingSpell) {
  if (pendingSpell) return true;
  const n = String(atkName || '');
  return RANGED_RE.test(n) || SPELL_RE.test(n);
}

function sayMap(entries) {
  const m = new Map();
  for (const e of entries || []) {
    const line = String(e?.say || '').trim();
    if (!line) continue;
    if (e.name) m.set(foldName(e.name), line);
    const slug = heroSlug(e.name);
    if (slug) m.set(slug, line);
  }
  return m;
}

function takeSay(says, used, who) {
  if (!who) return null;
  const keys = [foldName(who.name), heroSlug(who.name)].filter(Boolean);
  for (const k of keys) {
    if (used.has(k)) continue;
    if (says.has(k)) { used.add(k); return says.get(k); }
  }
  return null;
}

function foeSprite(who) {
  try { return spriteFor(who)?.src || 'assets/sprites/foe/fallback.webp'; } catch { return 'assets/sprites/foe/fallback.webp'; }
}

function stampFor(signature, crit) {
  if (signature) return String(signature).toUpperCase() + '!';
  if (crit) return 'CRIT!';
  return null;
}

function reconstructHp(roster, events) {
  const start = {};
  for (const c of roster.list) start[c.uid] = { hp: c.hp, max: c.max || c.hp };
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i];
    const row = start[ev.uid];
    if (!row) continue;
    if (ev.dmg) row.hp = Math.min(row.max || ev.dmg + row.hp, row.hp + ev.dmg);
    if (ev.heal) row.hp = Math.max(0, row.hp - ev.heal);
    if (ev.ko) row.hp = Math.max(row.hp, 1);
  }
  return start;
}

function battleOf(input) {
  if (!input) return { battle: null, entries: [], mopUp: null };
  if (input.battle) return { battle: input.battle, entries: input.entries || [], mopUp: input.mopUp || input.battle.mopUp || null, result: input };
  return { battle: input, entries: input.entries || [], mopUp: input.mopUp || null, result: input };
}

function pushBeat(beats, beat) {
  beats.push(beat);
}

function heroBeat({ manifest, who, slot, highlight, clipSlot, say, damage, heal, crit, signature, stamp, durationMs, kind, target }) {
  const asset = resolveCutin(manifest, who?.name || who?.uid, slot, { highlight, clipSlot });
  return {
    kind: asset.kind === 'badge' ? 'badge' : kind,
    actor: who?.name || 'Hero',
    actorUid: who?.uid || null,
    slug: asset.slug,
    target: target?.name || null,
    slot,
    highlight: !!highlight,
    asset,
    say: say || null,
    damage: damage ?? null,
    heal: heal ?? null,
    crit: !!crit,
    signature: signature || null,
    stamp: stamp || null,
    durationMs,
    fx: highlight ? ['speedlines', 'zoom', 'slash', 'shake'] : (damage ? ['slash', 'shake'] : ['speedlines']),
  };
}

function enemyBeat({ who, damage, hpBefore, hpAfter, hpMax, dtype, durationMs, stamp, flee }) {
  return {
    kind: flee ? 'mopup_quit' : 'enemy_impact',
    actor: who?.name || 'Foe',
    actorUid: who?.uid || null,
    enemySprite: foeSprite(who || {}),
    damage: damage ?? null,
    hpBefore: hpBefore ?? null,
    hpAfter: hpAfter ?? null,
    hpMax: hpMax ?? null,
    dtype: dtype || 'impact',
    stamp: stamp || null,
    flee: !!flee,
    durationMs,
    fx: ['slash', 'shake'],
    asset: { kind: 'sprite', src: foeSprite(who || {}), poster: null },
  };
}

function mopUpBeats(mopUp, roster, manifest, says, usedSay) {
  if (!mopUp?.mode) return [];
  const foe = roster.byUid.get(mopUp.foeUid) || findWho(roster, mopUp.foeName) || { name: mopUp.foeName || 'Foe', uid: mopUp.foeUid, max: mopUp.foeMaxHp, hp: 0 };
  const hpMax = mopUp.foeMaxHp || foe.max || 1;
  const hpBefore = mopUp.foeHpBefore ?? foe.hp ?? 0;
  const participants = (mopUp.participants || []).map(id => roster.byUid.get(id) || findWho(roster, id)).filter(Boolean);
  const mvp = roster.byUid.get(mopUp.mvpUid) || findWho(roster, mopUp.mvpName) || participants[0];
  const beats = [];
  if (mopUp.mode === 'solo_mvp') {
    const say = takeSay(says, usedSay, mvp);
    const mvpSlot = slotForAction(manifest, mvp?.name || mvp?.uid, 'mop_up', { mopUp: true, finisher: true, crit: true });
    pushBeat(beats, heroBeat({
      manifest, who: mvp, slot: mvpSlot, highlight: true, clipSlot: mvpSlot,
      say, damage: hpBefore, crit: true, signature: 'Finisher', stamp: 'KO!', durationMs: TIMING.finisher, kind: 'mopup_solo', target: foe,
    }));
    pushBeat(beats, enemyBeat({ who: foe, damage: hpBefore, hpBefore, hpAfter: 0, hpMax, dtype: 'impact', durationMs: TIMING.highlight, stamp: 'KO!' }));
  } else if (mopUp.mode === 'party_pile_on') {
    const pile = (participants.length ? participants : roster.list.filter(isPc)).map(who => {
      const useSlot = slotForAction(manifest, who.name, 'mop_up', { mopUp: true });
      return {
        actor: who.name,
        slug: heroSlug(who.name),
        slot: useSlot,
        say: takeSay(says, usedSay, who),
        asset: resolveCutin(manifest, who.name, useSlot, { highlight: false }),
      };
    });
    pushBeat(beats, {
      kind: 'mopup_pile',
      actor: 'Party',
      pile,
      stamp: 'KO!',
      durationMs: TIMING.pile * Math.max(1, pile.length) + 900,
      fx: ['speedlines', 'shake'],
      asset: pile[0]?.asset || { kind: 'badge', src: null },
    });
    pushBeat(beats, enemyBeat({ who: foe, damage: hpBefore, hpBefore, hpAfter: 0, hpMax, dtype: 'impact', durationMs: TIMING.highlight, stamp: 'KO!' }));
  } else if (mopUp.mode === 'comedic_surrender') {
    const say = takeSay(says, usedSay, mvp);
    if (mvp) {
      pushBeat(beats, heroBeat({
        manifest, who: mvp, slot: slotForAction(manifest, mvp.name, 'attack', { attack: true }), highlight: false, say, durationMs: TIMING.standard, kind: 'hero_attack', target: foe,
      }));
    }
    pushBeat(beats, {
      ...enemyBeat({ who: foe, damage: 0, hpBefore, hpAfter: hpBefore, hpMax, dtype: 'surrender', durationMs: TIMING.finisher, stamp: 'I QUIT!', flee: true }),
      kind: 'mopup_quit',
      stamp: mopUp.label || 'I QUIT!',
    });
  }
  return beats;
}

function tighten(beats) {
  let total = beats.reduce((s, b) => s + (b.durationMs || 0), 0);
  if (total <= TIMING.budgetMs) return beats;
  return beats.map(b => {
    if (b.highlight || String(b.kind).startsWith('mopup')) return b;
    const next = Math.max(TIMING.minStandard, Math.round((b.durationMs || TIMING.standard) * TIMING.budgetMs / total));
    return { ...b, durationMs: Math.min(TIMING.maxStandard, next) };
  });
}

export function compilePlayback(input, manifest = { heroes: {} }) {
  const { battle, entries, mopUp } = battleOf(input);
  if (!battle || battle.started) return { beats: [], finisherFrom: 0, durationMs: 0, mopUp: mopUp || null };
  const roster = indexRoster(battle, entries);
  const says = sayMap(entries);
  const usedSay = new Set();
  const lines = Array.isArray(battle.lines) ? battle.lines : [];
  const pendingSpell = new Map();
  const events = [];
  const raw = [];
  let pendingCast = null;

  const flushPendingCast = () => {
    if (!pendingCast) return;
    const actor = findWho(roster, pendingCast.name);
    const spell = pendingCast.spell;
    const line = pendingCast.line;
    pendingSpell.delete(foldName(pendingCast.name));
    pendingSpell.delete(foldName(actor.name));
    pendingCast = null;
    if (!(isPc(actor) || heroSlug(actor.name))) return;
    raw.push({ type: 'cast', actor, spell, ranged: true, highlight: false, line });
  };

  for (const line of lines) {
    const text = String(line || '').trim();
    if (!text || ORDER_RE.test(text)) continue;
    if (mopUp?.summary && text === mopUp.summary) continue;
    if (/^Victory:|^Battle stops:|^Initiative:/.test(text)) continue;

    const cast = text.match(CAST_RE);
    if (cast) {
      flushPendingCast();
      pendingCast = { name: cast[1], spell: String(cast[2] || '').replace(/\s*\(.*$/, '').replace(/:.*$/, '').trim(), line: text };
      pendingSpell.set(foldName(cast[1]), cast[2]);
      continue;
    }

    const atk = text.match(ATTACK_RE);
    if (atk) {
      const actor = findWho(roster, atk[1]);
      const sameCaster = pendingCast && (
        foldName(atk[1]) === foldName(pendingCast.name)
        || foldName(actor.name) === foldName(pendingCast.name)
        || (heroSlug(atk[1]) && heroSlug(atk[1]) === heroSlug(pendingCast.name))
      );
      if (pendingCast && !sameCaster) flushPendingCast();
      const target = findWho(roster, atk[2]);
      const atkName = atk[3];
      const nat = String(atk[4]).split('/').map(Number);
      const crit = atk[9] === 'CRITICAL HIT!' || nat.includes(20);
      const miss = atk[9] === 'miss.';
      const dmg = miss ? { total: 0, types: [], extras: [], signature: null } : parseDamageBlob(atk[10] || '');
      const spell = pendingSpell.get(foldName(actor.name)) || pendingSpell.get(foldName(atk[1])) || (sameCaster ? pendingCast?.spell : null);
      pendingSpell.delete(foldName(actor.name));
      pendingSpell.delete(foldName(atk[1]));
      if (sameCaster) pendingCast = null;
      const ranged = looksRanged(atkName, spell);
      const signature = dmg.signature;
      const highlight = !!(crit || signature);
      raw.push({ type: 'attack', actor, target, atkName, crit, miss, dmg, spell, ranged, signature, highlight, line: text });
      if (!miss && dmg.total) events.push({ uid: target.uid, dmg: dmg.total });
      continue;
    }

    if (pendingCast) flushPendingCast();

    const dart = text.match(DART_RE);
    if (dart) {
      const target = findWho(roster, dart[1]);
      raw.push({ type: 'hazard', target, dmg: +dart[2], dtype: dart[3], label: 'Magic Missile', line: text });
      events.push({ uid: target.uid, dmg: +dart[2] });
      continue;
    }

    const dodge = text.match(DODGE_RE);
    if (dodge) {
      const actor = findWho(roster, dodge[1]);
      raw.push({ type: 'utility', actor, action: dodge[2], spell: false, line: text });
      continue;
    }

    const surge = text.match(SURGE_RE);
    if (surge) {
      const actor = findWho(roster, surge[1]);
      raw.push({ type: 'utility', actor, action: 'Action Surge', spell: false, line: text });
      continue;
    }

    const inspire = text.match(INSPIRE_RE);
    if (inspire) {
      const actor = findWho(roster, inspire[1]);
      raw.push({ type: 'utility', actor, action: 'Bardic Inspiration', spell: true, line: text });
      continue;
    }

    const sacred = text.match(SACRED_RE);
    if (sacred) {
      const actor = findWho(roster, sacred[1]);
      raw.push({ type: 'utility', actor, action: 'Sacred Weapon', spell: true, line: text });
      continue;
    }

    const used = text.match(USE_RE);
    if (used && (isPc(findWho(roster, used[1])) || heroSlug(used[1]))) {
      const actor = findWho(roster, used[1]);
      raw.push({ type: 'utility', actor, action: used[2], spell: false, line: text });
      continue;
    }

    const heal = text.match(HEAL_RE);
    if (heal) {
      const who = findWho(roster, heal[1]);
      raw.push({ type: 'heal', who, amount: +heal[2], source: heal[3] || '', line: text });
      events.push({ uid: who.uid, heal: +heal[2] });
      continue;
    }

    const down = text.match(HERO_DOWN_RE) || text.match(DIES_RE);
    if (down) {
      const who = findWho(roster, down[1]);
      raw.push({ type: 'down', who, line: text });
      events.push({ uid: who.uid, ko: true });
      continue;
    }

    const falls = text.match(FALLS_RE);
    if (falls) {
      const who = findWho(roster, falls[1]);
      raw.push({ type: 'falls', who, line: text });
      events.push({ uid: who.uid, ko: true });
      continue;
    }

    const hz = text.match(HAZARD_RE);
    if (hz) {
      const target = findWho(roster, hz[1]);
      raw.push({ type: 'hazard', target, dmg: +hz[2], dtype: hz[3], label: hz[4], line: text });
      events.push({ uid: target.uid, dmg: +hz[2] });
      continue;
    }

    const save = text.match(SAVE_RE);
    if (save && +save[5] > 0) {
      const target = findWho(roster, save[1]);
      raw.push({ type: 'save', target, dmg: +save[5], dtype: save[6], line: text });
      events.push({ uid: target.uid, dmg: +save[5] });
    }
  }
  flushPendingCast();

  const hp = reconstructHp(roster, events);
  const beats = [];
  const seenKo = new Set();

  const applyDmg = (who, dmg) => {
    const row = hp[who.uid] || { hp: who.max || dmg, max: who.max || dmg };
    const before = row.hp;
    row.hp = Math.max(0, before - dmg);
    hp[who.uid] = row;
    return { before, after: row.hp, max: row.max || who.max || before };
  };

  for (const ev of raw) {
    if (ev.type === 'cast') {
      const say = takeSay(says, usedSay, ev.actor);
      const slot = slotForAction(manifest, ev.actor.name, ev.spell, { spell: true });
      pushBeat(beats, heroBeat({
        manifest, who: ev.actor, slot, highlight: false,
        say, durationMs: TIMING.standard, kind: 'hero_spell',
      }));
    } else if (ev.type === 'utility') {
      const actorPc = isPc(ev.actor) || !!heroSlug(ev.actor.name);
      if (actorPc) {
        const say = takeSay(says, usedSay, ev.actor);
        const slot = slotForAction(manifest, ev.actor.name, ev.action, { spell: !!ev.spell, attack: !ev.spell });
        pushBeat(beats, heroBeat({
          manifest, who: ev.actor, slot, highlight: false,
          say, durationMs: TIMING.standard, kind: ev.spell ? 'hero_spell' : 'hero_attack',
        }));
      }
    } else if (ev.type === 'attack') {
      const actorPc = isPc(ev.actor) || !!heroSlug(ev.actor.name);
      const targetPc = isPc(ev.target) || !!heroSlug(ev.target.name);
      if (actorPc) {
        const actionName = ev.spell || ev.atkName;
        const slot = slotForAction(manifest, ev.actor.name, actionName, {
          spell: !!ev.spell || !!ev.ranged && looksRanged(ev.atkName, ev.spell),
          attack: true,
          crit: !!(ev.crit || ev.signature),
        });
        const say = takeSay(says, usedSay, ev.actor);
        pushBeat(beats, heroBeat({
          manifest, who: ev.actor, slot, highlight: ev.highlight, clipSlot: ev.highlight ? slot : null,
          say, damage: ev.miss ? null : ev.dmg.total || null, crit: ev.crit, signature: ev.signature,
          stamp: stampFor(ev.signature, ev.crit), durationMs: ev.highlight ? TIMING.highlight : TIMING.standard,
          kind: ev.highlight ? 'highlight' : (ev.ranged ? 'hero_spell' : 'hero_attack'), target: ev.target,
        }));
      } else {
        pushBeat(beats, enemyBeat({
          who: ev.actor, damage: ev.miss ? 0 : ev.dmg.total, hpBefore: null, hpAfter: null, hpMax: ev.actor.max,
          dtype: ev.dmg.types[0] || 'slash', durationMs: TIMING.standard, stamp: ev.crit ? 'CRIT!' : null,
        }));
      }
      if (!ev.miss && ev.dmg.total) {
        const snap = applyDmg(ev.target, ev.dmg.total);
        if (targetPc) {
          pushBeat(beats, heroBeat({
            manifest, who: ev.target, slot: slotForAction(manifest, ev.target.name, 'taking_hit', { takingHit: true }), highlight: false, say: null,
            damage: ev.dmg.total, crit: ev.crit, stamp: ev.crit ? 'CRIT!' : `−${ev.dmg.total}`,
            durationMs: TIMING.standard, kind: 'hero_hit', target: ev.actor,
          }));
        } else {
          pushBeat(beats, enemyBeat({
            who: ev.target, damage: ev.dmg.total, hpBefore: snap.before, hpAfter: snap.after, hpMax: snap.max,
            dtype: ev.dmg.types[0] || (ev.ranged ? 'fire' : 'slash'), durationMs: TIMING.standard,
            stamp: snap.after <= 0 ? 'KO!' : null,
          }));
        }
      }
    } else if (ev.type === 'heal') {
      const row = hp[ev.who.uid] || { hp: 0, max: ev.who.max };
      row.hp = Math.min(row.max || row.hp + ev.amount, row.hp + ev.amount);
      hp[ev.who.uid] = row;
      if (isPc(ev.who) || heroSlug(ev.who.name)) {
        const slot = slotForAction(manifest, ev.who.name, ev.source || 'heal', { spell: true });
        pushBeat(beats, heroBeat({
          manifest, who: ev.who, slot, highlight: false, heal: ev.amount, stamp: `+${ev.amount}`,
          durationMs: TIMING.standard, kind: 'hero_spell',
        }));
      }
    } else if (ev.type === 'hazard' || ev.type === 'save') {
      const snap = applyDmg(ev.target, ev.dmg);
      if (isPc(ev.target) || heroSlug(ev.target.name)) {
        pushBeat(beats, heroBeat({
          manifest, who: ev.target, slot: slotForAction(manifest, ev.target.name, 'taking_hit', { takingHit: true }), damage: ev.dmg, stamp: `−${ev.dmg}`,
          durationMs: TIMING.standard, kind: 'hero_hit',
        }));
      } else {
        pushBeat(beats, enemyBeat({
          who: ev.target, damage: ev.dmg, hpBefore: snap.before, hpAfter: snap.after, hpMax: snap.max,
          dtype: ev.dtype || 'fire', durationMs: TIMING.standard, stamp: snap.after <= 0 ? 'KO!' : null,
        }));
      }
    } else if (ev.type === 'down' || ev.type === 'falls') {
      if (seenKo.has(ev.who.uid)) continue;
      seenKo.add(ev.who.uid);
      if (isPc(ev.who) || heroSlug(ev.who.name)) {
        const koSlot = slotForAction(manifest, ev.who.name, 'knocked_out', { knockedOut: true });
        pushBeat(beats, heroBeat({
          manifest, who: ev.who, slot: koSlot, highlight: true, clipSlot: koSlot,
          stamp: 'KO!', durationMs: TIMING.highlight, kind: 'hero_ko',
        }));
      } else if (!beats.some(b => b.kind === 'enemy_impact' && b.actorUid === ev.who.uid && b.hpAfter === 0)) {
        const row = hp[ev.who.uid] || { hp: 0, max: ev.who.max };
        pushBeat(beats, enemyBeat({
          who: ev.who, damage: row.hp, hpBefore: row.hp, hpAfter: 0, hpMax: row.max, durationMs: TIMING.standard, stamp: 'KO!',
        }));
      }
    }
  }

  const finisherFrom = beats.length;
  const finish = mopUpBeats(mopUp, roster, manifest, says, usedSay);
  for (const b of finish) beats.push(b);
  const timed = tighten(beats);
  const firstHi = timed.findIndex(b => b.highlight || b.kind === 'hero_ko' || b.stamp === 'KO!');
  return {
    beats: timed,
    finisherFrom: finish.length ? finisherFrom : (firstHi < 0 ? timed.length : firstHi),
    durationMs: timed.reduce((s, b) => s + (b.durationMs || 0), 0),
    mopUp: mopUp || null,
  };
}

export function finisherBeats(compiled) {
  const beats = compiled?.beats || [];
  const from = compiled?.finisherFrom ?? 0;
  if (compiled?.mopUp) return beats.slice(from);
  return beats.filter(b => b.highlight || b.kind === 'hero_ko' || b.stamp === 'KO!');
}

export function hasFinisher(input, compiled = null) {
  const { battle, mopUp } = battleOf(input);
  if (mopUp?.mode) return true;
  const c = compiled || compilePlayback(input, { heroes: {} });
  return (c.beats || []).some(b => b.highlight || b.kind === 'hero_ko' || b.stamp === 'KO!' || String(b.kind).startsWith('mopup'));
}

export function playbackControlsHtml(input) {
  const { battle } = battleOf(input);
  if (!battle || battle.started) return '';
  const fin = hasFinisher(input);
  return `<div class="pb-controls" data-playback-controls="1">
    <button type="button" class="btn sm gold" data-t="replayround" style="width:auto">Replay Round</button>
    ${fin ? '<button type="button" class="btn sm" data-t="playfinisher" style="width:auto">Play Finisher</button>' : ''}
  </div>`;
}

export function recapNarrationOf(result) {
  return String(result?.narration || result?.recap || '').trim();
}

export function normalizeRecapText(text) {
  return String(text || '')
    .replace(/\r/g, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitRecapCaptions(text) {
  let raw = String(text || '').replace(/\r/g, '').trim();
  if (!raw) return [];
  raw = raw.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1');
  let previously = false;
  if (/^Previously:\s*/i.test(raw)) {
    previously = true;
    raw = raw.replace(/^Previously:\s*/i, '').trim();
  }
  const chunks = raw.split(/\n\s*\n/).map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const sentences = [];
  for (const chunk of chunks.length ? chunks : [raw.replace(/\s+/g, ' ').trim()]) {
    const bits = chunk.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
    for (const bit of bits) sentences.push(bit);
  }
  if (!sentences.length && raw) sentences.push(raw.replace(/\s+/g, ' ').trim());
  if (previously && sentences.length) {
    sentences[0] = `Previously: ${sentences[0].replace(/^Previously:\s*/i, '')}`;
  }
  return sentences;
}

export function recapSlideTarget(captionCount, beatCount = 0) {
  const caps = Math.max(0, captionCount | 0);
  if (caps <= 0) return Math.min(RECAP_SLIDE_MAX, Math.max(1, beatCount || 1));
  if (caps < RECAP_SLIDE_MIN) return caps;
  if (caps <= 8) return 4;
  if (caps <= 12) return 5;
  return RECAP_SLIDE_MAX;
}

function heroBeatSlug(beat) {
  return beat?.slug || heroSlug(beat?.actor) || null;
}

function isHeroActionBeat(beat) {
  if (!heroBeatSlug(beat) || beat.heal != null) return false;
  if (beat.slot === 'taking_hit' || beat.slot === 'knocked_out' || beat.kind === 'hero_hit') return false;
  return ['hero_attack', 'hero_spell', 'highlight', 'hero_ko', 'badge', 'mopup_solo'].includes(beat.kind)
    || !!beat.slot;
}

function recapBeatScore(beat) {
  if (!beat) return 0;
  if (beat.kind === 'hero_ko' || beat.stamp === 'KO!') return 100;
  if (beat.highlight) return 90;
  if (isHeroActionBeat(beat)) return 80;
  if (beat.kind === 'enemy_impact' && (beat.damage || beat.stamp === 'KO!')) return 55;
  if (beat.kind === 'hero_hit' || beat.slot === 'taking_hit') return 45;
  if (beat.kind === 'enemy_impact') return 30;
  return 10;
}

function fitVisualCount(visuals, count) {
  const list = Array.isArray(visuals) ? visuals.filter(Boolean) : [];
  if (!list.length) return [];
  const n = Math.max(1, count | 0);
  if (list.length === n) return list.map(b => ({ ...b }));
  if (list.length > n) return list.slice(0, n).map(b => ({ ...b }));
  const out = list.map(b => ({ ...b }));
  let i = 0;
  while (out.length < n) {
    out.push({ ...list[i % list.length] });
    i += 1;
  }
  return out;
}

export function selectRecapVisuals(beats, slideCount) {
  const list = expandPlayBeats(beats);
  const n = Math.max(1, Math.min(RECAP_SLIDE_MAX, slideCount || RECAP_SLIDE_MAX));
  if (!list.length) return [];
  if (list.length <= n) return list.map(b => ({ ...b }));

  const chosen = new Set();
  const seenHero = new Set();
  list.forEach((beat, i) => {
    const slug = heroBeatSlug(beat);
    if (slug && isHeroActionBeat(beat) && !seenHero.has(slug)) {
      seenHero.add(slug);
      chosen.add(i);
    }
  });
  list.forEach((beat, i) => {
    const slug = heroBeatSlug(beat);
    if (slug && !seenHero.has(slug) && (beat.kind === 'hero_hit' || beat.kind === 'hero_ko' || beat.slot === 'taking_hit' || beat.slot === 'knocked_out')) {
      seenHero.add(slug);
      chosen.add(i);
    }
  });
  list.forEach((beat, i) => {
    if (beat.highlight || beat.kind === 'hero_ko' || beat.stamp === 'KO!') chosen.add(i);
  });

  if (chosen.size > n) {
    const ranked = [...chosen].map(i => ({ i, score: recapBeatScore(list[i]), hero: isHeroActionBeat(list[i]) ? 1 : 0 }));
    ranked.sort((a, b) => b.hero - a.hero || b.score - a.score || a.i - b.i);
    const keep = new Set(ranked.slice(0, n).map(row => row.i));
    return [...keep].sort((a, b) => a - b).map(i => ({ ...list[i] }));
  }

  const rest = list
    .map((beat, i) => ({ i, score: recapBeatScore(beat) }))
    .filter(row => !chosen.has(row.i))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  for (const row of rest) {
    if (chosen.size >= n) break;
    chosen.add(row.i);
  }
  return [...chosen].sort((a, b) => a - b).map(i => ({ ...list[i] }));
}

export function packCaptionGroups(captions, slideCount) {
  const caps = (captions || []).map(c => String(c || '').trim()).filter(Boolean);
  if (!caps.length) return [];
  const n = Math.max(1, Math.min(slideCount || caps.length, caps.length));
  if (n === 1) return [caps.join(' ')];
  const groups = Array.from({ length: n }, () => []);
  for (let i = 0; i < caps.length; i++) {
    const gi = Math.min(n - 1, Math.floor(i * n / caps.length));
    groups[gi].push(caps[i]);
  }
  for (let i = 0; i < n; i++) {
    if (groups[i].length) continue;
    const donor = groups.findIndex((g, idx) => idx !== i && g.length > 1);
    if (donor < 0) continue;
    if (donor < i) groups[i].push(groups[donor].pop());
    else groups[i].push(groups[donor].shift());
  }
  return groups.filter(g => g.length).map(g => g.join(' '));
}

export function captionHoldMs(caption, baseMs = TIMING.standard) {
  const words = String(caption || '').trim().split(/\s+/).filter(Boolean).length;
  if (!words) return baseMs;
  const read = 1000 + words * TIMING.captionWordMs;
  return Math.max(baseMs || TIMING.standard, Math.min(TIMING.captionMax, Math.max(TIMING.captionMin, read)));
}

export function distributeCaptions(beats, captions) {
  const list = Array.isArray(beats) ? beats : [];
  const caps = (captions || []).map(c => String(c || '').trim()).filter(Boolean);
  if (!list.length) return [];
  if (!caps.length) return list.map(b => ({ ...b }));
  const groups = packCaptionGroups(caps, list.length);
  return list.map((beat, i) => ({ ...beat, caption: groups[i] || groups[groups.length - 1] || '' }));
}

export function slideshowSlides(compiled, { finisherOnly = false, captions = null } = {}) {
  const source = finisherOnly ? finisherBeats(compiled) : (compiled?.beats || []);
  let beats = expandPlayBeats(source);
  const caps = (captions || []).map(c => String(c || '').trim()).filter(Boolean);
  if (!caps.length) return beats;
  if (!finisherOnly) {
    const target = recapSlideTarget(caps.length, beats.length);
    const visuals = fitVisualCount(selectRecapVisuals(beats, target), Math.min(target, Math.max(caps.length, 1)));
    beats = visuals.length ? visuals : beats;
  } else if (beats.length > RECAP_SLIDE_MAX) {
    beats = selectRecapVisuals(beats, RECAP_SLIDE_MAX);
  }
  return distributeCaptions(beats, caps);
}

export function canAutoPlayBattleRecap(result, compiled = null, opts = {}) {
  if (opts.norecap || opts.reducedMotion) return false;
  if (!result?.battle || result.battle.started) return false;
  const c = compiled || compilePlayback(result, opts.manifest || { heroes: {} });
  return Array.isArray(c?.beats) && c.beats.length > 0;
}

export function recapOutcomeLabel(result) {
  const b = result?.battle;
  if (!b) return '';
  if (b.cleared === 'victory' || b.status === 'victory') return 'Victory';
  if (b.cleared === 'defeat' || b.status === 'defeat') return 'Defeat';
  if (b.unfinished) return `Round ${b.round} complete`;
  if (b.status && b.status !== 'awaiting_orders') return String(b.status).replace(/_/g, ' ');
  return b.round != null ? `Round ${b.round} complete` : '';
}

export function beatStageHtml(beat, { reducedMotion = false } = {}) {
  if (!beat) return '';
  const motion = reducedMotion ? ' reduced' : '';
  if (beat.kind === 'mopup_pile') {
    const frames = (beat.pile || []).map((p, i) => cutinHtml(p, i, reducedMotion)).join('');
    return `<div class="pb-stage pile${motion}"><div class="pb-speed"></div>${frames}<div class="pb-stamp slam">${esc(beat.stamp || 'KO!')}</div></div>`;
  }
  if (beat.kind === 'enemy_impact' || beat.kind === 'mopup_quit') {
    const pct = beat.hpMax ? Math.max(0, Math.round(100 * (beat.hpAfter ?? 0) / beat.hpMax)) : 0;
    const before = beat.hpMax ? Math.max(0, Math.round(100 * (beat.hpBefore ?? beat.hpAfter ?? 0) / beat.hpMax)) : 0;
    const flag = beat.kind === 'mopup_quit' ? '<div class="pb-flag">🏳</div>' : '';
    const flee = beat.flee ? ' flee' : '';
    const shatter = beat.stamp === 'KO!' ? ' shatter' : '';
    return `<div class="pb-stage enemy${flee}${shatter}${motion}">
      <div class="pb-foe"><img src="${esc(beat.enemySprite || beat.asset?.src || '')}" alt="">${flag}<div class="pb-impact ${esc(beat.dtype || 'slash')}"></div></div>
      <div class="pb-foename">${esc(beat.actor)}</div>
      ${beat.hpMax ? `<div class="pb-hp"><i style="width:${before}%" data-to="${pct}"></i></div><div class="pb-hpnum">${esc(beat.hpAfter ?? 0)} / ${esc(beat.hpMax)}</div>` : ''}
      ${beat.damage ? `<div class="pb-dmg pop">−${esc(beat.damage)}</div>` : ''}
      ${beat.stamp ? `<div class="pb-stamp slam">${esc(beat.stamp)}</div>` : ''}
    </div>`;
  }
  return `<div class="pb-stage hero${beat.highlight ? ' highlight' : ''}${motion}">${cutinHtml(beat, 0, reducedMotion)}</div>`;
}

function cutinHtml(beat, idx, reducedMotion) {
  const asset = beat.asset || {};
  const media = asset.kind === 'clip' && asset.src
    ? `<video class="pb-media" autoplay playsinline muted poster="${esc(asset.poster || '')}" src="${esc(asset.src)}"></video>`
    : asset.kind === 'still' && asset.src
      ? `<img class="pb-media" src="${esc(asset.src)}" alt="">`
      : `<div class="pb-badge">${esc(beat.actor || 'Hero')}</div>`;
  const say = beat.say ? `<div class="pb-bubble">${esc(beat.say)}</div>` : '';
  const dmg = beat.damage != null ? `<div class="pb-dmg pop">${beat.crit ? 'CRIT! ' : ''}−${esc(beat.damage)}</div>` : (beat.heal != null ? `<div class="pb-dmg heal pop">+${esc(beat.heal)}</div>` : '');
  const stamp = beat.stamp ? `<div class="pb-stamp slam">${esc(beat.stamp)}</div>` : '';
  const fx = (beat.fx || []).map(f => `<i class="pb-fx ${esc(f)}"></i>`).join('');
  return `<div class="pb-cutin${beat.highlight ? ' hi' : ''}${reducedMotion ? ' reduced' : ''}" style="--i:${idx}">
    <div class="pb-frame">${media}${fx}</div>
    <div class="pb-name">${esc(beat.actor || '')}</div>
    ${say}${dmg}${stamp}
  </div>`;
}

let MANIFEST_CACHE = null;
export async function loadCutinManifest(fetchImpl = globalThis.fetch) {
  if (MANIFEST_CACHE) return MANIFEST_CACHE;
  try {
    const r = await fetchImpl(CUTIN_MANIFEST_URL);
    MANIFEST_CACHE = r?.ok ? await r.json() : { heroes: {} };
  } catch { MANIFEST_CACHE = { heroes: {} }; }
  return MANIFEST_CACHE;
}

export function resetManifestCache() { MANIFEST_CACHE = null; }

function reducedMotionPref() {
  try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches; } catch { return false; }
}

export function expandPlayBeats(beats) {
  const out = [];
  for (const b of beats || []) {
    if (b.kind === 'mopup_pile' && Array.isArray(b.pile) && b.pile.length) {
      b.pile.forEach((p, i) => out.push({
        kind: 'highlight',
        actor: p.actor,
        slug: p.slug,
        slot: p.slot,
        highlight: true,
        asset: p.asset,
        say: p.say || null,
        stamp: i === b.pile.length - 1 ? 'PILE ON!' : null,
        durationMs: TIMING.pile,
        fx: ['speedlines', 'slash'],
      }));
    } else out.push(b);
  }
  return out;
}

function raf(cb) {
  if (typeof globalThis.requestAnimationFrame === 'function') return globalThis.requestAnimationFrame(cb);
  return setTimeout(cb, 16);
}

function cancelRaf(id) {
  if (id == null) return;
  if (typeof globalThis.cancelAnimationFrame === 'function') globalThis.cancelAnimationFrame(id);
  else clearTimeout(id);
}

function makeButton(label, className, attrs = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = label;
  for (const [k, v] of Object.entries(attrs)) btn.setAttribute(k, v);
  return btn;
}

function settleBoard(board) {
  if (!board) return;
  board.querySelectorAll?.('video').forEach(v => {
    try { v.pause(); } catch {}
  });
  const bars = board.querySelectorAll ? board.querySelectorAll('.pb-hp i') : [];
  for (const bar of bars) {
    if (bar?.dataset?.to != null) bar.style.width = `${bar.dataset.to}%`;
  }
  const single = !bars.length ? board.querySelector?.('.pb-hp i') : null;
  if (single?.dataset?.to != null) single.style.width = `${single.dataset.to}%`;
}

function compactEndHtml() {
  return `<div class="pb-end compact" data-pbend="1">
    <div class="title">Round complete</div>
    <div class="pb-end-actions">
      <button type="button" class="btn gold" data-pbreplay="1">Replay</button>
      <button type="button" class="btn" data-pbback="1">Close</button>
    </div>
  </div>`;
}

export async function playCompiled(compiled, {
  finisherOnly = false,
  reducedMotion = reducedMotionPref(),
  recapMode = false,
  captions = null,
  summaryHtml = '',
  onClose = null,
  onFinish = null,
  onReadFull = null,
} = {}) {
  if (typeof document === 'undefined') return null;
  const beats = slideshowSlides(compiled, { finisherOnly, captions });
  if (!beats.length) return null;
  document.querySelector('.pb-overlay')?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'pb-overlay pb-slideshow';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', recapMode ? 'Battle recap slideshow' : 'Battle slideshow');

  const chrome = document.createElement('div');
  chrome.className = 'pb-chrome';
  const skipBtn = makeButton('Skip', 'btn sm gold pb-skip', { 'data-pbskip': '1' });
  const closeBtn = makeButton('×', 'btn sm ghost pb-close', { 'data-pbclose': '1', 'aria-label': 'Close' });
  chrome.appendChild(skipBtn);
  chrome.appendChild(closeBtn);

  const board = document.createElement('div');
  board.className = 'pb-board';

  const captionEl = document.createElement('div');
  captionEl.className = 'pb-caption';
  captionEl.hidden = true;
  captionEl.setAttribute('aria-live', 'polite');

  const nav = document.createElement('div');
  nav.className = 'pb-nav';
  const backBtn = makeButton('← Back', 'btn sm ghost pb-back', { 'data-pbprev': '1' });
  const countEl = document.createElement('div');
  countEl.className = 'pb-count';
  countEl.setAttribute('data-pbcount', '1');
  const nextBtn = makeButton('Next →', 'btn gold pb-next', { 'data-pbnext': '1' });
  nav.appendChild(backBtn);
  nav.appendChild(countEl);
  nav.appendChild(nextBtn);

  overlay.appendChild(chrome);
  overlay.appendChild(board);
  overlay.appendChild(captionEl);
  overlay.appendChild(nav);
  document.body.appendChild(overlay);
  document.body.classList.add('pb-open');

  let slide = 0;
  let timer = null;
  let rafId = null;
  let closed = false;
  let ending = false;
  let finished = false;
  let playing = false;

  const hideCaption = () => {
    captionEl.hidden = true;
    captionEl.textContent = '';
    overlay.classList.remove('has-caption');
  };
  const cancelBeat = () => {
    clearTimeout(timer);
    timer = null;
    cancelRaf(rafId);
    rafId = null;
    settleBoard(board);
    playing = false;
    overlay.classList.add('pb-settled');
  };
  const close = () => {
    if (closed) return; closed = true;
    cancelBeat();
    overlay.remove();
    document.body.classList.remove('pb-open');
    document.removeEventListener('keydown', onKey);
    try { onClose?.(); } catch {}
  };
  const syncNav = () => {
    const last = slide >= beats.length - 1;
    countEl.textContent = `${slide + 1} / ${beats.length}`;
    backBtn.disabled = slide <= 0;
    nextBtn.textContent = last ? 'Summary →' : 'Next →';
    nav.hidden = false;
  };
  const showEnd = () => {
    if (closed) return;
    ending = true;
    cancelBeat();
    hideCaption();
    skipBtn.hidden = true;
    nav.hidden = true;
    overlay.classList.add('pb-ended');
    overlay.classList.remove('pb-settled', 'has-caption');
    board.innerHTML = recapMode && summaryHtml ? summaryHtml : compactEndHtml();
    if (!finished) {
      finished = true;
      try { onFinish?.(); } catch {}
    }
  };
  const showSlide = index => {
    if (closed || ending) return;
    if (index >= beats.length) { showEnd(); return; }
    if (index < 0) index = 0;
    cancelBeat();
    slide = index;
    overlay.classList.remove('pb-settled', 'pb-ended');
    skipBtn.hidden = false;
    const beat = beats[slide];
    board.innerHTML = beatStageHtml(beat, { reducedMotion });
    if (beat.caption) {
      captionEl.hidden = false;
      captionEl.textContent = beat.caption;
      overlay.classList.add('has-caption');
    } else hideCaption();
    syncNav();
    playing = true;
    const bar = board.querySelector('.pb-hp i');
    if (bar) {
      rafId = raf(() => {
        rafId = null;
        if (!closed && !ending && playing) bar.style.width = `${bar.dataset.to || '0'}%`;
      });
    }
    board.querySelector('video')?.play?.().catch(() => {});
    const wait = reducedMotion ? TIMING.reduced : (beat.durationMs || TIMING.standard);
    timer = setTimeout(() => {
      timer = null;
      if (closed || ending) return;
      settleBoard(board);
      playing = false;
      overlay.classList.add('pb-settled');
    }, wait);
  };
  const next = () => {
    if (closed || ending) return;
    cancelBeat();
    showSlide(slide + 1);
  };
  const prev = () => {
    if (closed || ending || slide <= 0) return;
    cancelBeat();
    showSlide(slide - 1);
  };
  const skip = () => {
    if (closed) return;
    if (recapMode) showEnd();
    else close();
  };
  const replay = () => {
    if (closed) return;
    ending = false;
    skipBtn.hidden = false;
    nav.hidden = false;
    overlay.classList.remove('pb-ended');
    showSlide(0);
  };
  const onKey = e => {
    if (e.key === 'Escape') {
      e.preventDefault?.();
      if (ending) close();
      else skip();
      return;
    }
    if (ending || closed) return;
    const tag = String(e.target?.tagName || '').toLowerCase();
    const onControl = tag === 'button' || tag === 'a' || tag === 'input' || tag === 'textarea';
    if (e.key === 'ArrowRight' || ((e.key === ' ' || e.key === 'Enter') && !onControl)) {
      e.preventDefault?.();
      next();
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault?.();
      prev();
    }
  };
  overlay.addEventListener('click', e => {
    if (e.target.closest('[data-pbclose], [data-pbback]')) { close(); return; }
    if (e.target.closest('[data-pbskip]')) { skip(); return; }
    if (e.target.closest('[data-pbreplay]')) { replay(); return; }
    if (e.target.closest('[data-pbread]')) {
      close();
      try { onReadFull?.(); } catch {}
      return;
    }
    if (e.target.closest('[data-pbnext]')) { next(); return; }
    if (e.target.closest('[data-pbprev]')) { prev(); return; }
  });
  document.addEventListener('keydown', onKey);
  showSlide(0);
  try { nextBtn.focus?.(); } catch {}
  return { close, overlay, replay, next, prev };
}

export async function playBattle(input, {
  finisherOnly = false,
  manifest = null,
  recapMode = false,
  captions = null,
  summaryHtml = '',
  onClose = null,
  onFinish = null,
  onReadFull = null,
} = {}) {
  const man = manifest || await loadCutinManifest();
  const compiled = compilePlayback(input, man);
  const caps = captions || splitRecapCaptions(recapNarrationOf(input));
  return playCompiled(compiled, { finisherOnly, recapMode, captions: caps, summaryHtml, onClose, onFinish, onReadFull });
}
