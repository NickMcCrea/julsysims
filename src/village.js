// The village beyond her garden gate. It never changes, so it isn't in the save: only what people do in it is.
import { LOT, MAP } from './catalog.js';

// lane: earth without paving. water: tiles nobody can walk on.
export const V = { floors: {}, edges: {}, items: [], lane: new Set(), water: new Set() };
const put = (type, x, y, turn = 0) => V.items.push({ id: `v${V.items.length}`, type, x, y, turn });
function house(x0, y0, x1, y1, floor, door, windows) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) V.floors[`${x},${y}`] = floor;
  for (let x = x0; x <= x1; x++) V.edges[`${x},${y0},n`] = V.edges[`${x},${y1 + 1},n`] = 'wall';
  for (let y = y0; y <= y1; y++) V.edges[`${x0},${y},w`] = V.edges[`${x1 + 1},${y},w`] = 'wall';
  V.edges[door] = 'door'; for (const w of windows) V.edges[w] = 'window';
}

// her fence, with a gap for the gate, and the lane that runs past everybody
for (let x = 0; x < LOT.w; x++) { V.edges[`${x},0,n`] = 'fence'; if (x !== 6) V.edges[`${x},${LOT.h},n`] = 'fence'; }
for (let y = 0; y < LOT.h; y++) V.edges[`0,${y},w`] = V.edges[`${LOT.w},${y},w`] = 'fence';
for (let x = 0; x < MAP.w; x++) for (const y of [17, 18]) { V.floors[`${x},${y}`] = 'path'; V.lane.add(`${x},${y}`); }
// a stream runs down between the neighbour and the shop, with a bridge where the lane goes over
export const STREAM = 28;
for (let y = 0; y < MAP.h; y++) if (y !== 17 && y !== 18) V.water.add(`${STREAM},${y}`);
V.floors['6,16'] = 'path';
put('mailbox', 7, 16);

// the neighbour's cottage
house(21, 8, 26, 12, 'wood', '23,13,n', ['23,8,n', '25,8,n', '21,10,w', '21,13,n', '25,13,n', '27,10,w']);
for (const a of [['bed', 21, 8], ['bookshelf', 23, 8], ['stove', 26, 8], ['fridge', 25, 8], ['rug', 23, 10], ['chair', 21, 11, 1], ['table', 22, 12], ['plant', 26, 12], ['lamp', 22, 8]]) put(...a);
for (let y = 13; y < 17; y++) V.floors[`23,${y}`] = 'path';
for (const a of [['flowers', 22, 14], ['flowers', 24, 14], ['flowers', 22, 15], ['bush', 20, 14], ['bush', 26, 15], ['pond', 26, 14], ['appletree', 20, 5], ['oak', 24, 4], ['birch', 26, 6],
  ['hedge', 21, 16], ['hedge', 22, 16], ['hedge', 24, 16], ['hedge', 25, 16], ['hedge', 26, 16], ['washing', 19, 11, 1], ['beehive', 19, 8], ['barrow', 25, 14], ['rock', 27, 10]]) put(...a);

// the shop
house(30, 9, 35, 12, 'tile', '32,13,n', ['32,9,n', '30,11,w', '30,13,n', '34,13,n', '35,13,n']);
for (const a of [['counter', 31, 10], ['shopshelf', 30, 9], ['shopshelf', 34, 9], ['shopshelf', 35, 9], ['plant', 35, 12], ['lamp', 35, 11]]) put(...a);
for (let y = 13; y < 17; y++) V.floors[`32,${y}`] = 'path';
for (const a of [['shopsign', 34, 15], ['flowers', 31, 14], ['bush', 30, 15], ['bench', 35, 16], ['pine', 32, 5], ['birch', 35, 6], ['appletree', 30, 4], ['oak', 37, 7], ['crates', 35, 14], ['rock', 29, 7]]) put(...a);

