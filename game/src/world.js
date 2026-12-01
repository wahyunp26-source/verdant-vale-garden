// Verdant Vale — the garden world: plots, coins, seeds, harvests, tools,
// upgrades, quests and the day cycle. Pure state + rules, no drawing here.

import {
  GRID_COLS, GRID_ROWS, START_COINS, START_SEEDS,
  CROPS, UPGRADES, QUESTS, cropById,
} from './config.js';
import { seasonOf, rollWeather, weatherById } from './weather.js';
import { growPlot, isRipe, harvestValue } from './crops.js';

export function createWorld(seed = 20261201) {
  let rngState = seed >>> 0;
  const rng = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  const plots = [];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
    plots.push({ crop: null, growth: 0, water: 0, weed: false, pest: false, fertilized: false, ripeNoted: false });
  }
  return {
    rng,
    plots,
    coins: START_COINS,
    earnedTotal: 0,
    harvestCount: 0,
    pumpkinCount: 0,
    seeds: { ...START_SEEDS },
    harvest: {}, // cropId -> units in the basket
    day: 1,
    weather: weatherById('sunny'),
    selectedSeed: 'sunpetal',
    selectedTool: 'can',
    upgrades: {}, // upgradeId -> true
    fertilizerUses: 0,
    questIndex: 0,
    questProgress: 0,
    score: 0,
    log: ['Welcome to Verdant Vale! Plant a seed, water it, harvest it.'],
    paused: false,
    over: false,
    particles: [],
    floaters: [],
  };
}

export function season(state) {
  return seasonOf(state.day);
}

export function hasUpgrade(state, id) {
  return !!state.upgrades[id];
}

export function addLog(state, msg) {
  state.log.unshift(msg);
  if (state.log.length > 4) state.log.length = 4;
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1 });
}

// --- actions ---------------------------------------------------------------

export function plantSeed(state, idx) {
  const plot = state.plots[idx];
  if (!plot) return { ok: false, msg: 'No plot there' };
  if (plot.crop) return { ok: false, msg: 'Already planted' };
  if (plot.weed) return { ok: false, msg: 'Clear the weeds first' };
  const seed = state.selectedSeed;
  if ((state.seeds[seed] || 0) <= 0) return { ok: false, msg: `No ${cropById(seed).name} seeds — buy some!` };
  state.seeds[seed]--;
  plot.crop = seed;
  plot.growth = 0;
  plot.fertilized = false;
  plot.ripeNoted = false;
  addLog(state, `Planted ${cropById(seed).name}.`);
  return { ok: true, sound: 'plant' };
}

export function waterPlot(state, idx) {
  const plot = state.plots[idx];
  if (!plot) return { ok: false, msg: 'No plot there' };
  if (!plot.crop) return { ok: false, msg: 'Nothing planted here' };
  const targets = [idx];
  if (hasUpgrade(state, 'copper-can')) {
    const col = idx % GRID_COLS;
    const row = Math.floor(idx / GRID_COLS);
    for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const c = col + dc, r = row + dr;
      if (c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS) targets.push(r * GRID_COLS + c);
    }
  }
  for (const t of targets) {
    const p = state.plots[t];
    if (p.crop) p.water = 2;
  }
  return { ok: true, sound: 'water', targets };
}

export function harvestPlot(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop) return { ok: false, msg: 'Nothing to harvest' };
  if (!isRipe(plot)) return { ok: false, msg: 'Not ripe yet — keep watering!' };
  const crop = cropById(plot.crop);
  const value = harvestValue(plot);
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + crop.yield;
  state.coins += value;
  state.earnedTotal += value;
  state.harvestCount += 1;
  state.score += value + 10;
  if (crop.id === 'pumpkin') state.pumpkinCount += 1;
  addLog(state, `Harvested ${crop.yield} ${crop.name} (+${value} coins)!`);
  plot.crop = null;
  plot.growth = 0;
  plot.water = 0;
  plot.fertilized = false;
  plot.ripeNoted = false;
  checkQuest(state);
  return { ok: true, sound: 'harvest', value };
}

export function clearPlot(state, idx) {
  const plot = state.plots[idx];
  if (!plot) return { ok: false, msg: 'No plot there' };
  if (plot.weed) {
    plot.weed = false;
    addLog(state, 'Weeds cleared.');
    return { ok: true, sound: 'weed' };
  }
  if (plot.pest) {
    plot.pest = false;
    addLog(state, 'Aphids shooed away!');
    return { ok: true, sound: 'weed' };
  }
  if (plot.crop) return { ok: false, msg: 'A crop grows here — nothing to clear' };
  return { ok: false, msg: 'Nothing to clear here' };
}

export function fertilizePlot(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop) return { ok: false, msg: 'Fertilizer needs a growing crop' };
  if (plot.fertilized) return { ok: false, msg: 'Already fertilized' };
  if (state.fertilizerUses <= 0) return { ok: false, msg: 'No fertilizer left — buy the Fertilizer Bag!' };
  state.fertilizerUses--;
  plot.fertilized = true;
  addLog(state, 'Fertilizer spread — this crop grows 50% faster!');
  return { ok: true, sound: 'plant' };
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.price) return { ok: false, msg: `Need ${crop.price} coins for ${crop.name} seeds` };
  state.coins -= crop.price;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  addLog(state, `Bought 1 ${crop.name} seed.`);
  return { ok: true, sound: 'coin' };
}

