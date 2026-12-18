'use strict';

window.BE_AUDIO = function createAudio() {
  const MUSIC_GAIN = 0.65, EFFECTS_GAIN = 0.70;
  const effects = {
    kill: 'TANKBOMB', death: 'TANKBOMB', tankBlast: 'TANKBOMB',
    airstrike: 'HBOMB', bombBlast: 'HBOMB', hq: 'HBOMB',
    impact: 'impact', playerHit: 'hit', item: 'pickup',
  };
  const samples = {};
  const asset = file => window.BE_ASSETS?.['audio/' + file] || 'assets/audio/' + file;
  let context, music, musicBus, effectsBus, track, noise;

  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!context) {
      context = new AudioContext();
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 6;
      compressor.ratio.value = 8;
      compressor.connect(context.destination);
      effectsBus = context.createGain();
      musicBus = context.createGain();
      effectsBus.connect(compressor);
      musicBus.connect(compressor);
      music = new Audio();
      music.loop = true;
      context.createMediaElementSource(music).connect(musicBus);
      for (const name of ['TANKBOMB', 'HBOMB']) {
        fetch(asset(name + '.wav'))
          .then(response => response.arrayBuffer())
          .then(bytes => context.decodeAudioData(bytes))
          .then(buffer => { samples[name] = buffer; })
          .catch(error => console.warn('Could not load effect', name, error));
      }
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.12), context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  function sync(nextTrack, musicOn, soundOn, muted) {
    if (!music) return;
    musicBus.gain.value = muted || !musicOn ? 0 : MUSIC_GAIN;
    effectsBus.gain.value = muted || !soundOn ? 0 : EFFECTS_GAIN;
    if (!nextTrack || muted || !musicOn) {
      music.pause();
      return;
    }
    if (track !== nextTrack) {
      track = nextTrack;
      music.src = asset(track + '.mp3');
    }
    if (music.paused) music.play().catch(() => {});
  }

  function sample(buffer) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    return source;
  }

  function cue(start, end, duration, peak, waveform) {
    const t = context.currentTime;
    const gain = context.createGain();
    const source = waveform ? context.createOscillator() : sample(noise);
    if (waveform) {
      source.type = waveform;
      source.frequency.setValueAtTime(start, t);
      source.frequency.exponentialRampToValueAtTime(end, t + duration);
      source.connect(gain);
    } else {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(start, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + duration);
      source.connect(filter).connect(gain);
    }
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    gain.connect(effectsBus);
    source.start(t);
    source.stop(t + duration);
  }

  function play(events) {
    if (context?.state !== 'running' || !effectsBus.gain.value) return;
    const cues = new Set(events.map(e => e.kind === 'fire' ? e.owner + 'Fire' : effects[e.kind]));
    if (events.some(e => e.kind === 'item' && e.item === 'bomb')) cues.add('HBOMB');
    if (cues.has('HBOMB')) cues.delete('TANKBOMB');
    for (const name of cues) {
      if (samples[name]) {
        const source = sample(samples[name]);
        source.connect(effectsBus);
        source.start();
      } else if (name === 'playerFire') cue(1700, 180, 0.11, 0.64);
      else if (name === 'enemyFire') cue(1200, 150, 0.08, 0.32);
      else if (name === 'impact') cue(800, 110, 0.07, 0.42);
      else if (name === 'hit') cue(210, 80, 0.15, 0.33, 'triangle');
      else if (name === 'pickup') cue(480, 1150, 0.18, 0.38, 'sine');
    }
  }

  return { unlock, sync, play };
};
