export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let unlocked = false;

  function init() {
    if (ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.3;
    master.connect(ctx.destination);
  }

  function unlock() {
    if (unlocked) return;
    init();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().then(() => {
        unlocked = true;
      });
    } else {
      unlocked = true;
    }
  }

  function setMuted(m) {
    muted = !!m;
    if (master && ctx) {
      master.gain.value = muted ? 0 : 0.3;
    }
  }

  function playTone(freq, type, startTime, duration, gainVal = 0.1, dest = master) {
    if (!ctx || muted || !unlocked) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(gainVal, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      
      osc.connect(gain);
      gain.connect(dest);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    } catch (e) {}
  }

  function step() {
    if (!ctx || muted || !unlocked) return;
    const now = ctx.currentTime;
    playTone(180 + Math.random() * 40, 'triangle', now, 0.05, 0.05);
  }

  function shard() {
    if (!ctx || muted || !unlocked) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, i) => {
      playTone(freq, 'sine', now + i * 0.08, 0.25, 0.08);
    });
  }

  function gate() {
    if (!ctx || muted || !unlocked) return;
    const now = ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25];
    notes.forEach((freq, i) => {
      playTone(freq, 'triangle', now + i * 0.12, 0.4, 0.1);
    });
  }

  function buzz(active) {
    if (!ctx || muted || !unlocked) return;
    // Warden buzz handled via persistent oscillator or quick impulses
    // For simplicity, play a harsh sawtooth pulse
    const now = ctx.currentTime;
    playTone(85, 'sawtooth', now, 0.15, 0.06);
    playTone(90, 'sawtooth', now + 0.05, 0.15, 0.06);
  }

  function win() {
    if (!ctx || muted || !unlocked) return;
    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, i) => {
      playTone(freq, 'sine', now + i * 0.15, 0.8, 0.1);
    });
    setTimeout(() => {
      if (!ctx) return;
      const n2 = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        playTone(freq, 'sine', n2 + i * 0.15, 0.8, 0.1);
      });
    }, 400);
  }

  function blip() {
    if (!ctx || muted || !unlocked) return;
    const now = ctx.currentTime;
    playTone(440, 'sine', now, 0.08, 0.08);
  }

  return {
    unlock,
    step,
    shard,
    gate,
    buzz,
    win,
    blip,
    setMuted,
    get muted() { return muted; }
  };
}
