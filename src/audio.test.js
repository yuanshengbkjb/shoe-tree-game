import assert from 'node:assert/strict';
import test from 'node:test';
import { createSoundscape } from './audio.js';
import { sceneContent } from './scene-content.js';
import { readFileSync } from 'node:fs';

test('soundscape playback', async (t) => {
  const originalWindow = global.window;
  const originalFetch = global.fetch;

  class FakeAudioContext {
    constructor() {
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.state = 'suspended';
      this.destination = {};
      this.sources = [];
      FakeAudioContext.instance = this;
    }

    createGain() {
      return { gain: { value: 0, setTargetAtTime() {} }, connect() {} };
    }

    createBufferSource() {
      const source = { connect() {}, start(at) { this.startedAt = at; }, stop(at) { this.stopped = true; this.stoppedAt = at; } };
      this.sources.push(source);
      return source;
    }

    createBuffer(_channels, length) {
      return { generatedNoise: true, getChannelData: () => new Float32Array(length) };
    }

    createBiquadFilter() {
      return { frequency: { value: 0 }, Q: { value: 0 }, connect() {} };
    }

    decodeAudioData(data) {
      return Promise.resolve({ assetUrl: data.assetUrl, duration: 8 });
    }

    resume() {
      this.state = 'running';
      return Promise.resolve();
    }

    close() {
      this.state = 'closed';
      return Promise.resolve();
    }
  }

  try {
    global.window = { AudioContext: FakeAudioContext };
    global.fetch = async (url) => ({ ok: true, arrayBuffer: async () => ({ assetUrl: url }) });

    await t.test('BGM and interactive gramophone playback stay independent', async () => {
      const soundscape = createSoundscape();
      soundscape.setScene('north-gate');
      soundscape.setEnabled(true);
      await new Promise((resolve) => setImmediate(resolve));

      const context = FakeAudioContext.instance;
      const music = context.sources.find((source) => source.buffer?.assetUrl === './audio/bgm.wav');
      assert.ok(music);
      assert.equal(music.loop, true);

      soundscape.setScene('bandstand');
      assert.notEqual(music.stopped, true);
      soundscape.playCue('gramophone-start');
      soundscape.playCue('gramophone-start');
      await new Promise((resolve) => setImmediate(resolve));
      const starts = context.sources.filter((source) => source.buffer?.assetUrl?.endsWith('/audio/gramophone-start.wav'));
      const waltzes = context.sources.filter((source) => source.buffer?.assetUrl?.endsWith('/audio/gramophone-waltz.wav'));
      assert.equal(starts.length, 1, 'Only the latest click should play');
      assert.equal(waltzes.length, 1);
      assert.equal(waltzes[0].loop, true, 'The waltz should keep playing while the gramophone is open');
      assert.equal(starts[0].stoppedAt, starts[0].startedAt + 3.5);
      assert.equal(waltzes[0].startedAt, starts[0].stoppedAt);
      soundscape.playCue('gramophone-start');
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(starts[0].stopped, true, 'A replay should stop the previous start sound');
      assert.equal(waltzes[0].stopped, true, 'A replay should stop the previous waltz');
      soundscape.stopGramophone();
      assert.equal(context.sources.filter((source) => source.buffer?.assetUrl?.endsWith('/audio/gramophone-waltz.wav')).at(-1).stopped, true);
      assert.notEqual(music.stopped, true, 'Closing the gramophone should keep the BGM');
      soundscape.setScene('north-gate');
      assert.equal(context.sources.filter((source) => source.buffer?.assetUrl?.endsWith('/audio/gramophone-waltz.wav')).at(-1).stopped, true);
      soundscape.dispose();
    });

    await t.test('every scene 3–10 action loads its file with the configured delay', async () => {
      const actions = createSoundscape();
      actions.setScene('rose-path');
      actions.setEnabled(true);
      await new Promise((resolve) => setImmediate(resolve));
      const actionContext = FakeAudioContext.instance;
      for (const scene of Object.values(sceneContent).slice(2)) {
        actions.setScene(scene.id);
        for (const object of scene.objects) {
          assert.ok(object.soundCue, `${object.id} needs an action sound`);
          actions.playCue(object.soundCue);
          const cues = Array.isArray(object.soundCue) ? object.soundCue : [{ cue: object.soundCue }];
          for (const { cue, delay = 0 } of cues) {
            const source = actionContext.sources.findLast((source) => source.buffer?.assetUrl === `./audio/${cue}.wav`);
            assert.ok(source, `${object.id} should play ${cue}`);
            assert.equal(source.startedAt, actionContext.currentTime + delay);
            assert.ok(readFileSync(new URL(`../public/audio/${cue}.wav`, import.meta.url)).length > 44);
          }
        }
      }
      actions.playCue('playground-footsteps');
      assert.ok(actionContext.sources.some((source) => source.buffer?.assetUrl === './audio/playground-footsteps.wav'));
      const scheduled = actionContext.sources.filter((source) => source.startedAt > actionContext.currentTime && !source.stopped);
      assert.ok(scheduled.length > 0, 'Finale includes a scheduled departure sound');
      actions.setScene('north-gate');
      assert.ok(scheduled.every((source) => source.stopped), 'Changing scenes cancels scheduled sounds');
      actions.setEnabled(false);
      assert.ok(actionContext.sources.every((source) => source.stopped), 'Muting cancels even scheduled sounds');
      actions.dispose();
      await new Promise((resolve) => setImmediate(resolve));
    });

    await t.test('one global BGM loops through every scene and obeys mute and disposal', async () => {
      const soundscape = createSoundscape();
      soundscape.setEnabled(true);
      soundscape.setEnabled(true);
      await new Promise((resolve) => setImmediate(resolve));
      const context = FakeAudioContext.instance;
      const musicSources = () => context.sources.filter((source) => source.buffer?.assetUrl === './audio/bgm.wav');
      assert.equal(musicSources().length, 1, 'Repeated enabling must not stack music');
      const first = musicSources()[0];
      assert.equal(first.loop, true);
      for (const scene of Object.values(sceneContent)) {
        soundscape.stopSamples();
        soundscape.setScene(scene.id);
        assert.notEqual(first.stopped, true, `${scene.id} must keep the original BGM source`);
      }
      assert.equal(musicSources().length, 1);
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(context.sources.length, 1, 'Idle scenes must play only the BGM, with no sampled ambience or synthesized wind');
      soundscape.setEnabled(false);
      assert.equal(first.stopped, true);
      soundscape.setEnabled(true);
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(musicSources().length, 2, 'Unmuting restarts one music source');
      assert.notEqual(musicSources()[1].stopped, true);
      soundscape.dispose();
      assert.equal(musicSources()[1].stopped, true);
      assert.equal(context.state, 'closed');
      assert.ok(readFileSync(new URL('../public/audio/bgm.wav', import.meta.url)).length > 44);
    });

    await t.test('BGM loading cannot bypass mute and a failed load can retry', async () => {
      const normalFetch = global.fetch;
      let finishMusic;
      global.fetch = (url) => url === './audio/bgm.wav'
        ? new Promise((resolve) => { finishMusic = resolve; })
        : normalFetch(url);
      try {
        const soundscape = createSoundscape();
        soundscape.setEnabled(true);
        const context = FakeAudioContext.instance;
        soundscape.setEnabled(false);
        finishMusic({ ok: true, arrayBuffer: async () => ({ assetUrl: './audio/bgm.wav' }) });
        await new Promise((resolve) => setImmediate(resolve));
        assert.ok(!context.sources.some((source) => source.buffer?.assetUrl === './audio/bgm.wav'), 'Late BGM decoding must respect mute');
        soundscape.dispose();

        const retry = createSoundscape();
        retry.setEnabled(true);
        const retryContext = FakeAudioContext.instance;
        finishMusic({ ok: false });
        await new Promise((resolve) => setImmediate(resolve));
        assert.ok(!retryContext.sources.some((source) => source.buffer?.assetUrl === './audio/bgm.wav'));
        assert.equal(retryContext.sources.length, 0, 'A failed BGM must remain silent instead of restoring environmental noise');
        retry.playCue('rose-lace');
        assert.ok(retryContext.sources.some((source) => source.buffer?.assetUrl === './audio/rose-lace.wav'), 'A failed BGM must not break interaction sounds');
        retry.setEnabled(false);
        retry.setEnabled(true);
        finishMusic({ ok: true, arrayBuffer: async () => ({ assetUrl: './audio/bgm.wav' }) });
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(retryContext.sources.filter((source) => source.buffer?.assetUrl === './audio/bgm.wav').length, 1);
        retry.dispose();
      } finally {
        global.fetch = normalFetch;
      }
    });

    await t.test('cold clicks, replay, scene changes, mute and failed files are safe', async () => {
      // Hold fetches to simulate clicking before the first decode finishes.
      const pending = new Map();
      global.fetch = (url) => new Promise((resolve) => pending.set(url, resolve));
      const cold = createSoundscape();
      cold.setScene('rose-path');
      cold.setEnabled(true);
      const coldContext = FakeAudioContext.instance;
      cold.playCue('rose-lace');
      cold.playCue('rose-lace');
      pending.get('./audio/rose-lace.wav')({ ok: true, arrayBuffer: async () => ({ assetUrl: './audio/rose-lace.wav' }) });
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(coldContext.sources.filter((source) => source.buffer?.assetUrl === './audio/rose-lace.wav').length, 1, 'A cold first click plays once, keeping only the latest repeat');
      cold.playCue('pond-reflection');
      cold.setScene('duck-pond');
      pending.get('./audio/pond-reflection.wav')({ ok: true, arrayBuffer: async () => ({ assetUrl: './audio/pond-reflection.wav' }) });
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(coldContext.sources.filter((source) => source.buffer?.assetUrl === './audio/pond-reflection.wav').length, 0, 'Loading from a previous scene must not start a sound');
      cold.playCue('keeper-key');
      cold.setEnabled(false);
      cold.setEnabled(true);
      pending.get('./audio/keeper-key.wav')({ ok: true, arrayBuffer: async () => ({ assetUrl: './audio/keeper-key.wav' }) });
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(coldContext.sources.filter((source) => source.buffer?.assetUrl === './audio/keeper-key.wav').length, 0, 'Muting invalidates pending playback even after unmuting');
      cold.playCue('keeper-journal');
      pending.get('./audio/keeper-journal.wav')({ ok: false });
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(coldContext.sources.filter((source) => source.buffer?.assetUrl === './audio/keeper-journal.wav').length, 0, 'A failed file should fail quietly');
      cold.dispose();
    });
  } finally {
    global.fetch = originalFetch;
    if (originalWindow === undefined) delete global.window;
    else global.window = originalWindow;
  }
});
