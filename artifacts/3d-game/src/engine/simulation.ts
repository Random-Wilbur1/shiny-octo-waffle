import type { GameState, Kingdom, Cell, GameEvent, KingdomTrait, StructureType, DiplomaticPact, KingdomPersonality } from './types';
import { BIOME_RESOURCE_BONUS, BIOME_EXPANSION_COST, BIOME_MIN_TECH, MOUNTAIN_DEFENSE_BONUS } from './constants';

let eventIdCounter = 0;

function makeEvent(turn: number, type: GameEvent['type'], message: string, kingdomIds: string[] = []): GameEvent {
  return { id: `evt-${++eventIdCounter}-${Date.now()}`, turn, type, message, kingdomIds, timestamp: new Date() };
}

function clamp(val: number, min: number, max: number): number { return Math.max(min, Math.min(max, val)); }
function rng(min: number, max: number): number { return Math.floor(Math.random() * (max - min + 1)) + min; }
function chance(p: number): boolean { return Math.random() < p; }

function getAdjacentCells(x: number, y: number, cells: Cell[][], diagonals = true): Cell[] {
  const H = cells.length, W = cells[0]?.length ?? 0;
  const dirs = diagonals
    ? [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]]
    : [[-1,0],[1,0],[0,-1],[0,1]];
  const result: Cell[] = [];
  for (const [dx, dy] of dirs) {
    const nx = x+dx, ny = y+dy;
    if (nx >= 0 && nx < W && ny >= 0 && ny < H) result.push(cells[ny][nx]);
  }
  return result;
}

function getRelation(k: Kingdom, targetId: string) {
  return k.relations.find(r => r.kingdomId === targetId);
}

function getRelationStatus(k: Kingdom, targetId: string): 'ally' | 'neutral' | 'enemy' | 'vassal' {
  return getRelation(k, targetId)?.status ?? 'neutral';
}

function setRelation(k: Kingdom, targetId: string, updates: Partial<Kingdom['relations'][0]>): void {
  const existing = k.relations.find(r => r.kingdomId === targetId);
  if (existing) {
    Object.assign(existing, updates);
    if (existing.trustLevel !== undefined) existing.trustLevel = clamp(existing.trustLevel, 0, 100);
  } else {
    k.relations.push({
      kingdomId: targetId, status: 'neutral', trustLevel: 50,
      pact: 'none', pactTurnsLeft: 0, tributeGold: 0, atWarSince: 0,
      ...updates
    });
  }
}

function getPersonalityModifier(personality: KingdomPersonality, aspect: string): number {
  const val = (personality as any)[aspect] ?? 50;
  return val / 50;
}

function traitBasePersonality(trait: KingdomTrait): KingdomPersonality {
  const profiles: Record<KingdomTrait, KingdomPersonality> = {
    aggressive:   { aggression: 80, diplomacy: 20, greed: 60, loyalty: 35, cunning: 50, paranoia: 55 },
    peaceful:     { aggression: 15, diplomacy: 75, greed: 30, loyalty: 80, cunning: 35, paranoia: 25 },
    merchant:     { aggression: 25, diplomacy: 70, greed: 90, loyalty: 55, cunning: 70, paranoia: 40 },
    scholarly:    { aggression: 20, diplomacy: 65, greed: 45, loyalty: 70, cunning: 75, paranoia: 30 },
    expansionist: { aggression: 55, diplomacy: 45, greed: 70, loyalty: 45, cunning: 55, paranoia: 50 },
    isolationist: { aggression: 30, diplomacy: 15, greed: 50, loyalty: 75, cunning: 40, paranoia: 70 },
    militarist:   { aggression: 95, diplomacy: 10, greed: 55, loyalty: 40, cunning: 45, paranoia: 65 },
    diplomatic:   { aggression: 10, diplomacy: 95, greed: 50, loyalty: 85, cunning: 65, paranoia: 20 },
  };
  const base = profiles[trait];
  return {
    aggression: clamp(base.aggression + rng(-15, 15), 5, 100),
    diplomacy:  clamp(base.diplomacy  + rng(-15, 15), 5, 100),
    greed:      clamp(base.greed      + rng(-15, 15), 5, 100),
    loyalty:    clamp(base.loyalty    + rng(-15, 15), 5, 100),
    cunning:    clamp(base.cunning    + rng(-15, 15), 5, 100),
    paranoia:   clamp(base.paranoia   + rng(-15, 15), 5, 100),
  };
}

export function generatePersonality(trait: KingdomTrait): KingdomPersonality {
  return traitBasePersonality(trait);
}

function canCrossInto(k: Kingdom, cell: Cell): boolean {
  const minTech = BIOME_MIN_TECH[cell.biome] ?? 0;
  return k.stats.technology >= minTech;
}

function powerScore(k: Kingdom): number {
  return k.stats.military * 1.5 + k.stats.economy + k.territory.length * 2 + k.stats.technology * 0.5;
}

function findThreatScore(k: Kingdom, other: Kingdom, cells: Cell[][]): number {
  const distX = Math.abs(k.capitalX - other.capitalX);
  const distY = Math.abs(k.capitalY - other.capitalY);
  const proximity = Math.max(1, 10 - Math.sqrt(distX*distX + distY*distY));
  const relPower = powerScore(other) / Math.max(1, powerScore(k));
  const paranoia = k.personality.paranoia / 100;
  return proximity * relPower * (0.5 + paranoia * 0.5);
}

function isBorderingKingdom(k: Kingdom, other: Kingdom, cells: Cell[][]): boolean {
  for (const { x, y } of k.territory) {
    for (const adj of getAdjacentCells(x, y, cells)) {
      if (adj.kingdomId === other.id) return true;
    }
  }
  return false;
}

function selectWarTarget(k: Kingdom, all: Kingdom[], cells: Cell[][]): Kingdom | null {
  const candidates = all.filter(o =>
    o.id !== k.id &&
    o.isAlive &&
    getRelationStatus(k, o.id) !== 'ally' &&
    getRelationStatus(k, o.id) !== 'vassal' &&
    isBorderingKingdom(k, o, cells)
  );
  if (candidates.length === 0) return null;

  const isCurrentEnemy = candidates.filter(o => getRelationStatus(k, o.id) === 'enemy');
  const pool = isCurrentEnemy.length > 0 ? isCurrentEnemy : candidates;

  return pool.sort((a, b) => {
    const aScore = powerScore(a) / Math.max(1, powerScore(k)) + (k.memory.attackedBy.includes(a.id) ? -0.5 : 0);
    const bScore = powerScore(b) / Math.max(1, powerScore(k)) + (k.memory.attackedBy.includes(b.id) ? -0.5 : 0);
    return aScore - bScore;
  })[0] ?? null;
}

function selectAllyTarget(k: Kingdom, all: Kingdom[], cells: Cell[][]): Kingdom | null {
  const commonThreats = all.filter(o =>
    o.id !== k.id &&
    o.isAlive &&
    getRelationStatus(k, o.id) === 'neutral' &&
    all.some(threat => getRelationStatus(k, threat.id) === 'enemy' && getRelationStatus(o, threat.id) === 'enemy')
  );
  if (commonThreats.length > 0) return commonThreats[Math.floor(Math.random() * commonThreats.length)];

  const neutralBordering = all.filter(o =>
    o.id !== k.id && o.isAlive && getRelationStatus(k, o.id) === 'neutral' && isBorderingKingdom(k, o, cells)
  );
  return neutralBordering.length > 0 ? neutralBordering[Math.floor(Math.random() * neutralBordering.length)] : null;
}

