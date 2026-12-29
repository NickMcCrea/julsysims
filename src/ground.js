// The painted ground: grass, earth, water, floors and small wild plants. It hardly ever changes, so it is painted once
// in square patches, which are kept, and only copied to the screen after that.
import { LOT, MAP } from './catalog.js';
import { V, STREAM } from './village.js';
import { cam, cw, ch, dpr, corner, toFlat, toView } from './camera.js';
import * as Spr from './sprites.js';

const SIZE = 512, { w: W, h: H } = MAP;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- what grows where, worked out once ----------
export const midStream = y => STREAM + 0.5 + 0.13 * Math.sin(y * 0.8) + 0.05 * Math.sin(y * 2.1);
export const POND = [12.5, 21, 1.42, 0.95];         // middle and half-widths
const lumpy = (x, y) => 0.5 * Math.sin(x * 5.1 + y * 2.3) + 0.5 * Math.sin(x * 2.7 - y * 6.1 + 1);
export const wet = (x, y, m = 0) => Math.abs(x - midStream(y)) < 0.42 + m || Math.hypot((x - POND[0]) / (POND[2] + m), (y - POND[1]) / (POND[3] + m)) < 1;
const BLOBS = Array.from({ length: 230 }, () => [rnd() * (W + 24) - 12, rnd() * (H + 24) - 12, 1 + rnd() * 2.8, Math.floor(rnd() * 3)]);
// Plants come in drifts, the way they do in a real meadow.
const DRIFTS = Array.from({ length: 46 }, () => [rnd() * (W + 12) - 6, rnd() * (H + 12) - 6, ['daisies', 'poppies', 'bluebells', 'fern', 'tall', 'daisies'][Math.floor(rnd() * 6)]]);
const PLANTS = []; for (let i = 0; i < 1500; i++) {
  const d = DRIFTS[i % DRIFTS.length], loose = i % 3 === 0, x = loose ? rnd() * (W + 16) - 8 : d[0] + (rnd() + rnd() - 1) * 2.2, y = loose ? rnd() * (H + 16) - 8 : d[1] + (rnd() + rnd() - 1) * 2.2;
  const mine = x > 0 && y > 0 && x < LOT.w && y < LOT.h; if ((mine && rnd() < 0.6) || wet(x, y, 0.1)) continue;
  PLANTS.push([x, y, loose ? ['tuft', 'tuft', 'tall', 'pebbles'][Math.floor(rnd() * 4)] : rnd() < 0.3 ? 'tuft' : mine && d[2] === 'tall' ? 'tuft' : d[2]]);
}
for (let y = -8; y < H + 8; y += 0.55) for (const side of [-1, 1]) if (rnd() < 0.62 && (y < 16.6 || y > 19.4)) PLANTS.push([midStream(y) + side * (0.55 + rnd() * 0.2), y, ['tuft', 'tall', 'pebbles', 'reedy'][Math.floor(rnd() * 4)]]);
/** The long grass, which sways and so is drawn fresh every time: [x, y, name]. */
export const LONG = PLANTS.filter(p => p[2] === 'tall' || p[2] === 'reedy');
const SHORT = PLANTS.filter(p => p[2] !== 'tall' && p[2] !== 'reedy');
const gone = { winter: ['daisies', 'poppies', 'bluebells', 'fern'], autumn: ['poppies', 'bluebells'], summer: ['bluebells'], spring: ['poppies'] };

