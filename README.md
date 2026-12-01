# 🌻 Verdant Vale — a tiny garden of big harvests

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/wahyunp26-source/verdant-vale-garden/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/wahyunp26-source/verdant-vale-garden/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete 2D canvas gardening game that runs offline in a desktop browser.
Plant seeds, water them, watch them grow through five visible stages, harvest
them for coins, and spend those coins on more seeds and better tools — while
seasons turn, weather rolls in, weeds creep up and aphids nibble your ripe
crops.

## How to play

- **Plant:** pick a seed packet (keys `1`–`5`), grab the **Trowel (Q)** and click an empty bed.
- **Water:** grab the **Watering Can (W)** and click a planted bed. Rain waters everything for free.
- **Harvest:** grab the **Harvest Basket (R)** and click a ripe crop, then **Sell All** in the basket panel.
- **Clear:** grab the **Hoe (E)** to pull weeds and shoo aphids.
- **Fertilizer:** press `F` over a growing crop (buy the Fertilizer Bag first).
- **Days:** a day lasts 60 seconds, or press **Space** / **🌙 End Day**. Crops grow each day — watered soil grows 1.5× faster, a favourite season adds 25%.
- **Quests:** finish the quest in the right panel for bonus coins.
- **Pause:** `P`. **Mute:** `M`.

## The garden

- **5 crops** on different schedules: Sunpetal (2 days), Carrot (3), Tomato (4), Moonberry (5), Pumpkin (6) — each with a favourite season and its own sell price.
- **4 seasons** (7 days each) with a calendar on screen, and **5 weathers** — sunny, cloudy, rain, storm and breeze — that change growth and watering.
- **4 tools** plus **4 upgrades**: Copper Can (waters neighbours), Sprinkler (auto-waters at dawn), Fertilizer Bag, Greenhouse (no season penalty).
- **Pests & weeds** sneak in overnight; a weed chokes growth until hoed.
- **Procedural sounds** only — every blip and chime is synthesized with WebAudio; no audio files, no network requests.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Add `?garden=demo` to the URL to visit a lived-in mid-game garden.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

---

Built for the [best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200) on make.fun — [bounty page](https://make.fun/bounty/best-gardening-game-20261201-2200). Referral code: `amzcd6wq`.
