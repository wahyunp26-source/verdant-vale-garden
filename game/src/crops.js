// Verdant Vale — crop growth: stages, daily progress and harvest math.
// A crop moves sprout -> leaves -> buds -> ripe as its growth 0..1 climbs.

import { cropById } from './config.js';
import { growthMultiplier } from './weather.js';

export const STAGE_NAMES = ['Seed', 'Sprout', 'Leaves', 'Buds', 'Ripe'];

export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 4;
  return Math.min(3, Math.floor(plot.growth * 4));
}

export function isRipe(plot) {
  return plot.crop !== null && plot.growth >= 1;
}

// Advance one plot by one day. Returns a note for the day log, or null.
export function growPlot(plot, season, weather, hasGreenhouse) {
  if (!plot.crop) return null;
  if (plot.weed) return null; // weeds choke growth entirely
  const crop = cropById(plot.crop);
  const m = growthMultiplier(crop, season, weather, plot.water > 0, plot.fertilized, hasGreenhouse);
  plot.growth = Math.min(1, plot.growth + m / crop.days);
  if (plot.water > 0) plot.water = Math.max(0, plot.water - 1);
  if (plot.growth >= 1 && !plot.ripeNoted) {
    plot.ripeNoted = true;
    return `${crop.name} is ripe!`;
  }
  return null;
}

// Coins earned by harvesting one plot.
export function harvestValue(plot) {
  if (!isRipe(plot)) return 0;
  const crop = cropById(plot.crop);
  return crop.sell * crop.yield;
}
