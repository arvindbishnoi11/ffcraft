let ctx = null;
let master = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.32;
}

export function isMuted() {
  return muted;
}

export function unlockAudio() {
  ensure();
}

function tone({ freq = 440, endFreq = freq, type = 'sine', dur = 0.15, gain = 0.3, delay = 0 }) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq), t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.1, gain = 0.2, filterFreq = 1800, delay = 0 }) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
}

export const sfx = {
  shoot() {
    noise({ dur: 0.07, gain: 0.35, filterFreq: 2600 });
    tone({ freq: 190, endFreq: 55, type: 'sawtooth', dur: 0.08, gain: 0.18 });
  },
  enemyShoot() {
    noise({ dur: 0.06, gain: 0.12, filterFreq: 1500 });
  },
  hit(head = false) {
    tone({ freq: head ? 1320 : 720, endFreq: head ? 990 : 520, type: 'triangle', dur: 0.07, gain: 0.25 });
    if (head) tone({ freq: 1760, endFreq: 1760, type: 'sine', dur: 0.09, gain: 0.15, delay: 0.04 });
  },
  hurt() {
    tone({ freq: 160, endFreq: 70, type: 'square', dur: 0.12, gain: 0.16 });
  },
  reload() {
    noise({ dur: 0.05, gain: 0.18, filterFreq: 3200 });
    noise({ dur: 0.05, gain: 0.18, filterFreq: 2400, delay: 0.45 });
  },
  gloo() {
    tone({ freq: 240, endFreq: 980, type: 'sine', dur: 0.28, gain: 0.22 });
    noise({ dur: 0.18, gain: 0.12, filterFreq: 4000 });
  },
  shatter() {
    noise({ dur: 0.3, gain: 0.3, filterFreq: 5200 });
    tone({ freq: 900, endFreq: 180, type: 'triangle', dur: 0.25, gain: 0.18 });
  },
  dash() {
    noise({ dur: 0.22, gain: 0.22, filterFreq: 1200 });
    tone({ freq: 320, endFreq: 90, type: 'sawtooth', dur: 0.2, gain: 0.15 });
  },
  slash() {
    noise({ dur: 0.14, gain: 0.26, filterFreq: 5500 });
    tone({ freq: 1400, endFreq: 260, type: 'sawtooth', dur: 0.12, gain: 0.12 });
  },
  burn() {
    noise({ dur: 0.35, gain: 0.2, filterFreq: 900 });
    tone({ freq: 180, endFreq: 420, type: 'sawtooth', dur: 0.3, gain: 0.1 });
  },
  charge(dur = 0.7) {
    tone({ freq: 180, endFreq: 960, type: 'sine', dur, gain: 0.22 });
    tone({ freq: 240, endFreq: 1280, type: 'triangle', dur, gain: 0.15 });
  },
  purple() {
    tone({ freq: 880, endFreq: 55, type: 'sawtooth', dur: 0.65, gain: 0.35 });
    noise({ dur: 0.5, gain: 0.35, filterFreq: 3000 });
  },
  blackFlash() {
    noise({ dur: 0.35, gain: 0.45, filterFreq: 6000 });
    tone({ freq: 90, endFreq: 32, type: 'square', dur: 0.45, gain: 0.35 });
    tone({ freq: 1200, endFreq: 200, type: 'sawtooth', dur: 0.22, gain: 0.2 });
  },
  bell() {
    tone({ freq: 523.25, endFreq: 520, type: 'sine', dur: 0.7, gain: 0.25 });
    tone({ freq: 783.99, endFreq: 780, type: 'sine', dur: 0.9, gain: 0.2, delay: 0.18 });
  },
  countdown() {
    tone({ freq: 660, endFreq: 660, type: 'sine', dur: 0.12, gain: 0.2 });
  },
  domain() {
    tone({ freq: 110, endFreq: 55, type: 'sawtooth', dur: 1.4, gain: 0.28 });
    tone({ freq: 220, endFreq: 440, type: 'sine', dur: 1.1, gain: 0.22 });
    noise({ dur: 0.9, gain: 0.15, filterFreq: 700 });
  },
  noEnergy() {
    tone({ freq: 180, endFreq: 140, type: 'square', dur: 0.09, gain: 0.12 });
  },
  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, endFreq: f, type: 'triangle', dur: 0.45, gain: 0.22, delay: i * 0.12 })
    );
  },
  defeat() {
    [392, 329.63, 261.63, 196].forEach((f, i) =>
      tone({ freq: f, endFreq: f * 0.95, type: 'sawtooth', dur: 0.4, gain: 0.14, delay: i * 0.15 })
    );
  },
};
