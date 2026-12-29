// Small things your animal would love. The first few show a new player round; after that there is one each real day.
// Nothing is lost by missing a day: no streaks, no deadlines. `hit` looks at what just happened, `when` at whether it's possible.
import { CROPS, ITEMS } from './catalog.js';
import { ripe, basketWorth } from './world.js';

const has = (...types) => s => s.items.some(i => types.includes(i.type)), did = id => e => e.what === 'done' && e.job.use?.id === id;
export const WISHES = {
  cuddle: { icon: '💗', text: n => `${n} would love a cuddle`, hit: e => e.what === 'cuddle' },
  play:   { icon: '🧸', text: n => `${n} wants to play with the toys`, hit: did('play'), when: has('toybox') },
  pick:   { icon: '🧺', text: n => `${n} can’t wait to pick something ripe`, hit: e => e.what === 'picked', when: s => Object.values(s.beds).some(b => b.crop) },
  water:  { icon: '💧', text: n => `${n} has spotted a thirsty plant`, hit: e => e.what === 'gardened' && e.job.what === 'water', when: s => Object.values(s.beds).some(b => b.crop && !ripe(b) && b.wet <= 0) },
  sell:   { icon: '🪙', text: () => 'Your basket is worth some coins', hit: e => e.what === 'sold', when: s => basketWorth(s) > 0 },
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
const FIRST = ['cuddle', 'play', 'water', 'pick', 'plant', 'sell', 'nest'];
export const learning = s => s.wishes < FIRST.length;
export const REWARD = 15;

/** Make sure there's a wish if one is due. today: any string that changes each day. */
export function makeWish(s, today, rnd = Math.random) {
  const can = id => WISHES[id] && (WISHES[id].when?.(s) ?? true);
  if (s.wish && can(s.wish)) return s.wish;
  s.wish = null;
  while (s.wishes < FIRST.length) { if (can(FIRST[s.wishes])) return s.wish = FIRST[s.wishes]; s.wishes++; }
  if (s.wishDay === today) return null;
  const ids = Object.keys(WISHES).filter(id => can(id) && id !== s.lastWish && id !== 'sell'); return s.wish = ids[Math.floor(rnd() * ids.length)];
}
/** Something happened: if it was the wish, grant it and return its name. */
export function granted(s, e, today) {
  const id = s.wish; if (!id || !WISHES[id].hit(e)) return null;
  s.wish = null; s.lastWish = id; s.wishes++; s.wishDay = today; s.coins += REWARD; return id;
}
// Which kind of thing grants a wish that is about using something.
const THING = { play: ['toybox'], sniff: ['flowers', 'bush'], bath: ['bath'], read: ['bookshelf'], splash: ['pond'], feast: ['stove'], telly: ['tv'], lounge: ['sofa'] };
/**
 * What to do next for the wish, step by step: { say, at }. `at` is what to point to: { pet }, { item }, { bed } or { el: selector }.
 * ui: { mode, tool, ghost, menu, busy, speed }, where busy says a job that would grant it is already under way.
 */
export function nextStep(s, ui) {
  const id = s.wish, n = s.animal.name, tab = (m, say) => ({ say, at: { el: `#tabs [data-m=${m}]` } }), bed = ok => { const k = Object.keys(s.beds).find(k => ok(s.beds[k])); return k && { bed: k }; };
  if (!id) return null;
  if (id === 'nest') return ui.mode !== 'buy' ? tab('buy', 'Tap Buy') : !ui.tool ? { say: 'Choose something you like', at: null } : ui.ghost ? { say: 'Happy with it? Tap Put here', at: { el: '#put' } } : { say: 'Tap the spot where it should go', at: null };
  if (id === 'sell') return ui.mode !== 'garden' ? tab('garden', 'Tap Garden') : { say: 'Tap the basket to sell it all', at: { el: '.sell' } };
  if (ui.mode === 'build' || ui.mode === 'buy') return tab('live', 'Tap Live to go back');
  if (ui.tool) return { say: 'Tap ✕ to put that down first', at: { el: '#drop' } };
  if (ui.busy) return { say: `${n} is on the way`, at: null };
  if (id === 'cuddle') return { say: `Tap ${n}`, at: { pet: true } };
  if (id === 'water') return { say: 'Tap the veg bed with the 💧', at: bed(b => b.crop && !ripe(b) && b.wet <= 0) };
  if (id === 'plant') return ui.menu ? { say: 'Choose a seed. Carrots are quickest', at: null } : { say: 'Tap an empty veg bed', at: bed(b => !b.crop) };
  if (id === 'pick') { const at = bed(ripe); return at ? { say: 'Tap the veg bed with the 🧺', at } : ui.speed === 1 ? { say: 'Nearly ready. Tap the clock to speed up time', at: { el: '#time' } } : { say: 'Nearly ready…', at: null }; }
  const it = s.items.find(i => THING[id]?.includes(i.type)); return it ? { say: `Tap the ${ITEMS[it.type].name.toLowerCase()}`, at: { item: it } } : null;
}
export const seedFacts = c => `${CROPS[c].name} · ${CROPS[c].hours} hours · worth ${CROPS[c].gives * CROPS[c].sells}`;
