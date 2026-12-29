// Puts it together: the screens and buttons, taps and drags, the save, and the loop.
import { ITEMS, CROPS, FLOORS, NEEDS, ANIMALS, EDGES, BED_PRICE } from './catalog.js';
import * as W from './world.js';
import * as Sim from './sim.js';
import * as View from './view.js';
import { loadSheets, icon, has } from './sprites.js';
import * as Snd from './audio.js';
import { WISHES, REWARD, makeWish, granted, seedFacts, nextStep, learning } from './wishes.js';

const $ = id => document.getElementById(id), SAVE = 'julsysims', canvas = $('c');
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
let s = null, m = Sim.newMind(), mode = 'live', playing = false, speed = 1, time = 0;
let tool = null, turn = 0, carry = null, drag = null, hover = null, ghost = null, undo = null;       // building. ghost: where a touch has put the preview, on the map

// ---------- save ----------
const keep = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: play on without */ } } };
const saveNow = () => { if (playing) { s.saved = Date.now(); keep.set(SAVE, W.save(s)); } };
setInterval(saveNow, 5000); addEventListener('pagehide', saveNow); document.addEventListener('visibilitychange', () => document.hidden && saveNow());

// ---------- messages ----------
let toastT; function toast(t) { $('toast').textContent = t; $('toast').classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('show'), 2000); }
const no = t => { toast(t); Snd.sfx('no'); };
function menu(px, py, title, options) {
  const b = $('menu'); b.replaceChildren(el('b', '', title));
  for (const [ic, name, fn] of options) { const o = el('button', '', `<span>${ic}</span>${name}`); o.onclick = () => { hideMenu(); Snd.sfx('tap'); fn(); }; b.append(o); }
  b.hidden = false; const r = b.getBoundingClientRect();
  b.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, px - r.width / 2)) + 'px'; b.style.top = Math.max(70, Math.min(innerHeight - r.height - 170, py - r.height - 14)) + 'px';
}
// What to do, in four lines. Shown when a new home starts and from the ❓ button.
function showHelp(first = false) {
  const n = s.animal.name.replace(/[<&]/g, ''), rows = [['💗', `Look after ${n}`, `Tap ${n} for a cuddle. Tap anything in the house and ${n} will go and use it.`], ['🌱', 'Grow a garden', 'Tap a veg bed to plant seeds. 💧 means it needs water, 🧺 means it’s ready to pick.'], ['🪙', 'Earn coins', 'Sell what you pick from the basket in Garden, and do what the pink note asks.'], ['🛋️', 'Make it lovely', 'Spend coins on furniture in Buy, and draw new rooms in Build.']];
  $('card').innerHTML = `<h2>${first ? `Welcome home, ${n}!` : 'How to play'}</h2>${rows.map(r => `<div><i>${r[0]}</i><p><b>${r[1]}</b>${r[2]}</p></div>`).join('')}<p class="end">Drag to look around, pinch to zoom.<br>There’s no rush, and you can’t get it wrong.</p><button class="big">${first ? 'Show me' : 'Got it'}</button>`;
  $('help').hidden = false; $('card').querySelector('button').onclick = () => { $('help').hidden = true; Snd.unlock(); Snd.sfx('tap'); };
}
const hideMenu = () => { $('menu').hidden = true; };