export function tickSimulation(state: GameState): Partial<GameState> {
  const cells: Cell[][] = state.cells.map(row => row.map(c => ({ ...c, resources: { ...c.resources } })));
  const kingdoms: Kingdom[] = state.kingdoms.map(k => ({
    ...k,
    stats: { ...k.stats },
    resources: { ...k.resources },
    territory: [...k.territory],
    relations: k.relations.map(r => ({ ...r })),
    structures: { ...k.structures },
    personality: { ...k.personality },
    memory: { attackedBy: [...k.memory.attackedBy], helpedBy: [...k.memory.helpedBy], betrayedBy: [...k.memory.betrayedBy], tributePaidTo: [...k.memory.tributePaidTo] },
    prophecyBonus: k.prophecyBonus ? { ...k.prophecyBonus } : null,
  }));

  const newEvents: GameEvent[] = [];
  const turn = state.turn + 1;
  const alive = kingdoms.filter(k => k.isAlive);

  // Tick pacts and prophecies
  for (const k of alive) {
    k.turnsAlive++;
    for (const rel of k.relations) {
      if (rel.pactTurnsLeft > 0) rel.pactTurnsLeft--;
      if (rel.pactTurnsLeft === 0 && rel.pact !== 'none') rel.pact = 'none';
    }
    if (k.prophecyBonus) {
      k.prophecyBonus.turnsLeft--;
      if (k.prophecyBonus.turnsLeft <= 0) k.prophecyBonus = null;
    }
    if (k.divineShield > 0) k.divineShield--;
  }

  // Pay tributes
  for (const k of alive) {
    for (const rel of k.relations) {
      if (rel.tributeGold > 0 && rel.status === 'vassal') {
        const recipient = kingdoms.find(r => r.id === rel.kingdomId);
        if (recipient && recipient.isAlive) {
          k.resources.gold = Math.max(0, k.resources.gold - rel.tributeGold);
          recipient.resources.gold += rel.tributeGold;
          if (chance(0.05)) {
            newEvents.push(makeEvent(turn, 'diplomacy', `${k.name} paid ${rel.tributeGold} gold in tribute to ${recipient.name}.`, [k.id, recipient.id]));
          }
        }
      }
    }
  }

  for (const k of alive) { gatherResources(k, cells, turn); }
  for (const k of alive) { growPopulation(k, turn); }
  for (const k of alive) { buildStructures(k, cells, newEvents, turn); }
  for (const k of alive) { expandTerritory(k, cells, alive, newEvents, turn); }
  for (const k of alive) { conductDiplomacy(k, alive, cells, newEvents, turn); }
  for (const k of alive) { conductWarfare(k, alive, cells, newEvents, turn); }
  for (const k of alive) { checkKingdomHealth(k, cells, alive, newEvents, turn); }

  // Creature raids
  const _mapH = cells.length, _mapW = cells[0]?.length ?? 0;
  for (let y = 0; y < _mapH; y++) {
    for (let x = 0; x < _mapW; x++) {
      if (cells[y][x].hasCreature && chance(0.3)) {
        const adj = getAdjacentCells(x, y, cells);
        const target = adj.filter(c => c.kingdomId);
        if (target.length > 0) {
          const hit = target[Math.floor(Math.random() * target.length)];
          const kingdom = kingdoms.find(k => k.id === hit.kingdomId);
          if (kingdom) {
            kingdom.stats.military = clamp(kingdom.stats.military - rng(2, 8), 0, 100);
            kingdom.stats.happiness = clamp(kingdom.stats.happiness - 3, 0, 100);
            if (hit.structure) { hit.structure = null; }
            if (chance(0.15)) newEvents.push(makeEvent(turn, 'disaster', `A creature raids ${kingdom.name}'s lands, destroying structures and terrorizing the population!`, [kingdom.id]));
          }
        }
        if (chance(0.05)) cells[y][x].hasCreature = false;
      }
    }
  }

  if (chance(0.1)) triggerRandomEvent(alive, cells, newEvents, turn);

  for (const k of alive) {
    k.stats.population = clamp(k.stats.population, 100, 200000);
    k.stats.military   = clamp(k.stats.military, 0, 100);
    k.stats.economy    = clamp(k.stats.economy, 0, 100);
    k.stats.happiness  = clamp(k.stats.happiness, 0, 100);
    k.stats.technology = clamp(k.stats.technology, 0, 100);
    k.stats.culture    = clamp(k.stats.culture, 0, 100);
  }

  return { turn, cells, kingdoms, events: [...newEvents, ...state.events].slice(0, 200) };
}

function gatherResources(k: Kingdom, cells: Cell[][], turn: number): void {
  let food = 0, gold = 0, materials = 0;
  for (const { x, y } of k.territory) {
    const cell = cells[y][x];
    const bonus = BIOME_RESOURCE_BONUS[cell.biome];
    food += bonus.food;
    gold += bonus.gold;
    materials += bonus.materials;
    if (cell.structure === 'farm') food += 4;
    if (cell.structure === 'mine') { gold += 2; materials += 4; }
    if (cell.structure === 'market') gold += 5;
    if (cell.structure === 'harbor') { gold += 3; food += 2; }
    if (cell.structure === 'library') {}
    if (cell.structure === 'town') { food += 1; gold += 2; }
  }

  const econMod = k.trait === 'merchant' ? 1.5 : k.trait === 'scholarly' ? 1.1 : k.trait === 'peaceful' ? 1.2 : 1.0;
  gold *= econMod;

  // Trade agreement bonuses
  for (const rel of k.relations) {
    if (rel.pact === 'trade' && rel.pactTurnsLeft > 0) gold += 5;
  }

  // Prophecy bonus
  if (k.prophecyBonus?.stat === 'economy') gold += k.prophecyBonus.amount;
  if (k.prophecyBonus?.stat === 'food') food += k.prophecyBonus.amount;

  const popCost = Math.floor(k.stats.population / 800);
  k.resources.food = Math.max(0, k.resources.food + food - popCost);
  k.resources.gold += Math.floor(gold);
  k.resources.materials += Math.floor(materials);
  k.stats.economy = clamp(k.stats.economy + (gold > 15 ? 0.4 : -0.15) * econMod, 0, 100);
  k.stats.culture = clamp(k.stats.culture + 0.03 * (k.structures.library || 0) + 0.01, 0, 100);
}

function growPopulation(k: Kingdom, turn: number): void {
  const foodSufficiency = Math.min(1, k.resources.food / (k.stats.population / 100 + 50));
  const techMod = k.trait === 'scholarly' ? 1.6 : k.trait === 'diplomatic' ? 1.1 : 1.0;
  const growth = foodSufficiency * 0.025 * (k.stats.happiness / 100) * (1 + k.stats.technology / 400);
  k.stats.population = Math.floor(k.stats.population * (1 + growth));
  k.stats.population = Math.max(100, k.stats.population);

  if (k.resources.food < 30) k.stats.happiness = clamp(k.stats.happiness - 3, 0, 100);
  else if (k.resources.food > 200) k.stats.happiness = clamp(k.stats.happiness + 1, 0, 100);
  else k.stats.happiness = clamp(k.stats.happiness + 0.4, 0, 100);

  // Town happiness bonus
  k.stats.happiness = clamp(k.stats.happiness + (k.structures.town || 0) * 0.2, 0, 100);

  // Technology growth
  k.stats.technology = clamp(k.stats.technology + 0.06 * techMod * (1 + (k.structures.library || 0) * 0.6), 0, 100);

  // Military training
  const milMod = k.trait === 'militarist' ? 1.6 : k.trait === 'aggressive' ? 1.4 : k.trait === 'expansionist' ? 1.1 : 1.0;
  if (k.structures.barracks > 0 && k.resources.gold > 15) {
    const trainRate = 0.3 * milMod * Math.sqrt(k.structures.barracks + (k.structures.fortress || 0) * 2);
    k.stats.military = clamp(k.stats.military + trainRate, 0, 100);
    k.resources.gold -= 4 * k.structures.barracks;
  }
  if (k.structures.fortress > 0 && k.resources.gold > 20) {
    k.stats.military = clamp(k.stats.military + 0.5 * milMod * k.structures.fortress, 0, 100);
    k.resources.gold -= 8 * k.structures.fortress;
  }
  if (k.prophecyBonus?.stat === 'military') k.stats.military = clamp(k.stats.military + k.prophecyBonus.amount * 0.1, 0, 100);
}

function buildStructures(k: Kingdom, cells: Cell[][], events: GameEvent[], turn: number): void {
  if (k.resources.materials < 10 || k.resources.gold < 8) return;
  const totalStructures = Object.values(k.structures).reduce((a, b) => a + b, 0);
  if (totalStructures >= k.territory.length * 0.5) return;

  const underThreat = k.relations.some(r => r.status === 'enemy');
  const needsFood = k.resources.food < 80;
  const needsGold = k.resources.gold < 50;

  const priorities: StructureType[] = [];
  if (needsFood) priorities.push('farm');
  if (underThreat && k.personality.aggression > 50) priorities.push('barracks');
  if (underThreat && k.personality.aggression < 50) priorities.push('wall');
  if (underThreat && k.structures.barracks >= 2) priorities.push('fortress');
  if (needsGold) priorities.push(k.trait === 'merchant' ? 'market' : 'mine');

  const traitPri: Record<KingdomTrait, StructureType[]> = {
    aggressive:   ['barracks', 'fortress', 'farm', 'mine', 'wall', 'watchtower'],
    militarist:   ['fortress', 'barracks', 'farm', 'wall', 'mine', 'watchtower'],
    merchant:     ['market', 'farm', 'mine', 'harbor', 'town', 'workshop'],
    scholarly:    ['library', 'farm', 'town', 'mine', 'market', 'workshop'],
    peaceful:     ['farm', 'town', 'library', 'market', 'harbor', 'temple'],
    expansionist: ['farm', 'mine', 'barracks', 'town', 'wall', 'workshop'],
    isolationist: ['wall', 'farm', 'mine', 'library', 'town', 'watchtower'],
    diplomatic:   ['town', 'market', 'farm', 'library', 'harbor', 'temple', 'palace'],
  };

  const allPri = [...priorities, ...(traitPri[k.trait] || ['farm', 'mine', 'market'])];
  const buildCosts: Record<StructureType, {g:number;m:number}> = {
    farm:       {g:5,  m:10}, barracks:   {g:15, m:20}, wall:      {g:10, m:25},
    fortress:   {g:30, m:40}, town:       {g:20, m:30}, mine:      {g:15, m:15},
    library:    {g:25, m:20}, market:     {g:20, m:15}, harbor:    {g:25, m:20},
    temple:     {g:35, m:25}, watchtower: {g:12, m:18}, palace:    {g:50, m:50},
    workshop:   {g:20, m:20},
  };
  const buildable = allPri.find(type => {
    const c = buildCosts[type];
    return c && k.resources.gold >= c.g && k.resources.materials >= c.m;
  });
  if (!buildable) return;

  const costs = buildCosts;

  const preferBiome: Partial<Record<StructureType, string[]>> = {
    farm: ['plains', 'forest'], mine: ['mountains', 'desert', 'volcanic'], harbor: ['water'],
    watchtower: ['mountains', 'tundra', 'highlands'],
  };

  const preferred = preferBiome[buildable];
  let buildableCell = preferred
    ? k.territory.find(({ x, y }) => !cells[y][x].structure && preferred.includes(cells[y][x].biome))
    : undefined;
  if (!buildableCell) {
    buildableCell = k.territory.find(({ x, y }) => !cells[y][x].structure && cells[y][x].biome !== 'water');
  }
  if (!buildableCell) return;

  if (chance(0.35)) {
    const cost = costs[buildable];
    cells[buildableCell.y][buildableCell.x].structure = buildable;
    k.structures[buildable] = (k.structures[buildable] || 0) + 1;
    k.resources.gold -= cost.g;
    k.resources.materials -= cost.m;
    if (chance(0.15)) {
      events.push(makeEvent(turn, 'general', `${k.name} constructed a ${buildable}.`, [k.id]));
    }
  }
}

