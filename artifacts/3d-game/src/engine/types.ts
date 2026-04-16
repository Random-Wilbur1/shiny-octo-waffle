export type Biome = 'plains' | 'forest' | 'mountains' | 'water' | 'desert' | 'tundra';

export type KingdomTrait = 'aggressive' | 'peaceful' | 'merchant' | 'scholarly' | 'expansionist' | 'isolationist' | 'militarist' | 'diplomatic';

export type StructureType = 'farm' | 'barracks' | 'wall' | 'town' | 'mine' | 'library' | 'market' | 'fortress' | 'harbor';

export type EventType = 'war' | 'peace' | 'alliance' | 'betrayal' | 'disaster' | 'discovery' | 'rebellion' | 'god' | 'general' | 'diplomacy' | 'trade';

export type DiplomaticPact = 'none' | 'trade' | 'non_aggression' | 'defensive';

export type GodPower =
  | 'spawn_resources'
  | 'spawn_food'
  | 'lightning_strike'
  | 'earthquake'
  | 'wildfire'
  | 'meteor'
  | 'plague'
  | 'blessing'
  | 'curse'
  | 'peace_treaty'
  | 'inspire_war'
  | 'spawn_kingdom'
  | 'terraform_plains'
  | 'raise_mountains'
  | 'divine_army'
  | 'insurrection'
  | 'famine'
  | 'gold_rush'
  | 'summon_beast'
  | 'divine_prophecy'
  | 'raze_city';

export interface Cell {
  x: number;
  y: number;
  biome: Biome;
  kingdomId: string | null;
  structure: StructureType | null;
  resources: {
    food: number;
    gold: number;
    materials: number;
  };
  isCapital: boolean;
  hasCreature: boolean;
}

export interface Relation {
  kingdomId: string;
  status: 'ally' | 'neutral' | 'enemy' | 'vassal';
  trustLevel: number;
  pact: DiplomaticPact;
  pactTurnsLeft: number;
  tributeGold: number;
  atWarSince: number;
}

export interface KingdomPersonality {
  aggression: number;
  diplomacy: number;
  greed: number;
  loyalty: number;
  cunning: number;
  paranoia: number;
}

export interface KingdomMemory {
  attackedBy: string[];
  helpedBy: string[];
  betrayedBy: string[];
  tributePaidTo: string[];
}

export interface Kingdom {
  id: string;
  name: string;
  color: string;
  symbol: string;
  trait: KingdomTrait;
  personality: KingdomPersonality;
  memory: KingdomMemory;
  stats: {
    population: number;
    military: number;
    economy: number;
    happiness: number;
    technology: number;
    culture: number;
  };
  resources: {
    food: number;
    gold: number;
    materials: number;
  };
  territory: { x: number; y: number }[];
  capitalX: number;
  capitalY: number;
  relations: Relation[];
  isAlive: boolean;
  turnsAlive: number;
  structures: Record<StructureType, number>;
  pendingActions: string[];
  prophecyBonus: { stat: string; amount: number; turnsLeft: number } | null;
}

export interface GameEvent {
  id: string;
  turn: number;
  type: EventType;
  message: string;
  kingdomIds: string[];
  timestamp: Date;
}

export interface WorldConfig {
  worldName: string;
  mapWidth: number;
  mapHeight: number;
  kingdoms: KingdomConfig[];
}

export interface KingdomConfig {
  name: string;
  trait: KingdomTrait;
  color: string;
  symbol: string;
  startX: number;
  startY: number;
  behaviorPrompt?: string;
  personalityOverride?: Partial<KingdomPersonality>;
}

export interface GameState {
  config: WorldConfig;
  turn: number;
  cells: Cell[][];
  kingdoms: Kingdom[];
  events: GameEvent[];
  running: boolean;
  speed: number;
  selectedKingdomId: string | null;
  selectedCell: { x: number; y: number } | null;
  activePower: GodPower | null;
  mapSeed: number;
}
