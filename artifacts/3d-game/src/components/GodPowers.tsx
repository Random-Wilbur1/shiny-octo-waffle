import { useGameStore } from '../engine/gameStore';
import { GOD_POWERS } from '../engine/constants';
import type { GodPower, StructureType } from '../engine/types';

const ALL_STRUCTURES: { id: StructureType; icon: string; name: string; desc: string }[] = [
  { id: 'farm',       icon: '🌾', name: 'Farm',        desc: 'Boosts food production. Best on plains & forest.' },
  { id: 'barracks',   icon: '⚔',  name: 'Barracks',    desc: 'Trains soldiers, raises military power each turn.' },
  { id: 'wall',       icon: '🧱', name: 'Wall',         desc: 'Defensive barrier, reduces combat losses.' },
  { id: 'fortress',   icon: '🏯', name: 'Fortress',     desc: 'Heavy fortification, large defense bonus.' },
  { id: 'town',       icon: '🏘', name: 'Town',         desc: 'Raises happiness and attracts population.' },
  { id: 'mine',       icon: '⛏',  name: 'Mine',         desc: 'Extracts gold & materials. Best on mountains.' },
  { id: 'library',    icon: '📚', name: 'Library',      desc: 'Accelerates technology and culture growth.' },
  { id: 'market',     icon: '🏪', name: 'Market',       desc: 'Generates gold income and trade bonuses.' },
  { id: 'harbor',     icon: '⚓', name: 'Harbor',       desc: 'Enables sea trade. Must be near water.' },
  { id: 'temple',     icon: '🛕', name: 'Temple',       desc: 'Raises culture and happiness for peaceful realms.' },
  { id: 'watchtower', icon: '🗼', name: 'Watchtower',   desc: 'Provides early warning of enemy movements.' },
  { id: 'palace',     icon: '🏛', name: 'Palace',       desc: 'Grand seat of power, huge happiness & culture bonus.' },
  { id: 'workshop',   icon: '🔨', name: 'Workshop',     desc: 'Improves production and technology research speed.' },
];

const POWER_DETAILS: Record<string, string> = {
  spawn_resources:  'Grant 40 gold & materials to a region and its owner.',
  spawn_food:       'Bless a region with 80 units of food.',
  blessing:         "Raise a kingdom's stats and population by a surge of divine favor.",
  divine_army:      'Spawn a divine army for a kingdom, spiking military power.',
  divine_prophecy:  'Grant a kingdom a random stat bonus lasting 10 turns.',
  gold_rush:        'Flood a tile with gold, driving all kingdoms toward it with greed.',
  peace_treaty:     'Force all wars involving a kingdom to end immediately.',
  lightning_strike: 'Destroy all structures on a tile.',
  earthquake:       'Devastate a tile and all neighbors, destroying structures.',
  wildfire:         'Burn across multiple tiles, destroying structures and food.',
  meteor:           'Obliterate a tile, converting it to mountains and damaging neighbors.',
  plague:           "A disease kills 40% of a kingdom's population and weakens them.",
  curse:            'Slash all stats of a kingdom by divine punishment.',
  famine:           'Drain all food from a kingdom, causing mass starvation.',
  raze_city:        'Obliterate every structure in a kingdom.',
  inspire_war:      'Fill a kingdom with war-lust; it attacks the weakest neighbor.',
  spawn_kingdom:    'Birth a new kingdom on an empty tile with a random trait.',
  terraform_plains: 'Transform a tile into fertile plains.',
  raise_mountains:  'Force mountains up across a tile and neighbors, blocking movement.',
  insurrection:     'Trigger a violent civil war, tearing the kingdom apart from within.',
  summon_beast:     'Summon a creature that raids nearby territories each turn.',
  divine_shield:    'Protect a kingdom from all wars for 15 turns. Blue glow marks the capital.',
  golden_age:       'Usher in prosperity — economy, happiness, culture, and population all surge.',
  age_of_heroes:    'Legendary heroes lead the armies (+45 military, 2 barracks, +culture).',
  mass_migration:   'Thousands of settlers flood into a kingdom, swelling its population.',
  flood:            'Submerge a tile and neighbors under water, destroying all structures.',
  volcano:          'Erupt a volcano — lava obliterates the region, leaving volcanic rock.',
  corruption:       'Corrupt the leadership — loyalty crashes, wars ignite, economy falters.',
  time_warp:        'Warp time — 8 turns of growth and decay happen in an instant.',
  divine_betrayal:  "Shatter all of a kingdom's pacts — allies become strangers, trust crumbles.",
  create_ruins:     'Raise ancient ruins overflowing with gold, materials, and food.',
  convert_biome:    'Randomly reshape a tile into a new biome with different resources.',
  ice_storm:        'Freeze a tile and its neighbors into tundra, blocking expansion and starving nearby kingdoms.',
  purify:           'End all wars for a kingdom, remove nearby creatures, and restore their happiness and faith.',
  fortify:          'Raise walls and watchtowers across a kingdom\'s territory — makes them nearly impenetrable.',
  miracle_growth:   'Claim 4–6 unclaimed tiles for a kingdom by divine mandate, instantly expanding their borders.',
  storm:            'A divine storm strikes 5 random land tiles with lightning, destroying structures across the world.',
  banish:           'Banish a kingdom from existence — their lands become unclaimed, their armies dissolve.',
};

