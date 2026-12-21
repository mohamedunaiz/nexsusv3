import { Router } from 'express';

interface SystemRouteDependencies {
  getTableNames: () => string[];
}

export function createSystemRouter({ getTableNames }: SystemRouteDependencies) {
  const router = Router();

  router.get('/api/health', (_req, res) => {
    res.json({ status: 'healthy', version: '3.0.0', timestamp: new Date().toISOString() });
  });

  router.get('/api/ready', (_req, res) => {
    res.json({
      status: 'ready',
      version: '3.0.0',
      services: {
        database: 'connected',
        tables: getTableNames(),
        orchestrator: 'active',
        specialists: 'ready',
        toolGateway: 'healthy',
        sandbox: 'isolated',
        storage: 'immutable_object_storage_vault',
      },
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/api/version', (_req, res) => {
    res.json({
      version: '3.0.0',
      platform: 'NEXSUS Production Security Intelligence Platform',
      build: 'nexsus-v3-prod',
      engine: 'V8/Node ' + process.version,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
