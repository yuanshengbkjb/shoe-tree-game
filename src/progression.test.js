import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canOpenScene,
  createInitialProgress,
  discoverClue,
  openScene,
  restoreProgress,
  SCENE_IDS,
  serializeProgress,
  TOTAL_SCENES,
} from './progression.js';

test('a new visit starts at The North Gate with no discovered clues', () => {
  assert.deepEqual(createInitialProgress(), {
    activeScene: 'north-gate',
    discoveredClues: [],
  });
});

test('The Bandstand stays locked until the North Gate clue is found', () => {
  const progress = createInitialProgress();

  assert.equal(canOpenScene(progress, 'bandstand'), false);
  assert.equal(canOpenScene(discoverClue(progress), 'bandstand'), true);
});

test('the player can enter an unlocked scene without losing clue progress', () => {
  const unlocked = discoverClue(createInitialProgress());
  const atBandstand = openScene(unlocked, 'bandstand');

  assert.equal(atBandstand.activeScene, 'bandstand');
  assert.deepEqual(atBandstand.discoveredClues, ['north-gate']);
});

test('returning to the North Gate keeps both discovered clues', () => {
  const atBandstand = openScene(discoverClue(createInitialProgress()), 'bandstand');
  const withBandstandClue = discoverClue(atBandstand);
  const backAtGate = openScene(withBandstandClue, 'north-gate');

  assert.deepEqual(backAtGate.discoveredClues, ['north-gate', 'bandstand']);
  assert.equal(backAtGate.activeScene, 'north-gate');
});

test('only the first two scenes are playable in this pass', () => {
  assert.deepEqual(SCENE_IDS, [
    'north-gate',
    'bandstand',
  ]);
  assert.equal(TOTAL_SCENES, 10);
});

test('later scenes remain unavailable even after both opening clues', () => {
  let progress = createInitialProgress();
  assert.equal(canOpenScene(progress, 'rose-walk'), false);

  progress = openScene(discoverClue(progress), 'bandstand');
  progress = discoverClue(progress);
  assert.equal(canOpenScene(progress, 'rose-walk'), false);
});

test('progress can be restored and malformed saves safely reset', () => {
  const found = openScene(discoverClue(createInitialProgress()), 'bandstand');
  const restored = restoreProgress(serializeProgress(found));

  assert.deepEqual(restored, found);
  assert.deepEqual(restoreProgress('{broken'), createInitialProgress());
});

test('restored progress cannot skip missing clues or unlock unknown scenes', () => {
  const restored = restoreProgress(JSON.stringify({
    activeScene: 'south-gate',
    discoveredClues: ['north-gate', 'bandstand', 'rose-walk', 'made-up-scene'],
  }));

  assert.equal(restored.activeScene, 'bandstand');
  assert.deepEqual(restored.discoveredClues, ['north-gate', 'bandstand']);
});
