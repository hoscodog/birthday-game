// All sound is generated live with the Web Audio API, so there are no audio files to load.

let ac = null;
let master = null;
let noiseBuf = null;
let ambientTimer = null;
let ambBus = null;

export function init() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = 0.8;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) {
    ac = null;
  }
}

function ok() { return !!ac; }

function noise({ dur = 0.3, type = 'bandpass', freq = 1000, q = 1, gain = 0.3, attack = 0.01, release = 0.15, when = 0, sweepTo = null, dest = null } = {}) {
  if (!ok()) return;
  const t = ac.currentTime + when;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, t + Math.max(attack, dur - release));
  g.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(f).connect(g).connect(dest || master);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

function tone({ freq = 440, type = 'sine', dur = 0.2, gain = 0.2, attack = 0.005, when = 0, to = null, dest = null } = {}) {
  if (!ok()) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest || master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export function startAmbient() {
  if (!ok() || ambientTimer) return;
  ambBus = ac.createGain();
  ambBus.gain.value = 1;
  ambBus.connect(master);
  // Low drone with a slowly wandering filter.
  const g = ac.createGain();
  g.gain.value = 0.05;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 220;
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 90;
  lfo.connect(lfoGain).connect(f.frequency);
  [55, 55.6, 82.4].forEach((fr, i) => {
    const o = ac.createOscillator();
    o.type = i === 2 ? 'sine' : 'sawtooth';
    o.frequency.value = fr;
    o.connect(f);
    o.start();
  });
  f.connect(g).connect(ambBus);
  lfo.start();
  // Fluorescent-light hum.
  const hum = ac.createOscillator();
  const hg = ac.createGain();
  hum.frequency.value = 120;
  hg.gain.value = 0.006;
  hum.connect(hg).connect(ambBus);
  hum.start();

  const events = [footsteps, whisper, distantBark, distantPager, drip, gurney];
  const schedule = () => {
    ambientTimer = setTimeout(() => {
      events[Math.floor(Math.random() * events.length)]();
      schedule();
    }, 14000 + Math.random() * 16000);
  };
  schedule();
}

export function click() { noise({ dur: 0.04, type: 'highpass', freq: 2500, gain: 0.12, attack: 0.002, release: 0.03 }); }

export function beep(times = 3, gain = 0.12) {
  for (let i = 0; i < times; i++) tone({ freq: 2350, type: 'square', dur: 0.12, gain, when: i * 0.22 });
}

export function boop() { tone({ freq: 720, to: 260, type: 'sine', dur: 0.25, gain: 0.25 }); }

export function unlock() {
  noise({ dur: 0.06, type: 'bandpass', freq: 1800, q: 4, gain: 0.3 });
  tone({ freq: 523, dur: 0.3, gain: 0.12, when: 0.08 });
  tone({ freq: 784, dur: 0.5, gain: 0.12, when: 0.2 });
}

export function wrong() {
  tone({ freq: 140, type: 'square', dur: 0.3, gain: 0.1 });
  tone({ freq: 132, type: 'square', dur: 0.3, gain: 0.1 });
}

export function pickup() {
  tone({ freq: 660, dur: 0.18, gain: 0.08 });
  tone({ freq: 990, dur: 0.3, gain: 0.06, when: 0.08 });
}

export function paper() {
  for (let i = 0; i < 4; i++) noise({ dur: 0.08, type: 'highpass', freq: 3000 + Math.random() * 2000, gain: 0.12, when: i * 0.07 });
}

export function staticBurst(dur = 2.2) {
  noise({ dur, type: 'bandpass', freq: 2200, q: 0.6, gain: 0.22, attack: 0.05, release: 0.6 });
  // A warped, half-heard melody under the static.
  [392, 440, 494, 440, 392, 330].forEach((fr, i) => tone({ freq: fr * 0.97, type: 'triangle', dur: 0.32, gain: 0.035, when: 0.5 + i * 0.18 }));
}

export function steam() { noise({ dur: 1.4, type: 'highpass', freq: 2500, gain: 0.18, attack: 0.3, release: 0.6 }); }

export function sputter() {
  for (let i = 0; i < 5; i++) noise({ dur: 0.08, type: 'lowpass', freq: 400, gain: 0.35, when: i * 0.11 + Math.random() * 0.05 });
}

export function grind() { noise({ dur: 0.9, type: 'bandpass', freq: 600, q: 2, gain: 0.25, attack: 0.05, release: 0.2 }); }

export function scratch() {
  for (let i = 0; i < 4; i++) noise({ dur: 0.12, type: 'bandpass', freq: 3200, q: 3, gain: 0.16, when: i * 0.16, sweepTo: 1800 });
}

export function sting() {
  // Jump scare: hard noise hit plus a dissonant cluster.
  noise({ dur: 0.9, type: 'lowpass', freq: 5000, gain: 0.55, attack: 0.005, release: 0.7 });
  [233, 247, 349, 370].forEach((fr) => tone({ freq: fr, type: 'sawtooth', dur: 1.4, gain: 0.09, attack: 0.003 }));
}

export function hiss() { noise({ dur: 1.1, type: 'highpass', freq: 3500, gain: 0.35, attack: 0.02, release: 0.5 }); }

export function footsteps() {
  for (let i = 0; i < 4; i++) {
    noise({ dur: 0.09, type: 'lowpass', freq: 180, gain: 0.35 - i * 0.05, when: i * 0.6 });
    tone({ freq: 70, to: 45, dur: 0.12, gain: 0.08, when: i * 0.6 });
  }
}

export function whisper() { noise({ dur: 2.6, type: 'bandpass', freq: 1400, q: 5, gain: 0.08, attack: 1.0, release: 1.2, sweepTo: 900 }); }

export function distantBark() {
  [0, 0.28].forEach((w) => {
    tone({ freq: 520, to: 300, type: 'square', dur: 0.12, gain: 0.025, when: w });
    noise({ dur: 0.12, type: 'bandpass', freq: 700, q: 2, gain: 0.04, when: w });
  });
}

export function bark() {
  [0, 0.3, 0.55].forEach((w) => {
    tone({ freq: 560, to: 320, type: 'square', dur: 0.13, gain: 0.06, when: w });
    noise({ dur: 0.13, type: 'bandpass', freq: 800, q: 2, gain: 0.08, when: w });
  });
}

export function distantPager() { beep(3, 0.025); }

export function drip() { tone({ freq: 1400, to: 600, dur: 0.15, gain: 0.05 }); }

export function door() {
  noise({ dur: 0.8, type: 'bandpass', freq: 300, q: 1, gain: 0.25, attack: 0.1, release: 0.4 });
  tone({ freq: 90, to: 60, dur: 0.6, gain: 0.12, when: 0.5 });
}

// Fade the drone and hum (0 = silent, 1 = normal). Used by the chapel and the finale.
export function ambientLevel(level, secs = 2) {
  if (!ok() || !ambBus) return;
  const t = ac.currentTime;
  ambBus.gain.cancelScheduledValues(t);
  ambBus.gain.setValueAtTime(ambBus.gain.value, t);
  ambBus.gain.linearRampToValueAtTime(level, t + secs);
}

// Stop the random creepy events (footsteps, whispers...) for good.
export function stopEvents() {
  clearTimeout(ambientTimer);
  ambientTimer = 1; // non-null so startAmbient won't restart them
}

export function gurney() {
  // Wheels rattling past in the hall, getting louder then fading away.
  for (let i = 0; i < 26; i++) {
    const k = i / 25;
    const vol = Math.sin(k * Math.PI) * 0.09;
    noise({ dur: 0.05, type: 'bandpass', freq: 1500 + Math.random() * 900, q: 6, gain: vol, when: i * 0.13 });
    if (i % 6 === 0) tone({ freq: 1900, to: 1700, dur: 0.18, gain: vol * 0.25, when: i * 0.13 });
  }
}

export function candle() { noise({ dur: 0.35, type: 'lowpass', freq: 900, gain: 0.12, attack: 0.02, release: 0.25 }); }

export function musicBox() {
  // A slightly out-of-tune little lullaby (original melody).
  const notes = [784, 659, 587, 659, 523, 587, 494, 0, 523, 587, 659, 523, 587, 494, 440];
  notes.forEach((f, i) => {
    if (!f) return;
    tone({ freq: f * 0.985, type: 'sine', dur: 0.9, gain: 0.07, when: i * 0.42 });
    tone({ freq: f * 2 * 0.99, type: 'sine', dur: 0.4, gain: 0.015, when: i * 0.42 });
  });
}

export function monitor() {
  noise({ dur: 1.8, type: 'bandpass', freq: 1800, q: 0.8, gain: 0.08, attack: 0.05, release: 0.4 });
  // soft breathing under the hiss
  [0.3, 1.2].forEach((w) => noise({ dur: 0.6, type: 'bandpass', freq: 500, q: 1.5, gain: 0.07, attack: 0.25, release: 0.3, when: w }));
}

export function squeak() {
  tone({ freq: 1300, to: 1900, type: 'triangle', dur: 0.12, gain: 0.1 });
  tone({ freq: 1900, to: 1200, type: 'triangle', dur: 0.15, gain: 0.08, when: 0.14 });
}

export function pant() {
  for (let i = 0; i < 6; i++) noise({ dur: 0.12, type: 'bandpass', freq: 900, q: 1.2, gain: 0.07, when: i * 0.2 });
}

export function heartbeat() {
  [0, 0.25, 1.0, 1.25].forEach((w, i) => tone({ freq: 55, to: 38, dur: 0.18, gain: i % 2 ? 0.18 : 0.26, when: w }));
}

export function breaker() {
  noise({ dur: 0.15, type: 'lowpass', freq: 1200, gain: 0.5, attack: 0.002, release: 0.1 });
  tone({ freq: 110, to: 30, type: 'sawtooth', dur: 1.6, gain: 0.12, when: 0.05 });
}

export function lightsOn() {
  noise({ dur: 0.1, type: 'lowpass', freq: 2000, gain: 0.4, attack: 0.002, release: 0.08 });
  [0.15, 0.32, 0.45].forEach((w) => noise({ dur: 0.05, type: 'highpass', freq: 4000, gain: 0.12, when: w }));
  tone({ freq: 120, dur: 1.2, gain: 0.03, when: 0.5 });
}

export function happyBirthday() {
  // Public-domain melody, music-box style.
  const G = 392, A = 440, B = 494, C = 523, D = 587, E = 659, F = 698, Gh = 784;
  const song = [
    [G, 0.75], [G, 0.25], [A, 1], [G, 1], [C, 1], [B, 2],
    [G, 0.75], [G, 0.25], [A, 1], [G, 1], [D, 1], [C, 2],
    [G, 0.75], [G, 0.25], [Gh, 1], [E, 1], [C, 1], [B, 1], [A, 2],
    [F, 0.75], [F, 0.25], [E, 1], [C, 1], [D, 1], [C, 2.5],
  ];
  const beat = 0.42;
  let w = 0.2;
  song.forEach(([f, d]) => {
    tone({ freq: f, type: 'triangle', dur: d * beat + 0.3, gain: 0.09, when: w });
    tone({ freq: f * 2, type: 'sine', dur: 0.3, gain: 0.02, when: w });
    w += d * beat;
  });
}

/* ---------- start-screen theme ---------- */
// Hospital horror: a low drone, a heart monitor that speeds up, stutters and flatlines,
// ragged breathing, and things half-heard down the hall. Everything runs through introBus
// so stopIntroTheme() can fade the lot out at once.

let introBus = null;
let introNodes = [];
let introTimers = new Set();

function later(fn, ms) {
  const id = setTimeout(() => { introTimers.delete(id); if (introBus) fn(); }, ms);
  introTimers.add(id);
}

function flatline(secs) {
  const t = ac.currentTime;
  const o = ac.createOscillator();
  o.type = 'sine';
  o.frequency.value = 960;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.045, t + 0.01);
  g.gain.setValueAtTime(0.045, t + secs - 1.5);
  g.gain.linearRampToValueAtTime(0, t + secs);
  o.connect(g).connect(introBus);
  o.start(t);
  o.stop(t + secs + 0.05);
}

