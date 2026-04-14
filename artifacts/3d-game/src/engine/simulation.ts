import type { GameState, Kingdom, Cell, GameEvent, KingdomTrait, StructureType } from './types';
import { BIOME_RESOURCE_BONUS, BIOME_EXPANSION_COST, MAP_WIDTH, MAP_HEIGHT } from './constants';

let eventIdCounter = 0;

function makeEvent(
  turn: number,
  type: GameEvent['type'],
  message: string,
  kingdomIds: string[] = []
): GameEvent {
  return {
    id: `evt-${++eventIdCounter}-${Date.now()}`,
    turn,
    type,
    message,
    kingdomIds,
    timestamp: new Date(),
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function rng(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function chance(probability: number): boolean {
  return Math.random() < probability;
}

function getAdjacentCells(x: number, y: number, cells: Cell[][]): Cell[] {
  const adjacent: Cell[] = [];
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]];
  for (const [dx, dy] of dirs) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && nx < MAP_WIDTH && ny >= 0 && ny < MAP_HEIGHT) {
      adjacent.push(cells[ny][nx]);
    }
  }
  return adjacent;
}

function getKingdomById(kingdoms: Kingdom[], id: string): Kingdom | undefined {
  return kingdoms.find(k => k.id === id);
}

function getRelation(k: Kingdom, targetId: string): 'ally' | 'neutral' | 'enemy' {
  const rel = k.relations.find(r => r.kingdomId === targetId);
  return rel?.status ?? 'neutral';
}

function setRelation(k: Kingdom, targetId: string, status: 'ally' | 'neutral' | 'enemy', trust?: number): void {
  const existing = k.relations.find(r => r.kingdomId === targetId);
  if (existing) {
    existing.status = status;
    if (trust !== undefined) existing.trustLevel = clamp(trust, 0, 100);
  } else {
    k.relations.push({ kingdomId: targetId, status, trustLevel: trust ?? 50 });
  }
}

function traitModifier(trait: KingdomTrait, aspect: string): number {
  const mods: Record<KingdomTrait, Record<string, number>> = {
    aggressive: { military: 1.4, expansion: 1.2, war: 0.6, peace: 0.2, economy: 0.9 },
    peaceful: { military: 0.7, expansion: 0.9, war: 0.15, peace: 0.6, economy: 1.2, happiness: 1.3 },
    merchant: { economy: 1.5, gold: 1.4, war: 0.3, expansion: 1.0, trade: 1.5 },
    scholarly: { technology: 1.6, economy: 1.1, war: 0.4, happiness: 1.1 },
    expansionist: { expansion: 1.6, military: 1.1, war: 0.5, economy: 1.0 },
    isolationist: { expansion: 0.6, war: 0.25, economy: 1.1, happiness: 1.2, technology: 1.1 },
  };
  return mods[trait]?.[aspect] ?? 1.0;
}

export function tickSimulation(state: GameState): Partial<GameState> {
  const cells: Cell[][] = state.cells.map(row => row.map(cell => ({ ...cell, resources: { ...cell.resources } })));
  const kingdoms: Kingdom[] = state.kingdoms.map(k => ({
    ...k,
    stats: { ...k.stats },
    resources: { ...k.resources },
    territory: [...k.territory],
    relations: k.relations.map(r => ({ ...r })),
    structures: { ...k.structures },
  }));

  const newEvents: GameEvent[] = [];
  const turn = state.turn + 1;

  const alive = kingdoms.filter(k => k.isAlive);

  for (const k of alive) {
    k.turnsAlive++;
    gatherResources(k, cells);
    growPopulation(k);
  }

  for (const k of alive) {
    buildStructures(k, cells, newEvents, turn);
    expandTerritory(k, cells, alive, newEvents, turn);
  }

  for (const k of alive) {
    conductDiplomacy(k, alive, newEvents, turn);
  }

  for (const k of alive) {
    conductWarfare(k, alive, cells, newEvents, turn);
  }

  for (const k of alive) {
    checkKingdomHealth(k, cells, alive, newEvents, turn);
  }

  if (chance(0.08)) {
    triggerRandomEvent(alive, cells, newEvents, turn);
  }

  for (const k of alive) {
    k.stats.population = clamp(k.stats.population, 0, 100000);
    k.stats.military = clamp(k.stats.military, 0, 100);
    k.stats.economy = clamp(k.stats.economy, 0, 100);
    k.stats.happiness = clamp(k.stats.happiness, 0, 100);
    k.stats.technology = clamp(k.stats.technology, 0, 100);
  }

  const allEvents = [...newEvents, ...state.events].slice(0, 150);

  return {
    turn,
    cells,
    kingdoms,
    events: allEvents,
  };
}

