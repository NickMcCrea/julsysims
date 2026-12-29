// Finding the way round furniture and through doors, one tile at a time.
import { ITEMS } from './catalog.js';
import { blocked, edgeAt, edgeBetween, key, onLot, sides, tilesOf, FACING } from './world.js';

export function canStep(s, x, y, dx, dy) {
  const e = edgeAt(s, edgeBetween(x, y, dx, dy));
  return !blocked(s, x + dx, y + dy) && (!e || e === 'door');
}

/** Shortest way from [x,y] to the nearest of `goals`: a list of tiles after the start, or null. */
export function findPath(s, [x, y], goals) {
  const want = new Set(goals.map(g => key(...g))), from = new Map([[key(x, y), null]]), q = [[x, y]];
  for (let i = 0; i < q.length; i++) {
    const [cx, cy] = q[i];
    if (want.has(key(cx, cy))) { const out = []; for (let c = q[i]; from.get(key(...c)); c = from.get(key(...c))) out.unshift(c); return out; }
    for (const [dx, dy] of FACING) {
      const k = key(cx + dx, cy + dy);
      if (!from.has(k) && canStep(s, cx, cy, dx, dy)) { from.set(k, q[i]); q.push([cx + dx, cy + dy]); }
    }
  }
  return null;
}

/** Free tiles you can reach a set of tiles from: next to them with no wall between. In front first, if `turn` is given. */
export function besides(s, tiles, turn = null) {
  const front = [], rest = [];
  for (const [x, y] of tiles) FACING.forEach(([dx, dy], f) => {
    const e = edgeAt(s, edgeBetween(x, y, dx, dy));
    if (!blocked(s, x + dx, y + dy) && !e) (f === turn ? front : rest).push([x + dx, y + dy]);
  });
  return [front, rest];
}

/** Everything of hers that can be walked up to from the front gate: the ids of things to use, veg beds, and doorways. */
function reach(s) {
  const seen = new Set(['6,16']), q = [[6, 16]]; for (let i = 0; i < q.length; i++) for (const [dx, dy] of FACING) { const x = q[i][0] + dx, y = q[i][1] + dy, k = key(x, y); if ((onLot(x, y) || y === 16) && !seen.has(k) && canStep(s, ...q[i], dx, dy)) { seen.add(k); q.push([x, y]); } }
  const near = tiles => besides(s, tiles).flat().some(t => seen.has(key(...t))), out = new Set();
  for (const it of s.items) if (ITEMS[it.type].uses && near(tilesOf(it))) out.add(it.id);
  for (const k in s.beds) if (near([k.split(',').map(Number)])) out.add(k);
  for (const e in s.edges) if (s.edges[e] === 'door' && sides(e).every(t => seen.has(key(...t)))) out.add(e);
  return out;
}
/** Would putting this here cut her off from something she can get to now? moving: a thing being moved, which doesn't count where it was. */
export function shutsOff(s, type, x, y, turn, moving = null) {
  if (ITEMS[type].flat) return false; const rest = s.items.filter(it => it !== moving), before = reach({ ...s, items: rest }), after = reach({ ...s, items: [...rest, { id: 'new', type, x, y, turn }] });
  return [...before].some(k => !after.has(k)) || (!!ITEMS[type].uses && !after.has('new'));
}
