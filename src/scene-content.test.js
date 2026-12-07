import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sceneContent } from './scene-content.js';
import { SCENE_IDS } from './progression.js';

test('all ten scenes have English copy and scene interactions', () => {
  assert.deepEqual(Object.keys(sceneContent), SCENE_IDS);

  for (const sceneId of SCENE_IDS) {
    const scene = sceneContent[sceneId];
    assert.ok(scene.title, `${sceneId} should have a title`);
    assert.ok(scene.image, `${sceneId} should have an illustration`);
    assert.ok(Array.isArray(scene.objects));
    assert.equal(
      scene.objects.filter((object) => object.clueTarget).length,
      ['playground', 'yew-maze'].includes(sceneId) ? 0 : 1,
      `${sceneId} should have the expected number of interactive clues`,
    );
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
    assert.match(scene.copy, /^[A-Z]/, `${sceneId} copy should be written in English`);
    assert.doesNotMatch(playerCopy, /[\u3400-\u9fff]/, `${sceneId} player-facing copy should not contain Chinese`);
  }
});

test('the final two scenes use the second-version layered art', () => {
  const cottage = sceneContent['keeper-cottage'];
  const gate = sceneContent['south-gate'];
  assert.deepEqual(cottage.objects.map((object) => object.kind), ['cottage-window', 'journal', 'key']);
  assert.deepEqual(gate.objects.map((object) => object.kind), ['south-door', 'closing-bell']);
  assert.match(cottage.note.body, /no one inside/i);
  assert.match(gate.clueTitle, /round is done/i);
  for (const scene of [cottage, gate]) {
    assert.ok(readFileSync(new URL(`../public/${scene.image.slice(2)}`, import.meta.url)).length > 0);
    assert.equal(scene.objects.at(-1).clueTarget, true);
  }
  assert.equal(cottage.objects.filter((object) => object.clueTarget).length, 1);
  assert.equal(cottage.objects.find((object) => object.clueTarget).kind, 'key');
  for (const object of [...cottage.objects, ...gate.objects]) {
    assert.ok(readFileSync(new URL(`../public/${object.art.src.slice(2)}`, import.meta.url)).length > 0);
    assert.ok(readFileSync(new URL(`../public/${object.art.open?.slice(2) ?? object.art.src.slice(2)}`, import.meta.url)).length > 0);
  }
});

test('the next three scene backgrounds and stories follow the script outline', () => {
  assert.equal(sceneContent['yew-maze'].image, './images/handdrawn/church/background.png');
  assert.equal(sceneContent['yew-maze'].title, 'The Church');
  assert.match(sceneContent['yew-maze'].copy, /clock.*notice.*red doors/i);
  assert.equal(sceneContent['cricket-pavilion'].image, './images/handdrawn/cricket-pavilion.png');
  assert.match(sceneContent['cricket-pavilion'].copy, /roster.*south gate/i);
  assert.equal(sceneContent.greenhouse.image, './images/handdrawn/greenhouse.png');
  assert.match(sceneContent.greenhouse.copy, /only one door left/i);
  for (const id of ['yew-maze', 'cricket-pavilion', 'greenhouse']) {
    assert.ok(sceneContent[id].objects.length > 0);
    assert.ok(readFileSync(new URL(`../public/${sceneContent[id].image.slice(2)}`, import.meta.url)).length > 0);
    for (const object of sceneContent[id].objects.filter((item) => item.art?.src)) {
      assert.ok(readFileSync(new URL(`../public/${object.art.src.slice(2)}`, import.meta.url)).length > 0);
    }
  }
  assert.deepEqual(sceneContent['yew-maze'].objects.map((object) => object.kind), ['church-clock', 'church-notice', 'church-door']);
  assert.equal(sceneContent['yew-maze'].objects[0].soundCue, 'closing-bell');
  assert.equal(sceneContent['cricket-pavilion'].objects[0].kind, 'roster');
  assert.equal(sceneContent.greenhouse.objects[0].kind, 'glass');
  assert.ok(readFileSync(new URL('../public/images/handdrawn/interactive/07-duty-roster-readable-en.png', import.meta.url)).length > 0);
  assert.ok(readFileSync(new URL('../public/images/handdrawn/interactive/08-wiped-message-en.png', import.meta.url)).length > 0);
});

test('the next three scene backgrounds match their story outlines', () => {
  assert.equal(sceneContent['rose-path'].image, './images/handdrawn/rose-path.png');
  assert.match(sceneContent['rose-path'].copy, /lace/i);
  assert.match(sceneContent['rose-path'].note.body, /2 November 1947/);
  assert.equal(sceneContent['duck-pond'].image, './images/handdrawn/duck-pond.png');
  assert.match(sceneContent['duck-pond'].copy, /reflection/i);
  assert.equal(sceneContent.playground.image, './images/handdrawn/playground.png');
  assert.match(sceneContent.playground.copy, /swing.*see-saw.*horse/i);
  assert.equal(sceneContent['rose-path'].objects[0].art.src, './images/handdrawn/interactive/rose-bush-taut.png');
  assert.equal(sceneContent['duck-pond'].objects[0].art.src, './images/handdrawn/interactive/pond-lantern-reflection.png');
  assert.deepEqual(sceneContent.playground.objects.map((object) => object.kind), ['swing', 'seesaw', 'horse']);
  assert.equal(new Set(sceneContent.playground.objects.map((object) => object.art.gif)).size, 3);
  for (const object of sceneContent.playground.objects) {
    assert.ok(readFileSync(new URL(`../public/${object.art.gif.slice(2)}`, import.meta.url)).length > 0);
  }
  for (const sceneId of ['rose-path', 'duck-pond', 'playground']) {
    assert.ok(sceneContent[sceneId].objects.every((object) => (object.art.layers || (object.art.width > 0 && object.art.height > 0)) && object.hitArea.w > 0));
  }
  assert.ok(readFileSync(new URL('../public/images/handdrawn/interactive/rose-bush-loose.png', import.meta.url)).length > 0);
  assert.ok(readFileSync(new URL('../public/images/handdrawn/interactive/playground-bootprints.png', import.meta.url)).length > 0);
});

