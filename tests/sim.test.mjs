import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, FINDS, GOODS } from '../src/catalog.js';
import * as W from '../src/world.js';
import * as P from '../src/path.js';
import * as Sim from '../src/sim.js';
import * as L from '../src/life.js';
import { V, STROLLS, STREAM } from '../src/village.js';
import { note, learning } from '../src/goals.js';

const run = (s, m, secs, minds = {}) => { const out = []; for (let t = 0; t < secs; t += 0.05) out.push(...Sim.step(s, m, minds, 0.05)); return out; };
const thing = (s, type) => W.allItems(s).find(i => i.type === type), use = (s, type) => ({ kind: 'use', id: thing(s, type).id, use: ITEMS[type].uses[0] });
const rich = () => { const s = W.newWorld(); s.coins = 999; return s; }, me = s => [s.animal.x, s.animal.y];

test('everything useful, in her house and the village, can be walked to', () => {
  const s = W.newWorld();
  for (const it of W.allItems(s)) if (ITEMS[it.type].uses || ITEMS[it.type].opens === 'mail' || it.type === 'counter') assert.ok(P.findPath(s, me(s), P.besides(s, W.tilesOf(it)).flat()), `${it.type} ${it.x},${it.y}`);
  assert.ok(P.findPath(s, me(s), P.besides(s, W.tilesOf(thing(s, 'counter')), 0)[0]), 'front of the counter');
  for (const p of STROLLS) assert.ok(P.findPath(s, me(s), [p]), 'stroll ' + p);
});

test('nothing in the village overlaps', () => {
  const seen = new Set(); for (const it of V.items) if (!ITEMS[it.type].flat) for (const t of W.tilesOf(it)) { const k = W.key(...t); assert.ok(!seen.has(k), `${it.type} at ${k}`); assert.ok(W.onMap(...t), k); assert.ok(!W.onLot(...t), k); seen.add(k); }
});

test('walls and fences stop you; doors and the gate let you through', () => {
  const s = rich(); s.edges = {}; s.items = []; s.beds = {};
  assert.equal(P.findPath(s, [5, 5], [[5, 3]]).length, 2); assert.equal(W.buildRoom(s, 4, 4, 6, 6, 'wood'), null); assert.equal(P.findPath(s, [5, 5], [[5, 3]]), null);
  s.edges['4,4,n'] = 'door'; assert.equal(P.findPath(s, [5, 5], [[5, 3]]).length, 4);
  assert.ok(P.findPath(s, [0, 15], [[0, 16]]).length > 8, 'round by the gate, not over the fence');
});

test('money: building and furniture give back what they cost', () => {
  const s = rich(); assert.ok(L.buy(s, 'bed')); assert.equal(s.coins, 999 - ITEMS.bed.price); const it = W.place(s, 'bed', 12, 10); assert.ok(it); assert.equal(s.store.bed, undefined);
  W.putAway(s, it); L.sellBack(s, 'bed'); assert.equal(s.coins, 999);
  assert.ok(W.putEdge(s, '12,12,n', 'wall')); assert.ok(W.putEdge(s, '12,12,n', 'door')); W.takeEdge(s, '12,12,n'); assert.equal(s.coins, 999);
  assert.equal(W.place(s, 'bed', 12, 10), null, 'only what she has'); s.coins = 5; assert.equal(L.buy(s, 'bed'), false); assert.equal(s.coins, 5);
});

test('things cannot overlap, leave the plot, or straddle a wall', () => {
  const s = rich(); assert.ok(W.cantPlace(s, 'sofa', 17, 12, 0)); assert.equal(W.cantPlace(s, 'sofa', 17, 12, 1), null);
  W.putEdge(s, '13,12,w', 'wall'); assert.ok(W.cantPlace(s, 'sofa', 12, 12, 0)); W.keepInStore(s, 'chair'); W.place(s, 'chair', 15, 12); assert.ok(W.cantPlace(s, 'table', 15, 12, 0));
});

