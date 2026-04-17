import { useState, useEffect } from 'react';
import { GameControls } from './GameControls';
import { GameMap } from './GameMap';
import { EventLog } from './EventLog';
import { KingdomPanel } from './KingdomPanel';
import { GodPowers } from './GodPowers';
import { StatsPanel } from './StatsPanel';
import { useGameStore } from '../engine/gameStore';

type SideTab = 'kingdoms' | 'events' | 'stats' | 'powers';

function useWindowSize() {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const handler = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return width;
}

const ZOOM_LEVELS = [14, 18, 22, 26, 30, 36, 44];
const DEFAULT_ZOOM_IDX = 3;

export function GameScreen() {
  const [sideTab, setSideTab] = useState<SideTab>('kingdoms');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<SideTab>('kingdoms');
  const [zoomIdx, setZoomIdx] = useState(DEFAULT_ZOOM_IDX);
  const windowWidth = useWindowSize();
  const isMobile = windowWidth < 700;

  const { selectedCell, cells, kingdoms } = useGameStore();

  const selectedCellData = selectedCell && cells.length > 0 ? cells[selectedCell.y]?.[selectedCell.x] : null;
  const selectedKingdomInCell = selectedCellData?.kingdomId ? kingdoms.find(k => k.id === selectedCellData.kingdomId) : null;
  const cellSize = ZOOM_LEVELS[zoomIdx];

  const zoomIn = () => setZoomIdx(i => Math.min(ZOOM_LEVELS.length - 1, i + 1));
  const zoomOut = () => setZoomIdx(i => Math.max(0, i - 1));

  const openMobileTab = (tab: SideTab) => {
    if (mobileDrawerOpen && mobileTab === tab) {
      setMobileDrawerOpen(false);
    } else {
      setMobileTab(tab);
      setMobileDrawerOpen(true);
    }
  };

  const tabIcon: Record<SideTab, string> = {
    kingdoms: '🏰', events: '📜', stats: '📊', powers: '⚡',
  };
  const tabLabel: Record<SideTab, string> = {
    kingdoms: 'Kingdoms', events: 'Events', stats: 'Stats', powers: 'Powers',
  };

  const panelStyle: React.CSSProperties = {
    background: 'hsl(220, 18%, 10%)',
    borderRight: '1px solid hsl(220, 15%, 16%)',
    display: 'flex', flexDirection: 'column', overflow: 'hidden',
  };

  const TabContent = ({ tab }: { tab: SideTab }) => {
    if (tab === 'kingdoms') return <KingdomPanel />;
    if (tab === 'events') return <EventLog />;
    if (tab === 'stats') return <StatsPanel />;
    if (tab === 'powers') return <GodPowers />;
    return null;
  };

  const ZoomControls = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <button onClick={zoomOut} disabled={zoomIdx === 0}
        style={{ width: '26px', height: '26px', borderRadius: '5px', background: 'hsl(220, 15%, 18%)', border: '1px solid hsl(220, 15%, 25%)', color: 'hsl(45, 30%, 80%)', cursor: 'pointer', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: zoomIdx === 0 ? 0.4 : 1 }}>
        −
      </button>
      <span style={{ fontSize: '10px', color: 'hsl(45, 15%, 45%)', minWidth: '32px', textAlign: 'center' }}>
        {Math.round((cellSize / ZOOM_LEVELS[DEFAULT_ZOOM_IDX]) * 100)}%
      </span>
      <button onClick={zoomIn} disabled={zoomIdx === ZOOM_LEVELS.length - 1}
        style={{ width: '26px', height: '26px', borderRadius: '5px', background: 'hsl(220, 15%, 18%)', border: '1px solid hsl(220, 15%, 25%)', color: 'hsl(45, 30%, 80%)', cursor: 'pointer', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: zoomIdx === ZOOM_LEVELS.length - 1 ? 0.4 : 1 }}>
        +
      </button>
    </div>
  );

  if (isMobile) {
    return (
      <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: 'hsl(220, 20%, 6%)', overflow: 'hidden' }}>
        <GameControls compact />

        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <div style={{ width: '100%', height: '100%', overflow: 'auto' }}>
            <GameMap cellSize={cellSize} />
          </div>

          <div style={{ position: 'absolute', top: '8px', right: '8px', display: 'flex', gap: '4px', zIndex: 20 }}>
            <ZoomControls />
          </div>

          {selectedCellData && !mobileDrawerOpen && (
            <div style={{
              position: 'absolute', bottom: '8px', left: '8px', right: '8px',
              background: 'hsl(220, 18%, 12%)', border: '1px solid hsl(220, 15%, 22%)',
              borderRadius: '8px', padding: '8px 12px', boxShadow: '0 4px 16px rgba(0,0,0,0.5)', zIndex: 10,
            }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                {selectedKingdomInCell && (
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: selectedKingdomInCell.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', flexShrink: 0 }}>
                    {selectedKingdomInCell.symbol}
                  </div>
                )}
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'hsl(45, 50%, 80%)' }}>
                    {selectedCellData.biome}{selectedCellData.isCapital ? ' 👑' : ''}{selectedCellData.structure ? ` · ${selectedCellData.structure}` : ''}
                  </div>
                  {selectedKingdomInCell && (
                    <div style={{ fontSize: '10px', color: selectedKingdomInCell.color }}>{selectedKingdomInCell.name}</div>
                  )}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '2px', fontSize: '10px', color: 'hsl(45, 15%, 50%)' }}>
                    <span>🌾 {selectedCellData.resources.food}</span>
                    <span>💰 {selectedCellData.resources.gold}</span>
                    <span>🪨 {selectedCellData.resources.materials}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {mobileDrawerOpen && (
          <div style={{
            position: 'fixed', inset: 0, bottom: '56px', background: 'rgba(0,0,0,0.55)', zIndex: 30,
          }} onClick={() => setMobileDrawerOpen(false)} />
        )}

        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 40,
          display: 'flex', flexDirection: 'column',
        }} onClick={e => e.stopPropagation()}>
          <div style={{ background: 'hsl(220, 18%, 12%)', borderTop: '1px solid hsl(220, 15%, 20%)' }}>
            <div style={{ display: 'flex' }}>
              {(['kingdoms', 'events', 'stats', 'powers'] as SideTab[]).map(tab => (
                <button key={tab} onClick={() => openMobileTab(tab)}
                  style={{
                    flex: 1, padding: '10px 4px', background: 'none', border: 'none',
                    borderTop: `2px solid ${mobileDrawerOpen && mobileTab === tab ? 'hsl(40, 85%, 55%)' : 'transparent'}`,
                    cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px',
                    color: mobileDrawerOpen && mobileTab === tab ? 'hsl(40, 85%, 65%)' : 'hsl(45, 15%, 45%)',
                    transition: 'color 0.15s',
                  }}>
                  <span style={{ fontSize: '16px' }}>{tabIcon[tab]}</span>
                  <span style={{ fontSize: '9px', letterSpacing: '0.04em' }}>{tabLabel[tab].toUpperCase()}</span>
                </button>
              ))}
            </div>
            <div style={{
              height: mobileDrawerOpen ? '58vh' : 0,
              overflow: 'hidden',
              transition: 'height 0.28s cubic-bezier(0.4,0,0.2,1)',
            }}>
              <div style={{
                height: '58vh', overflowY: 'scroll', background: 'hsl(220, 18%, 10%)',
                WebkitOverflowScrolling: 'touch' as any,
                overscrollBehavior: 'contain',
              }}>
                <TabContent tab={mobileTab} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'hsl(220, 20%, 6%)' }}>
      <GameControls />

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr 210px', height: 'calc(100vh - 52px)', overflow: 'hidden' }}>
        <div style={panelStyle}>
          <div style={{ display: 'flex', gap: '2px', padding: '6px', borderBottom: '1px solid hsl(220, 15%, 18%)' }}>
            {(['kingdoms', 'events', 'stats'] as SideTab[]).map(tab => (
              <button key={tab} className={`tab-btn ${sideTab === tab ? 'active' : ''}`}
                onClick={() => setSideTab(tab)}
                style={{ flex: 1, textTransform: 'capitalize', fontSize: '10px', letterSpacing: '0.03em', padding: '5px 3px' }}>
                {tabIcon[tab]} {tabLabel[tab]}
              </button>
            ))}
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <TabContent tab={sideTab} />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', borderLeft: '1px solid hsl(220, 15%, 14%)', borderRight: '1px solid hsl(220, 15%, 14%)' }}>
          <div style={{ flex: 1, overflow: 'auto' }}>
            <GameMap cellSize={cellSize} />
          </div>

          {selectedCellData && (
            <div style={{
              position: 'absolute', bottom: '12px', left: '50%', transform: 'translateX(-50%)',
              background: 'hsl(220, 18%, 12%)', border: '1px solid hsl(220, 15%, 22%)',
              borderRadius: '8px', padding: '8px 14px', minWidth: '200px', maxWidth: '300px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)', zIndex: 10,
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
                  {selectedCellData.structure && <div style={{ fontSize: '10px', color: 'hsl(45, 15%, 55%)', marginTop: '2px' }}>Structure: {selectedCellData.structure}</div>}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontSize: '10px', color: 'hsl(45, 15%, 50%)' }}>
                    <span>🌾 {selectedCellData.resources.food}</span>
                    <span>💰 {selectedCellData.resources.gold}</span>
                    <span>🪨 {selectedCellData.resources.materials}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 10 }}>
            <ZoomControls />
          </div>

          <div style={{ position: 'absolute', bottom: '12px', right: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap', maxWidth: '220px', justifyContent: 'flex-end' }}>
            {[
              { color: '#4a7c3f', label: 'Plains' },
              { color: '#2d5a27', label: 'Forest' },
              { color: '#7a6a5a', label: 'Mountain' },
              { color: '#1a4a6b', label: 'Water' },
              { color: '#8b7355', label: 'Desert' },
              { color: '#6b7b8b', label: 'Tundra' },
              { color: '#3d5a3e', label: 'Swamp' },
              { color: '#5a2a1a', label: 'Volcanic' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                <div style={{ width: '9px', height: '9px', background: item.color, borderRadius: '2px' }} />
                <span style={{ fontSize: '9px', color: 'hsl(45, 15%, 40%)' }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ ...panelStyle, borderRight: 0, borderLeft: '1px solid hsl(220, 15%, 16%)', overflowY: 'auto' }}>
          <GodPowers />
        </div>
      </div>
    </div>
  );
}