function gatherResources(k: Kingdom, cells: Cell[][]): void {
  let food = 0, gold = 0, materials = 0;

  for (const { x, y } of k.territory) {
    const cell = cells[y][x];
    const bonus = BIOME_RESOURCE_BONUS[cell.biome];
    food += bonus.food;
    gold += bonus.gold;
    materials += bonus.materials;

    if (cell.structure === 'farm') food += 3;
    if (cell.structure === 'mine') { gold += 2; materials += 3; }
    if (cell.structure === 'market') gold += 4;
  }

  const econMod = traitModifier(k.trait, 'economy');
  food *= 1 + (k.structures.farm || 0) * 0.05;
  gold *= econMod;
  materials *= 1 + (k.structures.mine || 0) * 0.05;

  k.resources.food = Math.max(0, k.resources.food + food - Math.floor(k.stats.population / 1000));
  k.resources.gold += Math.floor(gold);
  k.resources.materials += Math.floor(materials);

  k.stats.economy = clamp(k.stats.economy + (gold > 20 ? 0.3 : -0.1) * econMod, 0, 100);
}

function growPopulation(k: Kingdom): void {
  const foodSufficiency = Math.min(1, k.resources.food / (k.stats.population / 100 + 50));
  const growthRate = foodSufficiency * 0.02 * (k.stats.happiness / 100) * (1 + k.stats.technology / 500);
  k.stats.population = Math.floor(k.stats.population * (1 + growthRate));
  k.stats.population = Math.max(100, k.stats.population);

  if (k.resources.food < 50) {
    k.stats.happiness = clamp(k.stats.happiness - 2, 0, 100);
  } else {
    k.stats.happiness = clamp(k.stats.happiness + 0.5, 0, 100);
  }

  const techMod = traitModifier(k.trait, 'technology');
  k.stats.technology = clamp(k.stats.technology + 0.05 * techMod * (1 + (k.structures.library || 0) * 0.5), 0, 100);

  const milMod = traitModifier(k.trait, 'military');
  if (k.structures.barracks > 0 && k.resources.gold > 20) {
    k.stats.military = clamp(k.stats.military + 0.3 * milMod * k.structures.barracks, 0, 100);
    k.resources.gold -= 5;
  }
}