test('a room is built whole or not at all, and pays for itself exactly', () => {
  const s = W.newWorld(); W.eachTile(12, 10, 14, 12, (x, y) => { s.floors[W.key(x, y)] = 'carpet'; }); s.coins = 39;
  const n = Object.keys(s.edges).length; assert.equal(W.buildRoom(s, 12, 10, 14, 12, 'wood'), null); assert.equal(Object.keys(s.edges).length, n + 12); assert.equal(s.coins, 0);
  s.coins = 5; const was = W.save(s); assert.ok(W.buildRoom(s, 1, 12, 3, 14, 'wood')); assert.equal(W.save(s), was);
});

test('landing exactly on a tile a frame early does not hang', () => {
  const s = W.newWorld(), m = Sim.newMind(); m.doing = { job: { kind: 'go', x: 7, y: 9 }, busy: false, left: 1 }; m.at = [7, 9]; m.way = [[7, 9]]; Sim.step(s, m, {}, 0.001); assert.equal(m.doing, null);
});

test('changing her mind mid-step never makes her jump', () => {
  const s = W.newWorld(), m = Sim.newMind(); let was = me(s);
  for (let i = 0; i < 1500; i++) { if (i % 7 === 0) Sim.order(m, { kind: 'go', x: 5 + i % 6, y: 10 + (i >> 2) % 6 }); Sim.step(s, m, {}, 0.05); const at = m.at ?? me(s); assert.ok(Math.abs(at[0] - was[0]) + Math.abs(at[1] - was[1]) < 0.3); was = at; }
});

test('plant, water, pick, and stop a feast without wasting food', () => {
  const s = rich(), m = Sim.newMind(); Sim.order(m, Sim.bedJob(s, 9, 12, 'carrot')); run(s, m, 12); assert.equal(s.beds['9,12'].crop, 'carrot'); assert.equal(Sim.bedJob(s, 9, 12), null, 'damp enough to finish: no watering');
  s.beds['9,12'].wet = 0; const g = s.beds['9,12'].grown; run(s, m, 5); assert.equal(s.beds['9,12'].grown, g, 'dry soil: no growing'); Sim.order(m, Sim.bedJob(s, 9, 12)); run(s, m, 10); assert.ok(s.beds['9,12'].wet > 0);
  s.beds['9,12'].grown = 99; Sim.order(m, Sim.bedJob(s, 9, 12)); run(s, m, 10); assert.equal(s.basket.carrot, 4);
  L.buy(s, 'stove'); W.place(s, 'stove', 5, 6); Sim.order(m, use(s, 'stove')); while (!m.doing?.busy) run(s, m, 0.1); Sim.finish(m); assert.equal(s.basket.carrot, 4); Sim.order(m, use(s, 'stove')); run(s, m, 20); assert.equal(s.basket.carrot, 1);
});

test('sleeping goes to seven the next morning, and the village wakes up new', () => {
  const s = W.newWorld(), m = Sim.newMind(); s.mail = null; s.folk[0].favour = null; s.mins = 21 * 60; Sim.order(m, use(s, 'bed')); const out = run(s, m, 25);
  assert.ok(out.some(e => e.what === 'morning') && out.some(e => e.what === 'done')); assert.equal(s.day, 2); assert.ok(L.hourOf(s) >= 7 && L.hourOf(s) < 8.5, String(L.hourOf(s))); assert.ok(s.folk[0].favour); assert.equal(s.stock.length, 6);
});

test('the neighbour gets about by day, sleeps at night, and keeps out of her garden', () => {
  const s = W.newWorld(), m = Sim.newMind(), minds = {}, f = s.folk[0], seen = new Set(); for (let i = 0; i < 12 * 20 * 60; i++) { Sim.step(s, m, minds, 0.05); seen.add(W.key(f.x, f.y)); assert.ok(!W.onLot(f.x, f.y)); }
  assert.ok(seen.size > 40); s.mins = 23.5 * 60 + 1440; run(s, m, 60, minds); assert.equal(minds.bunny.doing?.job.use.pose, 'sleep');
});

test('she can catch up with the neighbour to talk, wherever they are', () => {
  for (let i = 0; i < 6; i++) { const s = W.newWorld(), m = Sim.newMind(), minds = {}; run(s, m, 20 * i, minds); Sim.order(m, { kind: 'visit', open: 'talk', who: 'bunny' }); let met = false; for (let t = 0; t < 900 && !met; t++) met = Sim.step(s, m, minds, 0.05).some(e => e.what === 'visit' && e.open === 'talk'); assert.ok(met); const f = s.folk[0]; assert.ok(Math.abs(f.x - s.animal.x) + Math.abs(f.y - s.animal.y) <= 1); }
});