test('four expanded scenes have distinct hotspots, one original clue and packaged artwork', () => {
  for (const id of ['rose-path', 'duck-pond', 'cricket-pavilion', 'greenhouse']) {
    const scene = sceneContent[id];
    assert.equal(scene.requireAllObjects, true);
    assert.equal(new Set(scene.objects.map((object) => object.id)).size, id === 'cricket-pavilion' ? 2 : 3);
    assert.equal(scene.objects.filter((object) => object.clueTarget).length, 1);
    for (const object of scene.objects.slice(1)) {
      assert.ok(object.art.layers.length >= 2);
      for (const layer of object.art.layers) {
        assert.ok(layer.width > 0 && layer.height > 0);
        assert.ok(readFileSync(new URL(`../public/${layer.src.slice(2)}`, import.meta.url)).length > 0);
      }
    }
  }
  assert.deepEqual(sceneContent['cricket-pavilion'].objects.map((object) => object.kind), ['roster', 'slipping-glove']);
});

test('The North Gate uses two standalone sprites for four distinct hanging shoes', () => {
  const gate = sceneContent['north-gate'];
  const shoes = gate.objects.filter((object) => object.kind === 'shoe');
  const parts = shoes.flatMap((shoe) => shoe.parts);

  assert.equal(gate.image, './images/handdrawn/north-gate-background.svg');
  assert.equal(gate.cleanImage, './images/handdrawn/north-gate.png');
  assert.equal(shoes.length, 2, 'Each hit area covers one hanging pair');
  assert.equal(shoes.reduce((count, shoe) => count + shoe.shoeCount, 0), 4);
  assert.equal(parts.length, 2, 'Each paired sprite swings as one independent object');
  assert.deepEqual(parts.map((part) => part.src), ['./images/handdrawn/shoe-tan-pair.png', './images/handdrawn/shoe-dark-pair.png']);
  assert.ok(parts.every((part) => part.width > 0 && part.height > 0), 'Each sprite has a display size');
  assert.ok(parts.every((part) => part.anchorX > 0 && part.anchorY > 0), 'Each shoe group pivots at a branch anchor');
  assert.equal(shoes.filter((shoe) => shoe.clueTarget).length, 1);
  assert.match(shoes.find((shoe) => shoe.clueTarget).response, /sole/i);
});

test('The North Gate shoe tag opens a dated conservator note', () => {
  const gate = sceneContent['north-gate'];
  const tag = gate.objects.find((object) => object.opensNote);

  assert.ok(tag, 'The tan shoe should carry a readable paper tag');
  assert.equal(tag.kind, 'tag');
  assert.equal(tag.clueTarget, undefined, 'Reading the tag must not replace the shoe clue');
  assert.ok(gate.note, 'The tag needs note copy');
  assert.match(gate.note.mark, /keeper/i);
  assert.match(gate.note.body, /halloway/i);
  assert.match(gate.note.body, /2 November 1947/);
});

test('The Bandstand keeps the original objects and lets the programme advance the story', () => {
  const bandstand = sceneContent.bandstand;

  assert.ok(bandstand, 'Bandstand content should be available after unlocking');
  assert.equal(bandstand.title, 'Bandstand');
  assert.equal(bandstand.image, './images/handdrawn/bandstand.png');
  assert.deepEqual(bandstand.objects.map((object) => object.kind), ['gramophone', 'programme']);
  assert.equal(bandstand.objects.find((object) => object.kind === 'programme').clueTarget, true);
  const paperHitArea = bandstand.objects.find((object) => object.kind === 'programme').hitArea;
  assert.ok(paperHitArea.x <= 125 && paperHitArea.y <= 307);
  assert.ok(paperHitArea.x + paperHitArea.w >= 260 && paperHitArea.y + paperHitArea.h >= 490);
  assert.equal(bandstand.objects.find((object) => object.kind === 'gramophone').clueTarget, undefined);
  assert.match(bandstand.clue, /1947/);
});

test('church props are independent two-state layers inside their hit areas', () => {
  for (const object of sceneContent['yew-maze'].objects) {
    assert.ok(object.art, object.id);
    for (const src of [object.art.src, object.art.open, object.art.dial].filter(Boolean)) {
      const png = readFileSync(new URL(`../public/${src.slice(2)}`, import.meta.url));
      assert.equal(png.toString('ascii', 1, 4), 'PNG');
      assert.equal(png[25], 6, `${src} needs RGBA transparency`);
    }
    assert.ok(object.art.x >= object.hitArea.x && object.art.y >= object.hitArea.y);
    assert.ok(object.art.x + object.art.width <= object.hitArea.x + object.hitArea.w);
    assert.ok(object.art.y + object.art.height <= object.hitArea.y + object.hitArea.h);
  }
});
