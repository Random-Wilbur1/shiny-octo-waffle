import { useGameStore } from '../engine/gameStore';
import { TRAIT_DESCRIPTIONS } from '../engine/constants';
import type { Kingdom } from '../engine/types';

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ marginBottom: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
        <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 55%)', letterSpacing: '0.05em' }}>{label}</span>
        <span style={{ fontSize: '10px', color: 'hsl(45, 30%, 80%)', fontWeight: 600 }}>{Math.round(value)}</span>
      </div>
      <div className="stat-bar">
        <div
          className="stat-bar-fill"
          style={{ width: `${Math.min(100, value)}%`, background: color }}
        />
      </div>
    </div>
  );
}

function KingdomCard({ kingdom, isSelected, onClick }: { kingdom: Kingdom; isSelected: boolean; onClick: () => void }) {
  const allyCount = kingdom.relations.filter(r => r.status === 'ally').length;
  const enemyCount = kingdom.relations.filter(r => r.status === 'enemy').length;

  return (
    <div
      onClick={onClick}
      style={{
        background: isSelected ? `${kingdom.color}15` : 'hsl(220, 15%, 14%)',
        border: `1px solid ${isSelected ? kingdom.color + '60' : 'hsl(220, 15%, 20%)'}`,
        borderRadius: '8px',
        padding: '12px',
        cursor: 'pointer',
        marginBottom: '8px',
        transition: 'all 0.15s',
        opacity: kingdom.isAlive ? 1 : 0.5,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
        <div style={{
          width: '36px', height: '36px', borderRadius: '50%', background: kingdom.color,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0,
        }}>
          {kingdom.symbol}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, color: 'hsl(45, 30%, 90%)', fontSize: '14px' }}>
            {kingdom.name}
            {!kingdom.isAlive && <span style={{ color: 'hsl(0, 60%, 50%)', fontSize: '11px', marginLeft: '6px' }}>(FALLEN)</span>}
          </div>
          <div style={{ color: 'hsl(45, 15%, 55%)', fontSize: '11px', textTransform: 'capitalize' }}>
            {kingdom.trait} · {kingdom.territory.length} territories · Turn {kingdom.turnsAlive}
          </div>
        </div>
      </div>

      {isSelected && (
        <>
          <StatBar label="Population" value={(kingdom.stats.population / 1000)} color="#22c55e" />
          <StatBar label="Military" value={kingdom.stats.military} color="#ef4444" />
          <StatBar label="Economy" value={kingdom.stats.economy} color="#f59e0b" />
          <StatBar label="Happiness" value={kingdom.stats.happiness} color="#3b82f6" />
          <StatBar label="Technology" value={kingdom.stats.technology} color="#a855f7" />

          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginTop: '10px',
          }}>
            {(['food', 'gold', 'materials'] as const).map(res => (
              <div key={res} style={{
                background: 'hsl(220, 15%, 10%)', borderRadius: '6px', padding: '6px 8px', textAlign: 'center',
              }}>
                <div style={{ fontSize: '14px', marginBottom: '2px' }}>
                  {res === 'food' ? '🌾' : res === 'gold' ? '💰' : '🪨'}
                </div>
                <div style={{ fontSize: '10px', color: 'hsl(45, 30%, 80%)', fontWeight: 600 }}>
                  {Math.round(kingdom.resources[res])}
                </div>
                <div style={{ fontSize: '9px', color: 'hsl(45, 15%, 45%)', textTransform: 'capitalize' }}>{res}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '10px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {allyCount > 0 && (
              <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e' }}>
                🤝 {allyCount} {allyCount === 1 ? 'ally' : 'allies'}
              </span>
            )}
            {enemyCount > 0 && (
              <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
                ⚔ {enemyCount} {enemyCount === 1 ? 'enemy' : 'enemies'}
              </span>
            )}
          </div>

          {Object.entries(kingdom.structures).some(([_, v]) => v > 0) && (
            <div style={{ marginTop: '10px' }}>
              <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 45%)', marginBottom: '6px', letterSpacing: '0.05em' }}>STRUCTURES</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {Object.entries(kingdom.structures).map(([type, count]) => {
                  if (count === 0) return null;
                  const emojis: Record<string, string> = {
                    farm: '🌾', barracks: '⚔', wall: '🧱', town: '🏘', mine: '⛏', library: '📚', market: '🏪',
                  };
                  return (
                    <span key={type} style={{
                      fontSize: '10px', padding: '2px 6px', borderRadius: '3px',
                      background: 'hsl(220, 15%, 18%)', color: 'hsl(45, 30%, 75%)',
                    }}>
                      {emojis[type]} {count}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{
            marginTop: '10px', padding: '6px 8px', background: 'hsl(220, 15%, 10%)',
            borderRadius: '5px', fontSize: '10px', color: 'hsl(45, 15%, 45%)',
          }}>
            {TRAIT_DESCRIPTIONS[kingdom.trait]}
          </div>
        </>
      )}

      {!isSelected && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { label: `👥 ${Math.round(kingdom.stats.population / 100) / 10}K`, color: '#22c55e' },
            { label: `⚔ ${Math.round(kingdom.stats.military)}`, color: '#ef4444' },
            { label: `💰 ${Math.round(kingdom.stats.economy)}`, color: '#f59e0b' },
          ].map(badge => (
            <span key={badge.label} style={{
              fontSize: '10px', padding: '2px 5px', borderRadius: '3px',
              background: badge.color + '15', color: badge.color,
            }}>
              {badge.label}
            </span>
          ))}
          {enemyCount > 0 && (
            <span style={{ fontSize: '10px', padding: '2px 5px', borderRadius: '3px', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
              🗡 WAR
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
          <KingdomCard
            key={k.id}
            kingdom={k}
            isSelected={selectedKingdomId === k.id}
            onClick={() => selectKingdom(selectedKingdomId === k.id ? null : k.id)}
          />
        ))}
        {fallen.length > 0 && (
          <>
            <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 35%)', letterSpacing: '0.08em', padding: '8px 4px 4px', borderTop: '1px solid hsl(220, 15%, 18%)', marginTop: '4px' }}>
              FALLEN KINGDOMS
            </div>
            {fallen.map(k => (
              <KingdomCard
                key={k.id}
                kingdom={k}
                isSelected={selectedKingdomId === k.id}
                onClick={() => selectKingdom(selectedKingdomId === k.id ? null : k.id)}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
