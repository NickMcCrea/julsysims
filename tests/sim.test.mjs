import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../src/catalog.js';
import * as W from '../src/world.js';
import * as P from '../src/path.js';
import * as Sim from '../src/sim.js';
import { WISHES, makeWish, granted, nextStep, REWARD } from '../src/wishes.js';

const run = (s, m, secs) => { const out = []; for (let t = 0; t < secs; t += 0.05) out.push(...Sim.step(s, m, 0.05)); return out; };
const use = (s, type, n = 0) => { const it = s.items.find(i => i.type === type); return { kind: 'use', id: it.id, use: ITEMS[type].uses[n] }; };
const content = s => { for (const n in s.animal.needs) s.animal.needs[n] = 80; };

test('everything in the starter house can be reached', () => {
  const s = W.newWorld();
  for (const it of s.items) if (ITEMS[it.type].uses) assert.ok(P.findPath(s, [s.animal.x, s.animal.y], P.besides(s, W.tilesOf(it)).flat()), it.type);
});

test('walls stop you and doors let you through', () => {
  const s = W.newWorld(); s.edges = {}; s.items = []; s.beds = {};
  assert.equal(P.findPath(s, [5, 5], [[5, 3]]).length, 2);
  assert.equal(W.buildRoom({ ...s, coins: 999 }, 4, 4, 6, 6, 'wood'), null);
  assert.equal(P.findPath(s, [5, 5], [[5, 3]]), null);
  s.edges['4,4,n'] = 'door';
  assert.equal(P.findPath(s, [5, 5], [[5, 3]]).length, 4);
});

test('money: everything sells for what it cost, and you cannot overspend', () => {
  const s = W.newWorld(), had = s.coins;
  const it = W.place(s, 'bed', 12, 10); assert.equal(s.coins, had - ITEMS.bed.price); W.sell(s, it); assert.equal(s.coins, had);
  assert.ok(W.putEdge(s, '12,12,n', 'wall')); assert.ok(W.putEdge(s, '12,12,n', 'door')); W.takeEdge(s, '12,12,n'); assert.equal(s.coins, had);
  s.coins = 5; assert.equal(W.place(s, 'bed', 12, 10), null); assert.equal(s.coins, 5);
});

test('things cannot overlap, leave the lot, or straddle a wall', () => {
  const s = W.newWorld(); s.coins = 999;
  assert.ok(W.cantPlace(s, 'sofa', 17, 12, 0)); assert.equal(W.cantPlace(s, 'sofa', 17, 12, 1), null);
  W.putEdge(s, '13,12,w', 'wall'); assert.ok(W.cantPlace(s, 'sofa', 12, 12, 0));
  W.place(s, 'chair', 15, 12); assert.ok(W.cantPlace(s, 'table', 15, 12, 0));
});

test('using something walks there, fills the need and stops', () => {
  const s = W.newWorld(), m = Sim.newMind(); content(s); s.animal.needs.wash = 20;
  Sim.order(m, use(s, 'bath')); const out = run(s, m, 60);
  assert.ok(out.some(e => e.what === 'done')); assert.ok(s.animal.needs.wash > 90);
});

test('landing exactly on a tile a frame early does not hang', () => {
  const s = W.newWorld(), m = Sim.newMind();
  m.doing = { job: { kind: 'go', x: 7, y: 9 }, busy: false, left: 1 }; m.at = [7, 9]; m.way = [[7, 9]];
  Sim.step(s, m, 0.001); assert.equal(m.doing, null);
});

test('left alone it looks after itself', () => {
  const s = W.newWorld(), m = Sim.newMind();
  for (let h = 0; h < 72; h++) { run(s, m, 60); for (const n in s.animal.needs) assert.ok(s.animal.needs[n] > 0, `${n} ran out in hour ${h}`); }
});

test('plant, water, pick, and sell or eat it', () => {
  const s = W.newWorld(), m = Sim.newMind(); content(s);
  Sim.order(m, Sim.bedJob(s, 9, 12, 'carrot')); run(s, m, 25); assert.equal(s.beds['9,12'].crop, 'carrot');
  assert.equal(Sim.bedJob(s, 9, 12), null, 'damp enough to finish: no watering');
  s.beds['9,12'].wet = 0; const g = s.beds['9,12'].grown; run(s, m, 10); assert.equal(s.beds['9,12'].grown, g, 'dry soil: no growing');
  Sim.order(m, Sim.bedJob(s, 9, 12)); run(s, m, 20); assert.ok(s.beds['9,12'].wet > 0);
  s.beds['9,12'].grown = 99; content(s); Sim.order(m, Sim.bedJob(s, 9, 12)); run(s, m, 20); assert.equal(s.basket.carrot, 4);
  assert.ok(W.eatVeg(s, 3)); assert.equal(W.sellBasket(s), 2); assert.deepEqual(s.basket, {});
});