function monitorCycle() {
  let beat = 0;
  let gap = 860; // ~70 bpm
  const total = 22 + Math.floor(Math.random() * 6);
  const step = () => {
    const k = beat / total; // 0 calm .. 1 crashing
    const skip = k > 0.45 && Math.random() < k * 0.35; // dropped beats once it goes wrong
    if (!skip) {
      const f = 960 * (1 - k * 0.06 * Math.random());
      tone({ freq: f, to: k > 0.6 ? f * 0.82 : null, type: 'sine', dur: 0.14, gain: 0.05, dest: introBus });
      tone({ freq: f * 1.5, type: 'sine', dur: 0.06, gain: 0.006 * (1 - k), dest: introBus });
    }
    beat++;
    if (beat >= total) {
      // Flatline, then dead air, then a sharp gasp and it starts again.
      later(() => {
        flatline(5.5);
        later(() => {
          noise({ dur: 0.5, type: 'bandpass', freq: 900, q: 2, gain: 0.09, attack: 0.03, release: 0.3, sweepTo: 1400, dest: introBus });
          later(monitorCycle, 1400);
        }, 9000);
      }, gap);
      return;
    }
    if (k > 0.35) gap = Math.max(300, gap * 0.92);
    const jitter = k > 0.5 ? (Math.random() - 0.5) * gap * 0.6 * k : 0;
    later(step, gap + jitter);
  };
  step();
}

