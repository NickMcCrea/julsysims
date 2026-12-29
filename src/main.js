// Puts it together: the screens and buttons, taps and drags, the save, and the loop.
import { ITEMS, CROPS, FINDS, GOODS, FLOORS, ANIMALS, EDGES, LOT, BED_PRICE } from './catalog.js';
import * as W from './world.js';
import * as Sim from './sim.js';
import * as L from './life.js';
import * as View from './view.js';
import { byType, SHOPKEEPER } from './village.js';
import { loadSheets, loadPictures, icon, has } from './sprites.js';
import * as Snd from './audio.js';
import { note, learning } from './goals.js';

const $ = id => document.getElementById(id), SAVE = 'julsysims', canvas = $('c');
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
let s = null, m = Sim.newMind(), minds = {}, mode = 'live', playing = false, speed = 1, time = 0, follow = true;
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
// ---------- cards: help, letters, chatting, the shop ----------
const safe = t => String(t).replace(/[<&]/g, ''), cardOpen = () => !$('help').hidden;
function openCard(cls, ...parts) { hideMenu(); $('card').className = cls; $('card').replaceChildren(...parts); $('help').hidden = false; $('help').scrollTop = 0; }
const closeCard = () => { $('help').hidden = true; if (mode === 'bag') fillTray(); };
const btn = (text, fn, cls = 'big') => { const b = el('button', cls, text); b.onclick = () => { Snd.unlock(); Snd.sfx('tap'); fn(); }; return b; };
const face = (kind, name, extra = '') => { const d = el('header', 'face'); d.append(icon(`${kind}:idle0/0`, 84), el('h2', '', safe(name) + extra)); return d; };
const picture = type => View.picOf(type, (4 - View.cam.rot) % 4), goodPic = g => g in CROPS ? `${g}/2` : `${g}/0`;
const gifted = type => `🎁 ${ITEMS[type].name}. It’s in Decorate, ready to put out.`;

