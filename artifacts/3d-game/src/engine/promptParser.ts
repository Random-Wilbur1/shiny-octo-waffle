import type { KingdomPersonality } from './types';

interface PromptSignal {
  keywords: string[];
  dimension: keyof KingdomPersonality;
  direction: 'high' | 'low';
  weight: number;
}

const SIGNALS: PromptSignal[] = [
  // Aggression — high
  { keywords: ['aggressive', 'war', 'attack', 'conquer', 'dominate', 'invade', 'militaristic', 'bloodthirsty', 'violent', 'hostile', 'belligerent', 'warmonger', 'battle', 'fight', 'crush', 'destroy', 'kill'], dimension: 'aggression', direction: 'high', weight: 1 },
  // Aggression — low
  { keywords: ['peaceful', 'peace', 'pacifist', 'non-violent', 'gentle', 'avoid conflict', 'avoid war', 'dovish', 'harmless', 'tranquil', 'calm', 'serene', 'no war', 'not fight'], dimension: 'aggression', direction: 'low', weight: 1 },
  // Diplomacy — high
  { keywords: ['diplomatic', 'diplomacy', 'alliance', 'ally', 'friends', 'partner', 'cooperate', 'treaties', 'agreements', 'pacts', 'negotiate', 'collaborate', 'friendly', 'sociable', 'outgoing'], dimension: 'diplomacy', direction: 'high', weight: 1 },
  // Diplomacy — low
  { keywords: ['isolationist', 'alone', 'isolated', 'solitary', 'avoid agreement', 'avoid treaty', 'avoid alliance', 'no agreement', 'no treaty', 'no alliance', 'least agreement', 'minimum agreement', 'fewest agreement', 'no deal', 'unilateral', 'self-sufficient', 'independent', 'reclusive'], dimension: 'diplomacy', direction: 'low', weight: 1.5 },
  // Greed — high
  { keywords: ['greedy', 'gold', 'rich', 'wealth', 'merchant', 'hoard', 'treasure', 'money', 'gold-hungry', 'profit', 'trade', 'economic', 'commerce'], dimension: 'greed', direction: 'high', weight: 1 },
  // Greed — low
  { keywords: ['generous', 'selfless', 'give', 'charitable', 'poor', 'modest', 'simple'], dimension: 'greed', direction: 'low', weight: 1 },
  // Loyalty — high
  { keywords: ['loyal', 'honor', 'honorable', 'faithful', 'trustworthy', 'reliable', 'keep promise', 'keep word', 'stand by', 'steadfast', 'committed'], dimension: 'loyalty', direction: 'high', weight: 1 },
  // Loyalty — low
  { keywords: ['cunning', 'betray', 'deceive', 'backstab', 'treacherous', 'dishonest', 'manipulate', 'break treaty', 'break promise', 'disloyal', 'shifty', 'untrustworthy'], dimension: 'loyalty', direction: 'low', weight: 1 },
  // Cunning — high
  { keywords: ['cunning', 'sly', 'strategic', 'clever', 'shrewd', 'manipulative', 'deceptive', 'tactical', 'scheming', 'calculating', 'political'], dimension: 'cunning', direction: 'high', weight: 1 },
  // Cunning — low
  { keywords: ['honest', 'straightforward', 'blunt', 'naive', 'simple', 'direct', 'transparent'], dimension: 'cunning', direction: 'low', weight: 1 },
  // Paranoia — high
  { keywords: ['paranoid', 'suspicious', 'defensive', 'wary', 'cautious', 'distrustful', 'fearful', 'fortress', 'guard', 'protect', 'shield', 'walls'], dimension: 'paranoia', direction: 'high', weight: 1 },
  // Paranoia — low
  { keywords: ['trusting', 'open', 'welcoming', 'friendly', 'naive', 'carefree', 'relaxed', 'confident', 'bold'], dimension: 'paranoia', direction: 'low', weight: 1 },
];

export interface ParsedPrompt {
  personality: Partial<KingdomPersonality>;
  summary: { dimension: string; label: string; value: number; reason: string }[];
  hasContent: boolean;
}

export function parsePromptToPersonality(prompt: string): ParsedPrompt {
  if (!prompt.trim()) return { personality: {}, summary: [], hasContent: false };

  const lower = prompt.toLowerCase();
  const scores: Record<keyof KingdomPersonality, { score: number; matches: string[] }> = {
    aggression: { score: 0, matches: [] },
    diplomacy:  { score: 0, matches: [] },
    greed:      { score: 0, matches: [] },
    loyalty:    { score: 0, matches: [] },
    cunning:    { score: 0, matches: [] },
    paranoia:   { score: 0, matches: [] },
  };

  for (const signal of SIGNALS) {
    for (const kw of signal.keywords) {
      if (lower.includes(kw)) {
        const dim = scores[signal.dimension];
        const delta = signal.direction === 'high' ? 25 * signal.weight : -25 * signal.weight;
        dim.score += delta;
        if (!dim.matches.includes(kw)) dim.matches.push(kw);
      }
    }
  }

  const personality: Partial<KingdomPersonality> = {};
  const summary: ParsedPrompt['summary'] = [];

  const labels: Record<keyof KingdomPersonality, string> = {
    aggression: 'Aggression',
    diplomacy: 'Diplomacy',
    greed: 'Greed',
    loyalty: 'Loyalty',
    cunning: 'Cunning',
    paranoia: 'Paranoia',
  };

  for (const [dim, { score, matches }] of Object.entries(scores) as [keyof KingdomPersonality, { score: number; matches: string[] }][]) {
    if (matches.length === 0) continue;

    const base = 50;
    const final = Math.max(5, Math.min(95, base + score));
    personality[dim] = Math.round(final);

    const level = final >= 75 ? 'Very high' : final >= 60 ? 'High' : final <= 25 ? 'Very low' : final <= 40 ? 'Low' : 'Moderate';
    summary.push({
      dimension: dim,
      label: labels[dim],
      value: Math.round(final),
      reason: `${level} — detected: "${matches.slice(0, 2).join('", "')}"`,
    });
  }

  return { personality, summary, hasContent: summary.length > 0 };
}

export function describePersonality(p: Partial<KingdomPersonality>): string {
  const parts: string[] = [];
  if (p.aggression !== undefined) parts.push(p.aggression < 30 ? 'avoids conflict' : p.aggression > 70 ? 'highly aggressive' : 'moderately aggressive');
  if (p.diplomacy !== undefined) parts.push(p.diplomacy < 30 ? 'shuns agreements' : p.diplomacy > 70 ? 'seeks alliances' : 'selective diplomat');
  if (p.greed !== undefined) parts.push(p.greed > 70 ? 'gold-hungry' : p.greed < 30 ? 'not materialistic' : '');
  if (p.loyalty !== undefined) parts.push(p.loyalty > 70 ? 'deeply loyal' : p.loyalty < 30 ? 'prone to betrayal' : '');
  if (p.cunning !== undefined) parts.push(p.cunning > 70 ? 'highly cunning' : p.cunning < 30 ? 'straightforward' : '');
  if (p.paranoia !== undefined) parts.push(p.paranoia > 70 ? 'highly defensive' : p.paranoia < 30 ? 'openly trusting' : '');
  return parts.filter(Boolean).join(', ');
}
