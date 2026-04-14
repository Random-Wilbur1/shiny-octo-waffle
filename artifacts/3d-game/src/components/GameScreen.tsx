import { useState } from 'react';
import { GameControls } from './GameControls';
import { GameMap } from './GameMap';
import { EventLog } from './EventLog';
import { KingdomPanel } from './KingdomPanel';
import { GodPowers } from './GodPowers';
import { StatsPanel } from './StatsPanel';
import { useGameStore } from '../engine/gameStore';

type SideTab = 'kingdoms' | 'events' | 'stats';
type RightTab = 'powers';

export function GameScreen() {
  const [sideTab, setSideTab] = useState<SideTab>('kingdoms');
  const { selectedCell, cells, kingdoms } = useGameStore();

  const selectedCellData = selectedCell && cells.length > 0
    ? cells[selectedCell.y]?.[selectedCell.x]
    : null;

  const selectedKingdomInCell = selectedCellData?.kingdomId
    ? kingdoms.find(k => k.id === selectedCellData.kingdomId)
    : null;

  const layoutStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: '220px 1fr 200px',
    gridTemplateRows: '100%',
    height: 'calc(100vh - 52px)',
    gap: '0',
    overflow: 'hidden',
  };

  const panelStyle: React.CSSProperties = {
    background: 'hsl(220, 18%, 10%)',
    border: '1px solid hsl(220, 15%, 16%)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'hsl(220, 20%, 6%)' }}>
      <GameControls />

      <div style={layoutStyle}>
        <div style={{ ...panelStyle, borderRight: '1px solid hsl(220, 15%, 16%)', borderTop: 0, borderBottom: 0, borderLeft: 0 }}>
          <div style={{ display: 'flex', gap: '2px', padding: '6px', borderBottom: '1px solid hsl(220, 15%, 18%)' }}>
            {(['kingdoms', 'events', 'stats'] as SideTab[]).map(tab => (
              <button
                key={tab}
                className={`tab-btn ${sideTab === tab ? 'active' : ''}`}
                onClick={() => setSideTab(tab)}
                style={{ flex: 1, textTransform: 'capitalize', fontSize: '10px', letterSpacing: '0.03em', padding: '5px 4px' }}
              >
                {tab === 'kingdoms' ? '🏰' : tab === 'events' ? '📜' : '📊'} {tab}
              </button>
            ))}
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            {sideTab === 'kingdoms' && <KingdomPanel />}
            {sideTab === 'events' && <EventLog />}
            {sideTab === 'stats' && <StatsPanel />}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
          <div style={{ flex: 1, overflow: 'auto' }}>
            <GameMap />
          </div>

          {selectedCellData && (
            <div style={{
              position: 'absolute', bottom: '12px', left: '50%', transform: 'translateX(-50%)',
              background: 'hsl(220, 18%, 12%)', border: '1px solid hsl(220, 15%, 22%)',
              borderRadius: '8px', padding: '8px 14px', minWidth: '200px', maxWidth: '320px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)', zIndex: 10,
              animation: 'fade-in-up 0.2s ease',
            }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'hsl(45, 50%, 80%)' }}>
                    ({selectedCell?.x}, {selectedCell?.y}) — {selectedCellData.biome}
                    {selectedCellData.isCapital && ' 👑'}
                  </div>
                  {selectedKingdomInCell && (
                    <div style={{ fontSize: '11px', marginTop: '2px' }}>
                      <span style={{ color: selectedKingdomInCell.color, fontWeight: 600 }}>{selectedKingdomInCell.symbol} {selectedKingdomInCell.name}</span>
                    </div>
                  )}
                  {selectedCellData.structure && (
                    <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 55%)', marginTop: '2px' }}>
                      Structure: {selectedCellData.structure}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontSize: '10px', color: 'hsl(45, 15%, 50%)' }}>
                    <span>🌾 {selectedCellData.resources.food}</span>
                    <span>💰 {selectedCellData.resources.gold}</span>
                    <span>🪨 {selectedCellData.resources.materials}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div style={{
            position: 'absolute', bottom: '12px', right: '12px', display: 'flex', gap: '8px',
          }}>
            {[
              { biome: 'plains', color: '#4a7c3f', label: 'Plains' },
              { biome: 'forest', color: '#2d5a27', label: 'Forest' },
              { biome: 'mountains', color: '#6b5b4e', label: 'Mountains' },
              { biome: 'water', color: '#1a4a6b', label: 'Water' },
              { biome: 'desert', color: '#8b7355', label: 'Desert' },
              { biome: 'tundra', color: '#6b7b8b', label: 'Tundra' },
            ].map(item => (
              <div key={item.biome} style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                <div style={{ width: '10px', height: '10px', background: item.color, borderRadius: '2px' }} />
                <span style={{ fontSize: '9px', color: 'hsl(45, 15%, 45%)' }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ ...panelStyle, borderLeft: '1px solid hsl(220, 15%, 16%)', borderTop: 0, borderBottom: 0, borderRight: 0 }}>
          <GodPowers />
        </div>
      </div>
    </div>
  );
}
