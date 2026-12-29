// Time passing: the animal's needs, what it is doing, and the garden growing. No drawing in here.
// One second of play is one game minute (more while asleep or on fast).
import { NEEDS, ITEMS, CROPS, WET_HOURS, LIKES } from './catalog.js';
import { FACING, tilesOf, middle, key, ripe, eatVeg, veg, blocked } from './world.js';
import { findPath, besides, canStep } from './path.js';

const SPEED = 2.4;      // tiles a second, at normal speed
const LOW = 28;         // below this it looks after itself

/** The parts of an animal's day that aren't worth saving. */
export const newMind = () => ({ jobs: [], doing: null, way: [], at: null, facing: 0, idle: 0, walked: 0, whims: [], calm: 0 });

// Jobs: { kind:'use', id, use } | { kind:'garden', what:'plant'|'water'|'pick'|'clear', x, y, crop } | { kind:'go', x, y, dash }

/** What a tap on a veg bed means right now. */
export function bedJob(s, x, y, crop = null) {
  const b = s.beds[key(x, y)]; if (!b) return null;
  if (ripe(b)) return { kind: 'garden', what: 'pick', x, y };
  if (!b.crop) return crop ? { kind: 'garden', what: 'plant', x, y, crop } : null;
  // Only when it needs it: not if there's enough damp left to finish, or it has just been watered.
  return b.wet < CROPS[b.crop].hours - b.grown && b.wet < WET_HOURS * 0.8 ? { kind: 'garden', what: 'water', x, y } : null;
}

export function order(m, job) {
  if (m.jobs.length >= 8 || m.jobs.some(j => JSON.stringify(j) === JSON.stringify(job))) return false;
  if (m.doing?.auto) finish(m); m.whims = []; m.jobs.push(job); return true;
}
export function cancel(m, i) { if (i === 0 && m.doing) finish(m); else m.jobs.splice(i - (m.doing ? 1 : 0), 1); }
export function finish(m) { m.doing = null; m.way = []; }

/** Move time on by dt real seconds. Returns what happened, for sounds and messages: [{ what, ... }]. */
export function step(s, m, dt, speed = 1) {
  const out = [], a = s.animal, asleep = m.doing?.busy && m.doing.job.use?.pose === 'sleep';
  const mins = dt * speed * (asleep ? 8 : 1);
  s.mins += mins;
  for (const n in NEEDS) a.needs[n] = Math.max(0, a.needs[n] - NEEDS[n].perHour * mins / 60 * (asleep ? 0.35 : 1));
  grow(s, mins / 60);

  if (!m.doing) {
    let job = m.jobs.shift(), auto = false; m.calm += mins;
    if (!job && m.whims.length) { job = m.whims.shift(); auto = true; }
    if (!job) { m.idle += dt * speed; if (m.idle > 4) { job = ownIdea(s, m); auto = true; m.idle = 0; } }
    if (job) begin(s, m, job, auto, out);
  }
  const d = m.doing; if (!d) return out;
  if (d.busy) work(s, m, d, mins, out); else walk(s, m, dt * speed, out);
  return out;
}

/** Time has passed with the game shut: the garden grows on while it's damp, up to 14 hours. Nobody goes hungry. Returns the crops that ripened. */
export function whileAway(s, now) {
  const hours = Math.max(0, Math.min(14, (now - (s.saved ?? now)) / 60000)), before = Object.values(s.beds).filter(ripe); grow(s, hours);
  return [...new Set(Object.values(s.beds).filter(b => ripe(b) && !before.includes(b)).map(b => b.crop))];
}

function grow(s, hours) {
  for (const b of Object.values(s.beds)) {
    const damp = Math.min(b.wet, hours); b.wet -= damp;
    if (b.crop) b.grown = Math.min(CROPS[b.crop].hours, b.grown + damp);
  }
}

/** One of a list of [weight, thing], heavier ones more often. */
function lean(list, rnd) { let r = rnd() * list.reduce((n, w) => n + w[0], 0); for (const [w, v] of list) if ((r -= w) <= 0) return v; return list[0]?.[1]; }

/** Something it feels like doing, not because it needs to: this is where its character shows. */
function whim(s, m, rnd) {
  const a = s.animal, likes = LIKES[a.kind] ?? {}, list = [];
  for (const it of s.items) for (const use of ITEMS[it.type].uses ?? []) if (use.gives.fun && use.id !== 'bath' && !use.needs && reach(s, it)) list.push([likes[use.id] ?? 1, () => ({ kind: 'use', id: it.id, use: { ...use, until: null, mins: use.on ? 35 : 10 } })]);
  const plots = Object.keys(s.beds).filter(k => s.beds[k].crop).map(k => besides(s, [k.split(',').map(Number)])[1]).filter(b => b.length);
  if (plots.length) list.push([likes.garden ?? 1, () => { const [x, y] = plots[Math.floor(rnd() * plots.length)][0]; return { kind: 'go', x, y }; }]);
  list.push([likes.dash ?? 1, () => {
    const spots = []; for (let i = 0; i < 40 && spots.length < 5; i++) { const x = a.x + Math.round(rnd() * 8 - 4), y = a.y + Math.round(rnd() * 8 - 4); if (!blocked(s, x, y) && findPath(s, [a.x, a.y], [[x, y]])) spots.push({ kind: 'go', x, y, dash: true }); }
    m.whims = spots.slice(1); return spots[0];
  }]);
  return lean(list, rnd)();
}

