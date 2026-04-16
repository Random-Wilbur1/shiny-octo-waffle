import { useCallback, useRef } from 'react';
import { useGameStore } from '../engine/gameStore';
import { BIOME_COLORS } from '../engine/constants';
import type { Cell } from '../engine/types';

export function GameMap({ cellSize = 26 }: { cellSize?: number }) {
  const { cells, kingdoms, selectedKingdomId, activePower, usePower, selectKingdom, selectCell, selectedCell } = useGameStore();
  const containerRef = useRef<HTMLDivElement>(null);

  const getKingdomById = useCallback((id: string) => kingdoms.find(k => k.id === id), [kingdoms]);

  const handleCellClick = useCallback((cell: Cell) => {
    if (activePower) {
      usePower(cell.x, cell.y, cell.kingdomId ?? undefined);
      return;
    }
    selectCell(cell.x, cell.y);
    selectKingdom(cell.kingdomId ?? null);
  }, [activePower, usePower, selectCell, selectKingdom]);

  if (!cells.length) return null;

  const symbolSize = Math.max(8, Math.round(cellSize * 0.48));
  const structureSize = Math.max(6, Math.round(cellSize * 0.38));
  const dotSize = Math.max(3, Math.round(cellSize * 0.18));

  return (
    <div style={{ overflow: 'auto', background: 'hsl(220, 20%, 6%)', height: '100%', minHeight: '100%' }}>
      <div
        ref={containerRef}
        style={{
          display: 'inline-grid',
          gridTemplateColumns: `repeat(${cells[0].length}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${cells.length}, ${cellSize}px)`,
          gap: '1px',
          padding: '8px',
          cursor: activePower ? 'crosshair' : 'default',
        }}
      >
        {cells.flatMap((row, y) =>
          row.map((cell, x) => {
            const kingdom = cell.kingdomId ? getKingdomById(cell.kingdomId) : null;
            const isCapital = cell.isCapital;
            const isSelected = selectedCell?.x === x && selectedCell?.y === y;
            const isKingdomSelected = !!(kingdom && kingdom.id === selectedKingdomId);
            const baseColor = BIOME_COLORS[cell.biome];
            const overlayColor = kingdom ? kingdom.color + '55' : 'transparent';

            const borderColor = isSelected
              ? '#fbbf24'
              : isKingdomSelected ? kingdom!.color + 'aa'
              : kingdom ? kingdom.color + '30'
              : 'rgba(255,255,255,0.04)';

            const displayEmoji = (() => {
              if (isCapital && kingdom) return kingdom.symbol;
              if (cell.hasCreature) return '🐉';
              if (!cell.structure) return null;
              const map: Record<string, string> = {
                farm: '🌾', barracks: '⚔', wall: '🧱', fortress: '🏯',
                town: '🏘', mine: '⛏', library: '📚', market: '🏪', harbor: '⚓',
              };
              return map[cell.structure] || null;
            })();

            return (
              <div
                key={`${x}-${y}`}
                className="map-cell"
                onClick={() => handleCellClick(cell)}
                title={`(${x},${y}) ${cell.biome}${kingdom ? ` · ${kingdom.name}` : ''}${cell.structure ? ` · ${cell.structure}` : ''}`}
                style={{
                  width: cellSize, height: cellSize,
                  background: baseColor,
                  border: `1px solid ${borderColor}`,
                  position: 'relative', boxSizing: 'border-box',
                  cursor: activePower ? 'crosshair' : 'pointer',
                  boxShadow: isSelected ? `0 0 0 2px #fbbf24` : isKingdomSelected ? `0 0 0 1px ${kingdom!.color}` : undefined,
                  transition: 'box-shadow 0.1s',
                }}
              >
                {kingdom && (
                  <div style={{ position: 'absolute', inset: 0, background: overlayColor, pointerEvents: 'none' }} />
                )}
                {displayEmoji && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: isCapital ? `${symbolSize}px` : `${structureSize}px`,
                    zIndex: 2, pointerEvents: 'none',
                    opacity: isCapital ? 1 : 0.82,
                  }}>
                    {displayEmoji}
                  </div>
                )}
                {isCapital && kingdom && (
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
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
