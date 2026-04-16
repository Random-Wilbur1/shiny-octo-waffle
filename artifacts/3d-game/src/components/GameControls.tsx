import { useEffect, useRef } from 'react';
import { useGameStore, TICK_SPEEDS } from '../engine/gameStore';

export function GameControls({ compact = false }: { compact?: boolean }) {
  const { running, speed, turn, setRunning, setSpeed, tick, resetGame, config } = useGameStore();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => tick(), TICK_SPEEDS[speed] || 1500);
    } else {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, speed, tick]);

  const btnStyle = (active: boolean, danger?: boolean): React.CSSProperties => ({
    padding: compact ? '6px 10px' : '7px 14px',
    background: active ? (danger ? '#ef4444' : 'hsl(40, 85%, 50%)') : 'hsl(220, 15%, 18%)',
    color: active ? (danger ? 'white' : 'hsl(220, 20%, 8%)') : 'hsl(45, 15%, 60%)',
    border: `1px solid ${active ? (danger ? '#ef4444' : 'hsl(40, 85%, 50%)') : 'hsl(220, 15%, 25%)'}`,
    borderRadius: '6px', cursor: 'pointer', fontSize: compact ? '11px' : '12px',
    fontWeight: 700, letterSpacing: '0.04em', transition: 'all 0.15s', fontFamily: 'Georgia, serif',
  });

  if (compact) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        padding: '8px 12px', background: 'hsl(220, 18%, 10%)',
        borderBottom: '1px solid hsl(220, 15%, 18%)',
      }}>
        <div style={{ fontSize: '13px' }}>⚡</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'hsl(45, 80%, 70%)', fontFamily: 'Georgia, serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {config.worldName}
          </div>
          <div style={{ fontSize: '9px', color: 'hsl(45, 15%, 45%)' }}>Turn {turn}</div>
        </div>
        <button onClick={() => tick()} style={btnStyle(false)}>⏩</button>
        <button onClick={() => setRunning(!running)} style={btnStyle(running)}>
          {running ? '⏸' : '▶'}
        </button>
        <div style={{ display: 'flex', gap: '3px' }}>
          {[1, 2, 3, 4, 5].map(s => (
            <button key={s} onClick={() => setSpeed(s)}
              style={{ ...btnStyle(speed === s), padding: '5px 6px', minWidth: '22px', fontSize: '10px' }}>
              {s}
            </button>
          ))}
        </div>
        <button onClick={() => { setRunning(false); resetGame(); }}
          style={{ ...btnStyle(false), padding: '6px 8px', color: '#f87171', fontSize: '11px' }}>
          ↺
        </button>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '10px',
      padding: '10px 16px', background: 'hsl(220, 18%, 10%)',
      borderBottom: '1px solid hsl(220, 15%, 18%)', flexWrap: 'wrap',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: '0 0 auto' }}>
        <div style={{ fontSize: '14px' }}>⚡</div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'hsl(45, 80%, 70%)', fontFamily: 'Georgia, serif' }}>
            {config.worldName}
          </div>
          <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 45%)' }}>Turn {turn}</div>
        </div>
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <button onClick={() => tick()} style={btnStyle(false)}>⏩ Step</button>
        <button onClick={() => setRunning(!running)} style={btnStyle(running)}>
          {running ? '⏸ Pause' : '▶ Play'}
        </button>
      </div>

      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
        <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 45%)', marginRight: '4px' }}>Speed:</span>
        {[1, 2, 3, 4, 5].map(s => (
          <button key={s} onClick={() => setSpeed(s)}
            style={{ ...btnStyle(speed === s), padding: '5px 8px', minWidth: '28px' }}>
            {s}
          </button>
        ))}
      </div>

      <button
        onClick={() => { setRunning(false); resetGame(); }}
        style={{ ...btnStyle(false), marginLeft: '4px', color: 'hsl(0, 60%, 60%)' }}
      >
        ↺ New World
      </button>
    </div>
  );
}
