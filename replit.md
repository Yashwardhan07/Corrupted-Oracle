# Glitch Oracle

A corrupted AI fortune teller — users ask questions and receive cryptic, fragmented prophecies with progressive UI decay effects.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/glitch-oracle run dev` — run the frontend (port 24039)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`, `AI_INTEGRATIONS_ANTHROPIC_API_KEY` — auto-set by Replit AI integration

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: Vite (no React — pure HTML/CSS/Vanilla TypeScript)
- API: Express 5
- AI: Anthropic claude-sonnet-4-6 via Replit AI Integrations (`@workspace/integrations-anthropic-ai`)
- DB: PostgreSQL + Drizzle ORM (provisioned but not used yet)

## Where things live

- `artifacts/glitch-oracle/index.html` — full HTML/CSS UI (CRT scanlines, sigil, input, prophecy display)
- `artifacts/glitch-oracle/src/oracle.ts` — vanilla TS entry: API calls, chaos decay, glitch animation
- `artifacts/api-server/src/routes/oracle.ts` — POST `/api/oracle` — proxies to Anthropic, returns prophecy
- `lib/integrations-anthropic-ai/` — Replit Anthropic integration client

## Architecture decisions

- No React — frontend is pure HTML/CSS/TypeScript served by Vite as a static module; keeps the "vanilla JS" spirit while using the monorepo toolchain
- Backend proxy required — Anthropic blocks direct browser→API calls (CORS), so the Express server acts as a thin proxy
- Replit AI Integrations for Anthropic — no user API key needed; billed to Replit credits
- Progressive chaos state stored in-memory in oracle.ts — no persistence needed for a demo
- CRT effects via CSS only: scanline overlay via `repeating-linear-gradient`, RGB split via `::before`/`::after` pseudo-elements with `clip-path` animation

## Product

- User types a question, clicks "Consult the Oracle"
- Claude returns a short cryptic prophecy (≤4 sentences, fragmented fortune-teller style)
- Response is typed out character-by-character with RGB-split glitch animation
- Each query increments a chaos counter (max 5): background darkens/reddens, scanlines intensify, layout drifts, fonts skew
- History of recent consultations shown below

## User preferences

- HTML/CSS/Vanilla JS (no React frameworks in the frontend)
- Model: claude-sonnet-4-6 (claude-sonnet-4-20250514 not available via Replit integration)
- No auth, no database for user data — demo-ready on first load
- Dark background #0a0000, accent #ff963c, VT323 + Share Tech Mono fonts

## Gotchas

- The API server must be restarted after any route changes (`artifacts/api-server`)
- Anthropic env vars are auto-managed — never set them manually
- `import.meta.env.BASE_URL` is available in the Vite module script for path-aware routing

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `ai-integrations-anthropic` skill for Anthropic integration usage
