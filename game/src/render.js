// Verdant Vale — canvas renderer: every pixel of the garden, HUD, season
// calendar, inventories and the tool-in-hand cursor is drawn here.

import {
  CANVAS_W, CANVAS_H, GRID_COLS, GRID_ROWS, GRID_X, GRID_Y,
  PLOT_W, PLOT_H, PLOT_GAP_X, PLOT_GAP_Y,
  CROPS, TOOLS, UPGRADES, DAY_SECONDS, DAYS_PER_SEASON, SEASONS, cropById,
} from './config.js';
import { stageOf, isRipe, STAGE_NAMES } from './crops.js';
import { seasonOf, dayInSeason, seasonIndexOf } from './weather.js';
import { currentQuest, questProgressOf, season } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function plotRect(idx) {
  const col = idx % GRID_COLS;
  const row = Math.floor(idx / GRID_COLS);
  return {
    x: GRID_X + col * (PLOT_W + PLOT_GAP_X),
    y: GRID_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// --- plant drawing: recognisable at every stage ---------------------------

function drawPlant(ctx, crop, stage, cx, baseY, scale, t) {
  const sway = Math.sin(t / 500 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  if (stage === 0) {
    // seed: two tiny leaves poking out
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-6, -8); ctx.moveTo(0, 0); ctx.lineTo(6, -8); ctx.stroke();
    ctx.fillStyle = '#fff8d6';
    ctx.beginPath(); ctx.arc(0, -2, 3, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy] of [[-9, -10], [9, -12], [0, -18]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 7, 4, dx * 0.06, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 2) {
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -18, 0, -30); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-13, -16, 0.5], [13, -20, -0.5], [-8, -28, 0.3], [9, -30, -0.3]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 10, 5, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 3) {
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(5, -22, 0, -38); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-15, -20, 0.5], [15, -24, -0.5], [-10, -34, 0.3], [11, -36, -0.3]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 11, 5.5, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, -42, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(0, -42, 2.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // ripe: full plant + fruit
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -26, 0, -46); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-17, -22, 0.5], [17, -26, -0.5], [-12, -38, 0.3], [13, -40, -0.3], [0, -48, 0]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 12, 6, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    const fruits = crop.id === 'pumpkin' ? [[0, -14, 13]] : [[-9, -30, 8], [9, -34, 8], [0, -46, 8]];
    for (const [fx, fy, fr] of fruits) {
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(fx - 3, fy - 3, fr * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
    if (crop.id === 'sunpetal') {
      ctx.fillStyle = '#ffd23f';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 10, -46 + Math.sin(a) * 10, 5, 3, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#8a5a00';
      ctx.beginPath(); ctx.arc(0, -46, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawWeed(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#4a7c2f';
  ctx.lineWidth = 3;
  for (const dx of [-8, 0, 8]) {
    ctx.beginPath(); ctx.moveTo(dx, 0);
    ctx.quadraticCurveTo(dx + Math.sin(t / 400 + dx) * 3, -14, dx * 1.4, -24 - Math.abs(dx) * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

// --- the tool held in the player's hand (drawn at the mouse) --------------

export function drawToolCursor(ctx, tool, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  if (tool === 'can') {
    // watering can: body, spout, handle, droplets
    ctx.fillStyle = '#3f8fd2';
    rr(ctx, -14, -8, 30, 20, 6); ctx.fill();
    ctx.fillStyle = '#2f6fa8';
    ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(30, -12); ctx.lineTo(32, -6); ctx.lineTo(16, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2f6fa8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-14, 2, 8, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#7ec8f7';
    for (const [dx, dy] of [[34, -2], [38, 4], [32, 8]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (tool === 'trowel') {
    ctx.fillStyle = '#8d6e63';
    rr(ctx, -4, -16, 8, 16, 3); ctx.fill();
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill();
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.lineTo(8, 14); ctx.stroke();
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath(); ctx.moveTo(4, 8); ctx.lineTo(22, 12); ctx.lineTo(18, 22); ctx.lineTo(2, 18); ctx.closePath(); ctx.fill();
  } else {
    // basket
    ctx.fillStyle = '#b07a3a';
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.lineTo(11, 18); ctx.lineTo(-11, 18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8d5a24'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 12, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(-6, -2, 4, 0, Math.PI * 2); ctx.arc(6, -3, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// --- main render -----------------------------------------------------------

export function render(ctx, state, ui, t) {
  const s = season(state);
  const w = CANVAS_W, h = CANVAS_H;

  // sky + ground
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, s.sky);
  sky.addColorStop(0.55, '#eaf7d8');
  sky.addColorStop(1, '#cfe8a8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // distant hills
  ctx.fillStyle = 'rgba(120,180,90,0.5)';
  ctx.beginPath(); ctx.moveTo(0, 90); ctx.quadraticCurveTo(320, 30, 640, 82); ctx.quadraticCurveTo(960, 130, 1280, 70); ctx.lineTo(1280, 120); ctx.lineTo(0, 120); ctx.closePath(); ctx.fill();

  // weather dressing
  if (state.weather.id === 'sunny' || state.weather.id === 'breeze') {
    ctx.fillStyle = '#ffd93b';
    ctx.beginPath(); ctx.arc(1210, 44, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,59,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t / 4000;
      ctx.beginPath(); ctx.moveTo(1210 + Math.cos(a) * 30, 44 + Math.sin(a) * 30); ctx.lineTo(1210 + Math.cos(a) * 38, 44 + Math.sin(a) * 38); ctx.stroke();
    }
  }
  if (state.weather.id === 'rainy' || state.weather.id === 'storm') {
    ctx.strokeStyle = 'rgba(70,120,200,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = ((i * 97 + t * 0.35) % 1300) - 10;
      const ry = ((i * 61 + t * 0.9) % 720);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
    }
  }
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 430 + t * 0.02) % 1500) - 120;
    const cy = 34 + i * 22;
    ctx.beginPath(); ctx.ellipse(cx, cy, 46, 14, 0, 0, Math.PI * 2); ctx.ellipse(cx + 26, cy + 4, 34, 11, 0, 0, Math.PI * 2); ctx.fill();
  }

  drawTopBar(ctx, state, s, ui, t);
  drawSeedPanel(ctx, state, ui);
  drawGarden(ctx, state, s, ui, t);
  drawRightPanel(ctx, state, ui);
  drawBottomBar(ctx, state, ui, t);
  drawFloaters(ctx, state);
  if (ui.hoverPlot >= 0) drawPlotTooltip(ctx, state, ui);
  if (ui.mouseInside) drawToolCursor(ctx, state.selectedTool, ui.mouseX, ui.mouseY);
  if (state.paused) {
    ctx.fillStyle = 'rgba(20,40,20,0.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏸ Paused', w / 2, h / 2 - 10);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press P or click Resume to keep gardening', w / 2, h / 2 + 30);
    ctx.textAlign = 'left';
  }
}

function drawTopBar(ctx, state, s, ui, t) {
  ctx.fillStyle = 'rgba(38,66,32,0.92)';
  ctx.fillRect(0, 0, CANVAS_W, 62);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('🌻 Verdant Vale', 14, 38);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('a tiny garden of big harvests', 212, 38);

  // coins + score
  ctx.fillStyle = '#ffd23f';
  rr(ctx, 470, 12, 150, 38, 10); ctx.fill();
  ctx.fillStyle = '#5a3d00';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`🪙 ${state.coins}`, 482, 38);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`★ ${state.score}`, 560, 38);

  // day + weather
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, 634, 12, 210, 38, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day}  ${state.weather.icon} ${state.weather.name}`, 646, 38);
  // day progress ring (time left in the day)
  const frac = ui.dayFrac;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(828, 31, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(828, 31, 11, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();

  drawSeasonCalendar(ctx, state, s);
}

function drawSeasonCalendar(ctx, state, s) {
  const x0 = 872, y0 = 8;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x0, y0, 394, 46, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SEASONS', x0 + 10, y0 + 18);
  // 4 season chips
  SEASONS.forEach((season, i) => {
    const x = x0 + 82 + i * 62;
    const active = season.name === s.name;
    ctx.fillStyle = active ? season.color : 'rgba(255,255,255,0.22)';
    rr(ctx, x, y0 + 8, 56, 20, 9); ctx.fill();
    ctx.fillStyle = active ? '#20301a' : '#e8f5e9';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(season.name.slice(0, 3), x + 9, y0 + 22);
  });
  // 7 day dots for the current season
  const today = dayInSeason(state.day);
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const x = x0 + 82 + (d - 1) * 15;
    ctx.fillStyle = d === today ? '#ffd23f' : d < today ? s.color : 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.arc(x + 5, y0 + 38, 5, 0, Math.PI * 2); ctx.fill();
    if (d === today) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x + 5, y0 + 38, 7, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.fillStyle = '#e8f5e9';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`Day ${today}/${DAYS_PER_SEASON} of ${s.name}`, x0 + 196, y0 + 42);
}

function drawSeedPanel(ctx, state, ui) {
  const x = 12, y = 72, w = 204;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, x, y, w, 300, 12); ctx.fill();
  ctx.fillStyle = '#2e4a22';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('🌱 Seed Pouch', x + 12, y + 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#6b7c5e';
  ctx.fillText('Click a packet, then a plot', x + 12, y + 44);

  CROPS.forEach((crop, i) => {
    const py = y + 54 + i * 44;
    const selected = state.selectedSeed === crop.id;
    const owned = state.seeds[crop.id] || 0;
    ctx.fillStyle = selected ? '#ffe9a8' : owned > 0 ? '#f1f8e9' : '#f5f5f5';
    rr(ctx, x + 8, py, w - 16, 38, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#e07b39'; ctx.lineWidth = 2.5; rr(ctx, x + 8, py, w - 16, 38, 8); ctx.stroke(); }
    // mini plant icon
    drawPlant(ctx, crop, 4, x + 30, py + 32, 0.55, 0);
    ctx.fillStyle = '#2e4a22';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(crop.name, x + 48, py + 17);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#6b7c5e';
    ctx.fillText(`${crop.days}d · ${crop.season} · sells ${crop.sell}c`, x + 48, py + 31);
    ctx.fillStyle = owned > 0 ? '#2e7d32' : '#b71c1c';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${owned}`, x + w - 12, py + 24);
    ctx.textAlign = 'left';
  });

  // tools
  const ty = y + 312;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, x, ty, w, 150, 12); ctx.fill();
  ctx.fillStyle = '#2e4a22';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('🧰 Tools', x + 12, ty + 26);
  TOOLS.forEach((tool, i) => {
    const bx = x + 10 + i * 48;
    const by = ty + 38;
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#c8e6c9' : '#f1f8e9';
    rr(ctx, bx, by, 44, 44, 9); ctx.fill();
    if (selected) { ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 2.5; rr(ctx, bx, by, 44, 44, 9); ctx.stroke(); }
    drawToolCursor(ctx, tool.id, bx + 22, by + 22);
    ctx.fillStyle = '#2e4a22';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.key, bx + 22, by + 58);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#6b7c5e';
  ctx.font = '12px system-ui, sans-serif';
  const tool = TOOLS.find((t) => t.id === state.selectedTool);
  ctx.fillText(`${tool.name}: ${tool.desc}`, x + 12, ty + 116);
  ctx.fillText('Fertilizer: click a crop (uses: ' + state.fertilizerUses + ')', x + 12, ty + 136);
}

function drawGarden(ctx, state, s, ui, t) {
  // garden backdrop: fence + grass
  ctx.fillStyle = 'rgba(46,74,34,0.18)';
  rr(ctx, GRID_X - 12, GRID_Y - 12, GRID_COLS * (PLOT_W + PLOT_GAP_X) + 2, GRID_ROWS * (PLOT_H + PLOT_GAP_Y) + 4, 14); ctx.fill();
  // fence pickets along the top
  ctx.fillStyle = '#a1887f';
  for (let x = GRID_X - 6; x < GRID_X + 780; x += 26) {
    ctx.fillRect(x, GRID_Y - 20, 10, 14);
    ctx.beginPath(); ctx.moveTo(x, GRID_Y - 20); ctx.lineTo(x + 5, GRID_Y - 27); ctx.lineTo(x + 10, GRID_Y - 20); ctx.closePath(); ctx.fill();
  }

  state.plots.forEach((plot, idx) => {
    const r = plotRect(idx);
    const hover = ui.hoverPlot === idx;
    // soil
    const wet = plot.water > 0;
    ctx.fillStyle = wet ? '#5d3a1e' : s.soil;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.fillStyle = wet ? '#6d4525' : 'rgba(0,0,0,0.12)';
    for (let f = 0; f < 3; f++) {
      rr(ctx, r.x + 10, r.y + 16 + f * 34, r.w - 20, 8, 4); ctx.fill();
    }
    if (hover) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12); ctx.stroke();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = stageOf(plot);
      drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 26, 1, t);
      // water drops on wet soil
      if (wet) {
        ctx.fillStyle = '#7ec8f7';
        for (const [dx, dy] of [[18, 18], [r.w - 20, 26], [30, r.h - 14]]) {
          ctx.beginPath(); ctx.arc(r.x + dx, r.y + dy, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (plot.fertilized) {
        ctx.fillStyle = '#ffd23f';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText('✦', r.x + r.w - 18, r.y + 20);
      }
      // growth bar
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, r.x + 10, r.y + r.h - 14, r.w - 20, 7, 3.5); ctx.fill();
      ctx.fillStyle = isRipe(plot) ? '#ffd23f' : '#8bc34a';
      rr(ctx, r.x + 10, r.y + r.h - 14, (r.w - 20) * plot.growth, 7, 3.5); ctx.fill();
      // stage label
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isRipe(plot) ? '★ RIPE! ★' : STAGE_NAMES[stage], r.x + r.w / 2, r.y + 16);
      ctx.textAlign = 'left';
      if (isRipe(plot)) {
        const pulse = 1 + Math.sin(t / 220) * 0.06;
        ctx.save();
        ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = 'rgba(255,210,63,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -8, 46, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(plot.weed ? 'weedy…' : 'empty bed', r.x + r.w / 2, r.y + r.h / 2);
      ctx.textAlign = 'left';
    }
    if (plot.weed) drawWeed(ctx, r.x + r.w / 2, r.y + r.h - 24, t);
    if (plot.pest) {
      ctx.fillStyle = '#3e2723';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText('🐜', r.x + r.w - 30, r.y + 34);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillText('aphids!', r.x + 8, r.y + 34);
    }
  });
}

function drawRightPanel(ctx, state, ui) {
  const x = 1030, y = 72, w = 238;
  // harvest basket
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, x, y, w, 160, 12); ctx.fill();
  ctx.fillStyle = '#2e4a22';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('🧺 Harvest Basket', x + 12, y + 26);
  let hy = y + 50;
  let basketValue = 0;
  let anyHarvest = false;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    if (n <= 0) continue;
    anyHarvest = true;
    basketValue += n * crop.sell;
    ctx.fillStyle = '#2e4a22';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`${crop.name} ×${n}`, x + 12, hy);
    ctx.textAlign = 'right';
    ctx.fillText(`${n * crop.sell}c`, x + w - 12, hy);
    ctx.textAlign = 'left';
    hy += 22;
  }
  if (!anyHarvest) {
    ctx.fillStyle = '#6b7c5e';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Empty — harvest ripe crops!', x + 12, hy);
    hy += 22;
  }
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`Value: ${basketValue}c`, x + 12, y + 132);
  ui.sellButton = { x: x + 130, y: y + 110, w: 96, h: 30 };
  ctx.fillStyle = anyHarvest ? '#2e7d32' : '#9e9e9e';
  rr(ctx, ui.sellButton.x, ui.sellButton.y, ui.sellButton.w, ui.sellButton.h, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sell All', ui.sellButton.x + 48, ui.sellButton.y + 20);
  ctx.textAlign = 'left';

  // shop
  const sy = y + 168;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, x, sy, w, 170, 12); ctx.fill();
  ctx.fillStyle = '#2e4a22';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('🛒 Seed Shop', x + 12, sy + 26);
  ui.shopButtons = [];
  CROPS.forEach((crop, i) => {
    const by = sy + 38 + i * 26;
    const afford = state.coins >= crop.price;
    ctx.fillStyle = '#2e4a22';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${crop.name} seed`, x + 12, by + 13);
    const btn = { x: x + w - 62, y: by - 4, w: 50, h: 22, crop: crop.id };
    ui.shopButtons.push(btn);
    ctx.fillStyle = afford ? '#e07b39' : '#bdbdbd';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 6); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.price}c`, btn.x + 25, btn.y + 15);
    ctx.textAlign = 'left';
  });

  // upgrades
  const uy = sy + 178;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, x, uy, w, 140, 12); ctx.fill();
  ctx.fillStyle = '#2e4a22';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('⬆️ Upgrades', x + 12, uy + 26);
  ui.upgradeButtons = [];
  UPGRADES.forEach((up, i) => {
    const by = uy + 38 + i * 26;
    const owned = !!state.upgrades[up.id];
    const afford = state.coins >= up.price;
    ctx.fillStyle = owned ? '#2e7d32' : '#2e4a22';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${owned ? '✓ ' : ''}${up.name}`, x + 12, by + 13);
    const btn = { x: x + w - 62, y: by - 4, w: 50, h: 22, up: up.id };
    ui.upgradeButtons.push(btn);
    ctx.fillStyle = owned ? '#c8e6c9' : afford ? '#7b1fa2' : '#bdbdbd';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 6); ctx.fill();
    ctx.fillStyle = owned ? '#2e7d32' : '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(owned ? 'OWNED' : `${up.price}c`, btn.x + 25, btn.y + 15);
    ctx.textAlign = 'left';
  });

  // quest
  const q = currentQuest(state);
  const qy = uy + 148;
  ctx.fillStyle = 'rgba(46,74,34,0.92)';
  rr(ctx, x, qy, w, 60, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  if (q) {
    let size = 14;
    let label = `🎯 Quest: ${q.text}`;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    while (size > 11 && ctx.measureText(label).width > w - 24) {
      size -= 1;
      ctx.font = `bold ${size}px system-ui, sans-serif`;
    }
    ctx.fillText(label, x + 12, qy + 22);
    const prog = questProgressOf(state, q);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    rr(ctx, x + 12, qy + 30, w - 24, 10, 5); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    rr(ctx, x + 12, qy + 30, (w - 24) * (prog / q.target), 10, 5); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${prog}/${q.target}  ·  reward ${q.reward}c`, x + 12, qy + 54);
  } else {
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('🎉 All quests complete!', x + 12, qy + 26);
    ctx.fillStyle = '#fff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('You are a master gardener.', x + 12, qy + 48);
  }
}

