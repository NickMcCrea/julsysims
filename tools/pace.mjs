// How long does the game last? A pretend player does whatever the pink note says, and says when things happened.
// node tools/pace.mjs [days] [runs]. Minutes are real ones: walking and waiting as played, plus time to read and tap.
import * as W from '../src/world.js'; import * as Sim from '../src/sim.js'; import * as L from '../src/life.js'; import * as C from '../src/cottage.js';
import { note } from '../src/goals.js'; import { ITEMS, CROPS, DISHES, GOODS } from '../src/catalog.js'; import { byType } from '../src/village.js';
const DAYS = +(process.argv[2] ?? 30), RUNS = +(process.argv[3] ?? 1), TAP = 2, CARD = 7;

function play(log) {
  const s = W.newWorld(), m = Sim.newMind(), minds = {}, ui = { mode: 'live', speed: 1 }; let real = 0, stuck = 0, last = '', first = {}; const count = {};
  const say = t => log && console.log(`${(real / 60).toFixed(0).padStart(4)} min  day ${String(s.day).padStart(2)}  🪙 ${String(s.coins).padStart(4)}  ${t}`), once = (k, t) => { if (!first[k]) { first[k] = real / 60; say(t); } };
  const busy = () => m.doing || m.jobs.length;
  const run = secs => { let left = secs; const waiting = !busy(); while (left > 0) { for (const e of Sim.step(s, m, minds, 0.05, ui.speed)) react(e); real += 0.05; left -= 0.05; if (!busy() && !waiting) break; } };
  function shop() {
    real += CARD; L.sellGoods(s); for (let g; (g = L.goal(s)) && s.coins >= g.price;) { if (g.step) { if (C.hire(s, g.step.id)) break; once('hire' + g.step.id, 'pays for the ' + g.name); } else L.buy(s, g.item); real += TAP; }
  }
  function react(e) {
    if (e.what === 'cant-reach') { count['can’t reach'] = (count['can’t reach'] ?? 0) + 1; }
    if (e.what === 'bite' && Math.random() < 0.8) { const g = Sim.scoop(s, m); if (g.first) once('pond' + g.who, 'meets the ' + g.who); }
    if (e.what === 'cooked' && e.first) once('dish' + e.dish, 'cooks ' + e.dish);
    if (e.what !== 'visit') return; real += CARD;
    if (e.open === 'mail') L.openMail(s); if (e.open === 'shop') shop(); if (e.open === 'party') { const f = L.party(s)?.name; if (L.joinIn(s)) say('goes to the ' + f); }
    if (e.open === 'talk') { const f = s.folk.find(f => f.kind === e.who), was = L.hearts(f); if (!f.met && f.home !== 'next') say('meets ' + f.name); f.met = 1; s.did.met = 1; f.visited = s.day; if (L.canGive(s, f)) L.doFavour(s, f); L.chat(s, f); if (L.hearts(f) > was) say(`${f.name}: ${L.hearts(f)} hearts`); for (const d of L.learn(s)) say('learns ' + d); }
  }
  while (s.day <= DAYS) {
    if (s.fresh) { say(s.fresh.no ? 'NO ROOM for the ' + s.fresh.id : `the ${s.fresh.id} is up`); s.fresh = null; real += CARD; }
    const full = L.fullPage(s); if (full) { L.collect(s, full); say('fills the page: ' + full); }
    const n = note(s, ui), a = n.at, was = JSON.stringify([s.mins, s.coins, s.basket]); count[n.text.replace(/\d+/g, '#')] = (count[n.text.replace(/\d+/g, '#')] ?? 0) + 1;
    if (!busy()) {
      real += TAP; ui.speed = 1;
      // put out what she's bought, wherever it fits
      for (const t in s.store) for (let turn = 0; turn < 2 && s.store[t]; turn++) { const p = W.freeSpot(s, t); if (!p) { L.sellBack(s, t); break; } if (!W.place(s, t, ...W.settle(s, t, 0, p), 0)) L.sellBack(s, t); s.did.decor = 1; real += CARD; }
      if (!a) ui.speed = 3;
      else if (a.el) ui.speed = 3;
      else if (a.find) Sim.order(m, { kind: 'find', x: +a.find.split(',')[0], y: +a.find.split(',')[1] });
      else if (a.folk) Sim.order(m, { kind: 'visit', open: 'talk', who: a.folk });
      else if (a.bed) { const [x, y] = a.bed.split(',').map(Number), ask = n.say.match(/plant some/) && s.folk.map(f => f.favour?.want).find(w => w in CROPS && !Object.values(s.beds).some(b => b.crop === w)), can = Object.keys(CROPS).filter(c => L.inSeason(s, CROPS[c]) && s.coins >= CROPS[c].seed), new_ = can.find(c => !s.grown[c]); Sim.order(m, Sim.bedJob(s, x, y, ask || (s.did.pick ? new_ ?? can[Math.floor(Math.random() * can.length)] : 'carrot')) ?? { kind: 'go', x: 6, y: 12 }); }
      else if (a.item) { const it = a.item, t = ITEMS[it.type], open = t.opens ?? (it.type === 'picnic' && L.party(s) ? 'party' : null); if (open) Sim.order(m, { kind: 'visit', open, id: it.id }); else { const use = t.uses[0], f = s.folk.find(f => L.canGive(s, f) === false && f.favour?.want in DISHES && L.canCook(s, f.favour.want)); Sim.order(m, { kind: 'use', id: it.id, use, ...(use.id === 'cook' ? { dish: s.recipes.find(d => !s.cooked[d] && L.canCook(s, d)) ?? f?.favour.want } : {}) }); } }
    }
    run(busy() ? 90 : 5); if (JSON.stringify([s.mins, s.coins, s.basket]) === was) { if (++stuck > 50) { say('STUCK: ' + n.text + ' / ' + n.say); return; } } else stuck = 0;
  }
  const book = Object.keys(L.PAGES).map(p => `${p} ${L.onPage(s, p)}/${L.PAGES[p].all.length}`).join(', '); say('the end. ' + book + '; hearts ' + s.folk.map(L.hearts).join(' ') + '; still wants ' + L.wanted(s).join(' '));
  if (log) console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 14).map(c => c.reverse().join('× ')).join('\n')); return real / 60;
}
for (let i = 0; i < RUNS; i++) play(true);
