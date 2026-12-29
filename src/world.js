// What is where, what may go where, and what it costs. No drawing in here. The save holds her own plot; the village round it is in village.js.
//
// Tiles are 'x,y'. Walls sit on tile edges: 'x,y,n' is the edge on the low-y side of tile x,y and 'x,y,w'
// the one on its low-x side. A thing's x,y is its lowest corner; turn is 0-3 quarter turns.
import { LOT, MAP, ITEMS, CROPS, GOODS, FLOORS, EDGES, ANIMALS, BED_PRICE } from './catalog.js';
import { V, DOORSTEPS } from './village.js';
import { startLife, catchUp } from './life.js';
import { shutsOff } from './path.js';
import { roomFor } from './cottage.js';

export const key = (x, y) => x + ',' + y;
export const onLot = (x, y) => x >= 0 && y >= 0 && x < LOT.w && y < LOT.h;
export const onMap = (x, y) => x >= 0 && y >= 0 && x < MAP.w && y < MAP.h;
/** What stands on a tile edge: her own walls first, then the village's. */
export const edgeAt = (s, e) => s.edges[e] ?? V.edges[e];
export const allItems = s => [...s.items, ...V.items];
export const itemById = (s, id) => s.items.find(i => i.id === id) ?? V.items.find(i => i.id === id);
export const FACING = [[0, 1], [1, 0], [0, -1], [-1, 0]];     // which way turn 0, 1, 2, 3 looks

export function newWorld(kind = 'westie', name = 'Biscuit') {
  const s = {
    v: 2, coins: 100, mins: 8 * 60, nextId: 1, animal: { kind, name, x: 6, y: 12 },
    floors: {}, edges: {}, items: [], beds: {}, basket: {}, store: {},
  };
  // The starter cottage: one big bare room with a bed in it, hers to fill, and a patch of garden.
  const free = { ...s, coins: 1e6 };
  buildRoom(free, 3, 3, 9, 7, 'wood');
  putEdge(free, '6,8,n', 'door');
  for (const e of ['8,3,n', '3,6,w', '4,8,n', '8,8,n', '10,4,w', '10,6,w']) putEdge(free, e, 'window');
  for (const [t, x, y, turn] of [['bed', 9, 3, 0], ['appletree', 1, 2, 0], ['pine', 14, 1, 0], ['bush', 2, 9, 0], ['flowers', 5, 9, 0], ['flowers', 8, 9, 0]]) {
    if (cantPlace(free, t, x, y, turn)) throw new Error('starter ' + t); free.items.push({ id: free.nextId++, type: t, x, y, turn });
  }
  for (let y = 8; y < 16; y++) free.floors[key(6, y)] = 'path';
  for (const [x, y] of [[9, 10], [10, 10], [9, 12], [10, 12]]) free.beds[key(x, y)] = { crop: null, grown: 0, wet: 0 };
  free.beds['9,10'] = { crop: 'carrot', grown: 2, wet: 6 }; free.beds['10,10'] = { crop: 'strawberry', grown: 2.6, wet: 0 };
  startLife(free); return { ...free, coins: s.coins };
}

// ---------- things ----------

export function footprint(type, x, y, turn) {
  const t = ITEMS[type], [w, d] = turn % 2 ? [t.d, t.w] : [t.w, t.d], out = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) out.push([x + i, y + j]);
  return out;
}
export const tilesOf = it => footprint(it.type, it.x, it.y, it.turn);
export const middle = ts => [ts.reduce((n, t) => n + t[0], 0) / ts.length, ts.reduce((n, t) => n + t[1], 0) / ts.length];
export const itemAt = (s, x, y, flat = false) => s.items.find(it => !!ITEMS[it.type].flat === flat && tilesOf(it).some(t => t[0] === x && t[1] === y));
const fixed = new Set(V.items.filter(it => !ITEMS[it.type].flat).flatMap(tilesOf).map(t => key(...t)));
export const blocked = (s, x, y) => !onMap(x, y) || fixed.has(key(x, y)) || V.water.has(key(x, y)) || (onLot(x, y) && (key(x, y) in s.beds || !!itemAt(s, x, y)));