export function GodPowers() {
  const { activePower, setActivePower, placeStructure, setPlaceStructure } = useGameStore();

  const groups = [
    { title: 'DIVINE BLESSINGS', color: '#4ade80', category: 'bless' },
    { title: 'DIVINE WRATH',     color: '#f87171', category: 'smite' },
    { title: 'CHAOS & CREATION', color: '#c084fc', category: 'chaos' },
  ] as const;

  const activePowerData = GOD_POWERS.find(p => p.id === activePower);

  return (
    <div>
      <div style={{ padding: '10px 12px', borderBottom: '1px solid hsl(220, 15%, 20%)', position: 'sticky', top: 0, background: 'hsl(220, 18%, 10%)', zIndex: 2 }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'hsl(45, 50%, 70%)', letterSpacing: '0.08em' }}>
          GOD POWERS
        </span>
        <span style={{ marginLeft: '8px', fontSize: '9px', color: 'hsl(45, 15%, 40%)' }}>
          {GOD_POWERS.length} powers
        </span>
      </div>

      <div style={{ padding: '10px' }}>
        {activePower && activePowerData && (
          <div style={{
            marginBottom: '12px', padding: '10px',
            background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.3)',
            borderRadius: '7px',
          }}>
            <div style={{ fontSize: '13px', color: 'hsl(40,90%,75%)', fontWeight: 700, marginBottom: '4px' }}>
              {activePowerData.icon} {activePowerData.name} — ACTIVE
            </div>
            <div style={{ fontSize: '10px', color: 'hsl(40,60%,65%)', lineHeight: 1.5, marginBottom: '6px' }}>
              {POWER_DETAILS[activePower] || activePowerData.description}
            </div>
            <div style={{ fontSize: '10px', color: 'hsl(40,40%,55%)' }}>
              ↗ Click on the map to use · Click the button again to cancel
            </div>
          </div>
        )}

        {groups.map(({ title, color, category }) => {
          const powers = GOD_POWERS.filter(p => p.category === category);
          return (
            <div key={category} style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '10px', color, letterSpacing: '0.08em', fontWeight: 700, marginBottom: '7px', borderBottom: `1px solid ${color}25`, paddingBottom: '4px' }}>
                {title} <span style={{ opacity: 0.6 }}>({powers.length})</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                {powers.map(p => {
                  const isActive = activePower === p.id;
                  return (
                    <button
                      key={p.id}
                      className={`god-power-btn ${isActive ? 'active' : ''}`}
                      onClick={() => setActivePower(isActive ? null : p.id as GodPower)}
                      title={POWER_DETAILS[p.id] || p.description}
                      style={{
                        borderColor: isActive ? color : undefined,
                        background: isActive ? `${color}18` : undefined,
                      }}
                    >
                      <span style={{ fontSize: '17px', lineHeight: 1 }}>{p.icon}</span>
                      <span style={{ fontSize: '9px', lineHeight: 1.2, fontFamily: 'Georgia, serif', color: isActive ? color : undefined }}>
                        {p.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div style={{
          marginTop: '4px', padding: '8px 10px', background: 'hsl(220, 15%, 12%)',
          borderRadius: '6px', fontSize: '10px', color: 'hsl(45, 15%, 40%)', lineHeight: 1.6,
        }}>
          <strong style={{ color: 'hsl(45, 15%, 55%)' }}>How to use:</strong> Select a power, then click any tile. Powers targeting a <em>kingdom</em> affect whoever owns that tile. Hover any button for details.
        </div>

        <div style={{ marginTop: '16px', marginBottom: '6px' }}>
          <div style={{ fontSize: '10px', color: '#60a5fa', letterSpacing: '0.08em', fontWeight: 700, marginBottom: '7px', borderBottom: '1px solid #60a5fa25', paddingBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px', position: 'sticky', top: '33px', background: 'hsl(220, 18%, 10%)', zIndex: 1 }}>
            🔨 PLACE STRUCTURES
            {placeStructure && (
              <button onClick={() => setPlaceStructure(null)}
                style={{ marginLeft: 'auto', background: 'rgba(96,165,250,0.15)', border: '1px solid #60a5fa55', color: '#60a5fa', borderRadius: '4px', fontSize: '9px', padding: '2px 6px', cursor: 'pointer', fontWeight: 600 }}>
                CANCEL
              </button>
            )}
          </div>

          {placeStructure && (
            <div style={{ marginBottom: '8px', padding: '8px 10px', background: 'rgba(96,165,250,0.08)', border: '1px solid rgba(96,165,250,0.25)', borderRadius: '7px' }}>
              <div style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 700, marginBottom: '3px' }}>
                {ALL_STRUCTURES.find(s => s.id === placeStructure)?.icon} {ALL_STRUCTURES.find(s => s.id === placeStructure)?.name} — PLACING
              </div>
              <div style={{ fontSize: '10px', color: 'hsl(220,15%,55%)', lineHeight: 1.5, marginBottom: '4px' }}>
                {ALL_STRUCTURES.find(s => s.id === placeStructure)?.desc}
              </div>
              <div style={{ fontSize: '10px', color: 'hsl(220,15%,45%)' }}>
                ↗ Click any land tile · Click Cancel to stop
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
            {ALL_STRUCTURES.map(s => {
              const isActive = placeStructure === s.id;
              return (
                <button
                  key={s.id}
                  className={`god-power-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setPlaceStructure(isActive ? null : s.id)}
                  title={s.desc}
                  style={{
                    borderColor: isActive ? '#60a5fa' : undefined,
                    background: isActive ? 'rgba(96,165,250,0.15)' : undefined,
                  }}
                >
                  <span style={{ fontSize: '17px', lineHeight: 1 }}>{s.icon}</span>
                  <span style={{ fontSize: '9px', lineHeight: 1.2, fontFamily: 'Georgia, serif', color: isActive ? '#93c5fd' : undefined }}>
                    {s.name}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: '6px', fontSize: '9px', color: 'hsl(45, 10%, 35%)', lineHeight: 1.5 }}>
            Structures placed on a kingdom's tile are counted in their buildings and affect their economy each turn. Harbors can only go on water-adjacent tiles.
          </div>
        </div>
      </div>
    </div>
  );
}

