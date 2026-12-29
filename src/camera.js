// Where we're looking from, and turning places on the map into places on the screen and back.
//
// "View" coordinates are map coordinates after the quarter-turn of the camera: view x runs right and down the
// screen, view y left and down. Tile x,y covers x..x+1, y..y+1. "Flat" coordinates are the view laid out in
// pixels at zoom 1, before the camera moves: what the painted ground is kept in.
import { LOT, MAP } from './catalog.js';
import { TILE, UP } from './sprites.js';

export const cam = { x: 7.5, y: 7.2, zoom: 1, rot: 0, walls: 'cut' };
const { w: W, h: H } = MAP, canvas = document.getElementById('c');
export let cw = 0, ch = 0, dpr = 1;
let sharp = 3;

export function resize() {
  dpr = Math.min(sharp, devicePixelRatio || 1); cw = innerWidth; ch = innerHeight;
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
}
let slow = 0, seen = 0;
/** If a phone can't keep up, draw a little less finely: a smooth game matters more than a sharp one. Call every frame. */
export function pace(dt) {
  if (dt > 0.2) return; seen++; slow += ((dt > 0.027 ? 1 : 0) - slow) * 0.02;
  if (seen > 150 && slow > 0.6 && dpr > 1.3) { sharp = dpr > 2 ? 2 : dpr > 1.5 ? 1.5 : 1.25; slow = 0; seen = 0; resize(); }
}
/** Start zoomed so the whole cottage fits the screen. */
export function frameHome() { cam.zoom = Math.max(0.3, Math.min(0.85, cw / 1010, ch / 900)); cam.x = 6.9; cam.y = 6.3; }

export const toView = (x, y, r = cam.rot) => r === 0 ? [x, y] : r === 1 ? [y, W - x] : r === 2 ? [W - x, H - y] : [H - y, x];
export const fromView = (x, y, r = cam.rot) => r === 0 ? [x, y] : r === 1 ? [W - y, x] : r === 2 ? [W - x, H - y] : [y, H - x];
export const viewToFlat = (vx, vy, up = 0) => [(vx - vy) * TILE / 2, (vx + vy) * TILE / 4 - up * UP];
export const toFlat = (x, y, up = 0) => viewToFlat(...toView(x, y), up);
export function viewToScreen(vx, vy, up = 0) {
  const [ox, oy] = toView(cam.x, cam.y), T = TILE * cam.zoom, dx = vx - ox, dy = vy - oy;
  return [cw / 2 + (dx - dy) * T / 2, ch * 0.45 + (dx + dy) * T / 4 - up * UP * cam.zoom];
}
export const toScreen = (x, y, up = 0) => viewToScreen(...toView(x, y), up);
/** The flat coordinates of the top left corner of the screen. */
export function corner() { const [x, y] = toFlat(cam.x, cam.y); return [x - cw / 2 / cam.zoom, y - ch * 0.45 / cam.zoom]; }
export function toMap(px, py) {
  const [ox, oy] = toView(cam.x, cam.y), T = TILE * cam.zoom, a = (px - cw / 2) / (T / 2), b = (py - ch * 0.45) / (T / 4);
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
