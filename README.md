# Kancil Kart: Rimba Grand Prix

[![make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Shanumameyra/kancil-kart-rimba-grand-prix/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Shanumameyra/kancil-kart-rimba-grand-prix/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

A complete, original kart racer that runs offline in a desktop browser.
You are **Kancil** the mouse-deer, racing seven jungle rivals — Harimau,
Gajah, Buaya, Merak, Badak, Kera and Kura — over 3 laps of the Rimba
Circuit: sweeping climbs, a hairpin, jungle esses, a banked wall, the
drop, and a packed-dirt **shortcut** that rewards the brave.

![On the grid](screenshots/1-grid.jpg)
![Mid-race pack](screenshots/2-race.jpg)
![Item boxes](screenshots/3-items.jpg)
![The finish](screenshots/4-finish.jpg)

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server. No build step, no network
requests, no image or audio files — every kart, tree and sound is drawn
or synthesised in code.

## Controls

| Input | Action |
|---|---|
| ↑ / W | Accelerate (hold on the grid for a perfect start) |
| ↓ / S | Brake |
| ← → / A D | Steer |
| SHIFT / SPACE + steer | Drift — release to fire the charged mini-turbo |
| E / F / click | Use item |
| M | Music on/off |
| P / ESC | Pause |
| R | Restart |

Touch: hold the lower-left / lower-right to steer, lower-centre to drift.

## The race

- **8 karts on a grid**, countdown lights, lap counter, live position,
  minimap and a progress rail to the checkered finish.
- **Items that create comebacks**, weighted by position: Turbo Jambu
  boost, Pisang Licin banana peel, homing Tempurung shell, Perisai Daun
  leaf shield, and the Bintang Rimba star for whoever is trailing.
  A hit spins you exactly once — shield eats it, star ignores it.
- **Drift with intent**: charge through blue to orange smoke, release
  for a boost that reads in flames and speed lines.
- **Boost pads** on corner exits and a **dirt shortcut** on the back
  straight (follow the sign) — no off-road slowdown, but narrow.
- Rival AI holds racing lines, dodges bananas, grabs boxes, fires
  shells and rubber-bands gently. Synthesised engine + jungle music.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`,
  one job per file: track, physics, rivals, items, render, kart art,
  HUD, audio, input, screenshot staging)
- `screenshots/` — four real renders (`?shot=start|play|items|finish`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — local playtest server

MIT licensed. Built for the make.fun kart racer bounty.
