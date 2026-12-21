# Database Persistence — Current State and Migration Plan

## Current implementation

The current backend does **not** use PostgreSQL. `src/utils/productionDatabase.ts` maintains a typed in-memory object and serializes it to a JSON snapshot:

- Snapshot: `$NEXSUS_DATA_DIR/relational_tables.db.json`
- Quarantine: `$NEXSUS_DATA_DIR/quarantine_vault/`
- Local sample objects: `$NEXSUS_DATA_DIR/object_storage_samples/`
- Default data root: `./data/nexsus`

The directory is ignored by Git. Set `NEXSUS_DATA_DIR` to an absolute path on a persistent volume in deployment. The process must have exclusive write access.

The snapshot adapter now writes through a unique temporary file and renames it into place. It does not silently swallow snapshot-write failures. A corrupt snapshot causes an explicit startup error rather than being overwritten by seed data.

## Important limitations

This is a **single-process interim adapter**, not a production database:

1. No SQL schema, constraints, indexes, or migrations.
2. No multi-process or multi-replica locking.
3. No transaction isolation or rollback.
4. Synchronous full-snapshot writes can become slow as data grows.
5. Local sample storage is not remote object storage.
6. A container restart is safe only if `NEXSUS_DATA_DIR` is mounted to persistent storage.
7. Existing state previously stored under the OS temporary directory is not automatically moved.

Do not run multiple server replicas against one JSON snapshot file.

## Existing logical collections

The application currently models users, cases, investigations, tasks, evidence, IOCs, findings, agent events, malware samples, analyses, datasets, models, reports, detection rules, tools, tool logs and audit logs. These are in-memory object collections, not yet PostgreSQL tables.

## Local configuration

Example:

```dotenv
NEXSUS_DATA_DIR=./data/nexsus
```

For Docker, mount a persistent host volume or named volume at `/app/data` and keep `NEXSUS_DATA_DIR=/app/data/nexsus`.

Back up the complete data directory, including quarantine and object files. Restrict access because it can contain sensitive investigation data and malware samples.

## Moving existing data

Before changing the data root:

1. Stop NEXSUS so no writes occur.
2. Locate the previous `nexsus_v3_production_storage` directory under the OS temporary directory.
3. Back up the complete directory.
4. Copy its contents into the new `NEXSUS_DATA_DIR` directory, preserving file names and permissions.
5. Start NEXSUS and verify the expected cases, samples, reports and audit entries.
6. Keep the backup until the migration has been validated.

Do not copy data while the server is running.

## PostgreSQL migration plan

PostgreSQL is the recommended authoritative store for production and multi-instance deployments. The next database milestone should:

1. Add a PostgreSQL driver and connection configuration.
2. Define versioned SQL migrations for the logical collections above.
3. Introduce repository interfaces so route handlers no longer mutate `productionDb.tables` directly.
4. Move route reads/writes to asynchronous repository methods.
5. Use database transactions for multi-record investigation and evidence operations.
6. Add indexes for owner, case, investigation, status, timestamps and IOC hashes.
7. Store evidence bytes in durable object storage; keep metadata and checksums in PostgreSQL.
8. Add integration tests against a disposable PostgreSQL instance.
9. Provide a one-time, restartable JSON-to-PostgreSQL migration with row counts and checksum verification.
10. Remove the JSON adapter only after migration and rollback procedures are tested.

No PostgreSQL adapter or migration is included in this phase. The current change improves local persistence behavior and documents the honest migration boundary; it does not claim to complete the PostgreSQL milestone.