// ---------- the tray along the bottom ----------
const building = () => mode === 'build' || mode === 'buy';
const putDown = () => { tool = carry = drag = hover = ghost = null; };
/** Do something to the house, remembering how it was so it can be undone. */
function change(fn) { const was = W.save(s), out = fn(); if (W.save(s) !== was) undo = was; $('undo').hidden = !undo; View.changed(); return out; }
function setMode(k) { mode = k; putDown(); if (!building()) undo = null; $('undo').hidden = !undo; hideMenu(); for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.m === k); fillTray(); }
function choose(t) { tool = tool && JSON.stringify(tool) === JSON.stringify(t) ? null : t; carry = hover = ghost = null; Snd.sfx('tap'); fillTray(); }
function card(pic, name, price, t, cls = '') {
  const b = el('button', 'card ' + cls); b.append(has(pic) ? icon(pic, 56) : el('i', '', pic), el('span', '', name), el('small', '', price === null ? '&nbsp;' : `🪙 ${price}${t.f ? ' a tile' : ''}`));
  b.classList.toggle('on', !!tool && JSON.stringify(tool) === JSON.stringify(t)); b.onclick = () => choose(t); return b;
}
function fillTray() {
  const t = $('tray'), at = t.dataset.mode === mode ? t.scrollLeft : 0; t.replaceChildren(); t.dataset.mode = mode; t.className = mode;
  if (mode === 'live') for (const n in NEEDS) { const b = el('div', 'need', `<span>${NEEDS[n].icon} ${NEEDS[n].name}</span><div class="bar"><i></i></div>`); b.dataset.n = n; t.append(b); }
  if (mode === 'build') {
    for (const f in FLOORS) t.append(card(`floor_${f}/0`, f === 'path' ? 'Path' : FLOORS[f].name + ' room', FLOORS[f].price, f === 'path' ? { k: 'floor', f } : { k: 'room', f }));
    t.append(card('wall/0', 'Wall', EDGES.wall.price, { k: 'edge', e: 'wall' }), card('door/0', 'Doorway', EDGES.door.price, { k: 'edge', e: 'door' }), card('window/0', 'Window', EDGES.window.price, { k: 'edge', e: 'window' }), card('🧽', 'Rub out', null, { k: 'rub' }));
  }
  if (mode === 'buy') for (const k in ITEMS) t.append(card(ITEMS[k].faces === 0 ? k : k + '/0', ITEMS[k].name, ITEMS[k].price, { k: 'item', type: k }));
  if (mode === 'garden') {
    const n = W.basketWorth(s), sell = el('button', 'card sell', `<i>🧺</i><span>${Object.entries(s.basket).map(([k, v]) => CROPS[k].icon + v).join(' ') || 'Empty'}</span><small>${n ? 'Sell 🪙 ' + n : 'Basket'}</small>`);
    sell.disabled = !n; sell.onclick = () => { toast(`Sold for 🪙 ${W.sellBasket(s)}`); Snd.sfx('coins'); happened({ what: 'sold' }); fillTray(); }; t.append(sell, card('soil_dry', 'Veg bed', BED_PRICE, { k: 'dig' }));
    for (const k in CROPS) t.append(card(`${k}/2`, CROPS[k].name, CROPS[k].seed, { k: 'seed', crop: k }));
  }
  t.scrollLeft = at; hint();
}
function hint() {
  const k = carry ? 'carry' : tool?.k ?? mode, thing = carry || tool?.k === 'item';
  $('turn').hidden = !thing; $('put').hidden = !(thing && ghost); $('drop').hidden = !(tool || carry); $('hint').hidden = !!(thing && ghost);
  $('hint').textContent = { live: '', build: 'Pick something to build', buy: 'Pick something, or tap a thing you own', garden: 'Tap a veg bed to plant, water or pick', room: 'Drag out a room, walls and all', floor: 'Drag to lay the path', edge: tool?.e === 'wall' ? 'Drag to draw a wall' : 'Tap a wall', rub: 'Tap what to take away', item: 'Tap where it should go', carry: 'Tap where it should go', dig: 'Tap some grass', seed: tool?.crop && seedFacts(tool.crop) }[k] ?? '';
}
let shown = '';
function syncTop() {
  const h = Math.floor(s.mins / 60 % 24), q = Math.floor(s.mins % 60 / 10) * 10, now = `${s.coins}|${h}|${q}|${speed}|${mode}`;
  if (now !== shown) { shown = now; $('coins').textContent = s.coins; $('clock').textContent = `Day ${Math.floor(s.mins / 1440) + 1} · ${h % 12 || 12}:${String(q).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`; $('speed').textContent = building() ? '⏸' : speed + '×'; }
  if (mode === 'live') for (const b of $('tray').children) { const v = s.animal.needs[b.dataset.n], i = b.querySelector('i'); i.style.width = v + '%'; i.style.background = v > 55 ? '#6fcf6a' : v > 28 ? '#ffc93c' : '#ff6a5a'; }
  const v = W.save && Sim.mood(s); $('mood').textContent = v > 65 ? '😊' : v > 40 ? '🙂' : v > 22 ? '😕' : '😢';
  const w = s.wish ? `${WISHES[s.wish].icon} ${WISHES[s.wish].text(s.animal.name)}` : '', how = w && step?.say ? step.say : '';
  if ($('wish').dataset.now !== w + how) { $('wish').dataset.now = w + how; $('wish').replaceChildren(w, el('small', '')); $('wish').lastChild.textContent = how; $('wish').hidden = !w; }
  const look = learning(s) && step?.at?.el ? document.querySelector(step.at.el) : null; for (const e of document.querySelectorAll('.look')) if (e !== look) e.classList.remove('look'); look?.classList.add('look');
  const jobs = [...(m.doing && !m.doing.auto ? [m.doing.job] : []), ...m.jobs], sig = JSON.stringify(jobs);
  if ($('jobs').dataset.sig !== sig) { $('jobs').dataset.sig = sig; $('jobs').replaceChildren(...jobs.map((j, i) => { const b = el('button', 'job', j.kind === 'go' ? '🐾' : j.use?.icon ?? { water: '💧', plant: '🌱', pick: '🧺' }[j.what]); b.title = 'Never mind this one'; b.onclick = () => { Sim.cancel(m, m.doing?.auto ? i + 1 : i); Snd.sfx('take'); }; return b; })); }
}

