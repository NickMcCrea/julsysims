// Everything that moves by itself: weather, smoke, leaves, birds, butterflies, glints on the water, and the light.
// None of it matters to the game, so none of it is saved.
import { LOT, MAP } from './catalog.js';
import { cam, cw, ch, corner, toScreen, toFlat, viewToScreen } from './camera.js';
import { midStream, POND, spot } from './ground.js';
import * as Spr from './sprites.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hash = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, mod = (a, b) => ((a % b) + b) % b;
const inSight = (p, r = 40) => p[0] > -r && p[1] > -r && p[0] < cw + r && p[1] < ch + r;

/** How far something leans in the breeze at a moment: sideways per pixel of height. */
export function breeze(x, y, time, much = 1) { return calm ? 0 : (Math.sin(time * 1.3 + x * 0.55 + y * 0.35) * 0.6 + Math.sin(time * 2.9 + x * 1.7 - y) * 0.25 + 0.2) * 0.016 * much; }

// ---------- puffs, hops and shaken leaves: short-lived things that somebody caused ----------
const bits = [];
export function puff(x, y, snow) { if (!calm && bits.length < 90) bits.push({ k: 'puff', x: x + Math.random() * 0.2 - 0.1, y: y + Math.random() * 0.2 - 0.1, up: 0.04, t: 0, life: 0.6, c: snow ? '#ffffff' : '#e9d5ae' }); }
export function rustle(x, y, up, colours) { if (!calm) for (let i = 0; i < 4 && bits.length < 90; i++) bits.push({ k: 'leaf', x: x + Math.random() * 0.8 - 0.4, y: y + Math.random() * 0.8 - 0.4, up: up * (0.6 + Math.random() * 0.4), t: 0, life: 1.6, c: colours[i % colours.length], s: Math.random() * 6 }); }
/** A picture that jumps up and is gone: what she has just picked. */
export function hop(pic, x, y) { for (let i = 0; i < 3; i++) bits.push({ k: 'hop', pic, x, y, up: 0.1, t: -i * 0.09, life: 0.8, vx: (i - 1) * 0.5 }); }
export function drawBits(c, dt) {
  const Z = cam.zoom;
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } if (b.t < 0) continue; const q = b.t / b.life, p = toScreen(b.x, b.y, b.k === 'leaf' ? b.up * (1 - q) : b.up);
    if (b.k === 'puff') { c.globalAlpha = 0.55 * (1 - q); c.fillStyle = b.c; c.beginPath(); c.arc(p[0], p[1] - q * 14 * Z, (5 + q * 13) * Z, 0, 7); c.fill(); }
    else if (b.k === 'leaf') { c.globalAlpha = Math.min(1, 3 - 3 * q); leaf(c, p[0] + Math.sin(b.t * 5 + b.s) * 14 * Z, p[1], 7 * Z, b.t * 4 + b.s, b.c); }
    else { c.globalAlpha = Math.min(1, 3 - 3 * q); Spr.draw(c, b.pic, p[0] + b.vx * 90 * Z * q, p[1] - Math.sin(q * Math.PI * 0.8) * 130 * Z, Z * 0.7); }
  }
  c.globalAlpha = 1;
}
function leaf(c, x, y, r, a, colour) { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, Math.max(1.2, r), Math.max(0.6, r * 0.5 * Math.abs(Math.cos(a * 1.3)) + 0.5), a, 0, 7); c.fill(); }

