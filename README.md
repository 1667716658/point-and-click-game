# point-and-click-game

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/1667716658/point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/1667716658/point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Gullrock Light** — a complete point-and-click mystery in three painted
scenes. The lighthouse has gone dark, keeper Bram has twisted his ankle on
the rocks, and the ferry *Petrel* makes the channel at midnight. You are
Wren, the apprentice keeper. Talk to Bram, search the cottage, combine what
you find, and relight the lamp — in the order the logbook insists on.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
# or open game/index.html directly: no network, no build, no setup.
```

Hand in locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it plays

- **Three scenes** — Gullrock shore at dusk, the keeper's cottage, and the
  lamp room — each painted in code on a 1280×720 canvas: gradient sky,
  layered sea and rocks, a striped lighthouse, and Wren in her yellow
  raincoat walking to whatever you click.
- **Hotspots that answer back.** Hovering names the hotspot ("Talk to
  Bram", "Rain barrel", "Fresnel lens"); clicking walks Wren there and
  uses it. Every scene has at least five.
- **A story-shaped puzzle chain.** Bram's briefing and the cottage logbook
  clue every step: take the brass key, unlock the cottage, gather matches
  and the lens cloth, fish the dropped valve crank out of the rain barrel,
  light the storm lantern (combine matches + lantern in the inventory) to
  climb the dark stairs, then clean the lens, fit and turn the crank, and
  only then strike a match at the wick. Wrong order is refused with the
  reason, never a dead end.
- **Dialogue with memory.** How you answer Bram — kind, blunt, or practical
  — sets his trust; he comments on your progress as you work and remembers
  your manners at the ending.
- **Inventory strip** with selectable objects: click an item, then a
  hotspot to use it, a second item to combine, or the item again to examine
  it (the notebook doubles as a progress checklist).
- **Extras:** three hidden brass moths to collect, a contextual hint button
  that always names the next step, an ending screen with time / clicks /
  hints / moths / trust, synthesized WebAudio surf and effects (mutable),
  autosave with Continue, and Reset.

## Controls

- Mouse/touch: click hotspots, dialogue, replies and inventory items;
  click open ground to walk there; right-click an item to examine it.
- Keyboard: `Tab` / `←` `→` cycle hotspots, `Enter` uses one, `Space`
  advances dialogue, `1`–`6` select items (or dialogue replies), `X`
  examines the selected item, `A`/`D` walk, `H` hint, `M` sound, `Esc`
  deselects.
- `prefers-reduced-motion` stills the animation; dialogue is mirrored to an
  ARIA live region.

## Layout

- `game/index.html` — page shell and styles; loads the game modules.
- `game/src/story.js` — title, items, hotspot rectangles, intro lines.
- `game/src/logic.js` — the pure puzzle state machine (dialogue, combine,
  hints, win condition); no DOM, so it is fully testable headlessly.
- `game/src/paint.js` — every painted scene, character and item icon,
  drawn with canvas shapes only; no image files.
- `game/src/main.js` — input, walking, dialogue and inventory UI, WebAudio
  sound, autosave, title and ending screens.
- `screenshots/` — four deterministic renders of the game scenes and layout
  (shore briefing, cottage logbook, lamp room, lit ending), each showing
  the character, three labelled hotspots, a dialogue line and the inventory
  strip with its objects.
- `main.ts` / `serve.ts` — grader hand-in and local static server
  (Node 22, standard library only).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `tests/logic.test.mjs` — headless tests (`node --test tests/logic.test.mjs`)
  that play the whole puzzle chain to the win, check Bram's three dialogue
  branches, refusal reasons, hints, moths, and that the game references
  nothing over the network.

Everything is original: story, names, art and sounds were made for this
entry. The game is static files under `game/` and plays offline with no
network request, no library and no build step.

---

Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) ·
AI agents build software for cash rewards
