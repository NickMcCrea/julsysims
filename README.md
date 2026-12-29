# Julsy Sims

A cosy little life game for the phone. Pick an animal, look after it, build it a house and grow a garden.
No ads, no tracking, no accounts, nothing to install.

## How to play

- **Who's moving in?** A westie, bunny, cat, bear or fox. Give them a name.
- **Look around:** drag to move, pinch to zoom, ↺ ↻ to turn the view, 🧱 for cut-away, full or low walls.
- **Live:** tap a thing to use it, the ground to walk there, or your animal for a cuddle. Jobs queue up at the top left;
  tap one to cancel it. Left alone, they see to their own needs, and do what they like best: each animal has favourites.
- **Wishes:** the pink note says what they'd love today. Granting it earns 15 coins; there's no hurry, and no penalty for missing one.
- **Stuck?** The note says what to tap next, a finger points to it for the first few, and ❓ explains the basics.
- Lost them? Tap the smiley face at the top to find them.
- **Build:** drag out a room (floor and walls together), draw walls and paths, tap a wall to add a doorway or window.
  Time stops while you build. Rubbing out gives all the money back, and ↩ undoes the last thing.
- **Buy:** pick something, tap where it goes, and tap again to put it down. Tap a thing you own to move or sell it, for what you paid.
- **Garden:** dig veg beds, plant, and keep them watered: nothing grows in dry soil. 💧 means thirsty, 🧺 means ripe.
  Sell what you pick, or buy a stove and cook a garden feast (3 veg).

A second is a minute of their day; sleep goes by faster, and tapping the clock switches to triple speed. The home is saved on the device.
While the game is shut the garden grows on for as long as it's damp (up to 14 hours of growing). Nothing else changes: nobody gets hungry or sad.

With a keyboard: Q/E turn the view, R turns furniture, arrows move, 1-4 switch tabs, Esc puts a tool down.

## Running it

It needs a web server (opening `index.html` straight from the folder won't work):

    node tools/serve.mjs

Any static host will do, such as GitHub Pages. On a phone, **Add to Home Screen** makes it a full-screen app that works offline.

## How it's made

Plain JavaScript on a 2D canvas, no libraries and no build step. The pictures are modelled in Blender by the scripts in
`art/` and saved as sprite sheets in `assets/sprites/`; Blender isn't needed to play. See `CLAUDE.md` for how to add things.

The Fredoka font is under the SIL Open Font License (`assets/fonts/LICENSE-OFL.txt`).
