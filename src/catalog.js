// Everything there is, as plain data. To add a thing: draw it in art/, then add a line here.
// w and d are the footprint in tiles when it faces the front (turn 0); pictures are named after the key.

export const MAP = { w: 54, h: 25 };        // the whole village
export const LOT = { w: 18, h: 16 };        // her own plot, in the top corner: the only part that can be built on

// What can be done with a thing. mins: game minutes it takes. pose: which pictures. on: climb on, sitting `up` tiles high (else stand in front).
const USE = {
  sleep:  { name: 'Sleep till morning', icon: '💤', pose: 'sleep', on: true, up: 0.38 },
  snack:  { name: 'Have a snack', icon: '🥪', pose: 'eat', mins: 8 },
  cook:   { name: 'Cook something', icon: '🍳', pose: 'work', mins: 8 },
  net:    { name: 'Dip your net', icon: '🪣', pose: 'work', mins: 5 },
  lunch:  { name: 'Have a picnic', icon: '🧺', pose: 'eat', mins: 10 },
  tune:   { name: 'Play a tune', icon: '🎹', pose: 'work', mins: 12 },
  warm:   { name: 'Warm your paws', icon: '🔥', pose: 'idle', mins: 15 },
  preen:  { name: 'Fluff your fur', icon: '✨', pose: 'cheer', mins: 6 },
  wash:   { name: 'Wash your paws', icon: '🫧', pose: 'work', mins: 5 },
  watch:  { name: 'Watch telly', icon: '📺', pose: 'idle', mins: 20 },
  lounge: { name: 'Put paws up', icon: '🛋️', pose: 'sit', mins: 30, on: true, up: 0.38 },
  sit:    { name: 'Sit', icon: '🪑', pose: 'sit', mins: 25, on: true, up: 0.36 },
  bath:   { name: 'Bubble bath', icon: '🛁', pose: 'bath', mins: 20, on: true, up: 0.55 },
  loo:    { name: 'Use loo', icon: '🚽', pose: 'sit', mins: 6, on: true, up: 0.36 },
  read:   { name: 'Read', icon: '📖', pose: 'idle', mins: 15 },
  play:   { name: 'Play', icon: '🧸', pose: 'cheer', mins: 10 },
  sniff:  { name: 'Smell flowers', icon: '🌸', pose: 'cheer', mins: 6 },
  splash: { name: 'Splash', icon: '💦', pose: 'cheer', mins: 10 },
};
for (const k in USE) USE[k].id = k;