test('favours: coins, friendship, and selling never gives away what was asked for', () => {
  const s = W.newWorld(), f = s.folk[0], had = s.coins; assert.equal(L.doFavour(s, f), null); s.basket = { carrot: 4, shell: 1 }; assert.equal(L.sellGoods(s), 2 + FINDS.shell.sells); assert.deepEqual(s.basket, { carrot: 3 });
  const r = L.doFavour(s, f); assert.equal(s.coins, had + 10 + r.coins); assert.deepEqual(s.basket, {}); assert.equal(L.hearts(f), 1); assert.ok(s.store[r.present]);
  L.chat(s, f); const n = f.friend; L.chat(s, f); assert.equal(f.friend, n, 'one a day');
});

test('what somebody asks for can always be got', () => {
  for (let i = 0; i < 300; i++) { const s = W.newWorld(); s.folk[0].favour = null; s.mins += 1440 * (1 + i % 9); L.newDay(s); const w = s.folk[0].favour.want; assert.ok(w in GOODS); if (w in FINDS) assert.ok(Object.values(s.finds).includes(w), w); for (const k in s.finds) assert.ok(P.findPath(s, me(s), [k.split(',').map(Number)]), 'find at ' + k); }
});

test('near a wall, things land inside; well clear of it they stay out; and they start off somewhere allowed', () => {
  const s = W.newWorld(), at = (t, x, y) => W.settle(s, t, 0, [x, y]), inn = p => W.indoors(s, ...p);
  for (const t of ['lamp', 'lantern', 'chair']) { assert.ok(inn(at(t, 5.5, 8.3)), t); assert.ok(inn(at(t, 10.3, 6.5)), t); assert.deepEqual(at(t, 5.5, 11.5), [5, 11]); assert.deepEqual(at(t, 5.2, 5.9), [5, 5]); }
  for (const t in ITEMS) if (!ITEMS[t].fixed) { const p = W.freeSpot(s, t), c = W.settle(s, t, 0, p); assert.equal(W.cantPlace(s, t, ...c, 0), null, t); assert.equal(W.indoors(s, ...c), !ITEMS[t].outdoor, t); }
});

test('the shop always has something the cottage needs, until it needs nothing', () => {
  const s = W.newWorld(); assert.deepEqual(s.items.filter(i => W.indoors(s, i.x, i.y)).map(i => i.type), ['bed']);
  for (let i = 0; i < 40 && L.wanted(s).length; i++) { const t = L.nextBuy(s); assert.ok(t); assert.ok(L.wanted(s).slice(0, 3).every(w => s.stock.includes(w))); s.coins = 999; L.buy(s, t); s.mins += 1440; L.newDay(s); } assert.equal(L.wanted(s).length, 0); assert.equal(s.stock.length, 6);
});

test('every letter gives its present', () => {
  for (const id in L.LETTERS) { const s = W.newWorld(), was = W.save(s); s.mail = id; assert.ok(L.openMail(s).say); assert.equal(s.mail, null); assert.notEqual(W.save(s), was); }
});

test('while the game is shut: damp beds grow, and a new date is a new morning', () => {
  const s = W.newWorld(); s.beds['9,12'] = { crop: 'pumpkin', grown: 0, wet: 5 }; s.saved = 0; assert.deepEqual(Sim.whileAway(s, 24 * 3600e3 * 2), ['carrot']); assert.equal(s.beds['9,12'].grown, 5); assert.equal(s.beds['10,10'].grown, 2.6); assert.equal(s.day, 2); assert.equal(L.hourOf(s), 7);
  const t = W.newWorld(), noon = new Date(2026, 5, 1, 12).getTime(); t.saved = noon; Sim.whileAway(t, noon + 600e3); assert.equal(t.day, 1, 'same day: carry on');
});