test('a wall built in its path makes it think again, never walk through', () => {
  const s = W.newWorld(), m = Sim.newMind(); content(s); s.coins = 999;
  Sim.order(m, use(s, 'fridge')); run(s, m, 0.3); W.putEdge(s, '6,8,n', 'wall');
  assert.ok(run(s, m, 3).some(e => e.what === 'cant-reach')); assert.ok(s.animal.y >= 8);
});

test('a room is built whole or not at all, and pays for itself exactly', () => {
  const s = W.newWorld(); W.eachTile(12, 10, 14, 12, (x, y) => { s.floors[W.key(x, y)] = 'carpet'; }); s.coins = 39;
  const n = Object.keys(s.edges).length; assert.equal(W.buildRoom(s, 12, 10, 14, 12, 'wood'), null); assert.equal(Object.keys(s.edges).length, n + 12); assert.equal(s.coins, 0);
  s.coins = 5; const was = W.save(s); assert.ok(W.buildRoom(s, 1, 12, 3, 14, 'wood')); assert.equal(W.save(s), was);
});

test('stopping a feast halfway wastes no food; finishing it uses three', () => {
  const s = W.newWorld(), m = Sim.newMind(); content(s); s.coins = 500; W.place(s, 'stove', 5, 6); s.basket = { carrot: 4, pumpkin: 2 };
  Sim.order(m, use(s, 'stove')); run(s, m, 15); assert.ok(m.doing.busy); Sim.finish(m); assert.equal(s.basket.carrot, 4);
  Sim.order(m, use(s, 'stove')); run(s, m, 45); assert.deepEqual(s.basket, { carrot: 1, pumpkin: 2 });
});

test('the garden grows while the game is shut, only while damp, and needs do not move', () => {
  const s = W.newWorld(); s.beds['9,12'] = { crop: 'pumpkin', grown: 0, wet: 5 }; s.saved = 0; const needs = { ...s.animal.needs };
  assert.deepEqual(Sim.whileAway(s, 24 * 3600e3), ['carrot']); assert.equal(s.beds['9,12'].grown, 5); assert.equal(s.beds['10,10'].grown, 2.6); assert.deepEqual(s.animal.needs, needs);
  delete s.saved; assert.deepEqual(Sim.whileAway(s, 1e12), []);
});

test('wishes: a few to start, then one a day', () => {
  const s = W.newWorld(), had = s.coins; assert.equal(makeWish(s, 'mon'), 'cuddle'); assert.equal(granted(s, { what: 'picked' }, 'mon'), null);
  assert.equal(granted(s, { what: 'cuddle' }, 'mon'), 'cuddle'); assert.equal(s.coins, had + REWARD); assert.equal(makeWish(s, 'mon'), 'play');
  s.wishes = 7; s.wish = null; assert.equal(makeWish(s, 'mon'), null); assert.ok(makeWish(s, 'tue'));
});

test('every wish says what to do next', () => {
  const s = W.newWorld(); s.coins = 999; for (const t of ['pond', 'stove', 'tv', 'sofa']) assert.ok([...Array(18 * 16).keys()].some(i => W.place(s, t, i % 18, i / 18 | 0)));
  s.basket = { carrot: 3 };
  for (const w in WISHES) for (const mode of ['live', 'build', 'buy', 'garden']) { s.wish = w; assert.ok(nextStep(s, { mode, speed: 1 })?.say, w + ' in ' + mode); }
});

test('content and left alone, a westie finds things it likes to do', () => {
  const s = W.newWorld(), m = Sim.newMind(), seen = new Set();
  for (let i = 0; i < 12 * 60 * 20; i++) { content(s); s.mins = 600; Sim.step(s, m, 0.05); if (m.doing) seen.add(m.doing.job.use?.id ?? (m.doing.job.dash ? 'dash' : 'walk')); }
  assert.ok(seen.size >= 3, [...seen].join());
});

test('a save comes back the same, and rubbish does not', () => {
  const s = W.newWorld('fox', 'Pip'); assert.deepEqual(W.load(W.save(s)), s);
  assert.equal(W.load('{}'), null); assert.equal(W.load(null), null);
});
