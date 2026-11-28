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

export function createSoundscape() {
  let context;
  let master;
  let windSource;
  let windGain;
  let enabled = false;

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

  function startWind(audioContext) {
    if (windSource) return;

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = createNoiseBuffer(audioContext);
    source.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 360;
    gain.gain.value = 0.13;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
    windSource = source;
    windGain = gain;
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
      startWind(audioContext);
      master.gain.setTargetAtTime(0.46, audioContext.currentTime, 0.35);
    } else {
      master.gain.setTargetAtTime(0, audioContext.currentTime, 0.18);
      if (windGain) windGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.18);
      if (windSource) {
        windSource.stop(audioContext.currentTime + 0.7);
        windSource = null;
        windGain = null;
      }
    }

    return true;
  }

  function playCue(cue) {
    if (!context || !enabled) return;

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
    if (windSource) {
      try {
        windSource.stop();
      } catch {
        // The source may already have stopped after the sound was muted.
      }
    }
    if (context && context.state !== 'closed') context.close();
    context = null;
    windSource = null;
    windGain = null;
  }

  return { setEnabled, playCue, dispose };
}
