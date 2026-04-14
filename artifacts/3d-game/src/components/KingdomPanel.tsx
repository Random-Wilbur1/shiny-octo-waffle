import { useGameStore } from '../engine/gameStore';
import { TRAIT_DESCRIPTIONS } from '../engine/constants';
import type { Kingdom } from '../engine/types';

function StatBar({ label, value, color, max = 100 }: { label: string; value: number; color: string; max?: number }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ marginBottom: '7px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
        <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 55%)', letterSpacing: '0.05em' }}>{label}</span>
        <span style={{ fontSize: '10px', color: 'hsl(45, 30%, 80%)', fontWeight: 600 }}>{Math.round(value)}</span>
      </div>
      <div className="stat-bar">
        <div className="stat-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

function PersonalityDot({ label, value }: { label: string; value: number }) {
  const hue = value > 66 ? 0 : value > 33 ? 40 : 120;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '3px' }}>
      <div style={{ width: '52px', fontSize: '9px', color: 'hsl(45, 15%, 50%)', flexShrink: 0 }}>{label}</div>
      <div style={{ flex: 1, height: '4px', background: 'hsl(220, 15%, 18%)', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: `hsl(${hue}, 60%, 50%)`, borderRadius: '2px', transition: 'width 0.3s' }} />
      </div>
      <div style={{ fontSize: '9px', color: 'hsl(45, 15%, 45%)', width: '22px', textAlign: 'right' }}>{value}</div>
    </div>
  );
}

