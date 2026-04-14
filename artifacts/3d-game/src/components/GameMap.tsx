import { useCallback, useRef } from 'react';
import { useGameStore } from '../engine/gameStore';
import { BIOME_COLORS } from '../engine/constants';
import type { Cell } from '../engine/types';

const CELL_SIZE = 28;

export function GameMap() {
  const { cells, kingdoms, selectedKingdomId, activePower, usePower, selectKingdom, selectCell, selectedCell } = useGameStore();
  const containerRef = useRef<HTMLDivElement>(null);

  const getKingdomById = useCallback((id: string) => kingdoms.find(k => k.id === id), [kingdoms]);

  const handleCellClick = useCallback((cell: Cell) => {
    if (activePower) {
      const targetKingdomId = cell.kingdomId ?? undefined;
      usePower(cell.x, cell.y, targetKingdomId);
      return;
    }
    selectCell(cell.x, cell.y);
    if (cell.kingdomId) {
      selectKingdom(cell.kingdomId);
    } else {
      selectKingdom(null);
    }
  }, [activePower, usePower, selectCell, selectKingdom]);

  if (!cells.length) return null;

  return (
    <div style={{ overflow: 'auto', background: 'hsl(220, 20%, 6%)', borderRadius: '8px', height: '100%' }}>
      <div
        ref={containerRef}
        style={{
          display: 'inline-grid',
          gridTemplateColumns: `repeat(${cells[0].length}, ${CELL_SIZE}px)`,
          gridTemplateRows: `repeat(${cells.length}, ${CELL_SIZE}px)`,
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
            const isKingdomSelected = kingdom && kingdom.id === selectedKingdomId;
            const baseColor = BIOME_COLORS[cell.biome];

            let overlayColor = 'transparent';
            if (kingdom) {
              overlayColor = kingdom.color + '55';
            }

            const borderColor = isSelected
              ? '#fbbf24'
              : isKingdomSelected
              ? kingdom?.color + 'aa'
              : kingdom
              ? kingdom.color + '33'
              : 'rgba(255,255,255,0.04)';

            const structureEmoji = (() => {
              if (cell.hasCreature) return '🐉';
              if (!cell.structure) return null;
              const map: Record<string, string> = {
                farm: '🌾', barracks: '⚔', wall: '🧱', fortress: '🏯', town: '🏘', mine: '⛏', library: '📚', market: '🏪', harbor: '⚓',
              };
              return map[cell.structure] || null;
            })();

            return (
              <div
                key={`${x}-${y}`}
                className="map-cell"
                onClick={() => handleCellClick(cell)}
                style={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  background: baseColor,
                  border: `1px solid ${borderColor}`,
                  position: 'relative',
                  boxSizing: 'border-box',
                  cursor: activePower ? 'crosshair' : 'pointer',
                  boxShadow: isSelected ? `0 0 0 2px #fbbf24` : isKingdomSelected ? `0 0 0 1px ${kingdom?.color}` : undefined,
                }}
              >
                {kingdom && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    background: overlayColor,
                    pointerEvents: 'none',
                  }} />
                )}
                {isCapital && kingdom && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '12px', zIndex: 2, pointerEvents: 'none',
                  }}>
                    {kingdom.symbol}
                  </div>
                )}
                {!isCapital && structureEmoji && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '9px', zIndex: 2, opacity: 0.8, pointerEvents: 'none',
                  }}>
                    {structureEmoji}
                  </div>
                )}
                {isCapital && kingdom && (
                  <div style={{
                    position: 'absolute', top: '1px', right: '1px',
                    width: '5px', height: '5px', borderRadius: '50%',
                    background: kingdom.color,
                    boxShadow: `0 0 4px ${kingdom.color}`,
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
