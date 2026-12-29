// Village life: days, letters, things to find, the shop's stock, the neighbour, friendship and favours. No drawing in here.
import { ITEMS, HOME, FINDS, GOODS, CROPS, MAP } from './catalog.js';
import { V, HOUSE, STROLLS } from './village.js';
import { key, onLot, blocked, carry, keepInStore } from './world.js';

const pickOne = (list, rnd = Math.random) => list[Math.floor(rnd() * list.length)];
/** Days start at six in the morning. The first is day 1. */
export const dayOf = s => Math.floor((s.mins - 360) / 1440) + 1;
export const hourOf = s => s.mins / 60 % 24;
export const isNight = s => hourOf(s) >= 22 || hourOf(s) < 6.5;

// ---------- seasons and weather ----------
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'], WEEK = 7;
/** Each season lasts a week of village days. Everyone moves in in spring. */
export const seasonOf = s => SEASONS[Math.floor((dayOf(s) - 1) / WEEK) % 4];
/** Is this the first day of a season? */
export const turned = s => dayOf(s) > 1 && (dayOf(s) - 1) % WEEK === 0;
/** The hours it rains on a day, [from, to], or null. Always the same for the same day, so it needn't be saved. */
export function showers(day) {
  if (day < 3) return null; const r = Math.sin(day * 78.233) * 43758.5453, a = r - Math.floor(r), b = a * 97 - Math.floor(a * 97); if (a > 0.32) return null;
  const from = 9 + Math.floor(b * 7); return [from, from + 3 + Math.floor(a * 9)];
}
/** How hard it's raining (or, in winter, snowing), from 0 to 1. */
export function raining(s) { const w = showers(dayOf(s)), h = hourOf(s); return w ? Math.max(0, Math.min(1, (h - w[0]) * 3, (w[1] - h) * 3)) : 0; }

export function startLife(s) {
  // Nobody lives next door to themselves.
  const [kind, name] = s.animal.kind === 'bunny' ? ['fox', 'Maple'] : ['bunny', 'Clover'];
  s.folk = [{ kind, name, x: HOUSE.start[0], y: HOUSE.start[1], friend: 0, chatted: 0, gifted: 0, favour: { want: 'carrot', n: 3 }, gifts: 0 }];
  s.finds = {}; s.seen = {}; s.did = {}; s.letters = []; s.day = dayOf(s); s.mail = 'welcome'; restock(s); scatter(s);
}

/** A new morning: fresh stock, more to find, perhaps a letter, perhaps a favour. Nothing is ever taken away. */
export function newDay(s, rnd = Math.random) {
  s.day = dayOf(s); restock(s, rnd);
  for (const f of s.folk) if (!f.favour) f.favour = newFavour(s, f, rnd);
  scatter(s, rnd);
  if (!s.mail) { const can = Object.keys(LETTERS).filter(l => !s.letters.includes(l) && (LETTERS[l].when?.(s) ?? true)); s.mail = can.length ? pickOne(can, rnd) : rnd() < 0.5 ? 'shop' : null; }
}

// ---------- things to find ----------
const free = (s, x, y) => !onLot(x, y) && !blocked(s, x, y) && !V.floors[key(x, y)] && !s.finds[key(x, y)] && !STROLLS.some(p => p[0] === x && p[1] === y);
function scatter(s, rnd = Math.random) {
  const kinds = Object.keys(FINDS), wanted = s.folk.map(f => f.favour?.want).filter(w => w in FINDS), bag = kinds.flatMap(k => Array(FINDS[k].often).fill(k));
  // If somebody has asked for one, there is always one about, even when there's plenty else.
  const missing = () => wanted.find(w => !s.basket[w] && !Object.values(s.finds).includes(w));
  for (let i = 0; i < 2000 && (Object.keys(s.finds).length < 9 || missing()); i++) {
    const x = Math.floor(rnd() * MAP.w), y = Math.floor(rnd() * MAP.h); if (!free(s, x, y) || (y < 13 && rnd() < 0.6)) continue;
    s.finds[key(x, y)] = missing() ?? pickOne(bag, rnd);
  }
}
export function pickUp(s, k) { const f = s.finds[k]; if (!f) return null; delete s.finds[k]; carry(s, f); const first = !s.seen[f]; s.seen[f] = (s.seen[f] ?? 0) + 1; return { find: f, first }; }