// ---------- shapes, in flat coordinates ----------
function trace(p, pts) { pts.forEach((q, i) => { const f = toFlat(...q); i ? p.lineTo(...f) : p.moveTo(...f); }); p.closePath(); }
/** A patch of earth with a ragged edge, covering a set of tiles and a little more. */
function earth(tiles, more) {
  // Between neighbours goes a half-way patch, so no gaps show where the rounded corners meet.
  const has = new Set(tiles.map(t => t.join())), all = tiles.flatMap(([x, y]) => { const r = has.has([x + 1, y].join()), d = has.has([x, y + 1].join()); return [[x, y], ...(r && d && has.has([x + 1, y + 1].join()) ? [[x + 0.5, y + 0.5]] : [])]; });
  const p = new Path2D(); for (const [x, y] of all) trace(p, Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10, u = Math.cos(a), v = Math.sin(a), r = Math.min(0.5 / Math.max(Math.abs(u), Math.abs(v)), 0.61) + more, px = x + 0.5 + u * r, py = y + 0.5 + v * r, n = lumpy(px, py) * 0.07; return [px + u * n, py + v * n]; })); return p;
}
function water(more) {
  const p = new Path2D(), a = [], b = []; for (let y = -14; y <= H + 14; y += 0.25) { const m = midStream(y), h = 0.42 + more + 0.04 * Math.sin(y * 3.1); a.push([m - h, y]); b.unshift([m + h, y]); }
  trace(p, [...a, ...b]);
  trace(p, Array.from({ length: 40 }, (_, i) => { const t = i * Math.PI / 20, u = Math.cos(t), v = Math.sin(t), k = 1 + 0.05 * lumpy(u * 1.3, v * 1.3), sq = Math.pow(Math.abs(u), 2.8) + Math.pow(Math.abs(v), 2.8), r = Math.pow(sq, -1 / 2.8) * k; return [POND[0] + u * r * (POND[2] + more), POND[1] + v * r * (POND[3] + more)]; }));
  return p;
}
export const tint = {};
/** A soft round spot of a colour, to stretch over things. */
export function spot(colour) {
  if (tint[colour]) return tint[colour]; const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, `rgba(${colour},1)`); r.addColorStop(0.35, `rgba(${colour},.62)`); r.addColorStop(0.7, `rgba(${colour},.17)`); r.addColorStop(1, `rgba(${colour},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tint[colour] = c;
}

// ---------- painting ----------
let sig = '', plan = null, patches = new Map(), spare = [];
const LOOK = {
  grass: { sheet: 'ground_grass', blobs: ['70,150,72', '214,236,130', '96,176,92'], rim: 'rgba(64,112,48,.3)', deep: '#3f8fb8', water: '#62bde2', shine: 'rgba(190,236,250,.5)' },
  autumn: { sheet: 'ground_autumn', blobs: ['140,150,70', '240,216,130', '120,165,84'], rim: 'rgba(110,90,40,.3)', deep: '#3d84a6', water: '#5fafcd', shine: 'rgba(200,232,240,.45)' },
  winter: { sheet: 'ground_winter', blobs: ['170,196,232', '255,255,255', '196,214,240'], rim: 'rgba(120,140,180,.3)', deep: '#6fa9c9', water: '#a3d8ec', shine: 'rgba(240,252,255,.7)' },
};
function pattern(g, name) { const im = Spr.pictures[name], p = g.createPattern(im, 'repeat'), k = Spr.TILE * 4 / im.width; p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); return p; }

function plans(s, season) {
  const all = { ...V.floors, ...s.floors }, tile = k => k.split(',').map(Number), lane = [...V.lane].map(tile), worn = [], paved = [], floors = [];
  for (let i = 1; i <= 14; i++) for (const y of [17, 18]) lane.push([-i, y], [W - 1 + i, y]);
  for (const k in all) if (!V.lane.has(k)) { if (all[k] === 'path') { worn.push(tile(k)); paved.push(tile(k)); } else floors.push([...tile(k), all[k]]); }
  const dirt = [...lane, ...worn], bare = new Set([...dirt, ...floors].map(t => t[0] + ',' + t[1])), taken = (x, y) => { const k = Math.floor(x) + ',' + Math.floor(y); return bare.has(k) || k in s.beds; };
  // Grass creeps over the edges of the earth.
  const edge = []; for (const [x, y] of dirt) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!bare.has(`${x + dx},${y + dy}`)) for (let i = 0; i < 2; i++) { const r = Math.abs(Math.sin(x * 12.9 + y * 78.2 + dx * 3 + dy * 7 + i * 5)) , q = 0.55 + 0.1 * r; if (r < 0.75) edge.push([x + 0.5 + dx * q + (dy ? r * 1.3 - 0.5 : 0), y + 0.5 + dy * q + (dx ? r * 1.3 - 0.5 : 0), 'tuft']); }
  const plants = [...SHORT.filter(p => !gone[season].includes(p[2])), ...edge].filter(p => !taken(p[0], p[1]) && !(p[2] === 'tuft' && wet(p[0], p[1]))).map(p => { const f = toFlat(p[0], p[1]); return [f[0], f[1], p[2]]; }).sort((a, b) => a[1] - b[1]);
  return { season, look: LOOK[season] ?? LOOK.grass, rim: earth(dirt, 0.17), dirt: earth(dirt, 0.08), paved: paved.sort((a, b) => a[0] + a[1] - b[0] - b[1]), floors, plants, taken, bank: water(0.2), edge: water(0.07), water: water(0), deep: water(-0.17), name: n => { const k = `${n}_${season}/0`; return Spr.has(k) ? k : `${n}/0`; } };
}
function paint(ix, iy, level) {
  const cv = spare.pop() ?? Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), g = cv.getContext('2d', { alpha: false }), S = SIZE / level, x0 = ix * S, y0 = iy * S, p = plan, L = p.look, snow = p.season === 'winter';
  g.setTransform(level, 0, 0, level, -x0 * level, -y0 * level); g.imageSmoothingQuality = 'high';
  const near = (x, y, r = 90) => x > x0 - r && y > y0 - r && x < x0 + S + r && y < y0 + S + r;
  g.fillStyle = pattern(g, L.sheet); g.fillRect(x0, y0, S, S);
  for (const [x, y, r, k] of BLOBS) { const [fx, fy] = toFlat(x, y), a = r * 113; if (!near(fx, fy, a)) continue; g.globalAlpha = snow ? 0.4 : 0.3; g.drawImage(spot(L.blobs[k]), fx - a, fy - a / 2, a * 2, a); }
  // her own lawn, mown in stripes
  g.globalAlpha = snow ? 0.25 : 0.17; g.fillStyle = '#f4ffc4'; for (let x = 0; x < LOT.w; x += 2) { const q = new Path2D(); trace(q, [[x, 0], [x + 1, 0], [x + 1, LOT.h], [x, LOT.h]]); g.fill(q); } g.globalAlpha = snow ? 0.15 : 0.12; { const q = new Path2D(); trace(q, [[0, 0], [LOT.w, 0], [LOT.w, LOT.h], [0, LOT.h]]); g.fill(q); }
  g.globalAlpha = 1;
  const soil = pattern(g, 'ground_dirt'); g.fillStyle = L.rim; g.fill(p.rim); g.fillStyle = soil; g.fill(p.dirt); if (snow) { g.fillStyle = 'rgba(236,243,253,.5)'; g.fill(p.dirt); }
  // the water sits a little below its banks
  g.fillStyle = L.rim; g.fill(p.bank); g.fillStyle = soil; g.fill(p.edge); g.fillStyle = 'rgba(96,66,40,.45)'; g.fill(p.edge);
  g.save(); g.clip(p.water); g.fillStyle = L.deep; g.fill(p.water); g.translate(0, 7); g.fillStyle = L.water; g.fill(p.water); g.fillStyle = L.shine; g.globalAlpha = 0.35; g.fill(p.deep); g.restore(); g.globalAlpha = 1;
  { const f = toFlat(STREAM + 0.5, 18); if (near(...f, 260)) Spr.draw(g, `bridge/${cam.rot}`, ...f, 1); }
  for (const [x, y] of p.paved) { const f = toFlat(x + 0.5, y + 0.5); if (near(...f)) Spr.draw(g, `floor_path/${(x + y + cam.rot) % 2}`, ...f, 0.94); }
  for (const [x, y, k] of p.floors) { const f = toFlat(x + 0.5, y + 0.5), n = `floor_${k}/${cam.rot % 2}`; if (near(...f)) Spr.draw(g, Spr.has(n) ? n : `floor_${k}/0`, ...f, 1); }
  for (const [x, y, n] of p.plants) if (near(x, y, 40)) Spr.draw(g, p.name(n), x, y, 1);
  return cv;
}
export const covered = (x, y) => plan?.taken(x, y);

/** Copy the ground to the screen, painting any patch that hasn't been needed before. */
export function drawGround(c, s, season, changes) {
  // How finely to paint goes in steps, so pinching doesn't mean painting everything again and again.
  const fine = cam.zoom * dpr, level = fine < 0.62 ? 0.6 : fine < 1 ? 1 : fine < 1.35 ? 1.3 : 1.6;
  if (changes !== drawGround.changes || !plan) { drawGround.changes = changes; drawGround.floors = JSON.stringify(s.floors) + Object.keys(s.beds); }
  const now = `${season}|${cam.rot}|${level}|${drawGround.floors}`;
  if (now !== sig) { sig = now; plan = plans(s, season); spare.push(...patches.values()); spare.length = Math.min(spare.length, 40); patches = new Map(); }
  const S = SIZE / level, [ox, oy] = corner(), k = cam.zoom * dpr, a = Math.floor(ox / S), b = Math.floor(oy / S), a1 = Math.floor((ox + cw / cam.zoom) / S), b1 = Math.floor((oy + ch / cam.zoom) / S);
  c.setTransform(1, 0, 0, 1, 0, 0); let extra = 1;
  for (let iy = b - 1; iy <= b1 + 1; iy++) for (let ix = a - 1; ix <= a1 + 1; ix++) {
    const id = ix + ',' + iy, seen = ix >= a && ix <= a1 && iy >= b && iy <= b1; let p = patches.get(id);
    // One patch just out of sight is painted each time, ready for when she walks that way.
    if (!p) { if (!seen && extra-- <= 0) continue; patches.set(id, p = paint(ix, iy, level)); } else { patches.delete(id); patches.set(id, p); }
    if (seen) { const x = Math.round((ix * S - ox) * k), y = Math.round((iy * S - oy) * k); c.drawImage(p, x, y, Math.round(((ix + 1) * S - ox) * k) - x, Math.round(((iy + 1) * S - oy) * k) - y); }
  }
  const most = (a1 - a + 3) * (b1 - b + 3) + 12; for (const [id, p] of patches) { if (patches.size <= most) break; patches.delete(id); spare.push(p); } spare.length = Math.min(spare.length, 40);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
}