/** Things she owns but hasn't put out. */
export function keepInStore(s, type, n = 1) { s.store[type] = (s.store[type] ?? 0) + n; if (s.store[type] <= 0) delete s.store[type]; }
/** Is a tile inside a house of hers? */
export const indoors = (s, x, y) => { const f = s.floors[key(x, y)]; return !!f && !FLOORS[f].outdoor; };
/** Where a thing goes if it is dropped at a point on the map: its lowest corner. Near a wall it goes to the inside, and things for the house try harder. */
export function settle(s, type, turn, [px, py], moving = null) {
  const [mx, my] = middle(footprint(type, 0, 0, turn)), at = [Math.round(px - mx - 0.5), Math.round(py - my - 0.5)], inside = (x, y) => footprint(type, x, y, turn).every(t => indoors(s, ...t));
  if (inside(...at)) return at;
  let best = null, reach = ITEMS[type].outdoor ? 0.85 : 1.8;
  for (let y = at[1] - 2; y <= at[1] + 2; y++) for (let x = at[0] - 2; x <= at[0] + 2; x++) { const d = Math.hypot(x + mx + 0.5 - px, y + my + 0.5 - py); if (d < reach && inside(x, y) && !cantPlace(s, type, x, y, turn, moving)) { best = [x, y]; reach = d; } }
  return best ?? at;
}
/** A good free spot to start a thing off: in the middle of the house, or on the grass for garden things. */
export function freeSpot(s, type, turn = 0) {
  const out = ITEMS[type].outdoor, room = roomFor(s, type), within = (r, [x, y]) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3], rooms = Object.values(s.rooms);
  // In the room it was bought for, or else in the front room, or failing that anywhere indoors.
  const floor = Object.keys(s.floors).map(k => k.split(',').map(Number)).filter(t => indoors(s, ...t)), right = t => room ? within(room, t) : !rooms.some(r => within(r, t)), some = floor.filter(right), inn = some.length ? some : floor, c = out ? [4, 11] : inn.length ? middle(inn) : [7, 9], all = [];
  for (let y = 0; y < LOT.h; y++) for (let x = 0; x < LOT.w; x++) { if (cantPlace(s, type, x, y, turn)) continue; const ts = footprint(type, x, y, turn), wrong = ts.some(t => out ? s.floors[key(...t)] : !indoors(s, ...t)), m = middle(ts), d = Math.hypot(m[0] - c[0], m[1] - c[1]) + (wrong ? 99 : 0) + (out || ts.every(right) ? 0 : 20); all.push([m.map(v => v + 0.5), d, x, y]); }
  // The nearest that leaves a way past to everything else.
  all.sort((a, b) => a[1] - b[1]); return (all.find(p => p[1] < 99 && !shutsOff(s, type, p[2], p[3], turn)) ?? all[0])?.[0] ?? null;
}
/** Why a thing can't go there, or null if it can. */
export function cantPlace(s, type, x, y, turn, moving = null) {
  const tiles = footprint(type, x, y, turn), flat = !!ITEMS[type].flat;
  for (const [tx, ty] of tiles) {
    if (!onLot(tx, ty)) return 'That’s off the edge of the garden';
    const there = itemAt(s, tx, ty, flat);
    if (there && there !== moving) return 'Something’s already there';
    if (key(tx, ty) in s.beds) return 'There’s a veg bed there';
    if (!flat && s.animal.x === tx && s.animal.y === ty) return s.animal.name + ' is standing there';
    // No wall may run through the middle of it.
    if (tiles.some(t => t[0] === tx - 1 && t[1] === ty) && s.edges[`${tx},${ty},w`]) return 'A wall’s in the way';
    if (tiles.some(t => t[0] === tx && t[1] === ty - 1) && s.edges[`${tx},${ty},n`]) return 'A wall’s in the way';
  }
  return null;
}
/** Put out something from the store. */
export function place(s, type, x, y, turn = 0) {
  if (!s.store[type] || cantPlace(s, type, x, y, turn)) return null;
  const it = { id: s.nextId++, type, x, y, turn }; s.items.push(it); keepInStore(s, type, -1); return it;
}
export function putAway(s, it) { s.items.splice(s.items.indexOf(it), 1); keepInStore(s, it.type); }

