// Procedural chiptune loop built on the Web Audio API (no audio files).

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

// Am - F - C - G, one bar each
const BARS = [
  { root: 45, chord: [57, 60, 64] },
  { root: 41, chord: [57, 60, 65] },
  { root: 48, chord: [55, 60, 64] },
  { root: 43, chord: [55, 59, 62] },
];
const STEPS_PER_BAR = 8;
const ARP = [0, 1, 2, 1, 0, 1, 2, 1];

let ctx, master, noiseBuf;
let timer = null;
let step = 0;
let nextTime = 0;
let tempo = 1;
let muted = false;

function tone(type, freq, time, dur, vol) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
  osc.connect(gain).connect(master);
  osc.start(time);
  osc.stop(time + dur + 0.02);
}

function hat(time, vol) {
  const src = ctx.createBufferSource();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  src.buffer = noiseBuf;
  filter.type = "highpass";
  filter.frequency.value = 7000;
  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
  src.connect(filter).connect(gain).connect(master);
  src.start(time);
  src.stop(time + 0.06);
}

function scheduleStep(time, dur) {
  const bar = BARS[Math.floor(step / STEPS_PER_BAR) % BARS.length];
  const i = step % STEPS_PER_BAR;
  tone("square", midi(bar.chord[ARP[i]] + 12), time, dur * 0.9, 0.08);
  if (i % 2 === 0) tone("triangle", midi(bar.root), time, dur * 1.8, 0.25);
  if (i % 2 === 1) hat(time, 0.06);
  step = (step + 1) % (STEPS_PER_BAR * BARS.length);
}

function tick() {
  while (nextTime < ctx.currentTime + 0.15) {
    const dur = 60 / (140 * tempo) / 2; // 8th note
    scheduleStep(nextTime, dur);
    nextTime += dur;
  }
}

export const music = {
  // Call from a user gesture (browsers block autoplay).
  start() {
    if (timer) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    ctx.resume();
    nextTime = ctx.currentTime + 0.05;
    timer = setInterval(tick, 25);
  },
  // 1 = base tempo; raise it to speed the song up.
  setTempo(t) {
    tempo = t;
  },
  toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
  },
};
