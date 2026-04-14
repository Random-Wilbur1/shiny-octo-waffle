import { useState } from 'react';
import { useGameStore } from '../engine/gameStore';
import { KINGDOM_COLORS, KINGDOM_SYMBOLS, TRAIT_DESCRIPTIONS, DEFAULT_KINGDOMS } from '../engine/constants';
import type { KingdomTrait, KingdomConfig } from '../engine/types';

const TRAITS: KingdomTrait[] = ['aggressive', 'peaceful', 'merchant', 'scholarly', 'expansionist', 'isolationist', 'militarist', 'diplomatic'];

export function SetupScreen() {
  const { setupConfig, setSetupConfig, startGame } = useGameStore();
  const [editingKingdom, setEditingKingdom] = useState<number | null>(null);

  const addKingdom = () => {
    if (setupConfig.kingdoms.length >= 8) return;
    const idx = setupConfig.kingdoms.length;
    const newKingdom: KingdomConfig = {
      name: `Kingdom ${idx + 1}`,
      trait: 'peaceful',
      color: KINGDOM_COLORS[idx % KINGDOM_COLORS.length],
      symbol: KINGDOM_SYMBOLS[idx % KINGDOM_SYMBOLS.length],
      startX: 0,
      startY: 0,
    };
    setSetupConfig({ kingdoms: [...setupConfig.kingdoms, newKingdom] });
  };

  const removeKingdom = (idx: number) => {
    if (setupConfig.kingdoms.length <= 2) return;
    setSetupConfig({ kingdoms: setupConfig.kingdoms.filter((_, i) => i !== idx) });
    if (editingKingdom === idx) setEditingKingdom(null);
  };

  const updateKingdom = (idx: number, updates: Partial<KingdomConfig>) => {
    setSetupConfig({
      kingdoms: setupConfig.kingdoms.map((k, i) => i === idx ? { ...k, ...updates } : k)
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'hsl(220, 20%, 6%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ maxWidth: '760px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>⚡</div>
          <h1 style={{ fontSize: '36px', fontWeight: 700, color: 'hsl(45, 80%, 70%)', marginBottom: '8px', letterSpacing: '0.05em', fontFamily: 'Georgia, serif' }}>
            REALM OF THE GODS
          </h1>
          <p style={{ color: 'hsl(45, 15%, 55%)', fontSize: '14px', letterSpacing: '0.1em' }}>
            SHAPE THE WORLD. WATCH IT BURN. OR LET IT FLOURISH.
          </p>
        </div>

        <div style={{ background: 'hsl(220, 18%, 10%)', border: '1px solid hsl(220, 15%, 20%)', borderRadius: '12px', padding: '32px', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'hsl(45, 50%, 75%)', marginBottom: '20px', letterSpacing: '0.05em' }}>
            Name Your World
          </h2>
          <input
            type="text"
            value={setupConfig.worldName}
            onChange={e => setSetupConfig({ worldName: e.target.value })}
            placeholder="World name..."
            style={{
              width: '100%',
              background: 'hsl(220, 15%, 16%)',
              border: '1px solid hsl(220, 15%, 25%)',
              borderRadius: '8px',
              padding: '12px 16px',
              color: 'hsl(45, 30%, 90%)',
              fontSize: '16px',
              fontFamily: 'Georgia, serif',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ background: 'hsl(220, 18%, 10%)', border: '1px solid hsl(220, 15%, 20%)', borderRadius: '12px', padding: '32px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'hsl(45, 50%, 75%)', letterSpacing: '0.05em' }}>
              Kingdoms ({setupConfig.kingdoms.length}/8)
            </h2>
            <button
              onClick={addKingdom}
              disabled={setupConfig.kingdoms.length >= 8}
              style={{
                background: 'hsl(40, 85%, 55%)',
                color: 'hsl(220, 20%, 8%)',
                border: 'none',
                borderRadius: '6px',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                opacity: setupConfig.kingdoms.length >= 8 ? 0.5 : 1,
              }}
            >
              + Add Kingdom
            </button>
          </div>

          <div style={{ display: 'grid', gap: '10px' }}>
            {setupConfig.kingdoms.map((k, idx) => (
              <div key={idx} style={{
                background: 'hsl(220, 15%, 14%)',
                border: `1px solid ${editingKingdom === idx ? k.color + '60' : 'hsl(220, 15%, 20%)'}`,
                borderRadius: '8px',
                overflow: 'hidden',
              }}>
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', cursor: 'pointer' }}
                  onClick={() => setEditingKingdom(editingKingdom === idx ? null : idx)}
                >
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '50%', background: k.color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', flexShrink: 0,
                  }}>
                    {k.symbol}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'hsl(45, 30%, 90%)', fontSize: '14px' }}>{k.name}</div>
                    <div style={{ color: 'hsl(45, 15%, 55%)', fontSize: '11px', textTransform: 'capitalize' }}>{k.trait}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ color: 'hsl(45, 15%, 50%)', fontSize: '12px' }}>{editingKingdom === idx ? '▲' : '▼'}</span>
                    {setupConfig.kingdoms.length > 2 && (
                      <button
                        onClick={e => { e.stopPropagation(); removeKingdom(idx); }}
                        style={{ background: 'none', border: 'none', color: 'hsl(0, 70%, 60%)', cursor: 'pointer', fontSize: '16px', padding: '0 4px' }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                {editingKingdom === idx && (
                  <div style={{ padding: '0 16px 16px', borderTop: '1px solid hsl(220, 15%, 18%)', paddingTop: '16px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div>
                        <label style={{ display: 'block', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '6px', letterSpacing: '0.05em' }}>NAME</label>
                        <input
                          type="text"
                          value={k.name}
                          onChange={e => updateKingdom(idx, { name: e.target.value })}
                          style={{
                            width: '100%', background: 'hsl(220, 15%, 18%)', border: '1px solid hsl(220, 15%, 25%)',
                            borderRadius: '6px', padding: '8px 10px', color: 'hsl(45, 30%, 90%)', fontSize: '13px',
                            outline: 'none', boxSizing: 'border-box', fontFamily: 'Georgia, serif',
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '6px', letterSpacing: '0.05em' }}>TRAIT</label>
                        <select
                          value={k.trait}
                          onChange={e => updateKingdom(idx, { trait: e.target.value as KingdomTrait })}
                          style={{
                            width: '100%', background: 'hsl(220, 15%, 18%)', border: '1px solid hsl(220, 15%, 25%)',
                            borderRadius: '6px', padding: '8px 10px', color: 'hsl(45, 30%, 90%)', fontSize: '13px',
                            outline: 'none', cursor: 'pointer', boxSizing: 'border-box',
                          }}
                        >
                          {TRAITS.map(t => (
                            <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div style={{ color: 'hsl(45, 15%, 50%)', fontSize: '11px', background: 'hsl(220, 15%, 12%)', padding: '8px 10px', borderRadius: '6px', marginBottom: '12px' }}>
                      {TRAIT_DESCRIPTIONS[k.trait]}
                    </div>
                    <div>
                      <label style={{ display: 'block', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '6px', letterSpacing: '0.05em' }}>COLOR</label>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {KINGDOM_COLORS.map(color => (
                          <div
                            key={color}
                            onClick={() => updateKingdom(idx, { color })}
                            style={{
                              width: '24px', height: '24px', borderRadius: '50%', background: color, cursor: 'pointer',
                              border: `2px solid ${k.color === color ? 'white' : 'transparent'}`,
                              boxSizing: 'border-box',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div style={{ marginTop: '12px' }}>
                      <label style={{ display: 'block', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '6px', letterSpacing: '0.05em' }}>SYMBOL</label>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {KINGDOM_SYMBOLS.map(symbol => (
                          <div
                            key={symbol}
                            onClick={() => updateKingdom(idx, { symbol })}
                            style={{
                              width: '32px', height: '32px', borderRadius: '6px', cursor: 'pointer',
                              background: k.symbol === symbol ? 'hsl(220, 15%, 25%)' : 'hsl(220, 15%, 18%)',
                              border: `1px solid ${k.symbol === symbol ? 'hsl(40, 80%, 55%)' : 'transparent'}`,
                              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px',
                            }}
                          >
                            {symbol}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={startGame}
          disabled={!setupConfig.worldName.trim() || setupConfig.kingdoms.length < 2}
          style={{
            width: '100%',
            padding: '18px',
            background: 'linear-gradient(135deg, hsl(40, 85%, 50%), hsl(30, 90%, 45%))',
            color: 'hsl(220, 20%, 8%)',
            border: 'none',
            borderRadius: '10px',
            fontSize: '18px',
            fontWeight: 800,
            cursor: 'pointer',
            letterSpacing: '0.1em',
            fontFamily: 'Georgia, serif',
            opacity: !setupConfig.worldName.trim() || setupConfig.kingdoms.length < 2 ? 0.5 : 1,
            boxShadow: '0 4px 20px rgba(255, 180, 50, 0.3)',
          }}
        >
          BEGIN THE SIMULATION
        </button>

        <p style={{ textAlign: 'center', color: 'hsl(45, 15%, 40%)', fontSize: '12px', marginTop: '16px' }}>
          Minimum 2 kingdoms required
        </p>
      </div>
    </div>
  );
}