// ---------- walls and floors ----------

/** The two tiles an edge lies between: [low side, high side]. */
export function sides(e) { const [x, y, k] = e.split(','); return k === 'n' ? [[+x, y - 1], [+x, +y]] : [[x - 1, +y], [+x, +y]]; }
export const edgeBetween = (x, y, dx, dy) => dx ? `${dx > 0 ? x + 1 : x},${y},w` : `${x},${dy > 0 ? y + 1 : y},n`;
const throughItem = (s, e) => { const [a, b] = sides(e); return [false, true].some(flat => { const it = itemAt(s, ...a, flat); return it && it === itemAt(s, ...b, flat); }); };

/** Put up a wall, or swap one for a door or window. False if it can't go there. */
export function putEdge(s, e, type) {
  const was = s.edges[e]; if (was === type) return true;
  if (type !== 'wall' && !was) return false;
  const cost = EDGES[type].price - (was ? EDGES[was].price : 0);
  if (s.coins < cost || (!was && throughItem(s, e))) return false;
  s.edges[e] = type; s.coins -= cost; return true;
}
export function takeEdge(s, e) { if (!s.edges[e]) return false; s.coins += EDGES[s.edges[e]].price; delete s.edges[e]; return true; }
export function putFloor(s, x, y, type) {
  const k = key(x, y), was = s.floors[k]; if (was === type) return true;
  const cost = FLOORS[type].price - (was ? FLOORS[was].price : 0);
  if (!onLot(x, y) || k in s.beds || s.coins < cost) return false;
  s.floors[k] = type; s.coins -= cost; return true;
}
export function takeFloor(s, x, y) { const k = key(x, y); if (!s.floors[k]) return false; s.coins += FLOORS[s.floors[k]].price; delete s.floors[k]; return true; }

/** The edges round a rectangle of tiles, corners in any order. */
export function roomEdges(x0, y0, x1, y1) {
  [x0, x1] = [Math.min(x0, x1), Math.max(x0, x1)]; [y0, y1] = [Math.min(y0, y1), Math.max(y0, y1)]; const out = [];
  for (let x = x0; x <= x1; x++) out.push(`${x},${y0},n`, `${x},${y1 + 1},n`);
  for (let y = y0; y <= y1; y++) out.push(`${x0},${y},w`, `${x1 + 1},${y},w`);
  return out;
}
export function roomCost(s, x0, y0, x1, y1, floor) {
  let c = 0; for (const e of roomEdges(x0, y0, x1, y1)) if (!s.edges[e]) c += EDGES.wall.price;
  eachTile(x0, y0, x1, y1, (x, y) => { const f = s.floors[key(x, y)]; c += FLOORS[floor].price - (f ? FLOORS[f].price : 0); });
  return c;
}
/** What it costs to floor a rectangle, leaving veg beds alone. */
export function pathCost(s, x0, y0, x1, y1, floor) {
  let c = 0; eachTile(x0, y0, x1, y1, (x, y) => { const k = key(x, y), f = s.floors[k]; if (!(k in s.beds)) c += FLOORS[floor].price - (f ? FLOORS[f].price : 0); }); return c;
}
/** Floor and walls in one go. Joins on to walls already there. Returns why not, or null when built. */
export function buildRoom(s, x0, y0, x1, y1, floor) {
  let bed = false; eachTile(x0, y0, x1, y1, (x, y) => { bed ||= key(x, y) in s.beds || !onLot(x, y); });
  if (bed) return 'There’s a veg bed in the way';
  const es = roomEdges(x0, y0, x1, y1);
  if (es.some(e => !s.edges[e] && throughItem(s, e))) return 'Something’s in the way of a wall';
  const cost = roomCost(s, x0, y0, x1, y1, floor); if (cost > s.coins) return 'Not enough coins';
  // Paid for in one go, so it is all built or none of it is.
  s.coins -= cost; for (const e of es) s.edges[e] ??= 'wall';
  eachTile(x0, y0, x1, y1, (x, y) => { s.floors[key(x, y)] = floor; });
  return null;
}
export function eachTile(x0, y0, x1, y1, fn) {
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) fn(x, y);
}

