# Julsy Sims

A cosy village game, in the spirit of Animal Crossing, **for phones, in portrait, by touch**. She plays the westie; the other animals are neighbours. Same recipe as Bus Buddies: a static site, 2D canvas,
no libraries, no build step, sounds made live, works offline. Kind by design: nobody dies, everything sells for what it cost,
and nothing bad happens while you're away.

Three questions for any new feature: does it make the village or a neighbour feel more alive? Does it let her do something lovely for them or for her home?
Does it leave something pleasant to look forward to tomorrow? Not wanted: need bars, energy limits, bills, decay, streaks, or punishment for absence.

## Where things are

- `src/catalog.js`: every item, crop, find, floor and animal, as data. `src/world.js`: her plot, building, her store of furniture, the save.
  `src/village.js`: the village round it, which never changes and isn't saved. `src/life.js`: days, letters, finds, the shop, friendship, what neighbours say.
  `src/cottage.js`: the rooms the builders can add (`STEPS`), where each fits, and what it then wants from the shop.
  `src/path.js`: finding the way, and whether a thing would block it. `src/sim.js`: time, walking, jobs, the garden growing. `src/goals.js`: the pink note. None of these draw or touch the page.
- `src/view.js` draws the state and never changes it. `src/camera.js`: where we look from. `src/ground.js`: grass, earth, water and floors, painted once
  in patches and kept. `src/houses.js`: outside walls and roofs, which lift when she goes in (or while she builds). `src/alive.js`: wind, weather, birds, smoke, shadows and light, none of it saved. `src/main.js` has the buttons, taps, drags and loop.
  `src/sprites.js` loads pictures, `src/audio.js` makes the sound.
- `art/`: Blender scripts, one per sprite sheet. `kit.py` (shapes, palette, rendering) and `critter.py` (the animals) are shared.

## Directions

Map x runs right and down the screen, y left and down. Turn 0 faces +y, 1 +x, 2 -y, 3 -x. In Blender +X is map x and -Y is map y,
so **models face -Y**, one unit is one tile, and the origin is the middle of the footprint on the floor. The view turns in quarter
turns by picking a different picture: `(turn + cam.rot) % 4`. Walls live on tile edges: `x,y,n` and `x,y,w`.

## Art

    bash tools/art.sh furniture        # or extras, harvest, house, cottage, ground, nature, garden, village, westie, bunny, cat, bear, fox, icon; no name does all

Change the script, never the `.webp`. `ONLY=bed` (furniture) or `ONLY=walk` (animals) does a quick partial sheet to look at:
always finish with a full one. A whole animal takes a few minutes. Parts that meet must not overlap in the same plane (black specks).

- **New furniture:** model it in `art/furniture.py`, `item('name')`, then a line in `ITEMS` with the same name and footprint.
- **New animal:** a line in `KINDS` in `art/critter.py`, a two-line script like `art/bunny.py`, then `ANIMALS` in the catalogue, and its files in `sw.js`.
- **New neighbour:** a house in `village.js` (`house`, `HOUSES`, `DOORSTEPS`, `STROLLS`), a line in `COMING`, `PRESENTS` and `CHAT` (`life.js`) and `HELLO` (`main.js`). Everybody is known by the house they live in (`f.home`).
- **New room:** a line in `STEPS`. The test builds them all in turn and walks into each.
- **New crop, find, dish, pond creature or festival:** data in `catalog.js`, pictures in `art/harvest.py` or `art/extras.py`. The book, the menus and the seasons follow. Nobody may ask for what can't be had (`gettable`).
- **Roofs** (`houses.js`): `gables` covers any shape of house with crossing gables and `survey` works out which shows where. Never give each room a roof of its own.
- **New letter or thing to say:** a line in `LETTERS` or `CHAT` in `life.js`. Funny, warm, short.

- **Sharpness:** `TILE` in `kit.py` is 256, but the game measures everything as if a tile were 160 (`sprites.js` scales each sheet). No sheet may pass 4096 pixels: some phones refuse it.
- **Seasons:** a picture called `oak_autumn/0` replaces `oak/0` in autumn, if there is one. A season is seven village days, and rain is worked out from the day (`life.js`), so neither is saved.
- **Ground:** grass, earth and snow are pictures that repeat. Blades are painted flat: lit ones turn to dark noise.
- **House fronts** (`cottage.py`) need a `wall`, `wall2`, `window`, `door` and `corner` for each style in `HOUSES` (`village.js`).

## Checking

- `npm test`: the rules, and that everything in the catalogue is drawn and in the offline list. Under a second.
- `node tools/pace.mjs 30`: a pretend player does what the note says for thirty days and prints when everything happens, in real minutes. Run it after changing prices, hearts or the note. About two and a quarter hours for a brisk player; nothing should be STUCK.
- `npm run shot` (after `npm install`): plays with real touches on a phone-sized hidden Chrome and leaves pictures in `shots/`. **Look at them.**
- When the list of files changes, update `FILES` and bump `CACHE` in `sw.js`.
- If the shape of the save changes, keep old saves loading (`load` in `world.js`): someone's home is in there.
- After a touch, browsers send a click to whatever is now under the finger. The canvas cancels its touches so a menu that has just opened isn't clicked by them, and the first button pressed after a drag isn't lost.
- Everything the note asks for needs its steps in `note` (`goals.js`): a new player should never have to guess what to tap. It always has a suggestion.
- Check new things by tapping them where they're drawn, not only through the note: a tap that is dealt with must stop there (`useThing` returns true), or it goes on to mean "walk here" and cancels itself.
- What is under a roof can't be seen or tapped: a tap on a shut house goes through `callAt` (`main.js`), and the finger points at its door. New scenery must never swallow a tap: only things with `uses` or `opens` count.
- Drawing took about 7 ms a frame on a computer slowed down four times. `pace` in `camera.js` draws less finely if a phone can't keep up.
- Phones only let sound start inside a tap: `unlock()` runs on every one.
