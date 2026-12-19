// Synthesised engine, wind and chimes. No audio files, no network.
export function makeAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 420;
    engineOsc.connect(lowpass).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 700;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    wind.connect(band).connect(windGain).connect(ctx.destination);
    wind.start();
  }

  function update(plane) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + plane.throttle * 88 + plane.speed * 0.35, t, 0.08);
    engineGain.gain.setTargetAtTime(0.012 + plane.throttle * 0.05, t, 0.1);
    windGain.gain.setTargetAtTime(Math.min(0.09, plane.speed * 0.0011), t, 0.15);
  }

  function chime(kind) {
    if (!ctx || muted) return;
    const notes = kind === 'win' ? [523, 659, 784, 1046]
      : kind === 'crash' ? [196, 147, 98]
        : kind === 'drop' ? [392, 330] : [784, 1046];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const at = ctx.currentTime + i * 0.13;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.12, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.45);
    });
  }

  function toggleMute() {
    muted = !muted;
    if (muted && ctx) {
      engineGain.gain.value = 0;
      windGain.gain.value = 0;
    }
    return muted;
  }

  return { start, update, chime, toggleMute, isMuted: () => muted };
}