// What to do, in four lines. Shown when a new home starts and from the ❓ button.
/** The things that aren't needed often, each with its name on. */
function showMore() {
  openCard('talk', el('h2', '', 'Settings'), btn(sound ? '🔊 Sound is on' : '🔇 Sound is off', () => { setSound(!sound); showMore(); }, 'soft'), btn('↻ Turn the view round', () => { spin(1); }, 'soft'), btn('❓ How to play', () => showHelp(), 'soft'), btn('🚪 Leave the village', () => { closeCard(); saveNow(); showTitle(); }, 'soft'), btn('Back to the game', closeCard, 'plain'));
}
function showHelp(first = false) {
  if (first) return openCard('how', el('h2', '', `Welcome home, ${safe(s.animal.name)}!`), icon('westie:cheer0/0', 120), el('p', 'story', `This is your cottage, and that’s your garden. ${s.folk[0].name} lives next door, and there’s a little shop up the lane.`), el('p', 'story', 'Grow things, find things, make friends, and make your home just how you like it.'), el('p', 'tipnote', 'The pink note at the top always says what you could do next. <b>Tap it and you’ll go and do it.</b>'), btn('Let’s go!', closeCard));
  const rows = [['🐾', 'Go anywhere', 'Tap the ground to walk there. Tap things to use them, and shiny finds to pick them up.'], ['🌱', 'Grow and gather', 'Tap a veg bed to plant. 💧 means thirsty, 🧺 means ready to pick.'], ['💛', 'Make friends', 'Tap your neighbour to chat. Bring them what they’re thinking of.'], ['🛋️', 'Make it yours', 'Sell and shop at Marmalade’s, then Decorate and Build at home.']];
  openCard('how', el('h2', '', 'How to play'), ...rows.map(r => el('div', 'row', `<i>${r[0]}</i><p><b>${r[1]}</b>${r[2]}</p>`)), el('p', 'end', 'The pink note says what to do next. Tap it and you’ll be taken there.<br>There’s no rush, and you can’t get it wrong.'), btn('Got it', closeCard));
}
function showLetter() {
  const l = L.openMail(s); View.changed(); if (!l) return toast('No post today'); const { item, coins, good, n } = l.gift, gift = el('div', 'gift');
  if (item) gift.append(icon(picture(item), 84)); else if (good) gift.append(icon(goodPic(good), 84)); else gift.append(el('i', '', '🪙'));
  gift.append(el('p', '', item ? `<b>${ITEMS[item].name}</b>It’s in Decorate, ready to put out.` : good ? `<b>${GOODS[good].name}${n > 1 ? ' × ' + n : ''}</b>In your bag.` : `<b>${coins} coins</b>`));
  Snd.sfx('happy'); openCard('letter', el('p', 'say', `Dear ${safe(s.animal.name)},`), el('p', 'say', l.say), el('p', 'from', L.signed(s, l)), gift, btn('Lovely!', closeCard));
}
function showTalk(f, say = null, news = '') {
  s.did.met = 1; f.visited = s.day; const h = L.hearts(f), name = f.name;
  if (say === null) { if (f.favour) say = L.askFor(f); else { const c = L.chat(s, f); say = c.say; if (c.present) news = gifted(c.present); } }
  const card = [face(f.kind, name, `<small>${'❤️'.repeat(h)}${'🤍'.repeat(5 - h)}</small>`), el('p', 'say', say)]; if (news) card.push(el('p', 'news', news));
  if (L.canGive(s, f)) { const { want, n } = f.favour; card.push(btn(`Give ${n > 1 ? n + ' ' : ''}${GOODS[want].icon}`, () => { const r = L.doFavour(s, f); Snd.sfx('coins'); m.joyUntil = time + 3; showTalk(f, 'Oh, thank you! You’ve made my whole day.', `🪙 ${r.coins}${r.present ? '<br>' + gifted(r.present) : ''}`); })); }
  card.push(btn('Have a chat', () => { const c = L.chat(s, f); showTalk(f, c.say, c.present ? gifted(c.present) : ''); }, 'soft'));
  const goods = Object.keys(s.basket).filter(g => L.spare(s, g)); if (goods.length && f.gifted !== s.day) card.push(btn('Give a present', () => showGive(f, goods), 'soft'));
  card.push(btn('Bye for now', closeCard, 'plain')); openCard('talk', ...card);
}
function showGive(f, goods) {
  const row = el('div', 'goods'); for (const g of goods) row.append(tile(goodPic(g), GOODS[g].name, 'Give one', () => { const r = L.givePresent(s, f, g); if (!r) return; Snd.sfx('happy'); showTalk(f, r.loved ? 'For me? I love these! How did you know?' : 'For me? That’s so kind. Thank you!', r.present ? gifted(r.present) : ''); }));
  openCard('talk', face(f.kind, f.name), el('p', 'say', 'What would you like to give? One present a day.'), row, btn('Back', () => showTalk(f), 'plain'));
}
function tile(pic, name, small, fn, off = false) { const b = btn('', fn, 'card'); b.append(icon(pic, 60), el('span', '', name), el('small', '', small)); b.disabled = off; return b; }
function showShop(say = null) {
  s.did.shop = 1; const top = $('help').scrollTop, open = cardOpen(), worth = L.spareWorth(s), kept = s.folk.find(f => f.favour && s.basket[f.favour.want]), stock = el('div', 'goods'), back = el('div', 'goods');
  const need = L.wanted(s), good = el('div', 'goods wanted');
  for (const t of [...s.stock].sort((a, b) => (need.indexOf(a) + 99) % 99 - (need.indexOf(b) + 99) % 99)) (need.includes(t) ? good : stock).append(tile(picture(t), ITEMS[t].name, `🪙 ${ITEMS[t].price}`, () => { if (!L.buy(s, t)) return no('Not enough coins yet'); Snd.sfx('coins'); showShop(`${ITEMS[t].name}! Good choice. It’s in Decorate when you get home.`); }, s.coins < ITEMS[t].price));
  for (const t in s.store) back.append(tile(picture(t), ITEMS[t].name + (s.store[t] > 1 ? ` × ${s.store[t]}` : ''), `🪙 ${ITEMS[t].price}`, () => { L.sellBack(s, t); Snd.sfx('coins'); showShop('I’ll find it a good home.'); }));
  const parts = [face(SHOPKEEPER.kind, SHOPKEEPER.name, `<small>You have 🪙 ${s.coins}</small>`), el('p', 'say', say ?? 'Welcome in! Take your time. There’ll be something different tomorrow.')];
  if (worth) parts.push(btn(`Sell what’s in your bag 🪙 ${worth}`, () => { const c = L.sellGoods(s); Snd.sfx('coins'); showShop(`Lovely stuff. That’s 🪙 ${c} for you.`); }));
  if (kept) parts.push(el('p', 'end', `(We’ll keep back the ${GOODS[kept.favour.want].icon} ${safe(kept.name)} asked for.)`));
  if (good.children.length) parts.push(el('h3', '', '🏠 Your cottage could do with'), good); if (stock.children.length) parts.push(el('h3', '', 'Also in today'), stock); if (Object.keys(s.store).length) parts.push(el('h3', '', 'Sell back, for what it cost'), back);
  openCard('shop', ...parts, btn('Bye for now', closeCard, 'plain')); if (open) $('help').scrollTop = top;
}
const hideMenu = () => { $('menu').hidden = true; };