function buildStructures(k: Kingdom, cells: Cell[][], events: GameEvent[], turn: number): void {
  if (k.resources.materials < 15 || k.resources.gold < 10) return;

  const totalStructures = Object.values(k.structures).reduce((a, b) => a + b, 0);
  if (totalStructures >= k.territory.length * 0.4) return;

  const structurePriority: StructureType[] = [];

  if (k.trait === 'aggressive' || k.trait === 'expansionist') {
    structurePriority.push('barracks', 'farm', 'wall', 'mine');
  } else if (k.trait === 'merchant') {
    structurePriority.push('market', 'farm', 'mine', 'town');
  } else if (k.trait === 'scholarly') {
    structurePriority.push('library', 'farm', 'town', 'mine');
  } else if (k.trait === 'peaceful') {
    structurePriority.push('farm', 'town', 'library', 'market');
  } else {
    structurePriority.push('farm', 'mine', 'town', 'barracks');
  }

  if (k.resources.food < 100) structurePriority.unshift('farm');

  const toBuild = structurePriority[0];

  const buildableCell = k.territory.find(({ x, y }) => !cells[y][x].structure && cells[y][x].biome !== 'water');
  if (!buildableCell) return;

  const buildCosts: Record<StructureType, { gold: number; materials: number }> = {
    farm: { gold: 5, materials: 10 },
    barracks: { gold: 15, materials: 20 },
    wall: { gold: 10, materials: 25 },
    town: { gold: 20, materials: 30 },
    mine: { gold: 15, materials: 15 },
    library: { gold: 25, materials: 20 },
    market: { gold: 20, materials: 15 },
  };

  const cost = buildCosts[toBuild];
  if (k.resources.gold >= cost.gold && k.resources.materials >= cost.materials) {
    if (chance(0.3)) {
      cells[buildableCell.y][buildableCell.x].structure = toBuild;
      k.structures[toBuild] = (k.structures[toBuild] || 0) + 1;
      k.resources.gold -= cost.gold;
      k.resources.materials -= cost.materials;

      if (chance(0.2)) {
        events.push(makeEvent(turn, 'general', `${k.name} constructed a ${toBuild}.`, [k.id]));
      }
    }
  }
}

function expandTerritory(k: Kingdom, cells: Cell[][], all: Kingdom[], events: GameEvent[], turn: number): void {
  const expansionMod = traitModifier(k.trait, 'expansion');
  if (!chance(0.4 * expansionMod)) return;
  if (k.resources.gold < 5 || k.resources.materials < 5) return;

  const border: Cell[] = [];
  for (const { x, y } of k.territory) {
    for (const adj of getAdjacentCells(x, y, cells)) {
      if (adj.kingdomId === null && adj.biome !== 'water') {
        border.push(adj);
      }
    }
  }

  if (border.length === 0) return;

  const target = border[Math.floor(Math.random() * border.length)];
  const cost = BIOME_EXPANSION_COST[target.biome];

  if (k.resources.gold >= cost || k.resources.materials >= cost) {
    cells[target.y][target.x].kingdomId = k.id;
    k.territory.push({ x: target.x, y: target.y });
    k.resources.gold -= Math.floor(cost / 2);
    k.resources.materials -= Math.floor(cost / 2);

    if (chance(0.15)) {
      events.push(makeEvent(turn, 'general', `${k.name} expanded into the ${target.biome} at (${target.x},${target.y}).`, [k.id]));
    }
  }
}

function conductDiplomacy(k: Kingdom, all: Kingdom[], events: GameEvent[], turn: number): void {
  if (k.trait === 'isolationist') return;
  if (!chance(0.15)) return;

  const others = all.filter(o => o.id !== k.id);
  if (others.length === 0) return;

  const target = others[Math.floor(Math.random() * others.length)];
  const rel = getRelation(k, target.id);

  if (rel === 'neutral' && !chance(0.3)) return;
  if (rel === 'enemy' && !chance(0.2)) return;
  if (rel === 'ally' && !chance(0.1)) return;

  const allyChance = traitModifier(k.trait, 'peace') + 0.1;
  const warChance = traitModifier(k.trait, 'war');

  if (rel === 'neutral' && chance(allyChance * 0.5)) {
    setRelation(k, target.id, 'ally', 70);
    setRelation(target, k.id, 'ally', 70);
    events.push(makeEvent(turn, 'alliance', `${k.name} and ${target.name} have formed an alliance!`, [k.id, target.id]));
  } else if (rel === 'ally' && chance(0.05)) {
    const trustLevel = k.relations.find(r => r.kingdomId === target.id)?.trustLevel ?? 50;
    if (trustLevel < 30) {
      setRelation(k, target.id, 'enemy', 10);
      setRelation(target, k.id, 'enemy', 10);
      events.push(makeEvent(turn, 'betrayal', `${k.name} has betrayed their alliance with ${target.name}!`, [k.id, target.id]));
    }
  }

  k.relations.forEach(r => {
    if (r.status === 'ally') r.trustLevel = clamp(r.trustLevel - rng(0, 2) + rng(0, 3), 0, 100);
  });
}

