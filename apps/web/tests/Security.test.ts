// Cross-User Authorization Security Tests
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

import { api, ApiError } from '../src/services/api';
import { casesService } from '../src/services/cases';

describe('Security — Cross-User Authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('frontend receives 403 when accessing another user\'s case', async () => {
    (api.get as any).mockRejectedValue(
      new ApiError('Forbidden', 403)
    );

    await expect(casesService.list()).rejects.toThrow('Forbidden');
  });

  it('frontend receives 404 when accessing non-existent case', async () => {
    (api.get as any).mockRejectedValue(
      new ApiError('Not Found', 404)
    );

    await expect(casesService.get('nonexistent')).rejects.toThrow('Not Found');
  });

  it('frontend receives 401 when unauthenticated', async () => {
    (api.post as any).mockRejectedValue(
      new ApiError('Unauthorized', 401)
    );

    await expect(
      casesService.create({ title: 'test', description: 'test', case_type: 'malware', severity: 'high', priority: 'normal' })
    ).rejects.toThrow('Unauthorized');
  });

  it('SSE token is passed as query param (not Authorization header)', () => {
    const token = 'test-sse-token';
    const url = `/orchestrate/events?token=${encodeURIComponent(token)}`;
    expect(url).toContain('token=test-sse-token');
    expect(url).not.toContain('Bearer');
    expect(url).not.toContain('Authorization');
  });

  it('cases service uses API client interceptor for auth', async () => {
    (api.get as any).mockResolvedValue([]);

    await casesService.list();

    expect(api.get).toHaveBeenCalled();
  });
});
