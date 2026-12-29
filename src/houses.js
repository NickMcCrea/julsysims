// The outsides of the houses: front walls and a roof, which lift away when she goes in. Her own can be any shape, since
// she builds it, so it is cut into rectangles with a roof each.
import { LOT, MAP } from './catalog.js';
import { V, HOUSES } from './village.js';
import { sides, indoors } from './world.js';
import { cam, dpr, toView, viewToScreen, viewToFlat } from './camera.js';
import * as Spr from './sprites.js';

const HIGH = 1.55, SLOPE = 0.74, OVER = 0.2, WALL = { home: '#fff1d6', blue: '#a9cfe6', shop: '#f6c9a0' };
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
/** One rectangle of a house on its own canvas, kept until something about it changes. */
function picture(h, i, season) {
  const level = Math.min(1.6, Math.max(0.6, cam.zoom * dpr)) > 1 ? 1.5 : 1, id = h.id + ':' + i, snow = season === 'winter', sig = [level, cam.rot, season, h.rects[i], JSON.stringify([...h.tiles].map(k => AROUND.map(([dx, dy]) => (h.edges[edgeTo(...k.split(',').map(Number), dx, dy)] ?? '-')[0]).join('')))].join('|');
  const old = pics.get(id); if (old?.sig === sig) return old;
  const m = measure(h.rects[i]), { x0, x1, y0, y1, long, half, eave, ridge } = m, edge = outline(m, viewToFlat), left = Math.min(...edge.map(p => p[0])) - 40, top = Math.min(...edge.map(p => p[1])) - 110, wide = Math.max(...edge.map(p => p[0])) + 40 - left, tall = Math.max(...edge.map(p => p[1])) + 40 - top;
  const cv = old?.cv ?? document.createElement('canvas'); cv.width = Math.ceil(wide * level); cv.height = Math.ceil(tall * level); const g = cv.getContext('2d'), base = () => g.setTransform(level, 0, 0, level, -left * level, -top * level); base(); g.imageSmoothingQuality = 'high'; g.lineJoin = g.lineCap = 'round';
  const P = viewToFlat, poly = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = fill; g.fill(); }, line = (pts, colour, w) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.strokeStyle = colour; g.lineWidth = w; g.stroke(); };
  // the two sides that face us
  const glows = [], put = (n, x, y) => Spr.draw(g, n, ...P(x, y), 1), r = h.rects[i], inside = (vx, vy) => { const [x, y] = back(vx, vy); return h.tiles.has(key(x, y)); };
  const side = (vx, vy, dx, dy) => {
    const [x, y] = back(vx, vy), [nx, ny] = back(vx + dx, vy + dy); if (h.tiles.has(key(nx, ny))) return; const type = h.edges[edgeTo(x, y, nx - x, ny - y)], n = Math.abs(Math.sin(x * 9.7 + y * 4.3)) < 0.45 ? 'wall2' : 'wall', cx = vx + 0.5 + dx * 0.5, cy = vy + 0.5 + dy * 0.5, f = dx ? 1 : 0;
    put(`${h.style}_${type === 'door' || type === 'window' ? type : n}/${f}`, cx, cy); if (type === 'window') glows.push([...P(cx, cy), `${h.style === 'shop' ? 'glow_big' : 'glow'}/${f}`]);
  };
  put(h.style + '_corner', x1, y0); for (let y = y0; y < y1; y++) side(x1 - 1, y, 1, 0); put(h.style + '_corner', x0, y1); for (let x = x0; x < x1; x++) side(x, y1 - 1, 0, 1);
  if (!inside(x1 - 1, y1) || !inside(x1, y1 - 1)) put(h.style + '_corner', x1, y1);
  // the end of the roof: a triangle of wall with a little round window
  const my = (y0 + y1) / 2, mx = (x0 + x1) / 2, o = OVER, trim = { home: '#fffaf0', blue: '#ffffff', shop: '#35a79c' }[h.style];
  const end = long ? [P(x1, y0, HIGH - 0.03), P(x1, y1, HIGH - 0.03), P(x1, my, ridge)] : [P(x0, y1, HIGH - 0.03), P(x1, y1, HIGH - 0.03), P(mx, y1, ridge)];
  poly(end, WALL[h.style]); if (long) poly(end, 'rgba(60,70,140,.09)'); else poly(end, 'rgba(70,60,110,.05)');
  if (h.style === 'blue') { g.save(); g.beginPath(); end.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.clip(); for (let z = HIGH + 0.1; z < ridge; z += 0.133) line(long ? [P(x1, y0, z), P(x1, y1, z)] : [P(x0, y1, z), P(x1, y1, z)], 'rgba(60,90,130,.22)', 2); g.restore(); }
  if (half > 1.2) { const at = long ? [x1, my] : [mx, y1], q = Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10, w = Math.cos(a) * 0.24, z = HIGH + half * SLOPE * 0.4 + Math.sin(a) * 0.24; return long ? P(at[0], at[1] + w, z) : P(at[0] + w, at[1], z); }); poly(q, '#8fc4dc'); g.closePath(); g.strokeStyle = trim; g.lineWidth = 6; g.stroke(); line([q[0], q[10]], trim, 3); line([q[5], q[15]], trim, 3); }
  // the slope that faces us, tiled
  const A = long ? P(x0 - o, y1 + o, eave) : P(x1 + o, y0 - o, eave), B = long ? P(x1 + o, y1 + o, eave) : P(x1 + o, y1 + o, eave), C = long ? P(x1 + o, my, ridge) : P(mx, y1 + o, ridge), D = long ? P(x0 - o, my, ridge) : P(mx, y0 - o, ridge);
  const len = (long ? x1 - x0 : y1 - y0) + 2 * o, down = (half + o) * Math.hypot(1, SLOPE), far = long ? P(x1 + o, y0 - o, eave) : P(x0 - o, y1 + o, eave);
  poly([A, B, C, D].map(p => [p[0], p[1] + 7]), 'rgba(50,30,60,.35)');
  g.transform((C[0] - D[0]) / len / 256, (C[1] - D[1]) / len / 256, (A[0] - D[0]) / down / 256, (A[1] - D[1]) / down / 256, D[0], D[1]); g.fillStyle = roofTiles(g, h.roof); g.fillRect(0, 0, len * 256, down * 256);
  if (snow) { g.fillStyle = '#eef4fd'; g.beginPath(); g.moveTo(-6, -6); g.lineTo(len * 256 + 6, -6); g.lineTo(len * 256 + 6, down * 230); for (let x = len * 256 + 6, n = 0; x > -6; n++) { const to = Math.max(-6, x - 70 - 34 * Math.sin(n * 2.3)); g.quadraticCurveTo((x + to) / 2, down * 230 + 34, to, down * 230); x = to; } g.closePath(); g.fill(); }
  const shade = g.createLinearGradient(0, 0, 0, down * 256); shade.addColorStop(0, 'rgba(255,240,200,.2)'); shade.addColorStop(0.5, 'rgba(255,240,200,0)'); shade.addColorStop(1, 'rgba(60,30,80,.2)'); g.fillStyle = shade; g.fillRect(0, 0, len * 256, down * 256); if (!long) { g.fillStyle = 'rgba(60,40,100,.13)'; g.fillRect(0, 0, len * 256, down * 256); }
  base(); line([far, C, B], 'rgba(60,40,80,.35)', 15); line([far, C, B], trim, 10); line([A, B], snow ? '#e3ecf9' : 'rgba(80,40,60,.4)', 5); line([D, C], snow ? '#ffffff' : h.roof, 13); line([D, C], snow ? '#ffffff' : 'rgba(255,245,220,.35)', 6);
  const at = 0.24 * len, ch = long ? [x0 - o + at, my] : [mx, y0 - o + at], chimney = i === 0; if (chimney) Spr.draw(g, 'chimney', ...P(...ch, ridge - 0.24), 1);
  // the light in the windows, on a sheet of its own, cut off where the eaves hang over them
  const glow = old?.glow ?? document.createElement('canvas'); glow.width = cv.width; glow.height = cv.height; { const q = glow.getContext('2d'); q.setTransform(level, 0, 0, level, -left * level, -top * level); for (const [x, y, n] of glows) Spr.draw(q, n, x, y, 1); q.globalCompositeOperation = 'destination-out'; q.lineWidth = 12; q.beginPath(); [A, B, C, D].forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.closePath(); q.fill(); q.stroke(); }
  const out = { sig, cv, glow, left, top, level, m, smoke: chimney ? [...ch, ridge + 0.72] : null }; pics.set(id, out); return out;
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
export function overHouse(h, part, px, py) {
  const q = outline(measure(h.rects[part]), viewToScreen); let inn = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > py) !== (q[j][1] > py) && px < (q[j][0] - q[i][0]) * (py - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) inn = !inn; return inn;
}
