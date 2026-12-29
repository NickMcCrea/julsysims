// Village life: days, letters, things to find, the shop's stock, the neighbour, friendship and favours. No drawing in here.
import { ITEMS, HOME, FINDS, GOODS, CROPS, DISHES, PONDFOLK, FESTIVALS, MAP } from './catalog.js';
import { V, DOORSTEPS, STROLLS, PARTY } from './village.js';
import { key, onLot, blocked, carry, keepInStore, veg, eatVeg } from './world.js';
import { STEPS, nextStep, wants, buildWorks } from './cottage.js';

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

/** Is this good, or crop, or creature about at this time of year? */
export const inSeason = (s, t) => !t?.season || t.season === seasonOf(s);
/** The festival today, if there is one: the fifth day of each season. */
export const festivalOn = s => (dayOf(s) - 1) % WEEK === 4 ? FESTIVALS[seasonOf(s)] : null;
/** The same, but only while it's going on. */
export const party = s => hourOf(s) >= 10 && hourOf(s) < 21 ? festivalOn(s) : null;

/** What newer versions keep that older saves haven't got. */
export function catchUp(s) {
  s.built ??= []; s.works ??= null; s.fresh ??= null; s.rooms ??= {};                          // the cottage
  for (const k of ['grown', 'pond', 'cooked', 'fests', 'pages']) s[k] ??= {};    // the village book
  s.dips ??= { day: 0, n: 0 }; s.recipes ??= ['feastbowl', 'jam'];
  for (const f of s.folk) { f.home ??= 'next'; f.visited ??= f.chatted ?? 0; }
  return s;
}
export function startLife(s) {
  // Nobody lives next door to themselves.
  const [kind, name] = s.animal.kind === 'bunny' ? ['fox', 'Maple'] : ['bunny', 'Clover'];
  s.folk = [person(kind, name, 'next', { want: 'carrot', n: 3 })]; catchUp(s);
  s.finds = {}; s.seen = {}; s.did = {}; s.letters = []; s.day = dayOf(s); s.mail = 'welcome'; restock(s); scatter(s);
}

const person = (kind, name, home, favour = null) => ({ kind, name, home, x: DOORSTEPS[home][0], y: DOORSTEPS[home][1], friend: 0, chatted: 0, gifted: 0, visited: 0, favour, gifts: 0 });
// Who comes to live in the empty houses: from what day if she has made friends with the last one, and by what day anyway.
const COMING = [{ home: 'bear', from: 4, by: 7 }, { home: 'fox', from: 9, by: 13 }], KINDS = { bear: 'Bramble', fox: 'Maple', bunny: 'Clover' };
function moveIn(s) {
  const next = COMING[s.folk.length - 1]; if (!next || s.day < next.from || (s.day < next.by && hearts(s.folk.at(-1)) < 1)) return;
  const free = k => k !== s.animal.kind && !s.folk.some(f => f.kind === k), kind = free(next.home) ? next.home : Object.keys(KINDS).find(free);
  if (kind) s.folk.push(person(kind, KINDS[kind], next.home));
}

/** A new morning: fresh stock, more to find, perhaps a letter, perhaps a favour. Nothing is ever taken away. */
export function newDay(s, rnd = Math.random) {
  s.day = dayOf(s); buildWorks(s); moveIn(s); restock(s, rnd);
  // Nobody goes on asking for what can't be had any more.
  for (const f of s.folk) if (f.favour && !canGive(s, f) && !gettable(s, f.favour.want)) f.favour = null;
  for (const f of s.folk) if (!f.favour) f.favour = newFavour(s, f, rnd);
  scatter(s, rnd);
  if (!s.mail) { const can = Object.keys(LETTERS).filter(l => !s.letters.includes(l) && (LETTERS[l].when?.(s) ?? true)); s.mail = can.length ? pickOne(can, rnd) : rnd() < 0.5 ? 'shop' : null; }
}

