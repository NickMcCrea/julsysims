// Draws the world. It only reads the state, never changes it.
//
// "View" coordinates are map coordinates after the quarter-turn of the camera: view x runs right and down the
// screen, view y left and down. Tile x,y covers x..x+1, y..y+1.
import { LOT, MAP, ITEMS, GOODS } from './catalog.js';
import { sides, key, tilesOf, middle, stage, footprint, itemById, allItems, FACING } from './world.js';
import { V, SHOPKEEPER } from './village.js';
import { canGive } from './life.js';
import * as Spr from './sprites.js';

const canvas = document.getElementById('c'), c = canvas.getContext('2d');
export const cam = { x: 7.5, y: 7.2, zoom: 1, rot: 0, walls: 'cut' };
const { w: W, h: H } = MAP;
let cw = 0, ch = 0, dpr = 1;

export function resize() {
  dpr = Math.min(3, devicePixelRatio || 1); cw = innerWidth; ch = innerHeight;
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
}
/** Start zoomed so the whole cottage fits the screen. */
export function frameHome() { cam.zoom = Math.max(0.3, Math.min(0.85, cw / 1010, ch / 900)); cam.x = 6.9; cam.y = 6.3; }

// ---------- map <-> screen ----------
const toView = (x, y, r = cam.rot) => r === 0 ? [x, y] : r === 1 ? [y, W - x] : r === 2 ? [W - x, H - y] : [H - y, x];
const fromView = (x, y, r = cam.rot) => r === 0 ? [x, y] : r === 1 ? [W - y, x] : r === 2 ? [W - x, H - y] : [y, H - x];
function viewToScreen(vx, vy, up = 0) {
  const [ox, oy] = toView(cam.x, cam.y), T = Spr.TILE * cam.zoom, dx = vx - ox, dy = vy - oy;
  return [cw / 2 + (dx - dy) * T / 2, ch * 0.45 + (dx + dy) * T / 4 - up * Spr.UP * cam.zoom];
}
export const toScreen = (x, y, up = 0) => viewToScreen(...toView(x, y), up);
export function toMap(px, py) {
  const [ox, oy] = toView(cam.x, cam.y), T = Spr.TILE * cam.zoom, a = (px - cw / 2) / (T / 2), b = (py - ch * 0.45) / (T / 4);
  return fromView(ox + (a + b) / 2, oy + (b - a) / 2);
}
export function pan(dx, dy) {
  const [x0, y0] = toMap(0, 0), [x1, y1] = toMap(-dx, -dy);
  cam.x = Math.max(0, Math.min(W, cam.x + x1 - x0)); cam.y = Math.max(0, Math.min(H, cam.y + y1 - y0));
}
export function zoomAt(k, px, py) {
  const a = toMap(px, py); cam.zoom = Math.max(0.28, Math.min(1.7, cam.zoom * k)); const b = toMap(px, py);
  cam.x = Math.max(0, Math.min(W, cam.x + a[0] - b[0])); cam.y = Math.max(0, Math.min(H, cam.y + a[1] - b[1]));
}
export function lookAt(x, y) { cam.x = x; cam.y = y; }
/** Glide after her: call every frame. */
export function chase(x, y, dt) { const k = 1 - Math.exp(-dt * 4); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; }
/** Back to her own plot, for building, unless it is already in view. */
export function lookHome() { if (cam.x > LOT.w || cam.y > LOT.h) { cam.x = 6.9; cam.y = 6.3; } }
export const spin = d => { cam.rot = (cam.rot + d + 4) % 4; };

// ---------- what stands where ----------
// Each standing thing is a box on the ground, { x0,y0,x1,y1 } in view coordinates, with a picture. Drawn back to front.

function edgeBox(e) {
  const [x, y, k] = e.split(','), a = toView(+x, +y), b = toView(+x + (k === 'n'), +y + (k === 'w')), t = 0.06;
  const along = a[1] === b[1] ? 0 : 1, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  return { x: mx, y: my, along, x0: mx - (along ? t : 0.44), x1: mx + (along ? t : 0.44), y0: my - (along ? 0.44 : t), y1: my + (along ? 0.44 : t) };
}
const centre = t => { const v = toView(t[0] + 0.5, t[1] + 0.5); return v[0] + v[1]; };

