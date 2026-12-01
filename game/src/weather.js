// Verdant Vale — seasons and weather: the calendar that drives growth,
// and the daily roll that picks tomorrow's sky.

import { SEASONS, WEATHERS, DAYS_PER_SEASON } from './config.js';

export function seasonOf(day) {
  const idx = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[idx];
}

export function seasonIndexOf(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function rollWeather(rng) {
  let total = 0;
  for (const w of WEATHERS) total += w.weight;
  let roll = rng() * total;
  for (const w of WEATHERS) {
    roll -= w.weight;
    if (roll <= 0) return w;
  }
  return WEATHERS[0];
}

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}

// Growth multiplier for a crop on a given day: season favourite, weather,
// watered soil and fertilizer all stack.
export function growthMultiplier(crop, season, weather, watered, fertilized, hasGreenhouse) {
  let m = weather.growth;
  if (crop.season === season.name) m *= 1.25;
  else if (!hasGreenhouse) m *= 0.85;
  if (watered) m *= 1.5;
  else m *= 0.5;
  if (fertilized) m *= 1.5;
  return m;
}
