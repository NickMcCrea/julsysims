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
const tab = n => page.tap(`#tabs [data-m=${n}]`), card = n => page.tap(`#tray .card:has-text("${n}")`);
/** Run the clock on without waiting for it. */
const skip = secs => g(secs => { for (let t = 0; t < secs; t += 0.05) game.Sim.step(game.s, game.m, 0.05); }, secs);

try {
  await page.goto(url); await page.waitForSelector('#begin:visible', { timeout: 20000 }); await shot('1-start');
  await page.tap('#begin'); await wait(400); await shot('2-help'); await page.tap('#card button'); await wait(300); await shot('2-home');
  check(await g(() => game.s.animal.kind) === 'westie', 'the westie is who you get first');

  check((await page.textContent('#wish')).includes('cuddle'), 'the first wish is a cuddle'); const pet = await at(7.5, 9.5), purse = await g(() => game.s.coins);
  await page.touchscreen.tap(pet[0], pet[1] - 25); await wait(450); await shot('4-cuddle'); check(await g(() => game.s.coins) === purse + 15, 'a cuddle grants it');
  const z = await g(() => game.View.cam.zoom);
  await touch('touchStart', [[150, 400], [240, 400]]); for (let i = 1; i < 6; i++) await touch('touchMove', [[150 - i * 8, 400], [240 + i * 8, 400]]); await touch('touchEnd', []);
  check(await g(() => game.View.cam.zoom) > z * 1.3, 'pinch zooms'); await shot('3-close');
  const c0 = await g(() => game.View.cam.x + game.View.cam.y); await drag([200, 500], [200, 400]); check(await g(() => game.View.cam.x + game.View.cam.y) !== c0, 'drag moves the view');
  await g(() => game.View.frameHome());

  await g(() => { game.s.animal.needs.fun = 40; });
  const toy = await g(() => { const i = game.s.items.find(i => i.type === 'toybox'); return [i.x + 0.5, i.y + 0.5]; }); const tp = await at(...toy); await page.touchscreen.tap(tp[0], tp[1] - 6); await wait(200);
  check(await page.isVisible('.job'), 'one tap sends them to a thing'); await skip(30); check(await g(() => game.s.animal.needs.fun) > 60, 'playing with the toy box is fun');

  await tap(10.5, 12.5); await wait(500); check(await page.isVisible('#menu') && !await g(() => game.m.jobs.length || game.m.doing?.job.what), 'the planting menu stays open and nothing is chosen for you'); await shot('4-plant');
  await page.tap('#menu button:has-text("Tomatoes")'); await wait(100); check(await g(() => [game.m.doing?.job, ...game.m.jobs].some(j => j?.crop === 'tomato')), 'choosing a seed plants that seed'); await skip(25);
  await tab('build'); await wait(100); await card('Carpet'); const n0 = await g(() => Object.keys(game.s.edges).length);
  const a = await at(12.5, 9.5), b = await at(14.5, 11.5); await touch('touchStart', [a]); await touch('touchMove', [b]); await shot('5-build'); await touch('touchEnd', []); await wait(150);
  check(await g(() => Object.keys(game.s.edges).length) === n0 + 12 && await g(() => game.s.floors['13,10']) === 'carpet', 'dragging builds a 3 by 3 room');
  await card('Doorway'); await tap(13.5, 9); check(await g(() => game.s.edges['13,9,n']) === 'door', 'a tap puts a doorway in a wall');

  await tab('buy'); await card('Telly'); check(await page.isVisible('#turn'), 'you can turn a thing before placing it');
  await tap(8, 9.9); await wait(100); const coins = await g(() => game.s.coins); await g(() => { game.s.coins = 500; }); await tap(13.5, 10.5); check(await page.isVisible('#put') && !await g(() => game.s.items.some(i => i.type === 'tv')), 'the first touch only shows where it would go'); await shot('6-preview'); await tap(13.5, 10.5);
  check(await g(() => game.s.items.some(i => i.type === 'tv')), 'the second puts it down'); await shot('6-buy'); await g(c => { game.s.coins = c; }, coins);

  await page.tap('#undo'); check(!await g(() => game.s.items.some(i => i.type === 'tv')), 'undo takes it back');
  await tab('garden'); await card('Pumpkin'); await tap(9.5, 12.5); await skip(25); check(await g(() => game.s.beds['9,12'].crop) === 'pumpkin', 'tapping a bed plants the seed'); await shot('7-garden');
  await g(() => { const c = ['carrot', 'strawberry', 'tomato', 'sunflower']; ['9,10', '10,10', '10,12', '9,12'].forEach((k, i) => Object.assign(game.s.beds[k], { crop: c[i], grown: 99, wet: 5 })); }); await shot('8-ripe');
  await page.tap('#drop'); await tap(9.5, 10.5); await skip(25); check(await g(() => game.s.basket.carrot) === 4, 'tapping a ripe bed picks it');
  await tab('garden'); await page.tap('#tray .sell'); check(await g(() => !game.s.basket.carrot), 'the basket can be sold');

  await tab('live'); await g(() => { game.s.mins = 22.5 * 60; game.s.animal.needs.sleep = 20; const it = game.s.items.find(i => i.type === 'bed'); game.m.jobs = []; game.Sim.finish(game.m); game.Sim.order(game.m, { kind: 'use', id: it.id, use: { pose: 'sleep', icon: '💤', gives: { sleep: 0.1 }, until: 'sleep', mins: 600, on: true, up: 0.38 } }); }); await skip(9); await shot('9-night');
  await g(() => { game.s.mins = 10 * 60; }); for (const n of [1, 2, 3]) { await page.tap('#right'); await shot(`10-turned${n}`); }
  await page.reload(); await page.waitForSelector('#go:visible', { timeout: 20000 }); check((await page.textContent('#go')).includes('Biscuit'), 'the home is still there after closing'); await shot('11-back');
  for (const [w, h, n] of [[320, 568, 'small'], [1280, 800, 'desktop']]) { await page.setViewportSize({ width: w, height: h }); if (n === 'small') await page.tap('#go'); await wait(200); await g(() => game.View.frameHome()); await shot('12-' + n); check(await g(() => document.documentElement.scrollWidth <= innerWidth), `nothing spills off a ${n} screen`); }

  // Someone who has never seen it, and only ever taps where the game points.
  await page.setViewportSize({ width: 390, height: 664 }); await g(() => localStorage.clear()); await page.goto('about:blank'); await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForSelector('#begin:visible', { timeout: 20000 }); await page.tap('#begin'); await page.tap('#card button'); const did = []; let shown = 0;
  for (const end = Date.now() + 110000; Date.now() < end;) {
    const now = await g(() => { const p = game.step, a = p?.at, w = game.s.wish; let xy = null; if (a?.pet) xy = game.View.toScreen(...(game.m.at ?? [game.s.animal.x, game.s.animal.y]).map(v => v + 0.5), 0.5); if (a?.item) xy = game.View.toScreen(a.item.x + 0.5, a.item.y + 0.5, 0.2); if (a?.bed) xy = game.View.toScreen(...a.bed.split(',').map(v => +v + 0.5)); return { w, say: p?.say, el: a?.el, xy, n: game.s.wishes }; });
    if (now.w && did.at(-1) !== now.w) { did.push(now.w); await shot(`13-guide${++shown}-${now.w}`); } if (now.n >= 7) break;
    if (now.el) await page.tap(now.el); else if (now.xy) await page.touchscreen.tap(...now.xy); else if (/seed/.test(now.say)) await page.tap('#menu button:has-text("Carrots")'); else if (/you like/.test(now.say)) await card('Chair'); else if (/spot where/.test(now.say)) await tap(8.5, 7.5);
    await wait(700);
  }
  check(await g(() => game.s.wishes) >= 7, 'a new player can get through by tapping where it points: ' + did.join(' > '));
} catch (e) { bad.push(e.message.split('\n').slice(0, 14).join('\n')); await page.screenshot({ path: 'shots/failed.png' }); }
await browser.close(); server.close();
console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : 'All good'); process.exit(bad.length ? 1 : 0);
