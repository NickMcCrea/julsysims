// The pink note: what to do next, in words, and what to point at. The first few show a new player round the village.
// After that it suggests something for today, and always has something to say. Tapping it does what it says,
// so every step must say exactly what to tap: she should never have to guess.
import { CROPS, FINDS, DISHES, GOODS, ITEMS } from './catalog.js';
import { ripe } from './world.js';
import { byType } from './village.js';
import { isNight, canGive, canCook, spareWorth, goal, party, partied, festivalOn, fullPage, dipped } from './life.js';

const bed = (s, ok) => { const k = Object.keys(s.beds).find(k => ok(s.beds[k])); return k && { bed: k }; };
const dry = b => b.crop && !ripe(b) && b.wet <= 0;
const FIRST = ['mail', 'water', 'pick', 'favour', 'shop', 'decor', 'slept'];
export const learning = s => FIRST.some(k => !s.did[k]);

/**
 * ui: { mode, tool, ghost, menu, busy, there, speed }. busy: she is already off doing something. there: she has got to it.
 * Returns { icon, text, say, at }. at: { item }, { bed }, { folk }, { find }, { el: selector }, or null when there's nothing to tap.
 */
export function note(s, ui) {
  // Whoever is most worth seeing: somebody new, then whoever can be given what they asked for.
  const could = f => f.favour && (canGive(s, f) || (f.favour.want in FINDS ? Object.values(s.finds).includes(f.favour.want) : f.favour.want in DISHES ? stove && canCook(s, f.favour.want) : bed(s, b => !b.crop) && !bed(s, b => b.crop === f.favour.want)));
  const stove = s.items.find(i => i.type === 'stove'), fresh = s.folk.find(f => !f.met && f.home !== 'next'), f = !s.did.favour ? s.folk[0] : s.folk.find(f => canGive(s, f)) ?? s.folk.find(could) ?? s.folk[0], alone = s.folk.find(f => f.visited !== s.day);
  const own = s.items.find(i => i.type === 'bed'), store = Object.keys(s.store).length, night = isNight(s), want = goal(s), dish = stove && s.recipes.find(d => !s.cooked[d] && canCook(s, d)), fest = festivalOn(s);
  const tab = (m, say) => ({ say, at: { el: `#tabs [data-m=${m}]` } });
  const world = (say, at) => ui.mode !== 'live' ? tab('live', 'Tap Play to go back') : ui.busy ? { say: ui.there ? 'In a moment…' : 'On the way…', at: null } : { say, at };
  const table = () => byType('picnic');
  const S = {
    net: () => ({ icon: '🪣', text: 'Dipping your net', say: ui.net === 'bite' ? 'Now! Tap anywhere!' : 'Wait for the ❗, then tap anywhere', at: null }),
    party: () => ({ icon: fest.icon, text: `It’s the ${fest.name}!`, ...world(party(s) ? 'Tap the table by the pond' : ui.speed === 1 ? 'It starts at ten. Tap the clock to speed up time' : 'It starts at ten, by the pond', party(s) ? { item: table() } : ui.speed === 1 ? { el: '#time' } : null) }),
    hello: () => ({ icon: '👋', text: `${fresh.name} has moved in up the lane`, ...world(`Tap ${fresh.name} to say hello`, { folk: fresh.kind }) }),
    page: () => ({ icon: '📖', text: 'You’ve filled a page of the village book', say: 'Tap Book for your present', at: { el: '#tabs [data-m=book]' } }),
    cook: () => ({ icon: DISHES[dish].icon, text: `You could make ${DISHES[dish].one}`, ...world('Tap your stove', { item: stove }) }),
    pond: () => ({ icon: '🪣', text: 'Something’s splashing in the pond', ...world('Tap the pond to dip your net', { item: byType('bigpond') }) }),
    mail: () => ({ icon: '💌', text: 'There’s a letter for you', ...world('Tap the red letterbox by your gate', { item: byType('mailbox') }) }),
    water: () => ({ icon: '💧', text: 'One of your plants is thirsty', ...world('Tap the veg bed with the 💧', bed(s, dry)) }),
    ripe: () => ({ icon: '🧺', text: 'Something’s ready to pick', ...world('Tap the veg bed with the 🧺', bed(s, ripe)) }),
    pick: () => grow('carrot', 'Your first carrots are nearly ready', () => true),
    meet: () => ({ icon: '👋', text: `Go and meet ${f.name}, next door`, ...world(`Tap ${f.name} to say hello`, { folk: f.kind }) }),
    chat: () => ({ icon: '💬', text: `You haven’t seen ${alone.name} today`, ...world(`Tap ${alone.name} for a chat`, { folk: alone.kind }) }),
    favour: () => {
      const { want, n } = f.favour, many = n > 1 ? n + ' ' : '', text = `${f.name} would love ${GOODS[want].one ?? many + GOODS[want].name.toLowerCase()}`, icon = GOODS[want].icon;
      if (canGive(s, f)) return { icon, text, ...world(`You’ve got ${n > 1 ? 'them' : 'one'}! Tap ${f.name}`, { folk: f.kind }) };
      if (want in DISHES) return { icon, text, ...world('Tap your stove to make it', { item: stove }) };
      if (want in CROPS) return grow(want, text, b => b.crop === want);
      const k = Object.keys(s.finds).find(k => s.finds[k] === want); return { icon, text, ...world(k ? 'There’s one in the village. Tap here to go and get it' : 'Keep an eye out for one', k ? { find: k } : null) };
    },
    shop: () => ({ icon: '🛍️', text: 'Your cottage is a bit bare', ...world('Tap the shop counter to see what’s in', { item: byType('counter') }) }),
    sell: () => ({ icon: '🪙', text: `Your bag’s worth ${spareWorth(s)} coins`, ...world('Tap the shop counter to sell it', { item: byType('counter') }) }),
    decor: () => ({ icon: '🎁', text: 'You’ve something new for your home', ...(ui.mode !== 'decor' ? tab('decor', 'Tap Decorate') : !ui.tool ? { say: 'Choose what to put out', at: { el: '#tray .card' } } : ui.ghost ? { say: 'Drag it where you like, then tap Put here', at: { el: '#put' } } : { say: 'Tap the spot where it should go', at: null }) }),
    home: () => ({ icon: '🛋️', text: want.step ? `You could have a ${want.name}!` : `Your cottage could do with a ${want.name}`, ...world(`${want.step ? 'The builders cost' : 'It’s'} 🪙 ${want.price}. Tap the shop counter`, { item: byType('counter') }) }),
    plant: () => ({ icon: '🌱', text: 'There’s room to plant something', ...(ui.menu ? { say: 'Choose what to grow', at: null } : world('Tap an empty veg bed', bed(s, b => !b.crop))) }),
    slept: () => ({ icon: '🌙', text: 'Every morning brings something new', ...world('Tap your bed to sleep till morning', { item: own }) }),
    night: () => ({ icon: '🌙', text: 'It’s late, and everyone’s asleep', ...world('Tap your bed to sleep till morning', { item: own }) }),
    done: () => ({ icon: '☀️', text: s.works ? 'The builders are coming tonight' : want ? `Saving for a ${want.name}: ${s.coins} of ${want.price} coins` : 'That’s everything for today', ...(own ? world('Potter about, or tap your bed for a new day', { item: own }) : { say: 'Potter about as long as you like', at: null }) }),
  };
  function grow(want, text, right) {
    const icon = CROPS[want].icon, say = (t, at) => ({ icon, text, ...world(t, at) }), got = bed(s, b => ripe(b) && right(b)), thirsty = bed(s, b => dry(b) && right(b)), empty = bed(s, b => !b.crop);
    if (got) return say('They’re ready! Tap the veg bed with the 🧺', got);
    if (bed(s, b => b.crop && right(b) && !dry(b))) return say(ui.speed === 1 ? 'Still growing. Tap the clock to speed up time' : 'Still growing. Not long now…', ui.speed === 1 ? { el: '#time' } : null);
    if (thirsty) return say('Tap the veg bed with the 💧', thirsty);
    if (ui.menu) return { icon, text, say: `Choose ${CROPS[want].name.toLowerCase()}`, at: null };
    return empty ? say('Tap an empty veg bed to plant some', empty) : say('Pick something first, to make room', null);
  }

  if (ui.net) return S.net();
  const first = FIRST.find(k => !s.did[k] && !(k === 'water' && !bed(s, dry)) && !(k === 'decor' && !store) && !(k === 'slept' && !own) && !(k === 'favour' && s.did.met && !f.favour));
  if (first) {
    if (first !== 'favour') return S[first]();
    if (night && own && (!s.did.met || canGive(s, f))) return S.night();
    return s.did.met ? S.favour() : S.meet();
  }
  // Today: what can be done right now, nicest first. Something still growing waits its turn.
  if (s.mail) return S.mail();
  if (party(s) && !partied(s)) return S.party();
  if (night && own) return S.night();
  if (fresh) return S.hello();
  if (f.favour && canGive(s, f)) return S.favour();
  if (bed(s, ripe)) return S.ripe(); if (bed(s, dry)) return S.water();
  if (could(f)) return S.favour();
  if (fullPage(s)) return S.page();
  if (alone) return S.chat();      // any visit counts, even if all they did was ask for something
  if (store) return S.decor();
  if (dish) return S.cook();
  if (want && s.coins >= want.price) return S.home();
  if (spareWorth(s) >= 15) return S.sell();
  if (bed(s, b => !b.crop) && s.coins >= CROPS.carrot.seed) return S.plant();
  if (fest && !partied(s) && !party(s) && !night) return S.party();
  if (dipped(s) < 6) return S.pond();
  return S.done();
}