// ---------- on the ground ----------
export function drawWater(c, time, rain, season) {
  const Z = cam.zoom; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1, 3 * Z);
  if (!calm) for (let i = 0; i < 46; i++) {
    const t = mod(hash(i) * (MAP.h + 16) + time * 0.55, MAP.h + 16) - 8, x = midStream(t) + (hash(i + 90) - 0.5) * 0.5; if (t > 16.7 && t < 19.4) continue; const a = toScreen(x, t), b = toScreen(x + (midStream(t + 0.22) - midStream(t)), t + 0.22); if (!inSight(a)) continue;
    c.globalAlpha = 0.5 * Math.max(0, Math.sin(time * 1.4 + i * 2)); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
  }
  const rings = 3 + Math.round(rain * 12) * (season !== 'winter'); c.lineWidth = Math.max(0.8, 2.2 * Z);
  if (!calm) for (let i = 0; i < rings; i++) {
    const q = mod(time * (i < 3 ? 0.35 : 1.1) + hash(i), 1), n = Math.floor(time * (i < 3 ? 0.35 : 1.1) + hash(i)) + i * 31, p = toScreen(POND[0] + (hash(n) - 0.5) * 1.9, POND[1] + (hash(n + 7) - 0.5) * 1.1), r = (i < 3 ? 34 : 15) * Z * q; if (!inSight(p)) continue;
    c.globalAlpha = 0.55 * (1 - q); c.beginPath(); c.ellipse(p[0], p[1], r + 1, r / 2 + 0.5, 0, 0, 7); c.stroke();
  }
  c.globalAlpha = 1;
}

// ---------- birds and butterflies ----------
const PERCH = [[13, 14.6], [3.3, 14.4], [18.6, 18.4], [24.5, 18.2], [15.4, 20.3], [31.2, 16.4], [9.4, 21.8], [27, 14.2]];
const birds = PERCH.map((p, i) => ({ home: p, x: p[0], y: p[1], up: 0, away: i % 2 ? 6 : 0, dir: i % 2 ? 1 : -1, i }));
/** near: who might startle them, as [x, y] map places. */
export function drawBirds(c, time, dt, near, awake) {
  for (const b of birds) {
    const close = near.some(n => Math.hypot(n[0] - b.home[0], n[1] - b.home[1]) < 2.1);
    if (b.away <= 0) { if (close || !awake) { b.away = 9 + hash(time) * 8; b.t = 0; b.dir = near.length && near[0][0] - near[0][1] > b.x - b.y ? -1 : 1; } }
    else { b.away -= dt; b.t = (b.t ?? 9) + dt; if (b.away <= 0 && (close || !awake)) b.away = 3; }
    let dx = 0, up = 0, f = Math.sin(time * 0.9 + b.i * 2) > 0.45 && Math.sin(time * 9) > 0 ? 1 : 0;
    if (b.away > 0) { const q = b.t < 1.8 ? b.t : b.away < 1.6 ? b.away : 9; if (q > 3 || calm) continue; dx = q * q * 1.5 * b.dir * (b.t < 1.8 ? 1 : -1); up = q * 2.1; f = Math.floor(time * 14 + b.i) % 2 ? 2 : 3; }
    const p = toScreen(b.home[0], b.home[1], up); p[0] += dx * 80 * cam.zoom; if (!inSight(p)) continue;
    if (!up) { c.fillStyle = 'rgba(41,31,77,.2)'; c.beginPath(); c.ellipse(p[0], p[1], 9 * cam.zoom, 4 * cam.zoom, 0, 0, 7); c.fill(); }
    Spr.draw(c, `robin${f}/${b.dir > 0 ? 1 : 0}`, ...p, cam.zoom * 1.25);
  }
}
const WINGS = ['#ffffff', '#ffd45e', '#ff9ec2', '#9fc6ff', '#ffb36b', '#ffffff', '#c8a6ff'], BLOOMS = [[5, 9], [2.5, 9.5], [8.6, 9.4], [22.5, 14.4], [18.5, 20.5], [31.5, 14.4], [9.5, 22.8]];
export function drawButterflies(c, time) {
  if (calm) return; BLOOMS.forEach(([x, y], i) => {
    const t = time * 0.5 + i * 9, p = toScreen(x + Math.sin(t) * 1.1 + Math.sin(t * 2.7) * 0.4, y + Math.cos(t * 0.8) * 1.1, 0.75 + Math.sin(t * 3.1) * 0.3), r = 9 * cam.zoom, w = Math.abs(Math.sin(time * 11 + i)) * 0.8 + 0.2; if (!inSight(p)) return;
    c.fillStyle = WINGS[i]; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(p[0] + s * r * 0.55 * w, p[1] - r * 0.2, r * 0.7 * w, r * 0.85, s * 0.4, 0, 7); c.fill(); } c.fillStyle = '#4a3f63'; c.fillRect(p[0] - r * 0.09, p[1] - r * 0.6, r * 0.18, r * 1.1);
  });
}