// along the lane, and the meadow with the pond
for (const a of [['lantern', 4, 16], ['lantern', 15, 16], ['lantern', 20, 16], ['lantern', 29, 16], ['bench', 11, 16], ['bigpond', 11, 20], ['bench', 16, 21, 3], ['lantern', 9, 19],
  ['appletree', 2, 20], ['pine', 5, 23], ['bush', 7, 21], ['flowers', 9, 23], ['oak', 19, 23], ['appletree', 25, 22], ['well', 21, 21], ['signpost', 26, 19], ['log', 14, 23], ['stump', 4, 21], ['rock', 1, 22], ['rock', 17, 23], ['rock', 27, 20], ['birch', 3, 22], ['birch', 23, 24], ['stump', 34, 20], ['flowers', 18, 20], ['bush', 27, 22], ['pine', 30, 20], ['appletree', 33, 23], ['flowers', 29, 23], ['pine', 36, 21], ['pine', 0, 24]]) put(...a);

// further up the lane: two empty cottages, for whoever moves in
house(39, 8, 43, 12, 'wood', '41,13,n', ['40,8,n', '42,8,n', '39,10,w', '39,13,n', '43,13,n', '44,10,w']);
for (const a of [['bed', 39, 8], ['fireplace', 41, 8], ['armchair', 41, 10], ['clock', 43, 8], ['stove', 43, 10, 3], ['table', 40, 12], ['bookshelf', 40, 8], ['lamp', 43, 12]]) put(...a);
house(46, 8, 50, 12, 'carpet', '48,13,n', ['47,8,n', '49,8,n', '46,10,w', '46,13,n', '50,13,n', '51,10,w']);
for (const a of [['bed', 46, 8], ['dresser', 47, 8], ['piano', 49, 8], ['rug', 48, 10], ['beanbag', 47, 11], ['wardrobe', 50, 10, 3], ['plant', 46, 12], ['lamp', 50, 12]]) put(...a);
for (const x of [41, 48]) for (let y = 13; y < 17; y++) V.floors[`${x},${y}`] = 'path';
for (const a of [['log', 43, 15], ['stump', 39, 14], ['bush', 42, 14], ['pine', 38, 10], ['pine', 38, 13], ['oak', 41, 5], ['pine', 43, 4], ['lantern', 40, 16], ['beehive', 44, 13],
  ['flowers', 47, 14], ['flowers', 49, 14], ['flowers', 49, 15], ['flowers', 47, 15], ['bush', 51, 14], ['birch', 45, 5], ['birch', 52, 7], ['appletree', 48, 5], ['washing', 52, 11, 1], ['lantern', 50, 16], ['bench', 45, 16],
  ['birch', 41, 22], ['pine', 45, 23], ['oak', 49, 21], ['flowers', 43, 20], ['rock', 47, 20], ['bench', 39, 20, 2], ['bush', 52, 21], ['appletree', 51, 23], ['picnic', 8, 22]]) put(...a);

/** The village houses: the pictures their outsides are made of, and which tiles they cover. */
export const HOUSES = [{ id: 'next', style: 'blue', roof: '#7f8fd0', rect: [21, 8, 26, 12] }, { id: 'shop', style: 'shop', roof: '#e8895f', rect: [30, 9, 35, 12] },
  { id: 'bear', style: 'log', roof: '#7fae78', rect: [39, 8, 43, 12] }, { id: 'fox', style: 'plum', roof: '#e39a5c', rect: [46, 8, 50, 12] }];
/** Where neighbours live: just outside each front door. */
export const DOORSTEPS = { next: [23, 14], bear: [41, 14], fox: [48, 14] };
/** Which house a tile is in, if any. */
export const houseOn = (x, y) => HOUSES.find(({ rect: r }) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3])?.id ?? null;
/** Round the picnic table, on festival days; and where neighbours like to wander the rest of the time. */
export const PARTY = [[8, 21], [10, 22], [9, 21], [7, 22], [8, 23]];
export const STROLLS = [[23, 15], [8, 17], [14, 17], [19, 19], [10, 19], [15, 20], [25, 19], [33, 16], [22, 6], [25, 15], [41, 15], [48, 15], [44, 18], [38, 17]];
export const SHOPKEEPER = { kind: 'cat', name: 'Marmalade', x: 32, y: 9 };
export const byType = t => V.items.find(i => i.type === t);
