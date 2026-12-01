// WebAudio synth: every sound is generated, no audio files. A quiet
// looping bassline runs under play; the catch chime rises with the combo.

const BASSLINE = [55.0, 0, 55.0, 65.41, 49.0, 0, 58.27, 73.42];
const BASS_STEP_MS = 240;

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let step = 0;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, when = 0) {
    if (!ensure() || !ctx || !master) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function bassNote(freq) {
    if (!ctx || !musicGain) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.5, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(t0);
    osc.stop(t0 + 0.36);
  }

  const api = {
    ensure,
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master && ctx) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    // Catch chime: pentatonic ladder, higher rung as the combo grows.
    catchChime(combo) {
      const ladder = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const note = ladder[Math.min(combo, ladder.length - 1)];
      tone(note, 0.22, "sine", 0.28);
      tone(note * 2, 0.14, "sine", 0.1);
    },
    grazeTick() {
      tone(1567.98, 0.1, "sine", 0.16, 2093);
    },
    hitThud() {
      tone(160, 0.35, "sawtooth", 0.32, 45);
      tone(70, 0.3, "sine", 0.4, 38);
    },
    dashWhoosh() {
      tone(900, 0.22, "sine", 0.18, 180);
      tone(1400, 0.16, "triangle", 0.08, 300);
    },
    stormAlarm() {
      tone(440, 0.16, "square", 0.12);
      tone(440, 0.16, "square", 0.12, undefined, 0.22);
      tone(587.33, 0.2, "square", 0.12, undefined, 0.44);
    },
    shieldPickup() {
      tone(392, 0.18, "sine", 0.22);
      tone(523.25, 0.18, "sine", 0.22, undefined, 0.09);
      tone(783.99, 0.3, "sine", 0.22, undefined, 0.18);
    },
    waveClear() {
      tone(523.25, 0.14, "triangle", 0.2);
      tone(659.25, 0.14, "triangle", 0.2, undefined, 0.1);
      tone(880.0, 0.26, "triangle", 0.2, undefined, 0.2);
    },
    gameOver() {
      tone(392, 0.3, "triangle", 0.22, 370);
      tone(311.13, 0.3, "triangle", 0.22, 294, 0.28);
      tone(233.08, 0.7, "triangle", 0.24, 220, 0.56);
    },
    startMusic() {
      if (!ensure() || musicTimer) return;
      step = 0;
      musicTimer = window.setInterval(() => {
        const freq = BASSLINE[step % BASSLINE.length];
        if (freq > 0) bassNote(freq);
        step += 1;
      }, BASS_STEP_MS);
    },
    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };

  return api;
}