// outdoor: belongs in the garden, though it can go anywhere. fixed: part of the village, never sold. opens: what happens on reaching it.
export const ITEMS = {
  bed:       { name: 'Cosy bed',     price: 120, w: 1, d: 2, uses: [USE.sleep] },
  fridge:    { name: 'Fridge',       price: 100, w: 1, d: 1, uses: [USE.snack] },
  stove:     { name: 'Stove',        price: 90,  w: 1, d: 1, uses: [USE.cook] },
  loo:       { name: 'Loo',          price: 60,  w: 1, d: 1, uses: [USE.loo] },
  bath:      { name: 'Bubble bath',  price: 130, w: 2, d: 1, uses: [USE.bath] },
  sofa:      { name: 'Squishy sofa', price: 110, w: 2, d: 1, uses: [USE.lounge] },
  tv:        { name: 'Telly',        price: 140, w: 1, d: 1, uses: [USE.watch] },
  bookshelf: { name: 'Bookshelf',    price: 70,  w: 1, d: 1, uses: [USE.read] },
  toybox:    { name: 'Toy box',      price: 45,  w: 1, d: 1, uses: [USE.play] },
  table:     { name: 'Table',        price: 40,  w: 1, d: 1 },
  chair:     { name: 'Chair',        price: 25,  w: 1, d: 1, uses: [USE.sit] },
  lamp:      { name: 'Lamp',         price: 30,  w: 1, d: 1, glow: 1.14 },
  plant:     { name: 'House plant',  price: 20,  w: 1, d: 1 },
  rug:       { name: 'Round rug',    price: 35,  w: 2, d: 2, flat: true, faces: 0 },
  bench:     { name: 'Garden bench', price: 60,  w: 2, d: 1, outdoor: true, uses: [USE.sit] },
  lantern:   { name: 'Lantern',      price: 45,  w: 1, d: 1, outdoor: true, faces: 1, glow: 1.36 },
  appletree: { name: 'Apple tree',   price: 60,  w: 1, d: 1, outdoor: true, faces: 1 },
  pine:      { name: 'Pine tree',    price: 50,  w: 1, d: 1, outdoor: true, faces: 1 },
  bush:      { name: 'Rose bush',    price: 25,  w: 1, d: 1, outdoor: true, faces: 1, uses: [USE.sniff] },
  flowers:   { name: 'Flowers',      price: 12,  w: 1, d: 1, outdoor: true, faces: 1, uses: [USE.sniff] },
  pond:      { name: 'Little pond',  price: 80,  w: 1, d: 1, outdoor: true, faces: 1, uses: [USE.splash] },
  basin:     { name: 'Washbasin',    price: 50,  w: 1, d: 1, uses: [USE.wash] },
  sink:      { name: 'Kitchen sink', price: 80,  w: 2, d: 1, uses: [USE.wash] },
  wardrobe:  { name: 'Wardrobe',     price: 100, w: 1, d: 1, uses: [USE.preen] },
  dresser:   { name: 'Dressing table', price: 75, w: 1, d: 1, uses: [USE.preen] },
  armchair:  { name: 'Armchair',     price: 85,  w: 1, d: 1, uses: [USE.lounge] },
  piano:     { name: 'Piano',        price: 220, w: 2, d: 1, uses: [USE.tune] },
  fireplace: { name: 'Fireplace',    price: 160, w: 2, d: 1, uses: [USE.warm], glow: 0.35 },
  clock:     { name: 'Tall clock',   price: 95,  w: 1, d: 1 },
  beanbag:   { name: 'Beanbag',      price: 40,  w: 1, d: 1, uses: [USE.lounge] },
  // prize: only from a festival, never on the shelves
  birdhouse: { name: 'Bird house',   price: 60,  w: 1, d: 1, outdoor: true, prize: true },
  parasol:   { name: 'Parasol table', price: 60, w: 1, d: 1, outdoor: true, prize: true },
  scarecrow: { name: 'Scarecrow',    price: 60,  w: 1, d: 1, outdoor: true, prize: true },
  snowman:   { name: 'Snowman who never melts', price: 60, w: 1, d: 1, outdoor: true, prize: true },
  picnic:    { name: 'Picnic table', fixed: true, w: 2, d: 1, uses: [USE.lunch] },
  mailbox:   { name: 'Letterbox',    fixed: true, w: 1, d: 1, opens: 'mail' },
  counter:   { name: 'Shop',         fixed: true, w: 2, d: 1, opens: 'shop' },
  shopshelf: { name: 'Shelf',        fixed: true, w: 1, d: 1, opens: 'shop' },
  shopsign:  { name: 'Shop sign',    fixed: true, w: 1, d: 1 },
  bigpond:   { name: 'Village pond', fixed: true, w: 3, d: 2, uses: [USE.net] },
  oak:       { name: 'Oak tree',     fixed: true, w: 1, d: 1, faces: 1 },
  birch:     { name: 'Birch tree',   fixed: true, w: 1, d: 1, faces: 1 },
  hedge:     { name: 'Hedge',        fixed: true, w: 1, d: 1, faces: 2 },
  rock:      { name: 'Mossy rock',   fixed: true, w: 1, d: 1, faces: 1 },
  stump:     { name: 'Tree stump',   fixed: true, w: 1, d: 1, faces: 1 },
  log:       { name: 'Old log',      fixed: true, w: 2, d: 1 },
  well:      { name: 'Wishing well', fixed: true, w: 2, d: 2 },
  washing:   { name: 'Washing line', fixed: true, w: 2, d: 1 },
  barrow:    { name: 'Wheelbarrow',  fixed: true, w: 1, d: 1 },
  crates:    { name: 'Apple crates', fixed: true, w: 1, d: 1 },
  beehive:   { name: 'Beehive',      fixed: true, w: 1, d: 1 },
  signpost:  { name: 'Signpost',     fixed: true, w: 1, d: 1 },
};