function conductWarfare(k: Kingdom, all: Kingdom[], cells: Cell[][], events: GameEvent[], turn: number): void {
  const warChance = traitModifier(k.trait, 'war');
  if (!chance(0.12 * warChance)) return;

  const enemies = all.filter(o => o.id !== k.id && getRelation(k, o.id) !== 'ally');
  if (enemies.length === 0) return;

  const current_enemies = enemies.filter(o => getRelation(k, o.id) === 'enemy');
  const potentialTarget = current_enemies.length > 0
    ? current_enemies[Math.floor(Math.random() * current_enemies.length)]
    : enemies[Math.floor(Math.random() * enemies.length)];

  const rel = getRelation(k, potentialTarget.id);

  if (rel === 'neutral' || rel === 'ally') {
    if (!chance(warChance * 0.3)) return;
    setRelation(k, potentialTarget.id, 'enemy', 5);
    setRelation(potentialTarget, k.id, 'enemy', 5);
    events.push(makeEvent(turn, 'war', `The Kingdom of ${k.name} declared war on ${potentialTarget.name}!`, [k.id, potentialTarget.id]));
    return;
  }

  const attStrength = k.stats.military * (k.stats.population / 5000) + rng(0, 20);
  const defStrength = potentialTarget.stats.military * (potentialTarget.stats.population / 5000) + rng(0, 20);

  if (attStrength > defStrength * 1.2) {
    const borderCells = potentialTarget.territory.filter(({ x, y }) =>
      getAdjacentCells(x, y, cells).some(adj => adj.kingdomId === k.id)
    );

    if (borderCells.length > 0) {
      const toConquer = borderCells.slice(0, Math.max(1, Math.floor(borderCells.length * 0.3)));
      for (const { x, y } of toConquer) {
        cells[y][x].kingdomId = k.id;
        k.territory.push({ x, y });
        potentialTarget.territory = potentialTarget.territory.filter(t => !(t.x === x && t.y === y));

        if (cells[y][x].structure && cells[y][x].structure !== 'wall') {
          const structType = cells[y][x].structure as StructureType;
          k.structures[structType] = (k.structures[structType] || 0) + 1;
          potentialTarget.structures[structType] = Math.max(0, (potentialTarget.structures[structType] || 0) - 1);
        }
      }

      k.stats.military = clamp(k.stats.military - rng(2, 8), 0, 100);
      potentialTarget.stats.military = clamp(potentialTarget.stats.military - rng(5, 15), 0, 100);
      potentialTarget.stats.happiness = clamp(potentialTarget.stats.happiness - rng(5, 10), 0, 100);

      events.push(makeEvent(turn, 'war', `${k.name} has captured ${toConquer.length} territories from ${potentialTarget.name}!`, [k.id, potentialTarget.id]));

      if (potentialTarget.territory.length === 0) {
        potentialTarget.isAlive = false;
        events.push(makeEvent(turn, 'war', `${potentialTarget.name} has been conquered by ${k.name}! The kingdom falls!`, [k.id, potentialTarget.id]));

        k.relations = k.relations.filter(r => r.kingdomId !== potentialTarget.id);
        all.forEach(other => {
          if (other.id !== potentialTarget.id) {
            other.relations = other.relations.filter(r => r.kingdomId !== potentialTarget.id);
          }
        });
      }
    } else {
      k.stats.military = clamp(k.stats.military - rng(1, 5), 0, 100);
      potentialTarget.stats.military = clamp(potentialTarget.stats.military - rng(1, 5), 0, 100);
      events.push(makeEvent(turn, 'war', `${k.name} and ${potentialTarget.name} clashed in battle with heavy losses.`, [k.id, potentialTarget.id]));
    }
  } else {
    k.stats.military = clamp(k.stats.military - rng(3, 10), 0, 100);
    k.stats.happiness = clamp(k.stats.happiness - rng(2, 5), 0, 100);
    events.push(makeEvent(turn, 'war', `${k.name}'s attack on ${potentialTarget.name} was repelled!`, [k.id, potentialTarget.id]));
  }

  if (k.stats.military < 10 || potentialTarget.stats.military < 10) {
    if (chance(0.4)) {
      setRelation(k, potentialTarget.id, 'neutral', 30);
      setRelation(potentialTarget, k.id, 'neutral', 30);
      events.push(makeEvent(turn, 'peace', `${k.name} and ${potentialTarget.name} have agreed to a peace treaty.`, [k.id, potentialTarget.id]));
    }
  }
}