// ---------- in the air ----------
export function drawSmoke(c, at, time) {
  if (calm) return; const [x, y, up] = at; for (let i = 0; i < 6; i++) { const q = mod(time * 0.16 + i / 6, 1), p = viewToScreen(x, y, up + q * 1.7); if (!inSight(p, 80)) return; const r = (13 + q * 40) * cam.zoom; c.globalAlpha = 0.6 * Math.sin(Math.min(1, q * 4) * Math.PI / 2) * (1 - q); c.drawImage(spot('255,255,255'), p[0] + Math.sin(time * 0.7 + i * 2 + q * 3) * 13 * cam.zoom + q * 34 * cam.zoom - r, p[1] - r, r * 2, r * 2); } c.globalAlpha = 1;
}
/** Petals, leaves, rain or snow: placed in the world, so they stay put as the view moves, and wrapped so there are always some about. */
export function drawAir(c, time, season, rain, day) {
  if (calm) return; const z = cam.zoom, [ox, oy] = corner(), w = cw + 60, h = ch + 60, fall = (i, vx, vy) => [mod(hash(i) * w * 3 + time * vx - ox * z, w) - 30, mod(hash(i + 500) * h * 3 + time * vy - oy * z, h) - 30];
  if (rain > 0 && season === 'winter') { c.fillStyle = '#fff'; for (let i = 0; i < 110 * rain; i++) { const p = fall(i, 12 + 10 * hash(i + 3), 42 + 34 * hash(i + 1)), r = 1.4 + 2 * hash(i + 2); c.globalAlpha = 0.85; c.beginPath(); c.arc(p[0] + Math.sin(time + i) * 9, p[1], r, 0, 7); c.fill(); } }
  else if (rain > 0) {
    c.strokeStyle = 'rgba(225,240,255,.62)'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i < 120 * rain; i++) { const p = fall(i, -70, 720 + 200 * hash(i + 1)); c.moveTo(p[0], p[1]); c.lineTo(p[0] + 1.8, p[1] - 17); } c.stroke();
    c.lineWidth = 1; for (let i = 0; i < 26 * rain; i++) { const q = mod(time * 1.6 + hash(i), 1), n = Math.floor(time * 1.6 + hash(i)) * 13 + i, x = hash(n) * cw, y = hash(n + 9) * ch; c.globalAlpha = 0.6 * (1 - q); c.beginPath(); c.ellipse(x, y, 1 + q * 7, 0.5 + q * 3.5, 0, 0, 7); c.stroke(); }
  }
  else if (day && (season === 'autumn' || season === 'spring')) { const col = season === 'autumn' ? ['#ee8c42', '#f6b64f', '#d9623a'] : ['#ffc4d6', '#fff0f4', '#fbaec6']; for (let i = 0; i < (season === 'autumn' ? 16 : 11); i++) { const p = fall(i, 16, 26 + 10 * hash(i + 1)); c.globalAlpha = 0.9; leaf(c, p[0] + Math.sin(time * 1.3 + i) * 22, p[1], season === 'autumn' ? 5 : 3.6, time * (0.8 + hash(i)) + i, col[i % 3]); } }
  c.globalAlpha = 1;
}
export function drawClouds(c, time, much) {
  if (much <= 0.02) return; const s = spot('30,40,90'), n = MAP.w + 30; c.globalAlpha = 0.17 * much;
  for (let i = 0; i < 6; i++) { const [x, y] = [mod(hash(i) * n + (calm ? 0 : time * 0.35), n) - 15, hash(i + 20) * (MAP.h + 8) - 4], p = toScreen(x, y), r = (520 + 300 * hash(i + 40)) * cam.zoom; if (inSight(p, r)) c.drawImage(s, p[0] - r, p[1] - r / 2, r * 2, r); }
  c.globalAlpha = 1;
}
export function drawMist(c, time, much) {
  if (much <= 0.02) return; const s = spot('240,246,255'); c.globalAlpha = 0.5 * much;
  for (let i = 0; i < 9; i++) { const n = MAP.w + 16, p = toScreen(mod(hash(i + 60) * n + (calm ? 0 : time * 0.22), n) - 8, hash(i + 70) * (MAP.h + 4) - 2, 0.3), r = (430 + 260 * hash(i + 80)) * cam.zoom; if (inSight(p, r)) c.drawImage(s, p[0] - r, p[1] - r * 0.3, r * 2, r * 0.6); }
  c.globalAlpha = 1;
}

