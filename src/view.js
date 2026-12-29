// Draws the world. It only reads the state, never changes it. The painted ground is in ground.js, the outsides of the
// houses in houses.js, everything that moves by itself in alive.js, and where we're looking from in camera.js.
import { MAP, LOT, ITEMS, GOODS } from './catalog.js';
import { sides, key, tilesOf, middle, stage, footprint, itemById, allItems, FACING } from './world.js';
import { V, SHOPKEEPER, STREAM, DOORSTEPS } from './village.js';
import { canGive, seasonOf, raining, hourOf, dayOf, festivalOn } from './life.js';
import { cam, cw, ch, dpr, toView, viewToScreen, toScreen, toMap } from './camera.js';
import { drawGround, covered, LONG } from './ground.js';
import * as Air from './alive.js';
import * as Homes from './houses.js';
import * as Spr from './sprites.js';
export { cam, resize, pace, frameHome, toScreen, toMap, pan, zoomAt, lookAt, chase, lookHome, spin } from './camera.js';

const canvas = document.getElementById('c'), c = canvas.getContext('2d', { alpha: false });
const { w: W, h: H } = MAP;
// ---------- what stands where ----------
// Each standing thing is a box on the ground, { x0,y0,x1,y1 } in view coordinates, with a picture. Drawn back to front.

function edgeBox(e) {
  const [x, y, k] = e.split(','), a = toView(+x, +y), b = toView(+x + (k === 'n'), +y + (k === 'w')), t = 0.06;
  const along = a[1] === b[1] ? 0 : 1, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  return { x: mx, y: my, along, x0: mx - (along ? t : 0.44), x1: mx + (along ? t : 0.44), y0: my - (along ? 0.44 : t), y1: my + (along ? 0.44 : t) };
}
const centre = t => { const v = toView(t[0] + 0.5, t[1] + 0.5); return v[0] + v[1]; };

/** What is under a roof just now, as tiles, and the houses themselves. */
let shut = new Set(), homes = [], season = 'summer';
function gather(s, carry) {
  const out = Homes.standIns(homes), posts = new Map(), away = it => tilesOf(it).every(t => shut.has(key(...t)));
  const floorAt = t => s.floors[key(...t)] ?? V.floors[key(...t)];
  for (const [e, type] of [...Object.entries(V.edges), ...Object.entries(s.edges)]) {
    if (type === 'fence') { if (!s.edges[e]) { const box = edgeBox(e); out.push({ ...box, pic: `fence/${box.along}` }); } continue; }
    if (Homes.edgeOf(e, shut)) continue;
    // Cut a wall down when there is a room behind it to look into.
    const [a, b] = sides(e), behind = centre(a) < centre(b) ? a : b;
    const low = cam.walls === 'low' || (cam.walls === 'cut' && floorAt(behind) && floorAt(behind) !== 'path');
    const box = edgeBox(e), pic = low ? (type === 'door' ? 'door_low' : 'wall_low') : type;
    out.push({ ...box, pic: `${pic}/${box.along}`, edge: e in s.edges ? e : undefined });
    const [x, y, k] = e.split(',').map((v, i) => i < 2 ? +v : v);
    for (const p of [key(x, y), k === 'n' ? key(x + 1, y) : key(x, y + 1)]) posts.set(p, posts.get(p) || !low);
  }
  for (const [p, tall] of posts) { const [vx, vy] = toView(...p.split(',').map(Number)); out.push({ x: vx, y: vy, x0: vx - 0.06, x1: vx + 0.06, y0: vy - 0.06, y1: vy + 0.06, pic: tall ? 'post' : 'post_low' }); }
  for (const it of allItems(s)) if (it !== carry && !ITEMS[it.type].flat && !away(it)) out.push(itemBox(it, it.type === 'mailbox' && s.mail ? 'mailbox_full' : it.type === 'picnic' && festivalOn(s) ? 'feast' : it.type));
  for (const [k, b] of Object.entries(s.beds)) if (b.crop) { const [x, y] = k.split(',').map(Number); out.push({ ...tileBox(x, y), pic: `${b.crop}/${stage(b)}`, bed: k, sway: 2.2 }); }
  for (const [x, y, type] of WOODS) out.push({ ...tileBox(x, y), pic: dressed(type), sway: SWAY[type] });
  for (const y of [16.94, 19.06]) { const [vx, vy] = toView(STREAM + 0.5, y), q = cam.rot % 2; out.push({ x: vx, y: vy, x0: vx - (q ? 0.05 : 0.7), x1: vx + (q ? 0.05 : 0.7), y0: vy - (q ? 0.7 : 0.05), y1: vy + (q ? 0.7 : 0.05), pic: `rail/${cam.rot}` }); }
  return backToFront(out);
}
function tileBox(x, y, inset = 0.1) { const [vx, vy] = toView(x + 0.5, y + 0.5), h = 0.5 - inset; return { x: vx, y: vy, x0: vx - h, x1: vx + h, y0: vy - h, y1: vy + h }; }
export function picOf(type, turn) { const f = ITEMS[type]?.faces ?? 4; return f === 0 ? type : `${type}/${f === 1 ? 0 : (turn + cam.rot) % f}`; }
/** The picture of something that grows, as it is at this time of year. */
function dressed(type, turn = 0) { const p = picOf(type, turn), q = p.replace('/', `_${season}/`); return Spr.has(q) ? q : p; }
// How much each kind of plant moves in the wind.
const SWAY = { appletree: 0.8, oak: 0.6, birch: 1.3, pine: 0.7, bush: 0.9, flowers: 2.4, hedge: 0 };
function itemBox(it, pic = it.type) {
  const ts = tilesOf(it), a = toView(ts[0][0], ts[0][1]), z = ts[ts.length - 1], b = toView(z[0] + 1, z[1] + 1), i = 0.08;
  const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, x0: x0 + i, x1: x1 - i, y0: y0 + i, y1: y1 - i, pic: pic in SWAY ? dressed(pic, it.turn) : picOf(pic, it.turn), item: it, sway: SWAY[pic] };
}

