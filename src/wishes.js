// Small things your animal would love. The first few show a new player round; after that there is one each real day.
// Nothing is lost by missing a day: no streaks, no deadlines. `hit` looks at what just happened, `when` at whether it's possible.
import { CROPS } from './catalog.js';
import { ripe } from './world.js';

const has = (...types) => s => s.items.some(i => types.includes(i.type)), did = id => e => e.what === 'done' && e.job.use?.id === id;
export const WISHES = {
  cuddle: { icon: '💗', text: n => `${n} would love a cuddle`, hit: e => e.what === 'cuddle' },
  play:   { icon: '🧸', text: n => `${n} wants to play with the toys`, hit: did('play'), when: has('toybox') },
  pick:   { icon: '🧺', text: n => `${n} can’t wait to pick something ripe`, hit: e => e.what === 'picked', when: s => Object.values(s.beds).some(b => b.crop) },
  nest:   { icon: '🛋️', text: n => `${n} fancies something new for the home`, hit: e => e.what === 'bought' },
  sniff:  { icon: '🌸', text: n => `${n} wants to go and smell the flowers`, hit: did('sniff'), when: has('flowers', 'bush') },
  bath:   { icon: '🛁', text: n => `${n} is dreaming of a bubble bath`, hit: did('bath'), when: has('bath') },
  plant:  { icon: '🌱', text: n => `${n} wants to plant something`, hit: e => e.what === 'gardened' && e.job.what === 'plant', when: s => Object.values(s.beds).some(b => !b.crop || ripe(b)) },
  read:   { icon: '📖', text: n => `${n} would like a story`, hit: did('read'), when: has('bookshelf') },
  splash: { icon: '💦', text: n => `${n} wants to splash in the pond`, hit: did('dance'), when: has('pond') },
  feast:  { icon: '🥗', text: n => `${n} would love a garden feast`, hit: did('salad'), when: has('stove') },
  telly:  { icon: '📺', text: n => `${n} wants to watch telly`, hit: did('watch'), when: has('tv') },
  lounge: { icon: '🛋️', text: n => `${n} would like a snooze on the sofa`, hit: did('lounge'), when: has('sofa') },
};
const FIRST = ['cuddle', 'play', 'pick', 'nest'];
export const REWARD = 15;

/** Make sure there's a wish if one is due. today: any string that changes each day. */
export function makeWish(s, today, rnd = Math.random) {
  const can = id => WISHES[id] && (WISHES[id].when?.(s) ?? true);
  if (s.wish && can(s.wish)) return s.wish;
  s.wish = null;
  while (s.wishes < FIRST.length) { if (can(FIRST[s.wishes])) return s.wish = FIRST[s.wishes]; s.wishes++; }
  if (s.wishDay === today) return null;
  const ids = Object.keys(WISHES).filter(id => can(id) && id !== s.lastWish); return s.wish = ids[Math.floor(rnd() * ids.length)];
}
/** Something happened: if it was the wish, grant it and return its name. */
export function granted(s, e, today) {
  const id = s.wish; if (!id || !WISHES[id].hit(e)) return null;
  s.wish = null; s.lastWish = id; s.wishes++; s.wishDay = today; s.coins += REWARD; return id;
}
export const seedFacts = c => `${CROPS[c].name} · ${CROPS[c].hours} hours · worth ${CROPS[c].gives * CROPS[c].sells}`;
