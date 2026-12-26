// BoG V port of L.A.I.D. hero-spell automation, ally targeting, and lingering zones.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Game, startEncounter, deriveSheet, actions as A } from '../src/index.js';
import { castSpell, applyDamage } from '../src/combat.js';
import { spellModel, spellTargeting } from '../src/rules/spellEffects.js';
import { Rigged, quickBuild } from './helpers.js';

const tx = (g, fn) => { g.begin('test'); try { return fn(); } finally { g.end(); } };
const C = (g, u) => g.state.encounter.combatants[u];
function bogGame(dice) { const g = new Game({ seed: 'bog5-spells', dice }); g.event('meta', {}, () => { g.set(['meta', 'night'], 114); }); return g; }
function add(g, spec) { A.addCharacter(g, spec); return spec.id; }

test('ally buffs and True Strike expose targeting the battle UI can use', () => {
  assert.equal(spellTargeting('warding_bond').side, 'ally');
  assert.equal(spellTargeting('warding_bond').notSelf, true);
  for (const id of ['longstrider', 'healing_word', 'cure_wounds', 'bless', 'aid', 'heroism', 'shield_of_faith', 'enhance_ability', 'invisibility']) {
    assert.equal(spellTargeting(id).side, 'ally', id);
  }
  assert.equal(spellTargeting('stinking_cloud').side, 'point');
  assert.equal(spellTargeting('true_strike').side, 'enemy');
  assert.equal(spellTargeting('true_strike').notSelf, true);
  assert.equal(spellModel('sorcerous_burst').kind, 'burst');
});

test('Bless can target three allies from one order', () => {
  const d = new Rigged();
  const pal = quickBuild('paladin', 5, { id: 'biggus', name: 'Biggus' });
  pal.prepared = [...(pal.prepared || []).slice(0, -1), 'bless'];
  const a = quickBuild('fighter', 5, { id: 'gorlock', name: 'Gorlock' });
  const b = quickBuild('sorcerer', 5, { id: 'boobington', name: 'Boobington' });
  const c = quickBuild('bard', 5, { id: 'yaest', name: 'Yäest' });
  const g = bogGame(d); add(g, pal); add(g, a); add(g, b); add(g, c);
  startEncounter(g, { name: 'bless', party: [{ cid: 'biggus', pos: [1, 1] }, { cid: 'gorlock', pos: [1, 2] }, { cid: 'boobington', pos: [2, 1] }, { cid: 'yaest', pos: [2, 2] }], foes: [{ monster: 'ogre', pos: [8, 8] }] });
  tx(g, () => castSpell(g, {}, C(g, 'biggus'), 'bless', 1, ['biggus', 'gorlock', 'yaest'].map(u => C(g, u))));
  for (const id of ['biggus', 'gorlock', 'yaest']) assert.ok(g.state.chars[id].effects.some(e => e.id === 'bless'), id);
});

test('Warding Bond raises AC and Longstrider raises speed', () => {
  const d = new Rigged();
  const pal = quickBuild('paladin', 5, { id: 'biggus', name: 'Biggus' });
  pal.prepared = [...(pal.prepared || []).filter(id => id !== 'warding_bond').slice(0, -1), 'warding_bond'];
  pal.inventory = [...(pal.inventory || []), { id: 'platinum_rings_50', qty: 1 }];
  const bard = quickBuild('bard', 5, { id: 'yaest', name: 'Yäest' });
  bard.prepared = [...(bard.prepared || []).filter(id => id !== 'longstrider').slice(0, -1), 'longstrider'];
  const g = bogGame(d); add(g, pal); add(g, bard);
  startEncounter(g, { name: 'buffs', party: [{ cid: 'biggus', pos: [1, 1] }, { cid: 'yaest', pos: [1, 2] }], foes: [{ monster: 'ogre', pos: [8, 8] }] });
  const ac0 = deriveSheet(g.state.chars.yaest).ac.v;
  const spd0 = deriveSheet(g.state.chars.yaest).speed;
  tx(g, () => { const r = castSpell(g, {}, C(g, 'biggus'), 'warding_bond', 2, [C(g, 'yaest')]); if (r && r.ok === false) throw new Error(r.why); });
  tx(g, () => { const r = castSpell(g, {}, C(g, 'yaest'), 'longstrider', 1, [C(g, 'yaest')]); if (r && r.ok === false) throw new Error(r.why); });
  assert.equal(deriveSheet(g.state.chars.yaest).ac.v, ac0 + 1);
  assert.equal(deriveSheet(g.state.chars.yaest).speed, spd0 + 10);
  tx(g, () => applyDamage(g, {}, C(g, 'yaest'), 4, 'slashing'));
});
