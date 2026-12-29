// The outsides of the houses: front walls and a roof, which lift away when she goes in. Her own can be any shape, since
// she builds it, so it is cut into rectangles with a roof each.
import { LOT, MAP } from './catalog.js';
import { V, HOUSES } from './village.js';
import { sides, indoors } from './world.js';
import { cam, dpr, toView, viewToScreen, viewToFlat } from './camera.js';
import * as Spr from './sprites.js';

const HIGH = 1.55, SLOPE = 0.74, OVER = 0.2, WALL = { home: '#fff1d6', blue: '#a9cfe6', shop: '#f6c9a0', log: '#dba566', plum: '#cdb7ea' };
const key = (x, y) => x + ',' + y, AROUND = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const edgeTo = (x, y, dx, dy) => dx ? `${dx > 0 ? x + 1 : x},${y},w` : `${x},${dy > 0 ? y + 1 : y},n`;

function boxes(tiles) {
  const left = new Set(tiles), out = [], at = [...tiles].map(k => k.split(',').map(Number));
  while (left.size) {
    let best = null;
    for (const [x, y] of at) { if (!left.has(key(x, y))) continue; let wide = 99; for (let h = 0; left.has(key(x, y + h)); h++) { let w = 0; while (w < wide && left.has(key(x + w, y + h))) w++; wide = w; const size = wide * (h + 1); if (!best || size > best[0]) best = [size, [x, y, x + wide - 1, y + h]]; } }
    const r = best[1]; out.push(r); for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) left.delete(key(x, y));
  }
  return out;
}
function describe(id, style, roof, tiles, edges) {
  const doors = []; for (const k of tiles) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of AROUND) if (!tiles.has(key(x + dx, y + dy)) && edges[edgeTo(x, y, dx, dy)] === 'door') doors.push({ inside: [x, y], outside: [x + dx, y + dy], at: [x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5] }); }
  return { id, style, roof, tiles, edges, rects: boxes(tiles), door: doors[0] ?? null };
}
const VILLAGE = HOUSES.map(h => { const t = new Set(); for (let y = h.rect[1]; y <= h.rect[3]; y++) for (let x = h.rect[0]; x <= h.rect[2]; x++) t.add(key(x, y)); return describe(h.id, h.style, h.roof, t, V.edges); });

/** Rooms of hers with walls all the way round: anything open to the garden has no roof. */
function mine(s) {
  const out = new Set(), q = [[-1, -1]]; out.add('-1,-1');
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of AROUND) { const a = x + dx, b = y + dy, k = key(a, b); if (out.has(k) || a < -1 || b < -1 || a > LOT.w || b > LOT.h || s.edges[edgeTo(x, y, dx, dy)]) continue; out.add(k); q.push([a, b]); } }
  const left = new Set(Object.keys(s.floors).filter(k => !out.has(k) && indoors(s, ...k.split(',').map(Number)))), all = [];
  while (left.size) { const tiles = new Set(), q = [[...left][0]]; left.delete(q[0]); while (q.length) { const k = q.pop(), [x, y] = k.split(',').map(Number); tiles.add(k); for (const [dx, dy] of AROUND) { const n = key(x + dx, y + dy); if (left.delete(n)) q.push(n); } } all.push(describe('home' + all.length, 'home', '#d9767d', tiles, s.edges)); }
  return all;
}
let cache = { sig: -1, list: VILLAGE };
export function houses(s, changes) { if (cache.sig !== changes || cache.s !== s) cache = { sig: changes, s, list: [...VILLAGE, ...mine(s)] }; return cache.list; }

