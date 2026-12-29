// Sound, all made live like Bus Buddies: no files. Phones only allow it to start inside a tap: unlock() runs on every one.
let AC = null, out, music, noiseBuf, timer = null, step = 0, next = 0, on = true;
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function unlock() {
  if (!on) return;
  if (!AC) {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const lim = AC.createDynamicsCompressor(); lim.threshold.value = -12; lim.connect(AC.destination);
    out = AC.createGain(); out.gain.value = 0.5; out.connect(lim); music = AC.createGain(); music.gain.value = 0.26; music.connect(lim);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (AC.state !== 'running') AC.resume();
  if (!timer) { next = AC.currentTime + 0.3; timer = setInterval(tick, 120); }
}
export function setOn(v) { on = v; if (!v) { clearInterval(timer); timer = null; AC?.suspend(); } }
document.addEventListener('visibilitychange', () => { if (!AC || !on) return; document.hidden ? AC.suspend() : AC.resume(); });

function tone(to, type, n, t, dur, vol, slide = 0) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(hz(n), t);
  if (slide) o.frequency.exponentialRampToValueAtTime(hz(n + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(t, dur, vol, freq) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur);
}
let rain = null, chirp = 0;
/** The sounds of outdoors: rain, as hard as wet says, and a bird now and then in the daytime. Call as often as you like. */
export function outside(wet, day) {
  if (!on || AC?.state !== 'running') return; const t = AC.currentTime;
  if (!rain && wet > 0) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 1500; rain = AC.createGain(); rain.gain.value = 0; s.connect(f); f.connect(rain); rain.connect(out); s.start(); }
  rain?.gain.setTargetAtTime(wet * 0.13, t, 0.6);
  if (day && wet < 0.2 && t > chirp) { if (chirp) { const n = 93 + Math.floor(Math.random() * 7); for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) tone(out, 'sine', n + (i % 2) * 3, t + i * 0.13, 0.09, 0.035, 4); } chirp = t + 4 + Math.random() * 9; }
}
const S = {
  tap: t => tone(out, 'sine', 76, t, 0.09, 0.25, 5), put: t => { tone(out, 'triangle', 52, t, 0.16, 0.6, -7); hiss(t, 0.06, 0.25, 900); }, take: t => tone(out, 'triangle', 55, t, 0.14, 0.4, 9),
  no: t => { tone(out, 'triangle', 53, t, 0.12, 0.35); tone(out, 'triangle', 50, t + 0.1, 0.16, 0.35); }, coins: t => [83, 88].forEach((n, i) => tone(out, 'square', n, t + i * 0.07, 0.2, 0.09)),
  water: t => { for (let i = 0; i < 6; i++) hiss(t + i * 0.07, 0.12, 0.22, 1600 + i * 220); }, dig: t => { hiss(t, 0.14, 0.5, 420); hiss(t + 0.22, 0.14, 0.4, 380); },
  pick: t => [72, 76, 79, 84].forEach((n, i) => tone(out, 'triangle', n, t + i * 0.06, 0.22, 0.3)), happy: t => [79, 84].forEach((n, i) => tone(out, 'sine', n, t + i * 0.09, 0.2, 0.28)),
};
export function sfx(name) { if (on && AC?.state === 'running') S[name](AC.currentTime + 0.005); }

// A slow waltz that never quite repeats: four chords, a soft bass, and a tune picked from the chord as it goes.
const CHORDS = [[53, 60, 65, 69], [50, 57, 62, 65], [46, 58, 62, 65], [48, 58, 64, 67]], BEAT = 60 / 104;
let last = 77;
function tick() {
  if (AC?.state !== 'running') return; if (next < AC.currentTime) next = AC.currentTime + 0.05;
  while (next < AC.currentTime + 0.35) {
    const bar = Math.floor(step / 6), ch = CHORDS[bar % 4], k = step % 6;
    if (k === 0) tone(music, 'sine', ch[0] - 12, next, 1.1, 0.7);
    if (k === 2 || k === 4) for (const n of ch.slice(1)) tone(music, 'triangle', n, next, 0.5, 0.13);
    if (bar % 8 !== 7 && (k === 0 || Math.random() < 0.36)) { const c = ch.slice(1).flatMap(n => [n + 12, n + 24]).filter(n => n > 69 && n < 88 && n !== last).sort((a, b) => Math.abs(a - last) - Math.abs(b - last)); last = c[Math.floor(Math.random() * Math.min(3, c.length))]; tone(music, 'sine', last, next, 0.9, 0.34); tone(music, 'sine', last + 24, next, 0.18, 0.06); }
    step++; next += BEAT / 2;
  }
}