function expandTerritory(k: Kingdom, cells: Cell[][], all: Kingdom[], events: GameEvent[], turn: number): void {
  const expMod = k.trait === 'expansionist' ? 1.6 : k.trait === 'isolationist' ? 0.5 : k.trait === 'aggressive' ? 1.2 : 1.0;
  if (!chance(0.45 * expMod)) return;
  if (k.resources.gold < 3 || k.resources.materials < 3) return;

  const border: Cell[] = [];
  for (const { x, y } of k.territory) {
    for (const adj of getAdjacentCells(x, y, cells, false)) {
      if (adj.kingdomId === null && canCrossInto(k, adj)) border.push(adj);
    }
  }
  if (border.length === 0) return;

  // Smart: prefer plains/forest, avoid mountains unless rich
  const scored = border.map(c => {
    const baseCost = BIOME_EXPANSION_COST[c.biome];
    let score = 10 / baseCost;
    const bonuses = BIOME_RESOURCE_BONUS[c.biome];
    score += bonuses.gold * (k.personality.greed / 100);
    score += bonuses.food * 0.5;
    score += bonuses.materials * 0.3;
    if (c.biome === 'mountains') score *= (k.stats.technology / 100);
    return { cell: c, score };
  }).sort((a, b) => b.score - a.score);

  const topChoices = scored.slice(0, Math.max(1, Math.floor(scored.length * 0.3)));
  const target = topChoices[Math.floor(Math.random() * topChoices.length)].cell;
  const cost = BIOME_EXPANSION_COST[target.biome];

  if (k.resources.gold >= cost / 2 && k.resources.materials >= cost / 2) {
    cells[target.y][target.x].kingdomId = k.id;
    k.territory.push({ x: target.x, y: target.y });
    k.resources.gold -= Math.floor(cost / 2);
    k.resources.materials -= Math.floor(cost / 2);
    if (chance(0.1)) events.push(makeEvent(turn, 'general', `${k.name} expanded into the ${target.biome}.`, [k.id]));
  }
}

function conductDiplomacy(k: Kingdom, all: Kingdom[], cells: Cell[][], events: GameEvent[], turn: number): void {
  if (k.trait === 'isolationist' && !chance(0.1)) return;
  if (!chance(0.2)) return;

  const others = all.filter(o => o.id !== k.id);
  if (others.length === 0) return;

  const kPower = powerScore(k);
  const dipMod = k.personality.diplomacy / 50;

  // Non-aggression pact proposal
  if (chance(0.25 * dipMod)) {
    const target = selectAllyTarget(k, all, cells);
    if (target) {
      const rel = getRelation(k, target.id);
      if (rel && rel.status === 'neutral' && rel.pact === 'none') {
        const targetLikely = chance(target.personality.diplomacy / 100);
        if (targetLikely) {
          setRelation(k, target.id, { pact: 'non_aggression', pactTurnsLeft: 20 + rng(0, 20) });
          setRelation(target, k.id, { pact: 'non_aggression', pactTurnsLeft: 20 + rng(0, 20) });
          events.push(makeEvent(turn, 'diplomacy', `${k.name} and ${target.name} signed a Non-Aggression Pact.`, [k.id, target.id]));
          return;
        }
      }
    }
  }

  // Trade agreement
  if ((k.trait === 'merchant' || k.trait === 'diplomatic' || chance(0.2 * dipMod))) {
    const tradeTarget = others.filter(o =>
      getRelationStatus(k, o.id) !== 'enemy' &&
      getRelation(k, o.id)?.pact !== 'trade' &&
      isBorderingKingdom(k, o, cells)
    );
    if (tradeTarget.length > 0) {
      const target = tradeTarget[Math.floor(Math.random() * tradeTarget.length)];
      if (chance(target.personality.greed / 100)) {
        setRelation(k, target.id, { pact: 'trade', pactTurnsLeft: 15 + rng(0, 15) });
        setRelation(target, k.id, { pact: 'trade', pactTurnsLeft: 15 + rng(0, 15) });
        events.push(makeEvent(turn, 'trade', `${k.name} and ${target.name} established a trade agreement.`, [k.id, target.id]));
        k.stats.economy = clamp(k.stats.economy + 3, 0, 100);
        target.stats.economy = clamp(target.stats.economy + 3, 0, 100);
        return;
      }
    }
  }

  // Full alliance
  if (chance(0.2 * dipMod)) {
    const target = others.find(o =>
      getRelationStatus(k, o.id) === 'neutral' &&
      isBorderingKingdom(k, o, cells) &&
      k.memory.attackedBy.includes(o.id) === false &&
      all.some(threat => getRelationStatus(k, threat.id) === 'enemy' && getRelationStatus(o, threat.id) === 'enemy')
    );
    if (target && chance(target.personality.diplomacy / 100)) {
      setRelation(k, target.id, { status: 'ally', trustLevel: 70 });
      setRelation(target, k.id, { status: 'ally', trustLevel: 70 });
      events.push(makeEvent(turn, 'alliance', `${k.name} and ${target.name} have forged an alliance against common enemies!`, [k.id, target.id]));
      return;
    }
  }

  // Defensive pact
  if (k.trait === 'diplomatic' || chance(0.15 * dipMod)) {
    const dpTarget = others.filter(o =>
      getRelationStatus(k, o.id) === 'ally' &&
      getRelation(k, o.id)?.pact !== 'defensive'
    );
    if (dpTarget.length > 0) {
      const target = dpTarget[Math.floor(Math.random() * dpTarget.length)];
      setRelation(k, target.id, { pact: 'defensive', pactTurnsLeft: 30 + rng(0, 20) });
      setRelation(target, k.id, { pact: 'defensive', pactTurnsLeft: 30 + rng(0, 20) });
      events.push(makeEvent(turn, 'diplomacy', `${k.name} and ${target.name} signed a Defensive Pact — if one is attacked, both fight back!`, [k.id, target.id]));
      return;
    }
  }

  // Tribute demand (strong vs weak)
  if (k.personality.aggression > 60 && chance(0.15)) {
    const weaklings = others.filter(o =>
      getRelationStatus(k, o.id) === 'neutral' &&
      powerScore(o) < kPower * 0.5 &&
      isBorderingKingdom(k, o, cells)
    );
    if (weaklings.length > 0) {
      const target = weaklings[Math.floor(Math.random() * weaklings.length)];
      const tributeAmt = rng(5, 20);
      const refuses = chance((1 - target.personality.loyalty / 100) * 0.5);
      if (!refuses) {
        setRelation(target, k.id, { status: 'vassal', tributeGold: tributeAmt, trustLevel: 20 });
        setRelation(k, target.id, { status: 'neutral', trustLevel: 30 });
        target.memory.tributePaidTo.push(k.id);
        events.push(makeEvent(turn, 'diplomacy', `${target.name} has submitted to ${k.name}, paying ${tributeAmt} gold per turn in tribute.`, [k.id, target.id]));
        k.stats.happiness = clamp(k.stats.happiness + 5, 0, 100);
      } else {
        setRelation(k, target.id, { status: 'enemy', trustLevel: 5 });
        setRelation(target, k.id, { status: 'enemy', trustLevel: 5 });
        events.push(makeEvent(turn, 'war', `${target.name} refused to pay tribute to ${k.name}! War breaks out!`, [k.id, target.id]));
      }
      return;
    }
  }

  // Betrayal
  for (const rel of k.relations) {
    if (rel.status === 'ally' && rel.trustLevel < 25 && chance(0.08 * (1 - k.personality.loyalty / 100))) {
      const target = kingdoms_find(all, rel.kingdomId);
      if (target) {
        setRelation(k, target.id, { status: 'enemy', trustLevel: 5, pact: 'none' });
        setRelation(target, k.id, { status: 'enemy', trustLevel: 5, pact: 'none' });
        k.memory.betrayedBy = k.memory.betrayedBy.filter(id => id !== target.id);
        target.memory.betrayedBy.push(k.id);
        target.memory.attackedBy.push(k.id);
        events.push(makeEvent(turn, 'betrayal', `${k.name} has BETRAYED their alliance with ${target.name}! ${target.name} will never forget this.`, [k.id, target.id]));

        // Defensive pact kicks in
        for (const ally of all) {
          if (ally.id !== k.id && getRelation(ally, target.id)?.pact === 'defensive') {
            setRelation(ally, k.id, { status: 'enemy', trustLevel: 5 });
            setRelation(k, ally.id, { status: 'enemy', trustLevel: 5 });
            events.push(makeEvent(turn, 'war', `${ally.name} honors their Defensive Pact with ${target.name} and declares war on ${k.name}!`, [ally.id, k.id]));
          }
        }
        return;
      }
    }
  }

  // Trust decay
  for (const rel of k.relations) {
    if (rel.status === 'ally') {
      const decay = (100 - k.personality.loyalty) / 1000;
      rel.trustLevel = clamp(rel.trustLevel - decay + Math.random() * 0.5, 0, 100);
    }
    if (rel.status === 'enemy') {
      rel.atWarSince = (rel.atWarSince || 0) + 1;
    }
  }

  // Peace negotiation if war has gone on long
  if (chance(0.1)) {
    const warRels = k.relations.filter(r => r.status === 'enemy' && (r.atWarSince || 0) > 15);
    if (warRels.length > 0) {
      const rel = warRels[Math.floor(Math.random() * warRels.length)];
      const target = kingdoms_find(all, rel.kingdomId);
      if (target && chance(0.4 * (target.personality.diplomacy / 100 + k.personality.diplomacy / 100))) {
        setRelation(k, target.id, { status: 'neutral', trustLevel: 25, atWarSince: 0 });
        setRelation(target, k.id, { status: 'neutral', trustLevel: 25, atWarSince: 0 });
        events.push(makeEvent(turn, 'peace', `After prolonged conflict, ${k.name} and ${target.name} have agreed to peace.`, [k.id, target.id]));
      }
    }
  }
}

