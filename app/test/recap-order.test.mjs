import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../table.js', import.meta.url), 'utf8');
test('resolution view keeps BoG V order: narration, sheet changes, story, then action cards', () => {
  const i = src.indexOf('function resolutionView(k)'); const body = src.slice(i, src.indexOf('\n}\n', i));
  const ret = body.slice(body.indexOf('return head'));
  const pos = s => ret.indexOf(s);
  assert.ok(pos('narr') < pos('changes'), 'narration before sheet changes');
  assert.ok(pos('changes') < pos('storyFlagsHtml'), 'sheet changes before new in the story');
  assert.ok(pos('storyFlagsHtml') < pos('entryCard'), 'story before action cards');
});
test('recap popup: fight replay, narration, then sheet changes and write-in checks', () => {
  const i = src.indexOf('function recapPopupHtml(k, r)'); const body = src.slice(i, src.indexOf('\n}\n', i));
  const ret = body.slice(body.indexOf('return `<div class="recappop-in"'));
  assert.ok(ret.indexOf('${fight}') < ret.indexOf('${narr}'), 'battle replay sits above the narration');
  assert.ok(ret.indexOf('${narr}') < ret.indexOf('${ruled}'));
  assert.match(src, /function recapEndCardHtml\(k, r\)[\s\S]*sheetChangesHtml\(r\)[\s\S]*storyFlagsHtml/);
  assert.match(src, /Sheet changes/);
  assert.match(src, /New in the story/);
});
test('recap view puts Replay Round under the night header, above the prose', () => {
  const i = src.indexOf('function recapView(k)'); const body = src.slice(i, src.indexOf('\n}\n', i));
  const ret = body.slice(body.indexOf('return `${reel}'));
  assert.ok(ret.indexOf('${fight}') < ret.indexOf('class="prose"'), 'fight summary and replay sit above the prose');
});
test('Replay Round and Play Finisher open the slideshow with GM recap captions', () => {
  assert.match(src, /case 'replayround': case 'playfinisher':[\s\S]*captions: splitRecapCaptions\(recapNarrationOf\(result\)\)/);
});
