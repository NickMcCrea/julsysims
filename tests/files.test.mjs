import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ITEMS, CROPS, FINDS, DISHES, FLOORS, ANIMALS } from '../src/catalog.js';

const at = n => JSON.parse(fs.readFileSync(`assets/sprites/${n}.json`, 'utf8')).at;

test('everything in the catalogue has been drawn', () => {
  const all = { ...at('furniture'), ...at('garden'), ...at('house'), ...at('village'), ...at('nature'), ...at('cottage'), ...at('extras'), ...at('harvest') }, need = [];
  for (const [k, t] of Object.entries(ITEMS)) if (t.faces === 0) need.push(k); else for (let i = 0; i < (t.faces ?? 4); i++) need.push(`${k}/${i}`, `${k}~/${i}`);
  for (const f in FINDS) need.push(`${f}/0`, `${f}~/0`); for (const d in DISHES) need.push(`${d}/0`); for (let i = 0; i < 4; i++) need.push(`mailbox_full/${i}`, `feast/${i}`);
  for (const c in CROPS) need.push(`${c}/0`, `${c}/1`, `${c}/2`);
  for (const [f, t] of Object.entries(FLOORS)) for (let i = 0; i < t.turns; i++) need.push(`floor_${f}/${i}`);
  for (const st of ['home', 'blue', 'shop', 'log', 'plum']) for (const p of ['wall', 'wall2', 'window', 'door']) need.push(`${st}_${p}/0`, `${st}_${p}/1`);
  // Shadows are saved as name/turn~
  assert.deepEqual(need.map(n => n.replace(/~(\/\d)$/, '$1~')).filter(n => !(n in all)), []);
});

test('every animal has the same poses', () => {
  const want = Object.keys(at('bunny')); for (const a in ANIMALS) assert.deepEqual(Object.keys(at(a)), want, a);
});

test('the offline list has every file the game uses', () => {
  const sw = fs.readFileSync('sw.js', 'utf8'), list = [...sw.matchAll(/'\.\/([^']+)'/g)].map(m => m[1]);
  const have = ['index.html', 'manifest.webmanifest', ...['src', 'assets/sprites', 'assets/fonts', 'assets/icons'].flatMap(d => fs.readdirSync(d).map(f => `${d}/${f}`))].filter(f => !f.endsWith('.txt'));
  assert.deepEqual(list.sort(), have.sort());
});