/** 1 if a must be drawn before b, -1 after, 0 if they can't overlap. */
function order(a, b) {
  const e = 1e-6, ab = a.x1 <= b.x0 + e || a.y1 <= b.y0 + e, ba = b.x1 <= a.x0 + e || b.y1 <= a.y0 + e;
  if (ab && ba) return 0; if (ab) return 1; if (ba) return -1;
  return a.x + a.y < b.x + b.y ? 1 : -1;
}
function backToFront(list) {
  list.sort((a, b) => a.x + a.y - b.x - b.y);
  const seen = new Set(), out = [];
  const visit = b => { if (seen.has(b)) return; seen.add(b); for (const a of list) if (!seen.has(a) && order(a, b) === 1) visit(a); out.push(b); };
  list.forEach(visit); return out;
}

// scenery: always the same, worked out once
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const WOODS = []; for (let i = 0; i < 190; i++) {
  // a ring of woodland just outside the village, thick enough to hide that the world stops there
  const side = i % 4, out = 1.2 + rnd() * 5, along = rnd(), x = side === 0 ? -out - 1 : side === 1 ? W + out : along * W, y = side === 2 ? -out - 1 : side === 3 ? H + out : along * H;
  if (y > 16 && y < 19.5 && (x < 0 || x > W)) continue;                // the lane goes on
  if (Math.abs(x - STREAM) < 1.6) continue;                            // and so does the stream
  WOODS.push([x, y, ['pine', 'pine', 'oak', 'birch', 'pine', 'appletree', 'bush', 'oak'][Math.floor(rnd() * 8)]]); }

let cache = { sig: '', list: [] };
let changes = 0; export const changed = () => { changes++; };
function standing(s, carry) {
  let ripeness = ''; for (const b of Object.values(s.beds)) if (b.crop) ripeness += stage(b);
  const sig = `${changes}|${season}|${homes.map(h => h.id + (Homes.liftOf(h) ? 1 : 0))}|${cam.rot}|${cam.walls}|${carry?.id}|${ripeness}|${s.items.length}|${s.mail}|${!!festivalOn(s)}`;
  if (sig !== cache.sig) cache = { sig, list: gather(s, carry) };
  return cache.list;
}

// ---------- the picture ----------
const floats = [];
export const float = (text, x, y, up = 1.3) => floats.push({ text, x, y, up, t: 0 });

