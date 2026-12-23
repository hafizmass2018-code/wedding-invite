/* Lightweight Web Audio API sound effects for the Nikah invitation.
   Zero external audio files — instant response, works offline, respects mute toggle. */
(() => {
 const STORAGE_KEY = 'inviteSound';
 const button = document.getElementById('soundToggle');
 let ctx = null, master = null, noiseBuffer = null, scratchBuffer = null;
 let enabled = true;
 try { enabled = localStorage.getItem(STORAGE_KEY) !== 'off'; } catch {}
 let lastScratch = 0;

 function ensureContext() {
  if (!enabled) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) {
   try {
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.85 : 0;
    master.connect(ctx.destination);
    // Reusable soft white noise buffer (1.6s) for paper & seal textures.
    const rate = ctx.sampleRate;
    noiseBuffer = ctx.createBuffer(1, Math.floor(rate * 1.6), rate);
    const white = noiseBuffer.getChannelData(0);
    for (let i = 0; i < white.length; i++) white[i] = Math.random() * 2 - 1;
    // Slightly textured pink-ish buffer (0.35s) for realistic metallic foil scratch.
    scratchBuffer = ctx.createBuffer(1, Math.floor(rate * 0.35), rate);
    const foil = scratchBuffer.getChannelData(0);
    let b0 = 0, b1 = 0;
    for (let i = 0; i < foil.length; i++) {
     const w = Math.random() * 2 - 1;
     b0 = 0.72 * b0 + w * 0.28;
     b1 = 0.35 * b1 + w * 0.65;
     foil[i] = (b1 - b0 * 0.45) * 0.9;
    }
   } catch {
    ctx = null;
    return null;
   }
  }
  if (ctx.state === 'suspended') {
   ctx.resume().catch(() => {});
  }
  return ctx;
 }

 function tone(freq, startAt, dur, vol, type = 'sine', slideTo = null) {
  const ac = ensureContext();
  if (!ac || !master || document.hidden) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), startAt + dur);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(vol, startAt + Math.min(0.025, dur * 0.22));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(startAt);
  osc.stop(startAt + dur + 0.03);
 }

 function noise(startAt, dur, vol, freqStart, freqEnd, q = 1.4, buf = null, offset = 0) {
  const ac = ensureContext();
  if (!ac || !master || document.hidden) return;
  const src = ac.createBufferSource();
  src.buffer = buf || noiseBuffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(q, startAt);
  filter.frequency.setValueAtTime(freqStart, startAt);
  if (freqEnd && freqEnd !== freqStart) {
   filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), startAt + dur);
  }
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(vol, startAt + Math.min(0.03, dur * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  const safeOffset = Math.max(0, Math.min(offset, Math.max(0, src.buffer.duration - dur - 0.01)));
  src.start(startAt, safeOffset, dur + 0.02);
 }

 function updateLabel() {
  if (!button) return;
  const isTamil = typeof lang !== 'undefined' && lang === 1;
  button.setAttribute('aria-pressed', String(enabled));
  button.classList.toggle('muted', !enabled);
  const label = enabled
   ? (isTamil ? 'ஒலியை நிறுத்தவும்' : 'Mute sound')
   : (isTamil ? 'ஒலியை இயக்கவும்' : 'Unmute sound');
  button.setAttribute('aria-label', label);
  button.title = label;
 }

 const sound = {
  get enabled() { return enabled; },
  updateLabel,
  unlock() {
   if (enabled) ensureContext();
  },
  // Wax seal snap + paper unfold whoosh + warm golden harp chord.
  open(durationMs = 2300) {
   const ac = ensureContext();
   if (!ac || document.hidden) return;
   const t = ac.currentTime;
   const scale = Math.max(0.75, Math.min(1.15, durationMs / 2300));
   // 1. Wax seal crack / pop
   tone(260, t + 0.02, 0.085, 0.16, 'triangle', 92);
   noise(t + 0.015, 0.06, 0.11, 2200, 900, 2.2);
   // 2. Envelope flap opening & paper rustle
   noise(t + 0.18 * scale, 0.72 * scale, 0.075, 420, 1250, 1.1);
   noise(t + 0.56 * scale, 0.65 * scale, 0.045, 950, 520, 1.5, null, 0.45);
   // 3. Card sliding free from pocket
   noise(t + 0.92 * scale, 0.58 * scale, 0.06, 650, 1650, 1.3, null, 0.25);
   // 4. Warm golden harp shimmer (D major 9)
   const notes = [293.66, 369.99, 440, 554.37, 659.25, 880];
   notes.forEach((hz, i) => {
    const at = t + 1.12 * scale + i * 0.095 * scale;
    tone(hz, at, 1.15, 0.065 - i * 0.005, 'triangle');
    tone(hz * 2, at, 0.55, 0.014, 'sine');
   });
  },
  // Tactile foil scratch sound while rubbing the scratch card.
  scratch(speed = 12) {
   const now = performance.now();
   if (!enabled || document.hidden || now - lastScratch < 44) return;
   lastScratch = now;
   const ac = ensureContext();
   if (!ac) return;
   const t = ac.currentTime;
   const energy = Math.max(0.25, Math.min(1, speed / 34));
   const center = 2300 + Math.random() * 1450 + energy * 450;
   const offset = Math.random() * 0.24;
   noise(t, 0.065, 0.05 + energy * 0.075, center, center * (0.86 + Math.random() * 0.28), 1.9, scratchBuffer, offset);
  },
  // Sparkling reveal chime when scratch names/date is revealed.
  reveal() {
   const ac = ensureContext();
   if (!ac || document.hidden) return;
   const t = ac.currentTime;
   const notes = [440, 554.37, 659.25, 880, 987.77, 1318.5];
   notes.forEach((hz, i) => {
    const at = t + i * 0.055;
    tone(hz, at, 0.95, 0.06 - i * 0.004, 'sine');
    tone(hz * 2, at + 0.01, 0.4, 0.018, 'triangle');
   });
   noise(t, 0.35, 0.035, 3200, 6000, 2.4, scratchBuffer, 0.04);
  },
  // Warm, serene harmonic chord when saying Ameen.
  ameen() {
   const ac = ensureContext();
   if (!ac || document.hidden) return;
   const t = ac.currentTime;
   const chord = [293.66, 440, 587.33, 739.99];
   chord.forEach((hz, i) => {
    const at = t + i * 0.04;
    tone(hz, at, 1.85, i === 0 ? 0.075 : 0.048, 'sine');
    tone(hz * 1.5, at + 0.03, 1.1, 0.012, 'triangle');
   });
   tone(1174.66, t + 0.22, 1.3, 0.028, 'sine');
  },
  // Gentle parchment rustle when turning a poem verse.
  page() {
   const ac = ensureContext();
   if (!ac || document.hidden) return;
   const t = ac.currentTime;
   noise(t, 0.19, 0.065, 1100, 2600, 1.6, scratchBuffer, Math.random() * 0.1);
   tone(523.25, t + 0.04, 0.18, 0.022, 'sine', 587.33);
  },
  // Soft subtle tap for language, dua branch, countdown modal.
  tap() {
   const ac = ensureContext();
   if (!ac || document.hidden) return;
   const t = ac.currentTime;
   tone(680, t, 0.075, 0.035, 'sine', 540);
  },
  // Delicate double-chime when copying a dua.
  copy() {
   const ac = ensureContext();
   if (!ac || document.hidden) return;
   const t = ac.currentTime;
   tone(783.99, t, 0.16, 0.042, 'sine');
   tone(1046.5, t + 0.075, 0.28, 0.042, 'sine');
  },
  // Soft airy swoosh when replaying the envelope opening.
  replay() {
   const ac = ensureContext();
   if (!ac || document.hidden) return;
   const t = ac.currentTime;
   noise(t, 0.36, 0.055, 1400, 420, 1.3, null, 0.1);
   tone(440, t, 0.22, 0.022, 'sine', 330);
  },
  // Luxurious double-door heart opening sound (plays cleanly on Replay Intro).
  heartOpen() {
   if (!ctx || ctx.state !== 'running' || !enabled || document.hidden) return;
   const t = ctx.currentTime;
   noise(t, 0.85, 0.06, 520, 1380, 1.15);
   const notes = [293.66, 369.99, 440, 587.33, 659.25, 880];
   notes.forEach((hz, i) => {
    const at = t + 0.14 + i * 0.085;
    tone(hz, at, 1.35, 0.06 - i * 0.004, 'triangle');
    tone(hz * 2, at + 0.02, 0.65, 0.015, 'sine');
   });
  }
 };

 if (button) {
  button.addEventListener('click', () => {
   enabled = !enabled;
   try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch {}
   if (master && ctx) {
    master.gain.setTargetAtTime(enabled ? 0.85 : 0, ctx.currentTime, 0.03);
   }
   updateLabel();
   if (enabled) {
    ensureContext();
    sound.tap();
   }
  });
  updateLabel();
 }

 // Unlock audio cleanly on first gesture.
 const unlockOnce = () => {
  sound.unlock();
  removeEventListener('pointerdown', unlockOnce, true);
  removeEventListener('keydown', unlockOnce, true);
 };
 addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
 addEventListener('keydown', unlockOnce, { capture: true, passive: true });

 window.inviteSound = sound;
})();
