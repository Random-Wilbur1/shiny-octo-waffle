import { create } from 'zustand';
import type { GameState, WorldConfig, KingdomConfig, GodPower, StructureType } from './types';
import { generateMap, findStartPositions } from './mapGen';
import { tickSimulation, applyGodPower, generatePersonality } from './simulation';
import { DEFAULT_KINGDOMS, MAP_WIDTH, MAP_HEIGHT, TICK_SPEEDS } from './constants';

function createInitialState(config: WorldConfig, seed: number): GameState {
  const mapW = config.mapWidth  || MAP_WIDTH;
  const mapH = config.mapHeight || MAP_HEIGHT;
  const terrain = config.terrainType || 'standard';

  const cells = generateMap(seed, mapW, mapH, terrain);
  const positions = findStartPositions(cells, config.kingdoms.length);

  const kingdoms = config.kingdoms.map((kc, i) => {
    const pos = positions[i] ?? { x: Math.floor(Math.random() * mapW), y: Math.floor(Math.random() * mapH) };
    cells[pos.y][pos.x].kingdomId = `k-${i}`;
    cells[pos.y][pos.x].isCapital = true;

    const startingCells = [{ x: pos.x, y: pos.y }];
    const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
    for (const [dx, dy] of dirs) {
      const nx = pos.x + dx, ny = pos.y + dy;
      if (nx >= 0 && nx < mapW && ny >= 0 && ny < mapH
        && !cells[ny][nx].kingdomId
        && cells[ny][nx].biome !== 'water'
        && cells[ny][nx].biome !== 'mountains') {
        cells[ny][nx].kingdomId = `k-${i}`;
        startingCells.push({ x: nx, y: ny });
      }
    }

    return {
      id: `k-${i}`,
      name:    kc.name,
      color:   kc.color,
      symbol:  kc.symbol,
      trait:   kc.trait,
      personality: { ...generatePersonality(kc.trait), ...(kc.personalityOverride ?? {}) },
      memory:  { attackedBy: [], helpedBy: [], betrayedBy: [], tributePaidTo: [] },
      stats: {
        population: 1000 + Math.floor(Math.random() * 500),
        military:   20   + Math.floor(Math.random() * 20),
        economy:    25   + Math.floor(Math.random() * 20),
        happiness:  55   + Math.floor(Math.random() * 20),
        technology:  5   + Math.floor(Math.random() * 10),
        culture:     0,
      },
      resources: {
        food:      80 + Math.floor(Math.random() * 40),
        gold:      40 + Math.floor(Math.random() * 30),
        materials: 30 + Math.floor(Math.random() * 30),
      },
      territory: startingCells,
      capitalX: pos.x, capitalY: pos.y,
      relations: [],
      isAlive: true, turnsAlive: 0,
      structures: { farm: 1, barracks: 0, wall: 0, fortress: 0, town: 0, mine: 0, library: 0, market: 0, harbor: 0, temple: 0, watchtower: 0, palace: 0, workshop: 0 },
      pendingActions: [],
      prophecyBonus: null,
      divineShield: 0,
    };
  });

  kingdoms.forEach((k, i) => {
    kingdoms.forEach((other, j) => {
      if (i !== j) k.relations.push({ kingdomId: other.id, status: 'neutral', trustLevel: 50, pact: 'none', pactTurnsLeft: 0, tributeGold: 0, atWarSince: 0 });
    });
  });

  return {
    config,
    turn: 0, cells, kingdoms,
    events: [{
      id: 'evt-start', turn: 0, type: 'general',
      message: `The world of ${config.worldName} has awakened. ${kingdoms.length} kingdoms stir, each with their own ambitions...`,
      kingdomIds: [], timestamp: new Date(),
    }],
    running: false, speed: 2,
    selectedKingdomId: null, selectedCell: null, activePower: null, placeStructure: null, mapSeed: seed,
  };
}