function diamond(x0, y0, x1, y1, fill, line) {
  const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(q => toScreen(...q));
  c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = 2; c.stroke(); }
}

/** plan: what the current tool would do, { rect, ok } or { item:{type,x,y,turn} } or { edges, ok } or { tile, ok } */
let pointer = null;
/** Is a point on the pointing finger or arrow, if there is one? */
export const pointerHit = (px, py, r) => !!pointer && Math.hypot(px - pointer[0], py - pointer[1]) < r;
export const pointerAt = () => pointer;
const PLACES = [...Object.entries(DOORSTEPS).map(([id, [x]]) => [x + 0.5, 14.9, s => { const f = s.folk.find(f => f.home === id); return f ? f.name + '’s house' : 'To let'; }]), [32.5, 14.9, () => 'Shop'], [7.5, 17, () => 'Post']];
function label(x, y, text) {
  c.font = '600 13px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(text).width + 16;
  c.fillStyle = 'rgba(255,253,248,.92)'; c.beginPath(); c.roundRect(x - w / 2, y - 10, w, 20, 10); c.fill(); c.fillStyle = '#3a2f52'; c.fillText(text, x, y + 1);
}

export function render(s, m, minds, { plan = null, carry = null, grid = false, point = null, jobs = [], time = 0, dt = 0 } = {}) {
  const Z = cam.zoom, at = (x, y, up) => toScreen(x, y, up), on = (p, pad = 260 * Z + 60) => p[0] > -pad && p[1] > -pad && p[0] < cw + pad && p[1] < ch + pad;
  const rain = grid ? 0 : raining(s), now = Air.sky(hourOf(s), rain), day = now.sun > 0.4, me = m.at ?? [s.animal.x, s.animal.y], moving = !!m.doing && !m.doing.busy && m.way.length > 0;
  season = seasonOf(s); homes = Homes.houses(s, changes);
  // Her own house opens when she's in it or about to be, and while it is being built or decorated. Any other opens for her as she goes in.
  const mine = [s.animal.x, s.animal.y], end = m.way.at(-1);
  Homes.lift(homes, h => (grid && h.id.startsWith('home')) || h.tiles.has(key(...mine)) || (end && h.tiles.has(key(...end)) && !!h.door && Math.hypot(h.door.outside[0] - me[0], h.door.outside[1] - me[1]) < 1.6), dt); shut = Homes.hidden(homes);
  const under = it => tilesOf(it).every(t => shut.has(key(...t)));
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  drawGround(c, s, season, changes); Air.drawWater(c, time, rain, season);
  if (grid) for (let y = 0; y < LOT.h; y++) for (let x = y % 2; x < LOT.w; x += 2) if (!s.floors[key(x, y)] && on(at(x + 0.5, y + 0.5), 60)) diamond(x, y, x + 1, y + 1, 'rgba(255,255,255,.16)');
  for (const [x, y, n] of LONG) { const p = at(x, y); if (!on(p, 40) || covered(x, y)) continue; const d = Math.hypot(me[0] + 0.5 - x, me[1] + 0.5 - y), t = `${n}_${season}/0`; Spr.drawLeaning(c, Spr.has(t) ? t : n + '/0', ...p, Z, Air.breeze(x, y, time, 3.4) + (d < 0.8 ? (x > me[0] + 0.5 ? 0.35 : -0.35) * (0.8 - d) : 0)); }
  for (const k in s.beds) { const [x, y] = k.split(',').map(Number); Spr.draw(c, s.beds[k].wet > 0 ? 'soil_wet' : 'soil_dry', ...at(x + 0.5, y + 0.5), Z); }
  for (const it of allItems(s)) if (ITEMS[it.type].flat && it !== carry && !under(it)) Spr.draw(c, it.type, ...itemAtScreen(it), Z);
  for (const [k, f] of Object.entries(s.finds)) { const p = findSpot(k); if (on(p)) { Spr.draw(c, f + '/0~', ...p, Z); Spr.draw(c, f + '/0', p[0], p[1] - Math.max(0, Math.sin(time * 2.4 ) - 0.6) * 9 * Z, Z * 1.35); } }

  const list = standing(s, carry);
  // Shadows stretch out along the ground as the sun gets low: the same picture, pulled along the way the light falls.
  const L = now.long - 1, dx = -0.465 * L, dy = -0.885 * L, a = 1 - 0.465 * dx, b2 = -0.885 * dx, c2 = -0.465 * dy, d2 = 1 - 0.885 * dy, S = [(a - b2 - c2 + d2) / 2, (a + c2 - b2 - d2) / 4, a - c2 + b2 - d2, (a + b2 + c2 + d2) / 2];
  c.globalAlpha = now.shade;
  for (const b of list) {
    if (b.house) { const q = Homes.shadowOf(Homes.boxOf(b.house.rects[b.part]), Math.min(1.7, now.long)); c.fillStyle = 'rgba(41,31,77,.3)'; c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.fill(); continue; }
    const t = Spr.has(b.pic + '~') ? b.pic + '~' : b.pic.replace(/_(spring|autumn|winter)/, '') + '~'; if (!Spr.has(t)) continue; const p = viewToScreen(b.x, b.y); if (!on(p)) continue;
    const inn = b.item && ITEMS[b.item.type].uses && homes.some(h => h.tiles.has(key(b.item.x, b.item.y)));
    if (L > 0.03 && !inn) { c.save(); c.translate(...p); c.transform(...S, 0, 0); Spr.draw(c, t, 0, 0, Z); c.restore(); } else Spr.draw(c, t, ...p, Z);
  }
  c.globalAlpha = 1; if (grid) drawPlanGround(plan);
  Air.drawBirds(c, time, dt, [[me[0] + 0.5, me[1] + 0.5], ...s.folk.map(f => (minds[f.kind]?.at ?? [f.x, f.y]).map(v => v + 0.5))], day && rain < 0.3);

  // Everybody goes in just after the last thing that is behind them.
  const folk = everyone(s, m, minds, time), after = new Map(), her = folk[0], herAt = viewToScreen(her.x, her.y, 0.5);
  for (const b of folk) {
    let i = b.on ? list.findIndex(q => q.item === b.on) : -1; if (!b.on) list.forEach((q, j) => { if (order(q, b) === 1) i = j; }); if (b === her) her.after = i;
    after.set(i, [...(after.get(i) ?? []), b]);
    if (!b.on) { const [px, py] = viewToScreen(b.x, b.y); c.fillStyle = 'rgba(41,31,77,.24)'; c.beginPath(); c.ellipse(px, py, 34 * Z, 18 * Z, 0, 0, 7); c.fill(); }
  }
  if (moving) footsteps(me, m, time);
  const drawFolk = i => after.get(i)?.sort((a, b) => a.x + a.y - b.x - b.y).forEach(b => Spr.draw(c, b.pic, ...viewToScreen(b.x, b.y, b.up), Z)), smoke = [], hour = hourOf(s), lit = now.dark * (hour > 22.6 || hour < 5.5 ? 0.35 : 1);
  const empty = h => h.id in DOORSTEPS && !s.folk.some(f => f.home === h.id);      // no lights and no smoke till somebody lives there
  drawFolk(-1);
  list.forEach((b, i) => {
    const p = viewToScreen(b.x, b.y);
    // Anything tall in front of her goes thin, so she can never be lost behind it.
    const tall = b.house || b.sway < 2, over = tall && i > her.after && (b.house ? Homes.overHouse(b.house, b.part, ...herAt) : Math.abs(p[0] - herAt[0]) < 130 * Z && Spr.hit(b.pic, ...p, Z, ...herAt)), id = b.house ? b.house.id + b.part : b.item?.id ?? `${b.x},${b.y}`, was = thin.get(id) ?? 1;
    const see = tall ? was + ((over ? 0.38 : 1) - was) * Math.min(1, dt * 7) : 1; if (tall) { if (see > 0.99) thin.delete(id); else thin.set(id, see); }
    if (b.house) { if (on(p, 900 * Z)) { const q = Homes.drawHouse(c, b.house, b.part, season, { alpha: see > 0.99 ? 1 : see, lit: empty(b.house) ? 0 : lit }); if (q.smoke && !empty(b.house)) smoke.push(q.smoke); } }
    else if (on(p)) {
      c.globalAlpha = see > 0.99 ? 1 : see; let lean = b.sway && !grid ? Air.breeze(b.x, b.y, time, b.sway) : 0;
      const d = b.sway ? Math.hypot(b.x - her.x, b.y - her.y) : 9; if (lean && moving && d < 1.05) { lean += Math.sin(time * 26) * 0.03 * Math.min(2, b.sway); if (d < 1 && Math.random() < dt * 5) Air.rustle(...(b.item ? [b.item.x + 0.5, b.item.y + 0.5] : [me[0] + 0.5, me[1] + 0.5]), 0.9, LEAVES[season]); }
      if (lean) Spr.drawLeaning(c, b.pic, ...p, Z, lean); else Spr.draw(c, b.pic, ...p, Z); c.globalAlpha = 1;
    }
    drawFolk(i);
  });
  for (const h of homes) { const l = Homes.liftOf(h); if (l > 0 && l < 1) h.rects.forEach((r, i) => Homes.drawHouse(c, h, i, season, { alpha: 1 - l, up: l * 90, lit })); }
  if (plan?.item) { const p = middleScreen(plan.item); c.globalAlpha = plan.ok ? 0.85 : 0.45; Spr.draw(c, picOf(plan.item.type, plan.item.turn), ...p, Z); c.globalAlpha = 1; label(p[0], p[1] + 30 * Z + 14, plan.ok ? plan.where : plan.why); }

  Air.drawBits(c, dt); if (!grid) for (const p of smoke) Air.drawSmoke(c, p, time);
  if (day && season !== 'winter' && rain < 0.2 && !grid) Air.drawButterflies(c, time);
  if (!grid) {
    Air.drawClouds(c, time, now.sun * (day ? 1 : 0)); Air.drawMist(c, time, Math.max(0, 1 - Math.abs(hour - 7) / 2) * (0.4 + 0.6 * (dayOf(s) % 3 === 0)) + rain * 0.2);
    Air.drawLight(c, now, lamps(s, lit)); if (season !== 'winter' && rain < 0.2) Air.drawFireflies(c, time, hour > 12 ? now.dark : 0); Air.drawAir(c, time, season, rain, day);
  }
  // A twinkle on everything there is to pick up, which shows even when a roof or a tree is in the way.
  for (const k in s.finds) { const p = findSpot(k), q = (time * 0.55 + k.length * 0.3 + parseInt(k) * 0.37) % 1.4; if (on(p, 20) && q < 0.6) twinkle(p[0] + 9 * Z, p[1] - 26 * Z, Math.sin(q / 0.6 * Math.PI) * (13 * Z + 3)); }
  // what each bed wants: water, or picking
  for (const [k, b] of Object.entries(s.beds)) {
    const done = b.crop && stage(b) === 2, [x, y] = k.split(',').map(Number), coming = jobs.some(j => j.kind === 'garden' && j.x === x && j.y === y);
    if (coming || done || (b.crop && b.wet <= 0)) marker(...at(x + 0.5, y + 0.5, { tomato: 1.25, sunflower: 1.35, tulip: 1.2 }[b.crop] && stage(b) ? 1.35 : 0.7), coming ? '🐾' : done ? '🧺' : '💧', time + x);
  }
  if (!grid) { for (const [x, y, name] of PLACES) { const p = at(x, y); if (!folk.some(b => b.name && Math.abs(viewToScreen(b.x, b.y)[0] - p[0]) < 90 && Math.abs(viewToScreen(b.x, b.y)[1] + 16 - p[1]) < 22)) label(...p, name(s)); } for (const b of folk) if (b.name) { const p = viewToScreen(b.x, b.y); label(p[0], p[1] + 16, b.name); } }
  pointer = null;
  // thoughts and floating words sit over the evening light
  for (const b of folk) if (b.thought) bubble(...viewToScreen(b.x, b.y, b.up + (b.pic.includes('sleep') ? 0.9 : 1.32)), b.thought);
  if (point) {
    const who = point.folk && folk.find(b => b.who === point.folk), away = point.folk && !who && s.folk.find(f => f.kind === point.folk), want = who ? viewToScreen(who.x, who.y, 0.45) : away ? doorFor(away.x, away.y) ?? at(away.x + 0.5, away.y + 0.5) : point.item ? doorFor(point.item.x, point.item.y) ?? itemAtScreen(point.item) : point.find ? findSpot(point.find) : at(...point.bed.split(',').map(v => +v + 0.5), 0.1);
    // Too far off to see: an arrow at the edge of the screen shows which way.
    const spot = [Math.max(34, Math.min(cw - 74, want[0])), Math.max(190, Math.min(ch - 190, want[1]))], far = Math.hypot(want[0] - spot[0], want[1] - spot[1]) > 8; pointer = far ? spot : [spot[0] + 5, spot[1] + 28];
    if (far) { c.save(); c.translate(...spot); c.fillStyle = '#ffc93c'; c.strokeStyle = '#fffdf8'; c.lineWidth = 5; c.rotate(Math.atan2(want[1] - spot[1], want[0] - spot[0])); c.translate(Math.sin(time * 5) * 5, 0); c.beginPath(); c.moveTo(20, 0); c.lineTo(-13, -17); c.lineTo(-5, 0); c.lineTo(-13, 17); c.closePath(); c.stroke(); c.fill(); c.restore(); }
    else { c.font = '40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#000'; c.shadowColor = 'rgba(40,30,60,.45)'; c.shadowBlur = 8; c.fillText('👆', spot[0] + 5, spot[1] + 4 + Math.abs(Math.sin(time * 4)) * 11); c.shadowBlur = 0; c.shadowColor = 'transparent'; }
  }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt; if (f.t > 1.8) { floats.splice(i, 1); continue; }
    const p = at(f.x, f.y, f.up + f.t * 0.5); c.globalAlpha = Math.min(1, (1.8 - f.t) * 2); c.font = '700 20px Fredoka, sans-serif';
    c.lineWidth = 5; c.strokeStyle = '#fffdf8'; c.lineJoin = 'round'; c.strokeText(f.text, ...p); c.fillStyle = '#3a2f52'; c.fillText(f.text, ...p); c.globalAlpha = 1;
  }
}
const thin = new Map(), LEAVES = { spring: ['#ffc4d6', '#a3dd80', '#fff0f4'], summer: ['#74c063', '#8fd272'], autumn: ['#ee8c42', '#f6b64f', '#d9623a'], winter: ['#ffffff', '#e4eefb'] };
let stepped = 0;
/** Dust, or snow, kicked up as she trots along. */
function footsteps(me, m) { if (m.walked < stepped) stepped = m.walked; if (m.walked - stepped < 0.42) return; stepped = m.walked; const k = key(Math.round(me[0]), Math.round(me[1])), f = V.floors[k]; if (season === 'winter' || f === 'path') Air.puff(me[0] + 0.5, me[1] + 0.5, season === 'winter'); }
function twinkle(x, y, r) { if (r < 0.6) return; c.fillStyle = '#fffbe0'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.26 : r; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); c.fill(); }
/** Everything that gives light, as [x, y, radius, strength] on the screen. */
function lamps(s, lit) {
  const Z = cam.zoom, out = []; for (const it of allItems(s)) if (ITEMS[it.type].glow && !tilesOf(it).every(t => shut.has(key(...t)))) { const [x, y] = middle(tilesOf(it)); out.push([...toScreen(x + 0.5, y + 0.5, ITEMS[it.type].glow * 0.75), 400 * Z, 1]); }
  for (const h of homes) if (Homes.liftOf(h) < 0.5) { for (const e in h.edges) if (h.edges[e] === 'window' && Homes.edgeOf(e, h.tiles)) { const [x, y, k] = e.split(','), p = [+x + (k === 'n' ? 0.5 : 0), +y + (k === 'w' ? 0.5 : 0)], [a, b] = sides(e), out2 = h.tiles.has(key(...a)) ? b : a, v = toView(...p), o = toView(out2[0] + 0.5, out2[1] + 0.5); if (o[0] + o[1] > v[0] + v[1]) out.push([...toScreen(...p, 0.8), 200 * Z, lit]); } if (h.door) out.push([...toScreen(...h.door.at, 0.9), 210 * Z, 0.8 * lit]); }
  else out.push([...toScreen(...middle([...h.tiles].map(t => t.split(',').map(Number))).map(v => v + 0.5), 0.5), 620 * Z, 0.75]);      // a lit room, so she can always see to find her bed
  return out;
}
/** A house that is shut under a finger, and in front of anything else there: the house, or null. */
export function houseAt(s, px, py) {
  const list = standing(s, null); for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (b.house ? Homes.overHouse(b.house, b.part, px, py) : b.item && Spr.hit(b.pic, ...viewToScreen(b.x, b.y), cam.zoom, px, py)) return b.house ?? null; } return null;
}
/** The tiles of the house a tile is in, or null. */
export const homeOf = (x, y) => { const h = homes.find(h => h.tiles.has(key(x, y))); return h ? [...h.tiles] : null; };
export const isShut = (x, y) => shut.has(key(x, y));
/** Where on the screen to point for something on a tile: the thing, or the door of the shut house it is in. */
function doorFor(x, y) { if (!shut.has(key(x, y))) return null; const h = homes.find(h => h.tiles.has(key(x, y))); return h?.door ? toScreen(...h.door.at, 0.55) : null; }
export const hop = (crop, x, y) => Air.hop(`${crop}/2`, x + 0.5, y + 0.5);
const middleScreen = p => { const [x, y] = middle(footprint(p.type, p.x, p.y, p.turn)); return toScreen(x + 0.5, y + 0.5); };
const itemAtScreen = it => middleScreen(it);

