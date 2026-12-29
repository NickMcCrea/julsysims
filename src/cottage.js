// Making the cottage bigger: each step is paid for at the shop and goes up overnight. No drawing in here.
import { LOT } from './catalog.js';
import { key, onLot, indoors, tilesOf, blocked, putAway, roomEdges, eachTile, sides, itemAt } from './world.js';
import { findPath } from './path.js';

// rect: where it goes if there's room, [x0, y0, x1, y1]; otherwise anywhere it fits against the house. wants: what the shop then suggests for it.
export const STEPS = [
  { id: 'bathroom', name: 'Bathroom', icon: '🛁', price: 180, rect: [10, 3, 12, 5], floor: 'tile', wants: ['loo', 'basin', 'bath'], about: 'A little tiled room for bubbles and ducks.' },
  { id: 'patch', name: 'Bigger garden', icon: '🌱', price: 100, beds: [[12, 11], [13, 11], [12, 13], [13, 13]], wants: [], about: 'Four more veg beds, dug and raked.' },
  { id: 'kitchen', name: 'Kitchen', icon: '🍳', price: 400, rect: [10, 6, 13, 9], floor: 'tile', wants: ['stove', 'fridge', 'sink'], about: 'Room for a stove, so you can cook what you grow.' },
  { id: 'bedroom', name: 'Bedroom', icon: '🛏️', price: 600, rect: [0, 3, 2, 7], floor: 'carpet', wants: ['wardrobe', 'dresser', 'sofa'], about: 'A room just for your bed, so the front room can have a sofa.' },
  { id: 'sunroom', name: 'Sunroom', icon: '🌞', price: 900, rect: [4, 0, 9, 2], floor: 'wood', wants: ['armchair', 'tv', 'piano'], about: 'Windows all along one side, for winter sunshine.' },
  { id: 'snug', name: 'Snug', icon: '🔥', price: 1400, rect: [14, 6, 17, 9], floor: 'carpet', wants: ['fireplace', 'beanbag', 'clock'], about: 'The smallest, warmest room. For rain, and biscuits.' },
];
const stepOf = id => STEPS.find(t => t.id === id);
export const nextStep = s => STEPS.find(t => !s.built.includes(t.id) && s.works !== t.id) ?? null;

const beside = [[0, -1], [0, 1], [-1, 0], [1, 0]];
/** Everything of hers that stands at least partly in a rectangle. */
const inside = (s, [x0, y0, x1, y1]) => s.items.filter(it => tilesOf(it).some(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1));
/** The edges it would share with rooms already there, each with the tile on the house's side; or null if it can't go there. */
function joins(s, r) {
  let ok = r[0] >= 0 && r[1] >= 0 && r[2] < LOT.w && r[3] < LOT.h; if (!ok) return null;
  eachTile(...r, (x, y) => { if (s.floors[key(x, y)] || key(x, y) in s.beds) ok = false; }); if (!ok) return null;
  const out = []; for (const e of roomEdges(...r)) { if (s.edges[e] === 'door') return null; const at = sides(e).find(([x, y]) => (x < r[0] || x > r[2] || y < r[1] || y > r[3]) && onLot(x, y) && indoors(s, x, y)); if (at) out.push([e, at]); }
  return out.length ? out : null;
}
/** Where a step would go: a rectangle, or a list of tiles for veg beds. Null if there's no room for it. */
export function whereFor(s, id) {
  const t = stepOf(id);
  if (t.beds) {
    const free = (x, y) => onLot(x, y) && !s.floors[key(x, y)] && !(key(x, y) in s.beds) && !itemAt(s, x, y) && !itemAt(s, x, y, true), out = t.beds.filter(b => free(...b)), more = [];
    // Not right up against each other or a path, so there's always a way round.
    eachTile(1, 1, LOT.w - 2, LOT.h - 2, (x, y) => { if (free(x, y) && !out.some(b => b[0] === x && b[1] === y) && !beside.some(([i, j]) => s.floors[key(x + i, y + j)])) more.push([x, y]); });
    more.sort((a, b) => Math.hypot(a[0] - 12, a[1] - 12) - Math.hypot(b[0] - 12, b[1] - 12));
    while (out.length < 4 && more.length) { const b = more.shift(); if (!out.some(o => Math.abs(o[1] - b[1]) === 1 && Math.abs(o[0] - b[0]) < 2)) out.push(b); }
    return out.length === 4 ? out : null;
  }
  if (joins(s, t.rect)) return t.rect;
  const [w, d] = [t.rect[2] - t.rect[0], t.rect[3] - t.rect[1]]; let best = null;
  for (const [i, j] of [[w, d], [d, w]]) eachTile(0, 0, LOT.w - 1, LOT.h - 1, (x, y) => { const r = [x, y, x + i, y + j]; if (!joins(s, r)) return; const cost = inside(s, r).length * 4 + Math.hypot(x - t.rect[0], y - t.rect[1]); if (!best || cost < best[0]) best = [cost, r]; });
  return best?.[1] ?? null;
}
/** Ask for the builders. They come in the night. Returns why not, or null. */
export function hire(s, id) {
  const t = stepOf(id); if (s.works) return 'The builders are already coming tonight';
  if (s.coins < t.price) return 'Not enough coins yet'; if (!whereFor(s, id)) return 'There’s no room for it. Clear a bit of garden by the house';
  s.coins -= t.price; s.works = id; return null;
}
/** In the night: put it up. Anything in the way is put safely in the store. */
export function buildWorks(s) {
  const id = s.works; if (!id) return; const t = stepOf(id), r = whereFor(s, id); s.works = null;
  if (!r) { s.coins += t.price; s.fresh = { id, no: true }; return; }
  s.built.push(id); if (t.rect) s.rooms[id] = r;
  if (t.beds) { for (const b of r) s.beds[key(...b)] = { crop: null, grown: 0, wet: 0 }; s.fresh = { id, moved: 0 }; return; }
  const shared = joins(s, r), moved = inside(s, r); for (const it of moved) putAway(s, it);
  // The doorway goes where it's quickest to walk to from the front path, and never behind the furniture if that can be helped.
  const far = ([x, y]) => findPath(s, [6, 16], [[x, y]])?.length ?? 99, mid = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const [door, step] = shared.map(j => [...j, (blocked(s, ...j[1]) ? 200 : 0) + far(j[1]) * 2 + Math.hypot(j[1][0] - mid[0], j[1][1] - mid[1])]).sort((a, b) => a[2] - b[2])[0], stuck = itemAt(s, ...step); if (stuck) { putAway(s, stuck); moved.push(stuck); }
  const all = roomEdges(...r), joined = new Set(shared.map(j => j[0]));
  all.forEach(e => { s.edges[e] = joined.has(e) ? 'wall' : s.edges[e] ?? (t.id === 'sunroom' || (parseInt(e) + parseInt(e.split(',')[1])) % 2 ? 'window' : 'wall'); }); s.edges[door] = 'door';
  eachTile(...r, (x, y) => { s.floors[key(x, y)] = t.floor; }); s.fresh = { id, moved: moved.length };
}
/** What to suggest buying for the rooms she has. */
export const wants = s => STEPS.filter(t => s.built.includes(t.id)).flatMap(t => t.wants);
/** The room a thing was bought for, [x0, y0, x1, y1], if it's been built. */
export const roomFor = (s, type) => s.rooms[STEPS.find(t => t.wants.includes(type) && s.rooms[t.id])?.id] ?? null;
export const priceOf = id => stepOf(id).price, nameOf = id => stepOf(id).name, iconOf = id => stepOf(id).icon;
