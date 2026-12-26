import { test } from 'node:test'; import assert from 'node:assert/strict';
import { mapFreeText } from '../src/night.js';

test('planner keywords use word boundaries', () => {
  assert.equal(mapFreeText('I haul the freight across the bridge').skill, null);
  assert.equal(mapFreeText('I keep concentration on Bless').skill, null);
  assert.equal(mapFreeText('that was a catchy tune').skill, null);
  assert.equal(mapFreeText('the force of the current pulls me under').skill, null);
  assert.equal(mapFreeText('I sneak past the clerk').skill, 'stealth');
  assert.equal(mapFreeText('I force open the door').skill, 'athletics');
});
