// Todo el sonido se sintetiza aquí (sin grabaciones): cajita musical navideña, redoble, platillo, puerta y destellos.
const A = { ctx: null, master: null, music: null, sfx: null, noise: null, muted: false, playing: false, next: 0, step: 0, timer: null };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export function initAudio() {
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
  const c = A.ctx = new Ctx();
  A.master = c.createGain(); A.master.gain.value = A.muted ? 0 : 0.9; A.master.connect(c.destination);
  A.music = c.createGain(); A.music.gain.value = 0.3;
  const dl = c.createDelay(); dl.delayTime.value = 0.3; const fb = c.createGain(); fb.gain.value = 0.3; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2800;
  A.music.connect(A.master); A.music.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(A.master);
  A.sfx = c.createGain(); A.sfx.gain.value = 0.9; A.sfx.connect(A.master);
  const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; A.noise = buf;
  document.addEventListener('visibilitychange', () => { if (A.ctx !== c) return; document.hidden ? c.suspend() : c.resume(); });
}
function env(g, t, peak, att, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + att + dec); }
function tone(f, t, dec, type, peak, dest, att = 0.005) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; env(g, t, peak, att, dec); o.connect(g); g.connect(dest); o.start(t); o.stop(t + att + dec + 0.05); }
function noise(t, dur, peak, ft, freq, q, dest, att = 0.002) { const c = A.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.noise; f.type = ft; f.frequency.value = freq; if (q) f.Q.value = q; env(g, t, peak, att, dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + att + dur + 0.05); return f; }
function bell(m, t, p = 0.15, dest = A.music) { const f = mtof(m); tone(f, t, 1.3, 'sine', p, dest); tone(f * 4, t, 0.3, 'sine', p * 0.18, dest); tone(f * 3, t, 0.5, 'triangle', p * 0.08, dest); }

// melodía original tipo cajita musical (Do mayor, 100 bpm, en octavos)
const CH = [[48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]], [48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]]];
const _ = null;
const MEL = [[76, _, 79, _, 84, _, 83, 81], [79, _, 76, _, 72, _, _, _], [77, _, 81, _, 84, _, 81, 77], [79, _, _, _, 74, _, 79, _], [76, 77, 79, _, 84, _, 79, _], [81, _, 79, _, 76, _, 72, _], [74, _, 77, _, 81, _, 79, 77], [76, _, 74, _, 72, _, _, _]];
const EIGHTH = 60 / 100 / 2;
function schedule(s, t) {
  const bar = Math.floor(s / 8) % 8, e = s % 8, [root, tri] = CH[bar];
  if (e === 0) { tone(mtof(root), t, 0.6, 'triangle', 0.2, A.music); tri.forEach(m => tone(mtof(m), t, EIGHTH * 7, 'sine', 0.025, A.music, 0.15)); }
  if (e === 4) tone(mtof(root + 7), t, 0.5, 'triangle', 0.14, A.music);
  noise(t, e % 2 ? 0.03 : 0.05, e % 2 ? 0.025 : 0.05, 'highpass', 7500, 0, A.music);
  const m = MEL[bar][e]; if (m) bell(m + 12, t, 0.11);
}
export function startMusic() { if (!A.ctx || A.playing) return; A.playing = true; A.next = A.ctx.currentTime + 0.1; A.step = 0;
  A.timer = setInterval(() => { while (A.next < A.ctx.currentTime + 0.2) { schedule(A.step, A.next); A.next += EIGHTH; A.step++; } }, 50); }
function duck(on) { if (A.ctx) A.music.gain.setTargetAtTime(on ? 0.06 : 0.3, A.ctx.currentTime, 0.12); }
export function setMuted(m) { A.muted = m; if (A.master) A.master.gain.setTargetAtTime(m ? 0 : 0.9, A.ctx.currentTime, 0.05); }
export const isMuted = () => A.muted;

export const SFX = {
  drumroll(dur) { if (!A.ctx) return; duck(true); const t0 = A.ctx.currentTime; let t = t0; while (t < t0 + dur) { const p = (t - t0) / dur; noise(t, 0.07, 0.07 + 0.3 * p, 'bandpass', 1900, 0.8, A.sfx); t += 0.075 - 0.05 * p; } },
  crash() { if (!A.ctx) return; const c = A.ctx, t = c.currentTime; noise(t, 1.6, 0.28, 'highpass', 4500, 0, A.sfx);
    const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25); env(g, t, 0.7, 0.003, 0.38); o.connect(g); g.connect(A.sfx); o.start(t); o.stop(t + 0.5);
    [84, 88, 91, 96].forEach((m, i) => bell(m, t + 0.04 + i * 0.06, 0.12, A.sfx)); setTimeout(() => duck(false), 600); },
  whoosh(dur = 0.9) { if (!A.ctx) return; const t = A.ctx.currentTime, f = noise(t, dur, 0.15, 'bandpass', 300, 1.4, A.sfx, dur * 0.45); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + dur); },
  door() { if (!A.ctx) return; const t = A.ctx.currentTime; for (let i = 0; i < 12; i++) noise(t + i * 0.05 + Math.random() * 0.02, 0.09, 0.06, 'highpass', 6500, 0, A.sfx); [79, 84, 88].forEach((m, i) => bell(m, t + 0.1 + i * 0.1, 0.12, A.sfx)); },
  chime() { if (!A.ctx) return; const t = A.ctx.currentTime; [84, 88, 91, 96].forEach((m, i) => bell(m, t + i * 0.07, 0.1, A.sfx)); },
  twinkle() { if (!A.ctx) return; const t = A.ctx.currentTime; bell(96 + Math.floor(Math.random() * 3) * 2, t, 0.05, A.sfx); },
  fanfare() { if (!A.ctx) return; const t = A.ctx.currentTime; [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => bell(m, t + i * 0.08, 0.14, A.sfx)); setTimeout(() => SFX.crash(), 560); },
};

// Al salir de la experiencia: callar todo y soltar el contexto de audio.
export function apagarAudio() {
  A.playing = false; clearInterval(A.timer);
  try { A.ctx && A.ctx.close(); } catch (e) {}
  A.ctx = null; A.master = A.music = A.sfx = null;
}
