import { useRef, useEffect } from 'react';
import { useGameStore } from '../engine/gameStore';
import type { GameEvent } from '../engine/types';

function getEventClass(type: GameEvent['type']): string {
  const map: Record<GameEvent['type'], string> = {
    war: 'event-war',
    peace: 'event-peace',
    alliance: 'event-alliance',
    betrayal: 'event-war',
    disaster: 'event-disaster',
    discovery: 'event-discovery',
    rebellion: 'event-war',
    god: 'event-god',
    general: 'event-general',
  };
  return map[type] || 'event-general';
}

function getEventIcon(type: GameEvent['type']): string {
  const map: Record<GameEvent['type'], string> = {
    war: '⚔',
    peace: '🕊',
    alliance: '🤝',
    betrayal: '🗡',
    disaster: '💀',
    discovery: '✨',
    rebellion: '🔥',
    god: '⚡',
    general: '📜',
  };
  return map[type] || '📜';
}

function formatTime(date: Date): string {
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  const s = date.getSeconds().toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function EventLog() {
  const { events, kingdoms, selectedKingdomId } = useGameStore();
  const logRef = useRef<HTMLDivElement>(null);

  const getKingdomById = (id: string) => kingdoms.find(k => k.id === id);

  const filteredEvents = selectedKingdomId
    ? events.filter(e => e.kingdomIds.includes(selectedKingdomId) || e.kingdomIds.length === 0)
    : events;

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = 0;
    }
  }, [events.length]);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '10px 12px', borderBottom: '1px solid hsl(220, 15%, 20%)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: 'hsl(45, 50%, 70%)', letterSpacing: '0.08em' }}>
          WORLD EVENTS
        </span>
        {selectedKingdomId && (
          <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 50%)' }}>
            Filtered by {getKingdomById(selectedKingdomId)?.name ?? 'kingdom'}
          </span>
        )}
      </div>
      <div
        ref={logRef}
        style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}
      >
        {filteredEvents.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'hsl(45, 15%, 40%)', fontSize: '12px' }}>
            No events yet...
          </div>
        ) : (
          filteredEvents.map((event, i) => (
            <div
              key={event.id}
              className={`event-log-entry ${getEventClass(event.type)} animate-fade-in-up`}
              style={{ marginBottom: '1px' }}
            >
              <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '11px', flexShrink: 0, marginTop: '1px' }}>{getEventIcon(event.type)}</span>
                <div style={{ flex: 1 }}>
                  <span style={{ color: 'hsl(45, 30%, 85%)', fontSize: '12px' }}>{event.message}</span>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '2px', alignItems: 'center' }}>
                    <span style={{ color: 'hsl(45, 15%, 40%)', fontSize: '10px' }}>Turn {event.turn}</span>
                    {event.kingdomIds.map(id => {
                      const k = getKingdomById(id);
                      return k ? (
                        <span key={id} style={{
                          fontSize: '9px', padding: '0 4px', borderRadius: '3px',
                          background: k.color + '30', color: k.color, fontWeight: 600,
                        }}>
                          {k.name}
                        </span>
                      ) : null;
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
