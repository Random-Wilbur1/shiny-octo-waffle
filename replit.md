# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Realm of the Gods (`artifacts/3d-game`)
- **Type**: React + Vite frontend game (no backend required)
- **Preview path**: `/`
- **Description**: Offline god-simulator game with AI-driven kingdoms
- **State management**: Zustand
- **Key files**:
  - `src/engine/types.ts` — all game type definitions
  - `src/engine/constants.ts` — biomes, traits, god powers configuration
  - `src/engine/mapGen.ts` — procedural map generation with noise functions
  - `src/engine/simulation.ts` — AI simulation engine (resources, warfare, diplomacy, events)
  - `src/engine/gameStore.ts` — Zustand game state store
  - `src/components/SetupScreen.tsx` — world/kingdom setup UI
  - `src/components/GameScreen.tsx` — main game layout
  - `src/components/GameMap.tsx` — 2D grid map renderer
  - `src/components/EventLog.tsx` — live world event feed
  - `src/components/KingdomPanel.tsx` — kingdom stats sidebar
  - `src/components/GodPowers.tsx` — player intervention panel
  - `src/components/StatsPanel.tsx` — world statistics dashboard
  - `src/components/GameControls.tsx` — simulation speed/pause controls

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
