// The pink note: what to do next, in words, and what to point at. The first few show a new player round the village.
// After that it suggests something for today, and always has something to say. Tapping it does what it says,
// so every step must say exactly what to tap: she should never have to guess.
import { CROPS, FINDS, GOODS, ITEMS } from './catalog.js';
import { ripe } from './world.js';
import { byType } from './village.js';
import { isNight, canGive, spareWorth, nextBuy } from './life.js';

const bed = (s, ok) => { const k = Object.keys(s.beds).find(k => ok(s.beds[k])); return k && { bed: k }; };
const dry = b => b.crop && !ripe(b) && b.wet <= 0;
const FIRST = ['mail', 'water', 'pick', 'favour', 'shop', 'decor', 'slept'];
export const learning = s => FIRST.some(k => !s.did[k]);

/**
 * ui: { mode, tool, ghost, menu, busy, there, speed }. busy: she is already off doing something. there: she has got to it.
 * Returns { icon, text, say, at }. at: { item }, { bed }, { folk }, { find }, { el: selector }, or null when there's nothing to tap.
 */
export function note(s, ui) {
  const f = s.folk[0], own = s.items.find(i => i.type === 'bed'), store = Object.keys(s.store).length, night = isNight(s), buy = nextBuy(s);
  const tab = (m, say) => ({ say, at: { el: `#tabs [data-m=${m}]` } });
  const world = (say, at) => ui.mode !== 'live' ? tab('live', 'Tap Play to go back') : ui.busy ? { say: ui.there ? 'In a moment…' : 'On the way…', at: null } : { say, at };
  const S = {
    mail: () => ({ icon: '💌', text: 'There’s a letter for you', ...world('Tap the red letterbox by your gate', { item: byType('mailbox') }) }),
    water: () => ({ icon: '💧', text: 'One of your plants is thirsty', ...world('Tap the veg bed with the 💧', bed(s, dry)) }),
    ripe: () => ({ icon: '🧺', text: 'Something’s ready to pick', ...world('Tap the veg bed with the 🧺', bed(s, ripe)) }),
    pick: () => grow('carrot', 'Your first carrots are nearly ready', () => true),
    meet: () => ({ icon: '👋', text: `Go and meet ${f.name}, next door`, ...world(`Tap ${f.name} to say hello`, { folk: f.kind }) }),
    chat: () => ({ icon: '💬', text: `You haven’t seen ${f.name} today`, ...world(`Tap ${f.name} for a chat`, { folk: f.kind }) }),
    favour: () => {
      const { want, n } = f.favour, many = n > 1 ? n + ' ' : '', text = `${f.name} would love ${GOODS[want].one ?? many + GOODS[want].name.toLowerCase()}`, icon = GOODS[want].icon;
      if (canGive(s, f)) return { icon, text, ...world(`You’ve got ${n > 1 ? 'them' : 'one'}! Tap ${f.name}`, { folk: f.kind }) };
      if (want in CROPS) return grow(want, text, b => b.crop === want);
      const k = Object.keys(s.finds).find(k => s.finds[k] === want); return { icon, text, ...world(k ? 'There’s one in the village. Tap here to go and get it' : 'Keep an eye out for one', k ? { find: k } : null) };
    },
    shop: () => ({ icon: '🛍️', text: 'Your cottage is a bit bare', ...world('Tap the shop counter to see what’s in', { item: byType('counter') }) }),
    sell: () => ({ icon: '🪙', text: `Your bag’s worth ${spareWorth(s)} coins`, ...world('Tap the shop counter to sell it', { item: byType('counter') }) }),
    decor: () => ({ icon: '🎁', text: 'You’ve something new for your home', ...(ui.mode !== 'decor' ? tab('decor', 'Tap Decorate') : !ui.tool ? { say: 'Choose what to put out', at: { el: '#tray .card' } } : ui.ghost ? { say: 'Drag it where you like, then tap Put here', at: { el: '#put' } } : { say: 'Tap the spot where it should go', at: null }) }),
    home: () => ({ icon: '🛋️', text: `Your cottage could do with a ${ITEMS[buy].name.toLowerCase()}`, ...world(`It’s 🪙 ${ITEMS[buy].price}. Tap the shop counter`, { item: byType('counter') }) }),
    plant: () => ({ icon: '🌱', text: 'There’s room to plant something', ...(ui.menu ? { say: 'Choose what to grow', at: null } : world('Tap an empty veg bed', bed(s, b => !b.crop))) }),
    slept: () => ({ icon: '🌙', text: 'Every morning brings something new', ...world('Tap your bed to sleep till morning', { item: own }) }),
    night: () => ({ icon: '🌙', text: 'It’s late, and everyone’s asleep', ...world('Tap your bed to sleep till morning', { item: own }) }),
    done: () => ({ icon: '☀️', text: buy ? `Saving for a ${ITEMS[buy].name.toLowerCase()}: ${s.coins} of ${ITEMS[buy].price} coins` : 'That’s everything for today', ...(own ? world('Potter about, or tap your bed for a new day', { item: own }) : { say: 'Potter about as long as you like', at: null }) }),
  };
  function grow(want, text, right) {
    const icon = CROPS[want].icon, say = (t, at) => ({ icon, text, ...world(t, at) }), got = bed(s, b => ripe(b) && right(b)), thirsty = bed(s, b => dry(b) && right(b)), empty = bed(s, b => !b.crop);
    if (got) return say('They’re ready! Tap the veg bed with the 🧺', got);
    if (bed(s, b => b.crop && right(b) && !dry(b))) return say(ui.speed === 1 ? 'Still growing. Tap the clock to speed up time' : 'Still growing. Not long now…', ui.speed === 1 ? { el: '#time' } : null);
    if (thirsty) return say('Tap the veg bed with the 💧', thirsty);
    if (ui.menu) return { icon, text, say: `Choose ${CROPS[want].name.toLowerCase()}`, at: null };
    return empty ? say('Tap an empty veg bed to plant some', empty) : say('Pick something first, to make room', null);
  }

  const first = FIRST.find(k => !s.did[k] && !(k === 'water' && !bed(s, dry)) && !(k === 'decor' && !store) && !(k === 'slept' && !own) && !(k === 'favour' && s.did.met && !f.favour));
  if (first) {
    if (first !== 'favour') return S[first]();
    if (night && own && (!s.did.met || canGive(s, f))) return S.night();
    return s.did.met ? S.favour() : S.meet();
  }
  // Today: what can be done right now, nicest first. Something still growing waits its turn.
  if (s.mail) return S.mail();
  if (night && own) return S.night();
  if (f.favour && canGive(s, f)) return S.favour();
  if (bed(s, ripe)) return S.ripe(); if (bed(s, dry)) return S.water();
  if (f.favour && (f.favour.want in FINDS ? Object.values(s.finds).includes(f.favour.want) : bed(s, b => !b.crop) && !bed(s, b => b.crop === f.favour.want))) return S.favour();
  if (f.visited !== s.day) return S.chat();      // any visit counts, even if all they did was ask for something
  if (store) return S.decor();
  if (buy && s.coins >= ITEMS[buy].price) return S.home();
  if (spareWorth(s) >= 15) return S.sell();
  if (bed(s, b => !b.crop) && s.coins >= CROPS.carrot.seed) return S.plant();
  return S.done();
}
