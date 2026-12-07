function createNoiseBuffer(context) {
  const duration = 3;
  const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
  const samples = buffer.getChannelData(0);
  let lowFrequency = 0;

  for (let index = 0; index < samples.length; index += 1) {
    lowFrequency = lowFrequency * 0.985 + (Math.random() * 2 - 1) * 0.015;
    samples[index] = lowFrequency * 16;
  }

  return buffer;
}

const SAMPLES = {
  bgm: { url: './audio/bgm.wav', volume: 0.35, loop: true },
  'rose-lace': { url: './audio/rose-lace.wav', volume: 0.85 },
  'pond-reflection': { url: './audio/pond-reflection.wav', volume: 0.85 },
  'playground-swing': { url: './audio/playground-swing.wav', volume: 0.85 },
  'playground-seesaw': { url: './audio/playground-seesaw.wav', volume: 0.85 },
  'playground-horse': { url: './audio/playground-horse.wav', volume: 0.85 },
  'playground-footsteps': { url: './audio/playground-footsteps.wav', volume: 0.85 },
  'duty-roster': { url: './audio/duty-roster.wav', volume: 0.85 },
  'fogged-glass': { url: './audio/fogged-glass.wav', volume: 0.85 },
  'keeper-window': { url: './audio/keeper-window.wav', volume: 0.85 },
  'keeper-journal': { url: './audio/keeper-journal.wav', volume: 0.85 },
  'keeper-key': { url: './audio/keeper-key.wav', volume: 0.85 },
  'south-door': { url: './audio/south-door.wav', volume: 0.85 },
  'closing-bell': { url: './audio/closing-bell.wav', volume: 0.85 },
  'keeper-departure': { url: './audio/keeper-departure.wav', volume: 0.85 },
  'shoe-creak': { url: './audio/shoe-creak.wav', volume: 0.9, fallback: 'shoes' },
  'wet-boot-drip': { url: './audio/wet-boot-drip.wav', volume: 0.9, fallback: 'shoes' },
  'paper-tag-flip': { url: './audio/paper-tag-flip.wav', volume: 0.85 },
  'programme-flutter': { url: './audio/programme-flutter.wav', volume: 0.85 },
  'gramophone-start': { url: './audio/gramophone-start.wav', volume: 0.8 },
  'gramophone-waltz': { url: './audio/gramophone-waltz.wav', volume: 0.7, loop: true },
};

