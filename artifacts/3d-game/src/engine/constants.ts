import type { Biome, KingdomTrait } from './types';

export const BIOME_COLORS: Record<Biome, string> = {
  plains: '#4a7c3f',
  forest: '#2d5a27',
  mountains: '#7a6a5a',
  water: '#1a4a6b',
  desert: '#8b7355',
  tundra: '#6b7b8b',
};

export const BIOME_RESOURCE_BONUS: Record<Biome, { food: number; gold: number; materials: number }> = {
  plains: { food: 3, gold: 1, materials: 1 },
  forest: { food: 1, gold: 1, materials: 4 },
  mountains: { food: 0, gold: 4, materials: 7 },
  water: { food: 2, gold: 2, materials: 0 },
  desert: { food: 0, gold: 5, materials: 1 },
  tundra: { food: 1, gold: 1, materials: 2 },
};

export const BIOME_EXPANSION_COST: Record<Biome, number> = {
  plains: 5,
  forest: 8,
  mountains: 35,
  water: 999,
  desert: 12,
  tundra: 10,
};

export const BIOME_MIN_TECH: Record<Biome, number> = {
  plains: 0,
  forest: 0,
  mountains: 20,
  water: 999,
  desert: 5,
  tundra: 10,
};

export const MOUNTAIN_DEFENSE_BONUS = 0.45;

export const TRAIT_DESCRIPTIONS: Record<KingdomTrait, string> = {
  aggressive: 'Warmongering and quick to attack. Builds barracks first.',
  peaceful: 'Avoids conflict. Thrives on happiness and economy.',
  merchant: 'Masters of trade. Seeks trade agreements over wars.',
  scholarly: 'Technology-driven. Unlocks mountain crossing early.',
  expansionist: 'Hungers for land. Rapidly claims territories.',
  isolationist: 'Shuns outsiders. Exceptional internal growth.',
  militarist: 'Pure war machine. Devastating in combat but poor at diplomacy.',
  diplomatic: 'Master diplomats. Builds complex webs of alliances and pacts.',
};

export const KINGDOM_COLORS = [
  '#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6',
  '#1abc9c', '#e67e22', '#e91e63', '#00bcd4', '#8bc34a',
  '#ff6b35', '#c0392b',
];

export const KINGDOM_SYMBOLS = ['⚔', '🏰', '⭐', '🌙', '🔥', '💎', '🦅', '🐉', '⚡', '🌊', '🔱', '🛡'];

export const DEFAULT_KINGDOMS = [
  { name: 'Arkon', trait: 'aggressive' as KingdomTrait, color: '#e74c3c', symbol: '⚔' },
  { name: 'Velmir', trait: 'merchant' as KingdomTrait, color: '#3498db', symbol: '💎' },
  { name: 'Norvia', trait: 'peaceful' as KingdomTrait, color: '#2ecc71', symbol: '🌙' },
  { name: 'Eldoria', trait: 'scholarly' as KingdomTrait, color: '#f39c12', symbol: '⭐' },
  { name: 'Thorne', trait: 'expansionist' as KingdomTrait, color: '#9b59b6', symbol: '🦅' },
];

export const MAP_WIDTH = 32;
export const MAP_HEIGHT = 22;

export const TICK_SPEEDS: Record<number, number> = {
  1: 3000,
  2: 1500,
  3: 600,
  4: 250,
  5: 80,
};

export const GOD_POWERS = [
  { id: 'spawn_resources', name: 'Bestow Riches', icon: '💰', description: 'Grant gold and materials to a region', category: 'bless' },
  { id: 'spawn_food', name: 'Fertile Land', icon: '🌾', description: 'Bless a region with abundant food', category: 'bless' },
  { id: 'blessing', name: 'Divine Blessing', icon: '✨', description: 'Boost all stats of a kingdom', category: 'bless' },
  { id: 'peace_treaty', name: 'Enforce Peace', icon: '🕊', description: 'Force kingdoms to stop fighting', category: 'bless' },
  { id: 'divine_army', name: 'Divine Army', icon: '⚔', description: 'Grant a kingdom a powerful military surge', category: 'bless' },
  { id: 'divine_prophecy', name: 'Prophecy', icon: '🔮', description: 'Give a kingdom a stat blessing for 10 turns', category: 'bless' },
  { id: 'gold_rush', name: 'Gold Rush', icon: '🏅', description: 'Trigger a gold rush everyone races toward', category: 'bless' },
  { id: 'lightning_strike', name: 'Lightning', icon: '⚡', description: 'Destroy structures in a region', category: 'smite' },
  { id: 'earthquake', name: 'Earthquake', icon: '🌋', description: 'Devastate a region and surroundings', category: 'smite' },
  { id: 'wildfire', name: 'Wildfire', icon: '🔥', description: 'Spread fire across several tiles', category: 'smite' },
  { id: 'meteor', name: 'Meteor Strike', icon: '☄', description: 'Obliterate a region entirely', category: 'smite' },
  { id: 'plague', name: 'Plague', icon: '☠', description: 'Decimate a kingdom\'s population', category: 'smite' },
  { id: 'curse', name: 'Divine Curse', icon: '🩸', description: 'Weaken all stats of a kingdom', category: 'smite' },
  { id: 'famine', name: 'Famine', icon: '🌵', description: 'Cause starvation across a kingdom', category: 'smite' },
  { id: 'raze_city', name: 'Raze City', icon: '💥', description: 'Obliterate all structures in a territory', category: 'smite' },
  { id: 'inspire_war', name: 'Stoke Conflict', icon: '🗡', description: 'Incite a kingdom to declare war', category: 'chaos' },
  { id: 'spawn_kingdom', name: 'New Kingdom', icon: '🏰', description: 'Spawn a new kingdom on a tile', category: 'chaos' },
  { id: 'terraform_plains', name: 'Terraform', icon: '🌿', description: 'Convert a region to fertile plains', category: 'chaos' },
  { id: 'raise_mountains', name: 'Raise Mountains', icon: '🗻', description: 'Create impassable mountain obstacles', category: 'chaos' },
  { id: 'insurrection', name: 'Insurrection', icon: '✊', description: 'Trigger a violent civil war in a kingdom', category: 'chaos' },
  { id: 'summon_beast', name: 'Summon Beast', icon: '🐉', description: 'Spawn a creature that raids nearby lands', category: 'chaos' },
] as const;
