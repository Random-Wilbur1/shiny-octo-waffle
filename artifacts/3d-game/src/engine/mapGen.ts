import type { Cell, Biome } from './types';
import { MAP_WIDTH, MAP_HEIGHT } from './constants';

function noise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.3) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const corners = (noise(x - 1, y - 1, seed) + noise(x + 1, y - 1, seed) + noise(x - 1, y + 1, seed) + noise(x + 1, y + 1, seed)) / 16;
  const sides = (noise(x - 1, y, seed) + noise(x + 1, y, seed) + noise(x, y - 1, seed) + noise(x, y + 1, seed)) / 8;
  const center = noise(x, y, seed) / 4;
  return corners + sides + center;
}

function interpolatedNoise(x: number, y: number, seed: number): number {
  const intX = Math.floor(x);
  const intY = Math.floor(y);
  const fracX = x - intX;
  const fracY = y - intY;
  const v1 = smoothNoise(intX, intY, seed);
  const v2 = smoothNoise(intX + 1, intY, seed);
  const v3 = smoothNoise(intX, intY + 1, seed);
  const v4 = smoothNoise(intX + 1, intY + 1, seed);
  const i1 = v1 * (1 - fracX) + v2 * fracX;
  const i2 = v3 * (1 - fracX) + v4 * fracX;
  return i1 * (1 - fracY) + i2 * fracY;
}

function getHeightMap(width: number, height: number, seed: number): number[][] {
  const map: number[][] = [];
  for (let y = 0; y < height; y++) {
    map[y] = [];
    for (let x = 0; x < width; x++) {
      let val = 0;
      val += interpolatedNoise(x / 8, y / 8, seed) * 0.5;
      val += interpolatedNoise(x / 4, y / 4, seed + 100) * 0.3;
      val += interpolatedNoise(x / 2, y / 2, seed + 200) * 0.2;
      map[y][x] = val;
    }
  }
  return map;
}

function getBiome(height: number, moisture: number, temperature: number): Biome {
  if (height < 0.25) return 'water';
  if (height > 0.75) return 'mountains';
  if (temperature < 0.25) return 'tundra';
  if (temperature > 0.75 && moisture < 0.3) return 'desert';
  if (moisture > 0.6) return 'forest';
  return 'plains';
}

export function generateMap(seed: number = Math.random()): Cell[][] {
  const heightMap = getHeightMap(MAP_WIDTH, MAP_HEIGHT, seed);
  const moistureMap = getHeightMap(MAP_WIDTH, MAP_HEIGHT, seed + 500);
  const tempMap = getHeightMap(MAP_WIDTH, MAP_HEIGHT, seed + 1000);

  const cells: Cell[][] = [];

  for (let y = 0; y < MAP_HEIGHT; y++) {
    cells[y] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
      const biome = getBiome(heightMap[y][x], moistureMap[y][x], tempMap[y][x]);
      const baseFood = biome === 'plains' ? 4 : biome === 'forest' ? 2 : biome === 'water' ? 3 : 1;
      const baseGold = biome === 'desert' ? 5 : biome === 'mountains' ? 4 : 2;
      const baseMaterials = biome === 'mountains' ? 6 : biome === 'forest' ? 4 : 1;

      cells[y][x] = {
        x,
        y,
        biome,
        kingdomId: null,
        structure: null,
        resources: {
          food: baseFood + Math.floor(Math.random() * 3),
          gold: baseGold + Math.floor(Math.random() * 3),
          materials: baseMaterials + Math.floor(Math.random() * 3),
        },
        isCapital: false,
        hasCreature: false,
      };
    }
  }

  return cells;
}

export function findStartPositions(cells: Cell[][], count: number): { x: number; y: number }[] {
  const landCells: { x: number; y: number }[] = [];

  for (let y = 1; y < MAP_HEIGHT - 1; y++) {
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      if (cells[y][x].biome !== 'water') {
        landCells.push({ x, y });
      }
    }
  }

  const positions: { x: number; y: number }[] = [];
  const minDist = Math.floor(Math.min(MAP_WIDTH, MAP_HEIGHT) / (count + 1));

  const shuffled = landCells.sort(() => Math.random() - 0.5);

  for (const candidate of shuffled) {
    if (positions.length >= count) break;
    const tooClose = positions.some(p => {
      const dx = Math.abs(p.x - candidate.x);
      const dy = Math.abs(p.y - candidate.y);
      return Math.sqrt(dx * dx + dy * dy) < minDist;
    });
    if (!tooClose) {
      positions.push(candidate);
    }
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
