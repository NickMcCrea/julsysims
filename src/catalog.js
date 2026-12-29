// Everything there is, as plain data. To add a thing: draw it in art/, then add a line here.
// w and d are the footprint in tiles when it faces the front (turn 0); pictures are named after the key.

export const MAP = { w: 38, h: 25 };        // the whole village
export const LOT = { w: 18, h: 16 };        // her own plot, in the top corner: the only part that can be built on

// What can be done with a thing. mins: game minutes it takes. pose: which pictures. on: climb on, sitting `up` tiles high (else stand in front).
const USE = {
  sleep:  { name: 'Sleep till morning', icon: '💤', pose: 'sleep', on: true, up: 0.38 },
  snack:  { name: 'Have a snack', icon: '🥪', pose: 'eat', mins: 8 },
  salad:  { name: 'Cook a garden feast', icon: '🥗', pose: 'eat', mins: 12, needs: 3 },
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
  stove:     { name: 'Stove',        price: 90,  w: 1, d: 1, uses: [USE.salad] },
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
  mailbox:   { name: 'Letterbox',    fixed: true, w: 1, d: 1, opens: 'mail' },
  counter:   { name: 'Shop',         fixed: true, w: 2, d: 1, opens: 'shop' },
  shopshelf: { name: 'Shelf',        fixed: true, w: 1, d: 1, opens: 'shop' },
  shopsign:  { name: 'Shop sign',    fixed: true, w: 1, d: 1 },
  bigpond:   { name: 'Village pond', fixed: true, w: 3, d: 2, uses: [USE.splash] },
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

// What a cottage wants, in the order to suggest it.
export const HOME = ['rug', 'table', 'chair', 'toybox', 'plant', 'bookshelf', 'fridge', 'stove', 'loo', 'bath', 'sofa', 'tv'];

// hours: game hours of damp soil from seed to ripe. gives: how many you pick. inedible: never used in a feast.
export const CROPS = {
  carrot:     { name: 'Carrots',      icon: '🥕', seed: 4,  hours: 3,  gives: 4, sells: 2 },
  strawberry: { name: 'Strawberries', icon: '🍓', seed: 8,  hours: 6,  gives: 6, sells: 3 },
  tomato:     { name: 'Tomatoes',     icon: '🍅', seed: 12, hours: 10, gives: 7, sells: 5 },
  sunflower:  { name: 'Sunflower',    icon: '🌻', seed: 15, hours: 14, gives: 1, sells: 45, inedible: true },
  pumpkin:    { name: 'Pumpkin', one: 'a pumpkin',    icon: '🎃', seed: 20, hours: 24, gives: 2, sells: 42, inedible: true },
};
export const BED_PRICE = 10, WET_HOURS = 14;

// Little things that turn up round the village overnight. often: how likely, next to the others.
export const FINDS = {
  shell:    { name: 'Pink shell', one: 'a pink shell',       icon: '🐚', sells: 8,  often: 4, about: 'You can hear the sea in it. Or your own ears. Hard to say.' },
  mushroom: { name: 'Spotty mushroom', one: 'a spotty mushroom',  icon: '🍄', sells: 6,  often: 5, about: 'Very handsome. Not for eating.' },
  acorn:    { name: 'Acorns', one: 'some acorns',           icon: '🌰', sells: 5,  often: 5, about: 'A whole oak tree, folded up small.' },
  feather:  { name: 'Blue feather', one: 'a blue feather',     icon: '🪶', sells: 10, often: 3, about: 'Somebody flew off in a hurry.' },
  clover:   { name: 'Four-leaf clover', one: 'a four-leaf clover', icon: '🍀', sells: 18, often: 2, about: 'You don’t find these. They find you.' },
  gem:      { name: 'Pretty stones', one: 'some pretty stones',    icon: '💎', sells: 30, often: 1, about: 'They were just lying there, shining.' },
};
export const GOODS = { ...CROPS, ...FINDS };

export const FLOORS = {
  wood:   { name: 'Wood',   price: 3, turns: 2 },
  tile:   { name: 'Tiles',  price: 3, turns: 2 },
  carpet: { name: 'Carpet', price: 4, turns: 1 },
  path:   { name: 'Path',   price: 2, turns: 2, outdoor: true },
};
export const EDGES = { wall: { price: 4 }, window: { price: 12 }, door: { price: 15 } };

// Everyone who has been drawn. She plays the westie; the others are, or will be, neighbours.
export const ANIMALS = { westie: 'Westie', bunny: 'Bunny', cat: 'Cat', bear: 'Bear', fox: 'Fox' };