// ---------- how far each is lifted: 0 shut, 1 open ----------
const lifts = new Map();
export const liftOf = h => lifts.get(h.id) ?? 0;
/** open: should this one be? Returns true if one has just begun to open or finished closing, so what is on show has changed. */
export function lift(list, open, dt) {
  let news = false;
  for (const h of list) { const was = liftOf(h), to = open(h) ? 1 : 0, now = was < to ? Math.min(1, was + dt * 3.2) : Math.max(0, was - dt * 3.2); if ((was === 0) !== (now === 0)) news = true; lifts.set(h.id, now); }
  return news;
}
/** Every tile that is hidden under a roof just now. */
export function hidden(list) { const out = new Set(); for (const h of list) if (!liftOf(h)) for (const t of h.tiles) out.add(t); return out; }
/** Does an edge belong to a house that is shut? */
export const edgeOf = (e, shut) => sides(e).some(t => shut.has(key(...t)));

// ---------- the pictures ----------
const tiles = {};
function roofTiles(g, colour) {
  if (!tiles[colour]) { const im = Spr.pictures.roof, c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.7; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.3; x.fillRect(0, 0, c.width, c.height); tiles[colour] = c; }
  return g.createPattern(tiles[colour], 'repeat');
}
function measure(r) {
  const a = toView(r[0], r[1]), b = toView(r[2] + 1, r[3] + 1), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]), long = x1 - x0 >= y1 - y0, half = (long ? y1 - y0 : x1 - x0) / 2;
  return { x0, x1, y0, y1, long, half, eave: HIGH - OVER * SLOPE, ridge: HIGH + half * SLOPE };
}
/** The outline as seen: the walls and roof together, as points for `to` to place. */
function outline(m, to) {
  const { x0, x1, y0, y1, long, eave, ridge } = m, o = OVER, my = (y0 + y1) / 2, mx = (x0 + x1) / 2;
  return long ? [to(x0, y1, 0), to(x1, y1, 0), to(x1, y0, 0), to(x1 + o, y0 - o, eave), to(x1 + o, my, ridge), to(x0 - o, my, ridge), to(x0 - o, y1 + o, eave)]
    : [to(x0, y1, 0), to(x1, y1, 0), to(x1, y0, 0), to(x1 + o, y0 - o, eave), to(mx, y0 - o, ridge), to(mx, y1 + o, ridge), to(x0 - o, y1 + o, eave)];
}
const pics = new Map();
/** The roof as gables that run into one another: one for each big rectangle that fits in the house, in map tiles, leaving out any that would be buried in the rest. */
function gables(tiles) {
  const at = [...tiles].map(k => k.split(',').map(Number)), has = (x, y) => tiles.has(key(x, y)), all = [];
  for (const [x, y] of at) for (let x1 = x, deep = 99; has(x1, y); x1++) {
    let d = 0; while (d < deep && has(x1, y + d)) d++; deep = d; const r = [x, y, x1, y + deep - 1], row = j => { for (let i = r[0]; i <= r[2]; i++) if (!has(i, j)) return false; return true; }, col = i => { for (let j = r[1]; j <= r[3]; j++) if (!has(i, j)) return false; return true; };
    if (!row(r[1] - 1) && !row(r[3] + 1) && !col(r[0] - 1) && !col(r[2] + 1)) all.push(r);
  }
  const size = r => (r[2] - r[0] + 1) * (r[3] - r[1] + 1), tall = (r, x, y) => { const w = r[2] - r[0] + 1, d = r[3] - r[1] + 1; return x < r[0] || y < r[1] || x > r[2] + 1 || y > r[3] + 1 ? 0 : w >= d ? d / 2 - Math.abs(y - r[1] - d / 2) : w / 2 - Math.abs(x - r[0] - w / 2); }, kept = [];
  for (const r of all.sort((p, q) => size(q) - size(p))) if (at.some(([x, y]) => [0.25, 0.5, 0.75].some(i => [0.25, 0.5, 0.75].some(j => tall(r, x + i, y + j) > 0.05 + Math.max(0, ...kept.map(q => tall(q, x + i, y + j))))))) kept.push(r);
  return kept;
}
const TRIM = { home: '#fffaf0', blue: '#ffffff', shop: '#35a79c', log: '#fff3dc', plum: '#ffffff' }, FINE = 0.5;
/** Work out which bit of which roof shows at every point, for the whole house: they are all in one another's way. */
function survey(h) {
  const P = viewToFlat, o = OVER, faces = [], owner = new Map(); h.rects.forEach((r, i) => { for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) owner.set(key(x, y), i); });
  const vols = gables(h.tiles).map(measure);
  vols.forEach((m, n) => {
    const { x0, x1, y0, y1, long, half, ridge } = m, my = (y0 + y1) / 2, mx = (x0 + x1) / 2;
    faces.push(long ? { n, roof: true, m, p: [x0 - o, my, ridge], u: [1, 0, 0], v: [0, 1, -SLOPE], s: [0, x1 - x0 + 2 * o], t: [0, half + o] } : { n, roof: true, m, p: [mx, y0 - o, ridge], u: [0, 1, 0], v: [1, 0, -SLOPE], s: [0, y1 - y0 + 2 * o], t: [0, half + o] });
    faces.push(long ? { n, m, p: [x1, my, HIGH], u: [0, 1, 0], v: [0, 0, 1], s: [-half, half], t: [-0.03, half * SLOPE], end: true } : { n, m, p: [mx, y1, HIGH], u: [1, 0, 0], v: [0, 0, 1], s: [-half, half], t: [-0.03, half * SLOPE], end: true });
  });
  const spot3 = (f, s, t) => [0, 1, 2].map(i => f.p[i] + f.u[i] * s + f.v[i] * t);
  for (const f of faces) f.shape = (f.end ? [[f.s[0], f.t[0]], [f.s[1], f.t[0]], [0, f.t[1]]] : [[0, f.t[1]], [f.s[1], f.t[1]], [f.s[1], 0], [0, 0]]).map(q => P(...spot3(f, ...q)));
  const pts = faces.flatMap(f => f.shape), left = Math.min(...pts.map(p => p[0])) - 24, top = Math.min(...pts.map(p => p[1])) - 24, w = Math.ceil((Math.max(...pts.map(p => p[0])) + 24 - left) * FINE), t = Math.ceil((Math.max(...pts.map(p => p[1])) + 24 - top) * FINE);
  const near = new Float32Array(w * t).fill(-1e9), which = new Uint8Array(w * t), whose = new Uint8Array(w * t);
  const home = (vx, vy) => { let best = 0, far = 1e9; const [x, y] = back(Math.floor(vx), Math.floor(vy)), got = owner.get(key(x, y)); if (got !== undefined) return got; h.rects.forEach((r, i) => { const m = measure(r), d = Math.hypot(Math.max(m.x0 - vx, 0, vx - m.x1), Math.max(m.y0 - vy, 0, vy - m.y1)); if (d < far) { far = d; best = i; } }); return best; };
  faces.forEach((f, n) => {
    const O = P(...f.p), U = P(...spot3(f, 1, 0)), V = P(...spot3(f, 0, 1)), a = U[0] - O[0], b = U[1] - O[1], c = V[0] - O[0], d = V[1] - O[1], det = a * d - b * c, xs = f.shape.map(p => (p[0] - left) * FINE), ys = f.shape.map(p => (p[1] - top) * FINE);
    for (let j = Math.max(0, Math.floor(Math.min(...ys))); j <= Math.min(t - 1, Math.ceil(Math.max(...ys))); j++) for (let i = Math.max(0, Math.floor(Math.min(...xs))); i <= Math.min(w - 1, Math.ceil(Math.max(...xs))); i++) {
      const X = (i + 0.5) / FINE + left - O[0], Y = (j + 0.5) / FINE + top - O[1], s = (d * X - c * Y) / det, r = (a * Y - b * X) / det; if (s < f.s[0] || s > f.s[1] || r < f.t[0] || r > (f.end ? (f.m.half - Math.abs(s)) * SLOPE : f.t[1])) continue;
      const vx = f.p[0] + f.u[0] * s + f.v[0] * r, vy = f.p[1] + f.u[1] * s + f.v[1] * r, k = j * w + i;
      if (f.roof && (vx > f.m.x1 || vx < f.m.x0 || vy > f.m.y1 || vy < f.m.y0) && h.tiles.has(key(...back(Math.floor(vx), Math.floor(vy)))) && high(vols, vx, vy) > f.m.half - r - 0.05) continue;      // it hangs over the outside, or over a lower roof
      if (vx + vy <= near[k] + 0.002) continue; near[k] = vx + vy; which[k] = n + 1; whose[k] = home(vx, vy) + 1;
    }
  });
  // the patch each face shows in, over each rectangle, so that no more is painted than has to be
  const spots = new Map(); for (let y = 0; y < t; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (!which[k]) continue; const id = (which[k] - 1) * 64 + whose[k] - 1, q = spots.get(id); if (!q) spots.set(id, [x, y, x, y]); else { if (x < q[0]) q[0] = x; if (x > q[2]) q[2] = x; q[3] = y; } }
  return { faces, vols, left, top, w, t, near, which, whose, home, spots };
}
/** How high the roof is at a point, in tiles from its edge. */
const high = (vols, x, y) => Math.max(...vols.map(v => x < v.x0 || x > v.x1 || y < v.y0 || y > v.y1 ? 0 : v.half - Math.abs(v.long ? y - (v.y0 + v.y1) / 2 : x - (v.x0 + v.x1) / 2)));
const surveys = new Map();
/** One rectangle of a house on its own canvas, with the part of the roof that is over it. Kept until something about the house changes. */
function picture(h, i, season) {
  const level = Math.min(1.6, Math.max(0.6, cam.zoom * dpr)) > 1 ? 1.5 : 1, id = h.id + ':' + i, snow = season === 'winter', shape = [cam.rot, JSON.stringify([...h.tiles].map(k => k + AROUND.map(([dx, dy]) => (h.edges[edgeTo(...k.split(',').map(Number), dx, dy)] ?? '-')[0]).join('')))].join('|'), sig = [level, season, shape].join('|');
  const old = pics.get(id); if (old?.sig === sig) return old;
  if (surveys.get(h.id)?.shape !== shape) surveys.set(h.id, { shape, ...survey(h) }); const S = surveys.get(h.id);
  const m = measure(h.rects[i]), { x0, x1, y0, y1 } = m, edge = outline(m, viewToFlat), trim = TRIM[h.style];
  // how much of the roof is over this rectangle
  let a = S.w, b = S.t, c = -1; for (const [id, q] of S.spots) if (id % 64 === i) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[2]); }
  const left = Math.min(...edge.map(p => p[0]), S.left + a / FINE) - 40, top = Math.min(...edge.map(p => p[1]), S.top + b / FINE) - 110, wide = Math.max(...edge.map(p => p[0]), S.left + c / FINE) + 40 - left, tall = Math.max(...edge.map(p => p[1])) + 40 - top;
  const sheet = cv => { cv.width = Math.ceil(wide * level); cv.height = Math.ceil(tall * level); const g = cv.getContext('2d'); g.setTransform(level, 0, 0, level, -left * level, -top * level); g.imageSmoothingQuality = 'high'; g.lineJoin = g.lineCap = 'round'; return g; }, make = () => document.createElement('canvas');
  const cv = old?.cv ?? make(), g = sheet(cv), P = viewToFlat, trace = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); };
  // the two sides that face us
  const glows = [], put = (n, x, y) => Spr.draw(g, n, ...P(x, y), 1), inside = (vx, vy) => { const [x, y] = back(vx, vy); return h.tiles.has(key(x, y)); };
  const side = (vx, vy, dx, dy) => {
    const [x, y] = back(vx, vy), [nx, ny] = back(vx + dx, vy + dy); if (h.tiles.has(key(nx, ny))) return; const type = h.edges[edgeTo(x, y, nx - x, ny - y)], n = Math.abs(Math.sin(x * 9.7 + y * 4.3)) < 0.45 ? 'wall2' : 'wall', cx = vx + 0.5 + dx * 0.5, cy = vy + 0.5 + dy * 0.5, f = dx ? 1 : 0;
    put(`${h.style}_${type === 'door' || type === 'window' ? type : n}/${f}`, cx, cy); if (type === 'window') glows.push([...P(cx, cy), `${h.style === 'shop' ? 'glow_big' : 'glow'}/${f}`]);
  };
  const post = (x, y) => { if ([inside(x - 1, y - 1), inside(x, y - 1), inside(x - 1, y), inside(x, y)].filter(Boolean).length === 1) put(h.style + '_corner', x, y); };
  post(x1, y0); for (let y = y0; y < y1; y++) side(x1 - 1, y, 1, 0); post(x0, y1); for (let x = x0; x < x1; x++) side(x, y1 - 1, 0, 1); post(x1, y1);
  // each face of the roof, painted whole and then cut to what shows
  const over = make(), G = sheet(over), one = make(), stencil = make();
  S.faces.forEach((f, n) => {
    const spot = S.spots.get(n * 64 + i); if (!spot) return; const { long, half } = f.m, ax = spot[0] - 2, by = spot[1] - 2, sw = spot[2] - ax + 3, sh = spot[3] - by + 3, bits = new ImageData(sw, sh);
    const mine = (x, y) => x >= 0 && y >= 0 && x < S.w && y < S.t && S.which[y * S.w + x] === n + 1 && S.whose[y * S.w + x] === i + 1;
    // a hair bigger than it is, so no daylight shows between one and the next
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const u = x + ax, v = y + by; if (mine(u, v) || mine(u - 1, v) || mine(u + 1, v) || mine(u, v - 1) || mine(u, v + 1)) { bits.data[(y * sw + x) * 4 + 3] = 255; } }
    stencil.width = sw; stencil.height = sh; stencil.getContext('2d').putImageData(bits, 0, 0);
    // painted on a canvas just big enough, that lines up with the big one
    const px = Math.floor((S.left + ax / FINE - left) * level), py = Math.floor((S.top + by / FINE - top) * level), ox = left * level + px, oy = top * level + py; one.width = Math.ceil(sw / FINE * level) + 2; one.height = Math.ceil(sh / FINE * level) + 2;
    const q = one.getContext('2d'); q.setTransform(level, 0, 0, level, -ox, -oy); q.lineJoin = q.lineCap = 'round'; const fill = colour => { trace(q, f.shape); q.closePath(); q.fillStyle = colour; q.fill(); }, at = (s, t) => P(...[0, 1, 2].map(k => f.p[k] + f.u[k] * s + f.v[k] * t)), line = (pts, colour, w) => { trace(q, pts); q.strokeStyle = colour; q.lineWidth = w; q.stroke(); };
    if (f.end) {
      fill(WALL[h.style]); fill(long ? 'rgba(60,70,140,.09)' : 'rgba(70,60,110,.05)');
      if (h.style === 'blue' || h.style === 'log') for (let z = 0.1; z < half * SLOPE; z += 0.133) line([at(-half, z), at(half, z)], h.style === 'log' ? 'rgba(110,60,30,.3)' : 'rgba(60,90,130,.22)', 2);
      if (half > 1.2) { const r = Array.from({ length: 20 }, (_, k) => at(Math.cos(k * Math.PI / 10) * 0.24, half * SLOPE * 0.4 + Math.sin(k * Math.PI / 10) * 0.24)); trace(q, r); q.closePath(); q.fillStyle = '#8fc4dc'; q.fill(); q.strokeStyle = trim; q.lineWidth = 6; q.stroke(); line([r[0], r[10]], trim, 3); line([r[5], r[15]], trim, 3); }
    } else {
      const [A, , C, D] = f.shape, len = f.s[1], down = (half + OVER) * Math.hypot(1, SLOPE), L = len * 256, Q = down * 256;
      q.transform((C[0] - D[0]) / L, (C[1] - D[1]) / L, (A[0] - D[0]) / Q, (A[1] - D[1]) / Q, D[0], D[1]); q.fillStyle = roofTiles(q, h.roof); q.fillRect(0, 0, L, Q);
      if (snow) { q.fillStyle = '#eef4fd'; q.beginPath(); q.moveTo(-6, -6); q.lineTo(L + 6, -6); q.lineTo(L + 6, down * 230); for (let x = L + 6, n = 0; x > -6; n++) { const to = Math.max(-6, x - 70 - 34 * Math.sin(n * 2.3)); q.quadraticCurveTo((x + to) / 2, down * 230 + 34, to, down * 230); x = to; } q.closePath(); q.fill(); }
      const shade = q.createLinearGradient(0, 0, 0, Q); shade.addColorStop(0, 'rgba(255,240,200,.2)'); shade.addColorStop(0.5, 'rgba(255,240,200,0)'); shade.addColorStop(1, 'rgba(60,30,80,.2)'); q.fillStyle = shade; q.fillRect(0, 0, L, Q); if (!long) { q.fillStyle = 'rgba(60,40,100,.13)'; q.fillRect(0, 0, L, Q); }
      q.setTransform(level, 0, 0, level, -ox, -oy);
    }
    q.globalCompositeOperation = 'destination-in'; q.drawImage(stencil, S.left + ax / FINE, S.top + by / FINE, sw / FINE, sh / FINE); q.globalCompositeOperation = 'source-over'; G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(one, px, py); G.restore();
  });
  // boards along the gables and eaves, and tiles along the ridges, wherever they aren't inside another roof
  // A ridge has to be higher than the roof on both sides of it; boards belong on the outside, or above a lower roof.
  const real = (x, y, z, across) => !inside(Math.floor(x), Math.floor(y)) || (across ? [1, -1].every(k => high(S.vols, x, y) > high(S.vols, x + across[0] * k, y + across[1] * k) + 0.05) : high(S.vols, x, y) < (z - HIGH) / SLOPE - 0.05);
  const strokes = (across, from, to, ...looks) => {
    const n = Math.ceil(Math.hypot(from[0] - to[0], from[1] - to[1]) * 14), runs = []; let run = null;
    for (let k = 0; k <= n; k++) { const p = from.map((v, j) => v + (to[j] - v) * k / n), [X, Y] = P(...p), u = Math.floor((X - S.left) * FINE), v = Math.floor((Y - S.top) * FINE); let front = -1e9; for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) front = Math.max(front, S.near[(v + j) * S.w + u + l] ?? -1e9); const seen = p[0] + p[1] > front - 0.16 && S.home(p[0], p[1]) === i && real(...p, across); if (seen) { if (!run) runs.push(run = []); run.push([X, Y]); } else run = null; }
    for (const [colour, w] of looks) for (const r of runs) if (r.length > 1) { trace(G, r); G.strokeStyle = colour; G.lineWidth = w; G.stroke(); }
  };
  for (const v of S.vols) {
    const { x0, x1, y0, y1, long, eave, ridge } = v, o = OVER, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, top3 = long ? [x1 + o, my, ridge] : [mx, y1 + o, ridge], rake = [['rgba(60,40,80,.35)', 15], [trim, 10]];
    strokes(null, long ? [x1 + o, y0 - o, eave] : [x0 - o, y1 + o, eave], top3, ...rake); strokes(null, top3, [x1 + o, y1 + o, eave], ...rake);
    strokes(null, long ? [x0 - o, y1 + o, eave] : [x1 + o, y0 - o, eave], [x1 + o, y1 + o, eave], [snow ? '#e3ecf9' : 'rgba(80,40,60,.4)', 5]);
    strokes(long ? [0, 0.2] : [0.2, 0], long ? [x0 - o, my, ridge] : [mx, y0 - o, ridge], top3, [snow ? '#ffffff' : h.roof, 13], [snow ? '#ffffff' : 'rgba(255,245,220,.35)', 6]);
  }
  const big = S.vols[0], len = (big.long ? big.x1 - big.x0 : big.y1 - big.y0), along = 0.2 * len, ch = big.long ? [big.x0 + along, (big.y0 + big.y1) / 2] : [(big.x0 + big.x1) / 2, big.y0 + along], chimney = S.home(...ch) === i; if (chimney) Spr.draw(G, 'chimney', ...P(...ch, big.ridge - 0.24), 1);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = 'rgba(50,30,60,.35)'; g.shadowOffsetY = 7 * level; g.globalCompositeOperation = 'source-over'; g.drawImage(over, 0, 0); g.restore();
  // the light in the windows, on a sheet of its own, cut off where the eaves hang over them
  const glow = old?.glow ?? make(), q = sheet(glow); for (const [x, y, n] of glows) Spr.draw(q, n, x, y, 1); q.globalCompositeOperation = 'destination-out'; q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(over, 0, 0);
  const out = { sig, cv, glow, left, top, level, m, smoke: chimney ? [...ch, big.ridge + 0.72] : null }; pics.set(id, out); return out;
}
/** View tile to map tile. */
function back(vx, vy) { const c = cam.rot, { w: W, h: H } = MAP; return c === 0 ? [vx, vy] : c === 1 ? [W - 1 - vy, vx] : c === 2 ? [W - 1 - vx, H - 1 - vy] : [vy, H - 1 - vx]; }

