// Finding the way round furniture and through doors, one tile at a time.
import { blocked, edgeBetween, key, onLot, FACING } from './world.js';

export function canStep(s, x, y, dx, dy) {
  const e = s.edges[edgeBetween(x, y, dx, dy)];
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
    const e = s.edges[edgeBetween(x, y, dx, dy)];
    if (onLot(x + dx, y + dy) && !blocked(s, x + dx, y + dy) && !e) (f === turn ? front : rest).push([x + dx, y + dy]);
  });
  return [front, rest];
}