function drawPlanGround(plan) {
  if (!plan) return; const good = 'rgba(255,255,255,.6)', bad = 'rgba(240,80,80,.5)', col = plan.ok ? good : bad;
  if (plan.item) for (const [x, y] of footprint(plan.item.type, plan.item.x, plan.item.y, plan.item.turn)) diamond(x, y, x + 1, y + 1, col);
  if (plan.rect) { const [x0, y0, x1, y1] = plan.rect; diamond(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1) + 1, Math.max(y0, y1) + 1, col, plan.ok ? '#fff' : '#d33'); }
  for (const e of plan.edges ?? []) { const [x, y, k] = e.split(','); c.strokeStyle = plan.ok ? '#fff' : '#e44'; c.lineWidth = 9 * cam.zoom + 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(...toScreen(+x, +y)); c.lineTo(...toScreen(+x + (k === 'n'), +y + (k === 'w'))); c.stroke(); }
}

/** Her, the neighbours, and the shopkeeper, as things to draw. */
function everyone(s, m, minds, time) {
  const out = [body(s, s.animal, m, time)];
  for (const f of s.folk) {
    const n = minds[f.kind], b = body(s, f, n ?? { facing: 0, way: [] }, time + 1.7); b.who = f.kind; b.name = f.name; b.tile = [f.x, f.y];
    if (n?.doing?.job.use?.pose !== 'sleep') b.thought = f.favour ? canGive(s, f) ? '💝' : GOODS[f.favour.want].icon : null;
    out.push(b);
  }
  return [...out, { ...body(s, SHOPKEEPER, { facing: 0, way: [] }, time + 3.1), who: 'shop', name: SHOPKEEPER.name, tile: [SHOPKEEPER.x, SHOPKEEPER.y] }].filter(b => !b.tile || !shut.has(key(...b.tile)));
}
const findSpot = k => toScreen(...k.split(',').map(v => +v + 0.5));
function body(s, a, m, time) {
  const d = m.doing, use = d?.busy ? d.job.use : null, on = use?.on ? itemById(s, d.job.id) : null;
  let [x, y] = m.at ?? [a.x, a.y], pose = 'idle', f = time % 4 > 3.85 ? 1 : time % 9 < 2.4 ? 2 + Math.floor(time * 7) % 2 : 0, up = 0;
  if (d && !d.busy && m.way.length) { pose = 'walk'; f = Math.floor(m.walked * 8.7) % 8; }
  else if (use) { pose = use.pose; f = pose === 'idle' ? f : Math.floor(time * (pose === 'sleep' ? 0.8 : pose === 'sit' ? 0.4 : 2.6)) % 2; if (pose === 'cheer') up = Math.abs(Math.sin(time * 7)) * 0.14; }
  else if (d?.busy) { pose = 'work'; f = Math.floor(time * 7) % 4; }
  if (!d?.busy && pose === 'idle' && m.joyUntil > time) { pose = 'cheer'; f = Math.floor(time * 5) % 2; up = Math.abs(Math.sin(time * 8)) * 0.12; }
  if (on) { [x, y] = middle(tilesOf(on)); up = use.up; if (pose === 'sleep') { const [dx, dy] = FACING[on.turn]; x -= dx * 0.28; y -= dy * 0.28; } }
  const [vx, vy] = toView(x + 0.5, y + 0.5);
  return { x: vx, y: vy, x0: vx - 0.2, x1: vx + 0.2, y0: vy - 0.2, y1: vy + 0.2, up, on, pic: `${a.kind}:${pose}${f}/${(m.facing + cam.rot) % 4}`,
    thought: use && time % 6 < 3 ? use.icon : null };
}
function marker(x, y, text, t) {
  y += Math.sin(t * 2.6) * 2.5; c.fillStyle = '#fffdf8'; c.beginPath(); c.arc(x, y, 12, 0, 7); c.moveTo(x - 5, y + 10); c.lineTo(x, y + 17); c.lineTo(x + 5, y + 10); c.fill();
  c.font = '13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(text, x, y + 1);
}
function bubble(x, y, text) {
  const r = 17; y -= r; c.fillStyle = '#fffdf8'; c.beginPath(); c.arc(x + 14, y, r, 0, 7); c.arc(x + 1, y + 19, 4, 0, 7); c.fill();
  c.font = '18px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(text, x + 14, y + 1);
}