/** Boxes for the depth list, one for each rectangle of a house that is shut. */
export function standIns(list) { return list.filter(h => !liftOf(h)).flatMap(h => h.rects.map((r, part) => { const m = measure(r); return { x: (m.x0 + m.x1) / 2, y: (m.y0 + m.y1) / 2, x0: m.x0, x1: m.x1, y0: m.y0, y1: m.y1, house: h, part, pic: '' }; })); }
/** Draw one rectangle of a house. lit: how brightly its windows glow. */
export function drawHouse(c, h, part, season, { alpha = 1, up = 0, lit = 0 } = {}) {
  const p = picture(h, part, season), o = viewToScreen(0, 0), z = cam.zoom; c.globalAlpha = alpha;
  const at = [o[0] + p.left * z, o[1] + (p.top - up) * z, p.cv.width / p.level * z, p.cv.height / p.level * z]; c.drawImage(p.cv, ...at);
  if (lit > 0.02) { c.globalAlpha = alpha * lit; c.drawImage(p.glow, ...at); }
  c.globalAlpha = 1; return p;
}
/** Where its shadow falls: the shape of the walls slid along the ground, away from the sun. */
export function shadowOf(m, long) { const k = m.ridge * 0.8 * long, dx = -0.31 * k, dy = -0.59 * k; return [[m.x0, m.y1], [m.x1, m.y1], [m.x1, m.y0], [m.x1 + dx, m.y0 + dy], [m.x0 + dx, m.y0 + dy], [m.x0 + dx, m.y1 + dy]].map(p => viewToScreen(...p)); }
export const boxOf = r => measure(r);
/** Is a point on the screen on this rectangle of a house, walls or roof? */
export function overHouse(h, part, px, py) {
  const o = viewToScreen(0, 0), z = cam.zoom, S = surveys.get(h.id), m = measure(h.rects[part]);
  if (S) { const x = Math.floor(((px - o[0]) / z - S.left) * FINE), y = Math.floor(((py - o[1]) / z - S.top) * FINE); if (x >= 0 && y >= 0 && x < S.w && y < S.t && S.whose[y * S.w + x] === part + 1) return true; }
  const q = outline(S ? { ...m, ridge: HIGH } : m, viewToScreen); let inn = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > py) !== (q[j][1] > py) && px < (q[j][0] - q[i][0]) * (py - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) inn = !inn; return inn;
}