// What the front room wants, in the order to suggest it. Each room built after that adds its own (cottage.js).
export const HOME = ['rug', 'table', 'chair', 'toybox', 'plant', 'bookshelf'];

// hours: game hours of damp soil from seed to ripe. gives: how many you pick. inedible: never used in a feast. season: only planted then.
export const CROPS = {
  carrot:     { name: 'Carrots',      icon: '🥕', seed: 4,  hours: 3,  gives: 4, sells: 2 },
  strawberry: { name: 'Strawberries', icon: '🍓', seed: 8,  hours: 6,  gives: 6, sells: 3 },
  tomato:     { name: 'Tomatoes',     icon: '🍅', seed: 12, hours: 10, gives: 7, sells: 5 },
  sunflower:  { name: 'Sunflower',    icon: '🌻', seed: 15, hours: 14, gives: 1, sells: 45, inedible: true },
  pumpkin:    { name: 'Pumpkin', one: 'a pumpkin',    icon: '🎃', seed: 20, hours: 24, gives: 2, sells: 42, inedible: true, season: 'autumn' },
  tulip:      { name: 'Tulips',       icon: '🌷', seed: 10, hours: 8,  gives: 5, sells: 5, inedible: true, season: 'spring' },
  melon:      { name: 'Melons', one: 'a melon', icon: '🍈', seed: 16, hours: 12, gives: 2, sells: 24, season: 'summer' },
  cabbage:    { name: 'Frosty cabbages', icon: '🥬', seed: 12, hours: 9, gives: 3, sells: 12, season: 'winter' },
};
export const BED_PRICE = 10, WET_HOURS = 14;

// Little things that turn up round the village overnight. season: only then. often: how likely, next to the others.
export const FINDS = {
  shell:    { name: 'Pink shell', one: 'a pink shell',       icon: '🐚', sells: 8,  often: 4, about: 'You can hear the sea in it. Or your own ears. Hard to say.' },
  mushroom: { name: 'Spotty mushroom', one: 'a spotty mushroom',  icon: '🍄', sells: 6,  often: 5, about: 'Very handsome. Not for eating.' },
  acorn:    { name: 'Acorns', one: 'some acorns',           icon: '🌰', sells: 5,  often: 5, about: 'A whole oak tree, folded up small.' },
  feather:  { name: 'Blue feather', one: 'a blue feather',     icon: '🪶', sells: 10, often: 3, about: 'Somebody flew off in a hurry.' },
  clover:   { name: 'Four-leaf clover', one: 'a four-leaf clover', icon: '🍀', sells: 18, often: 2, about: 'You don’t find these. They find you.' },
  gem:      { name: 'Pretty stones', one: 'some pretty stones',    icon: '💎', sells: 30, often: 1, about: 'They were just lying there, shining.' },
  blossom:  { name: 'Fallen blossom', one: 'some fallen blossom', icon: '🌸', sells: 9, often: 4, season: 'spring', about: 'The tree wasn’t using it.' },
  strawhat: { name: 'Lost sunhat', one: 'a lost sunhat', icon: '👒', sells: 14, often: 3, season: 'summer', about: 'It fits nobody in the village. Everybody’s tried.' },
  redleaf:  { name: 'Perfect red leaf', one: 'a perfect red leaf', icon: '🍁', sells: 9, often: 4, season: 'autumn', about: 'There were ten thousand. This is the best one.' },
  holly:    { name: 'Holly', one: 'some holly', icon: '🎄', sells: 11, often: 4, season: 'winter', about: 'Festive, and slightly bitey.' },
};

