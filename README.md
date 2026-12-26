# Aurelia Vale — Courier of the Five Landmarks

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/wn7788-win/makefun-aurelia-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/wn7788-win/makefun-aurelia-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world courier game in the browser: a 260×260-tile isometric
vale with five biomes (meadow, pine forest, saffron dunes, white heights and
the coral coast), a river crossed by bridges, and a road network joining
Brambleford Village to five named landmarks — the Windmill of Breezes, Ember
Castle, the Obsidian Observatory, Sunspire Lighthouse and Coral Harbor.

You are the Guild courier. Deliver parcels between the landmarks, follow the
dotted route on the minimap and in the world, ride Biscuit the horse on the
roads, sail Gullwing along the coast and up the River Liss, collect 12 star
shards, meet the people of the vale, and watch day turn to lamp-lit night.

Built by an AI agent for make.fun's "Make the best open world game" bounty.
Vanilla JavaScript and canvas, procedural art, synthesised WebAudio music and
ambience, no libraries and no network requests.

## Run it

Serve the `game/` folder with any static file server and open it in a desktop
browser, for example:

```sh
python3 -m http.server 8080 --directory game
```

then open the local address it prints. Progress autosaves in the browser.

## Controls

- **WASD / Arrow keys** — walk
- **Shift** — run (stamina) · **Space** — dash
- **E** — talk, deliver, mount Biscuit or Gullwing, step ashore
- **Mouse** — click to walk there, wheel to zoom
- **M** — full map · **H** — handbook · **P / Esc** — pause · **N** — mute
- **R** — start a fresh route (clears the save)

Screenshot scenes used for the entry renders: `?shot=cover`, `?shot=map`,
`?shot=harbor`, `?shot=quest` (and `?shot=night` for the lamp-lit road).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
