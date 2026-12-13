# Vision

*Draft, 2026-12-13. Working name: Open World Map Builder.*

## The problem

Making a game world is a slog. Engine editors (Unreal, Unity, Godot) are powerful, but laying
out a town in one means placing thousands of objects by hand, waiting on imports and rebuilds,
and fighting tools made for programmers and technical artists. Most of the hours go into
plumbing, not into the world.

## What we're building

**An open-source layer between people and game engines that makes building a game as fun as
playing it.**

You build in a browser, the way you play a city builder:
- draw a road and it gets sidewalks, street trees and parked cars;
- zone a street and it fills with houses that suit the region;
- reroll a house you don't like;
- walk down the street to check it feels right.

When you're ready, the world goes into a real engine with everything it needs to be a game:
lanes, speed limits, parking, lots, doors, buildings with their looks already decided, and
heights for everything.

The engine stays where the game runs. We don't compete with it. We replace the part of the
work that makes people quit.

## Who it's for

- **Solo developers and small teams** making open-world or town-based games, who need a big,
  believable place without an army of level designers.
- **Tabletop and storytelling people** who want a town they can walk around, picture or print.
- **Anyone who likes building places.** If the editor is fun on its own, people will use it
  before they have a game in mind, and some of them will go on to make one.

## What "fun" means here

These are the tests every feature has to pass:

1. **Instant.** Every change shows up at once, in 2D and in 3D. No build step, no import, no
   waiting.
2. **Generous.** One action does a lot of sensible work: a zoned street gets lots, houses,
   driveways, gardens and trees. You start from something good and adjust it.
3. **Forgiving.** Everything can be undone. Rerolling is free. Nothing you do can break the
   map.
4. **Playable at every step.** You can walk the street you just drew. Later, you'll be able to
   drive it and watch it run with traffic and people.
5. **Grounded.** Places feel real because the rules come from real places: regional packs,
   real street widths, how real towns put garages, porches and parking lots together.
6. **No dead ends.** Whatever the generator makes, you can lock it, change it by hand or
   replace it with your own design.

Benchmarks for the feel: Townscaper, Mario Maker, Dreams and Cities: Skylines. Roblox Studio
and engine level editors show what to avoid.

## How it fits together

```
 Browser editor  ── world package (the open format) ──►  Engine importers
 (this app)                                              Godot first, then others
     ▲                                                          │
     └──────────────── live link (later) ◄──────────────────────┘
```

- **The editor** is this app: plain JavaScript and three.js, no install, works offline.
- **The world package** is the contract. It's a documented, versioned format
  ([WORLD_FORMAT_V1.md](WORLD_FORMAT_V1.md)) that says what every road, lot, building and tree
  is, with everything already resolved, so an engine never has to re-run our generators.
  Anyone can write a reader for it.
- **Engine importers** turn a package into a native scene: a Godot add-on first, then Unity,
  Unreal or Bevy from the same spec.
- **The live link** (later) keeps a running engine in step with the editor. Change a street
  and the game updates within a second.

## Roadmap

Each step is useful on its own, and each one gets a plan for approval before it's built.

1. **Vision** (this document).
2. **World format v1.** Write down what the export already contains, close the gaps listed in
   the spec, then freeze it. After that, v1 only gains optional fields; any breaking change
   means v2.
3. **Godot importer.** An add-on that loads a package into a scene:
   - terrain;
   - roads with their lane graph;
   - buildings as nodes that carry their data;
   - collision;
   - parking and access graphs, ready for scripting.

   Test: load the Marblehead map and walk around it in Godot.
4. **Live link.** The editor streams changes to a running engine over a local socket.
5. **Gameplay authoring.** Build the game, not just the place:
   - "this shop sells bread";
   - "the ferry runs every ten minutes";
   - "the night watch walks this route";
   - "rain floods the harbour road".

   These get authored the same playful way as zoning: pick, place, see it work, adjust.
6. **Shared simulation** (only once there's a simulation worth sharing). Traffic, daily
   schedules and game rules that must behave the same in the browser preview and in the
   engine. This is the one place Rust might earn its keep: one core compiled to WebAssembly
   for the editor and loaded into Godot through gdext.

## What we won't do

- **Rewrite the editor in Rust or move it into an engine.** The browser is what makes it
  instant and installable by anyone.
- **Build a game engine.** Rendering, physics, audio, networking and shipping belong to the
  engines.
- **Lock people in.** The format is open and documented, and the importers are open source.
  A world made here belongs to whoever made it.
- **Ship brands or real people.** Generic businesses only (a donut shop, not a named chain),
  because the repository is public.

## Open questions

- **Licence.** Suggestion: MIT or Apache-2.0 for the format spec and the importers, so engines
  and studios can adopt them freely. The editor could use the same licence, or MPL-2.0 so that
  improvements to it stay open. There's no LICENSE file yet, so nothing is open source until
  one is added.
- **Bundled assets.** Everything shipped must allow redistribution. [CREDITS.md](CREDITS.md)
  covers the Quaternius packs (CC0) and the Sketchfab car wheel (CC BY 4.0). It doesn't yet
  name three.js (MIT) or Clipper (Boost licence) in `js/vendor/`, or the newer Quaternius
  Universal Base Characters used for people. OpenStreetMap data inside saved maps needs the
  ODbL credit, which the .mappy manifest already carries.
- **Name.** "Open World Map Builder" describes the first step, not the vision. Pick a name
  before the format freezes, because format ids carry it
  (`open-world-map-builder/engine-package`).
- **Where gameplay data lives.** Shops, schedules and routes could go in the world package or
  in a companion file. This can wait until step 5.
