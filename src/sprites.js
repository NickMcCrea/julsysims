// The pictures from Blender: loading them, drawing one, and asking whether a point is on one.
export const sheets = {};
export let TILE = 160, UP = 98;            // sheet pixels across a floor diamond, and per unit of height
const where = {};                         // name -> { sheet, r:[x,y,w,h,ax,ay] }

export async function loadSheets(names, onEach = () => {}) {
  await Promise.all(names.map(async n => {
    const base = new URL(`../assets/sprites/${n}`, import.meta.url).href;
    const info = await (await fetch(base + '.json')).json();
    const img = new Image(); img.src = base + '.webp'; await img.decode();
    TILE = info.tile; UP = info.up; sheets[n] = { img, at: info.at, alpha: null };
    for (const [k, r] of Object.entries(info.at)) where[k in where || ANIMAL_POSE.test(k) ? `${n}:${k}` : k] = { sheet: sheets[n], r };
    onEach();
  }));
}
const ANIMAL_POSE = /^(idle|walk|work|eat|sit|sleep|bath|cheer)\d/;

export const has = name => name in where;
/** Draw a picture with its anchor (the middle of its footprint, on the floor) at x,y. s: screen pixels per sheet pixel. */
export function draw(c, name, x, y, s) {
  const p = where[name]; if (!p) return;
  const [sx, sy, w, h, ax, ay] = p.r; c.drawImage(p.sheet.img, sx, sy, w, h, x - ax * s, y - ay * s, w * s, h * s);
}
/** Is the point px,py on a solid part of a picture drawn at x,y? */
export function hit(name, x, y, s, px, py) {
  const p = where[name]; if (!p) return false;
  const [sx, sy, w, h, ax, ay] = p.r, u = Math.floor((px - x) / s + ax), v = Math.floor((py - y) / s + ay);
  if (u < 0 || v < 0 || u >= w || v >= h) return false;
  const sh = p.sheet;
  if (!sh.alpha) {
    const c = Object.assign(document.createElement('canvas'), { width: sh.img.width, height: sh.img.height }), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(sh.img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
    sh.alpha = new Uint8Array(c.width * c.height); for (let i = 0; i < sh.alpha.length; i++) sh.alpha[i] = d[i * 4 + 3];
  }
  return sh.alpha[(sy + v) * sh.img.width + sx + u] > 60;
}
/** A picture on its own small canvas, for buttons. */
export function icon(name, size = 64) {
  const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1); c.width = c.height = size * k; c.style.width = c.style.height = size + 'px';
  const p = where[name]; if (!p) return c;
  const [, , w, h, ax, ay] = p.r, s = Math.min(size * k * 0.94 / w, size * k * 0.94 / h, k * 0.8);
  draw(c.getContext('2d'), name, (size * k - w * s) / 2 + ax * s, (size * k - h * s) / 2 + ay * s, s); return c;
}
