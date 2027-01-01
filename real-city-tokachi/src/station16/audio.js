// Adapted with permission from Himeyama/nambu-simulator f55cace:
// app/sound.js (tap, burst), scripts/build_touch.py (compose, perform).
// All waveforms are synthesised locally. No recordings or external media.
const GateAudio16 = (() => {
  // Render the original two piezo pulses once, with the original MIDI bend,
  // envelope, overtones and normalisation. Skip MP3 encoding and decoding.
  function touchBuffer(ctx) {
    const rate = 48000, buffer = ctx.createBuffer(1, rate * .28, rate);
    const data = buffer.getChannelData(0);
    const exact = 69 + 12 * Math.log2(2974 / 440), note = Math.round(exact);
    const bend = Math.round((exact - note) / 2 * 8192) / 8192 * 2;
    const pitch = 440 * 2 ** ((note + bend - 69) / 12);
    let peak = 0;
    for (const start of [0, .12]) {
      const first = Math.round(start * rate);
      for (let i = 0; i < rate * .13; i++) {
        const t = i / rate, phase = 2 * Math.PI * pitch * t;
        const shape = Math.min(1, t / .003) * Math.exp(-Math.max(0, t - .1) / .004);
        const wave = Math.sin(phase) + .034 * Math.sin(2 * phase) + .085 * Math.sin(3 * phase);
        data[first + i] += wave * shape * (110 / 127);
        peak = Math.max(peak, Math.abs(data[first + i]));
      }
    }
    for (let i = 0; i < data.length; i++) data[i] *= .8 / peak;
    return buffer;
  }

  const volume = .32;
  let audio, muted = false;
  class GateSound {
    constructor(ctx) {
      this.ctx = ctx;
      this.bus = { gate: ctx.createGain() };
      this.bus.gate.gain.value = volume;
      this.bus.gate.connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.touch = touchBuffer(ctx);
    }

    burst(out, at, gain, length, type, frequency, q = 1) {
      const source = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const amp = this.ctx.createGain();
      source.buffer = this.noise;
      filter.type = type;
      filter.frequency.value = frequency;
      filter.Q.value = q;
      amp.gain.setValueAtTime(gain, at);
      amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
      source.connect(filter).connect(amp).connect(out);
      source.start(at, Math.random() * 2);
      source.stop(at + length);
    }

    tap(pass) {
      const at = this.ctx.currentTime + 0.01;
      if (pass) {
        const source = this.ctx.createBufferSource(), amp = this.ctx.createGain();
        source.buffer = this.touch;
        amp.gain.value = 0.3;
        source.connect(amp).connect(this.bus.gate);
        source.start(at);
        this.burst(this.bus.gate, at + 0.04, 0.12, 0.13, "bandpass", 620, 1.5);
        return;
      }
      for (const [wait, length, frequency] of [[0, 0.5, 392]]) for (const [times, loud] of [[1, 0.2], [2, 0.08], [3, 0.06]]) {
        const osc = this.ctx.createOscillator(), amp = this.ctx.createGain(), t = at + wait;
        osc.frequency.value = frequency * times;
        amp.gain.setValueAtTime(0, t);
        amp.gain.linearRampToValueAtTime(loud, t + 0.004);
        amp.gain.setValueAtTime(loud, t + length - 0.012);
        amp.gain.linearRampToValueAtTime(0, t + length);
        osc.connect(amp).connect(this.bus.gate);
        osc.start(t);
        osc.stop(t + length + 0.01);
      }
    }
  }

  // Only call on a user gesture. Sound is optional even in a silent browser.
  function unlock() {
    if (muted || !globalThis.AudioContext) return;
    try {
      if (!audio || audio.ctx.state === "closed") audio = new GateSound(new AudioContext());
      if (audio.ctx.state !== "running") audio.ctx.resume().catch(() => {});
    } catch { /* The visual gate must remain usable without an audio device. */ }
  }
  function play(pass) {
    if (!muted && audio?.ctx.state === "running") audio.tap(pass);
  }
  function setMuted(value) {
    muted = Boolean(value);
    if (!muted) unlock();
    if (audio && audio.ctx.state !== "closed") {
      audio.bus.gate.gain.setTargetAtTime(muted ? 0 : volume, audio.ctx.currentTime, .005);
    }
  }
  return { unlock, play, setMuted, get muted() { return muted; }, get output() { return audio?.bus.gate; } };
})();