function KingdomCard({ kingdom, isSelected, onClick }: { kingdom: Kingdom; isSelected: boolean; onClick: () => void }) {
  const allyCount = kingdom.relations.filter(r => r.status === 'ally').length;
  const enemyCount = kingdom.relations.filter(r => r.status === 'enemy').length;
  const vassalCount = kingdom.relations.filter(r => r.status === 'vassal').length;
  const tradeCount = kingdom.relations.filter(r => r.pact === 'trade' && r.pactTurnsLeft > 0).length;
  const napCount = kingdom.relations.filter(r => r.pact === 'non_aggression' && r.pactTurnsLeft > 0).length;
  const defCount = kingdom.relations.filter(r => r.pact === 'defensive' && r.pactTurnsLeft > 0).length;
  const isVassal = kingdom.relations.some(r => r.status === 'vassal');

  const structEmojis: Record<string, string> = {
    farm: '🌾', barracks: '⚔', wall: '🧱', fortress: '🏯', town: '🏘', mine: '⛏', library: '📚', market: '🏪', harbor: '⚓',
  };

  return (
    <div
      onClick={onClick}
      style={{
        background: isSelected ? `${kingdom.color}12` : 'hsl(220, 15%, 13%)',
        border: `1px solid ${isSelected ? kingdom.color + '55' : 'hsl(220, 15%, 20%)'}`,
        borderRadius: '8px', padding: '11px', cursor: 'pointer', marginBottom: '7px',
        transition: 'all 0.15s', opacity: kingdom.isAlive ? 1 : 0.45,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: isSelected ? '12px' : '8px' }}>
        <div style={{
          width: '34px', height: '34px', borderRadius: '50%', background: kingdom.color,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px', flexShrink: 0,
        }}>
          {kingdom.symbol}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: 'hsl(45, 30%, 90%)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            {kingdom.name}
            {!kingdom.isAlive && <span style={{ color: '#ef4444', fontSize: '10px' }}>(FALLEN)</span>}
            {isVassal && <span style={{ color: '#f59e0b', fontSize: '10px' }}>VASSAL</span>}
            {kingdom.prophecyBonus && <span style={{ fontSize: '12px' }} title={`Prophecy: +${kingdom.prophecyBonus.amount} ${kingdom.prophecyBonus.stat} (${kingdom.prophecyBonus.turnsLeft} turns)`}>🔮</span>}
          </div>
          <div style={{ color: 'hsl(45, 15%, 50%)', fontSize: '10px', textTransform: 'capitalize', marginTop: '1px' }}>
            {kingdom.trait} · {kingdom.territory.length} tiles · T{kingdom.turnsAlive}
          </div>
        </div>
      </div>

      {isSelected ? (
        <>
          <StatBar label="POPULATION" value={kingdom.stats.population / 1000} color="#22c55e" max={200} />
          <StatBar label="MILITARY" value={kingdom.stats.military} color="#ef4444" />
          <StatBar label="ECONOMY" value={kingdom.stats.economy} color="#f59e0b" />
          <StatBar label="HAPPINESS" value={kingdom.stats.happiness} color="#3b82f6" />
          <StatBar label="TECHNOLOGY" value={kingdom.stats.technology} color="#a855f7" />
          <StatBar label="CULTURE" value={kingdom.stats.culture} color="#ec4899" />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5px', marginTop: '10px', marginBottom: '10px' }}>
            {(['food', 'gold', 'materials'] as const).map(res => (
              <div key={res} style={{ background: 'hsl(220, 15%, 10%)', borderRadius: '5px', padding: '5px 6px', textAlign: 'center' }}>
                <div style={{ fontSize: '13px', marginBottom: '1px' }}>{res === 'food' ? '🌾' : res === 'gold' ? '💰' : '🪨'}</div>
                <div style={{ fontSize: '10px', color: 'hsl(45, 30%, 80%)', fontWeight: 600 }}>{Math.round(kingdom.resources[res])}</div>
                <div style={{ fontSize: '9px', color: 'hsl(45, 15%, 40%)', textTransform: 'capitalize' }}>{res}</div>
              </div>
            ))}
          </div>

          <div style={{ marginBottom: '10px' }}>
            <div style={{ fontSize: '10px', color: 'hsl(45, 50%, 60%)', letterSpacing: '0.07em', fontWeight: 700, marginBottom: '5px' }}>PERSONALITY</div>
            <PersonalityDot label="Aggression" value={kingdom.personality.aggression} />
            <PersonalityDot label="Diplomacy" value={kingdom.personality.diplomacy} />
            <PersonalityDot label="Greed" value={kingdom.personality.greed} />
            <PersonalityDot label="Loyalty" value={kingdom.personality.loyalty} />
            <PersonalityDot label="Cunning" value={kingdom.personality.cunning} />
            <PersonalityDot label="Paranoia" value={kingdom.personality.paranoia} />
          </div>

          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '8px' }}>
            {allyCount > 0 && (
              <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e' }}>
                🤝 {allyCount} {allyCount === 1 ? 'ally' : 'allies'}
              </span>
            )}
            {enemyCount > 0 && (
              <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' }}>
                ⚔ {enemyCount} at war
              </span>
            )}
            {vassalCount > 0 && (
              <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b' }}>
                👑 {vassalCount} vassal{vassalCount > 1 ? 's' : ''}
              </span>
            )}
            {tradeCount > 0 && (
              <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(59, 130, 246, 0.12)', color: '#60a5fa' }}>
                💱 {tradeCount} trade
              </span>
            )}
            {napCount > 0 && (
              <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(168, 85, 247, 0.12)', color: '#a855f7' }}>
                📜 {napCount} NAP
              </span>
            )}
            {defCount > 0 && (
              <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(52, 211, 153, 0.12)', color: '#34d399' }}>
                🛡 {defCount} defense pact
              </span>
            )}
          </div>

          {Object.entries(kingdom.structures).some(([_, v]) => v > 0) && (
            <div style={{ marginBottom: '8px' }}>
              <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 40%)', marginBottom: '5px', letterSpacing: '0.05em' }}>STRUCTURES</div>
              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                {Object.entries(kingdom.structures).map(([type, count]) => count > 0 ? (
                  <span key={type} style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'hsl(220, 15%, 18%)', color: 'hsl(45, 30%, 70%)' }}>
                    {structEmojis[type] || '🏗'} {count}
                  </span>
                ) : null)}
              </div>
            </div>
          )}

          {kingdom.prophecyBonus && (
            <div style={{ padding: '6px 8px', background: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '5px', fontSize: '10px', color: '#c084fc', marginBottom: '8px' }}>
              🔮 Prophecy: +{kingdom.prophecyBonus.amount} {kingdom.prophecyBonus.stat} · {kingdom.prophecyBonus.turnsLeft} turns remaining
            </div>
          )}

          <div style={{ padding: '6px 8px', background: 'hsl(220, 15%, 10%)', borderRadius: '5px', fontSize: '10px', color: 'hsl(45, 15%, 45%)' }}>
            {TRAIT_DESCRIPTIONS[kingdom.trait]}
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
          {[
            { label: `👥 ${(Math.round(kingdom.stats.population / 100) / 10).toFixed(1)}K`, color: '#22c55e' },
            { label: `⚔ ${Math.round(kingdom.stats.military)}`, color: '#ef4444' },
            { label: `💰 ${Math.round(kingdom.stats.economy)}`, color: '#f59e0b' },
          ].map(b => (
            <span key={b.label} style={{ fontSize: '10px', padding: '2px 5px', borderRadius: '3px', background: b.color + '15', color: b.color }}>
              {b.label}
            </span>
          ))}
          {enemyCount > 0 && (
            <span style={{ fontSize: '10px', padding: '2px 5px', borderRadius: '3px', background: 'rgba(239,68,68,0.15)', color: '#ef4444' }}>
              🗡 WAR
            </span>
          )}
          {vassalCount > 0 && (
            <span style={{ fontSize: '10px', padding: '2px 5px', borderRadius: '3px', background: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>
              👑 OVERLORD
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function KingdomPanel() {
  const { kingdoms, selectedKingdomId, selectKingdom } = useGameStore();
  const alive = kingdoms.filter(k => k.isAlive);
  const fallen = kingdoms.filter(k => !k.isAlive);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '10px 12px', borderBottom: '1px solid hsl(220, 15%, 20%)' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'hsl(45, 50%, 70%)', letterSpacing: '0.08em' }}>
          KINGDOMS ({alive.length} active)
        </span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
        {alive.map(k => (
          <KingdomCard key={k.id} kingdom={k} isSelected={selectedKingdomId === k.id}
            onClick={() => selectKingdom(selectedKingdomId === k.id ? null : k.id)} />
        ))}
        {fallen.length > 0 && (
          <>
            <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 30%)', letterSpacing: '0.08em', padding: '8px 4px 4px', borderTop: '1px solid hsl(220, 15%, 18%)', marginTop: '4px' }}>
              FALLEN KINGDOMS
            </div>
            {fallen.map(k => (
              <KingdomCard key={k.id} kingdom={k} isSelected={selectedKingdomId === k.id}
                onClick={() => selectKingdom(selectedKingdomId === k.id ? null : k.id)} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
