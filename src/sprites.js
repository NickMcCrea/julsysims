// The pictures from Blender: loading them, drawing one, and asking whether a point is on one.
export const sheets = {};
// Everything in the game is measured as if a floor diamond were 160 pixels across. The sheets are sharper than that, and each says by how much.
export const TILE = 160, UP = 97.98;
const where = {};                         // name -> { sheet, r:[x,y,w,h,ax,ay] }
export const pictures = {};               // whole pictures, by name: the ground and the roof

export async function loadSheets(names, onEach = () => {}) {
  await Promise.all(names.map(async n => {
    const base = new URL(`../assets/sprites/${n}`, import.meta.url).href;
    const info = await (await fetch(base + '.json')).json();
    const img = new Image(); img.src = base + '.webp'; await img.decode();
    sheets[n] = { img, at: info.at, alpha: null, k: TILE / info.tile };
    for (const [k, r] of Object.entries(info.at)) where[k in where || ANIMAL_POSE.test(k) ? `${n}:${k}` : k] = { sheet: sheets[n], r };
    onEach();
  }));
}
export async function loadPictures(names, onEach = () => {}) {
  await Promise.all(names.map(async n => { const img = new Image(); img.src = new URL(`../assets/sprites/${n}.webp`, import.meta.url).href; await img.decode(); pictures[n] = img; onEach(); }));
}
const ANIMAL_POSE = /^(idle|walk|work|eat|sit|sleep|bath|cheer)\d/;

export const has = name => name in where;
/** Draw a picture with its anchor (the middle of its footprint, on the floor) at x,y. s: how much bigger than 160 to a tile. */
export function draw(c, name, x, y, s) {
  const p = where[name]; if (!p) return; s *= p.sheet.k;
  const [sx, sy, w, h, ax, ay] = p.r; c.drawImage(p.sheet.img, sx, sy, w, h, x - ax * s, y - ay * s, w * s, h * s);
}
/** The same, leaning over from the foot: how things sway. lean: sideways per pixel of height. */
export function drawLeaning(c, name, x, y, s, lean) { c.transform(1, 0, -lean, 1, lean * y, 0); draw(c, name, x, y, s); c.transform(1, 0, lean, 1, -lean * y, 0); }
const THIN = 3;                            // the see-through map is kept at a third of the size
/** Is the point px,py on a solid part of a picture drawn at x,y? */
export function hit(name, x, y, s, px, py) {
  const p = where[name]; if (!p) return false; s *= p.sheet.k;
  const [sx, sy, w, h, ax, ay] = p.r, u = Math.floor((px - x) / s + ax), v = Math.floor((py - y) / s + ay);
  if (u < 0 || v < 0 || u >= w || v >= h) return false;
  const sh = p.sheet;
  if (!sh.alpha) {
    const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(sh.img.width / THIN), height: Math.ceil(sh.img.height / THIN) }), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(sh.img, 0, 0, c.width, c.height); sh.wide = c.width; const d = g.getImageData(0, 0, c.width, c.height).data;
    sh.alpha = new Uint8Array(c.width * c.height); for (let i = 0; i < sh.alpha.length; i++) sh.alpha[i] = d[i * 4 + 3];
  }
  return sh.alpha[Math.floor((sy + v) / THIN) * sh.wide + Math.floor((sx + u) / THIN)] > 60;
}
/** A picture on its own small canvas, for buttons. */
export function icon(name, size = 64) {
  const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1); c.width = c.height = size * k; c.style.width = c.style.height = size + 'px';
  const p = where[name]; if (!p) return c;
  const [, , w, h, ax, ay] = p.r, s = Math.min(size * k * 0.94 / w, size * k * 0.94 / h, k * 0.8 * p.sheet.k);
  draw(c.getContext('2d'), name, (size * k - w * s) / 2 + ax * s, (size * k - h * s) / 2 + ay * s, s / p.sheet.k); return c;
}
