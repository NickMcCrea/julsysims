# Julsy Sims

A cosy, cute, animal life sim **for phones, in portrait, by touch**. Same recipe as Bus Buddies: a static site, 2D canvas,
no libraries, no build step, sounds made live, works offline. Kind by design: nobody dies, everything sells for what it cost,
and nothing bad happens while you're away.

Three questions for any new feature: does it make the animal feel more alive? Does it let her do something lovely for them or their home?
Does it leave something pleasant to look forward to tomorrow? Not wanted: more needs, bills, decay, streaks, or punishment for absence.

## Where things are

- `src/catalog.js`: every item, crop, floor, need and animal, as data. `src/world.js`: the lot, building, money, the save.
  `src/path.js`: finding the way. `src/sim.js`: time, needs, jobs, the garden growing. `src/wishes.js`: what the animal would love today. None of these draw or touch the page.
- `src/view.js` draws the state and never changes it. `src/main.js` has the buttons, taps, drags and loop.
  `src/sprites.js` loads pictures, `src/audio.js` makes the sound.
- `art/`: Blender scripts, one per sprite sheet. `kit.py` (shapes, palette, rendering) and `critter.py` (the animals) are shared.

## Directions

Map x runs right and down the screen, y left and down. Turn 0 faces +y, 1 +x, 2 -y, 3 -x. In Blender +X is map x and -Y is map y,
so **models face -Y**, one unit is one tile, and the origin is the middle of the footprint on the floor. The view turns in quarter
turns by picking a different picture: `(turn + cam.rot) % 4`. Walls live on tile edges: `x,y,n` and `x,y,w`.

## Art

    bash tools/art.sh furniture        # or house, garden, westie, bunny, cat, bear, fox, icon; no name does all

Change the script, never the `.webp`. `ONLY=bed` (furniture) or `ONLY=walk` (animals) does a quick partial sheet to look at:
always finish with a full one. A whole animal takes a few minutes. Parts that meet must not overlap in the same plane (black specks).

- **New furniture:** model it in `art/furniture.py`, `item('name')`, then a line in `ITEMS` with the same name and footprint.
- **New animal:** a line in `KINDS` in `art/critter.py`, a two-line script like `art/bunny.py`, then `ANIMALS` and `LIKES` in the catalogue,
  a name in `NAMES` in `main.js`, and its files in `sw.js`.

## Checking

- `npm test`: the rules, and that everything in the catalogue is drawn and in the offline list. Under a second.
- `npm run shot` (after `npm install`): plays with real touches on a phone-sized hidden Chrome and leaves pictures in `shots/`. **Look at them.**
- When the list of files changes, update `FILES` and bump `CACHE` in `sw.js`.
- If the shape of the save changes, keep old saves loading (`load` in `world.js`): someone's home is in there.
- After a touch, browsers send a click to whatever is now under the finger. The canvas cancels `touchend` so a menu that has just opened isn't clicked by it.
- Every wish needs its steps in `nextStep` (`wishes.js`): a new player should never have to guess what to tap.
- Phones only let sound start inside a tap: `unlock()` runs on every one.