// ---------- light ----------
const SKY = [[0, 100, 110, 184], [5, 104, 114, 188], [6.4, 255, 206, 190], [8.4, 255, 252, 244], [10, 255, 255, 255], [16, 255, 255, 255], [18, 255, 228, 180], [19.3, 255, 186, 146], [20.6, 150, 134, 200], [22, 100, 110, 184], [24, 100, 110, 184]];
const between = (h, a, b) => Math.max(0, Math.min(1, (h - a) / (b - a)));
/** What the time and weather do to the light: colour, how dark it is, how long the shadows are and how strong. */
export function sky(h, rain) {
  const i = Math.max(1, SKY.findIndex(k => k[0] > h)), a = SKY[i - 1], b = SKY[i], t = (h - a[0]) / (b[0] - a[0]), rgb = [1, 2, 3].map(n => a[n] + (b[n] - a[n]) * t), grey = [0.8, 0.86, 0.94];
  const light = rgb.map((v, n) => v * (1 - rain * (1 - grey[n]))), up = between(h, 5.6, 7) * (1 - between(h, 19, 20.6));
  return { rgb: light.map(Math.round), dark: between(h, 18.3, 21) + 1 - between(h, 5, 7) > 0 ? Math.min(1, between(h, 18.3, 21) + (1 - between(h, 5, 7))) : 0, long: 1 + 1.15 * between(h, 15.5, 19.3) + 0.9 * (1 - between(h, 6, 9)) * between(h, 4, 5.5), shade: (0.35 + 0.65 * up) * (1 - rain * 0.55), sun: up * (1 - rain) };
}
const map = document.createElement('canvas'), mg = map.getContext('2d');
/** Colour the whole picture by the time of day, except where there's a lamp. lamps: [[x, y, radius, strength]] on the screen. */
export function drawLight(c, now, lamps) {
  if (now.rgb.every(v => v > 252)) return; const k = 5, w = Math.ceil(cw / k), h = Math.ceil(ch / k); if (map.width !== w || map.height !== h) { map.width = w; map.height = h; }
  mg.globalCompositeOperation = 'source-over'; mg.globalAlpha = 1; mg.fillStyle = `rgb(${now.rgb})`; mg.fillRect(0, 0, w, h);
  const seen = now.dark > 0.02 ? lamps.filter(l => inSight(l, l[2])) : []; mg.globalCompositeOperation = 'lighter';
  for (const [x, y, r, s] of seen) { mg.globalAlpha = Math.min(1, now.dark * s); mg.drawImage(spot('255,196,112'), (x - r) / k, (y - r * 0.8) / k, r * 2 / k, r * 1.6 / k); }
  c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(map, 0, 0, w * k, h * k);
  c.globalCompositeOperation = 'lighter'; for (const [x, y, r, s] of seen) { c.globalAlpha = 0.3 * now.dark * s; const q = r * 0.42; c.drawImage(spot('255,170,80'), x - q, y - q, q * 2, q * 2); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
export function drawFireflies(c, time, much) {
  if (much <= 0.02 || calm) return; const s = spot('214,255,120'); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) { const a = i < 12 ? [POND[0], POND[1], 3.4] : i < 22 ? [LOT.w / 2, 12, 6] : [24 + hash(i) * 10, 20.5, 3], t = time * 0.3 + i * 7, p = toScreen(a[0] + (hash(i + 5) - 0.5) * 2 * a[2] + Math.sin(t) * 0.8, a[1] + (hash(i + 6) - 0.5) * a[2] + Math.cos(t * 1.3) * 0.7, 0.4 + 0.3 * Math.sin(t * 2.1)); if (!inSight(p)) continue; const r = 15 * cam.zoom + 3; c.globalAlpha = much * Math.max(0, Math.sin(time * 1.5 + i * 1.9)); c.drawImage(s, p[0] - r, p[1] - r, r * 2, r * 2); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