function kingdoms_find(all: Kingdom[], id: string): Kingdom | undefined { return all.find(k => k.id === id); }

function conductWarfare(k: Kingdom, all: Kingdom[], cells: Cell[][], events: GameEvent[], turn: number): void {
  if ((k.divineShield ?? 0) > 0) return;
  const aggression = k.personality.aggression / 100;
  const warChance = aggression * (k.trait === 'militarist' ? 0.2 : k.trait === 'aggressive' ? 0.15 : 0.1);
  if (!chance(warChance)) return;
  if (k.stats.military < 10) return;

  const target = selectWarTarget(k, all, cells);
  if (!target) return;
  if ((target.divineShield ?? 0) > 0) return;

  const relStatus = getRelationStatus(k, target.id);

  if (relStatus !== 'enemy') {
    if (relStatus === 'ally') return; // Never attack allies
    const rel = getRelation(k, target.id);
    if (rel?.pact === 'non_aggression') {
      // Breaking non-aggression pact
      if (!chance(k.personality.cunning / 100 * 0.5)) return;
      events.push(makeEvent(turn, 'betrayal', `${k.name} violated their Non-Aggression Pact with ${target.name} and launched a surprise attack!`, [k.id, target.id]));
      target.memory.betrayedBy.push(k.id);
    } else {
      const warJustified = k.memory.attackedBy.includes(target.id) || powerScore(target) < powerScore(k) * 0.6;
      if (!chance(aggression * (warJustified ? 0.4 : 0.25))) return;
      events.push(makeEvent(turn, 'war', `${k.name} declared war on ${target.name}!`, [k.id, target.id]));
    }
    setRelation(k, target.id, { status: 'enemy', trustLevel: 5, atWarSince: 0 });
    setRelation(target, k.id, { status: 'enemy', trustLevel: 5, atWarSince: 0 });
    k.memory.attackedBy = k.memory.attackedBy.filter(id => id !== target.id);
    target.memory.attackedBy.push(k.id);

    // Defensive pacts activate
    for (const ally of all) {
      if (ally.id !== k.id && ally.id !== target.id && getRelation(ally, target.id)?.pact === 'defensive') {
        setRelation(ally, k.id, { status: 'enemy', trustLevel: 5 });
        setRelation(k, ally.id, { status: 'enemy', trustLevel: 5 });
        events.push(makeEvent(turn, 'war', `${ally.name} invokes their Defensive Pact with ${target.name} and joins the war against ${k.name}!`, [ally.id, k.id]));
      }
    }
    return;
  }

  // Battle calculation
  const mountainBonus = k.territory.some(({ x, y }) =>
    getAdjacentCells(x, y, cells).some(c => c.kingdomId === target.id && c.biome === 'mountains')
  ) ? MOUNTAIN_DEFENSE_BONUS : 0;

  const wallBonus = (target.structures.wall || 0) * 0.08 + (target.structures.fortress || 0) * 0.15;
  const techAdvantage = (k.stats.technology - target.stats.technology) / 200;
  const attStr = k.stats.military * (1 + k.stats.population / 8000) + rng(-10, 15) + techAdvantage * 20;
  const defStr = target.stats.military * (1 + target.stats.population / 8000) * (1 + wallBonus + mountainBonus) + rng(-10, 15);

  if (attStr > defStr * 1.15) {
    const borderCells = target.territory.filter(({ x, y }) =>
      getAdjacentCells(x, y, cells, false).some(adj => adj.kingdomId === k.id)
    );

    if (borderCells.length > 0) {
      // Avoid conquering through mountains unless tech allows
      const crossable = borderCells.filter(({ x, y }) => canCrossInto(k, cells[y][x]));
      const candidates = crossable.length > 0 ? crossable : borderCells;
      const toConquer = candidates.slice(0, Math.max(1, Math.floor(candidates.length * 0.35)));

      for (const { x, y } of toConquer) {
        cells[y][x].kingdomId = k.id;
        k.territory.push({ x, y });
        target.territory = target.territory.filter(t => !(t.x === x && t.y === y));
        if (cells[y][x].structure && cells[y][x].structure !== 'wall' && cells[y][x].structure !== 'fortress') {
          const st = cells[y][x].structure as StructureType;
          k.structures[st] = (k.structures[st] || 0) + 1;
          target.structures[st] = Math.max(0, (target.structures[st] || 0) - 1);
        }
      }

      const milLoss = rng(2, 10);
      k.stats.military = clamp(k.stats.military - milLoss, 0, 100);
      target.stats.military = clamp(target.stats.military - rng(8, 18), 0, 100);
      target.stats.happiness = clamp(target.stats.happiness - rng(5, 12), 0, 100);
      k.resources.gold += rng(5, 20);

      events.push(makeEvent(turn, 'war', `${k.name} captured ${toConquer.length} ${toConquer.length > 1 ? 'territories' : 'territory'} from ${target.name}!`, [k.id, target.id]));

      if (target.territory.length === 0) {
        target.isAlive = false;
        events.push(makeEvent(turn, 'war', `${target.name} has been conquered by ${k.name}! The kingdom is no more!`, [k.id, target.id]));
        k.resources.gold += target.resources.gold;
        k.resources.materials += target.resources.materials;
        k.stats.happiness = clamp(k.stats.happiness + 10, 0, 100);
        all.forEach(o => { if (o.id !== target.id) o.relations = o.relations.filter(r => r.kingdomId !== target.id); });
      }
    } else {
      k.stats.military = clamp(k.stats.military - rng(1, 6), 0, 100);
      target.stats.military = clamp(target.stats.military - rng(1, 6), 0, 100);
      events.push(makeEvent(turn, 'war', `${k.name} and ${target.name} clashed but neither could break through.`, [k.id, target.id]));
    }
  } else {
    const counterAtt = chance(target.personality.aggression / 100 * 0.5);
    k.stats.military = clamp(k.stats.military - rng(4, 12), 0, 100);
    k.stats.happiness = clamp(k.stats.happiness - rng(2, 6), 0, 100);
    if (counterAtt) {
      events.push(makeEvent(turn, 'war', `${target.name} repelled ${k.name}'s attack and launched a devastating counterattack!`, [k.id, target.id]));
      target.stats.military = clamp(target.stats.military + rng(2, 5), 0, 100);
    } else {
      events.push(makeEvent(turn, 'war', `${k.name}'s assault on ${target.name} was repelled with heavy losses!`, [k.id, target.id]));
    }
  }
}

