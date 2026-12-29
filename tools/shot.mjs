// Plays the game with real touches on a phone-sized screen (hidden Chrome), checks what happened, and leaves
// pictures in shots/. node tools/shot.mjs
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import fs from 'node:fs';
fs.mkdirSync('shots', { recursive: true });
const server = await serve(0), url = `http://localhost:${server.address().port}/`, bad = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
page.on('pageerror', e => bad.push('error: ' + e.message)); page.on('console', c => c.type() === 'error' && bad.push('console: ' + c.text()));
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) bad.push(what); };
const shot = async n => { await page.waitForTimeout(150); await page.screenshot({ path: `shots/${n}.png` }); };
const g = (fn, a) => page.evaluate(fn, a), wait = ms => page.waitForTimeout(ms);
const at = (x, y) => g(([x, y]) => game.View.toScreen(x, y), [x, y]), tap = async (x, y) => { const p = await at(x, y); await page.touchscreen.tap(...p); await wait(120); };
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
async function drag(a, b) { await touch('touchStart', [a]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6]]); await touch('touchEnd', []); await wait(120); }
const tab = n => page.tap(`#tabs [data-m=${n}]`);
/** Run the clock on without waiting for it. What happens on arriving is left to the game, so stop there. */
const skip = secs => g(secs => { for (let t = 0; t < secs; t += 0.05) game.Sim.step(game.s, game.m, game.minds, 0.05); }, secs);
const until = async (fn, ms = 20000) => { try { await page.waitForFunction(fn, null, { timeout: ms }); return true; } catch { return false; } };
const card = () => page.isVisible('#help'), press = t => page.tap(`#card button:has-text("${t}")`), thing = n => page.tap(`#tray .card:has-text("${n}")`);