function checkKingdomHealth(k: Kingdom, cells: Cell[][], all: Kingdom[], events: GameEvent[], turn: number): void {
  if (k.resources.food < 10) {
    k.stats.happiness = clamp(k.stats.happiness - 5, 0, 100);
    k.stats.population = Math.floor(k.stats.population * 0.97);
  }

  if (k.stats.happiness < 20 && chance(0.1)) {
    events.push(makeEvent(turn, 'general', `A rebellion erupts in ${k.name} as the people grow restless!`, [k.id]));
    k.stats.military = clamp(k.stats.military - rng(5, 15), 0, 100);
    k.stats.population = Math.floor(k.stats.population * 0.95);

    if (k.territory.length > 3) {
      const lost = k.territory.splice(Math.floor(Math.random() * k.territory.length), 1)[0];
      cells[lost.y][lost.x].kingdomId = null;
    }
  }

  if (k.stats.technology > 50 && chance(0.05)) {
    const discoveries = [
      'improved farming techniques',
      'advanced metallurgy',
      'architectural mastery',
      'military tactics',
      'medical knowledge',
    ];
    const disc = discoveries[Math.floor(Math.random() * discoveries.length)];
    events.push(makeEvent(turn, 'discovery', `${k.name} has discovered ${disc}, advancing their civilization!`, [k.id]));
    k.stats.economy = clamp(k.stats.economy + 5, 0, 100);
    k.stats.happiness = clamp(k.stats.happiness + 3, 0, 100);
  }
}

