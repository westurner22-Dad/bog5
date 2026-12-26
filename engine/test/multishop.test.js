// Multi-shop scenes: shops: [...] plus legacy shop: '<id>', per-line shop on carts.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as F from '../src/forge.js';
import { Game, actions as A } from '../src/index.js';
import * as SH from '../src/shop.js';
import { partyDrafts } from './fixtures.js';

function table() { const g = new Game({}); g.dice = new (g.dice.constructor)('multishop'); const players = partyDrafts().map(h => { A.addCharacter(g, F.toSpec(h.draft)); const cid = g.state.party.order.at(-1); return { pid: h.pid, name: g.state.chars[cid].name, cid }; }); return { g, players }; }
const cidOf = (players, pid) => players.find(p => p.pid === pid).cid;
const rich = (g, cid, gp) => g.event('test_coin', {}, () => g.set(['chars', cid, 'coin'], gp * 100));

test('sceneShops: shops array wins; legacy shop still works', () => {
  assert.deepEqual(SH.sceneShops({ shop: 'tankard' }), ['tankard']);
  assert.deepEqual(SH.sceneShops({ shop: 'capital', shops: ['capital', 'tankard'] }), ['capital', 'tankard']);
  assert.deepEqual(SH.sceneShops({ shops: ['capital', 'thimbleby'] }), ['capital', 'thimbleby']);
  assert.deepEqual(SH.sceneShops({}), []);
  assert.deepEqual(SH.sceneShops('tankard'), ['tankard']);
});

test('applyCart: lines default to the primary shop; a named shop must be open', () => {
  const { g, players } = table(); const p1 = cidOf(players, 'p1'); rich(g, p1, 500);
  const shops = ['capital', 'tankard'];
  const legacy = SH.applyCart(g, p1, [{ op: 'buy', key: 'dagger' }], shops);
  assert.ok(legacy[0].ok, legacy[0].why); assert.equal(legacy[0].shop, 'capital');
  const both = SH.applyCart(g, p1, [
    { op: 'buy', key: 'rations', shop: 'capital' },
    { op: 'buy', key: 'potion_of_healing', shop: 'tankard' },
  ], shops);
  assert.ok(both.every(l => l.ok), both.map(l => l.why).join('; '));
  const closed = SH.applyCart(g, p1, [{ op: 'buy', key: 'rations', shop: 'thimbleby' }], shops);
  assert.equal(closed[0].ok, false); assert.match(closed[0].why, /not open tonight/);
});
