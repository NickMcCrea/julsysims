// The pink note: what to do next, in words, and what to point at. The first few show a new player round the village.
// After that it says what's waiting today, if anything. Every step must say exactly what to tap: she should never have to guess.
import { CROPS, GOODS } from './catalog.js';
import { ripe } from './world.js';
import { byType } from './village.js';
import { isNight, canGive } from './life.js';

const bed = (s, ok) => { const k = Object.keys(s.beds).find(k => ok(s.beds[k])); return k && { bed: k }; };
const dry = b => b.crop && !ripe(b) && b.wet <= 0;
const FIRST = ['mail', 'water', 'pick', 'favour', 'shop', 'decor', 'slept'];
export const learning = s => FIRST.some(k => !s.did[k]);

/**
 * ui: { mode, tool, ghost, menu, busy, there, speed }. busy: she is already off doing something. there: she has got to it.
 * Returns { icon, text, say, at } or null. at: { item }, { bed }, { folk }, or { el: selector }.
 */
export function note(s, ui) {
  const f = s.folk[0], tab = (m, say) => ({ say, at: { el: `#tabs [data-m=${m}]` } });
  const id = FIRST.find(k => !s.did[k] && !(k === 'water' && !bed(s, dry)) && !(k === 'decor' && !Object.keys(s.store).length) && !(k === 'slept' && !s.items.some(i => i.type === 'bed'))) ?? (s.mail ? 'mail' : f.favour ? 'favour' : null);
  if (!id) return null;
  const world = (say, at) => ui.mode !== 'live' ? tab('live', 'Tap Play to go back') : ui.busy ? { say: ui.there ? 'In a moment…' : 'On the way…', at: null } : { say, at };
  switch (id) {
    case 'mail': return { icon: '💌', text: 'There’s a letter for you', ...world('Tap the red letterbox by the gate', { item: byType('mailbox') }) };
    case 'water': return { icon: '💧', text: 'One of your plants is thirsty', ...world('Tap the veg bed with the 💧', bed(s, dry)) };
    case 'pick': case 'favour': {
      const asked = id === 'favour', want = f.favour, icon = asked && want ? GOODS[want.want].icon : '🧺';
      if (asked && !s.did.met) return { icon: '👋', text: `Go and meet ${f.name}, next door`, ...world(isNight(s) ? `${f.name}’s asleep. Tap your bed to sleep till morning` : `Tap ${f.name} to say hello`, isNight(s) ? { item: s.items.find(i => i.type === 'bed') } : { folk: f.kind }) };
      if (asked && !want) return null;
      const text = asked ? `${f.name} would love ${want.n > 1 ? want.n + ' ' : 'a '}${GOODS[want.want].name.toLowerCase()}` : 'Your first carrots are nearly ready';
      if (asked && canGive(s, f)) return { icon, text, ...world(`You’ve got ${want.n > 1 ? 'them' : 'one'}! Tap ${f.name}`, { folk: f.kind }) };
      if (asked && !(want.want in CROPS)) return { icon, text, say: 'Look round the village and tap one to pick it up', at: null };
      const right = b => !asked || b.crop === want.want, got = bed(s, b => ripe(b) && right(b)); if (got) return { icon, text, ...world('Tap the veg bed with the 🧺', got) };
      if (bed(s, b => b.crop && right(b) && !dry(b))) return { icon, text, ...world(ui.speed === 1 ? 'They’re growing. Tap the clock to speed up time' : 'They’re growing…', ui.speed === 1 ? { el: '#time' } : null) };
      const thirsty = bed(s, b => dry(b) && right(b)); if (thirsty) return { icon, text, ...world('Tap the veg bed with the 💧', thirsty) };
      const empty = bed(s, b => !b.crop); return { icon, text, ...(ui.menu ? { say: `Choose ${CROPS[asked ? want.want : 'carrot'].name.toLowerCase()}`, at: null } : world(empty ? 'Tap an empty veg bed to plant some' : 'Pick something first, to make room', empty ?? null)) };
    }
    case 'shop': return { icon: '🛍️', text: 'Marmalade’s shop is just past next door', ...world('Tap the counter to go in', { item: byType('counter') }) };
    case 'decor': return { icon: '🎁', text: 'You’ve something new for your home', ...(ui.mode !== 'decor' ? tab('decor', 'Tap Decorate') : !ui.tool ? { say: 'Choose what to put out', at: { el: '#tray .card' } } : ui.ghost ? { say: 'Happy with it? Tap Put here', at: { el: '#put' } } : { say: 'Tap the spot where it should go', at: null }) };
    case 'slept': return { icon: '🌙', text: 'Every morning brings something new', ...world('Tap your bed to sleep till morning', { item: s.items.find(i => i.type === 'bed') }) };
  }
}
