import { useCallback, useRef } from 'react';
import { useGameStore } from '../engine/gameStore';
import { BIOME_COLORS } from '../engine/constants';
import type { Cell } from '../engine/types';

const STRUCTURE_ICONS: Record<string, string> = {
  farm:       '🌾',
  barracks:   '⚔',
  wall:       '🧱',
  fortress:   '🏯',
  town:       '🏘',
  mine:       '⛏',
  library:    '📚',
  market:     '🏪',
  harbor:     '⚓',
  temple:     '🛕',
  watchtower: '🗼',
  palace:     '🏛',
  workshop:   '🔨',
};

export function GameMap({ cellSize = 26 }: { cellSize?: number }) {
  const { cells, kingdoms, selectedKingdomId, activePower, usePower, selectKingdom, selectCell, selectedCell, placeStructure, useStructurePlacement } = useGameStore();
  const containerRef = useRef<HTMLDivElement>(null);

  const getKingdomById = useCallback((id: string) => kingdoms.find(k => k.id === id), [kingdoms]);

  const handleCellClick = useCallback((cell: Cell) => {
    if (placeStructure) {
      useStructurePlacement(cell.x, cell.y);
      return;
    }
    if (activePower) {
      usePower(cell.x, cell.y, cell.kingdomId ?? undefined);
      return;
    }
    selectCell(cell.x, cell.y);
    selectKingdom(cell.kingdomId ?? null);
  }, [placeStructure, useStructurePlacement, activePower, usePower, selectCell, selectKingdom]);

  if (!cells.length) return null;

  const symbolSize    = Math.max(8,  Math.round(cellSize * 0.50));
  const structureSize = Math.max(6,  Math.round(cellSize * 0.42));
  const dotSize       = Math.max(3,  Math.round(cellSize * 0.18));
  const showIcons     = cellSize >= 14;

  return (
    <div style={{ overflow: 'auto', background: 'hsl(220, 20%, 6%)', height: '100%', minHeight: '100%' }}>
      <div
        ref={containerRef}
        style={{
          display: 'inline-grid',
          gridTemplateColumns: `repeat(${cells[0].length}, ${cellSize}px)`,
          gridTemplateRows:    `repeat(${cells.length}, ${cellSize}px)`,
          gap: '1px',
          padding: '8px',
          cursor: activePower ? 'crosshair' : placeStructure ? 'cell' : 'default',
        }}
      >
        {cells.flatMap((row, y) =>
          row.map((cell, x) => {
            const kingdom        = cell.kingdomId ? getKingdomById(cell.kingdomId) : null;
            const isSelected     = selectedCell?.x === x && selectedCell?.y === y;
            const isKingdomSel   = !!(kingdom && kingdom.id === selectedKingdomId);
            const baseColor      = BIOME_COLORS[cell.biome] ?? '#3a3a3a';
            const overlayColor   = kingdom ? kingdom.color + '55' : 'transparent';

            const borderColor = isSelected
              ? '#fbbf24'
              : isKingdomSel ? kingdom!.color + 'aa'
              : kingdom ? kingdom.color + '30'
              : cell.isRuins ? '#b8860b55'
              : 'rgba(255,255,255,0.04)';

            const ruinsGlow = cell.isRuins ? `0 0 6px #b8860b` : undefined;

            const icon = (() => {
              if (cell.isCapital && kingdom) return kingdom.symbol;
              if (cell.isRuins) return '🏛';
              if (cell.hasCreature) return '🐉';
              if (cell.structure) return STRUCTURE_ICONS[cell.structure] ?? null;
              return null;
            })();

            return (
              <div
                key={`${x}-${y}`}
                className="map-cell"
                onClick={() => handleCellClick(cell)}
                title={`(${x},${y}) ${cell.biome}${kingdom ? ` · ${kingdom.name}` : ''}${cell.structure ? ` · ${cell.structure}` : ''}${cell.isRuins ? ' · Ancient Ruins' : ''}`}
                style={{
                  width: cellSize, height: cellSize,
                  background: baseColor,
                  border: `1px solid ${borderColor}`,
                  position: 'relative', boxSizing: 'border-box',
                  cursor: activePower ? 'crosshair' : 'pointer',
                  boxShadow: isSelected
                    ? `0 0 0 2px #fbbf24`
                    : isKingdomSel ? `0 0 0 1px ${kingdom!.color}`
                    : ruinsGlow,
                  transition: 'box-shadow 0.1s',
                }}
              >
                {kingdom && (
                  <div style={{ position: 'absolute', inset: 0, background: overlayColor, pointerEvents: 'none' }} />
                )}

                {showIcons && icon && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: cell.isCapital ? `${symbolSize}px` : `${structureSize}px`,
                    zIndex: 2, pointerEvents: 'none',
                    opacity: cell.isCapital ? 1 : 0.85,
                    filter: cell.isRuins ? 'sepia(0.8) brightness(1.2)' : undefined,
                  }}>
                    {icon}
                  </div>
                )}

                {!showIcons && (cell.structure || cell.isRuins || cell.hasCreature) && (
                  <div style={{
                    position: 'absolute', inset: '2px',
                    background: cell.isRuins ? '#b8860b' : cell.hasCreature ? '#ef4444' : kingdom?.color ?? '#fff',
                    borderRadius: '50%', opacity: 0.7, pointerEvents: 'none', zIndex: 2,
                  }} />
                )}

                {cell.isCapital && kingdom && (
                  <div style={{
                    position: 'absolute', top: '1px', right: '1px',
                    width: `${dotSize}px`, height: `${dotSize}px`, borderRadius: '50%',
                    background: kingdom.color, boxShadow: `0 0 4px ${kingdom.color}`,
                    pointerEvents: 'none', zIndex: 3,
                  }} />
                )}

                {cell.hasCreature && (
                  <div style={{
                    position: 'absolute', bottom: '1px', left: '1px',
                    width: `${dotSize}px`, height: `${dotSize}px`, borderRadius: '50%',
                    background: '#ef4444', boxShadow: '0 0 4px #ef4444',
                    pointerEvents: 'none', zIndex: 3,
                  }} />
                )}

                {(kingdom?.divineShield ?? 0) > 0 && cell.isCapital && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    border: `2px solid #60a5fa`,
                    borderRadius: '2px', pointerEvents: 'none', zIndex: 4, opacity: 0.7,
                  }} />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