function triggerRandomEvent(kingdoms: Kingdom[], cells: Cell[][], events: GameEvent[], turn: number): void {
  if (kingdoms.length === 0) return;

  const eventPool = [
    () => {
      const k = kingdoms[Math.floor(Math.random() * kingdoms.length)];
      const x = rng(0, MAP_WIDTH - 1);
      const y = rng(0, MAP_HEIGHT - 1);
      const affected = getAdjacentCells(x, y, cells).filter(c => c.kingdomId);
      if (affected.length > 0) {
        affected.forEach(c => {
          c.structure = null;
          c.resources.food = Math.max(0, c.resources.food - 3);
        });
        const affectedKingdoms = [...new Set(affected.map(c => c.kingdomId).filter(Boolean))] as string[];
        events.push(makeEvent(turn, 'disaster', `A wildfire has destroyed farmland near (${x},${y})!`, affectedKingdoms));
        affectedKingdoms.forEach(id => {
          const kingdom = kingdoms.find(k => k.id === id);
          if (kingdom) kingdom.stats.happiness = clamp(kingdom.stats.happiness - 5, 0, 100);
        });
      }
    },
    () => {
      const k = kingdoms[Math.floor(Math.random() * kingdoms.length)];
      k.stats.population = Math.floor(k.stats.population * (0.85 + Math.random() * 0.1));
      events.push(makeEvent(turn, 'disaster', `A plague sweeps through ${k.name}, devastating the population!`, [k.id]));
      k.stats.happiness = clamp(k.stats.happiness - 15, 0, 100);
      k.stats.economy = clamp(k.stats.economy - 10, 0, 100);
    },
    () => {
      const x = rng(1, MAP_WIDTH - 2);
      const y = rng(1, MAP_HEIGHT - 2);
      cells[y][x].resources.gold += rng(10, 30);
      cells[y][x].resources.materials += rng(5, 20);
      if (cells[y][x].kingdomId) {
        const kingdom = kingdoms.find(k => k.id === cells[y][x].kingdomId);
        if (kingdom) {
          kingdom.resources.gold += 20;
          events.push(makeEvent(turn, 'discovery', `A rich vein of gold was discovered in ${kingdom.name}'s territory!`, [kingdom.id]));
          kingdom.stats.happiness = clamp(kingdom.stats.happiness + 5, 0, 100);
        }
      } else {
        events.push(makeEvent(turn, 'discovery', `A deposit of precious metals has been found at (${x},${y}).`, []));
      }
    },
    () => {
      const k = kingdoms[Math.floor(Math.random() * kingdoms.length)];
      const bonus = rng(10, 30);
      k.resources.food += bonus;
      k.stats.happiness = clamp(k.stats.happiness + 5, 0, 100);
      events.push(makeEvent(turn, 'general', `A bountiful harvest season blesses ${k.name} with abundant food!`, [k.id]));
    },
    () => {
      const x = rng(1, MAP_WIDTH - 2);
      const y = rng(1, MAP_HEIGHT - 2);
      const affected = getAdjacentCells(x, y, cells);
      affected.forEach(c => {
        if (c.kingdomId) {
          const kingdom = kingdoms.find(k => k.id === c.kingdomId);
          if (kingdom) {
            kingdom.stats.military = clamp(kingdom.stats.military - rng(5, 15), 0, 100);
            kingdom.stats.happiness = clamp(kingdom.stats.happiness - 8, 0, 100);
          }
          c.structure = null;
        }
      });
      const affectedIds = [...new Set(affected.map(c => c.kingdomId).filter(Boolean))] as string[];
      events.push(makeEvent(turn, 'disaster', `An earthquake struck near (${x},${y}), causing widespread destruction!`, affectedIds));
    },
  ];

  const selectedEvent = eventPool[Math.floor(Math.random() * eventPool.length)];
  selectedEvent();
}