// ---------- what's under a finger ----------
/** The front-most thing drawn at a point that `want` accepts: a box from gather(), or null. */
export function pick(s, px, py, want) {
  const list = standing(s, null);
  for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (!b.house && want(b) && Spr.hit(b.pic, ...viewToScreen(b.x, b.y), cam.zoom, px, py)) return b; }
  return null;
}
/** useful: only things that do something, so a tree in front never swallows a tap. */
export function pickItem(s, px, py, useful = false) {
  const b = pick(s, px, py, b => b.item && (!useful || ITEMS[b.item.type].uses || ITEMS[b.item.type].opens)); if (b) return b.item;
  // Rugs, and the big pond, whose water is part of the painted ground, go by the tile that was touched.
  const [x, y] = toMap(px, py).map(Math.floor); const on = it => tilesOf(it).some(t => t[0] === x && t[1] === y);
  // A tap that slips between the legs of a table still means the table.
  if (useful) { const it = allItems(s).find(it => (ITEMS[it.type].uses || ITEMS[it.type].opens) && on(it)); if (it) return it; }
  return allItems(s).find(it => (ITEMS[it.type].flat || it.type === 'bigpond') && tilesOf(it).some(t => t[0] === x && t[1] === y)) ?? null;
}
/** Is a point on the picture of a thing that's being placed? */
export const onThing = (it, px, py) => Spr.hit(picOf(it.type, it.turn), ...middleScreen(it), cam.zoom, px, py);
/** Who is under a finger: 'her', 'shop', a neighbour's kind, or null. */
export function whoAt(s, m, minds, px, py, time) {
  const b = everyone(s, m, minds, time).reverse().find(b => Spr.hit(b.pic, ...viewToScreen(b.x, b.y, b.up), cam.zoom, px, py)); return b ? b.who ?? 'her' : null;
}
/** The nearest thing to pick up within a thumb's width: its tile, or null. */
export function findAt(s, px, py) {
  const near = Object.keys(s.finds).map(k => { const p = findSpot(k); return [Math.hypot(p[0] - px, p[1] - 6 - py), k]; }).sort((a, b) => a[0] - b[0])[0]; return near && near[0] < 24 ? near[1] : null;
}
/** The tile edge nearest a point, if it's near enough. */
export function nearEdge(px, py, reach = 0.35) {
  const [x, y] = toMap(px, py), tx = Math.floor(x), ty = Math.floor(y), fx = x - tx, fy = y - ty;
  const best = [[fy, `${tx},${ty},n`], [1 - fy, `${tx},${ty + 1},n`], [fx, `${tx},${ty},w`], [1 - fx, `${tx + 1},${ty},w`]].sort((a, b) => a[0] - b[0])[0];
  return best[0] < reach ? best[1] : null;
}
