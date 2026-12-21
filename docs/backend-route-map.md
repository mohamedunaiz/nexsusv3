# Backend route and dependency map

This inventory describes the current Express API, not the planned production
architecture. `server.ts` still owns most handlers and application state.
Routes listed as extracted are mounted by the `server.ts` bootstrap.

## Route inventory

| Method | Path | Module |
| --- | --- | --- |
| GET | `/api/health` | `src/api/routes/systemRoutes.ts` |
| GET | `/api/ready` | `src/api/routes/systemRoutes.ts` |
| GET | `/api/version` | `src/api/routes/systemRoutes.ts` |
| GET | `/api/database/schema` | `server.ts` |
| GET | `/api/audit-logs` | `server.ts` |
| GET, POST | `/api/users` | `server.ts` |
| GET | `/api/auth/csrf-token` | `server.ts` |
| GET | `/api/auth/me` | `server.ts` |
| POST | `/api/auth/role` | `server.ts` |
| POST | `/api/auth/bootstrap` | `server.ts` |
| POST | `/api/auth/login` | `server.ts` |
| POST | `/api/auth/logout` | `server.ts` |
| GET | `/api/sandbox/status` | `server.ts` |
| POST | `/api/sandbox/detonate` | `server.ts` |
| GET | `/api/tools`, `/api/tools/logs`, `/api/tools/logs/recent` | `server.ts` |
| POST | `/api/tools/execute` | `server.ts` |
| POST | `/api/tools/:id/toggle`, `/api/tools/:id/enable`, `/api/tools/:id/disable`, `/api/tools/:id/connect`, `/api/tools/:id/test` | `server.ts` |
| PUT | `/api/tools/:id/permissions` | `server.ts` |
| DELETE | `/api/tools/:id` | `server.ts` |
| GET | `/api/malware-intel/stats`, `/samples`, `/samples/:id` | `server.ts` |
| POST | `/api/malware-intel/samples/upload`, `/samples/similarity`, `/samples/:id/rescan` | `server.ts` |
| PUT | `/api/malware-intel/samples/:id/label` | `server.ts` |
| POST | `/api/malware-intel/pcap/decode` | `server.ts` |
| GET | `/api/malware-intel/reports` | `server.ts` |
| POST | `/api/malware-intel/reports/upload` | `server.ts` |
| GET | `/api/malware-intel/knowledge/families`, `/knowledge/iocs`, `/rules`, `/datasets`, `/regression-test`, `/model/versions`, `/models`, `/evaluate`, `/system-metrics` | `server.ts` |
| POST | `/api/malware-intel/rules` | `server.ts` |
| DELETE | `/api/malware-intel/rules/:id` | `server.ts` |
| POST | `/api/malware-intel/datasets/upload`, `/model/train`, `/evaluate` | `server.ts` |
| GET, POST | `/api/investigations` | `server.ts` |
| GET | `/api/investigations/live-activity`, `/investigations/:id`, `/investigations/:id/report`, `/investigations/:id/trace/:findingId`, `/investigations/:id/events` | `server.ts` |
| POST | `/api/investigations/:id/transition`, `/investigations/:id/events` | `server.ts` |
| GET | `/api/news/daily-current-affairs`, `/api/news/fetch-feed` | `src/api/routes/newsRoutes.ts` |
| POST | `/api/news/daily-current-affairs`, `/api/news/fetch-feed` | `src/api/routes/newsRoutes.ts` |
| POST | `/api/ai/chat` | `src/api/routes/aiRoutes.ts` |

The production SPA fallback is also registered in `server.ts` after API routes.

## Dependency and state map

| Route group | Main dependencies and state |
| --- | --- |
| System | `systemRoutes.ts` receives `getTableNames` from `productionDb`; health and version do not access persistence. |
| Users, auth, audit, database schema | `server.ts` module state (`currentActiveUser`, `CSRF_TOKEN`, in-memory investigation/tool/sample data), `requireRole`, authentication helpers, and `productionDb`. |
| Sandbox | `runIsolatedDynamicSandboxTelemetry`, persisted sample lookups, and role middleware. The telemetry helper is synthetic; it does not execute samples in a real sandbox. |
| Tools | `inMemoryTools`, `inMemoryLogs`, external `fetch`, and role middleware for administrative changes. |
| Malware intelligence | In-memory seed collections, malware-evaluation utilities, upload middleware, filesystem quarantine, persistence helper functions, and `productionDb`. |
| Investigations | `inMemoryInvestigations`, investigation event state, IOC extraction, malware-analysis helpers, persistence helpers, and role middleware on selected mutations. |
| News and feeds | `newsRoutes.ts` owns its static default articles and uses global `fetch` for RSS requests. The daily-affairs response is static; it is not a persisted live-intelligence feed. |
| AI chat | `aiRoutes.ts` uses `GEMINI_API_KEY` and Google GenAI when configured, otherwise a deterministic response generator. The fallback is not evidence of specialist-agent execution. |

Express JSON, URL-encoded body, and cookie middleware are configured in
`server.ts` before route registration. The local JSON snapshot adapter lives in
`src/utils/productionDatabase.ts`; several route groups still keep separate
in-memory collections, so the adapter is not yet the single source of truth.
