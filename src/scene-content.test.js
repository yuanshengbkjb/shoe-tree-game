import assert from 'node:assert/strict';
import test from 'node:test';
import { sceneContent } from './scene-content.js';

test('The Bandstand has its own English clue, image, and sound cue', () => {
  const bandstand = sceneContent.bandstand;

  assert.ok(bandstand, 'Bandstand content should be available after unlocking');
  assert.equal(bandstand.title, 'The Bandstand');
  assert.equal(bandstand.image, '/images/bandstand.jpg');
  assert.equal(bandstand.soundCue, 'bandstand');
  assert.match(bandstand.clue, /footsteps/i);
});
