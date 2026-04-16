import { useState, useCallback, useEffect } from 'react';
import { useGameStore } from '../engine/gameStore';
import { KINGDOM_COLORS, KINGDOM_SYMBOLS, TRAIT_DESCRIPTIONS, DEFAULT_KINGDOMS, MAP_SIZE_PRESETS, TERRAIN_PRESETS } from '../engine/constants';
import type { KingdomTrait, KingdomConfig, TerrainType, MapSizeKey } from '../engine/types';
import { parsePromptToPersonality, describePersonality, type ParsedPrompt } from '../engine/promptParser';

const TRAITS: KingdomTrait[] = ['aggressive', 'peaceful', 'merchant', 'scholarly', 'expansionist', 'isolationist', 'militarist', 'diplomatic'];
const SIZE_KEYS: MapSizeKey[] = ['small', 'medium', 'large', 'huge'];
const TERRAIN_KEYS: TerrainType[] = ['standard', 'archipelago', 'continental', 'desert', 'frozen', 'highland', 'lush'];

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function BehaviorPromptEditor({ kingdom, idx, updateKingdom }: {
  kingdom: KingdomConfig; idx: number;
  updateKingdom: (idx: number, u: Partial<KingdomConfig>) => void;
}) {
  const [prompt, setPrompt] = useState(kingdom.behaviorPrompt ?? '');
  const [parsed, setParsed] = useState<ParsedPrompt>({ personality: {}, summary: [], hasContent: false });
  const debouncedPrompt = useDebounce(prompt, 400);

  useEffect(() => {
    const result = parsePromptToPersonality(debouncedPrompt);
    setParsed(result);
    updateKingdom(idx, { behaviorPrompt: debouncedPrompt, personalityOverride: result.hasContent ? result.personality : {} });
  }, [debouncedPrompt]);

  const personaBarColor = (v: number) => v < 35 ? '#4ade80' : v > 65 ? '#f87171' : '#fbbf24';

  return (
    <div style={{ marginTop: '12px' }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '6px', letterSpacing: '0.05em' }}>
        <span style={{ fontSize: '14px' }}>🤖</span> AI BEHAVIOR INSTRUCTIONS
        <span style={{ fontSize: '9px', color: 'hsl(280, 60%, 65%)', padding: '1px 5px', background: 'rgba(168,85,247,0.15)', borderRadius: '3px' }}>OPTIONAL</span>
      </label>
      <textarea
        value={prompt}
        onChange={e => setPrompt(e.target.value)}
        placeholder={'Describe how this kingdom should behave...\n\nExamples:\n  "Be peaceful and avoid wars at all costs"\n  "Extremely aggressive, conquer all neighbors"\n  "Make no agreements with other kingdoms"\n  "A cunning merchant who betrays allies for profit"'}
        rows={4}
        style={{
          width: '100%', background: 'hsl(220, 15%, 11%)',
          border: `1px solid ${parsed.hasContent ? 'rgba(168,85,247,0.4)' : 'hsl(220, 15%, 22%)'}`,
          borderRadius: '7px', padding: '10px 12px', color: 'hsl(45, 30%, 88%)', fontSize: '12px',
          outline: 'none', boxSizing: 'border-box', resize: 'vertical', lineHeight: 1.55,
          fontFamily: 'Georgia, serif', transition: 'border-color 0.2s',
        }}
      />
      {parsed.hasContent && (
        <div style={{ marginTop: '8px', padding: '10px 12px', background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.25)', borderRadius: '7px' }}>
          <div style={{ fontSize: '10px', color: '#c084fc', fontWeight: 700, letterSpacing: '0.06em', marginBottom: '8px' }}>🧠 AI INTERPRETATION</div>
          <div style={{ display: 'grid', gap: '5px' }}>
            {parsed.summary.map(s => (
              <div key={s.dimension} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '9px', color: 'hsl(45, 15%, 50%)', width: '58px', flexShrink: 0, textTransform: 'uppercase' }}>{s.label}</span>
                <div style={{ flex: 1, height: '5px', background: 'hsl(220, 15%, 18%)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${s.value}%`, height: '100%', background: personaBarColor(s.value), borderRadius: '3px', transition: 'width 0.4s' }} />
                </div>
                <span style={{ fontSize: '9px', color: 'hsl(45, 15%, 45%)', width: '24px', textAlign: 'right' }}>{s.value}</span>
              </div>
            ))}
          </div>
          {parsed.summary.length > 0 && (
            <div style={{ marginTop: '7px', fontSize: '10px', color: 'hsl(45, 15%, 50%)', lineHeight: 1.5, fontStyle: 'italic' }}>
              "{describePersonality(parsed.personality)}"
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SetupScreen() {
  const { setupConfig, setSetupConfig, startGame } = useGameStore();
  const [editingKingdom, setEditingKingdom] = useState<number | null>(null);

  const currentSizeKey: MapSizeKey = (() => {
    for (const k of SIZE_KEYS) {
      const p = MAP_SIZE_PRESETS[k];
      if (p.width === setupConfig.mapWidth && p.height === setupConfig.mapHeight) return k;
    }
    return 'medium';
  })();

  const addKingdom = () => {
    if (setupConfig.kingdoms.length >= 8) return;
    const idx = setupConfig.kingdoms.length;
    setSetupConfig({ kingdoms: [...setupConfig.kingdoms, {
      name: `Kingdom ${idx + 1}`, trait: 'peaceful',
      color: KINGDOM_COLORS[idx % KINGDOM_COLORS.length],
      symbol: KINGDOM_SYMBOLS[idx % KINGDOM_SYMBOLS.length],
      startX: 0, startY: 0,
    }]});
  };

  const removeKingdom = (idx: number) => {
    if (setupConfig.kingdoms.length <= 2) return;
    setSetupConfig({ kingdoms: setupConfig.kingdoms.filter((_, i) => i !== idx) });
    if (editingKingdom === idx) setEditingKingdom(null);
  };

  const updateKingdom = useCallback((idx: number, updates: Partial<KingdomConfig>) => {
    setSetupConfig({ kingdoms: setupConfig.kingdoms.map((k, i) => i === idx ? { ...k, ...updates } : k) });
  }, [setupConfig.kingdoms, setSetupConfig]);

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'hsl(220, 15%, 18%)', border: '1px solid hsl(220, 15%, 25%)',
    borderRadius: '6px', padding: '8px 10px', color: 'hsl(45, 30%, 90%)', fontSize: '13px',
    outline: 'none', boxSizing: 'border-box', fontFamily: 'Georgia, serif',
  };

  const chipStyle = (active: boolean, accentColor?: string): React.CSSProperties => ({
    padding: '7px 12px', borderRadius: '7px', cursor: 'pointer', fontSize: '11px', fontWeight: 600,
    border: `1px solid ${active ? (accentColor ?? 'hsl(40, 85%, 55%)') : 'hsl(220, 15%, 22%)'}`,
    background: active ? (accentColor ? accentColor + '22' : 'rgba(251,191,36,0.1)') : 'hsl(220, 15%, 14%)',
    color: active ? (accentColor ?? 'hsl(40, 85%, 70%)') : 'hsl(45, 15%, 50%)',
    transition: 'all 0.12s',
  });

  return (
    <div style={{ minHeight: '100vh', background: 'hsl(220, 20%, 6%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ maxWidth: '780px', width: '100%' }}>

        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ fontSize: '44px', marginBottom: '10px' }}>⚡</div>
          <h1 style={{ fontSize: '32px', fontWeight: 700, color: 'hsl(45, 80%, 70%)', marginBottom: '8px', letterSpacing: '0.05em', fontFamily: 'Georgia, serif' }}>
            REALM OF THE GODS
          </h1>
          <p style={{ color: 'hsl(45, 15%, 55%)', fontSize: '13px', letterSpacing: '0.1em' }}>
            SHAPE THE WORLD. WATCH IT BURN. OR LET IT FLOURISH.
          </p>
        </div>

        <div style={{ background: 'hsl(220, 18%, 10%)', border: '1px solid hsl(220, 15%, 20%)', borderRadius: '12px', padding: '24px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'hsl(45, 50%, 75%)', marginBottom: '14px', letterSpacing: '0.05em' }}>Name Your World</h2>
          <input
            type="text" value={setupConfig.worldName}
            onChange={e => setSetupConfig({ worldName: e.target.value })}
            placeholder="World name..."
            style={{ ...inputStyle, fontSize: '16px', padding: '12px 16px' }}
          />
        </div>

        <div style={{ background: 'hsl(220, 18%, 10%)', border: '1px solid hsl(220, 15%, 20%)', borderRadius: '12px', padding: '24px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'hsl(45, 50%, 75%)', marginBottom: '16px', letterSpacing: '0.05em' }}>🗺 World Size</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {SIZE_KEYS.map(key => {
              const preset = MAP_SIZE_PRESETS[key];
              const isActive = currentSizeKey === key;
              return (
                <button key={key} onClick={() => setSetupConfig({ mapWidth: preset.width, mapHeight: preset.height })}
                  style={{ ...chipStyle(isActive), display: 'flex', flexDirection: 'column', alignItems: 'flex-start', padding: '10px 14px', gap: '2px', background: 'none', fontFamily: 'Georgia, serif' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: isActive ? 'hsl(40, 85%, 70%)' : 'hsl(45, 20%, 65%)', ...(isActive ? { borderBottom: '1px solid hsl(40,85%,55%)' } : {}) }}>
                    {preset.label}
                  </span>
                  <span style={{ fontSize: '10px', color: 'hsl(45, 10%, 45%)' }}>{preset.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ background: 'hsl(220, 18%, 10%)', border: '1px solid hsl(220, 15%, 20%)', borderRadius: '12px', padding: '24px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'hsl(45, 50%, 75%)', marginBottom: '16px', letterSpacing: '0.05em' }}>⛰ Terrain Type</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
            {TERRAIN_KEYS.map(key => {
              const preset = TERRAIN_PRESETS[key];
              const isActive = setupConfig.terrainType === key;
              return (
                <button key={key} onClick={() => setSetupConfig({ terrainType: key })}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px',
                    borderRadius: '8px', cursor: 'pointer', fontFamily: 'Georgia, serif',
                    border: `1px solid ${isActive ? 'hsl(40, 85%, 55%)' : 'hsl(220, 15%, 22%)'}`,
                    background: isActive ? 'rgba(251,191,36,0.08)' : 'hsl(220, 15%, 14%)',
                    textAlign: 'left',
                  }}>
                  <span style={{ fontSize: '20px', flexShrink: 0 }}>{preset.icon}</span>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: isActive ? 'hsl(40, 85%, 70%)' : 'hsl(45, 20%, 70%)' }}>{preset.label}</div>
                    <div style={{ fontSize: '10px', color: 'hsl(45, 10%, 45%)', marginTop: '1px' }}>{preset.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ background: 'hsl(220, 18%, 10%)', border: '1px solid hsl(220, 15%, 20%)', borderRadius: '12px', padding: '24px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'hsl(45, 50%, 75%)', letterSpacing: '0.05em' }}>
              Kingdoms ({setupConfig.kingdoms.length}/8)
            </h2>
            <button
              onClick={addKingdom} disabled={setupConfig.kingdoms.length >= 8}
              style={{ background: 'hsl(40, 85%, 55%)', color: 'hsl(220, 20%, 8%)', border: 'none', borderRadius: '6px', padding: '8px 16px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', opacity: setupConfig.kingdoms.length >= 8 ? 0.5 : 1 }}
            >
              + Add Kingdom
            </button>
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            {setupConfig.kingdoms.map((k, idx) => (
              <div key={idx} style={{
                background: 'hsl(220, 15%, 14%)',
                border: `1px solid ${editingKingdom === idx ? k.color + '55' : 'hsl(220, 15%, 20%)'}`,
                borderRadius: '8px', overflow: 'hidden',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', cursor: 'pointer' }}
                  onClick={() => setEditingKingdom(editingKingdom === idx ? null : idx)}>
                  <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: k.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', flexShrink: 0 }}>
                    {k.symbol}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'hsl(45, 30%, 90%)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {k.name}
                      {k.behaviorPrompt && k.personalityOverride && Object.keys(k.personalityOverride).length > 0 && (
                        <span style={{ fontSize: '10px', color: '#c084fc', padding: '1px 5px', background: 'rgba(168,85,247,0.12)', borderRadius: '3px' }}>🤖 AI</span>
                      )}
                    </div>
                    <div style={{ color: 'hsl(45, 15%, 50%)', fontSize: '10px', textTransform: 'capitalize', marginTop: '1px' }}>{k.trait}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ color: 'hsl(45, 15%, 40%)', fontSize: '11px' }}>{editingKingdom === idx ? '▲' : '▼'}</span>
                    {setupConfig.kingdoms.length > 2 && (
                      <button onClick={e => { e.stopPropagation(); removeKingdom(idx); }}
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '16px', padding: '0 4px', lineHeight: 1 }}>×</button>
                    )}
                  </div>
                </div>

                {editingKingdom === idx && (
                  <div style={{ padding: '0 16px 16px', borderTop: '1px solid hsl(220, 15%, 18%)', paddingTop: '14px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                      <div>
                        <label style={{ display: 'block', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '5px', letterSpacing: '0.05em' }}>NAME</label>
                        <input type="text" value={k.name} onChange={e => updateKingdom(idx, { name: e.target.value })} style={inputStyle} />
                      </div>
                      <div>
                        <label style={{ display: 'block', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '5px', letterSpacing: '0.05em' }}>TRAIT</label>
                        <select value={k.trait} onChange={e => updateKingdom(idx, { trait: e.target.value as KingdomTrait })}
                          style={{ ...inputStyle, cursor: 'pointer' }}>
                          {TRAITS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                        </select>
                      </div>
                    </div>
                    <div style={{ color: 'hsl(45, 15%, 48%)', fontSize: '11px', background: 'hsl(220, 15%, 11%)', padding: '7px 10px', borderRadius: '5px', marginBottom: '10px', lineHeight: 1.5 }}>
                      {TRAIT_DESCRIPTIONS[k.trait]}
                    </div>
                    <div style={{ marginBottom: '10px' }}>
                      <label style={{ display: 'block', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '6px', letterSpacing: '0.05em' }}>COLOR</label>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {KINGDOM_COLORS.map(color => (
                          <div key={color} onClick={() => updateKingdom(idx, { color })}
                            style={{ width: '22px', height: '22px', borderRadius: '50%', background: color, cursor: 'pointer', border: `2px solid ${k.color === color ? 'white' : 'transparent'}`, transition: 'transform 0.1s', transform: k.color === color ? 'scale(1.15)' : 'scale(1)' }} />
                        ))}
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', color: 'hsl(45, 15%, 55%)', fontSize: '11px', marginBottom: '6px', letterSpacing: '0.05em' }}>SYMBOL</label>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {KINGDOM_SYMBOLS.map(symbol => (
                          <div key={symbol} onClick={() => updateKingdom(idx, { symbol })}
                            style={{ width: '30px', height: '30px', borderRadius: '6px', background: k.symbol === symbol ? k.color + '30' : 'hsl(220, 15%, 18%)', border: `1px solid ${k.symbol === symbol ? k.color : 'transparent'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '14px' }}>
                            {symbol}
                          </div>
                        ))}
                      </div>
                    </div>
                    <BehaviorPromptEditor kingdom={k} idx={idx} updateKingdom={updateKingdom} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={startGame}
          disabled={setupConfig.kingdoms.length < 2}
          style={{
            width: '100%', padding: '16px', background: 'linear-gradient(135deg, hsl(40, 85%, 50%), hsl(30, 90%, 45%))',
            color: 'hsl(220, 20%, 8%)', border: 'none', borderRadius: '10px', fontSize: '16px',
            fontWeight: 700, cursor: 'pointer', letterSpacing: '0.08em', fontFamily: 'Georgia, serif',
            boxShadow: '0 4px 20px rgba(0,0,0,0.4)', transition: 'opacity 0.15s',
            opacity: setupConfig.kingdoms.length < 2 ? 0.5 : 1,
          }}
        >
          ⚡ BEGIN THE SIMULATION
        </button>

        <div style={{ textAlign: 'center', marginTop: '12px', fontSize: '11px', color: 'hsl(45, 15%, 35%)' }}>
          {MAP_SIZE_PRESETS[currentSizeKey].label} map · {setupConfig.terrainType} terrain · {setupConfig.kingdoms.length} kingdoms · Map seed is randomized each game
        </div>
      </div>
    </div>
  );
}
