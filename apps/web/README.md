# CyberResearch-X / NEXSUS Command Center (frontend)

Vite + React 19 + TypeScript + Tailwind v4. The backend is the source of truth; this UI displays and controls it.

## Run
    cp .env.example .env     # set VITE_API_BASE_URL (default http://localhost:8000/api/v1)
    npm install
    npm run dev              # http://localhost:3000
    npm run lint             # tsc --noEmit
    npm run test:run         # vitest
    npm run build

## Architecture
- **Auth gate** (`App.tsx`): the command center and all backend hooks mount only after login. No pre-filled credentials.
- **Agent registry vs live state** (`src/data/agentRegistry.ts`): eight specialists are defined statically
  (id = backend `agent_type`: malware_analysis, ioc_extraction, threat_intel, network_analysis, code_review,
  report_generator, memory, verification) with neutral runtime state. `effectiveAgents` in `App.tsx` overlays
  SSE events (`agent.started/finished/failed`) and investigation tasks on top, so the fleet and auto-assign are
  never empty on a fresh install. `canonicalAgentId()` normalises aliases/hyphens/display names.
- **Auto-assign** (`src/utils/autoAssignAgent.ts`): composite = Skill 45% + Bandwidth 35% + Performance 20%.
  Agents with no history use a neutral performance prior (70), not an invented success rate.
- **Data**: cases, IOCs, tasks, threat level, missions, activity and event stream come from the API / SSE.
  `mockData.ts` and the random-jitter `AgentSparkline` were removed. Empty states are shown when the API is down.

## Known gaps (honest status)
- Case reassign / status update are still client-side only (no backend endpoint yet).
- Provider list starts empty (no frontend service for the Provider Hub yet).
- CPU / memory / disk in System Overview show "—" until a backend metrics endpoint exists.
- "Specialist System Integrity" widget (synthetic diagnostics) is hidden by default; its data is not backed by telemetry.
- Phase 8/9 hooks (hypotheses, playbooks, graph) are in the Phase 11 repo but have no UI in this command center yet.
- Playwright E2E from the Phase 11 repo is NOT included: its `auth.setup.ts` did not compile and relied on `storageState`.