/** Left alone it sees to its worst need, does something it likes, or has a wander. */
export function ownIdea(s, m, rnd = Math.random) {
  const a = s.animal, worst = Object.keys(NEEDS).filter(n => a.needs[n] < LOW).sort((p, q) => a.needs[p] - a.needs[q]);
  for (const n of worst) {
    const ways = [];
    for (const it of s.items) for (const use of ITEMS[it.type].uses ?? []) if (use.until === n && !use.needs && reach(s, it)) ways.push([use.gives[n] * (LIKES[a.kind]?.[use.id] ?? 1), { kind: 'use', id: it.id, use }]);
    if (ways.length) return lean(ways, rnd);
  }
  if (m.calm > 35 && rnd() < 0.3) { m.calm = 0; return whim(s, m, rnd); }
  if (rnd() < 0.5) return null;
  const x = a.x + Math.round(rnd() * 6 - 3), y = a.y + Math.round(rnd() * 6 - 3);
  return blocked(s, x, y) ? null : { kind: 'go', x, y };
}

function reach(s, it) {
  const from = [s.animal.x, s.animal.y], [front, rest] = besides(s, tilesOf(it), it.turn);
  return (front.length && findPath(s, from, front)) || findPath(s, from, rest);
}

function begin(s, m, job, auto, out) {
  const it = job.kind === 'use' && s.items.find(i => i.id === job.id);
  if (job.kind === 'use' && !it) return;
  if (job.kind === 'garden' && !s.beds[key(job.x, job.y)]) return;
  if (job.use?.needs && veg(s) < job.use.needs) { out.push({ what: 'hungry-basket', n: job.use.needs }); return; }
  const way = it ? reach(s, it) : job.kind === 'garden' ? findPath(s, [s.animal.x, s.animal.y], besides(s, [[job.x, job.y]])[1])
    : findPath(s, [s.animal.x, s.animal.y], [[job.x, job.y]]);
  if (!way) { if (!auto) out.push({ what: 'cant-reach' }); return; }
  m.doing = { job, auto, busy: false, left: job.use?.mins ?? 6 }; 
  // Caught between two tiles: step back on to the last whole one first, rather than jumping there.
  const home = [s.animal.x, s.animal.y]; m.at ??= home;
  m.way = m.at[0] === home[0] && m.at[1] === home[1] ? way : [home, ...way];
}

const turnTo = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 0 : 2);

function walk(s, m, t, out) {
  const a = s.animal; let go = t * SPEED * (m.doing.job.dash ? 2.2 : 1);
  while (m.way.length && go > 0) {
    const [tx, ty] = m.way[0], dx = tx - m.at[0], dy = ty - m.at[1], far = Math.abs(dx) + Math.abs(dy);
    if (far > 0) m.facing = turnTo(dx, dy);
    // The house can change under its feet: stop at the last whole tile and think again.
    if ((a.x !== tx || a.y !== ty) && !canStep(s, a.x, a.y, tx - a.x, ty - a.y)) { const { job, auto } = m.doing; finish(m); begin(s, m, job, auto, out); return; }
    const k = far > 1e-6 ? Math.min(1, go / far) : 1;     // landing exactly on a tile must count as arriving, or this never ends
    m.at = [m.at[0] + dx * k, m.at[1] + dy * k]; m.walked += Math.min(go, far); go -= far;
    if (k === 1) { [a.x, a.y] = [tx, ty]; m.at = [tx, ty]; m.way.shift(); }
  }
  if (!m.way.length) arrive(s, m, out);
}

function arrive(s, m, out) {
  const { job } = m.doing, a = s.animal;
  if (job.kind === 'go') return finish(m);
  m.doing.busy = true;
  if (job.kind === 'use') {
    const it = s.items.find(i => i.id === job.id); if (!it) return finish(m);
    const c = middle(tilesOf(it)); m.facing = job.use.on ? it.turn : turnTo(c[0] - a.x, c[1] - a.y);
  } else m.facing = turnTo(job.x - a.x, job.y - a.y);
  out.push({ what: 'start', job });
}

function work(s, m, d, mins, out) {
  const { job } = d, a = s.animal; d.left -= mins;
  if (job.kind === 'use') {
    if (!s.items.some(i => i.id === job.id)) return finish(m);
    for (const n in job.use.gives) a.needs[n] = Math.min(100, a.needs[n] + job.use.gives[n] * mins);
    if (d.left <= 0 || (job.use.until && a.needs[job.use.until] >= 100)) { finish(m); if (job.use.needs) eatVeg(s, job.use.needs); out.push({ what: 'done', job, auto: d.auto }); }     // food goes at the end of a meal, so stopping halfway wastes none
    return;
  }
  if (d.left > 0) return;
  finish(m); const b = s.beds[key(job.x, job.y)]; if (!b) return;
  if (job.what === 'water') b.wet = WET_HOURS;
  else if (job.what === 'plant' && !b.crop) {
    if (s.coins < CROPS[job.crop].seed) { out.push({ what: 'poor' }); return; }
    s.coins -= CROPS[job.crop].seed; Object.assign(b, { crop: job.crop, grown: 0, wet: WET_HOURS });
  } else if (job.what === 'pick' && ripe(b)) {
    const c = b.crop, n = CROPS[c].gives; s.basket[c] = (s.basket[c] ?? 0) + n; Object.assign(b, { crop: null, grown: 0 });
    a.needs.fun = Math.min(100, a.needs.fun + 6); out.push({ what: 'picked', crop: c, n, x: job.x, y: job.y }); return;
  } else return;
  out.push({ what: 'gardened', job });
}

export const mood = s => { const v = Object.values(s.animal.needs); return (Math.min(...v) + v.reduce((p, q) => p + q) / v.length) / 2; };