// What can be cooked. from: what goes in ({ any: n } is any veg). teacher: whose friendship it takes, by the house they live in, and how many hearts.
export const DISHES = {
  feastbowl: { name: 'Garden bowls', one: 'a garden bowl', icon: '🥗', from: { any: 3 }, sells: 16, about: 'Everything in the garden, in a bowl, looking pleased with itself.' },
  jam:       { name: 'Strawberry jam', one: 'a jar of jam', icon: '🍓', from: { strawberry: 3 }, sells: 20, about: 'Sticky. So is the kitchen.' },
  cake:      { name: 'Carrot cake', one: 'a carrot cake', icon: '🍰', from: { carrot: 3 }, sells: 18, teacher: ['next', 1], about: 'It counts as a vegetable. Everybody agrees.' },
  soup:      { name: 'Tomato soup', one: 'some tomato soup', icon: '🍲', from: { tomato: 3 }, sells: 32, teacher: ['bear', 1], about: 'Like a hug that you can spill.' },
  sorbet:    { name: 'Melon sorbet', one: 'a melon sorbet', icon: '🍨', from: { melon: 1 }, sells: 42, teacher: ['next', 2], about: 'Eat it quickly. It has other plans.' },
  pie:       { name: 'Pumpkin pie', one: 'a pumpkin pie', icon: '🥧', from: { pumpkin: 1 }, sells: 70, teacher: ['fox', 1], about: 'Gerald would be proud.' },
  stew:      { name: 'Winter stew', one: 'a winter stew', icon: '🥘', from: { cabbage: 2, carrot: 1 }, sells: 44, teacher: ['bear', 2], about: 'Goes in cold, comes out cosy.' },
};
export const GOODS = { ...CROPS, ...FINDS, ...DISHES };

// Who lives in the village pond. They say hello, leave something, and swim off. rain, night: only then.
export const PONDFOLK = {
  minnow:   { name: 'Minnow',     icon: '🐟', often: 8, coins: 4,  about: 'Said hello very fast and left.' },
  goldie:   { name: 'Goldfish',   icon: '🐠', often: 6, coins: 6,  about: 'Introduced himself. Then introduced himself again.' },
  frog:     { name: 'Frog',       icon: '🐸', often: 5, coins: 6,  about: 'Was not lost, thank you, and would like to be put back.' },
  boot:     { name: 'Old boot',   icon: '🥾', often: 3, coins: 5,  about: 'Size nine. Somebody lives in it, so back it goes.' },
  puffer:   { name: 'Puffed-up fish', icon: '🐡', often: 3, coins: 9, about: 'Held his breath for a joke and now can’t stop.' },
  duckling: { name: 'Duckling',   icon: '🐥', often: 5, coins: 8,  season: 'spring', about: 'Thinks you’re its mum now. Its mum has been told.' },
  turtle:   { name: 'Turtle',     icon: '🐢', often: 5, coins: 10, season: 'summer', about: 'Took so long to say hello that it was nearly lunch.' },
  otter:    { name: 'Otter',      icon: '🦦', often: 5, coins: 12, season: 'autumn', about: 'Stole the net. Gave it back. Laughed about it.' },
  swan:     { name: 'Swan',       icon: '🦢', often: 5, coins: 12, season: 'winter', about: 'Will allow this once.' },
  snail:    { name: 'Rain snail', icon: '🐌', often: 9, coins: 9,  rain: true, about: 'Only comes out when it’s wet. Lovely manners.' },
  moonfish: { name: 'Moonfish',   icon: '🌙', often: 9, coins: 15, night: true, about: 'Glows a bit. Doesn’t like to talk about it.' },
};

// The fifth day of every season. gift: the prize for coming.
export const FESTIVALS = {
  spring: { name: 'Blossom Picnic',   icon: '🌸', gift: 'birdhouse', say: 'The trees are showing off, so we’re having our sandwiches under them.' },
  summer: { name: 'Long Day Party',   icon: '🍉', gift: 'parasol',   say: 'The sun won’t go to bed, so nobody else is going either.' },
  autumn: { name: 'Harvest Supper',   icon: '🎃', gift: 'scarecrow', say: 'Everybody’s grown too much of something. Come and swap.' },
  winter: { name: 'Snowflake Social', icon: '⛄', gift: 'snowman',   say: 'It’s much too cold for a picnic. We’re having one anyway.' },
};

export const FLOORS = {
  wood:   { name: 'Wood',   price: 3, turns: 2 },
  tile:   { name: 'Tiles',  price: 3, turns: 2 },
  carpet: { name: 'Carpet', price: 4, turns: 1 },
  path:   { name: 'Path',   price: 2, turns: 2, outdoor: true },
};
export const EDGES = { wall: { price: 4 }, window: { price: 12 }, door: { price: 15 } };

// Everyone who has been drawn. She plays the westie; the others are, or will be, neighbours.
export const ANIMALS = { westie: 'Westie', bunny: 'Bunny', cat: 'Cat', bear: 'Bear', fox: 'Fox' };