function checkKingdomHealth(k: Kingdom, cells: Cell[][], all: Kingdom[], events: GameEvent[], turn: number): void {
  if (k.resources.food < 10) {
    k.stats.happiness = clamp(k.stats.happiness - 7, 0, 100);
    k.stats.population = Math.floor(k.stats.population * 0.96);
    k.stats.military = clamp(k.stats.military - 2, 0, 100);
  }

  if (k.stats.happiness < 15 && chance(0.12)) {
    events.push(makeEvent(turn, 'general', `A violent rebellion tears through ${k.name} as the people rise against their rulers!`, [k.id]));
    k.stats.military = clamp(k.stats.military - rng(8, 20), 0, 100);
    k.stats.population = Math.floor(k.stats.population * 0.92);
    if (k.territory.length > 4) {
      const lost = k.territory.splice(rng(0, k.territory.length - 1), 1)[0];
      cells[lost.y][lost.x].kingdomId = null;
      events.push(makeEvent(turn, 'general', `${k.name} loses control of territory in the chaos!`, [k.id]));
    }
  }

  const discoveries = [
    ['architecture', 'happiness', 4, 'economy', 3],
    ['steelworking', 'military', 6, 'economy', 2],
    ['irrigation', 'food', 0, 'happiness', 5],
    ['alchemy', 'economy', 8, 'technology', 3],
    ['siege engines', 'military', 8, 'economy', -2],
    ['cartography', 'territory', 0, 'economy', 5],
    ['medicine', 'happiness', 8, 'population', 0],
    ['philosophy', 'culture', 0, 'happiness', 6],
  ];
  if (k.stats.technology > 30 && chance(0.04 + k.stats.technology / 2000)) {
    const [disc, stat1, val1, stat2, val2] = discoveries[rng(0, discoveries.length - 1)];
    events.push(makeEvent(turn, 'discovery', `${k.name} discovers ${disc}! Their civilization advances.`, [k.id]));
    if (stat1 === 'happiness') k.stats.happiness = clamp(k.stats.happiness + (val1 as number), 0, 100);
    if (stat1 === 'military') k.stats.military = clamp(k.stats.military + (val1 as number), 0, 100);
    if (stat1 === 'economy') k.stats.economy = clamp(k.stats.economy + (val1 as number), 0, 100);
    if (stat2 === 'happiness') k.stats.happiness = clamp(k.stats.happiness + (val2 as number), 0, 100);
    if (stat2 === 'economy') k.stats.economy = clamp(k.stats.economy + (val2 as number), 0, 100);
  }
}

function triggerRandomEvent(kingdoms: Kingdom[], cells: Cell[][], events: GameEvent[], turn: number): void {
  if (kingdoms.length === 0) return;
  const _rW = (cells[0]?.length ?? 32) - 2, _rH = cells.length - 2;
  const pool = [
    // Wildfire
    () => {
      const x = rng(1, _rW), y = rng(1, _rH);
      const affected = getAdjacentCells(x, y, cells).filter(c => c.kingdomId && c.biome !== 'water');
      if (affected.length > 0) {
        affected.forEach(c => { c.structure = null; c.resources.food = Math.max(0, c.resources.food - 5); });
        const ids = [...new Set(affected.map(c => c.kingdomId))] as string[];
        ids.forEach(id => { const k = kingdoms.find(k => k.id === id); if (k) k.stats.happiness = clamp(k.stats.happiness - 8, 0, 100); });
        events.push(makeEvent(turn, 'disaster', `A wildfire devastates the region around (${x},${y})!`, ids));
      }
    },
    // Plague
    () => {
      const k = kingdoms[rng(0, kingdoms.length-1)];
      k.stats.population = Math.floor(k.stats.population * (0.8 + Math.random() * 0.1));
      k.stats.happiness = clamp(k.stats.happiness - 20, 0, 100);
      k.stats.economy = clamp(k.stats.economy - 12, 0, 100);
      events.push(makeEvent(turn, 'disaster', `A plague ravages ${k.name}, killing thousands and crippling their economy!`, [k.id]));
    },
    // Gold discovery
    () => {
      const x = rng(1, _rW), y = rng(1, _rH);
      cells[y][x].resources.gold += rng(15, 40);
      cells[y][x].resources.materials += rng(10, 25);
      const k = kingdoms.find(k => k.id === cells[y][x].kingdomId);
      if (k) { k.resources.gold += 25; k.stats.happiness = clamp(k.stats.happiness + 8, 0, 100); events.push(makeEvent(turn, 'discovery', `A rich mineral vein is discovered in ${k.name}'s territory!`, [k.id])); }
      else events.push(makeEvent(turn, 'discovery', `Untapped mineral deposits found at (${x},${y}). Kingdoms race to claim it!`, []));
    },
    // Harvest
    () => {
      const k = kingdoms[rng(0, kingdoms.length-1)];
      k.resources.food += rng(30, 80);
      k.stats.happiness = clamp(k.stats.happiness + 8, 0, 100);
      events.push(makeEvent(turn, 'general', `${k.name} enjoys an extraordinary harvest! Food stores overflow.`, [k.id]));
    },
    // Earthquake
    () => {
      const x = rng(1, _rW), y = rng(1, _rH);
      const affected = getAdjacentCells(x, y, cells);
      affected.forEach(c => {
        c.structure = null;
        const k = kingdoms.find(k => k.id === c.kingdomId);
        if (k) { k.stats.military = clamp(k.stats.military - rng(5, 15), 0, 100); k.stats.happiness = clamp(k.stats.happiness - 10, 0, 100); }
      });
      const ids = [...new Set(affected.map(c => c.kingdomId).filter(Boolean))] as string[];
      events.push(makeEvent(turn, 'disaster', `A massive earthquake strikes near (${x},${y}), causing widespread destruction!`, ids));
    },
    // Migration/population boom
    () => {
      const k = kingdoms[rng(0, kingdoms.length-1)];
      const gain = rng(200, 800);
      k.stats.population += gain;
      events.push(makeEvent(turn, 'general', `A wave of migrants swells ${k.name}'s population by ${gain.toLocaleString()}.`, [k.id]));
    },
    // Drought
    () => {
      const k = kingdoms[rng(0, kingdoms.length-1)];
      k.resources.food = Math.max(0, k.resources.food - rng(40, 80));
      k.stats.happiness = clamp(k.stats.happiness - 10, 0, 100);
      events.push(makeEvent(turn, 'disaster', `A terrible drought strikes ${k.name}! Food stores shrink rapidly.`, [k.id]));
    },
    // Bandit raid
    () => {
      const k = kingdoms[rng(0, kingdoms.length-1)];
      const stolen = rng(10, 30);
      k.resources.gold = Math.max(0, k.resources.gold - stolen);
      k.stats.happiness = clamp(k.stats.happiness - 5, 0, 100);
      events.push(makeEvent(turn, 'general', `Bandits raid ${k.name}'s trade routes, stealing ${stolen} gold!`, [k.id]));
    },
  ];
  pool[rng(0, pool.length-1)]();
}

