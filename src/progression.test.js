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

test('all ten scenes are available in order', () => {
  assert.deepEqual(SCENE_IDS, [
    'north-gate',
    'bandstand',
    'rose-path',
    'duck-pond',
    'playground',
    'yew-maze',
    'cricket-pavilion',
    'greenhouse',
    'keeper-cottage',
    'south-gate',
  ]);
  assert.equal(TOTAL_SCENES, 10);
});

test('the rose path unlocks after the Bandstand, while later scenes stay locked until reached', () => {
  let progress = createInitialProgress();
  assert.equal(canOpenScene(progress, 'rose-path'), false);

  progress = openScene(discoverClue(progress), 'bandstand');
  progress = discoverClue(progress);
  assert.equal(canOpenScene(progress, 'rose-path'), true);
  progress = openScene(progress, 'rose-path');
  progress = openScene(discoverClue(progress), 'duck-pond');
  progress = openScene(discoverClue(progress), 'playground');
  assert.equal(progress.activeScene, 'playground');
  assert.equal(canOpenScene(progress, 'yew-maze'), false);
  progress = openScene(discoverClue(progress), 'yew-maze');
  progress = openScene(discoverClue(progress), 'cricket-pavilion');
  progress = openScene(discoverClue(progress), 'greenhouse');
  assert.equal(progress.activeScene, 'greenhouse');
  assert.equal(canOpenScene(progress, 'keeper-cottage'), false);
  progress = openScene(discoverClue(progress), 'keeper-cottage');
  assert.equal(canOpenScene(progress, 'south-gate'), false);
  progress = openScene(discoverClue(progress), 'south-gate');
  assert.equal(progress.activeScene, 'south-gate');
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
    discoveredClues: ['north-gate', 'bandstand', 'rose-path', 'made-up-scene'],
  }));

  assert.equal(restored.activeScene, 'duck-pond');
  assert.deepEqual(restored.discoveredClues, ['north-gate', 'bandstand', 'rose-path']);
});