interface GameStore extends GameState {
  phase: 'setup' | 'playing';
  setupConfig: WorldConfig;
  setSetupConfig: (config: Partial<WorldConfig>) => void;
  startGame: () => void;
  tick: () => void;
  setRunning: (running: boolean) => void;
  setSpeed: (speed: number) => void;
  selectKingdom: (id: string | null) => void;
  selectCell: (x: number, y: number) => void;
  setActivePower: (power: GodPower | null) => void;
  usePower: (x: number, y: number, targetKingdomId?: string) => void;
  setPlaceStructure: (structure: StructureType | null) => void;
  useStructurePlacement: (x: number, y: number) => void;
  resetGame: () => void;
}

const defaultSetupConfig: WorldConfig = {
  worldName: 'Aethermoor',
  mapWidth: MAP_WIDTH, mapHeight: MAP_HEIGHT,
  terrainType: 'standard',
  kingdoms: DEFAULT_KINGDOMS.map(k => ({ ...k, startX: 0, startY: 0 })),
};

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'setup', setupConfig: defaultSetupConfig, config: defaultSetupConfig,
  turn: 0, cells: [], kingdoms: [], events: [], running: false, speed: 2,
  selectedKingdomId: null, selectedCell: null, activePower: null, placeStructure: null, mapSeed: 0,

  setSetupConfig: (config) => set(state => ({ setupConfig: { ...state.setupConfig, ...config } })),

  startGame: () => {
    const seed = Math.random() * 99999;
    const initialState = createInitialState(get().setupConfig, seed);
    set({ ...initialState, phase: 'playing', placeStructure: null });
  },

  tick: () => {
    const state = get();
    const updates = tickSimulation(state);
    set(updates as Partial<GameStore>);
  },

  setRunning: (running) => set({ running }),
  setSpeed: (speed) => set({ speed }),
  selectKingdom: (id) => set({ selectedKingdomId: id }),
  selectCell: (x, y) => set({ selectedCell: { x, y } }),
  setActivePower: (power) => set({ activePower: power, placeStructure: null }),
  setPlaceStructure: (structure) => set({ placeStructure: structure, activePower: null }),

  usePower: (x, y, targetKingdomId) => {
    const { activePower } = get();
    if (!activePower) return;
    const updates = applyGodPower(get(), activePower, x, y, targetKingdomId);
    set({ ...(updates as Partial<GameStore>), activePower: null });
  },

  useStructurePlacement: (x, y) => {
    const { placeStructure, cells, kingdoms, turn } = get();
    if (!placeStructure) return;

    const cell = cells[y]?.[x];
    if (!cell) return;
    if (cell.biome === 'water' && placeStructure !== 'harbor') return;
    if (cell.isCapital) return;

    const newCells = cells.map((row, ry) =>
      row.map((c, cx) => (ry === y && cx === x) ? { ...c, structure: placeStructure } : c)
    );

    const kingdom = cell.kingdomId ? kingdoms.find(k => k.id === cell.kingdomId) : null;
    const newKingdoms = kingdoms.map(k => {
      if (k.id !== kingdom?.id) return k;
      return { ...k, structures: { ...k.structures, [placeStructure]: (k.structures[placeStructure] ?? 0) + 1 } };
    });

    const STRUCTURE_ICONS: Record<string, string> = {
      farm: '🌾', barracks: '⚔', wall: '🧱', fortress: '🏯', town: '🏘', mine: '⛏',
      library: '📚', market: '🏪', harbor: '⚓', temple: '🛕', watchtower: '🗼', palace: '🏛', workshop: '🔨',
    };
    const icon = STRUCTURE_ICONS[placeStructure] ?? placeStructure;
    const location = kingdom ? `in ${kingdom.name}'s territory` : `at (${x},${y})`;
    const newEvent = {
      id: `evt-build-${Date.now()}`,
      turn,
      type: 'god' as const,
      message: `The gods place a ${placeStructure} ${icon} ${location} by divine will!`,
      kingdomIds: kingdom ? [kingdom.id] : [],
      timestamp: new Date(),
    };

    set({
      cells: newCells,
      kingdoms: newKingdoms,
      events: [newEvent, ...get().events].slice(0, 200),
    });
  },

  resetGame: () => set({ phase: 'setup', running: false, activePower: null, placeStructure: null }),
}));

export { TICK_SPEEDS };
