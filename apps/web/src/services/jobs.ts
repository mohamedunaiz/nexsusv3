import { api } from './api';

/** Phase 10 Jobs backend response types */
interface BackendJob {
  id: string;
  status: string;
  job_type: string;
  progress: number;
  owner_id: string | null;
  case_id: string | null;
  target_id: string | null;
  error: string | null;
  retry_count: number;
  result: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  started_at: string | null;
  completed_at: string | null;
}

/** Phase 10 Jobs service */
export const jobsService = {
  // Create a job
  createJob: (payload: {
    case_id?: string;
    job_type?: string;
    priority?: number;
    idempotency_key?: string;
    target_id?: string;
  }, signal?: AbortSignal) =>
    api.post<BackendJob>(`/jobs`, payload, signal),

  // List jobs
  listJobs: (params?: {
    case_id?: string;
    status?: string;
    limit?: number;
  }, signal?: AbortSignal) => {
    const searchParams = new URLSearchParams();
    if (params?.case_id) searchParams.append('case_id', params.case_id);
    if (params?.status) searchParams.append('status', params.status);
    if (params?.limit) searchParams.append('limit', String(params.limit));
    return api.get<BackendJob[]>(`/jobs${searchParams.toString() ? `?${searchParams.toString()}` : ''}`, signal);
  },

  // Get job details
  getJob: (jobId: string, signal?: AbortSignal) =>
    api.get<BackendJob>(`/jobs/${jobId}`, signal),

  // Cancel job
  cancelJob: (jobId: string, signal?: AbortSignal) =>
    api.post<BackendJob>(`/jobs/${jobId}/cancel`, {}, signal),

  // Get job status
  getJobStatus: (jobId: string, signal?: AbortSignal) =>
    api.get<{ id: string; status: string; progress: number }>(`/jobs/${jobId}/status`, signal),
};