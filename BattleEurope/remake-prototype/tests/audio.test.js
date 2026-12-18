'use strict';

const assert = require('node:assert/strict');
const boot = require('./browser-harness');

function withAudio() {
  const media = [], played = [], buses = [];
  let resumed = 0;
  const param = () => ({
    value: 1,
    setValueAtTime(value) { this.value = value; },
    exponentialRampToValueAtTime() {},
  });
  const node = () => ({ connect(target) { return target; } });
  const source = () => ({
    ...node(), frequency: param(),
    start() { played.push(this.buffer || this.type); },
    stop() {},
  });
  const b = boot({ globals: {
    Audio: class {
      constructor() { this.paused = true; media.push(this); }
      async play() { this.paused = false; }
      pause() { this.paused = true; }
    },
    AudioContext: class {
      state = 'suspended';
      sampleRate = 44100;
      async resume() { resumed++; this.state = 'running'; }
      createGain() {
        const gain = { ...node(), gain: param() };
        buses.push(gain);
        return gain;
      }
      createDynamicsCompressor() {
        return { ...node(), threshold: param(), knee: param(), ratio: param() };
      }
      createMediaElementSource() { return node(); }
      createBufferSource() { return source(); }
      createOscillator() { return source(); }
      createBiquadFilter() { return { ...node(), frequency: param() }; }
      createBuffer() { return { getChannelData: () => new Float32Array(1) }; }
      async decodeAudioData(bytes) { return bytes; }
    },
    fetch: async url => ({ arrayBuffer: async () => url.split('/').pop() }),
  } });
  return { b, media, played, buses, get resumed() { return resumed; } };
}

(async () => {
  const audio = withAudio();
  const { b, media, played, buses } = audio;
  assert.equal(media.length, 0, 'no audio before a gesture');
  b.tap('ArrowDown');
  assert.equal(audio.resumed, 1);
  const [music] = media;
  assert.equal(music.src, 'assets/audio/TITLE.mp3');
  assert.equal(music.paused, false);
  b.tap('ArrowUp');
  b.tap('Enter');
  assert.equal(music.src, 'assets/audio/OPTION.mp3');
  b.tap('Enter');
  b.tap('Enter');
  assert.equal(music.src, 'assets/audio/WAR1.mp3');
  b.tap('Space');
  assert.equal(played.length, 1, 'first permitted shot plays a cue');
  await new Promise(resolve => setImmediate(resolve));
  b.evaluate(`audio.play([{ kind: 'kill' }, { kind: 'item' }, { kind: 'playerHit' }])`);
  assert.deepEqual(played.slice(-3), ['TANKBOMB.wav', 'sine', 'triangle']);
  b.evaluate(`audio.play([{ kind: 'airstrike' }, { kind: 'kill' }, { kind: 'kill' }])`);
  assert.deepEqual(played.slice(4), ['HBOMB.wav'], 'one blast, even with multiple kills');
  b.evaluate(`audio.play([{ kind: 'bombBlast' }, { kind: 'impact' }])`);
  assert.equal(played[5], 'HBOMB.wav');
  assert.equal(typeof played[6], 'object');
  b.evaluate(`audio.play([{ kind: 'item', item: 'bomb' }])`);
  assert.deepEqual(played.slice(7), ['sine', 'HBOMB.wav']);

  b.tap('Escape');
  assert.equal(music.src, 'assets/audio/WAR1.mp3');
  b.tap('ArrowDown');
  b.tap('ArrowDown');
  b.tap('ArrowRight');
  assert.equal(music.paused, true);
  assert.equal(buses[0].gain.value, 0.70);
  b.tap('Enter');
  assert.equal(music.paused, false);
  b.click(800, 750); // SOUND
  assert.equal(buses[0].gain.value, 0);
  b.evaluate(`audio.play([{ kind: 'item' }])`);
  assert.equal(played.length, 9);
  b.click(800, 850); // MUTE
  assert.equal(music.paused, true);
  assert.equal(buses[1].gain.value, 0);
  b.click(800, 850);
  assert.equal(music.paused, false);
  assert.equal(buses[1].gain.value, 0.65);
  assert.equal(buses[0].gain.value, 0, 'unmute preserves the SOUND setting');
  b.click(800, 750);
  assert.equal(buses[0].gain.value, 0.70);
  b.click(800, 980); // QUIT
  assert.equal(music.src, 'assets/audio/TITLE.mp3');

  const pointer = withAudio();
  pointer.b.click(1, 1);
  assert.equal(pointer.resumed, 1, 'click also unlocks audio');
  pointer.b.tap('Enter');
  pointer.b.tap('Enter');
  pointer.b.tap('ArrowRight');
  pointer.b.tap('Enter');
  assert.equal(pointer.media[0].src, 'assets/audio/WAR4.mp3');
  for (const war of [3, 2, 1, 4]) {
    pointer.b.evaluate('startNextLevel()');
    assert.equal(pointer.media[0].src, `assets/audio/WAR${war}.mp3`);
  }
  assert.equal(pointer.media.length, 1, 'track changes reuse the unlocked media element');
  console.log('Audio gesture, campaign routing, effect mapping, and pause controls verified');
})().catch(error => { console.error(error); process.exitCode = 1; });
