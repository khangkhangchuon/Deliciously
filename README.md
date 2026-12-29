# Deliciously, the playtest version

**This is the `playtest` branch:** the real game plus a tester's panel. Press **P** to open it and **N** to write a note. It runs at http://localhost:5174, next to the real game. Everything extra is in `src/playtest/`, plus a few lines in `src/main.js`.

New features go into `main` first and are merged into this branch, never the other way round.

You are the devil. You are also a ram. A low-poly third-person sandbox.

    npm install
    npm run dev

- `src/tune.js` - every number that changes how the ram feels and how Faith falls
- `src/ram.js` - the ram: movement, headbutt, flop, animation
- `src/village.js` - the medieval village: what stands where
- `src/people.js` - the villagers, their Faith and your crimes
- `src/gossip.js` - secrets, ties and whispers
- `src/day.js` - dawn, day, afternoon and night
- `src/night.js` - beds, dreams, knocking on doors and the morning after
- `src/priest.js` - the three priests
- `src/killers.js` - the Butcher, Wolf, Archer, Knight, Hound and Goose
- `src/intros.js` - what the player is told about each enemy
- `src/entrance.js` - the close-up when you first meet an enemy, and when one gets you
- `src/story.js` - the three cards before the first game
- `src/lesson.js` - the tutorial
- `src/tips.js` - one-line tips, the first time something comes up
- `src/gear.js` - the four items for the ram's collar
- `src/book.js` - the map, inventory and enemy book (Tab)
- `src/foe.js` - what every enemy shares
- `src/nav.js` - finding the way across town
- `src/life.js` - animals and chimney smoke
- `src/loot.js` - what villagers own
- `src/hud.js` - bars, clock, prompts and speech
- `src/world.js` - physics, and everything that breaks
- `src/build.js` - helpers for making low-poly models
- `src/main.js` - camera, input, game loop
- `src/sound.js` - synthesised sounds
