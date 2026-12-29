// Time passing: people walking about and doing things, and the garden growing. No drawing in here.
// One second of play is one game minute (more on fast, and much more asleep).
import { ITEMS, CROPS, WET_HOURS } from './catalog.js';
import { tilesOf, middle, key, ripe, carry, itemById } from './world.js';
import { findPath, besides, canStep } from './path.js';
import { V, STROLLS, PARTY, houseOn } from './village.js';
import { newDay, dayOf, isNight, pickUp, raining, party, canCook, cook, dip, dipped, DIPS } from './life.js';

const SPEED = 3.8, STROLL = 1.7, ASLEEP = 120;      // tiles a second for her and for neighbours; how fast the night goes

/** The parts of somebody's day that aren't worth saving. */
export const newMind = () => ({ jobs: [], doing: null, way: [], at: null, facing: 0, idle: 0, walked: 0 });

// Jobs: { kind:'use', id, use } | { kind:'garden', what:'plant'|'water'|'pick', x, y, crop } | { kind:'go', x, y } | { kind:'find', x, y }
//     | { kind:'visit', open:'mail'|'shop'|'talk', id | who }

/** What a tap on a veg bed means right now. */
export function bedJob(s, x, y, crop = null) {
  const b = s.beds[key(x, y)]; if (!b) return null;
  if (ripe(b)) return { kind: 'garden', what: 'pick', x, y };
  if (!b.crop) return crop ? { kind: 'garden', what: 'plant', x, y, crop } : null;
  // Only when it needs it: not if there's enough damp left to finish, or it has just been watered.
  return b.wet < CROPS[b.crop].hours - b.grown && b.wet < WET_HOURS * 0.8 ? { kind: 'garden', what: 'water', x, y } : null;
}

/** Ask for something to be done. Walking somewhere starts at once; other things wait their turn. */
export function order(m, job) {
  if (job.kind === 'go') { m.jobs = []; finish(m); }
  else if (m.doing?.job.kind === 'go' || (m.doing?.busy && m.doing.job.kind === 'use')) finish(m);
  if (m.jobs.length >= 8 || [...m.jobs, m.doing?.job].some(j => j && JSON.stringify(j) === JSON.stringify(job))) return false;
  m.jobs.push(job); return true;
}
export function cancel(m, i) { if (i === 0 && m.doing) finish(m); else m.jobs.splice(i - (m.doing ? 1 : 0), 1); }
export function finish(m) { m.doing = null; m.way = []; }

/**
 * Move time on by dt real seconds. m: her mind. minds: the neighbours', by kind.
 * Returns what happened, for sounds, messages and screens to open: [{ what, ... }].
 */
export function step(s, m, minds, dt, speed = 1) {
  const out = [], asleep = m.doing?.busy && m.doing.job.use?.pose === 'sleep', mins = dt * speed * (asleep ? ASLEEP : 1);
  s.mins += mins; if (raining(s)) for (const b of Object.values(s.beds)) b.wet = WET_HOURS; grow(s, mins / 60);     // rain does the watering
  if (dayOf(s) > s.day) { newDay(s); out.push({ what: 'morning' }); }
  if (!m.doing && m.jobs.length) begin(s, s.animal, m, m.jobs.shift(), out);
  act(s, s.animal, m, dt * speed, mins, m.way.length > 12 ? SPEED * 1.6 : SPEED, out);      // on a long walk she trots
  for (const f of s.folk) {
    const n = minds[f.kind] ??= newMind();
    if (m.doing?.job.id && n.doing?.job.id === m.doing.job.id) finish(n);      // budge up: never two on one seat
    // Seeing her coming, they stop and wait.
    if (m.doing?.job.who === f.kind && !(n.doing?.busy && n.doing.job.use?.pose === 'sleep')) { finish(n); n.idle = 0; continue; }
    if (!n.doing) { n.idle += dt * speed; if (n.idle > 3) { n.idle = Math.random() * -5; const job = idea(s, f, minds); if (job && !(job.id && job.id === m.doing?.job.id)) begin(s, f, n, job, []); } }
    else if (n.doing.job.use?.pose === 'sleep' && n.doing.busy && !isNight(s)) finish(n);
    act(s, f, n, dt * speed, mins, STROLL, []);
  }
  return out;
}
function act(s, a, m, t, mins, speed, out) { if (!m.doing) return; if (m.doing.busy) work(s, a, m, mins, out); else walk(s, a, m, t * speed, out); }