test('the note always says what to do, all the way through', () => {
  const s = W.newWorld(); for (const did of ['mail', 'water', 'pick', 'met', 'favour', 'shop', 'decor', 'slept']) { for (const mode of ['live', 'build', 'decor', 'bag']) assert.ok(note(s, { mode, speed: 1 })?.say, did + ' in ' + mode); s.did[did] = 1; if (did === 'mail') s.mail = null; if (did === 'shop') s.store.chair = 1; }
  assert.equal(learning(s), false); s.folk[0].favour = null;
  // After that there is always something to suggest, right through a day and a night.
  const seen = new Set(), ui = { mode: 'live', speed: 1 }, next = () => { const n = note(s, ui); assert.ok(n.text && n.say); seen.add(n.icon); return n; };
  assert.match(next().text, /thirsty/); s.beds['10,10'].wet = 9; assert.match(next().text, /haven’t seen/); s.folk[0].visited = s.day; assert.match(next().text, /something new/); s.store = {}; assert.match(next().text, /could do with a round rug/); s.coins = 0; s.basket = { tomato: 9 }; assert.match(next().text, /bag/); s.basket = {}; for (const b of Object.values(s.beds)) Object.assign(b, { crop: 'carrot', grown: 0, wet: 14 }); assert.match(next().text, /Saving for a round rug/); s.stock = []; assert.match(next().text, /everything/); s.mins = 23 * 60; assert.match(next().say, /bed/); s.items = []; next(); assert.ok(seen.size >= 4, [...seen].join());
  for (const want in GOODS) { s.folk[0].favour = { want, n: 1 }; assert.ok(note(s, { mode: 'live', speed: 1 })?.say, want); }
});

test('a save comes back the same, an old home moves into the village, and rubbish does not load', () => {
  const s = W.newWorld('westie', 'Pip'); assert.deepEqual(W.load(W.save(s)), JSON.parse(W.save(s))); assert.equal(W.load('{}'), null); assert.equal(W.load(null), null);
  const { floors, edges, items, beds } = s, old = { v: 1, coins: 77, mins: 3000, nextId: 40, wish: 'play', wishes: 2, animal: { kind: 'bunny', name: 'Dot', x: 7, y: 9, needs: { food: 1 } }, floors: {}, edges, items, beds, basket: { carrot: 2 } };
  const t = W.load(JSON.stringify(old)); assert.equal(t.coins, 77); assert.equal(t.items.length, items.length); assert.equal(t.basket.carrot, 2); assert.equal(t.folk[0].kind, 'fox'); assert.ok(t.mail && t.stock.length); assert.equal(t.wish, undefined); assert.ok(floors);
});

test('nobody walks on water, and the bridge joins the village up', () => {
  const s = W.newWorld(); assert.ok(W.blocked(s, STREAM, 10)); assert.ok(!W.blocked(s, STREAM, 17)); assert.ok(P.findPath(s, me(s), [[32, 14]]));
});

test('rain waters the garden, and every season comes round', () => {
  const wet = [...Array(56).keys()].map(d => d + 1).filter(L.showers); assert.ok(wet.length > 8 && wet.length < 28 && wet[0] > 2 && wet[0] < 8);
  const s = W.newWorld(), [from] = L.showers(wet[0]); s.day = wet[0]; s.mins = ((wet[0] - 1) * 24 + from + 1) * 60; assert.equal(L.raining(s), 1); s.beds['10,10'].wet = 0; Sim.step(s, Sim.newMind(), {}, 0.05); assert.ok(s.beds['10,10'].wet > 13);
  assert.deepEqual([1, 8, 15, 22, 29].map(d => L.seasonOf({ mins: ((d - 1) * 24 + 12) * 60 })), ['spring', 'summer', 'autumn', 'winter', 'spring']);
});

test('a home saved before the stream was there loads with nothing and nobody left in it', () => {
  const s = W.newWorld(); s.finds = { [`${STREAM},5`]: 'shell', '8,19': 'gem' }; Object.assign(s.folk[0], { x: STREAM, y: 9 }); s.animal.x = STREAM; s.animal.y = 20;
  const t = W.load(W.save(s)); assert.deepEqual(t.finds, { '8,19': 'gem' }); for (const a of [t.animal, t.folk[0]]) { assert.ok(!W.blocked(t, a.x, a.y)); assert.ok(P.findPath(t, [a.x, a.y], [[8, 17]])); }
});