try {
  await page.goto(url); await page.waitForSelector('#begin:visible', { timeout: 20000 }); await shot('1-start');
  await page.tap('#begin'); await wait(400); await shot('2-help'); await press('Let’s go'); await wait(1500); await shot('2-home');
  check(await g(() => game.s.animal.kind) === 'westie', 'she is the westie');
  check(await g(() => { const [x, y] = game.View.toScreen(7.5, 16.5); return x > 20 && x < innerWidth - 20 && y > 130 && y < innerHeight - 90; }), 'the letterbox is in sight from the start');
  const z = await g(() => game.View.cam.zoom);
  await touch('touchStart', [[150, 400], [240, 400]]); for (let i = 1; i < 6; i++) await touch('touchMove', [[150 - i * 8, 400], [240 + i * 8, 400]]); await touch('touchEnd', []);
  check(await g(() => game.View.cam.zoom) > z * 1.3, 'pinch zooms'); await shot('3-close');
  const c0 = await g(() => game.View.cam.x + game.View.cam.y); await drag([200, 500], [200, 400]); check(await g(() => game.View.cam.x + game.View.cam.y) !== c0, 'drag moves the view');
  await g(() => game.View.frameHome()); await tap(6.5, 11.5); await wait(2500); check(await g(() => Math.hypot(game.View.cam.x - game.s.animal.x - 0.5, game.View.cam.y - game.s.animal.y - 0.5)) < 0.6 && await g(() => game.s.animal.y) === 11, 'she walks where you tap and the view follows');

  await tap(10.5, 12.5); await wait(500); check(await page.isVisible('#menu') && !await g(() => game.m.jobs.length || game.m.doing), 'the planting menu stays open and nothing is chosen for you'); await shot('4-plant');
  await page.tap('#menu button:has-text("Tomatoes")'); check(await until(() => game.s.beds['10,12'].crop === 'tomato'), 'choosing a seed plants that seed');
  await g(() => Object.assign(game.s.beds['9,10'], { crop: 'carrot', grown: 99, wet: 5 })); await wait(1200); await tap(9.5, 10.5); check(await until(() => game.s.basket.carrot === 4), 'tapping a ripe bed picks it');

  await tab('build'); await wait(200); await g(() => game.View.frameHome()); await thing('Carpet'); await g(() => { game.s.coins = 200; }); const n0 = await g(() => Object.keys(game.s.edges).length);
  const a = await at(12.5, 9.5), b = await at(14.5, 11.5); await touch('touchStart', [a]); await touch('touchMove', [b]); await shot('5-build'); await touch('touchEnd', []); await wait(150);
  check(await g(() => Object.keys(game.s.edges).length) === n0 + 12 && await g(() => game.s.floors['13,10']) === 'carpet', 'dragging builds a 3 by 3 room');
  await thing('Doorway'); await tap(13.5, 9); check(await g(() => game.s.edges['13,9,n']) === 'door', 'a tap puts a doorway in a wall');
  await g(() => { game.s.store.tv = 1; }); await tab('decor'); await shot('6-decor'); await thing('Telly'); await wait(150); await shot('6-offered'); check(await page.isVisible('#turn'), 'you can turn a thing before placing it');
  await tap(13.5, 10.5); check(await page.isVisible('#put') && !await g(() => game.s.items.some(i => i.type === 'tv')), 'touching only shows where it would go'); await shot('6-preview'); await wait(100); { const p = await at(13.5, 10.5), q = await at(5.5, 8.4); await drag(p, q); } await shot('6-dragged'); await page.tap('#put'); await wait(150);
  check(await g(() => { const t = game.s.items.find(i => i.type === 'tv'); return !!t && !game.s.store.tv && game.W.indoors(game.s, t.x, t.y) && t.y === 7; }), 'dragging it just past the wall keeps it inside, and Put here puts it down'); await page.tap('#undo'); check(await g(() => game.s.store.tv === 1), 'undo takes it back');
  await tab('bag'); await shot('7-bag');

  // out into the village
  await tab('live'); await g(() => { game.s.finds['8,19'] = 'shell'; game.s.animal.x = 8; game.s.animal.y = 17; game.m.at = [8, 17]; game.View.lookAt(8.5, 17.5); }); await wait(900); await shot('8-lane');
  await tap(8.5, 19.5); check(await until(() => game.s.basket.shell >= 1), 'tapping a find picks it up'); await shot('8-found');
  await g(() => game.Sim.order(game.m, { kind: 'visit', open: 'shop', id: game.shop })); check(await until(() => !document.querySelector('#help').hidden, 30000), 'she can walk to the shop'); await shot('9-shop');
  const money = await g(() => game.s.coins); await press('Sell what'); check(await g(() => game.s.coins) > money && await g(() => game.s.basket.carrot) === 3, 'the shop buys what is spare and keeps back the favour');
  await g(() => { game.s.coins = 500; }); await press('Bye'); await wait(200); await shot('9-shopfront'); await g(() => { game.s.stock = ['bed', 'sofa', 'lamp', 'rug', 'pine', 'bath']; game.Sim.order(game.m, { kind: 'visit', open: 'shop', id: game.shop }); }); await until(() => !document.querySelector('#help').hidden); await press('Squishy sofa'); check(await g(() => game.s.store.sofa) === 1, 'buying puts it in the store'); await shot('9-bought'); await press('Bye');
  await g(() => game.Sim.order(game.m, { kind: 'visit', open: 'talk', who: 'bunny' })); check(await until(() => !document.querySelector('#help').hidden, 30000), 'she can catch the neighbour for a chat'); await shot('10-talk');
  await press('Give 3'); await shot('10-thanks'); check(await g(() => game.s.folk[0].friend) === 3, 'a favour grows the friendship'); await press('Bye'); await shot('10-nextdoor');

  // everything that can be used, tapped where it's drawn, from every side
  const missed = await g(() => game.W.allItems(game.s).map(i => i.id)), dud = [];
  for (const id of missed) {
    const t = await g(id => { const g = game, it = g.W.itemById(g.s, id), use = g.ITEMS[it.type]; if (!(use.uses || use.opens) || use.uses?.[0].id === 'cook') return null; g.Sim.finish(g.m); g.m.jobs = []; g.m.at = null; const [ix, iy] = g.W.tilesOf(it)[0], spots = g.View.homeOf(ix, iy) ?? ['6,13'], [hx, hy] = spots.map(t => t.split(',').map(Number)).find(t => !g.W.blocked(g.s, ...t)); g.s.animal.x = hx; g.s.animal.y = hy; for (const f of g.s.folk) { f.x = 0; f.y = 22; g.minds[f.kind] = g.Sim.newMind(); } g.s.finds = {}; g.s.basket = { carrot: 9 }; g.View.cam.rot = it.turn === 3 ? 3 : 0; g.stay(); const [x, y] = g.W.middle(g.W.tilesOf(it)); g.View.lookAt(x + 0.5, y + 0.5); return { type: it.type, opens: use.opens, xy: g.View.toScreen(x + 0.5, y + 0.5, 0.3), bed: String(id)[0] === 'v' && it.type === 'bed' }; }, id); if (!t) continue;
    await wait(450); await page.touchscreen.tap(...t.xy); const j = await g(() => game.m.jobs[0] ?? game.m.doing?.job); if (!t.bed && !(t.opens ? j?.open === t.opens : j?.id === id)) dud.push(t.type + ' ' + id);
  }
  check(!dud.length, 'everything answers a tap ' + dud.join(', ')); await g(() => { game.Sim.finish(game.m); game.m.jobs = []; game.View.cam.rot = 0; });
  // the houses when they're shut: her own takes her in, the shop serves her, and the roof is off once she's there
  const roof = async (x, y) => { await g(([x, y]) => { game.Sim.finish(game.m); game.m.jobs = []; game.m.at = null; Object.assign(game.s.animal, { x: 6, y: 13 }); game.View.cam.rot = 0; game.stay(); game.View.lookAt(x, y); }, [x, y]); await wait(700); await page.touchscreen.tap(...await g(([x, y]) => game.View.toScreen(x, y, 1.6), [x, y])); await wait(60); };
  await roof(6.5, 6.5); check(await until(() => !game.View.isShut(6, 6) && game.s.animal.y < 8, 15000), 'tapping her roof takes her in, and the roof lifts off'); await shot('10-inside');
  await roof(33, 11.5); check(await g(() => (game.m.jobs[0] ?? game.m.doing?.job)?.open) === 'shop', 'tapping the shop goes to the counter'); await shot('10-shoproof'); await g(() => { game.Sim.finish(game.m); game.m.jobs = []; });
  // the new things to do, each tapped where it's drawn
  const clear = () => g(() => { game.Sim.finish(game.m); game.m.jobs = []; game.m.at = null; game.s.mail = null; }), put = (x, y) => g(([x, y]) => { Object.assign(game.s.animal, { x, y }); game.m.at = null; game.stay(); game.View.lookAt(x + 0.5, y + 0.5); }, [x, y]);
  await clear(); await put(10, 19); await wait(500); await tap(12.5, 21); check(await until(() => game.m.doing?.bite, 30000), 'tapping the pond dips the net, and something bites'); await shot('15-bite'); await page.touchscreen.tap(200, 500); await wait(100); check(await g(() => Object.keys(game.s.pond).length) === 1, 'a tap anywhere scoops it up'); await shot('15-caught'); await clear();
  await g(() => { game.s.coins = 180; game.showShop(); }); await wait(200); await shot('15-builders'); await press('Bathroom'); check(await g(() => game.s.works) === 'bathroom' && await g(() => game.s.coins) === 0, 'the builders can be hired at the counter'); await press('Bye');
  await g(() => { game.s.mins += 1440; }); check(await until(() => !document.querySelector('#help').hidden, 8000), 'the new room is shown in the morning'); await shot('15-works'); await press('Let’s see'); await wait(700); await shot('15-bathroom'); check(await g(() => game.s.floors['11,4']) === 'tile', 'and it is there');
  await g(() => { game.s.store.stove = 1; const p = game.W.freeSpot(game.s, 'stove'); game.W.place(game.s, 'stove', ...game.W.settle(game.s, 'stove', 0, p)); game.View.changed(); game.s.basket = { strawberry: 3 }; }); await clear(); await put(6, 6); await wait(900); { const p = await g(() => { const it = game.s.items.find(i => i.type === 'stove'); return game.View.toScreen(it.x + 0.5, it.y + 0.5, 0.4); }); await page.touchscreen.tap(...p); } await wait(300); check(await page.isVisible('#card button:has-text("Strawberry jam")'), 'tapping her stove asks what to cook'); await shot('15-cook'); await press('Strawberry jam'); check(await until(() => game.s.basket.jam === 1, 30000), 'and it gets cooked');
  await clear(); await put(8, 20); await g(() => { game.old = [game.s.mins, game.s.day]; game.s.day = 5; game.s.mins = (4 * 24 + 12) * 60; }); await wait(700); await tap(9, 22.4); check(await until(() => !document.querySelector('#help').hidden, 15000), 'tapping the table on the day joins the festival'); await shot('15-party'); await press('Strawberry jam'); check(await g(() => game.s.store.birdhouse) === 1, 'sharing a dish brings the prize'); await shot('15-prize'); await press('Lovely'); await g(() => { [game.s.mins, game.s.day] = game.old; });
  await tab('book'); await shot('15-book'); check(await page.isVisible('.pages'), 'the book opens'); await press('Close'); await clear();
  // every season, a wet day and a dark night
  for (const [n, day, hour] of [['rain', 0, 0], ['summer', 9, 14], ['autumn', 16, 18.4], ['winter', 23, 12], ['night', 9, 21.5]]) { await g(([day, hour]) => { const d = day || [3, 4, 5, 6, 7].find(d => game.L.showers(d)), h = hour || game.L.showers(d)[0] + 1; game.was ??= [game.s.mins, game.s.day]; game.s.day = d; game.s.mins = ((d - 1) * 24 + h) * 60; game.stay(); game.View.lookAt(23, 15); }, [day, hour]); await wait(900); await shot('10-' + n); }
  await g(() => { [game.s.mins, game.s.day] = game.was; });
  await tab('build'); await shot('10-buildbuttons'); await tab('live'); await page.tap('#more'); await shot('10-more'); await press('Back to');

  await g(() => { game.s.mins = 21.6 * 60; const it = game.s.items.find(i => i.type === 'bed'); game.s.animal.x = 8; game.s.animal.y = 5; game.m.at = null; game.Sim.order(game.m, { kind: 'use', id: it.id, use: { id: 'sleep', pose: 'sleep', icon: '💤', on: true, up: 0.38 } }); }); await wait(2600); await shot('11-night');
  check(await until(() => game.s.day === 2 && !game.m.doing, 30000), 'sleeping brings the next morning'); await shot('11-morning');
  for (const n of [1, 2, 3]) { await g(() => game.View.spin(1)); await shot(`11-turned${n}`); }
  await page.reload(); await page.waitForSelector('#go:visible', { timeout: 20000 }); check((await page.textContent('#go')).includes('Biscuit'), 'the home is still there after closing'); await shot('12-back');
  for (const [w, h, n] of [[320, 568, 'small'], [1280, 800, 'desktop']]) { await page.setViewportSize({ width: w, height: h }); if (n === 'small') await page.tap('#go'); await wait(300); await shot('12-' + n); check(await g(() => document.documentElement.scrollWidth <= innerWidth), `nothing spills off a ${n} screen`); }

  // Someone who has never seen it, and only ever taps the finger or arrow, or, when there isn't one, the pink note.
  await page.setViewportSize({ width: 390, height: 664 }); await page.goto('about:blank'); await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await page.goto(url);
  await page.waitForSelector('#begin:visible', { timeout: 20000 }); await page.tap('#begin'); await press('Let’s go'); const did = []; let shown = 0;
  for (const end = Date.now() + 200000; Date.now() < end;) {
    const now = await g(() => ({ text: game.step?.text, say: game.step?.say ?? '', at: !!game.step?.at, ptr: game.View.pointerAt(), el: game.step?.at?.el, done: ['mail', 'water', 'pick', 'favour', 'shop', 'decor', 'slept'].every(k => game.s.did[k]) })); if (now.done) break;
    if (now.text && did.at(-1) !== now.text) { did.push(now.text); await shot(`13-guide${++shown}`); }
    if (await card()) { const give = await page.$('#card button:has-text("Give 3")'); if (give) await give.tap(); else await page.tap('#card > button:last-child'); }
    else if (/Choose carrots/.test(now.say)) await page.tap('#menu button:has-text("Carrots")'); else if (/spot where/.test(now.say)) await tap(5.5, 7.5); else if (now.ptr) await page.touchscreen.tap(...now.ptr); else if (now.at) await page.tap('#wish');
    await wait(700);
  }
  await shot('13-guide-end'); check(await g(() => ['mail', 'water', 'pick', 'favour', 'shop', 'decor', 'slept'].every(k => game.s.did[k])), 'a new player gets through by tapping what is pointed at: ' + did.join(' > '));
  // and from then on, does the note lead somewhere, and never get stuck?
  const later = []; for (const end = Date.now() + 150000; Date.now() < end;) {
    const now = await g(() => ({ text: game.step?.text, say: game.step?.say ?? '', at: !!game.step?.at, day: game.s.day })); if (now.day >= 3) break;
    if (now.text && later.at(-1) !== now.text) { later.push(now.text); if (later.length < 9) await shot(`14-later${later.length}`); }
    if (await card()) { const give = await page.$('#card > button.big:has-text("Give"), #card > button.big:has-text("Sell"), #card.shop .wanted .card:not([disabled]), #card.shop .room:not([disabled])'); if (give) await give.tap(); else await page.tap('#card > button:last-child'); }
    else if (/Now! Tap/.test(now.say)) await page.touchscreen.tap(200, 420); else if (/Choose (carrots|strawb|tomat|pumpk|tulip)/.test(now.say)) await page.tap(`#menu button:has-text("${{ c: 'Carrots', s: 'Strawberries', t: 'Tomatoes', p: 'Pumpkin' }[now.say[7]].replace(/Tomatoes/, now.say[8] === 'u' ? 'Tulips' : 'Tomatoes')}")`);
    else if (/Choose what to grow/.test(now.say)) await page.tap('#menu button:has-text("Carrots")'); else if (/spot where/.test(now.say)) await tap(4 + Math.random() * 13, 4 + Math.random() * 10); else if (now.at) await page.tap('#wish');
    await wait(/net/.test(now.text) ? 250 : 400);
  }
  check(await g(() => game.s.day) >= 3, 'following the note carries on for days: ' + later.join(' > '));
} catch (e) { bad.push(e.message.split('\n').slice(0, 14).join('\n')); await page.screenshot({ path: 'shots/failed.png' }); }
await browser.close(); server.close();
console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : 'All good'); process.exit(bad.length ? 1 : 0);
