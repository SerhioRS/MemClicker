export const audio = {
  ctx: null,
  enabled: true,
  paused: false,
  setPaused(paused) {
    this.paused = paused;
    if (paused) this.ctx?.suspend().catch(() => {});
    else if (this.enabled && this.ctx) this.init();
  },
  init() {
    if (this.paused || !this.enabled) return;
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch(e) { this.enabled = false; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{});
  },
  play(freq, dur, type, vol, slideTo) {
    if (!this.enabled || this.paused) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  },
  buy() { this.play(700, 0.09, 'triangle', 0.14, 1100); setTimeout(() => this.play(1100, 0.12, 'triangle', 0.12, 1500), 60); },
  error() { this.play(180, 0.12, 'sawtooth', 0.08, 90); },
  reward() { this.play(600, 0.1, 'sine', 0.15, 900); setTimeout(() => this.play(900, 0.1, 'sine', 0.15, 1200), 90); setTimeout(() => this.play(1200, 0.15, 'sine', 0.15, 1600), 180); },
  crit() { this.play(800, 0.12, 'sawtooth', 0.18, 2000); setTimeout(() => this.play(1500, 0.1, 'square', 0.14, 3000), 50); setTimeout(() => this.play(2400, 0.09, 'sine', 0.12, 3800), 100); },
  achievement() { this.play(600, 0.08, 'triangle', 0.18, 900); setTimeout(() => this.play(900, 0.08, 'triangle', 0.18, 1200), 80); setTimeout(() => this.play(1200, 0.1, 'triangle', 0.18, 1500), 160); setTimeout(() => this.play(1800, 0.15, 'sine', 0.16, 2200), 240); },
  bgReward() { this.play(700, 0.08, 'sine', 0.1, 1000); setTimeout(() => this.play(1000, 0.1, 'sine', 0.1, 1400), 70); },
};

function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

const CLICK_SOUND_FUNCS = {
  default() { audio.play(500 + Math.random()*300, 0.07, 'square', 0.06, 200); },
  coin() { audio.play(1400, 0.04, 'sine', 0.15); setTimeout(() => audio.play(2000, 0.06, 'sine', 0.1), 30); },
  bubble() { audio.play(600, 0.05, 'sine', 0.15, 1400); },
  pew() { audio.play(1800, 0.08, 'sawtooth', 0.1, 400); },
  airhorn() { audio.play(250, 0.12, 'sawtooth', 0.1, 220); audio.play(350, 0.12, 'sawtooth', 0.08, 300); audio.play(440, 0.12, 'sawtooth', 0.06, 400); },
  vineboom() { audio.play(90, 0.35, 'sine', 0.2, 40); audio.play(180, 0.25, 'triangle', 0.08, 80); },
  fart() { audio.play(140, 0.15, 'sawtooth', 0.15, 90); setTimeout(() => audio.play(120, 0.12, 'sawtooth', 0.12, 70), 100); },
  boing() { audio.play(180, 0.15, 'sine', 0.15, 700); setTimeout(() => audio.play(700, 0.1, 'sine', 0.12, 300), 80); },
  ding() { audio.play(1200, 0.12, 'sine', 0.15); audio.play(1600, 0.1, 'sine', 0.1); },
  bruh() { audio.play(120, 0.4, 'sine', 0.2, 60); },
};

let lastClickSoundTime = 0;
export function playClickSound(soundId) {
  const now = performance.now();
  if (now - lastClickSoundTime < 50) return;
  lastClickSoundTime = now;
  audio.play(85 + Math.random()*35, 0.05, 'sine', 0.05, 55);
  playSound(soundId);
}

export const musicPlayer = {
  playing: null, timer: null, activeOscs: [],
  play(track) {
    this.stop();
    audio.init();
    if (!audio.ctx) return;
    if (!audio.enabled || audio.paused) return;
    this.playing = track.id;
    this._loop(track);
  },
  _loop(track) {
    if (this.playing !== track.id) return;
    if (!audio.ctx || !audio.enabled || audio.paused) return;
    const now = audio.ctx.currentTime + 0.1;
    const beatDur = 60 / track.bpm;
    let loopEnd = 0;
    for (const note of track.notes) {
      const t = now + note.t * beatDur;
      this._playNote(note, t, beatDur);
      loopEnd = Math.max(loopEnd, (note.t + note.d) * beatDur);
    }
    const loopMs = Math.max(500, loopEnd * 1000 - 100);
    this.timer = setTimeout(() => this._loop(track), loopMs);
  },
  _playNote(note, time, beatDur) {
    if (!audio.enabled || !audio.ctx) return;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = note.type || 'sine';
    osc.frequency.value = midiToFreq(note.m);
    const vol = (note.v || 0.08) * 0.65;
    const dur = note.d * beatDur;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain); gain.connect(audio.ctx.destination);
    osc.start(time); osc.stop(time + dur + 0.05);
    this.activeOscs.push(osc);
    const self = this;
    osc.onended = function() {
      const i = self.activeOscs.indexOf(osc);
      if (i >= 0) self.activeOscs.splice(i, 1);
    };
  },
  stop() {
    this.playing = null;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    for (const osc of this.activeOscs) {
      try { osc.stop(); } catch(e) {}
      try { osc.disconnect(); } catch(e) {}
    }
    this.activeOscs = [];
  },
};

export function playSound(id) {
  const play = CLICK_SOUND_FUNCS[id] || CLICK_SOUND_FUNCS.default;
  play();
}