function breathe() {
  const ragged = Math.random() < 0.3;
  noise({ dur: 1.3, type: 'bandpass', freq: 520, q: 1.4, gain: 0.05, attack: 0.7, release: 0.5, sweepTo: 650, dest: introBus });
  if (ragged) {
    [1.4, 1.65, 1.9].forEach((w) => noise({ dur: 0.22, type: 'bandpass', freq: 420, q: 1.4, gain: 0.05, attack: 0.05, release: 0.12, when: w, dest: introBus }));
  } else {
    noise({ dur: 1.6, type: 'bandpass', freq: 400, q: 1.4, gain: 0.045, attack: 0.15, release: 1.1, when: 1.5, sweepTo: 300, dest: introBus });
  }
  later(breathe, 3800 + Math.random() * 1800);
}

function overheadPage() {
  // A ding-dong chime slightly out of tune, then a muffled voice nobody can make out.
  tone({ freq: 659 * 0.97, type: 'triangle', dur: 1.0, gain: 0.03, dest: introBus });
  tone({ freq: 523 * 0.96, type: 'triangle', dur: 1.4, gain: 0.03, when: 0.5, dest: introBus });
  let w = 1.4;
  for (let i = 0; i < 9; i++) {
    const d = 0.1 + Math.random() * 0.18;
    noise({ dur: d, type: 'bandpass', freq: 500 + Math.random() * 900, q: 7, gain: 0.05, attack: 0.02, release: d * 0.5, when: w, dest: introBus });
    w += d + (Math.random() < 0.25 ? 0.3 : 0.05);
  }
}

