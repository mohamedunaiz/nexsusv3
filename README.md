# CyberResearch-X — NEXSUS SOC Command Center v3

NEXSUS is an AI-assisted security operations command center with a React dashboard, a TypeScript/Express API, specialist investigation workflows, malware static-analysis utilities, IOC extraction, and evidence handling.

> **Runtime note:** The current backend is Node.js + Express + TypeScript. The historical Python/FastAPI backend is not present in this repository. Do not use the old Python setup instructions.

## Current architecture

- **Frontend:** React 19 + Vite 6.
- **API and application server:** Express 5 + TypeScript in `server.ts`.
- **Runtime:** Node.js 22.14 or newer; `tsx` runs the TypeScript server in development and production.
- **AI provider integration:** Google GenAI SDK, enabled when `GEMINI_API_KEY` is configured.
- **Client-side identity/data integration:** Firebase Web SDK. This is separate from the server's local snapshot store; see [Architecture](docs/architecture.md).
- **Current server persistence:** local JSON snapshot files under `NEXSUS_DATA_DIR`. This is an interim, single-process adapter—not PostgreSQL and not suitable for multiple server replicas.

## Malware analysis boundary

The repository contains static feature extraction, rule-based checks, similarity/classification utilities, and IOC extraction. Uploaded samples are written to local quarantine/object directories. The current dynamic-sandbox telemetry function is synthetic; it does **not** start gVisor, a microVM, or execute uploaded samples. Dynamic execution must remain disabled until a separately deployed and reviewed isolation service is connected.

The LLM is an analysis assistant, not the source of deterministic malware verdicts. Preserve structured evidence and provenance in investigation results.

## Requirements

- Node.js **22.14+**
- npm 10+ (or a compatible package manager)
- A writable persistent directory for runtime state

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

The Express server mounts Vite middleware in development. By default it listens on port `3000`.

## Build and verification

```bash
npm run typecheck
npm test
npm run build
npm start
```

- `npm run typecheck` runs TypeScript checking.
- `npm test` runs the Vitest suite.
- `npm run build` builds the frontend into `dist/`.
- `npm start` runs the Express server through `tsx` in production mode; set `NODE_ENV=production` so it serves `dist/`.

## Configuration

Copy `.env.example` to `.env`. Configure only the values needed for the environment.

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port; defaults to `3000`. |
| `NODE_ENV` | Set to `production` to serve the built frontend. |
| `NEXSUS_DATA_DIR` | Durable directory for JSON snapshot, quarantine and local sample objects. |
| `GEMINI_API_KEY` | Optional Google GenAI API key. |
| `ALLOWED_ORIGINS` | Allowed browser origins, where supported by the API configuration. |
| `JWT_SECRET`, `CSRF_SECRET`, `TOOL_ENCRYPTION_KEY` | Security secrets used by relevant application modules. |
| `ADMIN_INITIAL_PASSWORD`, `ANALYST_INITIAL_PASSWORD`, `VIEWER_INITIAL_PASSWORD` | Bootstrap credentials for the relevant auth flow. |

Never commit real `.env` files, API keys, credentials, uploaded evidence, or runtime data.

## Persistence and deployment

The JSON snapshot adapter is a temporary single-instance implementation. Configure `NEXSUS_DATA_DIR` to a durable mounted volume, restrict filesystem access, and back up the directory. Do not run multiple API replicas against the same JSON file.

For production multi-instance use, replace the adapter with PostgreSQL and a dedicated object-storage service. The required migration plan and current limitations are documented in [Database Persistence](docs/database-persistence.md).

The current `s3://` evidence URI is a compatibility label; it does not prove that an S3 bucket or remote object store is connected.

## Security principles

1. Treat uploaded files as untrusted data.
2. Never execute malware on the API host.
3. Keep API credentials server-side.
4. Enforce authentication and role authorization on every protected API.
5. Keep audit and evidence provenance.
6. Fail closed when persistence or quarantine writes fail.
7. Do not describe simulated agent output or sandbox telemetry as verified observations.

## Project documents

- [Architecture and runtime boundaries](docs/architecture.md)
- [Database persistence status and migration plan](docs/database-persistence.md)
- [Firestore security specification](security_spec.md)
- [Production pages notes](PRODUCTION_PAGES.md)

## Author

**Mohamed Unaiz** — Cybersecurity • SOC • Threat Intelligence • Malware Analysis • AI Security