// ---------- taps ----------
const ask = job => { if (Sim.order(m, job)) Snd.sfx('tap'); else no(`${s.animal.name} has plenty to do`); };
/** What to do next for the wish, and what to point at. */
let step = null;
function guide() {
  const jobs = [...(m.doing ? [m.doing.job] : []), ...m.jobs], w = s.wish, want = { water: 'water', plant: 'plant', pick: 'pick' }[w];
  const busy = jobs.some(j => want ? j.what === want : j.kind === 'use' && WISHES[w]?.hit({ what: 'done', job: j }));
  return nextStep(s, { mode, tool: tool || carry, ghost, menu: !$('menu').hidden, busy, speed });
}
let petted = -99;
function cuddle() {
  const spot = () => (m.at ?? [s.animal.x, s.animal.y]).map(v => v + 0.5), asleep = m.doing?.busy && m.doing.job.use?.pose === 'sleep';
  for (let i = 0; i < 3; i++) setTimeout(() => { const [x, y] = spot(); View.float('💗', x + (i - 1) * 0.3, y - (i - 1) * 0.3, 1.2); }, i * 170);
  Snd.sfx('happy'); if (time - petted > 20) { petted = time; s.animal.needs.fun = Math.min(100, s.animal.needs.fun + 12); }
  if (!asleep) { if (m.doing?.auto && !m.doing.busy) { Sim.finish(m); m.whims = []; } m.joyUntil = time + 2; m.idle = -2; if (!m.doing) m.facing = (4 - View.cam.rot) % 4; }
  happened({ what: 'cuddle' });
}
const today = () => new Date().toDateString();
function happened(e) {
  const id = granted(s, e, today()); if (!id) return;
  m.joyUntil = time + 3; toast(`${s.animal.name} loved that! 🪙 ${REWARD}`); Snd.sfx('pick'); setTimeout(() => { if (s) makeWish(s, today()); }, 2600);
}
function tap(px, py, touch = false) {
  if (!$('menu').hidden) return hideMenu();
  const [x, y] = View.toMap(px, py).map(Math.floor), bed = View.pick(s, px, py, b => b.bed)?.bed ?? (W.key(x, y) in s.beds ? W.key(x, y) : null);
  if (mode === 'live' || (mode === 'garden' && !tool)) {
    if (View.petAt(s, m, px, py, time)) return cuddle();
    if (bed) return tapBed(bed, px, py);
    const it = View.pickItem(s, px, py), uses = it && ITEMS[it.type].uses;
    if (uses?.length === 1) { if (uses[0].needs > W.veg(s)) return no(`Needs ${uses[0].needs} veg from the garden`); return ask({ kind: 'use', id: it.id, use: uses[0] }); }
    if (uses) return menu(px, py, ITEMS[it.type].name, uses.map(u => [u.icon, u.name + (u.needs ? ` (${u.needs} veg)` : ''), () => ask({ kind: 'use', id: it.id, use: u })]));
    if (W.onLot(x, y) && !W.blocked(s, x, y)) return ask({ kind: 'go', x, y });
    return;
  }
  if (mode === 'garden') {
    if (tool.k === 'dig') { const why = W.digBed(s, x, y); if (why) return no(why); Snd.sfx('dig'); return View.changed(); }
    if (!bed) return no('Seeds go in a veg bed'); return tapBed(bed, px, py, tool.crop);
  }
  if (carry || tool?.k === 'item') {
    // A finger hides what's under it, so a touch first shows the thing there; tapping it again (or the tick) puts it down.
    const type = carry?.type ?? tool.type, p = View.toMap(px, py), again = ghost && W.footprint(type, ...corner(type, turn, ghost), turn).some(t => t[0] === x && t[1] === y);
    if (touch && !again) { ghost = p; Snd.sfx('tap'); return hint(); }
    return putThing(touch ? ghost : p);
  }
  if (mode === 'buy') {
    const it = View.pickItem(s, px, py); if (!it) return;
    return menu(px, py, ITEMS[it.type].name, [['✋', 'Move', () => { stopUsing(it); carry = it; turn = it.turn; ghost = W.middle(W.tilesOf(it)).map(v => v + 0.5); View.changed(); fillTray(); }], ['🪙', `Sell for ${ITEMS[it.type].price}`, () => { stopUsing(it); change(() => W.sell(s, it)); Snd.sfx('coins'); }]]);
  }
  if (tool?.k === 'edge' && tool.e !== 'wall') {
    const e = View.pick(s, px, py, b => b.edge)?.edge ?? View.nearEdge(px, py); if (!e || !s.edges[e]) return no('That needs a wall to go in');
    if (!change(() => W.putEdge(s, e, tool.e))) return no('Not enough coins'); return Snd.sfx('put');
  }
  if (tool?.k === 'rub') {
    const e = View.pick(s, px, py, b => b.edge)?.edge ?? View.nearEdge(px, py, 0.18);
    if (change(() => (e && W.takeEdge(s, e)) || W.takeBed(s, x, y) || W.takeFloor(s, x, y))) Snd.sfx('take');
  }
}
function tapBed(k, px, py, crop = null) {
  const [x, y] = k.split(',').map(Number), b = s.beds[k], job = Sim.bedJob(s, x, y, crop); if (job) return ask(job);
  if (b.crop) { const left = CROPS[b.crop].hours - b.grown; return toast(`${CROPS[b.crop].name}: ready in about ${Math.ceil(left)} hour${left > 1 ? 's' : ''}`); }
  menu(px, py, 'Plant something', Object.entries(CROPS).map(([c, t]) => [t.icon, `${t.name} <small>🪙${t.seed} · ${t.hours}h · worth ${t.gives * t.sells}</small>`, () => ask(Sim.bedJob(s, x, y, c))]));
}
const stopUsing = it => { if (m.doing?.job.id === it.id) Sim.finish(m); };
function putThing(p) {
  const type = carry?.type ?? tool.type, [x, y] = corner(type, turn, p), why = !carry && s.coins < ITEMS[type].price ? 'Not enough coins' : W.cantPlace(s, type, x, y, turn, carry); if (why) return no(why);
  if (carry) { change(() => Object.assign(carry, { x, y, turn })); carry = null; } else { change(() => W.place(s, type, x, y, turn)); happened({ what: 'bought' }); }
  ghost = null; Snd.sfx('put'); View.changed(); fillTray();
}
/** The lowest corner of a thing whose middle is at a point on the map. */
function corner(type, t, [x, y]) { const ts = W.footprint(type, 0, 0, t), [mx, my] = W.middle(ts); return [Math.round(x - mx - 0.5), Math.round(y - my - 0.5)]; }

