// Verdant Vale — mouse and keyboard input: hit-testing every button, seed
// packet, tool and garden plot, and turning clicks into world actions.

import { CROPS, TOOLS, cropById } from './config.js';
import { plotAt, plotRect } from './render.js';
import {
  plantSeed, waterPlot, harvestPlot, clearPlot, fertilizePlot,
  buySeed, sellHarvest, buyUpgrade, endDay, addLog,
} from './world.js';
import * as audio from './audio.js';

function inRect(x, y, r) {
  return r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function handleAction(state, ui, result, px, py) {
  if (!result) return;
  if (!result.ok) {
    addLog(state, result.msg);
    audio.playError();
    return;
  }
  if (result.sound === 'plant') audio.playPlant();
  else if (result.sound === 'water') audio.playWater();
  else if (result.sound === 'harvest') audio.playHarvest();
  else if (result.sound === 'coin') audio.playCoin();
  else if (result.sound === 'quest') audio.playQuest();
  else if (result.sound === 'weed') audio.playWeed();
  if (result.value !== undefined && px !== undefined) {
    addFloater(state, px, py, `+${result.value}c`, '#ffd23f');
  }
  if (result.sound === 'harvest') spawnSparkles(state, px, py);
}

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1 });
}

function spawnSparkles(state, x, y) {
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 50;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.7, color: '#ffd23f' });
  }
}

export function clickAt(state, ui, x, y) {
  audio.ensureAudio();
  if (state.paused) {
    if (inRect(x, y, ui.pauseButton)) { state.paused = false; audio.playClick(); }
    return;
  }
  // bottom bar buttons
  if (inRect(x, y, ui.endDayButton)) {
    const res = endDay(state);
    audio.playDay();
    return;
  }
  if (inRect(x, y, ui.pauseButton)) { state.paused = true; audio.playClick(); return; }
  if (inRect(x, y, ui.muteButton)) { ui.muted = audio.toggleMute(); audio.playClick(); return; }
  // sell button
  if (inRect(x, y, ui.sellButton)) {
    handleAction(state, ui, sellHarvest(state), x, y);
    return;
  }
  // shop buttons
  for (const btn of ui.shopButtons || []) {
    if (inRect(x, y, btn)) { handleAction(state, ui, buySeed(state, btn.crop), x, y); return; }
  }
  // upgrade buttons
  for (const btn of ui.upgradeButtons || []) {
    if (inRect(x, y, btn)) { handleAction(state, ui, buyUpgrade(state, btn.up), x, y); return; }
  }
  // seed packets (left panel)
  for (let i = 0; i < CROPS.length; i++) {
    const r = { x: 20, y: 72 + 54 + i * 44, w: 188, h: 38 };
    if (inRect(x, y, r)) {
      state.selectedSeed = CROPS[i].id;
      state.selectedTool = 'trowel';
      audio.playClick();
      return;
    }
  }
  // tool buttons
  for (let i = 0; i < TOOLS.length; i++) {
    const r = { x: 22 + i * 48, y: 384 + 38, w: 44, h: 44 };
    if (inRect(x, y, r)) {
      state.selectedTool = TOOLS[i].id;
      audio.playClick();
      return;
    }
  }
  // garden plots
  const idx = plotAt(x, y);
  if (idx >= 0) {
    const r = plotRect(idx);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (state.selectedTool === 'trowel') handleAction(state, ui, plantSeed(state, idx), cx, cy);
    else if (state.selectedTool === 'can') handleAction(state, ui, waterPlot(state, idx), cx, cy);
    else if (state.selectedTool === 'basket') handleAction(state, ui, harvestPlot(state, idx), cx, cy);
    else if (state.selectedTool === 'hoe') handleAction(state, ui, clearPlot(state, idx), cx, cy);
    return;
  }
  // fertilizer is a direct click on a crop with F held: handled by key; plain click elsewhere does nothing
}

export function keyDown(state, ui, key) {
  audio.ensureAudio();
  const k = key.toLowerCase();
  if (k === 'p') { state.paused = !state.paused; audio.playClick(); return; }
  if (k === 'm') { ui.muted = audio.toggleMute(); return; }
  if (state.paused) return;
  if (k >= '1' && k <= '5') {
    const crop = CROPS[Number(k) - 1];
    if (crop) { state.selectedSeed = crop.id; state.selectedTool = 'trowel'; audio.playClick(); }
    return;
  }
  if (k === 'q') state.selectedTool = 'trowel';
  else if (k === 'w') state.selectedTool = 'can';
  else if (k === 'e') state.selectedTool = 'hoe';
  else if (k === 'r') state.selectedTool = 'basket';
  else if (k === ' ') { endDay(state); audio.playDay(); }
  else if (k === 'f') {
    if (ui.hoverPlot >= 0) handleAction(state, ui, fertilizePlot(state, ui.hoverPlot));
  }
}
