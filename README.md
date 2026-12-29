# Julsy Sims

A cosy little village game for the phone. You're a westie with a cottage, a garden, a neighbour and a shop up the lane.
No ads, no tracking, no accounts, nothing to install.

## How to play

- **Go anywhere:** tap the ground to walk, tap things to use them. Drag to look around, pinch to zoom.
- **The pink note** says what to do next. Tap it, or the pointing finger, and she'll go and do it. ❓ explains the basics, ⚙️ has sound and the rest.
- **Garden:** tap a veg bed to plant. 💧 means thirsty (nothing grows in dry soil), 🧺 means ripe. More beds are in Build.
- **Finds:** shells, feathers, mushrooms and other little things turn up round the village overnight.
- **Seasons:** spring, summer, autumn and winter, a week of village days each. Some days it rains, which waters the garden.
- **Bigger cottage:** the shop knows some builders. Pay for a room and it's there in the morning: six to save up for.
- **Pond, kitchen and festivals:** dip a net and see who says hello, cook what you grow, and join the party by the pond on the fifth day of each season.
- **Village book:** everything there is to find, grow, meet and cook, with a present for each full page.
- **Neighbours:** one next door, and two more who move in later. Tap to chat. The bubble shows what they'd love; bring it for coins and friendship. Each new heart brings a present, and some bring a recipe.
- **Shop:** sell what's in your bag and buy furniture. The stock changes every day. Anything can be sold back for what it cost.
- **Decorate:** put out what you've bought or been given: drag it into place, then tap Put here; tap a thing at home to move it or put it away.
- **Build:** drag out a room, draw walls and paths, tap a wall to add a doorway or window. Rubbing out gives the money back, ↩ undoes, ↺ ↻ turn the view and 🧱 is for the walls.
- **A new day** comes from sleeping in your bed, or by itself the next real day: new stock, new finds, perhaps a letter.

A second is a minute in the village; tapping the clock switches to triple speed. The home is saved on the device.
While the game is shut the garden grows on for as long as it's damp (up to 14 hours of growing). Nothing bad ever happens.

With a keyboard: Q/E turn the view, R turns furniture, arrows move, 1-4 switch tabs, Esc puts a tool down.

## Running it

It needs a web server (opening `index.html` straight from the folder won't work):

    node tools/serve.mjs

Any static host will do, such as GitHub Pages. On a phone, **Add to Home Screen** makes it a full-screen app that works offline.

## How it's made

Plain JavaScript on a 2D canvas, no libraries and no build step. The pictures are modelled in Blender by the scripts in
`art/` and saved as sprite sheets in `assets/sprites/`; Blender isn't needed to play. See `CLAUDE.md` for how to add things.

The Fredoka font is under the SIL Open Font License (`assets/fonts/LICENSE-OFL.txt`).
