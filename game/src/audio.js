// Starward Survey — sound, synthesized, no audio files.
// One file, one job: a handful of WebAudio bleeps (scan ping, discovery
// chime, warning, engine hum) so the game answers what you do.

export function makeAudio() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, gain, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopHum();
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.06, 'sine', 0.05);
    },
    scanTick() {
      tone(880, 0.08, 'sine', 0.06);
    },
    scanDone() {
      tone(523, 0.14, 'sine', 0.09);
      tone(784, 0.2, 'sine', 0.09, 0.1);
    },
    discovery() {
      tone(392, 0.16, 'triangle', 0.1);
      tone(523, 0.16, 'triangle', 0.1, 0.12);
      tone(659, 0.3, 'triangle', 0.1, 0.24);
    },
    warning() {
      tone(196, 0.22, 'sawtooth', 0.06);
      tone(147, 0.3, 'sawtooth', 0.06, 0.18);
    },
    startHum() {
      if (muted || hum) return;
      const ac = ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(48, ac.currentTime);
      amp.gain.setValueAtTime(0.0001, ac.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.018, ac.currentTime + 0.2);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start();
      hum = { osc, amp };
    },
    stopHum() {
      if (!hum) return;
      try {
        hum.amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
        hum.osc.stop(ctx.currentTime + 0.2);
      } catch {
        // The context may already be gone; silence is silence.
      }
      hum = null;
    },
  };
}