// ---------- the tray along the bottom ----------
const building = () => mode === 'build' || mode === 'decor';
const putDown = () => { tool = carry = drag = hover = ghost = null; };
/** Do something to the house, remembering how it was so it can be undone. */
function change(fn) { const was = W.save(s), out = fn(); if (W.save(s) !== was) undo = was; $('undo').hidden = !undo; View.changed(); return out; }
function setMode(k) { if (building() !== (k === 'build' || k === 'decor') && k !== 'live' && k !== 'bag') View.lookHome(); follow = k === 'live' || k === 'bag'; mode = k; putDown(); if (!building()) undo = null; $('undo').hidden = !undo; $('look').hidden = !building(); hideMenu(); for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.m === k); fillTray(); }
function choose(t) { tool = tool && JSON.stringify(tool) === JSON.stringify(t) ? null : t; carry = hover = ghost = null; if (tool?.k === 'item') { turn = 0; offer(tool.type); } Snd.sfx('tap'); fillTray(); }
/** Start a thing off somewhere sensible, in view, ready to be dragged. */
function offer(type) { ghost = W.freeSpot(s, type, turn); if (!ghost) return; const [x, y] = View.toScreen(...ghost); if (x < 50 || x > innerWidth - 70 || y < 170 || y > innerHeight - 270) View.lookAt(...ghost); }
function card(pic, name, price, t, cls = '', n = 0) {
  const b = el('button', 'card ' + cls); b.append(has(pic) ? icon(pic, 56) : el('i', '', pic), el('span', '', name), el('small', '', price === null ? n ? '× ' + n : '&nbsp;' : `🪙 ${price}${t.f ? ' a tile' : ''}`));
  b.classList.toggle('on', !!tool && JSON.stringify(tool) === JSON.stringify(t)); b.onclick = () => choose(t); return b;
}
function fillTray() {
  const t = $('tray'), at = t.dataset.mode === mode ? t.scrollLeft : 0; t.replaceChildren(); t.dataset.mode = mode; t.className = mode;
  if (mode === 'build') {
    for (const f in FLOORS) t.append(card(`floor_${f}/0`, f === 'path' ? 'Path' : FLOORS[f].name + ' room', FLOORS[f].price, f === 'path' ? { k: 'floor', f } : { k: 'room', f }));
    t.append(card('wall/0', 'Wall', EDGES.wall.price, { k: 'edge', e: 'wall' }), card('door/0', 'Doorway', EDGES.door.price, { k: 'edge', e: 'door' }), card('window/0', 'Window', EDGES.window.price, { k: 'edge', e: 'window' }), card('soil_dry', 'Veg bed', BED_PRICE, { k: 'dig' }), card('🧽', 'Rub out', null, { k: 'rub' }));
  }
  if (mode === 'decor') {
    for (const k in s.store) t.append(card(ITEMS[k].faces === 0 ? k : k + '/0', ITEMS[k].name, null, { k: 'item', type: k }, '', s.store[k]));
    if (!t.children.length) t.append(el('p', 'none', L.nextBuy(s) ? `Nothing waiting to go out. The shop has a ${ITEMS[L.nextBuy(s)].name.toLowerCase()} today.` : 'Nothing waiting to go out. There’s always something new at the shop.'));
  }
  if (mode === 'bag') {
    for (const g in s.basket) { const b = tile(goodPic(g), GOODS[g].name, '× ' + s.basket[g], () => toast(g in FINDS ? FINDS[g].about : `Worth ${CROPS[g].sells} each at the shop`)); t.append(b); }
    if (!t.children.length) t.append(el('p', 'none', 'Your bag’s empty. Pick your veg, and look for little things round the village.'));
  }
  t.scrollLeft = at; hint();
}
function hint() {
  const k = carry ? 'carry' : tool?.k ?? mode, thing = carry || tool?.k === 'item';
  $('turn').hidden = !thing; $('put').hidden = !(thing && ghost); $('drop').hidden = !(tool || carry); $('hint').hidden = false;
  $('hint').textContent = { live: '', build: 'Pick something to build', decor: Object.keys(s.store).length ? 'Pick something, or tap a thing at home' : 'Tap a thing at home to move it', bag: '', room: 'Drag out a room, walls and all', floor: 'Drag to lay the path', edge: tool?.e === 'wall' ? 'Drag to draw a wall' : 'Tap a wall', rub: 'Tap what to take away', item: 'Drag it where you like', carry: 'Drag it where you like', dig: 'Tap some grass in your garden' }[k] ?? '';
}
let shown = '';
function syncTop() {
  const h = Math.floor(s.mins / 60 % 24), q = Math.floor(s.mins % 60 / 10) * 10, now = `${s.coins}|${h}|${q}|${speed}|${mode}|${L.raining(s) > 0}`;
  if (now !== shown) { shown = now; $('coins').textContent = s.coins; $('clock').textContent = `${L.raining(s) > 0 ? L.seasonOf(s) === 'winter' ? '🌨️' : '🌧️' : { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' }[L.seasonOf(s)]} Day ${Math.floor(s.mins / 1440) + 1} · ${h % 12 || 12}:${String(q).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`; $('speed').textContent = building() ? '⏸' : speed === 1 ? '▶' : '⏩'; }
  const w = step ? `${step.icon} ${step.text}` : '', how = step?.say ?? '';
  if ($('wish').dataset.now !== w + how) { $('wish').dataset.now = w + how; $('wish').replaceChildren(w, el('small', '')); $('wish').lastChild.textContent = how; $('wish').hidden = !w; }
  const look = learning(s) && step?.at?.el ? document.querySelector(step.at.el) : null; for (const e of document.querySelectorAll('.look')) if (e !== look) e.classList.remove('look'); look?.classList.add('look');
  const jobs = [...(m.doing ? [m.doing.job] : []), ...m.jobs].filter(j => j.kind !== 'go'), sig = JSON.stringify(jobs);
  if ($('jobs').dataset.sig !== sig) { $('jobs').dataset.sig = sig; $('jobs').replaceChildren(...jobs.map((j, i) => { const b = el('button', 'job', j.use?.icon ?? { water: '💧', plant: '🌱', pick: '🧺', mail: '✉️', shop: '🛍️', talk: '💬' }[j.what ?? j.open] ?? '🐾'); b.title = 'Never mind this one'; b.onclick = () => { Sim.cancel(m, m.doing?.job.kind === 'go' ? i + 1 : i); Snd.sfx('take'); }; return b; })); }
}