function gather(s, carry) {
  const out = [], posts = new Map();
  const floorAt = t => s.floors[key(...t)] ?? V.floors[key(...t)];
  for (const [e, type] of [...Object.entries(V.edges), ...Object.entries(s.edges)]) {
    if (type === 'fence') { if (!s.edges[e]) { const box = edgeBox(e); out.push({ ...box, pic: `fence/${box.along}` }); } continue; }
    // Cut a wall down when there is a room behind it to look into.
    const [a, b] = sides(e), behind = centre(a) < centre(b) ? a : b;
    const low = cam.walls === 'low' || (cam.walls === 'cut' && floorAt(behind) && floorAt(behind) !== 'path');
    const box = edgeBox(e), pic = low ? (type === 'door' ? 'door_low' : 'wall_low') : type;
    out.push({ ...box, pic: `${pic}/${box.along}`, edge: e in s.edges ? e : undefined });
    const [x, y, k] = e.split(',').map((v, i) => i < 2 ? +v : v);
    for (const p of [key(x, y), k === 'n' ? key(x + 1, y) : key(x, y + 1)]) posts.set(p, posts.get(p) || !low);
  }
  for (const [p, tall] of posts) { const [vx, vy] = toView(...p.split(',').map(Number)); out.push({ x: vx, y: vy, x0: vx - 0.06, x1: vx + 0.06, y0: vy - 0.06, y1: vy + 0.06, pic: tall ? 'post' : 'post_low' }); }
  for (const it of allItems(s)) if (it !== carry && !ITEMS[it.type].flat) out.push(itemBox(it, it.type === 'mailbox' && s.mail ? 'mailbox_full' : it.type));
  for (const [k, b] of Object.entries(s.beds)) if (b.crop) { const [x, y] = k.split(',').map(Number); out.push({ ...tileBox(x, y), pic: `${b.crop}/${stage(b)}`, bed: k }); }
  for (const [x, y, pic] of WOODS) out.push({ ...tileBox(x, y), pic });
  return backToFront(out);
}
function tileBox(x, y, inset = 0.1) { const [vx, vy] = toView(x + 0.5, y + 0.5), h = 0.5 - inset; return { x: vx, y: vy, x0: vx - h, x1: vx + h, y0: vy - h, y1: vy + h }; }
export function picOf(type, turn) { const f = ITEMS[type]?.faces ?? 4; return f === 0 ? type : `${type}/${f === 1 ? 0 : (turn + cam.rot) % 4}`; }
function itemBox(it, pic = it.type) {
  const ts = tilesOf(it), a = toView(ts[0][0], ts[0][1]), z = ts[ts.length - 1], b = toView(z[0] + 1, z[1] + 1), i = 0.08;
  const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, x0: x0 + i, x1: x1 - i, y0: y0 + i, y1: y1 - i, pic: picOf(pic, it.turn), item: it };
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
const WOODS = []; for (let i = 0; i < 120; i++) {
  // a ring of woodland just outside the village, thick enough to hide that the world stops there
  const side = i % 4, out = 1.2 + rnd() * 5, along = rnd(), x = side === 0 ? -out - 1 : side === 1 ? W + out : along * W, y = side === 2 ? -out - 1 : side === 3 ? H + out : along * H;
  if (x > -9 && y > 16 && y < 19.5 && (x < 0 || x > W)) continue;      // the lane goes on
  WOODS.push([x, y, (rnd() < 0.62 ? 'pine' : rnd() < 0.5 ? 'appletree' : 'bush') + '/0']); }
const TUFTS = []; for (let i = 0; i < 700; i++) TUFTS.push([rnd() * (W + 14) - 7, rnd() * (H + 14) - 7, ['tuft', 'tuft2', 'tuft', 'daisies'][Math.floor(rnd() * 4)]]);