// ---------- garden ----------

export function digBed(s, x, y) {
  const k = key(x, y);
  if (!onLot(x, y) || k in s.beds || itemAt(s, x, y) || itemAt(s, x, y, true) || s.floors[k]) return 'Veg beds need a bare patch of grass';
  if (s.animal.x === x && s.animal.y === y) return s.animal.name + ' is standing there';
  if (s.coins < BED_PRICE) return 'Not enough coins';
  s.beds[k] = { crop: null, grown: 0, wet: 0 }; s.coins -= BED_PRICE; return null;
}
/** Take a bed out: the bed and any seed in it are paid back. */
export function takeBed(s, x, y) { const k = key(x, y), b = s.beds[k]; if (!b) return false; s.coins += BED_PRICE + (b.crop ? CROPS[b.crop].seed : 0); delete s.beds[k]; return true; }
export const ripe = b => !!b.crop && b.grown >= CROPS[b.crop].hours;
export const stage = b => ripe(b) ? 2 : b.grown > CROPS[b.crop].hours * 0.4 ? 1 : 0;
export const veg = s => Object.entries(s.basket).reduce((n, [c, k]) => n + (CROPS[c] && !CROPS[c].inedible ? k : 0), 0);
/** Add to the basket, or take out with a minus. */
export function carry(s, good, n = 1) { s.basket[good] = (s.basket[good] ?? 0) + n; if (s.basket[good] <= 0) delete s.basket[good]; }
/** Take n things to eat out of the basket, cheapest first. */
export function eatVeg(s, n) {
  if (veg(s) < n) return false;
  for (const c of Object.keys(CROPS)) while (n && !CROPS[c].inedible && s.basket[c]) { if (!--s.basket[c]) delete s.basket[c]; n--; }
  return true;
}

// ---------- saving ----------

export const save = s => JSON.stringify(s);
/** A saved world, or null if it isn't one this version can read. */
export function load(text) {
  try {
    const s = JSON.parse(text);
    if (![1, 2].includes(s?.v) || !(s.animal.kind in ANIMALS)) return null;
    s.items = s.items.filter(it => it.type in ITEMS && !ITEMS[it.type].fixed);
    for (const b of Object.values(s.beds)) if (b.crop && !(b.crop in CROPS)) b.crop = null;
    // Homes from before there was a village: keep everything, open the gate, and let the village come to life round it.
    if (s.v === 1) {
      s.v = 2; s.store = {}; delete s.animal.needs; for (const k of ['wish', 'wishes', 'wishDay', 'lastWish']) delete s[k];
      for (let y = LOT.h - 1; y >= 8 && !s.floors[key(6, y)] && !(key(6, y) in s.beds) && !itemAt(s, 6, y); y--) s.floors[key(6, y)] = 'path';
      startLife(s);
    }
    catchUp(s);
    // The village gets new trees and hedges now and then: nothing to find, and nobody, may be left under one.
    for (const k in s.finds) if (blocked(s, ...k.split(',').map(Number))) delete s.finds[k];
    for (const a of [s.animal, ...s.folk]) if (V.water.has(key(a.x, a.y)) || fixed.has(key(a.x, a.y))) [a.x, a.y] = a === s.animal ? [6, 16] : [...DOORSTEPS[a.home]];
    for (const g in s.basket) if (!(g in GOODS)) delete s.basket[g];
    for (const t in s.store) if (!(t in ITEMS)) delete s.store[t];
    return s;
  } catch { return null; }
}