// ---------- taps ----------
const ask = job => { follow = true; if (Sim.order(m, job)) Snd.sfx('tap'); };
/** What the pink note says, and what to point at. */
let step = null;
const guide = () => note(s, { mode, tool: tool || carry, ghost, menu: !$('menu').hidden, busy: !!m.jobs.length || (!!m.doing && m.doing.job.kind !== 'go'), there: !!m.doing?.busy, speed });
const visit = open => ask({ kind: 'visit', open, id: byType(open === 'mail' ? 'mailbox' : 'counter').id });
function useThing(it, px, py) {
  const t = ITEMS[it.type], uses = t.uses, theirs = !s.items.includes(it); if (t.opens) { visit(t.opens); return true; } if (!uses) return false;
  if (theirs && it.type === 'bed') return toast(`That’s ${s.folk[0].name}’s bed!`), true;
  const go = u => { if (u.needs > W.veg(s)) return no(`Needs ${u.needs} veg from the garden`); ask({ kind: 'use', id: it.id, use: u }); const [cx, cy] = W.middle(W.tilesOf(it)); View.float(u.name, cx + 0.5, cy + 0.5, 1); };
  if (uses.length === 1) go(uses[0]); else menu(px, py, t.name, uses.map(u => [u.icon, u.name, () => go(u)])); return true;
}
/** Tapping the note takes her to whatever it is talking about. */
function takeMe() {
  const a = step?.at; follow = !building(); if (!a || a.el || mode !== 'live') { if (a?.el) document.querySelector(a.el)?.click(); return; }
  if (a.find) { const [x, y] = a.find.split(',').map(Number); return ask({ kind: 'find', x, y }); }
  if (a.folk) ask({ kind: 'visit', open: 'talk', who: a.folk }); else if (a.item) useThing(a.item, innerWidth / 2, innerHeight / 2);
  else if (a.bed) { const [x, y] = a.bed.split(',').map(v => +v + 0.5); follow = false; View.lookAt(x, y); tapBed(a.bed, innerWidth / 2, innerHeight * 0.45); }
}
/** A house with its roof on has been tapped: the shop serves her, a neighbour who's in comes to the door, and anywhere else she goes inside. */
function callAt(h) {
  if (h.id === 'shop') return visit('shop');
  const f = s.folk.find(f => h.tiles.has(W.key(f.x, f.y))); if (f) return ask({ kind: 'visit', open: 'talk', who: f.kind });
  if (!h.door) return no('It needs a doorway first');
  if (h.id === 'next') { toast(`${s.folk[0].name}’s out and about`); return ask({ kind: 'go', x: h.door.outside[0], y: h.door.outside[1] }); }
  const [dx, dy] = h.door.inside, near = [...h.tiles].map(k => k.split(',').map(Number)).filter(t => !W.blocked(s, ...t)).sort((a, b) => Math.hypot(a[0] - dx, a[1] - dy) - Math.hypot(b[0] - dx, b[1] - dy))[0];
  if (near) { ask({ kind: 'go', x: near[0], y: near[1] }); View.float('🏠', h.door.at[0], h.door.at[1], 1.2); }
}
function tap(px, py, touch = false) {
  if (!$('menu').hidden) return hideMenu();
  const [x, y] = View.toMap(px, py).map(Math.floor), shut = building() ? null : View.houseAt(s, px, py), bed = View.pick(s, px, py, b => b.bed)?.bed ?? (!shut && W.key(x, y) in s.beds ? W.key(x, y) : null);
  if (!building()) {
    if (View.pointerHit(px, py, 30)) return takeMe();       // the pointing finger or arrow is a button too
    // She is often standing right in front of what she's wanted for: only a tap on nothing else counts as a tap on her.
    const at = View.whoAt(s, m, minds, px, py, time), who = at === 'her' && (bed || View.findAt(s, px, py)) ? null : at, find = !who && View.findAt(s, px, py);
    if (who === 'her') { Snd.sfx('happy'); View.float('💗', ...(m.at ?? [s.animal.x, s.animal.y]).map(v => v + 0.5), 1.2); if (!m.doing) { m.joyUntil = time + 2; m.facing = (4 - View.cam.rot) % 4; } return; }
    if (who) return who === 'shop' ? visit('shop') : ask({ kind: 'visit', open: 'talk', who });
    if (find) { const [fx, fy] = find.split(',').map(Number); return ask({ kind: 'find', x: fx, y: fy }); }
    if (bed && !shut) return tapBed(bed, px, py);
    if (shut) return callAt(shut);
    const it = View.pickItem(s, px, py, true); if (it && useThing(it, px, py)) return;
    if (View.pointerHit(px, py, 48)) return takeMe();
    // A near miss on somebody, or on something that matters, still counts: thumbs are wide.
    for (const [i, j] of [[0, -14], [14, 0], [-14, 0], [0, 14]]) {
      const near = View.whoAt(s, m, minds, px + i, py + j, time); if (near === 'shop') return visit('shop'); if (near && near !== 'her') return ask({ kind: 'visit', open: 'talk', who: near });
      const by = View.pickItem(s, px + i, py + j, true); if (by && ITEMS[by.type].opens && useThing(by, px, py)) return;
    }
    // Somewhere she can't stand: go as near as she can.
    let best = null; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (!W.blocked(s, x + i, y + j) && (!best || i * i + j * j < best[2])) best = [x + i, y + j, i * i + j * j];
    if (best) { ask({ kind: 'go', x: best[0], y: best[1] }); View.float('🐾', best[0] + 0.5, best[1] + 0.5, 0.1); } return;
  }
  if (tool?.k === 'dig') { const why = change(() => W.digBed(s, x, y)); if (why) return no(why); return Snd.sfx('dig'); }
  if (carry || tool?.k === 'item') {
    // Touching only ever moves it. Put here is the one way to put it down, so nothing lands by accident.
    const type = carry?.type ?? tool.type, p = View.toMap(px, py);
    if (touch) { ghost = p; Snd.sfx('tap'); return hint(); }
    return putThing(p);
  }
  if (mode === 'decor') {
    const it = View.pickItem(s, px, py); if (!it || !s.items.includes(it)) return;
    return menu(px, py, ITEMS[it.type].name, [['✋', 'Move', () => { stopUsing(it); carry = it; turn = it.turn; ghost = W.middle(W.tilesOf(it)).map(v => v + 0.5); View.changed(); fillTray(); }], ['📦', 'Put away', () => { stopUsing(it); change(() => W.putAway(s, it)); Snd.sfx('take'); fillTray(); }]]);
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
  const type = carry?.type ?? tool.type, [x, y] = W.settle(s, type, turn, p, carry), why = W.cantPlace(s, type, x, y, turn, carry); if (why) return no(why);
  if (carry) { change(() => Object.assign(carry, { x, y, turn })); carry = null; } else { change(() => W.place(s, type, x, y, turn)); s.did.decor = 1; tool = null; }
  ghost = null; Snd.sfx('put'); View.changed(); fillTray();
}

// ---------- drags: rooms, walls and paths are drawn, anything else moves the view ----------
const draws = () => mode === 'build' && (tool?.k === 'room' || tool?.k === 'floor' || (tool?.k === 'edge' && tool.e === 'wall'));
const clampTile = ([x, y]) => [Math.max(0, Math.min(LOT.w - 1, Math.floor(x))), Math.max(0, Math.min(LOT.h - 1, Math.floor(y)))];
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
const fingers = new Map(); let pinch = null, moved = false, held = null;       // held: the thing being placed is under the finger, this far from it
canvas.addEventListener('pointerdown', e => {
  Snd.unlock(); if (!playing) return; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, b: e.button });
  if (fingers.size === 1) { moved = false; held = null; if (ghost && e.pointerType !== 'mouse' && (carry || tool?.k === 'item')) { const [gx, gy] = View.toScreen(...ghost); if (Math.abs(e.clientX - gx) < 52 && e.clientY > gy - 80 && e.clientY < gy + 42) held = [gx - e.clientX, gy - e.clientY]; } if (draws() && e.button === 0) { const p = View.toMap(e.clientX, e.clientY); drag = { from: p, to: p }; } }
  else { drag = held = null; moved = true; pinch = null; hint(); }
});
canvas.addEventListener('pointermove', e => {
  hover = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; const f = fingers.get(e.pointerId); if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
  if (Math.hypot(f.x - f.x0, f.y - f.y0) > 8) { moved = true; hideMenu(); }
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (pinch) { View.zoomAt(d / pinch.d, mx, my); View.pan(mx - pinch.mx, my - pinch.my); } pinch = { d, mx, my }; }
  else if (held) { if (moved) ghost = View.toMap(e.clientX + held[0], e.clientY + held[1]); }
  else if (drag) drag.to = View.toMap(e.clientX, e.clientY); else if (moved && fingers.size === 1) { follow = false; View.pan(dx, dy); }
});
const lift = e => { Snd.unlock(); const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); pinch = null; if (e.type === 'pointercancel') { drag = null; return; } if (drag) endDrag(); else if (held) { held = null; if (!moved && !View.onThing(plan().item, e.clientX, e.clientY)) ghost = View.toMap(e.clientX, e.clientY); Snd.sfx('tap'); hint(); } else if (!moved && !fingers.size) tap(e.clientX, e.clientY, e.pointerType !== 'mouse'); };
// After a touch the browser sends a mouse click to whatever is now under the finger. If a menu has just opened there it would
// choose from it, so say we've dealt with the touch. From the start of it, too: or a drag counts as a scroll, and the next
// press of a button only "stops the scrolling" and is lost.
for (const t of ['touchstart', 'touchmove', 'touchend']) canvas.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (playing) View.zoomAt(Math.exp(-e.deltaY * 0.0012), e.clientX, e.clientY); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());
const turnIt = () => { turn = (turn + 1) % 4; Snd.sfx('tap'); }, spin = d => { View.spin(d); hideMenu(); Snd.sfx('tap'); };
addEventListener('keydown', e => {
  if (!playing || e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
  if (k === 'q') spin(-1); else if (k === 'e') spin(1); else if (k === 'r') turnIt(); else if (k === 'escape') { putDown(); hideMenu(); fillTray(); }
  else if (k.startsWith('arrow')) View.pan(...{ arrowleft: [60, 0], arrowright: [-60, 0], arrowup: [0, 60], arrowdown: [0, -60] }[k]); else if ('1234'.includes(k)) setMode(['live', 'build', 'decor', 'bag'][k - 1]);
});

// ---------- buttons ----------
for (const b of $('tabs').children) b.onclick = () => { Snd.unlock(); setMode(b.dataset.m); Snd.sfx('tap'); };
$('turn').onclick = turnIt; $('put').onclick = () => putThing(ghost); $('drop').onclick = () => { putDown(); View.changed(); Snd.sfx('take'); fillTray(); };
$('undo').onclick = () => { if (!undo) return; s = W.load(undo); undo = null; $('undo').hidden = true; if (m.doing?.job.id && !W.itemById(s, m.doing.job.id)) Sim.finish(m); putDown(); View.changed(); Snd.sfx('take'); fillTray(); };
$('purse').onclick = () => { follow = true; Snd.sfx('tap'); }; $('wish').onclick = () => { Snd.sfx('tap'); takeMe(); }; $('left').onclick = () => spin(-1); $('right').onclick = () => spin(1);
$('walls').onclick = () => { View.cam.walls = { cut: 'up', up: 'low', low: 'cut' }[View.cam.walls]; toast({ cut: 'Walls: see inside', up: 'Walls: all up', low: 'Walls: all down' }[View.cam.walls]); Snd.sfx('tap'); };
$('time').onclick = () => { if (building()) return toast('Time stops while you build'); speed = speed === 1 ? 3 : 1; toast(speed === 1 ? 'Time: normal' : 'Time: faster'); Snd.sfx('tap'); };
let sound = keep.get(SAVE + '-sound') !== 'off'; const setSound = v => { sound = v; keep.set(SAVE + '-sound', sound ? 'on' : 'off'); Snd.setOn(sound); if (sound) Snd.unlock(); }; Snd.setOn(sound);
$('more').onclick = () => { hideMenu(); Snd.sfx('tap'); showMore(); };
$('ask').onclick = () => { hideMenu(); Snd.sfx('tap'); showHelp(); };
$('help').onclick = e => { if (e.target === $('help')) closeCard(); };

// ---------- the start screen: carry on, or move in ----------
const ME = 'westie', NAME = 'Biscuit';
function showTitle() {
  playing = false; delete $('fresh').dataset.sure; $('fresh').textContent = 'Start a new home'; const old = W.load(keep.get(SAVE)); $('title').hidden = false; $('game').hidden = true; $('go').hidden = !old; $('who').hidden = !!old; $('fresh').hidden = !old;
  if (old) { $('go').textContent = `Carry on with ${old.animal.name}`; s = old; m = Sim.newMind(); minds = {}; View.changed(); }
}
function pickWho() { $('go').hidden = $('fresh').hidden = true; $('who').hidden = false; }
function play() { playing = true; $('title').hidden = true; $('game').hidden = false; View.resize(); View.frameHome(); View.changed(); setMode('live'); }
$('go').onclick = () => {
  Snd.unlock(); const day = s.day, grown = Sim.whileAway(s, Date.now()); play(); m.joyUntil = time + 2.5;
  toast(grown.length ? `${grown.map(c => CROPS[c].icon).join(' ')} Ready to pick!` : s.day > day ? 'A new day in the village!' : `Welcome back, ${s.animal.name}!`);
};
$('fresh').onclick = () => { if ($('fresh').dataset.sure) { delete $('fresh').dataset.sure; $('fresh').textContent = 'Start a new home'; pickWho(); } else { $('fresh').dataset.sure = 1; $('fresh').textContent = 'Really? This replaces the old one'; } };
$('begin').onclick = () => { Snd.unlock(); s = W.newWorld(ME, $('name').value.trim().slice(0, 14) || NAME); m = Sim.newMind(); minds = {}; play(); saveNow(); showHelp(true); };

// ---------- the loop ----------
function react(e) {
  const a = s.animal;
  if (e.what === 'cant-reach') no(`${a.name} can’t get there`); else if (e.what === 'poor') no('Not enough coins for seeds'); else if (e.what === 'hungry-basket') no(`Needs ${e.n} veg from the garden`);
  else if (e.what === 'picked') { View.float(`${CROPS[e.crop].icon} +${e.n}`, e.x + 0.5, e.y + 0.5, 0.9); View.hop(e.crop, e.x, e.y); Snd.sfx('pick'); }
  else if (e.what === 'found') { View.float(`${FINDS[e.find].icon} +1`, e.x + 0.5, e.y + 0.5, 0.9); Snd.sfx('pick'); if (e.first) { m.joyUntil = time + 2.5; toast(`${FINDS[e.find].name}! ${FINDS[e.find].about}`); } }
  else if (e.what === 'visit') { if (e.open === 'mail') showLetter(); else if (e.open === 'shop') showShop(); else talkTo(s.folk.find(f => f.kind === e.who)); }
  else if (e.what === 'morning') { View.changed(); toast(L.turned(s) ? { spring: '🌸 Spring is here!', summer: '☀️ It’s summer!', autumn: '🍂 Autumn has come to the village', winter: '❄️ It snowed in the night!' }[L.seasonOf(s)] : s.mail ? 'Good morning! There’s post for you' : 'Good morning! Something’s new in the village'); }
  else if (e.what === 'start') { if (e.job.kind === 'garden') Snd.sfx(e.job.what === 'water' ? 'water' : 'dig'); }
  else if (e.what === 'done') { View.float('✨', a.x + 0.5, a.y + 0.5); Snd.sfx('happy'); m.joyUntil = time + 2; }
  if (mode === 'bag' && ['picked', 'found', 'done'].includes(e.what)) fillTray();
}
function talkTo(f) {
  const n = minds[f.kind]; if (n?.doing?.busy && n.doing.job.use?.pose === 'sleep') return toast(`Shh! ${f.name}’s asleep`);
  if (n) { Sim.finish(n); n.idle = -2; n.facing = (m.facing + 2) % 4; } showTalk(f);
}
function plan() {
  if (drag) return dragPlan(); const spot = hover ? View.toMap(...hover) : ghost; if (!spot) return null; const type = carry?.type ?? (tool?.k === 'item' ? tool.type : null);
  if (type) { const [x, y] = W.settle(s, type, turn, spot, carry), why = W.cantPlace(s, type, x, y, turn, carry); return { item: { type, x, y, turn }, ok: !why, why, where: W.footprint(type, x, y, turn).every(t => W.indoors(s, ...t)) ? '🏠 Inside' : '🌳 Outside' }; }
  if (tool?.k === 'dig' || tool?.k === 'room' || tool?.k === 'floor') { const [x, y] = spot.map(Math.floor); return W.onLot(x, y) ? { rect: [x, y, x, y], ok: true } : null; }
  return null;
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); View.pace((now - last) / 1000); last = now; time += dt;
  if (s) {
    if (playing) step = guide();
    if (playing) Snd.outside(building() || L.seasonOf(s) === 'winter' ? 0 : L.raining(s), L.hourOf(s) > 6 && L.hourOf(s) < 19);
    if (playing && !building() && !cardOpen()) for (const e of Sim.step(s, m, minds, dt, speed)) react(e);
    if (playing && follow && !building()) View.chase(...(m.at ?? [s.animal.x, s.animal.y]).map(v => v + 0.5), dt);
    View.render(s, m, minds, { plan: playing ? plan() : null, carry, grid: playing && building(), point: playing && learning(s) && $('menu').hidden && !cardOpen() && step?.at && !step.at.el ? step.at : null, jobs: [...(m.doing ? [m.doing.job] : []), ...m.jobs], time, dt }); if (playing) syncTop();
  }
  requestAnimationFrame(frame);
}
addEventListener('resize', View.resize);

let got = 0;
const sheets = ['house', 'furniture', 'garden', 'village', 'nature', 'cottage', ...Object.keys(ANIMALS)], whole = ['ground_grass', 'ground_autumn', 'ground_winter', 'ground_dirt', 'roof'], all = sheets.length + whole.length, one = () => { $('loading').textContent = `Unpacking… ${++got}/${all}`; }
try { await Promise.all([loadSheets(sheets, one), loadPictures(whole, one)]); $('loading').hidden = true; } catch { $('loading').textContent = 'Couldn’t load the pictures. Check your connection and reload.'; throw new Error('sprites did not load'); }
View.resize(); View.frameHome(); s = W.newWorld(); $('name').value = NAME; $('me').append(icon(`${ME}:idle0/0`, 150)); pickWho(); showTitle(); requestAnimationFrame(frame);
// For tools/shot.mjs and poking about in the console.
window.game = { ITEMS, stay: () => { follow = false; }, shop: byType('counter').id, get s() { return s; }, get m() { return m; }, get step() { return step; }, get minds() { return minds; }, View, Sim, W, L, setMode, choose, whileAway: h => { s.saved = Date.now() - h * 60000; return Sim.whileAway(s, Date.now()); } };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