// ---------- drags: rooms, walls and paths are drawn, anything else moves the view ----------
const draws = () => mode === 'build' && (tool?.k === 'room' || tool?.k === 'floor' || (tool?.k === 'edge' && tool.e === 'wall'));
const clampTile = ([x, y]) => [Math.max(0, Math.min(17, Math.floor(x))), Math.max(0, Math.min(15, Math.floor(y)))];
function dragPlan() {
  if (!drag) return null; const a = drag.from, b = drag.to;
  if (tool.k === 'edge') {
    const [x0, y0, x1, y1] = [...a, ...b].map(Math.round), es = [];
    if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x++) es.push(`${x},${y0},n`); else for (let y = Math.min(y0, y1); y < Math.max(y0, y1); y++) es.push(`${x0},${y},w`);
    const edges = es.filter(e => W.sides(e).some(t => W.onLot(...t))); return { edges, ok: edges.filter(e => !s.edges[e]).length * EDGES.wall.price <= s.coins };
  }
  const rect = [...clampTile(a), ...clampTile(b)], cost = W[tool.k === 'room' ? 'roomCost' : 'pathCost'](s, ...rect, tool.f);
  $('hint').textContent = `${Math.abs(rect[2] - rect[0]) + 1} × ${Math.abs(rect[3] - rect[1]) + 1}  ·  🪙 ${cost}`; return { rect, ok: cost <= s.coins };
}
function endDrag() {
  const p = dragPlan(); drag = null; if (!p) return; hint();
  if (tool.k === 'room' && !moved) return toast('Drag across the ground to draw a room');
  if (!p.ok) return no('Not enough coins');
  if (p.edges) { const n = change(() => p.edges.filter(e => !s.edges[e] && W.putEdge(s, e, 'wall')).length); if (!n) return p.edges.length && no('A wall won’t go there'); }
  else if (tool.k === 'room') { const why = change(() => W.buildRoom(s, ...p.rect, tool.f)); if (why) return no(why); }
  else change(() => W.eachTile(...p.rect, (x, y) => W.putFloor(s, x, y, tool.f)));
  Snd.sfx('put');
}
const fingers = new Map(); let pinch = null, moved = false;
canvas.addEventListener('pointerdown', e => {
  Snd.unlock(); if (!playing) return; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, b: e.button });
  if (fingers.size === 1) { moved = false; if (draws() && e.button === 0) { const p = View.toMap(e.clientX, e.clientY); drag = { from: p, to: p }; } }
  else { drag = null; moved = true; pinch = null; hint(); }
});
canvas.addEventListener('pointermove', e => {
  hover = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; const f = fingers.get(e.pointerId); if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
  if (Math.hypot(f.x - f.x0, f.y - f.y0) > 8) { moved = true; hideMenu(); }
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (pinch) { View.zoomAt(d / pinch.d, mx, my); View.pan(mx - pinch.mx, my - pinch.my); } pinch = { d, mx, my }; }
  else if (drag) drag.to = View.toMap(e.clientX, e.clientY); else if (moved && fingers.size === 1) View.pan(dx, dy);
});
const lift = e => { Snd.unlock(); const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); pinch = null; if (e.type === 'pointercancel') { drag = null; return; } if (drag) endDrag(); else if (!moved && !fingers.size) tap(e.clientX, e.clientY, e.pointerType !== 'mouse'); };
// After a touch the browser sends a mouse click to whatever is now under the finger. If a menu has just opened there it would
// choose from it, so say we've dealt with the touch.
canvas.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (playing) View.zoomAt(Math.exp(-e.deltaY * 0.0012), e.clientX, e.clientY); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());
const turnIt = () => { turn = (turn + 1) % 4; Snd.sfx('tap'); }, spin = d => { View.spin(d); hideMenu(); Snd.sfx('tap'); };
addEventListener('keydown', e => {
  if (!playing || e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
  if (k === 'q') spin(-1); else if (k === 'e') spin(1); else if (k === 'r') turnIt(); else if (k === 'escape') { putDown(); hideMenu(); fillTray(); }
  else if (k.startsWith('arrow')) View.pan(...{ arrowleft: [60, 0], arrowright: [-60, 0], arrowup: [0, 60], arrowdown: [0, -60] }[k]); else if ('1234'.includes(k)) setMode(['live', 'build', 'buy', 'garden'][k - 1]);
});

// ---------- buttons ----------
for (const b of $('tabs').children) b.onclick = () => { Snd.unlock(); setMode(b.dataset.m); Snd.sfx('tap'); };
$('turn').onclick = turnIt; $('put').onclick = () => putThing(ghost); $('drop').onclick = () => { putDown(); View.changed(); Snd.sfx('take'); fillTray(); };
$('undo').onclick = () => { if (!undo) return; s = W.load(undo); undo = null; $('undo').hidden = true; if (m.doing?.job.id && !s.items.some(i => i.id === m.doing.job.id)) Sim.finish(m); putDown(); View.changed(); Snd.sfx('take'); fillTray(); };
$('purse').onclick = $('wish').onclick = () => { View.lookAt(...(m.at ?? [s.animal.x, s.animal.y]).map(v => v + 0.5)); Snd.sfx('tap'); }; $('left').onclick = () => spin(-1); $('right').onclick = () => spin(1);
$('walls').onclick = () => { View.cam.walls = { cut: 'up', up: 'low', low: 'cut' }[View.cam.walls]; toast({ cut: 'Walls: see inside', up: 'Walls: all up', low: 'Walls: all down' }[View.cam.walls]); Snd.sfx('tap'); };
$('time').onclick = () => { if (building()) return toast('Time stops while you build'); speed = speed === 1 ? 3 : 1; Snd.sfx('tap'); };
let sound = keep.get(SAVE + '-sound') !== 'off'; const syncSound = () => { $('sound').textContent = sound ? '🔊' : '🔇'; Snd.setOn(sound); };
$('sound').onclick = () => { sound = !sound; keep.set(SAVE + '-sound', sound ? 'on' : 'off'); syncSound(); if (sound) Snd.unlock(); }; syncSound();
$('ask').onclick = () => { hideMenu(); Snd.sfx('tap'); showHelp(); };
$('home').onclick = () => { saveNow(); showTitle(); };

// ---------- the start screen: carry on, or pick who to be ----------
let kind = Object.keys(ANIMALS)[0];
const NAMES = { westie: 'Biscuit', bunny: 'Clover', cat: 'Marmalade', bear: 'Bramble', fox: 'Maple' };
function showTitle() {
  playing = false; delete $('fresh').dataset.sure; $('fresh').textContent = 'Start a new home'; const old = W.load(keep.get(SAVE)); $('title').hidden = false; $('game').hidden = true; $('go').hidden = !old; $('who').hidden = !!old; $('fresh').hidden = !old;
  if (old) { $('go').textContent = `Carry on with ${old.animal.name}`; s = old; m = Sim.newMind(); View.changed(); }
}
function pickWho() {
  $('go').hidden = $('fresh').hidden = true; $('who').hidden = false; $('animals').replaceChildren(...Object.keys(ANIMALS).map(k => { const b = el('button', 'pal'); b.append(icon(`${k}:idle0/0`, 92), el('span', '', ANIMALS[k])); b.classList.toggle('on', k === kind); b.onclick = () => { Snd.unlock(); if ($('name').value === NAMES[kind]) $('name').value = NAMES[k]; kind = k; Snd.sfx('tap'); pickWho(); }; return b; }));
}
function play() { playing = true; $('title').hidden = true; $('game').hidden = false; View.resize(); View.frameHome(); View.changed(); makeWish(s, today()); setMode('live'); }
$('go').onclick = () => {
  Snd.unlock(); const grown = Sim.whileAway(s, Date.now()); play(); m.joyUntil = time + 2.5;
  toast(grown.length ? `${grown.map(c => CROPS[c].icon).join(' ')} Ready to pick!` : `${s.animal.name} is so happy to see you!`);
};
$('fresh').onclick = () => { if ($('fresh').dataset.sure) { delete $('fresh').dataset.sure; $('fresh').textContent = 'Start a new home'; pickWho(); } else { $('fresh').dataset.sure = 1; $('fresh').textContent = 'Really? This replaces the old one'; } };
$('begin').onclick = () => { Snd.unlock(); s = W.newWorld(kind, $('name').value.trim().slice(0, 14) || NAMES[kind]); m = Sim.newMind(); play(); saveNow(); showHelp(true); };

// ---------- the loop ----------
function react(e) {
  const a = s.animal; happened(e);
  if (e.what === 'cant-reach') no(`${a.name} can’t get there`); else if (e.what === 'poor') no('Not enough coins for seeds'); else if (e.what === 'hungry-basket') no(`Needs ${e.n} veg from the garden`);
  else if (e.what === 'picked') { View.float(`${CROPS[e.crop].icon} +${e.n}`, e.x + 0.5, e.y + 0.5, 0.6); Snd.sfx('pick'); if (mode === 'garden') fillTray(); }
  else if (e.what === 'start') { if (e.job.kind === 'garden') Snd.sfx(e.job.what === 'water' ? 'water' : 'dig'); }
  else if (e.what === 'done') { View.float('✨', a.x + 0.5, a.y + 0.5); if (!e.auto) Snd.sfx('happy'); if (e.job.use.pose === 'sleep') m.joyUntil = time + 2; if (e.job.use.needs && mode === 'garden') fillTray(); }
}
function plan() {
  if (drag) return dragPlan(); const spot = hover ? View.toMap(...hover) : ghost; if (!spot) return null; const type = carry?.type ?? (tool?.k === 'item' ? tool.type : null);
  if (type) { const [x, y] = corner(type, turn, spot); return { item: { type, x, y, turn }, ok: !W.cantPlace(s, type, x, y, turn, carry) && (!!carry || s.coins >= ITEMS[type].price) }; }
  if (tool?.k === 'dig' || tool?.k === 'room' || tool?.k === 'floor') { const [x, y] = spot.map(Math.floor); return W.onLot(x, y) ? { rect: [x, y, x, y], ok: true } : null; }
  return null;
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  if (s) {
    if (playing) step = guide();
    if (playing && !building() && $('help').hidden) for (const e of Sim.step(s, m, dt, speed)) react(e);
    View.render(s, m, { plan: playing ? plan() : null, carry, grid: playing && (building() || tool?.k === 'dig'), soft: mode === 'garden', point: playing && learning(s) && $('menu').hidden && step?.at && !step.at.el ? step.at : null, jobs: [...(m.doing ? [m.doing.job] : []), ...m.jobs], time, dt }); if (playing) syncTop();
  }
  requestAnimationFrame(frame);
}
addEventListener('resize', View.resize);

const sheets = ['house', 'furniture', 'garden', ...Object.keys(ANIMALS)]; let got = 0;
try { await loadSheets(sheets, () => { $('loading').textContent = `Unpacking… ${++got}/${sheets.length}`; }); $('loading').hidden = true; } catch { $('loading').textContent = 'Couldn’t load the pictures. Check your connection and reload.'; throw new Error('sprites did not load'); }
View.resize(); View.frameHome(); s = W.newWorld(); $('name').value = NAMES[kind]; pickWho(); showTitle(); requestAnimationFrame(frame);
// For tools/shot.mjs and poking about in the console.
window.game = { get s() { return s; }, get m() { return m; }, get step() { return step; }, View, Sim, W, setMode, choose, whileAway: h => { s.saved = Date.now() - h * 60000; return Sim.whileAway(s, Date.now()); } };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