/** What a neighbour does next: bed at night, otherwise pottering at home, on the benches, by the flowers, or a stroll. */
export function idea(s, f, minds = {}, rnd = Math.random) {
  // Anywhere out of doors, but at home only in their own home, and never where somebody already is.
  const taken = new Set(Object.values(minds).map(n => n.doing?.job.id)), uses = []; for (const it of V.items) if ([null, f.home].includes(houseOn(it.x, it.y)) && !taken.has(it.id)) for (const use of ITEMS[it.type].uses ?? []) uses.push({ kind: 'use', id: it.id, use });
  if (isNight(s)) return uses.find(j => j.use.pose === 'sleep');
  if (party(s) && rnd() < 0.85) { const [x, y] = PARTY[Math.floor(rnd() * PARTY.length)]; return { kind: 'go', x, y }; }
  if (rnd() < 0.45) { const [x, y] = STROLLS[Math.floor(rnd() * STROLLS.length)]; return { kind: 'go', x, y }; }
  const day = uses.filter(j => j.use.pose !== 'sleep'); return day[Math.floor(rnd() * day.length)];
}

/** Time has passed with the game shut: the garden grows on while it's damp, up to 14 hours, and a new date is always a new morning. Returns the crops that ripened. */
export function whileAway(s, now) {
  const then = s.saved ?? now, hours = Math.max(0, Math.min(14, (now - then) / 60000)), before = Object.values(s.beds).filter(ripe); grow(s, hours);
  if (now > then && new Date(now).toDateString() !== new Date(then).toDateString()) { s.mins = morningAfter(s); newDay(s); }
  return [...new Set(Object.values(s.beds).filter(b => ripe(b) && !before.includes(b)).map(b => b.crop))];
}
const morningAfter = s => { const seven = Math.floor(s.mins / 1440) * 1440 + 420; return s.mins < seven ? seven : seven + 1440; };

function grow(s, hours) {
  for (const b of Object.values(s.beds)) { const damp = Math.min(b.wet, hours); b.wet -= damp; if (b.crop) b.grown = Math.min(CROPS[b.crop].hours, b.grown + damp); }
}

function wayTo(s, a, job) {
  const from = [a.x, a.y], near = (tiles, turn) => { const [front, rest] = besides(s, tiles, turn); return (front.length && findPath(s, from, front)) || findPath(s, from, rest); };
  if (job.kind === 'go' || job.kind === 'find') return findPath(s, from, [[job.x, job.y]]);
  if (job.kind === 'garden') return near([[job.x, job.y]]);
  if (job.who) { const f = s.folk.find(f => f.kind === job.who); return f && near([[f.x, f.y]]); }
  // A bench or bush has to be got at from its own side, but the shop is served from the front only.
  const it = itemById(s, job.id); if (!it) return null;
  return job.open === 'shop' ? findPath(s, from, besides(s, tilesOf(it), it.turn)[0]) : near(tilesOf(it), it.turn);
}

function begin(s, a, m, job, out) {
  if (job.kind === 'use' && !itemById(s, job.id)) return;
  if (job.kind === 'garden' && !s.beds[key(job.x, job.y)]) return;
  if (job.dish && !canCook(s, job.dish)) { out.push({ what: 'hungry-basket' }); return; }
  const way = wayTo(s, a, job); if (!way) { out.push({ what: 'cant-reach' }); return; }
  m.doing = { job, busy: false, left: job.use?.mins ?? 4 };
  // Caught between two tiles: carry on if the new way goes through the one ahead, or else step back to the last whole one. Never jump.
  const [hx, hy] = [a.x, a.y]; m.at ??= [hx, hy]; const dx = m.at[0] - hx, dy = m.at[1] - hy, next = way[0];
  const ahead = next && dx * (next[1] - hy) - dy * (next[0] - hx) === 0 && dx * (next[0] - hx) + dy * (next[1] - hy) >= 0;
  m.way = (dx === 0 && dy === 0) || ahead ? way : [[hx, hy], ...way];
}

const turnTo = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 0 : 2);