// ---------- things to find ----------
const free = (s, x, y) => !onLot(x, y) && !blocked(s, x, y) && !V.floors[key(x, y)] && !s.finds[key(x, y)] && !STROLLS.some(p => p[0] === x && p[1] === y);
function scatter(s, rnd = Math.random) {
  const kinds = Object.keys(FINDS).filter(k => inSeason(s, FINDS[k])), wanted = s.folk.map(f => f.favour?.want).filter(w => w in FINDS), bag = kinds.flatMap(k => Array(FINDS[k].often).fill(k));
  // If somebody has asked for one, there is always one about, even when there's plenty else.
  const missing = () => wanted.find(w => !s.basket[w] && !Object.values(s.finds).includes(w));
  for (let i = 0; i < 2000 && (Object.keys(s.finds).length < 13 || missing()); i++) {
    const x = Math.floor(rnd() * MAP.w), y = Math.floor(rnd() * MAP.h); if (!free(s, x, y) || (y < 13 && rnd() < 0.6)) continue;
    s.finds[key(x, y)] = missing() ?? pickOne(bag, rnd);
  }
}
export function pickUp(s, k) { const f = s.finds[k]; if (!f) return null; delete s.finds[k]; carry(s, f); const first = !s.seen[f]; s.seen[f] = (s.seen[f] ?? 0) + 1; return { find: f, first }; }