let cache = { sig: '', list: [] };
let changes = 0; export const changed = () => { changes++; };
function standing(s, carry) {
  let ripeness = ''; for (const b of Object.values(s.beds)) if (b.crop) ripeness += stage(b);
  const sig = `${changes}|${cam.rot}|${cam.walls}|${carry?.id}|${ripeness}|${s.items.length}|${s.mail}`;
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
const PLACES = [[23.5, 14.9, s => s.folk[0].name + '’s house'], [32.5, 14.9, () => 'Shop'], [7.5, 17, () => 'Post']];
function label(x, y, text) {
  c.font = '600 13px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(text).width + 16;
  c.fillStyle = 'rgba(255,253,248,.92)'; c.beginPath(); c.roundRect(x - w / 2, y - 10, w, 20, 10); c.fill(); c.fillStyle = '#3a2f52'; c.fillText(text, x, y + 1);
}

export function render(s, m, minds, { plan = null, carry = null, grid = false, point = null, jobs = [], time = 0, dt = 0 } = {}) {
  const Z = cam.zoom, at = (x, y, up) => toScreen(x, y, up), on = (p, pad = 220 * Z + 60) => p[0] > -pad && p[1] > -pad && p[0] < cw + pad && p[1] < ch + pad;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingQuality = 'high';
  c.fillStyle = '#8fcf7c'; c.fillRect(0, 0, cw, ch);
  diamond(0, 0, W, H, '#9ad683'); diamond(0, 0, LOT.w, LOT.h, '#a5dd8c'); diamond(-12, 17, 0, 19, '#e3d3ae'); diamond(W, 17, W + 12, 19, '#e3d3ae');
  for (let y = 0; y < LOT.h; y++) for (let x = y % 2; x < LOT.w; x += 2) if (on(at(x + 0.5, y + 0.5))) diamond(x, y, x + 1, y + 1, grid ? '#96d17c' : '#a0d987');
  for (const [x, y, pic] of TUFTS) { if (s.floors[key(Math.floor(x), Math.floor(y))] || V.floors[key(Math.floor(x), Math.floor(y))] || (key(Math.floor(x), Math.floor(y)) in s.beds)) continue; const p = at(x, y); if (on(p, 40)) Spr.draw(c, pic, ...p, Z); }
  for (const [k, f] of [...Object.entries(V.floors), ...Object.entries(s.floors)]) { const [x, y] = k.split(',').map(Number), p = at(x + 0.5, y + 0.5); if (on(p)) { const n = `floor_${f}/${cam.rot % 2}`; Spr.draw(c, Spr.has(n) ? n : `floor_${f}/0`, ...p, Z); } }
  for (const k in s.beds) { const [x, y] = k.split(',').map(Number); Spr.draw(c, s.beds[k].wet > 0 ? 'soil_wet' : 'soil_dry', ...at(x + 0.5, y + 0.5), Z); }
  for (const it of allItems(s)) if (ITEMS[it.type].flat && it !== carry) Spr.draw(c, it.type, ...itemAtScreen(it), Z);
  for (const [k, f] of Object.entries(s.finds)) { const p = findSpot(k); if (on(p)) { Spr.draw(c, f + '/0~', ...p, Z); Spr.draw(c, f + '/0', p[0], p[1] - Math.max(0, Math.sin(time * 2.4 ) - 0.6) * 9 * Z, Z * 1.35); } }

  const list = standing(s, carry);
  for (const b of list) if (Spr.has(b.pic + '~')) { const p = viewToScreen(b.x, b.y); if (on(p)) Spr.draw(c, b.pic + '~', ...p, Z); }
  if (grid) drawPlanGround(plan);

  // Everybody goes in just after the last thing that is behind them.
  const folk = everyone(s, m, minds, time), after = new Map();
  for (const b of folk) {
    let i = b.on ? list.findIndex(q => q.item === b.on) : -1; if (!b.on) list.forEach((q, j) => { if (order(q, b) === 1) i = j; });
    after.set(i, [...(after.get(i) ?? []), b]);
    if (!b.on) { const [px, py] = viewToScreen(b.x, b.y); c.fillStyle = 'rgba(41,31,77,.24)'; c.beginPath(); c.ellipse(px, py, 34 * Z, 18 * Z, 0, 0, 7); c.fill(); }
  }
  const drawFolk = i => after.get(i)?.sort((a, b) => a.x + a.y - b.x - b.y).forEach(b => Spr.draw(c, b.pic, ...viewToScreen(b.x, b.y, b.up), Z));
  drawFolk(-1);
  list.forEach((b, i) => { const p = viewToScreen(b.x, b.y); if (on(p)) Spr.draw(c, b.pic, ...p, Z); drawFolk(i); });
  if (plan?.item) { const p = middleScreen(plan.item); c.globalAlpha = plan.ok ? 0.85 : 0.45; Spr.draw(c, picOf(plan.item.type, plan.item.turn), ...p, Z); c.globalAlpha = 1; label(p[0], p[1] + 30 * Z + 14, plan.ok ? plan.where : plan.why); }

  if (!grid) daylight(s);
  // what each bed wants: water, or picking
  for (const [k, b] of Object.entries(s.beds)) {
    const done = b.crop && stage(b) === 2, [x, y] = k.split(',').map(Number), coming = jobs.some(j => j.kind === 'garden' && j.x === x && j.y === y);
    if (coming || done || (b.crop && b.wet <= 0)) marker(...at(x + 0.5, y + 0.5, { tomato: 1.25, sunflower: 1.35 }[b.crop] && stage(b) ? 1.35 : 0.7), coming ? '🐾' : done ? '🧺' : '💧', time + x);
  }
  if (!grid) { for (const [x, y, name] of PLACES) label(...at(x, y), name(s)); for (const b of folk) if (b.name) { const p = viewToScreen(b.x, b.y); label(p[0], p[1] + 16, b.name); } }
  pointer = null;
  // thoughts and floating words sit over the evening light
  for (const b of folk) if (b.thought) bubble(...viewToScreen(b.x, b.y, b.up + (b.pic.includes('sleep') ? 0.9 : 1.32)), b.thought);
  if (point) {
    const who = point.folk && folk.find(b => b.who === point.folk), want = who ? viewToScreen(who.x, who.y, 0.45) : point.item ? itemAtScreen(point.item) : point.find ? findSpot(point.find) : at(...point.bed.split(',').map(v => +v + 0.5), 0.1);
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
    const n = minds[f.kind], b = body(s, f, n ?? { facing: 0, way: [] }, time + 1.7); b.who = f.kind; b.name = f.name;
    if (n?.doing?.job.use?.pose !== 'sleep') b.thought = f.favour ? canGive(s, f) ? '💝' : GOODS[f.favour.want].icon : null;
    out.push(b);
  }
  return [...out, { ...body(s, SHOPKEEPER, { facing: 0, way: [] }, time + 3.1), who: 'shop', name: SHOPKEEPER.name }];
}
const findSpot = k => toScreen(...k.split(',').map(v => +v + 0.5));
function body(s, a, m, time) {
  const d = m.doing, use = d?.busy ? d.job.use : null, on = use?.on ? itemById(s, d.job.id) : null;
  let [x, y] = m.at ?? [a.x, a.y], pose = 'idle', f = time % 4 > 3.85 ? 1 : 0, up = 0;
  if (d && !d.busy && m.way.length) { pose = 'walk'; f = Math.floor(m.walked * 6.5) % 6; }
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

// ---------- time of day ----------
const SKY = [[0, 122, 130, 200], [5, 128, 134, 204], [6.5, 255, 214, 200], [8.5, 255, 255, 255], [17, 255, 255, 255], [19, 255, 206, 168], [20.5, 156, 142, 204], [22, 122, 130, 200], [24, 122, 130, 200]];
function daylight(s) {
  const h = s.mins / 60 % 24, i = SKY.findIndex(k => k[0] > h), a = SKY[i - 1], b = SKY[i], t = (h - a[0]) / (b[0] - a[0]), rgb = [1, 2, 3].map(n => { const v = a[n] + (b[n] - a[n]) * t; return Math.round(v); });
  if (rgb.every(v => v > 253)) return;
  c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${rgb})`; c.fillRect(0, 0, cw, ch);
  const dark = 1 - Math.min(...rgb) / 255; c.globalCompositeOperation = 'lighter';
  for (const it of allItems(s)) if (ITEMS[it.type].glow) {
    const [x, y] = middle(tilesOf(it)), p = toScreen(x + 0.5, y + 0.5, ITEMS[it.type].glow), r = 330 * cam.zoom; if (p[0] < -r || p[1] < -r || p[0] > cw + r || p[1] > ch + r) continue; const g = c.createRadialGradient(...p, 0, ...p, r);
    g.addColorStop(0, `rgba(255,190,90,${0.62 * dark})`); g.addColorStop(0.35, `rgba(255,160,80,${0.26 * dark})`); g.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = g; c.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = 'source-over';
}

// ---------- what's under a finger ----------
/** The front-most thing drawn at a point that `want` accepts: a box from gather(), or null. */
export function pick(s, px, py, want) {
  const list = standing(s, null);
  for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (want(b) && Spr.hit(b.pic, ...viewToScreen(b.x, b.y), cam.zoom, px, py)) return b; }
  return null;
}
export function pickItem(s, px, py) {
  const b = pick(s, px, py, b => b.item); if (b) return b.item;
  const [x, y] = toMap(px, py).map(Math.floor); return s.items.find(it => ITEMS[it.type].flat && tilesOf(it).some(t => t[0] === x && t[1] === y)) ?? null;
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