function walk(s, a, m, go, out) {
  while (m.way.length && go > 0) {
    const [tx, ty] = m.way[0], dx = tx - m.at[0], dy = ty - m.at[1], far = Math.abs(dx) + Math.abs(dy);
    if (far > 0) m.facing = turnTo(dx, dy);
    // The house can change under its feet: stop at the last whole tile and think again.
    if ((a.x !== tx || a.y !== ty) && !canStep(s, a.x, a.y, tx - a.x, ty - a.y)) { const { job } = m.doing; finish(m); begin(s, a, m, job, out); return; }
    const k = far > 1e-6 ? Math.min(1, go / far) : 1;     // landing exactly on a tile must count as arriving, or this never ends
    m.at = [m.at[0] + dx * k, m.at[1] + dy * k]; m.walked += Math.min(go, far); go -= far;
    if (k === 1) { [a.x, a.y] = [tx, ty]; m.at = [tx, ty]; m.way.shift(); }
  }
  if (!m.way.length) arrive(s, a, m, out);
}

function arrive(s, a, m, out) {
  const { job } = m.doing;
  if (job.kind === 'go') return finish(m);
  if (job.kind === 'find') { finish(m); const got = pickUp(s, key(job.x, job.y)); if (got) out.push({ what: 'found', ...got, x: job.x, y: job.y }); return; }
  const who = job.who && s.folk.find(f => f.kind === job.who), it = job.id && itemById(s, job.id); if (!who && !it && job.kind !== 'garden') return finish(m);
  const c = who ? [who.x, who.y] : it ? middle(tilesOf(it)) : [job.x, job.y]; m.facing = job.use?.on ? it.turn : turnTo(c[0] - a.x, c[1] - a.y);
  if (job.kind === 'visit') { finish(m); out.push({ what: 'visit', open: job.open, who: job.who }); return; }
  m.doing.busy = true; if (job.use?.pose === 'sleep') m.doing.wake = morningAfter(s);
  out.push({ what: 'start', job });
}

/** At the pond: wait for a splash, then there are three seconds to scoop. Missing costs nothing; they come round again. */
function netting(s, m, out) {
  const d = m.doing; if (d.left > 0) return;
  if (!d.bite) { d.bite = true; d.left = 3; out.push({ what: 'bite' }); return; }
  d.bite = false; d.missed = (d.missed ?? 0) + 1; d.left = 2 + Math.random() * 3; if (d.missed > 3) finish(m); out.push({ what: d.missed > 3 ? 'pond-rest' : 'missed' });
}
/** She has tapped in time: who is it? Then she carries on, until everybody has said hello. */
export function scoop(s, m) {
  const d = m.doing; if (!d?.bite) return null; const got = dip(s); d.bite = false; d.missed = 0; d.left = 2.5 + Math.random() * 4; if (dipped(s) === DIPS) { finish(m); got.last = true; } return got;
}

function work(s, a, m, mins, out) {
  const d = m.doing, { job } = d; d.left -= mins; if (job.use?.id === 'net' && a === s.animal) return netting(s, m, out);
  if (job.kind === 'use') {
    if (!itemById(s, job.id)) return finish(m);
    if (d.wake ? s.mins < d.wake : d.left > 0) return;
    finish(m); if (d.wake && a === s.animal) s.did.slept = 1;
    if (job.dish) { const made = cook(s, job.dish); if (made) out.push({ what: 'cooked', ...made }); return; }     // things go in the pot at the end, so stopping halfway wastes none
    out.push({ what: 'done', job }); return;
  }
  if (d.left > 0) return;
  finish(m); const b = s.beds[key(job.x, job.y)]; if (!b) return;
  if (job.what === 'water') b.wet = WET_HOURS;
  else if (job.what === 'plant' && !b.crop) {
    if (s.coins < CROPS[job.crop].seed) { out.push({ what: 'poor' }); return; }
    s.coins -= CROPS[job.crop].seed; Object.assign(b, { crop: job.crop, grown: 0, wet: WET_HOURS });
  } else if (job.what === 'pick' && ripe(b)) {
    const c = b.crop, n = CROPS[c].gives; carry(s, c, n); s.grown[c] = (s.grown[c] ?? 0) + n; Object.assign(b, { crop: null, grown: 0 }); s.did.pick = 1; out.push({ what: 'picked', crop: c, n, x: job.x, y: job.y }); return;
  } else return;
  if (job.what === 'water') s.did.water = 1; out.push({ what: 'gardened', job });
}