// ---------- the shop ----------
/** What her cottage hasn't got yet, best first. */
export const wanted = s => [...HOME, ...wants(s)].filter(t => !s.store[t] && !s.items.some(i => i.type === t));
/** The next of those that the shop has today. */
export const nextBuy = s => wanted(s).find(t => s.stock.includes(t));
/** What to save up for: a few things for the rooms she has, then a new room, and so on. { step } or { item }, or null. */
export function goal(s) { const step = nextStep(s), item = nextBuy(s); return step && !s.works && (wanted(s).length <= 3 || !item) ? { step, name: step.name.toLowerCase(), price: step.price } : item ? { item, name: ITEMS[item].name.toLowerCase(), price: ITEMS[item].price } : null; }
function restock(s, rnd = Math.random) {
  // Always a few things the cottage could do with, then whatever Marmalade fancies.
  const all = Object.keys(ITEMS).filter(t => !ITEMS[t].fixed && !ITEMS[t].prize), out = wanted(s).slice(0, 3); while (out.length < 6) { const t = pickOne(all, rnd); if (!out.includes(t)) out.push(t); }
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
const LEVELS = [0, 3, 9, 19, 33, 50], PRESENTS = { next: ['toybox', 'pond', 'sofa', 'bench', 'tv'], bear: ['beanbag', 'lantern', 'armchair', 'appletree', 'fireplace'], fox: ['lamp', 'flowers', 'dresser', 'clock', 'piano'] };
export const hearts = f => LEVELS.filter(n => f.friend >= n).length - 1;
/** Grow a friendship. A new heart brings a present, which is put in her store: returns it, or null. */
function befriend(s, f, n) {
  const was = hearts(f); f.friend += n; if (hearts(f) === was) return null;
  const mine = PRESENTS[f.home], type = mine[f.gifts++ % mine.length]; keepInStore(s, type); return type;
}
function newFavour(s, f, rnd) {
  const others = s.folk.filter(o => o !== f).map(o => o.favour?.want), fresh = list => { const l = list.filter(g => !others.includes(g) && g !== f.lastWant); return l.length ? l : list; };
  const crops = Object.keys(CROPS).filter(c => c !== 'sunflower' && inSeason(s, CROPS[c]) && (c !== 'tomato' || s.day > 3) && (!CROPS[c].season || s.day > 3)), dishes = s.items.some(i => i.type === 'stove') ? s.recipes.filter(d => gettable(s, d)) : [], r = rnd();
  const g = pickOne(fresh(dishes.length && r < 0.25 ? dishes : r < 0.6 ? crops : Object.keys(FINDS).filter(k => FINDS[k].often > 1 && inSeason(s, FINDS[k]))), rnd); f.lastWant = g;
  return { want: g, n: g in CROPS && CROPS[g].gives > 2 ? 3 : 1 };
}
/** Can this be grown, found or cooked at this time of year? */
export const gettable = (s, g) => g in DISHES ? s.items.some(i => i.type === 'stove') && Object.keys(DISHES[g].from).every(c => c === 'any' || inSeason(s, CROPS[c])) : inSeason(s, GOODS[g]);
export const canGive = (s, f) => !!f.favour && (s.basket[f.favour.want] ?? 0) >= f.favour.n;
export function doFavour(s, f) {
  if (!canGive(s, f)) return null; const { want, n } = f.favour, coins = n * GOODS[want].sells * 2 + 15;
  carry(s, want, -n); s.coins += coins; f.favour = null; s.did.favour = 1; return { coins, present: befriend(s, f, 3) };
}
export const LOVES = { bunny: ['clover', 'strawberry', 'carrot', 'tulip'], fox: ['gem', 'feather', 'redleaf', 'strawhat'], bear: ['mushroom', 'acorn', 'holly', 'melon'], cat: ['shell', 'feather'] };
export function givePresent(s, f, g) {
  if (f.gifted === s.day || !s.basket[g]) return null; carry(s, g, -1); f.gifted = s.day; const loved = g in DISHES || LOVES[f.kind].includes(g); return { loved, present: befriend(s, f, loved ? 3 : 1) };
}

// ---------- cooking ----------
/** The recipes a friendship has just brought, now written down. */
export function learn(s) {
  const got = Object.keys(DISHES).filter(d => { const t = DISHES[d].teacher; return t && !s.recipes.includes(d) && s.folk.some(f => f.home === t[0] && hearts(f) >= t[1]); }); s.recipes.push(...got); return got;
}
export const canCook = (s, d) => Object.entries(DISHES[d].from).every(([c, n]) => c === 'any' ? veg(s) >= n : (s.basket[c] ?? 0) >= n);
export function cook(s, d) {
  if (!canCook(s, d)) return null; for (const [c, n] of Object.entries(DISHES[d].from)) if (c === 'any') eatVeg(s, n); else carry(s, c, -n);
  carry(s, d); const first = !s.cooked[d]; s.cooked[d] = (s.cooked[d] ?? 0) + 1; return { dish: d, first };
}

// ---------- the pond ----------
export const DIPS = 6;                // how many hellos in a day come with a present
export const dipped = s => s.dips.day === s.day ? s.dips.n : 0;
export function dip(s, rnd = Math.random) {
  const night = hourOf(s) >= 20 || hourOf(s) < 5, can = Object.keys(PONDFOLK).filter(k => { const p = PONDFOLK[k]; return inSeason(s, p) && (!p.rain || raining(s) > 0) && (!p.night || night); });
  // Somebody new is twice as likely to come up as somebody she has met.
  const who = pickOne(can.flatMap(k => Array(PONDFOLK[k].often * (s.pond[k] ? 1 : 2)).fill(k)), rnd), n = dipped(s), coins = n < DIPS ? PONDFOLK[who].coins : 1, first = !s.pond[who];
  s.pond[who] = (s.pond[who] ?? 0) + 1; s.dips = { day: s.day, n: n + 1 }; s.coins += coins; return { who, coins, first };
}

// ---------- festivals ----------
export const partied = s => s.partied === s.day;
/** Join in, with something for the table or just a good appetite. Everybody likes her a little more, and there's a prize. */
export function joinIn(s, good = null) {
  const fest = party(s); if (!fest || partied(s)) return null; if (good) carry(s, good, -1);
  s.partied = s.day; s.fests[seasonOf(s)] = (s.fests[seasonOf(s)] ?? 0) + 1; keepInStore(s, fest.gift);
  const presents = s.folk.map(f => befriend(s, f, good ? 2 : 1)).filter(Boolean); return { gift: fest.gift, presents };
}

// ---------- the village book ----------
// all: what can go on the page. has: is it there yet? gift: for filling it.
export const PAGES = {
  finds:   { name: 'Finds',     icon: '🐚', all: Object.keys(FINDS),     has: (s, k) => !!s.seen[k],            gift: { item: 'clock' } },
  garden:  { name: 'Garden',    icon: '🥕', all: Object.keys(CROPS),     has: (s, k) => !!s.grown[k],           gift: { item: 'pond' } },
  pond:    { name: 'Pond',      icon: '🐸', all: Object.keys(PONDFOLK),  has: (s, k) => !!s.pond[k],            gift: { coins: 200 } },
  kitchen: { name: 'Kitchen',   icon: '🍰', all: Object.keys(DISHES),    has: (s, k) => !!s.cooked[k],          gift: { item: 'fireplace' } },
  cottage: { name: 'Cottage',   icon: '🏠', all: STEPS.map(t => t.id),   has: (s, k) => s.built.includes(k),    gift: { coins: 200 } },
  fests:   { name: 'Festivals', icon: '🎉', all: Object.keys(FESTIVALS), has: (s, k) => !!s.fests[k],           gift: { coins: 300 } },
};
export const onPage = (s, p) => PAGES[p].all.filter(k => PAGES[p].has(s, k)).length;
/** A page that's full, with its present still to collect. */
export const fullPage = s => Object.keys(PAGES).find(p => !s.pages[p] && onPage(s, p) === PAGES[p].all.length) ?? null;
export function collect(s, p) { if (s.pages[p] || onPage(s, p) < PAGES[p].all.length) return null; s.pages[p] = 1; const { item, coins } = PAGES[p].gift; if (item) keepInStore(s, item); if (coins) s.coins += coins; return PAGES[p].gift; }

// ---------- what they say ----------
const ASK = {
  carrot: 'I’m making carrot cake and I’ve eaten all the carrots. Could you spare three?', strawberry: 'It’s a jam day! I need three strawberries. Four if you count the one I’d eat.',
  tomato: 'I promised everyone soup. Then I looked in the cupboard. Three tomatoes would save me.', pumpkin: 'I’d love one big pumpkin. I’m going to draw a face on it and call it Gerald.',
  shell: 'I lost my lucky shell down by the pond. If you see a pink one, would you bring it?', mushroom: 'Have you seen those spotty mushrooms? I want one for my windowsill. Just to look at!',
  acorn: 'I’m planting a tree for when I’m old. Could you find me some acorns?', feather: 'I’m making a hat. It needs a blue feather, or it’s only a bowl.', clover: 'They say there’s a four-leaf clover about. I’ve looked at nine hundred. Yours might be the one!',
  tulip: 'Three tulips, for the table. Any colour. All right, red.', melon: 'It’s too hot to think. A melon would do my thinking for me.', cabbage: 'I need three frosty cabbages. Please don’t ask what for. It’s soup.',
  blossom: 'I want some fallen blossom to press in a book. I’ve got the book.', strawhat: 'I’ve lost my sunhat. Again. If you see one looking lonely, it’s mine.', redleaf: 'I’m looking for a perfect red leaf. I’ve found several that were nearly.', holly: 'Could you find some holly for my door? I’d go, but it knows me.',
  feastbowl: 'You know what I’d love? One of your garden bowls. I’ve been thinking about it since breakfast.', jam: 'I’ve got the toast ready. All I need is your strawberry jam.', cake: 'Is it too cheeky to ask for a carrot cake? It is. I’m asking.', soup: 'I’ve a cold nose and an empty bowl. Would you make some tomato soup?',
  sorbet: 'I dreamt about melon sorbet. Then I woke up, and there wasn’t any.', pie: 'Pumpkin pie. That’s it. That’s all I came to say.', stew: 'It’s a stew sort of day. Yours is the best stew. Do you see where I’m going with this?',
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
  { say: 'It’s the festival tomorrow! Down by the pond. I’ve ironed my ears.', when: s => dayOf(s) % WEEK === 4 }, { say: 'See you at the picnic table! I’m bringing a spoon, to be ready.', when: s => !!festivalOn(s) && !partied(s) },
  { say: 'If you dip a net in the pond at night, something glows. I didn’t stay to ask.' }, { say: 'It’s raining, so the snail will be about. He’s very polite.', when: s => raining(s) > 0 && seasonOf(s) !== 'winter' },
  { say: 'Is that a new room? I could hear hammering. I thought it was my heart.', when: s => s.built.length > 0 }, { say: 'Somebody’s been looking at the empty cottage up the lane. I waved. They waved. It’s going well.', when: s => s.folk.length < 3 },
  { home: 'bear', say: 'I moved here for the quiet. Then I found out I snore.' }, { home: 'bear', say: 'I’ve got a chair by the fire and nothing to do. I’m very busy.' }, { home: 'bear', say: 'The bees and I have an arrangement. They do the work and I say well done.' }, { home: 'bear', say: 'I built that shelf myself. Please don’t look at it for too long.' }, { home: 'bear', say: 'I was going to sleep all winter, but I didn’t want to miss anything.', when: s => seasonOf(s) === 'winter' },
  { home: 'bear', say: 'I don’t say much. But I made you a list of my favourite logs.', at: 1 }, { home: 'bear', say: 'I set two bowls out by mistake. Then I thought, no, that’s not a mistake.', at: 2 }, { home: 'bear', say: 'You’re the first one I tell things to. Mostly about logs.', at: 4 },
  { home: 'fox', say: 'I play the piano at sunset. If you can hear it, I’m sorry. If you can’t, you’re welcome.' }, { home: 'fox', say: 'I’ve painted the front door four times. It was orange each time. I like to be sure.' }, { home: 'fox', say: 'I’m writing a poem about the pond. So far it’s “pond”.' }, { home: 'fox', say: 'I collect shiny things. Not in a suspicious way. In a tasteful way.' }, { home: 'fox', say: 'Everything matches my tail this week. I feel very looked after.', when: s => seasonOf(s) === 'autumn' },
  { home: 'fox', say: 'I’ve put you in the poem. You rhyme with everything.', at: 1 }, { home: 'fox', say: 'I moved about a lot before. I’ve unpacked the last box now.', at: 2 }, { home: 'fox', say: 'If I ever get famous, I’ll say I knew you. If I don’t, I’ll still say it.', at: 4 },
  { home: 'next', say: 'I’m so glad it was you who moved in next door.', at: 1 }, { home: 'next', say: 'I kept you the corner piece. That’s how you know it’s serious.', at: 2 }, { home: 'next', say: 'I told my mum about you. She says you sound sensible. I didn’t correct her.', at: 2 },
  { home: 'next', say: 'When I hear your gate, I put the kettle on.', at: 3 }, { home: 'next', say: 'You’re my best friend. I’m not saying it to get carrots. Although.', at: 4 },
];
export const askFor = f => ASK[f.favour.want] ?? `Could you bring me ${f.favour.n} ${GOODS[f.favour.want].name.toLowerCase()}?`;
export function chat(s, f, rnd = Math.random) {
  const can = CHAT.filter(c => c.say !== f.last && (c.home ?? f.home) === f.home && hearts(f) >= (c.at ?? 0) && (c.when?.(s) ?? true)), c = pickOne(can, rnd); f.last = c.say;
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
  builders: { from: 'Marmalade, at the shop', say: 'I know some builders. They work at night and never leave a mess. If you’d like a bigger cottage, come and ask at the counter.', gift: { coins: 25 }, when: s => s.day > 1 && !s.built.length },
  empties:  { from: 'Marmalade, at the shop', say: 'I’ve swept out the two empty cottages up the lane. You never know who might come. Here’s a feather I found in one of them.', gift: { good: 'feather', n: 1 }, when: s => s.day > 2 && s.folk.length === 1 },
  logs:     { from: 'Bramble, up the lane', say: 'I’m not one for letters. This is one, though. I had a lantern left over.', gift: { item: 'lantern' }, when: s => s.folk.length > 1 && hearts(s.folk[1]) > 0 },
  honey:    { from: 'Bramble, up the lane', say: 'The bees said to share. I argued. The bees won. I sold the honey, and this is your half.', gift: { coins: 40 }, when: s => s.folk.length > 1 && hearts(s.folk[1]) > 1 },
  poem:     { from: 'Maple, at the end of the lane', say: 'Roses are red, ponds are quite wet. This is the best poem I’ve finished yet.', gift: { item: 'bush' }, when: s => s.folk.length > 2 },
  shiny:    { from: 'Maple, at the end of the lane', say: 'I found two of these and thought of you. I nearly kept both. I want you to know that.', gift: { good: 'gem', n: 1 }, when: s => s.folk.length > 2 && hearts(s.folk[2]) > 0 },
  mum2:     { from: 'Mum', say: 'Your last letter was very short. It was also very sweet. Here’s something towards the cottage. Wear a scarf.', gift: { coins: 60 }, when: s => s.day > 9 },
  pondclub: { from: 'The Pond', say: 'Hello. We can write, it turns out. Thank you for always putting us back.', gift: { coins: 30 }, when: s => Object.keys(s.pond).length > 4 },
  year:     { from: 'Everybody', say: 'You’ve been here for a whole year. We’ve talked about it, and we’d like you to stay for all of them.', gift: { item: 'clock' }, when: s => s.day > 28 },
  shop:     { from: 'Marmalade, at the shop', say: 'New things on the shelves today. Bring your pockets. Here’s a little something to put in them.', gift: { coins: 10 } },
};
/** Open today's post: takes the gift out and returns the letter. */
export function openMail(s) {
  const l = LETTERS[s.mail]; if (!l) return null; const { item, coins, good, n } = l.gift; if (item) keepInStore(s, item); if (coins) s.coins += coins; if (good) carry(s, good, n);
  if (!s.letters.includes(s.mail)) s.letters.push(s.mail); s.mail = null; s.did.mail = 1; return l;
}
// Letters are signed by whoever really lives next door.
export const signed = (s, l) => ['Clover', 'Bramble', 'Maple'].reduce((t, n, i) => s.folk[i] ? t.replace(n, s.folk[i].name) : t, l.from);