export function applyGodPower(
  state: GameState,
  power: string,
  x: number,
  y: number,
  targetKingdomId?: string
): Partial<GameState> {
  const cells: Cell[][] = state.cells.map(row => row.map(c => ({ ...c, resources: { ...c.resources } })));
  const kingdoms: Kingdom[] = state.kingdoms.map(k => ({
    ...k,
    stats: { ...k.stats },
    resources: { ...k.resources },
    territory: [...k.territory],
    relations: k.relations.map(r => ({ ...r })),
    structures: { ...k.structures },
  }));
  const newEvents: GameEvent[] = [];

  const cell = cells[y]?.[x];
  const affected = cell ? getAdjacentCells(x, y, cells) : [];
  const kingdomId = targetKingdomId || cell?.kingdomId;
  const kingdom = kingdoms.find(k => k.id === kingdomId);

  switch (power) {
    case 'spawn_resources':
      if (cell) {
        cell.resources.gold += 30;
        cell.resources.materials += 30;
        newEvents.push(makeEvent(state.turn, 'god', `The gods have bestowed riches upon the land at (${x},${y})!`, kingdom ? [kingdom.id] : []));
        if (kingdom) { kingdom.resources.gold += 30; kingdom.resources.materials += 30; }
      }
      break;

    case 'spawn_food':
      if (cell) {
        cell.resources.food += 50;
        newEvents.push(makeEvent(state.turn, 'god', `Divine intervention has made the land at (${x},${y}) incredibly fertile!`, kingdom ? [kingdom.id] : []));
        if (kingdom) kingdom.resources.food += 50;
      }
      break;

    case 'blessing':
      if (kingdom) {
        kingdom.stats.military = clamp(kingdom.stats.military + 15, 0, 100);
        kingdom.stats.economy = clamp(kingdom.stats.economy + 15, 0, 100);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness + 20, 0, 100);
        kingdom.stats.population = Math.floor(kingdom.stats.population * 1.1);
        newEvents.push(makeEvent(state.turn, 'god', `The gods have blessed ${kingdom.name}! Their people rejoice!`, [kingdom.id]));
      }
      break;

    case 'curse':
      if (kingdom) {
        kingdom.stats.military = clamp(kingdom.stats.military - 20, 0, 100);
        kingdom.stats.economy = clamp(kingdom.stats.economy - 20, 0, 100);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness - 25, 0, 100);
        kingdom.stats.population = Math.floor(kingdom.stats.population * 0.85);
        newEvents.push(makeEvent(state.turn, 'god', `The gods have cursed ${kingdom.name}! Darkness falls upon them!`, [kingdom.id]));
      }
      break;

    case 'lightning_strike':
      if (cell) {
        cell.structure = null;
        if (kingdom) {
          kingdom.stats.military = clamp(kingdom.stats.military - 10, 0, 100);
          kingdom.stats.happiness = clamp(kingdom.stats.happiness - 5, 0, 100);
        }
        newEvents.push(makeEvent(state.turn, 'god', `A divine lightning bolt strikes (${x},${y}), destroying all structures!`, kingdom ? [kingdom.id] : []));
      }
      break;

    case 'earthquake':
      affected.forEach(c => {
        c.structure = null;
        c.resources.food = Math.max(0, c.resources.food - 5);
      });
      if (cell) cell.structure = null;
      affected.concat(cell ? [cell] : []).forEach(c => {
        const k = kingdoms.find(k => k.id === c.kingdomId);
        if (k) {
          k.stats.happiness = clamp(k.stats.happiness - 15, 0, 100);
          k.stats.military = clamp(k.stats.military - 10, 0, 100);
        }
      });
      const affectedKingdoms = [...new Set(affected.concat(cell ? [cell] : []).map(c => c.kingdomId).filter(Boolean))] as string[];
      newEvents.push(makeEvent(state.turn, 'god', `A divine earthquake devastates the region around (${x},${y})!`, affectedKingdoms));
      break;

    case 'wildfire':
      affected.slice(0, 5).forEach(c => {
        c.structure = null;
        c.resources.food = Math.max(0, c.resources.food - 8);
        const k = kingdoms.find(k => k.id === c.kingdomId);
        if (k) {
          k.stats.happiness = clamp(k.stats.happiness - 10, 0, 100);
          k.resources.food = Math.max(0, k.resources.food - 15);
        }
      });
      newEvents.push(makeEvent(state.turn, 'god', `A divine wildfire tears through the region near (${x},${y})!`, []));
      break;

    case 'meteor':
      if (cell) {
        cell.structure = null;
        cell.kingdomId = null;
        cell.biome = 'mountains';
        if (kingdom) {
          kingdom.territory = kingdom.territory.filter(t => !(t.x === x && t.y === y));
          kingdom.stats.happiness = clamp(kingdom.stats.happiness - 20, 0, 100);
          kingdom.stats.population = Math.floor(kingdom.stats.population * 0.9);
        }
        affected.slice(0, 3).forEach(c => {
          c.structure = null;
          const k = kingdoms.find(k => k.id === c.kingdomId);
          if (k) k.stats.happiness = clamp(k.stats.happiness - 10, 0, 100);
        });
      }
      newEvents.push(makeEvent(state.turn, 'god', `A meteor of divine wrath obliterates (${x},${y})!`, kingdom ? [kingdom.id] : []));
      break;

    case 'plague':
      if (kingdom) {
        kingdom.stats.population = Math.floor(kingdom.stats.population * 0.7);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness - 30, 0, 100);
        kingdom.stats.economy = clamp(kingdom.stats.economy - 15, 0, 100);
        newEvents.push(makeEvent(state.turn, 'god', `A divine plague is unleashed upon ${kingdom.name}!`, [kingdom.id]));
      }
      break;

    case 'peace_treaty':
      if (kingdom) {
        kingdoms.forEach(k => {
          if (k.id !== kingdom.id) {
            const rel = k.relations.find(r => r.kingdomId === kingdom.id);
            if (rel?.status === 'enemy') {
              rel.status = 'neutral';
              rel.trustLevel = 40;
              const kRel = kingdom.relations.find(r => r.kingdomId === k.id);
              if (kRel) { kRel.status = 'neutral'; kRel.trustLevel = 40; }
              newEvents.push(makeEvent(state.turn, 'god', `By divine decree, ${kingdom.name} and ${k.name} must cease all hostilities!`, [kingdom.id, k.id]));
            }
          }
        });
      }
      break;

    case 'inspire_war':
      if (kingdom) {
        const others = kingdoms.filter(k => k.id !== kingdom.id && k.isAlive);
        if (others.length > 0) {
          const target = others[Math.floor(Math.random() * others.length)];
          const rel = kingdom.relations.find(r => r.kingdomId === target.id);
          if (rel) { rel.status = 'enemy'; rel.trustLevel = 5; }
          else kingdom.relations.push({ kingdomId: target.id, status: 'enemy', trustLevel: 5 });
          const tRel = target.relations.find(r => r.kingdomId === kingdom.id);
          if (tRel) { tRel.status = 'enemy'; tRel.trustLevel = 5; }
          else target.relations.push({ kingdomId: kingdom.id, status: 'enemy', trustLevel: 5 });
          kingdom.stats.military = clamp(kingdom.stats.military + 10, 0, 100);
          newEvents.push(makeEvent(state.turn, 'god', `Divine inspiration fills ${kingdom.name} with the will to wage war on ${target.name}!`, [kingdom.id, target.id]));
        }
      }
      break;

    case 'spawn_kingdom':
      if (cell && cell.biome !== 'water' && !cell.kingdomId) {
        const names = ['Valdris', 'Morveth', 'Sunhaven', 'Drakshire', 'Ironpeak', 'Crystalmere'];
        const traits: Array<import('./types').KingdomTrait> = ['aggressive', 'peaceful', 'merchant', 'scholarly', 'expansionist'];
        const colors = ['#ff6b35', '#c0392b', '#8e44ad', '#16a085', '#d35400'];
        const symbols = ['🌟', '⚔', '🏹', '🛡', '🔱'];
        const name = names[Math.floor(Math.random() * names.length)];
        const trait = traits[Math.floor(Math.random() * traits.length)];
        const color = colors[Math.floor(Math.random() * colors.length)];
        const symbol = symbols[Math.floor(Math.random() * symbols.length)];

        const newKingdom: Kingdom = {
          id: `k-${Date.now()}`,
          name,
          color,
          symbol,
          trait,
          stats: { population: 1000, military: 20, economy: 30, happiness: 60, technology: 10 },
          resources: { food: 100, gold: 50, materials: 50 },
          territory: [{ x, y }],
          capitalX: x,
          capitalY: y,
          relations: [],
          isAlive: true,
          turnsAlive: 0,
          structures: { farm: 0, barracks: 0, wall: 0, town: 0, mine: 0, library: 0, market: 0 },
          pendingActions: [],
        };

        kingdoms.push(newKingdom);
        cell.kingdomId = newKingdom.id;
        cell.isCapital = true;

        kingdoms.forEach(k => {
          if (k.id !== newKingdom.id && k.isAlive) {
            k.relations.push({ kingdomId: newKingdom.id, status: 'neutral', trustLevel: 50 });
            newKingdom.relations.push({ kingdomId: k.id, status: 'neutral', trustLevel: 50 });
          }
        });

        newEvents.push(makeEvent(state.turn, 'god', `By divine will, the Kingdom of ${name} rises from the land!`, [newKingdom.id]));
      }
      break;
  }

  return {
    cells,
    kingdoms,
    events: [...newEvents, ...state.events].slice(0, 150),
  };
}
