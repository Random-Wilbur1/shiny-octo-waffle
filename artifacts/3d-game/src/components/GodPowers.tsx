import { useGameStore } from '../engine/gameStore';
import { GOD_POWERS } from '../engine/constants';

export function GodPowers() {
  const { activePower, setActivePower, kingdoms } = useGameStore();

  const blesspowers = GOD_POWERS.filter(p => p.category === 'bless');
  const smitePowers = GOD_POWERS.filter(p => p.category === 'smite');
  const chaosPowers = GOD_POWERS.filter(p => p.category === 'chaos');

  const renderGroup = (title: string, color: string, powers: typeof GOD_POWERS[number][]) => (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ fontSize: '10px', color, letterSpacing: '0.08em', fontWeight: 700, marginBottom: '6px' }}>{title}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
        {powers.map(p => (
          <button
            key={p.id}
            className={`god-power-btn ${activePower === p.id ? 'active' : ''}`}
            onClick={() => setActivePower(activePower === p.id ? null : p.id as any)}
            title={p.description}
          >
            <span style={{ fontSize: '18px' }}>{p.icon}</span>
            <span style={{ fontSize: '9px', lineHeight: 1.2, fontFamily: 'Georgia, serif' }}>{p.name}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '10px 12px', borderBottom: '1px solid hsl(220, 15%, 20%)' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'hsl(45, 50%, 70%)', letterSpacing: '0.08em' }}>
          GOD POWERS
        </span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
        {activePower && (
          <div style={{
            marginBottom: '12px', padding: '8px 10px',
            background: 'rgba(251, 191, 36, 0.1)', border: '1px solid rgba(251, 191, 36, 0.3)',
            borderRadius: '6px', fontSize: '11px', color: 'hsl(40, 80%, 75%)',
          }}>
            ⚡ Click on the map to use this power. Click again to cancel.
          </div>
        )}
        {renderGroup('DIVINE BLESSINGS', 'hsl(120, 50%, 55%)', blesspowers)}
        {renderGroup('DIVINE WRATH', 'hsl(0, 60%, 55%)', smitePowers)}
        {renderGroup('CHAOS', 'hsl(280, 60%, 65%)', chaosPowers)}

        <div style={{
          marginTop: '8px', padding: '8px', background: 'hsl(220, 15%, 12%)',
          borderRadius: '6px', fontSize: '10px', color: 'hsl(45, 15%, 45%)',
          lineHeight: 1.5,
        }}>
          <strong style={{ color: 'hsl(45, 15%, 55%)' }}>How to use:</strong> Select a power above, then click on any cell on the map. Some powers affect the kingdom that owns that territory.
        </div>
      </div>
    </div>
  );
}
