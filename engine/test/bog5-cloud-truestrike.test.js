// Stinking Cloud still allows movement; True Strike targets a foe. BoG V Yäest uses a dart, not a sling.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Game, startEncounter, deriveSheet, actions as A } from '../src/index.js';
import { castSpell, resolveBattle } from '../src/combat.js';
import { spellTargeting } from '../src/rules/spellEffects.js';
import { Rigged, quickBuild } from './helpers.js';

const tx = (g, fn) => { g.begin('test'); try { return fn(); } finally { g.end(); } };
const C = (g, u) => g.state.encounter.combatants[u];
const notes = g => g.log.flatMap(e => e.notes || []).join('\n');
function bogGame(dice) { const g = new Game({ seed: 'bog5-cloud-ts', dice }); g.event('meta', {}, () => { g.set(['meta', 'night'], 114); }); return g; }
function add(g, spec) { A.addCharacter(g, spec); return spec.id; }

test('True Strike targets an enemy, not the caster', () => {
  assert.equal(spellTargeting('true_strike').side, 'enemy');
  assert.equal(spellTargeting('true_strike').notSelf, true);
});

test('Stinking Cloud: a failed save still lets the creature move and skips action and bonus action', () => {
  const d = new Rigged();
  const bard = quickBuild('bard', 5, { id: 'bard', name: 'Bard' });
  bard.prepared = [...(bard.prepared || []).slice(0, -1), 'stinking_cloud'];
  const pal = quickBuild('paladin', 5, { id: 'pal', name: 'Pal' });
  const g = bogGame(d); add(g, bard); add(g, pal);
  startEncounter(g, { name: 'cloud-move', map: { w: 10, h: 8, terrain: {} }, party: [{ cid: 'bard', pos: [0, 0] }, { cid: 'pal', pos: [4, 4] }], foes: [{ monster: 'ogre', pos: [8, 4] }] });
  tx(g, () => castSpell(g, {}, C(g, 'bard'), 'stinking_cloud', 3, [C(g, 'pal')]));
  const dest = [1, 4];
  d.q = []; d.push(1);
  g.state.encounter.order = ['pal', 'bard', 'f1']; g.state.encounter.turn = 0;
  const hp0 = C(g, 'f1').hp.cur;
  g.state.encounter.status = 'awaiting_orders';
  resolveBattle(g, { pal: { thisRound: { move: dest, action: { do: 'attack', target: 'nearest' }, bonus: { do: 'potion', target: 'self' } } }, bard: { thisRound: { move: 'hold', action: { do: 'dodge' } } } }, { maxRounds: 1, cutoffAfterTurns: 1 });
  assert.deepEqual(C(g, 'pal').pos, dest, 'failed Stinking Cloud save still moves to the ordered square');
  assert.equal(C(g, 'f1').hp.cur, hp0, 'no attack after a failed Stinking Cloud save');
  assert.match(notes(g), /can't take an action or a Bonus Action/);
});

test('True Strike with a dart hits the chosen enemy and does not target self', () => {
  const d = new Rigged();
  const bard = quickBuild('bard', 5, { id: 'yaest', name: 'Yäest', items: [{ id: 'dart', slot: 'ranged', qty: 8 }] });
  bard.cantrips = [...(bard.cantrips || []).slice(0, -1), 'true_strike'];
  const g = bogGame(d); add(g, bard);
  startEncounter(g, { name: 'ts-dart', map: { w: 12, h: 8, terrain: {} }, party: [{ cid: 'yaest', pos: [1, 3] }], foes: [{ monster: 'ogre', pos: [4, 3] }] });
  const s = deriveSheet(g.state.chars.yaest);
  const w = s.attacks.find(a => a.weapon === 'dart');
  assert.ok(w, 'Yäest carries a dart');
  assert.ok(!s.attacks.some(a => a.weapon === 'sling'), 'BoG V Yäest carries no sling');
  d.push(16);
  g.state.encounter.order = ['yaest', 'f1']; g.state.encounter.turn = 0;
  resolveBattle(g, { yaest: { thisRound: { move: 'hold', action: { do: 'cast', spell: 'true_strike', target: 'nearest', ranged: true } } } }, { maxRounds: 1, cutoffAfterTurns: 1 });
  const n = notes(g);
  assert.match(n, /Yäest casts True Strike/);
  assert.match(n, /Ogre/);
  assert.doesNotMatch(n, /Yäest → Yäest/);
  assert.match(n, /Dart, True Strike|dart, True Strike/i);
});

test('True Strike with a leftover self target still attacks the nearest foe', () => {
  const d = new Rigged();
  const bard = quickBuild('bard', 5, { id: 'yaest', name: 'Yäest', items: [{ id: 'dart', slot: 'ranged', qty: 4 }] });
  bard.cantrips = [...(bard.cantrips || []).slice(0, -1), 'true_strike'];
  const g = bogGame(d); add(g, bard);
  startEncounter(g, { name: 'ts-self', party: [{ cid: 'yaest', pos: [3, 3] }], foes: [{ monster: 'ogre', pos: [4, 3] }] });
  d.push(15);
  tx(g, () => castSpell(g, {}, C(g, 'yaest'), 'true_strike', 0, [C(g, 'yaest')]));
  const n = notes(g);
  assert.match(n, /Ogre/);
  assert.doesNotMatch(n, /Yäest → Yäest/);
});
