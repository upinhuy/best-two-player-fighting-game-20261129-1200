# Ember Clash — Fox vs Badger

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/upinhuy/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/upinhuy/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) — **Kira the Ember Fox** vs **Bram the Stone Badger**, duelling at dusk in the Ember Arena. Best of 3 rounds, 60 seconds a round, with a CPU opponent for solo play.

Play it on make.fun: https://make.fun/r/hv9zk8y5

## How to play

Serve `game/` with any static server (`node serve.ts` → http://localhost:8080) and open `game/index.html` in desktop Chrome. No build step, no network requests — all art is drawn in canvas code and all sounds are synthesized with WebAudio.

| | P1 — Kira (fox) | P2 — Bram (badger) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block / crouch | S | ↓ |
| Jab (fast, short) | F | , |
| Kick (mid reach) | G | . |
| Special (long, costs 50 meter) | H | / |

Enter starts the fight, C toggles the CPU opponent, R rematches, M mutes.

## The match-up

- **Kira, the Ember Fox** — quick feet, quick hands: her jab and kick come out fast and recover fast, but her reach is short. Her *Ember Rush* special lunges far for 17 damage.
- **Bram, the Stone Badger** — slow and heavy: every hit lands harder and reaches further, but his recovery is long enough to punish. His *Stone Slam* special hits for 20.

Blocking holds against mid attacks for only 1 chip damage, with a visible shield. Hits freeze the action for a few frames (hitstop), throw sparks and damage numbers, and shake the screen; a K.O. plays in slow motion under a big K.O. banner. Meter builds as you land hits and spend it on specials.

## Source layout

- `game/index.html` + `game/style.css` — page shell and styling
- `game/src/main.js` — bootstrap and 60 fps loop
- `game/src/game.js` — match loop, rounds, timer, physics, CPU opponent
- `game/src/fighters.js` — the two fighters' data, states and move tables
- `game/src/combat.js` — hit resolution, blocking, chip damage, hitstop
- `game/src/input.js` — keyboard + mouse input with an input buffer
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/stage.js` — the dusk arena backdrop
- `game/src/render.js` — fighters, effects, HUD and screens
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