function drawBottomBar(ctx, state, ui, t) {
  const y = 656;
  ctx.fillStyle = 'rgba(38,66,32,0.92)';
  ctx.fillRect(0, y, CANVAS_W, CANVAS_H - y);
  ctx.fillStyle = '#e8f5e9';
  ctx.font = '13px system-ui, sans-serif';
  state.log.forEach((msg, i) => {
    ctx.fillStyle = i === 0 ? '#fff' : 'rgba(232,245,233,0.65)';
    ctx.fillText(`• ${msg}`, 16, y + 20 + i * 15);
  });
  // End Day button
  ui.endDayButton = { x: 1050, y: y + 10, w: 120, h: 44 };
  const pulse = 1 + Math.sin(t / 300) * 0.03;
  ctx.save();
  ctx.translate(ui.endDayButton.x + 60, ui.endDayButton.y + 22);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd23f';
  rr(ctx, -60, -22, 120, 44, 10); ctx.fill();
  ctx.fillStyle = '#5a3d00';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day', 0, 6);
  ctx.restore();
  ctx.textAlign = 'left';
  // pause + mute + help
  ui.pauseButton = { x: 900, y: y + 10, w: 66, h: 44 };
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, ui.pauseButton.x, ui.pauseButton.y, 66, 44, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.paused ? '▶ Play' : '⏸ Pause', ui.pauseButton.x + 33, ui.pauseButton.y + 27);
  ctx.textAlign = 'left';
  ui.muteButton = { x: 976, y: y + 10, w: 64, h: 44 };
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, ui.muteButton.x, ui.muteButton.y, 64, 44, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ui.muted ? '🔇 Mute' : '🔊 Sound', ui.muteButton.x + 32, ui.muteButton.y + 27);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(232,245,233,0.8)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Keys: 1-5 seeds · Q/W/E/R tools · F fertilizer · Space end day · P pause', 470, y + 50);
}

function drawFloaters(ctx, state) {
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawPlotTooltip(ctx, state, ui) {
  const plot = state.plots[ui.hoverPlot];
  if (!plot) return;
  const r = plotRect(ui.hoverPlot);
  let lines = [];
  if (plot.crop) {
    const crop = cropById(plot.crop);
    const stage = stageOf(plot);
    lines = [
      `${crop.name} — ${STAGE_NAMES[stage]}`,
      plot.weed ? '⚠ Choked by weeds!' : plot.pest ? '⚠ Aphids nibbling!' : plot.water > 0 ? '💧 Watered' : '💧 Thirsty — water it!',
      `Sells ${crop.sell}c × ${crop.yield} when ripe`,
    ];
  } else if (plot.weed) {
    lines = ['Weedy bed', 'Use the Hoe (E) to clear it'];
  } else {
    lines = ['Empty bed', 'Select a seed, then click to plant'];
  }
  const w = 210, h = 22 + lines.length * 18;
  let x = Math.min(r.x + 10, CANVAS_W - w - 8);
  let y = Math.min(r.y + r.h + 6, CANVAS_H - h - 8);
  ctx.fillStyle = 'rgba(20,30,16,0.92)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '13px system-ui, sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, x + 10, y + 20 + i * 18));
}