export function createSoundscape() {
  let context;
  let master;
  let enabled = false;
  let activeScene = 'north-gate';
  const sampleBuffers = new Map();
  const sampleLoads = new Map();
  const playing = new Map();
  let gramophonePlay = 0;
  let playbackVersion = 0;
  const cueRequests = new Map();

  function loadSample(key) {
    const audioContext = context;
    const sample = SAMPLES[key];
    if (!audioContext || !sample) return Promise.resolve(null);
    if (sampleBuffers.has(key)) return Promise.resolve(sampleBuffers.get(key));
    if (sampleLoads.has(key)) return sampleLoads.get(key);

    const load = fetch(sample.url)
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load ${sample.url}`);
        return response.arrayBuffer();
      })
      .then((data) => audioContext.decodeAudioData(data))
      .then((buffer) => {
        sampleBuffers.set(key, buffer);
        return buffer;
      })
      .catch(() => {
        sampleLoads.delete(key);
        return null;
      });
    sampleLoads.set(key, load);
    return load;
  }

  function preloadSamples() {
    Object.entries(SAMPLES).filter(([, sample]) => !sample.loop).forEach(([key]) => loadSample(key));
  }

  function stopSample(key) {
    const source = playing.get(key);
    if (!source) return;
    playing.delete(key);
    try {
      source.stop();
    } catch {
      // The sample may already have ended.
    }
  }

  function stopSamples() {
    playbackVersion += 1;
    cueRequests.clear();
    stopGramophone();
    // Scene changes stop local cues while the global music keeps its position.
    Array.from(playing.keys()).filter((key) => key !== 'bgm').forEach(stopSample);
  }

  function stopGramophone() {
    gramophonePlay += 1;
    stopSample('gramophone-start');
    stopSample('gramophone-waltz');
  }

  function playSample(key, startAt) {
    const sample = SAMPLES[key];
    const buffer = sampleBuffers.get(key);
    if (!context || !master || !enabled || !sample || !buffer) return false;

    stopSample(key);
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.loop = Boolean(sample.loop);
    gain.gain.value = sample.volume;
    source.connect(gain);
    gain.connect(master);
    source.onended = () => {
      if (playing.get(key) === source) playing.delete(key);
    };
    source.start(startAt ?? context.currentTime);
    playing.set(key, source);
    return true;
  }

  function getContext() {
    if (typeof window === 'undefined') return null;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return null;

    if (!context) {
      context = new AudioContextConstructor();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
    }

    return context;
  }

  function startBgm() {
    loadSample('bgm').then((buffer) => {
      if (buffer && enabled && !playing.has('bgm')) playSample('bgm');
    });
  }

  function setScene(sceneId) {
    stopSamples();
    activeScene = sceneId;
  }

  function playTone(frequency, delay, length, volume, waveform = 'sine') {
    if (!context || !master || !enabled) return;

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startAt = context.currentTime + delay;
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + length);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(startAt);
    oscillator.stop(startAt + length + 0.05);
  }

  function playCreak(fromFrequency, toFrequency, delay, length, volume) {
    if (!context || !master || !enabled) return;

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startAt = context.currentTime + delay;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(fromFrequency, startAt);
    oscillator.frequency.exponentialRampToValueAtTime(toFrequency, startAt + length * 0.72);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + length);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(startAt);
    oscillator.stop(startAt + length + 0.05);
  }

  function playFootfall(delay, volume = 0.06) {
    if (!context || !master || !enabled) return;

    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const startAt = context.currentTime + delay;
    source.buffer = createNoiseBuffer(context);
    filter.type = 'bandpass';
    filter.frequency.value = 190;
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.18);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(startAt);
    source.stop(startAt + 0.2);
  }

  function setEnabled(nextEnabled) {
    const audioContext = getContext();
    if (!audioContext) return false;

    enabled = nextEnabled;
    if (audioContext.state === 'suspended') audioContext.resume();

    if (enabled) {
      preloadSamples();
      startBgm();
      master.gain.setTargetAtTime(0.46, audioContext.currentTime, 0.35);
    } else {
      stopSample('bgm');
      stopSamples();
      master.gain.setTargetAtTime(0, audioContext.currentTime, 0.18);
    }

    return true;
  }

  function playCue(requestedCue, delay = 0) {
    if (!context || !enabled) return;

    if (Array.isArray(requestedCue)) {
      requestedCue.forEach(({ cue, delay = 0 }) => playCue(cue, delay));
      return;
    }

    if (requestedCue === 'gramophone-start') {
      stopGramophone();
      const play = ++gramophonePlay;
      Promise.all([loadSample('gramophone-start'), loadSample('gramophone-waltz')]).then(([startBuffer, waltzBuffer]) => {
        if (!enabled || activeScene !== 'bandstand' || play !== gramophonePlay) return;
        if (!startBuffer) {
          playCue('gramophone');
          return;
        }

        const startAt = context.currentTime;
        playSample('gramophone-start', startAt);
        playing.get('gramophone-start')?.stop(startAt + 3.5);
        if (waltzBuffer) playSample('gramophone-waltz', startAt + 3.5);
      });
      return;
    }

    const cue = requestedCue;
    const sample = SAMPLES[cue];
    if (sample) {
      // Discard late decodes after a scene change, mute, or newer click.
      const version = playbackVersion;
      const request = (cueRequests.get(cue) ?? 0) + 1;
      cueRequests.set(cue, request);
      stopSample(cue);
      const startAt = context.currentTime + delay;
      if (playSample(cue, startAt)) return;
      loadSample(cue).then((buffer) => {
        if (!enabled || playbackVersion !== version || cueRequests.get(cue) !== request) return;
        if (buffer) playSample(cue, Math.max(startAt, context.currentTime));
        else if (sample.fallback) playCue(sample.fallback);
      });
      return;
    }

    if (cue === 'shoes') {
      playCreak(330, 248, 0, 0.48, 0.035);
      playCreak(285, 224, 0.2, 0.62, 0.026);
      playFootfall(0.54, 0.035);
      return;
    }

    if (cue === 'gramophone') {
      playTone(196, 0, 1.25, 0.012, 'triangle');
      playTone(392, 0.06, 0.78, 0.022, 'sine');
      playTone(494, 0.47, 0.68, 0.018, 'sine');
      playTone(587, 0.91, 0.88, 0.017, 'sine');
      playTone(494, 1.35, 0.72, 0.016, 'sine');
      playTone(392, 1.81, 1.05, 0.014, 'triangle');
      playFootfall(2.32, 0.018);
    }
  }

  function dispose() {
    enabled = false;
    stopSample('bgm');
    stopSamples();
    sampleBuffers.clear();
    sampleLoads.clear();
    if (context && context.state !== 'closed') context.close();
    context = null;
  }

  return { setEnabled, setScene, playCue, stopSamples, stopGramophone, dispose };
}
