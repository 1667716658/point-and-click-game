// Headless tests of the pure puzzle logic in game/src/logic.js.
// Run: node --test tests/logic.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  WINNING_PATH, applyAction, combineItems, createState, examineItem, has, hintFor,
} from '../game/src/logic.js';
import { HOTSPOTS, ITEMS } from '../game/src/story.js';

function play(state, steps) {
  let current = state;
  let last = null;
  for (const [action, item] of steps) {
    last = applyAction(current, action, item ?? null);
    current = last.state;
    assert.ok(last.lines.length >= 1, `${action} says something`);
  }
  return { state: current, last };
}

test('starts on the shore with lantern and notebook, nothing solved', () => {
  const s = createState();
  assert.equal(s.scene, 'shore');
  assert.deepEqual(s.inventory, ['lantern', 'notebook']);
  assert.equal(s.won, false);
  assert.match(hintFor(s), /Bram/);
});

test('every scene offers at least three usable hotspots', () => {
  for (const [scene, spots] of Object.entries(HOTSPOTS)) {
    assert.ok(spots.length >= 3, `${scene} has ${spots.length} hotspots`);
    for (const spot of spots) {
      assert.ok(spot.label.length > 2, `${scene}/${spot.id} is labelled`);
      assert.ok(spot.x >= 0 && spot.y >= 0 && spot.x + spot.w <= 1280 && spot.y + spot.h <= 720);
    }
  }
});

test('Bram dialogue offers three replies and each hands over the key', () => {
  for (const choice of ['bramKind', 'bramBlunt', 'bramPractical']) {
    const first = applyAction(createState(), 'bram');
    assert.equal(first.choices.length, 3);
    const after = applyAction(first.state, choice);
    assert.ok(has(after.state, 'brassKey'), choice);
    assert.equal(after.state.flags.metBram, true);
  }
  const kind = play(createState(), [['bram'], ['bramKind']]).state;
  const blunt = play(createState(), [['bram'], ['bramBlunt']]).state;
  assert.equal(kind.trust, 1);
  assert.equal(blunt.trust, -1);
});

test('locked doors and dark stairs refuse with a reason, never a dead end', () => {
  const s = createState();
  const door = applyAction(s, 'cottageDoor');
  assert.equal(door.state.scene, 'shore');
  assert.match(door.lines[0].text, /Locked/);
  const stairs = applyAction(s, 'lampStairs');
  assert.equal(stairs.state.scene, 'shore');
  assert.match(stairs.lines[0].text, /lantern lit/);
});

test('the full puzzle chain wins the game', () => {
  let { state } = play(createState(), WINNING_PATH);
  assert.equal(state.scene, 'shore', 'dark stairs refused the climb');
  assert.ok(has(state, 'matches') && has(state, 'cloth') && has(state, 'crank'));

  const lit = combineItems(state, 'matches', 'lantern');
  assert.ok(lit && lit.state.flags.lanternLit);
  state = lit.state;

  ({ state } = play(state, [['lampStairs']]));
  assert.equal(state.scene, 'lamp');

  // Wrong order is refused with the logbook's reasoning.
  const earlyFlame = applyAction(state, 'wick', 'matches');
  assert.equal(earlyFlame.state.won, false);
  assert.match(earlyFlame.lines[0].text, /sooted lens/);

  ({ state } = play(state, [['lens', 'cloth']]));
  assert.equal(state.flags.lensClean, true);
  assert.ok(!has(state, 'cloth'), 'cloth is spent cleaning');

  const dryFlame = applyAction(state, 'wick', 'matches');
  assert.equal(dryFlame.state.won, false);
  assert.match(dryFlame.lines[0].text, /dry/);

  ({ state } = play(state, [['valve', 'crank'], ['valve']]));
  assert.equal(state.flags.oilFlowing, true);

  const win = applyAction(state, 'wick', 'matches');
  assert.equal(win.state.won, true);
  assert.equal(win.state.scene, 'shore');
  assert.ok(win.lines.some((l) => /Petrel|horn/.test(l.text)));
});

test('combine only pairs that make story sense', () => {
  const s = createState();
  assert.equal(combineItems(s, 'lantern', 'notebook'), null);
  const lit = combineItems({ ...s, inventory: ['lantern', 'matches'] }, 'lantern', 'matches');
  assert.equal(lit.state.flags.lanternLit, true);
  const again = combineItems(lit.state, 'matches', 'lantern');
  assert.match(again.lines[0].text, /Already lit/);
});

test('hints always name the next step and never repeat a finished one', () => {
  let { state } = play(createState(), [['bram'], ['bramKind']]);
  assert.match(hintFor(state), /cottage door/);
  ({ state } = play(state, [['cottageDoor'], ['mantel'], ['drawer'], ['logbook'], ['doorOut'], ['rainBarrel']]));
  assert.match(hintFor(state), /matches.*lantern|lantern/);
  state = combineItems(state, 'matches', 'lantern').state;
  assert.match(hintFor(state), /clean the lens/);
});

test('three brass moths hide, one per scene, each collectable once', () => {
  let { state } = play(createState(), [['tidePool']]);
  assert.deepEqual(state.moths, ['pool']);
  ({ state } = play(state, [['tidePool']]));
  assert.deepEqual(state.moths, ['pool'], 'no double-counting');
  ({ state } = play(state, [['bram'], ['bramKind'], ['cottageDoor'], ['bookshelf']]));
  assert.deepEqual(state.moths, ['pool', 'shelf']);
});

test('notebook examination reports progress and moth count', () => {
  const lines = examineItem(createState(), 'notebook');
  assert.match(lines[0].text, /ask Bram/);
  assert.match(lines[1].text, /0 of 3/);
  for (const item of Object.keys(ITEMS)) {
    assert.ok(examineItem(createState(), item)[0].text.length > 10, item);
  }
});

test('game files reference nothing over the network', () => {
  const files = ['../game/index.html', '../game/src/main.js', '../game/src/paint.js',
    '../game/src/logic.js', '../game/src/story.js'];
  for (const file of files) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.ok(!/https?:\/\//.test(text), `${file} has no network URL`);
    assert.ok(!/fetch\(|XMLHttpRequest|WebSocket/.test(text), `${file} makes no requests`);
  }
  assert.deepEqual(readdirSync(new URL('../game', import.meta.url)).sort(), ['index.html', 'src']);
});
