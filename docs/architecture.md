# NEXSUS V3 Architecture (current repository)

## Runtime topology

```text
Browser
  |
  v
React 19 + Vite 6
  |
  | HTTP / JSON
  v
Express 5 + TypeScript (server.ts)
  |-- REST endpoints
  |-- Google GenAI integration (optional; GEMINI_API_KEY)
  |-- IOC extraction and malware static-analysis utilities
  |-- Local JSON snapshot adapter
  |-- Local quarantine and sample-object directories
  |
  +-- Production: serves the built dist/ directory
  +-- Development: mounts Vite middleware
```

## Runtime entry points

- `npm run dev` -> `tsx server.ts`, with Vite middleware.
- `npm run build` -> Vite frontend build.
- `npm start` -> `tsx server.ts`; set `NODE_ENV=production` to serve the build.

Node.js 22.14+ is the supported runtime. The historical `python-server/` backend is not in the current repository and must not appear in current setup instructions.

## Persistence boundary

The current `src/utils/productionDatabase.ts` module is a local JSON snapshot store. It writes a snapshot to `NEXSUS_DATA_DIR/relational_tables.db.json` and stores quarantine/sample files below the same data root.

This is **not a relational database**. It has no SQL transactions, multi-process locking, distributed coordination, or safe shared-volume semantics. It is suitable only as a temporary single-process adapter. The Firebase Web SDK in `src/firebase.ts` is a separate browser-side integration; it does not automatically make the Express server's in-memory state durable in Firestore.

The snapshot writer uses a temporary file and rename to avoid exposing a partially written JSON file. A malformed existing snapshot now fails startup rather than silently replacing data with defaults. Persistence errors are surfaced to callers.

## Security and trust boundaries

- Uploaded samples are untrusted bytes and must never be executed by the API process.
- Static analysis and LLM-assisted interpretation must retain separate provenance.
- The current dynamic-sandbox telemetry helper is synthetic and does not launch gVisor or a microVM.
- The current object-storage URI is a compatibility label; local file paths are the actual storage mechanism.
- Production deployments need a separately reviewed sandbox service and durable object storage.

## Target production topology

```text
React/Vite
    |
API gateway / Express services
    |-- PostgreSQL (authoritative structured state)
    |-- Durable object storage (evidence and artifacts)
    |-- Queue (agent jobs and retries)
    |-- Isolated malware sandbox service (separate trust boundary)
    |-- AI provider adapter (optional)
    +-- Audit/metrics/logging
```

The target topology is a migration plan, not the current implementation.