export function sellHarvest(state) {
  let total = 0;
  let units = 0;
  for (const [id, n] of Object.entries(state.harvest)) {
    if (n <= 0) continue;
    total += n * cropById(id).sell;
    units += n;
  }
  if (units === 0) return { ok: false, msg: 'Basket is empty — harvest something first' };
  state.harvest = {};
  state.coins += total;
  state.earnedTotal += total;
  state.score += total;
  addLog(state, `Sold ${units} crops at market (+${total} coins)!`);
  checkQuest(state);
  return { ok: true, sound: 'coin', value: total };
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return { ok: false, msg: 'Unknown upgrade' };
  if (state.upgrades[id]) return { ok: false, msg: 'Already owned' };
  if (state.coins < up.price) return { ok: false, msg: `Need ${up.price} coins for ${up.name}` };
  state.coins -= up.price;
  state.upgrades[id] = true;
  if (id === 'fertilizer') state.fertilizerUses += 5;
  addLog(state, `${up.name} bought! ${up.desc}`);
  return { ok: true, sound: 'quest' };
}

// --- quests ----------------------------------------------------------------

export function currentQuest(state) {
  return QUESTS[state.questIndex] || null;
}

export function questProgressOf(state, quest) {
  if (!quest) return 0;
  if (quest.kind === 'harvest') return Math.min(quest.target, state.harvestCount);
  if (quest.kind === 'earned') return Math.min(quest.target, state.earnedTotal);
  if (quest.kind === 'pumpkin') return Math.min(quest.target, state.pumpkinCount);
  return 0;
}

function checkQuest(state) {
  const q = currentQuest(state);
  if (!q) return;
  if (questProgressOf(state, q) >= q.target) {
    state.coins += q.reward;
    state.earnedTotal += q.reward;
    state.score += q.reward;
    addLog(state, `Quest done: ${q.text} (+${q.reward} coins)!`);
    state.questIndex++;
    state.questDone = true;
  }
}

// --- day cycle -------------------------------------------------------------

export function endDay(state) {
  const s = season(state);
  const notes = [];
  for (const plot of state.plots) {
    const note = growPlot(plot, s, state.weather, hasUpgrade(state, 'greenhouse'));
    if (note) notes.push(note);
  }
  // Sprinkler waters everything at dawn.
  if (hasUpgrade(state, 'sprinkler')) {
    for (const plot of state.plots) if (plot.crop) plot.water = 2;
  }
  // Weeds and aphids sneak in overnight.
  for (const plot of state.plots) {
    if (plot.crop && !plot.weed && state.rng() < 0.12) plot.weed = true;
    else if (plot.crop && isRipe(plot) && !plot.pest && state.rng() < 0.08) plot.pest = true;
  }
  state.day++;
  state.weather = rollWeather(state.rng);
  if (state.weather.waters) {
    for (const plot of state.plots) if (plot.crop) plot.water = 2;
  }
  const newSeason = season(state);
  if (newSeason.name !== s.name) {
    addLog(state, `A new season begins: ${newSeason.name}! ${cropById(newSeason.bonus).name} grows best now.`);
  } else {
    addLog(state, `Day ${state.day} — ${state.weather.name} in ${newSeason.name}.`);
  }
  for (const n of notes.slice(0, 2)) addLog(state, n);
  checkQuest(state);
  return { notes };
}

// --- demo garden: a lived-in mid-game state for screenshots ----------------
// The game's own code builds this state; screenshots show a real garden.
export function seedDemoGarden(state) {
  const layout = [
    // [plot index, crop, growth, water, weed/pest]
    [0, 'sunpetal', 1.0, 1, null], [1, 'sunpetal', 0.55, 2, null], [2, 'carrot', 0.8, 1, null],
    [3, 'tomato', 0.35, 2, null], [4, 'pumpkin', 0.6, 0, null], [5, 'moonberry', 0.2, 1, null],
    [6, 'carrot', 1.0, 1, null], [7, 'tomato', 1.0, 2, null], [8, 'sunpetal', 0.15, 0, null],
    [9, 'tomato', 0.7, 1, null], [10, 'pumpkin', 1.0, 1, null], [11, 'carrot', 0.45, 2, null],
    [12, 'moonberry', 0.85, 1, null], [13, 'sunpetal', 0.9, 2, null], [14, null, 0, 0, 'weed'],
    [15, 'carrot', 0.25, 1, null], [16, 'pumpkin', 0.4, 2, null], [17, 'tomato', 0.5, 0, 'pest'],
    [18, 'sunpetal', 0.7, 1, null], [19, 'moonberry', 0.55, 2, null], [20, 'carrot', 1.0, 1, null],
    [21, 'tomato', 0.15, 2, null], [22, 'pumpkin', 0.85, 1, null], [23, 'sunpetal', 0.35, 0, null],
  ];
  for (const [idx, crop, growth, water, hazard] of layout) {
    const p = state.plots[idx];
    p.crop = crop;
    p.growth = growth;
    p.water = water;
    if (hazard === 'weed') p.weed = true;
    if (hazard === 'pest') p.pest = true;
    if (growth >= 1) p.ripeNoted = true;
  }
  state.coins = 186;
  state.earnedTotal = 342;
  state.harvestCount = 9;
  state.score = 512;
  state.seeds = { sunpetal: 4, carrot: 3, tomato: 2, pumpkin: 1, moonberry: 1 };
  state.harvest = { sunpetal: 6, carrot: 4, tomato: 3 };
  state.day = 11;
  state.weather = weatherById('rainy');
  state.upgrades['copper-can'] = true;
  state.fertilizerUses = 2;
  state.questIndex = 1;
  addLog(state, 'Rain today — every plot is watered for free!');
  addLog(state, 'Harvest the ripe Sunpetals before the aphids find them.');
}