function hallRattle() {
  for (let i = 0; i < 20; i++) {
    const vol = Math.sin((i / 19) * Math.PI) * 0.05;
    noise({ dur: 0.05, type: 'bandpass', freq: 1500 + Math.random() * 900, q: 6, gain: vol, when: i * 0.14, dest: introBus });
  }
}

function hallWhisper() {
  noise({ dur: 2.8, type: 'bandpass', freq: 1500, q: 6, gain: 0.06, attack: 1.0, release: 1.3, sweepTo: 800, dest: introBus });
}

function texture() {
  const pick = [overheadPage, hallRattle, hallWhisper, hallWhisper][Math.floor(Math.random() * 4)];
  pick();
  later(texture, 6000 + Math.random() * 4000);
}

export function introTheme() {
  if (!ok() || introBus) return;
  const t = ac.currentTime;
  introBus = ac.createGain();
  introBus.gain.setValueAtTime(0, t);
  introBus.gain.linearRampToValueAtTime(1, t + 3);
  introBus.connect(master);

  // Bed: two detuned low saws that beat against each other, plus a faint tritone above.
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 170;
  f.Q.value = 4;
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 0.05;
  lfoGain.gain.value = 70;
  lfo.connect(lfoGain).connect(f.frequency);
  const bed = ac.createGain();
  bed.gain.value = 0.07;
  f.connect(bed).connect(introBus);
  introNodes = [lfo];
  [41.2, 41.7].forEach((fr) => {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = fr;
    o.connect(f);
    introNodes.push(o);
  });
  const tri = ac.createOscillator();
  const triG = ac.createGain();
  tri.frequency.value = 41.2 * Math.SQRT2 * 2;
  triG.gain.value = 0.012;
  tri.connect(triG).connect(introBus);
  introNodes.push(tri);
  introNodes.forEach((n) => n.start(t));

  later(monitorCycle, 1500);
  later(breathe, 2500);
  later(texture, 7000);
}

export function stopIntroTheme(secs = 1.5) {
  if (!ok() || !introBus) return;
  introTimers.forEach(clearTimeout);
  introTimers.clear();
  const t = ac.currentTime;
  const bus = introBus;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(bus.gain.value, t);
  bus.gain.linearRampToValueAtTime(0, t + secs);
  introNodes.forEach((n) => n.stop(t + secs + 0.1));
  introNodes = [];
  introBus = null;
  setTimeout(() => bus.disconnect(), (secs + 0.5) * 1000);
}
