// Verdant Vale — game configuration: crops, seasons, weather, tools and quests.
// Every value here is original to this game; tune the economy in one place.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const GRID_X = 232;
export const GRID_Y = 86;
export const PLOT_W = 122;
export const PLOT_H = 128;
export const PLOT_GAP_X = 10;
export const PLOT_GAP_Y = 12;

export const DAY_SECONDS = 60; // real seconds in one garden day
export const DAYS_PER_SEASON = 7;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8a8', soil: '#8a5a33', bonus: 'sunpetal' },
  { name: 'Summer', color: '#f2b705', sky: '#ffe9a8', soil: '#7d4f2c', bonus: 'tomato' },
  { name: 'Autumn', color: '#e07b39', sky: '#f7c98b', soil: '#6e4526', bonus: 'pumpkin' },
  { name: 'Winter', color: '#7fb8d8', sky: '#d8ecf7', soil: '#5d3d24', bonus: 'moonberry' },
];

// id, display name, emoji-free vector art key, seed price, sell price, days to mature,
// favourite season (grows 25% faster), yield (units harvested per plot).
export const CROPS = [
  { id: 'sunpetal', name: 'Sunpetal', price: 4, sell: 12, days: 2, season: 'Spring', yield: 2, leaf: '#3f9e3f', fruit: '#ffd23f', desc: 'Fast & cheerful' },
  { id: 'carrot', name: 'Carrot', price: 6, sell: 16, days: 3, season: 'Spring', yield: 2, leaf: '#2e8b57', fruit: '#ff7f2a', desc: 'Crunchy classic' },
  { id: 'tomato', name: 'Tomato', price: 10, sell: 26, days: 4, season: 'Summer', yield: 3, leaf: '#2f7d32', fruit: '#e63946', desc: 'Summer favourite' },
  { id: 'pumpkin', name: 'Pumpkin', price: 16, sell: 48, days: 6, season: 'Autumn', yield: 2, leaf: '#3d7a2e', fruit: '#ff8c1a', desc: 'Slow but rich' },
  { id: 'moonberry', name: 'Moonberry', price: 22, sell: 70, days: 5, season: 'Winter', yield: 2, leaf: '#5b4a8a', fruit: '#b388ff', desc: 'Rare winter gem' },
];

export const cropById = (id) => CROPS.find((c) => c.id === id);

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀', growth: 1.0, waters: false, weight: 46 },
  { id: 'cloudy', name: 'Cloudy', icon: '☁', growth: 0.9, waters: false, weight: 22 },
  { id: 'rainy', name: 'Rain', icon: '🌧', growth: 1.2, waters: true, weight: 20 },
  { id: 'storm', name: 'Storm', icon: '⛈', growth: 0.8, waters: true, weight: 6 },
  { id: 'breeze', name: 'Breeze', icon: '🍃', growth: 1.05, waters: false, weight: 6 },
];

export const TOOLS = [
  { id: 'trowel', name: 'Trowel', key: 'Q', desc: 'Plant seeds' },
  { id: 'can', name: 'Watering Can', key: 'W', desc: 'Water a plot' },
  { id: 'hoe', name: 'Hoe', key: 'E', desc: 'Clear weeds & pests' },
  { id: 'basket', name: 'Harvest Basket', key: 'R', desc: 'Harvest ripe crops' },
];

export const UPGRADES = [
  { id: 'copper-can', name: 'Copper Can', price: 60, desc: 'Waters a plot + its neighbours' },
  { id: 'sprinkler', name: 'Sprinkler', price: 150, desc: 'Auto-waters every plot each dawn' },
  { id: 'fertilizer', name: 'Fertilizer Bag', price: 45, desc: 'Crops grow 50% faster (click a plot)' },
  { id: 'greenhouse', name: 'Greenhouse', price: 220, desc: 'No season penalty, ever' },
];

export const QUESTS = [
  { id: 'q1', text: 'Harvest 4 crops', target: 4, kind: 'harvest', reward: 30 },
  { id: 'q2', text: 'Earn 150 coins total', target: 150, kind: 'earned', reward: 50 },
  { id: 'q3', text: 'Grow a Pumpkin to ripe', target: 1, kind: 'pumpkin', reward: 80 },
  { id: 'q4', text: 'Harvest 12 crops', target: 12, kind: 'harvest', reward: 120 },
  { id: 'q5', text: 'Earn 400 coins total', target: 400, kind: 'earned', reward: 200 },
];

export const START_COINS = 40;
export const START_SEEDS = { sunpetal: 3, carrot: 2, tomato: 1, pumpkin: 0, moonberry: 0 };