export function applyGodPower(state: GameState, power: string, x: number, y: number, targetKingdomId?: string): Partial<GameState> {
  const cells: Cell[][] = state.cells.map(row => row.map(c => ({ ...c, resources: { ...c.resources } })));
  const kingdoms: Kingdom[] = state.kingdoms.map(k => ({
    ...k, stats: { ...k.stats }, resources: { ...k.resources }, territory: [...k.territory],
    relations: k.relations.map(r => ({ ...r })), structures: { ...k.structures },
    personality: { ...k.personality }, memory: { ...k.memory }, prophecyBonus: k.prophecyBonus ? { ...k.prophecyBonus } : null,
  }));
  const newEvents: GameEvent[] = [];
  const cell = cells[y]?.[x];
  const adjCells = cell ? getAdjacentCells(x, y, cells) : [];
  const kingdomId = targetKingdomId || cell?.kingdomId;
  const kingdom = kingdoms.find(k => k.id === kingdomId);

  switch (power) {
    case 'spawn_resources':
      if (cell) {
        cell.resources.gold += 40; cell.resources.materials += 40;
        if (kingdom) { kingdom.resources.gold += 40; kingdom.resources.materials += 40; }
        newEvents.push(makeEvent(state.turn, 'god', `Divine riches are bestowed upon the land at (${x},${y})!`, kingdom ? [kingdom.id] : []));
      }
      break;
    case 'spawn_food':
      if (cell) {
        cell.resources.food += 80;
        if (kingdom) kingdom.resources.food += 80;
        newEvents.push(makeEvent(state.turn, 'god', `A divine miracle makes the land at (${x},${y}) extraordinarily fertile!`, kingdom ? [kingdom.id] : []));
      }
      break;
    case 'blessing':
      if (kingdom) {
        kingdom.stats.military = clamp(kingdom.stats.military + 20, 0, 100);
        kingdom.stats.economy = clamp(kingdom.stats.economy + 20, 0, 100);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness + 25, 0, 100);
        kingdom.stats.population = Math.floor(kingdom.stats.population * 1.15);
        kingdom.resources.gold += 50;
        newEvents.push(makeEvent(state.turn, 'god', `The gods descend to bless ${kingdom.name}! Their people weep with joy!`, [kingdom.id]));
      }
      break;
    case 'divine_army':
      if (kingdom) {
        kingdom.stats.military = clamp(kingdom.stats.military + 35, 0, 100);
        kingdom.structures.barracks = (kingdom.structures.barracks || 0) + 1;
        newEvents.push(makeEvent(state.turn, 'god', `A divine army materializes to serve ${kingdom.name}! Their military might surges!`, [kingdom.id]));
      }
      break;
    case 'divine_prophecy':
      if (kingdom) {
        const stats = ['military', 'economy', 'happiness', 'food'];
        const stat = stats[rng(0, stats.length-1)];
        kingdom.prophecyBonus = { stat, amount: 15, turnsLeft: 10 };
        newEvents.push(makeEvent(state.turn, 'god', `A divine prophecy blesses ${kingdom.name}! Their ${stat} will surge for 10 turns!`, [kingdom.id]));
      }
      break;
    case 'gold_rush':
      if (cell) {
        cell.resources.gold += 200;
        newEvents.push(makeEvent(state.turn, 'god', `A divine gold rush erupts at (${x},${y})! All kingdoms scramble toward the riches!`, []));
        kingdoms.filter(k => k.isAlive).forEach(k => {
          k.personality.greed = Math.min(100, k.personality.greed + 10);
        });
      }
      break;
    case 'curse':
      if (kingdom) {
        kingdom.stats.military = clamp(kingdom.stats.military - 25, 0, 100);
        kingdom.stats.economy = clamp(kingdom.stats.economy - 25, 0, 100);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness - 30, 0, 100);
        kingdom.stats.population = Math.floor(kingdom.stats.population * 0.8);
        newEvents.push(makeEvent(state.turn, 'god', `Divine wrath falls upon ${kingdom.name}! Darkness envelops their lands!`, [kingdom.id]));
      }
      break;
    case 'famine':
      if (kingdom) {
        kingdom.resources.food = 0;
        kingdom.stats.happiness = clamp(kingdom.stats.happiness - 35, 0, 100);
        kingdom.stats.population = Math.floor(kingdom.stats.population * 0.75);
        kingdom.territory.forEach(({ x, y }) => { cells[y][x].resources.food = 0; });
        newEvents.push(makeEvent(state.turn, 'god', `A divine famine devastates ${kingdom.name}! Their people starve by the thousands!`, [kingdom.id]));
      }
      break;
    case 'lightning_strike':
      if (cell) {
        cell.structure = null;
        if (kingdom) { kingdom.stats.military = clamp(kingdom.stats.military - 12, 0, 100); }
        newEvents.push(makeEvent(state.turn, 'god', `A divine lightning bolt obliterates the structures at (${x},${y})!`, kingdom ? [kingdom.id] : []));
      }
      break;
    case 'earthquake':
      adjCells.concat(cell ? [cell] : []).forEach(c => {
        c.structure = null; c.resources.food = Math.max(0, c.resources.food - 6);
        const k = kingdoms.find(k => k.id === c.kingdomId);
        if (k) { k.stats.happiness = clamp(k.stats.happiness - 15, 0, 100); k.stats.military = clamp(k.stats.military - 8, 0, 100); }
      });
      const eqIds = [...new Set([...adjCells, ...(cell ? [cell] : [])].map(c => c.kingdomId).filter(Boolean))] as string[];
      newEvents.push(makeEvent(state.turn, 'god', `A divine earthquake tears the earth open near (${x},${y})!`, eqIds));
      break;
    case 'wildfire':
      adjCells.slice(0, 7).forEach(c => {
        c.structure = null; c.resources.food = Math.max(0, c.resources.food - 10);
        const k = kingdoms.find(k => k.id === c.kingdomId);
        if (k) { k.stats.happiness = clamp(k.stats.happiness - 12, 0, 100); k.resources.food = Math.max(0, k.resources.food - 20); }
      });
      newEvents.push(makeEvent(state.turn, 'god', `A divine wildfire rampages through the region near (${x},${y})!`, []));
      break;
    case 'meteor':
      if (cell) {
        cell.structure = null; cell.biome = 'mountains';
        if (kingdom) {
          kingdom.territory = kingdom.territory.filter(t => !(t.x === x && t.y === y));
          kingdom.stats.happiness = clamp(kingdom.stats.happiness - 25, 0, 100);
          kingdom.stats.population = Math.floor(kingdom.stats.population * 0.85);
        }
        cell.kingdomId = null;
        adjCells.slice(0, 4).forEach(c => {
          c.structure = null;
          const k = kingdoms.find(k => k.id === c.kingdomId);
          if (k) { k.stats.happiness = clamp(k.stats.happiness - 12, 0, 100); k.stats.military = clamp(k.stats.military - 8, 0, 100); }
        });
        newEvents.push(makeEvent(state.turn, 'god', `A divine meteor obliterates (${x},${y}), leaving a crater of rubble!`, kingdom ? [kingdom.id] : []));
      }
      break;
    case 'plague':
      if (kingdom) {
        kingdom.stats.population = Math.floor(kingdom.stats.population * 0.6);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness - 35, 0, 100);
        kingdom.stats.economy = clamp(kingdom.stats.economy - 20, 0, 100);
        kingdom.stats.military = clamp(kingdom.stats.military - 15, 0, 100);
        newEvents.push(makeEvent(state.turn, 'god', `A divine plague is unleashed upon ${kingdom.name}! Thousands perish!`, [kingdom.id]));
      }
      break;
    case 'raze_city':
      if (cell) {
        cell.structure = null;
        if (kingdom) {
          const toRaze = kingdom.territory.slice(0, 5);
          toRaze.forEach(({ x, y }) => { cells[y][x].structure = null; });
          kingdom.structures = { farm: 0, barracks: 0, wall: 0, fortress: 0, town: 0, mine: 0, library: 0, market: 0, harbor: 0, temple: 0, watchtower: 0, palace: 0, workshop: 0 };
          kingdom.stats.happiness = clamp(kingdom.stats.happiness - 30, 0, 100);
          kingdom.stats.economy = clamp(kingdom.stats.economy - 25, 0, 100);
          newEvents.push(makeEvent(state.turn, 'god', `Divine fury razes all of ${kingdom.name}'s cities to ashes!`, [kingdom.id]));
        }
      }
      break;
    case 'peace_treaty':
      if (kingdom) {
        kingdoms.forEach(k => {
          if (k.id !== kingdom.id) {
            const rel = k.relations.find(r => r.kingdomId === kingdom.id);
            if (rel?.status === 'enemy') {
              rel.status = 'neutral'; rel.trustLevel = 35; rel.atWarSince = 0;
              const kRel = kingdom.relations.find(r => r.kingdomId === k.id);
              if (kRel) { kRel.status = 'neutral'; kRel.trustLevel = 35; kRel.atWarSince = 0; }
              newEvents.push(makeEvent(state.turn, 'god', `By divine decree, ${kingdom.name} and ${k.name} must lay down their arms!`, [kingdom.id, k.id]));
            }
          }
        });
      }
      break;
    case 'inspire_war':
      if (kingdom) {
        const others = kingdoms.filter(k => k.id !== kingdom.id && k.isAlive);
        if (others.length > 0) {
          const weakest = others.sort((a, b) => powerScore(a) - powerScore(b))[0];
          setRelation(kingdom, weakest.id, { status: 'enemy', trustLevel: 5, atWarSince: 0 });
          setRelation(weakest, kingdom.id, { status: 'enemy', trustLevel: 5, atWarSince: 0 });
          kingdom.stats.military = clamp(kingdom.stats.military + 15, 0, 100);
          kingdom.personality.aggression = Math.min(100, kingdom.personality.aggression + 20);
          newEvents.push(makeEvent(state.turn, 'god', `Divine fury fills ${kingdom.name} with bloodlust! They declare war on ${weakest.name}!`, [kingdom.id, weakest.id]));
        }
      }
      break;
    case 'insurrection':
      if (kingdom) {
        const lost = rng(2, Math.min(5, kingdom.territory.length - 1));
        for (let i = 0; i < lost; i++) {
          if (kingdom.territory.length > 2) {
            const idx = rng(0, kingdom.territory.length - 1);
            const t = kingdom.territory.splice(idx, 1)[0];
            cells[t.y][t.x].kingdomId = null;
          }
        }
        kingdom.stats.military = clamp(kingdom.stats.military - 30, 0, 100);
        kingdom.stats.population = Math.floor(kingdom.stats.population * 0.8);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness - 40, 0, 100);
        newEvents.push(makeEvent(state.turn, 'god', `A devastating civil war erupts in ${kingdom.name}! The kingdom tears itself apart!`, [kingdom.id]));
      }
      break;
    case 'terraform_plains':
      if (cell) {
        cell.biome = 'plains';
        cell.resources = { food: 5, gold: 2, materials: 2 };
        newEvents.push(makeEvent(state.turn, 'god', `Divine power transforms (${x},${y}) into fertile plains!`, []));
      }
      break;
    case 'raise_mountains':
      adjCells.slice(0, 3).concat(cell ? [cell] : []).forEach(c => {
        if (c.biome !== 'water') {
          c.biome = 'mountains';
          c.structure = null;
          if (c.kingdomId) {
            const k = kingdoms.find(k => k.id === c.kingdomId);
            if (k) {
              k.territory = k.territory.filter(t => !(t.x === c.x && t.y === c.y));
              k.stats.happiness = clamp(k.stats.happiness - 5, 0, 100);
            }
            c.kingdomId = null;
          }
        }
      });
      newEvents.push(makeEvent(state.turn, 'god', `Mountains rise from the earth near (${x},${y}), reshaping the world!`, []));
      break;
    case 'summon_beast':
      if (cell && cell.biome !== 'water') {
        cells[y][x].hasCreature = true;
        newEvents.push(makeEvent(state.turn, 'god', `A terrible creature is summoned near (${x},${y})! It raids nearby kingdoms!`, []));
      }
      break;
    case 'spawn_kingdom':
      if (cell && cell.biome !== 'water' && !cell.kingdomId) {
        const names = ['Valdris', 'Morveth', 'Sunhaven', 'Drakshire', 'Ironpeak', 'Crystalmere', 'Ashveil', 'Stormgate', 'Golvrath', 'Emberholt'];
        const traits: KingdomTrait[] = ['aggressive', 'peaceful', 'merchant', 'scholarly', 'expansionist', 'militarist'];
        const colors = ['#ff6b35', '#c0392b', '#8e44ad', '#16a085', '#d35400', '#2980b9'];
        const symbols = ['🌟', '⚔', '🏹', '🛡', '🔱', '🌊'];
        const trait = traits[rng(0, traits.length-1)];
        const name = names[rng(0, names.length-1)];
        const color = colors[rng(0, colors.length-1)];
        const symbol = symbols[rng(0, symbols.length-1)];
        const newKingdom: Kingdom = {
          id: `k-${Date.now()}`, name, color, symbol, trait,
          personality: generatePersonality(trait),
          memory: { attackedBy: [], helpedBy: [], betrayedBy: [], tributePaidTo: [] },
          stats: { population: 1200, military: 25, economy: 35, happiness: 65, technology: 15, culture: 5 },
          resources: { food: 120, gold: 60, materials: 60 },
          territory: [{ x, y }], capitalX: x, capitalY: y, relations: [], isAlive: true, turnsAlive: 0,
          structures: { farm: 1, barracks: 0, wall: 0, fortress: 0, town: 0, mine: 0, library: 0, market: 0, harbor: 0, temple: 0, watchtower: 0, palace: 0, workshop: 0 },
          pendingActions: [], prophecyBonus: null, divineShield: 0,
        };
        kingdoms.forEach(k => {
          if (k.isAlive) {
            k.relations.push({ kingdomId: newKingdom.id, status: 'neutral', trustLevel: 50, pact: 'none', pactTurnsLeft: 0, tributeGold: 0, atWarSince: 0 });
            newKingdom.relations.push({ kingdomId: k.id, status: 'neutral', trustLevel: 50, pact: 'none', pactTurnsLeft: 0, tributeGold: 0, atWarSince: 0 });
          }
        });
        kingdoms.push(newKingdom);
        cell.kingdomId = newKingdom.id; cell.isCapital = true;
        newEvents.push(makeEvent(state.turn, 'god', `By divine will, the Kingdom of ${name} rises! Their ${trait} nature will shape their destiny.`, [newKingdom.id]));
      }
      break;

    case 'divine_shield':
      if (kingdom) {
        kingdom.divineShield = 15;
        kingdom.stats.happiness = clamp(kingdom.stats.happiness + 15, 0, 100);
        newEvents.push(makeEvent(state.turn, 'god', `A divine aegis descends on ${kingdom.name}! For 15 turns they are shielded from war!`, [kingdom.id]));
      }
      break;

    case 'golden_age':
      if (kingdom) {
        kingdom.stats.economy  = clamp(kingdom.stats.economy  + 30, 0, 100);
        kingdom.stats.happiness= clamp(kingdom.stats.happiness+ 25, 0, 100);
        kingdom.stats.culture  = clamp(kingdom.stats.culture  + 20, 0, 100);
        kingdom.resources.gold += 120;
        kingdom.resources.food += 80;
        kingdom.stats.population = Math.floor(kingdom.stats.population * 1.2);
        newEvents.push(makeEvent(state.turn, 'god', `A Golden Age descends upon ${kingdom.name}! Culture and prosperity flourish!`, [kingdom.id]));
      }
      break;

    case 'age_of_heroes':
      if (kingdom) {
        kingdom.stats.military  = clamp(kingdom.stats.military  + 45, 0, 100);
        kingdom.stats.culture   = clamp(kingdom.stats.culture   + 15, 0, 100);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness + 10, 0, 100);
        kingdom.structures.barracks = (kingdom.structures.barracks || 0) + 2;
        newEvents.push(makeEvent(state.turn, 'god', `Legendary heroes arise in ${kingdom.name}! Their armies become unstoppable!`, [kingdom.id]));
      }
      break;

    case 'mass_migration':
      if (kingdom) {
        const migrants = rng(800, 2500);
        kingdom.stats.population += migrants;
        kingdom.resources.food = Math.max(0, kingdom.resources.food - 30);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness - 5, 0, 100);
        newEvents.push(makeEvent(state.turn, 'god', `${migrants.toLocaleString()} settlers flood into ${kingdom.name} by divine guidance!`, [kingdom.id]));
      }
      break;

    case 'flood':
      if (cell) {
        const toFlood = [cell, ...adjCells.slice(0, 5)];
        toFlood.forEach(c => {
          if (c.biome !== 'mountains') {
            c.structure = null;
            c.isRuins = false;
            const oldBiome = c.biome;
            c.biome = 'water';
            if (c.kingdomId) {
              const k = kingdoms.find(k => k.id === c.kingdomId);
              if (k) {
                k.territory = k.territory.filter(t => !(t.x === c.x && t.y === c.y));
                k.stats.happiness = clamp(k.stats.happiness - 12, 0, 100);
                k.stats.population = Math.floor(k.stats.population * (oldBiome === 'plains' ? 0.88 : 0.95));
              }
              c.kingdomId = null;
            }
          }
        });
        const affIds = [...new Set(toFlood.map(c => c.kingdomId).filter(Boolean))] as string[];
        newEvents.push(makeEvent(state.turn, 'god', `A divine flood submerges the lands near (${x},${y})! Kingdoms are swept away!`, affIds));
      }
      break;

    case 'volcano':
      if (cell) {
        const blast = [cell, ...adjCells];
        blast.forEach((c, idx) => {
          c.structure = null;
          c.isRuins = false;
          c.biome = idx === 0 ? 'volcanic' : (chance(0.5) ? 'volcanic' : 'mountains');
          c.resources = { food: 0, gold: idx < 3 ? rng(4, 8) : rng(2, 5), materials: rng(5, 10) };
          if (c.kingdomId) {
            const k = kingdoms.find(k => k.id === c.kingdomId);
            if (k) {
              k.territory = k.territory.filter(t => !(t.x === c.x && t.y === c.y));
              k.stats.population = Math.floor(k.stats.population * 0.7);
              k.stats.happiness = clamp(k.stats.happiness - 40, 0, 100);
              k.stats.military = clamp(k.stats.military - 25, 0, 100);
            }
            c.kingdomId = null;
          }
        });
        const volIds = [...new Set(blast.map(c => c.kingdomId).filter(Boolean))] as string[];
        newEvents.push(makeEvent(state.turn, 'god', `A volcano erupts at (${x},${y})! Lava engulfs everything for miles around!`, volIds));
      }
      break;

    case 'corruption':
      if (kingdom) {
        kingdom.personality.loyalty    = Math.max(0, kingdom.personality.loyalty    - 30);
        kingdom.personality.aggression = Math.min(100, kingdom.personality.aggression + 25);
        kingdom.stats.economy   = clamp(kingdom.stats.economy   - 20, 0, 100);
        kingdom.stats.happiness = clamp(kingdom.stats.happiness - 25, 0, 100);
        const others = kingdoms.filter(k => k.id !== kingdom.id && k.isAlive);
        if (others.length > 0) {
          const target = others[rng(0, others.length - 1)];
          setRelation(kingdom, target.id, { status: 'enemy', trustLevel: 5, atWarSince: 0 });
          setRelation(target, kingdom.id, { status: 'enemy', trustLevel: 5, atWarSince: 0 });
        }
        newEvents.push(makeEvent(state.turn, 'god', `Dark forces corrupt ${kingdom.name}'s leadership! Civil strife and new wars erupt!`, [kingdom.id]));
      }
      break;

    case 'time_warp':
      kingdoms.filter(k => k.isAlive).forEach(k => {
        k.resources.food      = Math.max(0, k.resources.food      + rng(-20, 40));
        k.resources.gold     += rng(10, 50);
        k.resources.materials+= rng(5, 30);
        k.stats.population   += rng(100, 600);
        k.stats.technology    = clamp(k.stats.technology + rng(1, 5), 0, 100);
        k.stats.culture       = clamp(k.stats.culture    + rng(1, 4), 0, 100);
        k.turnsAlive         += 8;
        if (k.prophecyBonus) k.prophecyBonus.turnsLeft = Math.max(0, k.prophecyBonus.turnsLeft - 8);
        if (k.divineShield > 0) k.divineShield = Math.max(0, k.divineShield - 8);
      });
      newEvents.push(makeEvent(state.turn, 'god', `The gods warp time itself — 8 turns pass in an instant!`, []));
      break;

    case 'divine_betrayal':
      if (kingdom) {
        let broke = 0;
        kingdoms.forEach(k => {
          if (k.id === kingdom.id) return;
          const r1 = k.relations.find(r => r.kingdomId === kingdom.id);
          const r2 = kingdom.relations.find(r => r.kingdomId === k.id);
          if (r1 && r1.pact !== 'none') {
            r1.pact = 'none'; r1.pactTurnsLeft = 0; r1.trustLevel = Math.max(0, r1.trustLevel - 30);
            if (r2) { r2.pact = 'none'; r2.pactTurnsLeft = 0; r2.trustLevel = Math.max(0, r2.trustLevel - 30); }
            broke++;
          }
        });
        kingdom.personality.loyalty = Math.max(0, kingdom.personality.loyalty - 20);
        newEvents.push(makeEvent(state.turn, 'god', `Divine treachery strikes ${kingdom.name}! ${broke} pacts shattered — allies become strangers!`, [kingdom.id]));
      }
      break;

    case 'create_ruins':
      if (cell && !cell.isCapital) {
        cell.isRuins = true;
        cell.structure = null;
        cell.kingdomId = null;
        cell.resources.gold += rng(80, 200);
        cell.resources.materials += rng(60, 150);
        cell.resources.food += rng(20, 60);
        if (cell.biome === 'water') cell.biome = 'plains';
        newEvents.push(makeEvent(state.turn, 'god', `Ancient ruins rise at (${x},${y})! Kingdoms race to excavate their treasures!`, []));
      }
      break;

    case 'convert_biome': {
      if (cell) {
        const biomes: Array<'plains' | 'forest' | 'desert' | 'tundra' | 'swamp'> = ['plains', 'forest', 'desert', 'tundra', 'swamp'];
        const newBiome = biomes[rng(0, biomes.length - 1)];
        cell.biome = newBiome;
        cell.resources = {
          food:      newBiome === 'plains' ? 5 : newBiome === 'forest' ? 3 : newBiome === 'swamp' ? 3 : 1,
          gold:      newBiome === 'desert' ? 6 : 2,
          materials: newBiome === 'forest' ? 5 : newBiome === 'swamp' ? 4 : 2,
        };
        newEvents.push(makeEvent(state.turn, 'god', `Divine power reshapes (${x},${y}) into ${newBiome}!`, []));
      }
      break;
    }

    case 'ice_storm': {
      const iceTargets = [cell, ...adjCells].filter(c => c && c.biome !== 'water');
      iceTargets.forEach(c => {
        c.biome = 'tundra';
        c.structure = null;
        c.resources.food = Math.max(0, c.resources.food - 4);
        const k = kingdoms.find(k => k.id === c.kingdomId);
        if (k) {
          k.stats.happiness = clamp(k.stats.happiness - 10, 0, 100);
          k.resources.food = Math.max(0, k.resources.food - 25);
        }
      });
      const iceIds = [...new Set(iceTargets.map(c => c.kingdomId).filter(Boolean))] as string[];
      newEvents.push(makeEvent(state.turn, 'god', `A divine ice storm descends near (${x},${y})! The land freezes and crops wither!`, iceIds));
      break;
    }

    case 'purify': {
      if (kingdom) {
        kingdoms.forEach(k => {
          if (k.id !== kingdom.id) {
            const rel = k.relations.find(r => r.kingdomId === kingdom.id);
            if (rel?.status === 'enemy') {
              rel.status = 'neutral'; rel.trustLevel = 40; rel.atWarSince = 0;
              const kRel = kingdom.relations.find(r => r.kingdomId === k.id);
              if (kRel) { kRel.status = 'neutral'; kRel.trustLevel = 40; kRel.atWarSince = 0; }
            }
          }
        });
        kingdom.stats.happiness = clamp(kingdom.stats.happiness + 30, 0, 100);
        kingdom.stats.economy   = clamp(kingdom.stats.economy   + 10, 0, 100);
        if (cell) cell.hasCreature = false;
        adjCells.forEach(c => { c.hasCreature = false; });
        newEvents.push(makeEvent(state.turn, 'god', `Divine light purifies ${kingdom.name}! Wars end and the land is cleansed of evil!`, [kingdom.id]));
      }
      break;
    }

    case 'fortify': {
      if (kingdom) {
        const tiles = kingdom.territory.slice(0, 8);
        tiles.forEach(({ x: tx, y: ty }) => {
          const c = cells[ty][tx];
          if (!c.isCapital && !c.structure) {
            c.structure = chance(0.5) ? 'wall' : 'watchtower';
          }
        });
        kingdom.structures.wall       = (kingdom.structures.wall       || 0) + 3;
        kingdom.structures.watchtower = (kingdom.structures.watchtower || 0) + 2;
        kingdom.stats.military = clamp(kingdom.stats.military + 20, 0, 100);
        newEvents.push(makeEvent(state.turn, 'god', `Divine power raises walls across ${kingdom.name}! Their defenses become legendary!`, [kingdom.id]));
      }
      break;
    }

    case 'miracle_growth': {
      if (kingdom) {
        const H = cells.length, W = cells[0]?.length ?? 0;
        const unclaimed: Cell[] = [];
        for (let gy = 0; gy < H; gy++) {
          for (let gx = 0; gx < W; gx++) {
            const c = cells[gy][gx];
            if (!c.kingdomId && c.biome !== 'water' && c.biome !== 'mountains') {
              const near = kingdom.territory.some(t => {
                const dx = t.x - gx, dy = t.y - gy;
                return Math.sqrt(dx*dx + dy*dy) <= 3;
              });
              if (near) unclaimed.push(c);
            }
          }
        }
        const toGrow = unclaimed.sort(() => Math.random() - 0.5).slice(0, rng(4, 6));
        toGrow.forEach(c => {
          c.kingdomId = kingdom.id;
          kingdom.territory.push({ x: c.x, y: c.y });
        });
        newEvents.push(makeEvent(state.turn, 'god', `Divine mandate expands ${kingdom.name}'s borders by ${toGrow.length} tiles!`, [kingdom.id]));
      }
      break;
    }

    case 'storm': {
      const allLand: Cell[] = [];
      cells.forEach(row => row.forEach(c => { if (c.biome !== 'water') allLand.push(c); }));
      const stormTargets = allLand.sort(() => Math.random() - 0.5).slice(0, 5);
      stormTargets.forEach(c => {
        c.structure = null;
        const k = kingdoms.find(k => k.id === c.kingdomId);
        if (k) { k.stats.military = clamp(k.stats.military - 8, 0, 100); k.stats.happiness = clamp(k.stats.happiness - 6, 0, 100); }
      });
      const stormKingdoms = [...new Set(stormTargets.map(c => c.kingdomId).filter(Boolean))] as string[];
      newEvents.push(makeEvent(state.turn, 'god', `A divine storm rages across the world! Lightning strikes 5 random territories!`, stormKingdoms));
      break;
    }

    case 'banish': {
      if (kingdom) {
        kingdom.territory.forEach(({ x: tx, y: ty }) => {
          cells[ty][tx].kingdomId = null;
          cells[ty][tx].isCapital = false;
        });
        kingdom.territory = [];
        kingdom.isAlive = false;
        kingdoms.forEach(k => {
          k.relations = k.relations.filter(r => r.kingdomId !== kingdom.id);
        });
        newEvents.push(makeEvent(state.turn, 'god', `By divine decree, ${kingdom.name} is banished from existence! Their lands are freed!`, []));
      }
      break;
    }
  }

  return { cells, kingdoms, events: [...newEvents, ...state.events].slice(0, 200) };
}