// ---------- the shop ----------
/** What her cottage hasn't got yet, best first. */
export const wanted = s => HOME.filter(t => !s.store[t] && !s.items.some(i => i.type === t));
/** The next of those that the shop has today. */
export const nextBuy = s => wanted(s).find(t => s.stock.includes(t));
function restock(s, rnd = Math.random) {
  // Always a few things the cottage could do with, then whatever Marmalade fancies.
  const all = Object.keys(ITEMS).filter(t => !ITEMS[t].fixed), out = wanted(s).slice(0, 3); while (out.length < 6) { const t = pickOne(all, rnd); if (!out.includes(t)) out.push(t); }
  s.stock = out;
}
export function buy(s, type) { if (s.coins < ITEMS[type].price) return false; s.coins -= ITEMS[type].price; keepInStore(s, type); s.did.shop = 1; return true; }
export function sellBack(s, type) { if (!s.store[type]) return 0; keepInStore(s, type, -1); s.coins += ITEMS[type].price; return ITEMS[type].price; }
/** How many of a good she can sell without letting down someone who asked for it. */
export const spare = (s, g) => Math.max(0, (s.basket[g] ?? 0) - s.folk.reduce((n, f) => n + (f.favour?.want === g ? f.favour.n : 0), 0));
export const spareWorth = s => Object.keys(s.basket).reduce((n, g) => n + spare(s, g) * GOODS[g].sells, 0);
export function sellGoods(s, only = null) {
  let c = 0; for (const g of only ? [only] : Object.keys(s.basket)) { const n = spare(s, g); if (n) { carry(s, g, -n); c += n * GOODS[g].sells; } }
  s.coins += c; if (c) s.did.shop = 1; return c;
}

// ---------- friendship ----------
const LEVELS = [0, 3, 8, 15, 24, 35], PRESENTS = ['toybox', 'pond', 'sofa', 'bench', 'tv'];
export const hearts = f => LEVELS.filter(n => f.friend >= n).length - 1;
/** Grow a friendship. A new heart brings a present, which is put in her store: returns it, or null. */
function befriend(s, f, n) {
  const was = hearts(f); f.friend += n; if (hearts(f) === was) return null;
  const type = PRESENTS[f.gifts++ % PRESENTS.length]; keepInStore(s, type); return type;
}
function newFavour(s, f, rnd) {
  const crops = ['carrot', 'strawberry', ...(s.day > 3 ? ['tomato'] : []), ...(s.day > 6 ? ['pumpkin'] : [])], g = rnd() < 0.5 ? pickOne(crops, rnd) : pickOne(Object.keys(FINDS).filter(k => FINDS[k].often > 1), rnd);
  return { want: g, n: g in FINDS || g === 'pumpkin' ? 1 : 3 };
}
export const canGive = (s, f) => !!f.favour && (s.basket[f.favour.want] ?? 0) >= f.favour.n;
export function doFavour(s, f) {
  if (!canGive(s, f)) return null; const { want, n } = f.favour, coins = n * GOODS[want].sells * 2 + 15;
  carry(s, want, -n); s.coins += coins; f.favour = null; s.did.favour = 1; return { coins, present: befriend(s, f, 3) };
}
export const LOVES = { bunny: ['clover', 'strawberry', 'carrot'], fox: ['gem', 'feather'], bear: ['mushroom', 'acorn'], cat: ['shell', 'feather'] };
export function givePresent(s, f, g) {
  if (f.gifted === s.day || !s.basket[g]) return null; carry(s, g, -1); f.gifted = s.day; const loved = LOVES[f.kind].includes(g); return { loved, present: befriend(s, f, loved ? 3 : 1) };
}

