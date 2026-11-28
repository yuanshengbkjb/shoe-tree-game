import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canOpenScene,
  createInitialProgress,
  discoverClue,
  openScene,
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
