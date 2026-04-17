import type { Cell, Biome, TerrainType } from './types';

function noise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.3) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const corners = (noise(x-1,y-1,seed)+noise(x+1,y-1,seed)+noise(x-1,y+1,seed)+noise(x+1,y+1,seed)) / 16;
  const sides   = (noise(x-1,y,seed)+noise(x+1,y,seed)+noise(x,y-1,seed)+noise(x,y+1,seed)) / 8;
  return corners + sides + noise(x, y, seed) / 4;
}

function interpolatedNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const v1 = smoothNoise(ix,   iy,   seed);
  const v2 = smoothNoise(ix+1, iy,   seed);
  const v3 = smoothNoise(ix,   iy+1, seed);
  const v4 = smoothNoise(ix+1, iy+1, seed);
  return (v1*(1-fx) + v2*fx) * (1-fy) + (v3*(1-fx) + v4*fx) * fy;
}

function makeNoiseMap(w: number, h: number, seed: number, scale = 8): number[][] {
  const map: number[][] = [];
  for (let y = 0; y < h; y++) {
    map[y] = [];
    for (let x = 0; x < w; x++) {
      let val = 0;
      val += interpolatedNoise(x/scale,       y/scale,       seed)       * 0.5;
      val += interpolatedNoise(x/(scale/2),   y/(scale/2),   seed+100)   * 0.3;
      val += interpolatedNoise(x/(scale/4),   y/(scale/4),   seed+200)   * 0.2;
      map[y][x] = val;
    }
  }
  return map;
}

function getBiome(height: number, moisture: number, temperature: number, terrain: TerrainType): Biome {
  let waterLevel   = 0.25;
  let mountainLevel = 0.75;
  let tempOffset   = 0;
  let moistOffset  = 0;

  switch (terrain) {
    case 'archipelago':  waterLevel = 0.48;  mountainLevel = 0.84; break;
    case 'continental':  waterLevel = 0.09;  mountainLevel = 0.82; break;
    case 'desert':       tempOffset = 0.55;  moistOffset = -0.45; waterLevel = 0.09; break;
    case 'frozen':       tempOffset = -0.55; moistOffset = -0.15; break;
    case 'highland':     mountainLevel = 0.48; waterLevel = 0.18; break;
    case 'lush':         moistOffset = 0.50; waterLevel = 0.17; mountainLevel = 0.88; break;
    default:             break;
  }

  const t = Math.min(1, Math.max(0, temperature + tempOffset));
  const m = Math.min(1, Math.max(0, moisture + moistOffset));

  if (height < waterLevel)    return 'water';
  if (height > mountainLevel) return 'mountains';

  // Volcanic areas (very high altitude + hot)
  if (terrain === 'highland' && height > 0.85) return 'volcanic';
  if (terrain === 'desert'   && height > 0.82) return 'volcanic';

  // Swamp: wet + warm but not too hot
  if (m > 0.72 && t > 0.35 && t < 0.75 && height < 0.55) return 'swamp';

  if (t < 0.28) return 'tundra';
  if (t > 0.72 && m < 0.32) return 'desert';
  if (m > 0.58) return 'forest';
  return 'plains';
}

export function generateMap(
  seed: number = Math.random(),
  width = 32,
  height = 22,
  terrainType: TerrainType = 'standard',
): Cell[][] {
  const scale = Math.max(6, Math.round(width / 5));
  const heightMap  = makeNoiseMap(width, height, seed,        scale);
  const moistureMap= makeNoiseMap(width, height, seed + 500,  scale);
  const tempMap    = makeNoiseMap(width, height, seed + 1000,  scale);

  const cells: Cell[][] = [];
  for (let y = 0; y < height; y++) {
    cells[y] = [];
    for (let x = 0; x < width; x++) {
      const biome = getBiome(heightMap[y][x], moistureMap[y][x], tempMap[y][x], terrainType);

      const baseFood      = biome === 'plains' ? 4 : biome === 'forest' ? 3 : biome === 'swamp' ? 3 : biome === 'water' ? 3 : 1;
      const baseGold      = biome === 'desert' ? 5 : biome === 'mountains' ? 4 : biome === 'volcanic' ? 6 : 2;
      const baseMaterials = biome === 'mountains' ? 6 : biome === 'forest' ? 4 : biome === 'volcanic' ? 8 : biome === 'swamp' ? 3 : 1;

      cells[y][x] = {
        x, y, biome,
        kingdomId: null,
        structure: null,
        resources: {
          food:      baseFood      + Math.floor(Math.random() * 3),
          gold:      baseGold      + Math.floor(Math.random() * 3),
          materials: baseMaterials + Math.floor(Math.random() * 3),
        },
        isCapital:   false,
        hasCreature: false,
        isRuins:     false,
      };
    }
  }
  return cells;
}

export function findStartPositions(cells: Cell[][], count: number): { x: number; y: number }[] {
  const h = cells.length;
  const w = cells[0]?.length ?? 0;
  const landCells: { x: number; y: number }[] = [];

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (cells[y][x].biome !== 'water') landCells.push({ x, y });
    }
  }

  const positions: { x: number; y: number }[] = [];
  const minDist = Math.floor(Math.min(w, h) / (count + 1));
  const shuffled = landCells.sort(() => Math.random() - 0.5);

  for (const candidate of shuffled) {
    if (positions.length >= count) break;
    const tooClose = positions.some(p => {
      const dx = p.x - candidate.x, dy = p.y - candidate.y;
      return Math.sqrt(dx*dx + dy*dy) < minDist;
    });
    if (!tooClose) positions.push(candidate);
  }

  while (positions.length < count && shuffled.length > 0) {
    const candidate = shuffled[positions.length % shuffled.length];
    if (!positions.some(p => p.x === candidate.x && p.y === candidate.y)) {
      positions.push(candidate);
    } else {
      positions.push(shuffled[Math.floor(Math.random() * shuffled.length)]);
    }
  }

  return positions.slice(0, count);
}