// ---------- what they say ----------
const ASK = {
  carrot: 'I’m making carrot cake and I’ve eaten all the carrots. Could you spare three?', strawberry: 'It’s a jam day! I need three strawberries. Four if you count the one I’d eat.',
  tomato: 'I promised everyone soup. Then I looked in the cupboard. Three tomatoes would save me.', pumpkin: 'I’d love one big pumpkin. I’m going to draw a face on it and call it Gerald.',
  shell: 'I lost my lucky shell down by the pond. If you see a pink one, would you bring it?', mushroom: 'Have you seen those spotty mushrooms? I want one for my windowsill. Just to look at!',
  acorn: 'I’m planting a tree for when I’m old. Could you find me some acorns?', feather: 'I’m making a hat. It needs a blue feather, or it’s only a bowl.', clover: 'They say there’s a four-leaf clover about. I’ve looked at nine hundred. Yours might be the one!',
};
const CHAT = [
  { say: 'I talk to my flowers every morning. The roses are terrible gossips.' }, { say: 'If you sit on the bench by the pond long enough, you forget what you came for. It’s lovely.' },
  { say: 'I burnt the biscuits. I’m telling everyone they’re “rustic”.' }, { say: 'Marmalade changes the shop round every night. I’ve never once caught it happening.' },
  { say: 'Good morning! Your fur looks very fluffy today.', when: s => hourOf(s) < 11 }, { say: 'The lanterns are coming on. This is my favourite bit of the day.', when: s => hourOf(s) > 18.5 },
  { say: 'Is that a sunflower in your garden? I can see it from my window!', when: s => Object.values(s.beds).some(b => b.crop === 'sunflower') },
  { say: 'Your veg looks thirsty, you know. Mine always sulk if I forget.', when: s => Object.values(s.beds).some(b => b.crop && b.wet <= 0 && b.grown < CROPS[b.crop].hours) },
  { say: 'I saw something shiny in the meadow and then I sneezed and lost it.', when: s => Object.values(s.finds).includes('gem') },
  { say: 'I love the rain. It does all my watering and never asks for anything.', when: s => raining(s) > 0 && seasonOf(s) !== 'winter' }, { say: 'It’s snowing! I’m going to stand here and look poetic.', when: s => raining(s) > 0 && seasonOf(s) === 'winter' },
  { say: 'The apple blossom’s out. I’ve been sneezing with happiness.', when: s => seasonOf(s) === 'spring' }, { say: 'I swept up all the leaves. Then I jumped in them. Now I’m sweeping again.', when: s => seasonOf(s) === 'autumn' },
  { say: 'My paws are cold but my kettle is warm. That’s winter for you.', when: s => seasonOf(s) === 'winter' }, { say: 'It’s so sunny that I’ve hung the washing out twice. It was the same washing.', when: s => seasonOf(s) === 'summer' && !raining(s) },
  { say: 'I’m so glad it was you who moved in next door.', at: 1 }, { say: 'I kept you the corner piece. That’s how you know it’s serious.', at: 2 }, { say: 'I told my mum about you. She says you sound sensible. I didn’t correct her.', at: 2 },
  { say: 'When I hear your gate, I put the kettle on.', at: 3 }, { say: 'You’re my best friend. I’m not saying it to get carrots. Although.', at: 4 },
];
export const askFor = f => ASK[f.favour.want] ?? `Could you bring me ${f.favour.n} ${GOODS[f.favour.want].name.toLowerCase()}?`;
export function chat(s, f, rnd = Math.random) {
  const can = CHAT.filter(c => c.say !== f.last && hearts(f) >= (c.at ?? 0) && (c.when?.(s) ?? true)), c = pickOne(can, rnd); f.last = c.say;
  let present = null; if (f.chatted !== s.day) { f.chatted = s.day; present = befriend(s, f, 1); } return { say: c.say, present };
}

// ---------- letters ----------
// gift: { item }, { coins } or { good, n }.
export const LETTERS = {
  welcome:  { from: 'Marmalade, at the shop', say: 'Welcome to the village! The cottage is a bit bare, I’m afraid, so here’s a lamp to start you off. Come and see me at the shop when you want a few more things.', gift: { item: 'lamp' } },
  jam:      { from: 'Clover, next door', say: 'I made too much jam. I also made too much toast. Here are some coins, because the jam’s gone now.', gift: { coins: 20 } },
  seeds:    { from: 'The Village Garden Club', say: 'We’ve been admiring your garden over the fence. We hope that’s all right. Please have some strawberries.', gift: { good: 'strawberry', n: 4 }, when: s => s.day > 2 },
  mum:      { from: 'Mum', say: 'Are you eating properly? Are you warm? I’ve sent a chair. Sit on it. All my love.', gift: { item: 'chair' }, when: s => s.day > 1 },
  lost:     { from: 'Nobody in particular', say: 'If you’ve found this letter, well done. Finders keepers.', gift: { good: 'gem', n: 1 }, when: s => s.day > 3 },
  plant:    { from: 'Marmalade, at the shop', say: 'This plant kept looking at me. It’s yours now.', gift: { item: 'plant' }, when: s => s.day > 2 },
  heart:    { from: 'Clover, next door', say: 'I’m not good at saying things out loud, so I’m writing it. It’s nice having you here. That’s all. Look after these.', gift: { item: 'flowers' }, when: s => hearts(s.folk[0]) > 1 },
  shop:     { from: 'Marmalade, at the shop', say: 'New things on the shelves today. Bring your pockets. Here’s a little something to put in them.', gift: { coins: 10 } },
};
/** Open today's post: takes the gift out and returns the letter. */
export function openMail(s) {
  const l = LETTERS[s.mail]; if (!l) return null; const { item, coins, good, n } = l.gift; if (item) keepInStore(s, item); if (coins) s.coins += coins; if (good) carry(s, good, n);
  if (!s.letters.includes(s.mail)) s.letters.push(s.mail); s.mail = null; s.did.mail = 1; return l;
}
// Letters are signed by whoever really lives next door.
export const signed = (s, l) => l.from.replace('Clover', s.folk[0].name);
