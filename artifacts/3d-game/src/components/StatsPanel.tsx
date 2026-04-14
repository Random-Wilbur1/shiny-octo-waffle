import { useGameStore } from '../engine/gameStore';

function MiniBar({ value, color }: { value: number; color: string }) {
  return (
    <div style={{ height: '4px', background: 'hsl(220, 15%, 20%)', borderRadius: '2px', overflow: 'hidden', flex: 1 }}>
      <div style={{ height: '100%', width: `${Math.min(100, value)}%`, background: color, borderRadius: '2px', transition: 'width 0.5s ease' }} />
    </div>
  );
}

export function StatsPanel() {
  const { kingdoms, turn, events } = useGameStore();

  const alive = kingdoms.filter(k => k.isAlive);
  if (alive.length === 0) return null;

  const totalPop = alive.reduce((s, k) => s + k.stats.population, 0);
  const avgMilitary = alive.reduce((s, k) => s + k.stats.military, 0) / alive.length;
  const avgEconomy = alive.reduce((s, k) => s + k.stats.economy, 0) / alive.length;
  const avgHappiness = alive.reduce((s, k) => s + k.stats.happiness, 0) / alive.length;

  const wars = events.filter(e => e.type === 'war' && e.turn > turn - 5);
  const recentWars = [...new Set(wars.flatMap(e => e.kingdomIds))];

  const alliances = alive.reduce((count, k) => {
    return count + k.relations.filter(r => r.status === 'ally').length;
  }, 0) / 2;

  const enemies = alive.reduce((count, k) => {
    return count + k.relations.filter(r => r.status === 'enemy').length;
  }, 0) / 2;

  const tradeAgreements = alive.reduce((count, k) => {
    return count + k.relations.filter(r => r.pact === 'trade' && r.pactTurnsLeft > 0).length;
  }, 0) / 2;

  const defensePacts = alive.reduce((count, k) => {
    return count + k.relations.filter(r => r.pact === 'defensive' && r.pactTurnsLeft > 0).length;
  }, 0) / 2;

  const vassals = alive.reduce((count, k) => {
    return count + k.relations.filter(r => r.status === 'vassal').length;
  }, 0);

  const avgTech = alive.reduce((s, k) => s + k.stats.technology, 0) / alive.length;
  const avgCulture = alive.reduce((s, k) => s + k.stats.culture, 0) / alive.length;

  const mostPowerful = [...alive].sort((a, b) =>
    (b.stats.military + b.stats.economy + b.territory.length * 2) -
    (a.stats.military + a.stats.economy + a.territory.length * 2)
  )[0];

  const largest = [...alive].sort((a, b) => b.territory.length - a.territory.length)[0];

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '10px 12px', borderBottom: '1px solid hsl(220, 15%, 20%)' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'hsl(45, 50%, 70%)', letterSpacing: '0.08em' }}>
          WORLD STATISTICS
        </span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '14px' }}>
          {[
            { label: 'Turn', value: String(turn), color: 'hsl(45, 50%, 70%)' },
            { label: 'Kingdoms', value: `${alive.length}/${kingdoms.length}`, color: '#22c55e' },
            { label: 'World Pop.', value: `${Math.round(totalPop / 1000)}K`, color: '#3b82f6' },
            { label: 'Wars', value: String(Math.round(enemies)), color: '#ef4444' },
            { label: 'Alliances', value: String(Math.round(alliances)), color: '#4ade80' },
            { label: 'Trade Deals', value: String(Math.round(tradeAgreements)), color: '#60a5fa' },
            { label: 'Defense Pacts', value: String(Math.round(defensePacts)), color: '#34d399' },
            { label: 'Vassals', value: String(vassals), color: '#f59e0b' },
          ].map(stat => (
            <div key={stat.label} style={{
              background: 'hsl(220, 15%, 14%)', borderRadius: '6px', padding: '8px',
              textAlign: 'center',
            }}>
              <div style={{ fontSize: '16px', fontWeight: 700, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '9px', color: 'hsl(45, 15%, 45%)', marginTop: '2px' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ marginBottom: '14px' }}>
          <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 50%)', letterSpacing: '0.08em', marginBottom: '8px' }}>WORLD AVERAGES</div>
          {[
            { label: 'Military Power', value: avgMilitary, color: '#ef4444' },
            { label: 'Economy', value: avgEconomy, color: '#f59e0b' },
            { label: 'Happiness', value: avgHappiness, color: '#3b82f6' },
            { label: 'Technology', value: avgTech, color: '#a855f7' },
            { label: 'Culture', value: avgCulture, color: '#ec4899' },
          ].map(stat => (
            <div key={stat.label} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 55%)', width: '100px', flexShrink: 0 }}>{stat.label}</span>
              <MiniBar value={stat.value} color={stat.color} />
              <span style={{ fontSize: '10px', color: 'hsl(45, 30%, 75%)', width: '25px', textAlign: 'right' }}>{Math.round(stat.value)}</span>
            </div>
          ))}
        </div>

        {mostPowerful && (
          <div style={{ marginBottom: '14px' }}>
            <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 50%)', letterSpacing: '0.08em', marginBottom: '8px' }}>NOTABLE</div>
            <div style={{ display: 'grid', gap: '5px' }}>
              <div style={{ background: 'hsl(220, 15%, 14%)', borderRadius: '6px', padding: '8px 10px', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 50%)' }}>Most Powerful</span>
                <span style={{ fontSize: '10px', fontWeight: 700, color: mostPowerful.color }}>{mostPowerful.name}</span>
              </div>
              {largest && (
                <div style={{ background: 'hsl(220, 15%, 14%)', borderRadius: '6px', padding: '8px 10px', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 50%)' }}>Largest Territory</span>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: largest.color }}>{largest.name}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div>
          <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 50%)', letterSpacing: '0.08em', marginBottom: '8px' }}>KINGDOM RANKING</div>
          {[...alive].sort((a, b) => b.territory.length - a.territory.length).map((k, i) => {
            const power = Math.round((k.stats.military + k.stats.economy + k.territory.length * 2) / 3);
            return (
              <div key={k.id} style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '6px 0', borderBottom: '1px solid hsl(220, 15%, 16%)',
              }}>
                <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 40%)', width: '16px' }}>#{i + 1}</span>
                <div style={{
                  width: '18px', height: '18px', borderRadius: '50%', background: k.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', flexShrink: 0,
                }}>
                  {k.symbol}
                </div>
                <span style={{ fontSize: '11px', color: 'hsl(45, 30%, 85%)', flex: 1, fontWeight: 600 }}>{k.name}</span>
                <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 50%)' }}>⬡ {k.territory.length}</span>
                <span style={{ fontSize: '10px', color: '#f59e0b', fontWeight: 600 }}>{power}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
