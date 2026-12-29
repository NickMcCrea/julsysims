// Everything there is, as plain data. To add a thing: draw it in art/, then add a line here.
// w and d are the footprint in tiles when it faces the front (turn 0); pictures are named after the key.

export const LOT = { w: 18, h: 16 };

export const NEEDS = {
  food:  { name: 'Tummy',  icon: '🥕', perHour: 5.5 },
  sleep: { name: 'Sleep',  icon: '💤', perHour: 4.6 },
  fun:   { name: 'Fun',    icon: '🎈', perHour: 6 },
  wash:  { name: 'Clean',  icon: '🫧', perHour: 4 },
  loo:   { name: 'Loo',    icon: '🚽', perHour: 8 },
};

// What an animal can do with a thing. `gives` is per game minute while doing it. It stops after `mins`,
// or as soon as `until` is full. pose: which pictures; on: it climbs on, sitting `up` tiles high (else it stands in front).
const USE = {
  sleep:  { name: 'Sleep', icon: '💤', pose: 'sleep', gives: { sleep: 0.24 }, until: 'sleep', mins: 600, on: true, up: 0.38 },
  snack:  { name: 'Snack', icon: '🥪', pose: 'eat', gives: { food: 1.6 }, until: 'food', mins: 22 },
  salad:  { name: 'Garden feast', icon: '🥗', pose: 'eat', gives: { food: 2.8, fun: 1.6 }, mins: 30, needs: 3 },
  watch:  { name: 'Watch telly', icon: '📺', pose: 'idle', gives: { fun: 1.3 }, until: 'fun', mins: 80 },
  lounge: { name: 'Put feet up', icon: '🛋️', pose: 'sit', gives: { fun: 0.9, sleep: 0.3 }, until: 'fun', mins: 70, on: true, up: 0.38 },
  sit:    { name: 'Sit', icon: '🪑', pose: 'sit', gives: { fun: 0.5, sleep: 0.25 }, until: 'fun', mins: 40, on: true, up: 0.36 },
  bath:   { name: 'Bubble bath', icon: '🛁', pose: 'bath', gives: { wash: 2.4, fun: 0.3 }, until: 'wash', mins: 60, on: true, up: 0.55 },
  loo:    { name: 'Use loo', icon: '🚽', pose: 'sit', gives: { loo: 9 }, until: 'loo', mins: 14, on: true, up: 0.36 },
  read:   { name: 'Read', icon: '📖', pose: 'idle', gives: { fun: 1 }, until: 'fun', mins: 60 },
  play:   { name: 'Play', icon: '🧸', pose: 'cheer', gives: { fun: 1.5 }, until: 'fun', mins: 40 },
  sniff:  { name: 'Smell flowers', icon: '🌸', pose: 'cheer', gives: { fun: 1 }, until: 'fun', mins: 15 },
  dance:  { name: 'Splash', icon: '💦', pose: 'cheer', gives: { fun: 1.4, wash: 0.3 }, until: 'fun', mins: 30 },
};
for (const k in USE) USE[k].id = k;

// What each animal likes best: how much more often it chooses these for itself. Anything not listed counts as 1.
// `garden` is going to look at the veg, `dash` is tearing round in circles for no reason.
export const LIKES = {
  westie: { sniff: 4, play: 3, garden: 3, dash: 3 },
  bunny:  { garden: 5, sniff: 3, dash: 2 },
  cat:    { lounge: 5, sit: 3, watch: 2, garden: 0.5, dance: 0.2 },
  bear:   { lounge: 3, dance: 3, read: 2, garden: 2, dash: 0.3 },
  fox:    { dash: 4, dance: 3, play: 2, read: 2 },
};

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
  appletree: { name: 'Apple tree',   price: 60,  w: 1, d: 1, faces: 1 },
  pine:      { name: 'Pine tree',    price: 50,  w: 1, d: 1, faces: 1 },
  bush:      { name: 'Rose bush',    price: 25,  w: 1, d: 1, faces: 1, uses: [USE.sniff] },
  flowers:   { name: 'Flowers',      price: 12,  w: 1, d: 1, faces: 1, uses: [USE.sniff] },
  pond:      { name: 'Little pond',  price: 80,  w: 1, d: 1, faces: 1, uses: [USE.dance] },
};

// hours: game hours of damp soil from seed to ripe. gives: how many you pick.
// A carrot fits inside one short visit; a pumpkin is a project. inedible: never put in a feast (pumpkins are worth too much to).
export const CROPS = {
  carrot:     { name: 'Carrots',      icon: '🥕', seed: 4,  hours: 3,  gives: 4, sells: 2 },
  strawberry: { name: 'Strawberries', icon: '🍓', seed: 8,  hours: 6,  gives: 6, sells: 3 },
  tomato:     { name: 'Tomatoes',     icon: '🍅', seed: 12, hours: 10, gives: 7, sells: 5 },
  sunflower:  { name: 'Sunflower',    icon: '🌻', seed: 15, hours: 14, gives: 1, sells: 45, inedible: true },
  pumpkin:    { name: 'Pumpkin',      icon: '🎃', seed: 20, hours: 24, gives: 2, sells: 42, inedible: true },
};
export const BED_PRICE = 10, WET_HOURS = 14;

export const FLOORS = {
  wood:   { name: 'Wood',   price: 3, turns: 2 },
  tile:   { name: 'Tiles',  price: 3, turns: 2 },
  carpet: { name: 'Carpet', price: 4, turns: 1 },
  path:   { name: 'Path',   price: 2, turns: 2, outdoor: true },
};
export const EDGES = { wall: { price: 4 }, window: { price: 12 }, door: { price: 15 } };

export const ANIMALS = { westie: 'Westie', bunny: 'Bunny', cat: 'Cat', bear: 'Bear', fox: 'Fox' };
