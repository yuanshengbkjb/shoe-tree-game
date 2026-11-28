import assert from 'node:assert/strict';
import test from 'node:test';
import { sceneContent } from './scene-content.js';
import { SCENE_IDS } from './progression.js';

test('the two playable scenes have Chinese copy and direct object interactions', () => {
  assert.deepEqual(Object.keys(sceneContent), SCENE_IDS);

  for (const sceneId of SCENE_IDS) {
    const scene = sceneContent[sceneId];
    assert.ok(scene.title, `${sceneId} should have a title`);
    assert.ok(scene.image, `${sceneId} should have an illustration`);
    assert.ok(scene.objects.length, `${sceneId} should have at least one object to touch`);
    assert.equal(
      scene.objects.filter((object) => object.clueTarget).length,
      1,
      `${sceneId} should have exactly one object that advances the story`,
    );
    assert.ok(scene.clueTitle, `${sceneId} should have a clue title`);
    assert.ok(scene.clue, `${sceneId} should have a story clue`);
    assert.ok(scene.soundCue, `${sceneId} should have a sound cue`);
    assert.ok(scene.objects.every((object) => object.response), `${sceneId} objects need world feedback copy`);
    const playerCopy = [
      scene.title,
      scene.imageDescription,
      scene.copy,
      scene.prompt,
      scene.clueTitle,
      scene.clue,
      ...scene.objects.flatMap((object) => [object.label, object.response]),
    ].join('\n');
    assert.match(scene.copy, /^[\u3400-\u9fff]/, `${sceneId} copy should be written in Chinese`);
    assert.doesNotMatch(playerCopy, /[A-Za-z]/, `${sceneId} player-facing copy should not contain English`);
  }
});

test('The North Gate lets every shoe move while the tagged boot advances the story', () => {
  const gate = sceneContent['north-gate'];
  const shoes = gate.objects.filter((object) => object.kind === 'shoe');

  assert.equal(shoes.length, 8);
  assert.equal(shoes.filter((shoe) => shoe.clueTarget).length, 1);
  assert.equal(shoes.find((shoe) => shoe.clueTarget).tag, true);
});

test('The Bandstand has a direct gramophone interaction', () => {
  const bandstand = sceneContent.bandstand;

  assert.ok(bandstand, 'Bandstand content should be available after unlocking');
  assert.equal(bandstand.title, '乐台');
  assert.equal(bandstand.image, '/images/bandstand.jpg');
  assert.equal(bandstand.objects[0].kind, 'gramophone');
  assert.match(bandstand.clue, /1947/);
});
