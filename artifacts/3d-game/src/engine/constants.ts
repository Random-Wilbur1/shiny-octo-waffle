import type { Biome, KingdomTrait } from './types';

export const BIOME_COLORS: Record<Biome, string> = {
  plains: '#4a7c3f',
  forest: '#2d5a27',
  mountains: '#6b5b4e',
  water: '#1a4a6b',
  desert: '#8b7355',
  tundra: '#6b7b8b',
};

export const BIOME_RESOURCE_BONUS: Record<Biome, { food: number; gold: number; materials: number }> = {
  plains: { food: 3, gold: 1, materials: 1 },
  forest: { food: 1, gold: 1, materials: 4 },
  mountains: { food: 0, gold: 3, materials: 5 },
  water: { food: 2, gold: 2, materials: 0 },
  desert: { food: 0, gold: 4, materials: 1 },
  tundra: { food: 1, gold: 1, materials: 2 },
};

export const BIOME_EXPANSION_COST: Record<Biome, number> = {
  plains: 5,
  forest: 8,
  mountains: 15,
  water: 20,
  desert: 12,
  tundra: 10,
};

export const TRAIT_DESCRIPTIONS: Record<KingdomTrait, string> = {
  aggressive: 'Quick to declare war, strong military growth',
  peaceful: 'Avoids conflict, high happiness and economy',
  merchant: 'Focuses on trade and gold accumulation',
  scholarly: 'Advances technology faster, builds libraries',
  expansionist: 'Rapidly claims new territory',
  isolationist: 'Avoids diplomacy, strong internal growth',
};

export const KINGDOM_COLORS = [
  '#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6',
  '#1abc9c', '#e67e22', '#e91e63', '#00bcd4', '#8bc34a',
];

export const KINGDOM_SYMBOLS = ['⚔', '🏰', '⭐', '🌙', '🔥', '💎', '🦅', '🐉', '⚡', '🌊'];

export const DEFAULT_KINGDOMS = [
  { name: 'Arkon', trait: 'aggressive' as KingdomTrait, color: '#e74c3c', symbol: '⚔' },
  { name: 'Velmir', trait: 'merchant' as KingdomTrait, color: '#3498db', symbol: '💎' },
  { name: 'Norvia', trait: 'peaceful' as KingdomTrait, color: '#2ecc71', symbol: '🌙' },
  { name: 'Eldoria', trait: 'scholarly' as KingdomTrait, color: '#f39c12', symbol: '⭐' },
  { name: 'Thorne', trait: 'expansionist' as KingdomTrait, color: '#9b59b6', symbol: '🦅' },
];

export const MAP_WIDTH = 30;
export const MAP_HEIGHT = 20;

export const TICK_SPEEDS: Record<number, number> = {
  1: 3000,
  2: 1500,
  3: 700,
  4: 300,
  5: 100,
};

export const GOD_POWERS = [
  { id: 'spawn_resources', name: 'Bestow Riches', icon: '💰', description: 'Grant gold and materials to a region', category: 'bless' },
  { id: 'spawn_food', name: 'Fertile Land', icon: '🌾', description: 'Bless a region with abundant food', category: 'bless' },
  { id: 'blessing', name: 'Divine Blessing', icon: '✨', description: 'Boost all stats of a kingdom', category: 'bless' },
  { id: 'peace_treaty', name: 'Enforced Peace', icon: '🕊', description: 'Force two kingdoms to stop fighting', category: 'bless' },
  { id: 'lightning_strike', name: 'Lightning', icon: '⚡', description: 'Destroy a region\'s structures', category: 'smite' },
  { id: 'earthquake', name: 'Earthquake', icon: '🌋', description: 'Devastate a region and surroundings', category: 'smite' },
  { id: 'wildfire', name: 'Wildfire', icon: '🔥', description: 'Spread fire across several tiles', category: 'smite' },
  { id: 'meteor', name: 'Meteor Strike', icon: '☄', description: 'Obliterate a region entirely', category: 'smite' },
  { id: 'plague', name: 'Plague', icon: '☠', description: 'Reduce population of a kingdom', category: 'smite' },
  { id: 'curse', name: 'Divine Curse', icon: '🩸', description: 'Weaken all stats of a kingdom', category: 'smite' },
  { id: 'inspire_war', name: 'Stoke Conflict', icon: '🗡', description: 'Incite a kingdom to declare war', category: 'chaos' },
  { id: 'spawn_kingdom', name: 'New Kingdom', icon: '🏰', description: 'Spawn a new kingdom on a tile', category: 'chaos' },
] as const;
