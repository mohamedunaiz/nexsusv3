import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    upload: vi.fn(),
  },
  ApiError: class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
}));

import { api } from '../src/services/api';
import { investigationService } from '../src/services/investigation';

describe('Investigation Service — Real Backend Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls POST /cases/{id}/start to start an investigation', async () => {
    (api.post as any).mockResolvedValue({
      run_id: 'run-123',
      status: 'completed',
    });

    const result = await investigationService.startInvestigation('case-1', 'Analyze malware sample');

    expect(api.post).toHaveBeenCalledWith('/cases/case-1/start', {
      objective: 'Analyze malware sample',
      ceo_profile_id: undefined,
    });
    expect(result.run_id).toBe('run-123');
  });

  it('fetches investigation context via GET /cases/{id}/context', async () => {
    (api.get as any).mockResolvedValue({
      case: { id: 'case-1', title: 'Test Case' },
      threat_level: 'HIGH',
      threat_score: 0.85,
      findings: [],
      iocs: [],
      tasks: [],
    });

    const ctx = await investigationService.getContext('case-1');

    expect(api.get).toHaveBeenCalledWith('/cases/case-1/context', undefined);
    expect(ctx.case).toBeDefined();
    expect(ctx.case.id).toBe('case-1');
  });

  it('fetches findings via GET /cases/{id}/findings', async () => {
    (api.get as any).mockResolvedValue([
      { id: 'f-1', title: 'C2 beacon detected', severity: 'critical' },
    ]);

    const findings = await investigationService.listFindings('case-1');

    expect(api.get).toHaveBeenCalledWith('/cases/case-1/findings', undefined);
    expect(findings).toHaveLength(1);
  });

  it('fetches IOCs via GET /cases/{id}/iocs', async () => {
    (api.get as any).mockResolvedValue([
      { id: 'ioc-1', value: '192.168.1.1', type: 'ipv4' },
    ]);

    const iocs = await investigationService.listIOCs('case-1');

    expect(api.get).toHaveBeenCalledWith('/cases/case-1/iocs', undefined);
    expect(iocs).toHaveLength(1);
  });

  it('calculates threat level via POST /cases/{id}/threat-level/calculate', async () => {
    (api.post as any).mockResolvedValue({
      case_id: 'case-1',
      threat_level: 'CRITICAL',
      threat_score: 0.95,
      changed: true,
    });

    const result = await investigationService.calculateThreatLevel('case-1');

    expect(api.post).toHaveBeenCalledWith('/cases/case-1/threat-level/calculate', {});
    expect(result.threat_level).toBe('CRITICAL');
  });
});
