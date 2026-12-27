import { api, ApiError } from './api';

/** Mirrors app.schemas.orchestration.TaskRead on the backend exactly. */
export interface BackendTask {
  id: string;
  description: string;
  assigned_agent: string | null;
  status: string;
  attempts: number;
  error: string | null;
  result: Record<string, unknown> | null;
}

/** Mirrors app.schemas.orchestration.RunRead on the backend exactly. */
export interface BackendRun {
  id: string;
  objective: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  final_report: string | null;
  error: string | null;
  tasks: BackendTask[];
}

/** Mirrors app.schemas.orchestration.AgentSnapshot on the backend exactly. */
export interface BackendAgentSnapshot {
  agent_type: string;
  name: string;
  model: string;
  status: string;
  enabled: boolean;
  last_run_at: string | null;
  last_error: string | null;
  run_count: number;
}

/** Mirrors app.schemas.orchestration.AgentDetail on the backend exactly. */
export interface BackendAgentDetail {
  agent_type: string;
  name: string;
  model: string;
  description: string;
  status: string;
  enabled: boolean;
  last_run_at: string | null;
  last_error: string | null;
  run_count: number;
  last_task_description: string | null;
  last_result: Record<string, unknown> | null;
  history: Record<string, unknown>[];
}

export interface SubmitObjectivePayload {
  objective: string;
  case_id?: string;
  file?: File;
}

export const orchestrationService = {
  /** POST /orchestrate — start a full investigation run */
  submit: async (payload: SubmitObjectivePayload): Promise<BackendRun> => {
    const form = new FormData();
    form.append('objective', payload.objective);
    if (payload.case_id) form.append('case_id', payload.case_id);
    if (payload.file) form.append('file', payload.file);
    
    // Use upload for multipart/form-data
    const { apiRequest } = await import('./api');
    const token = localStorage.getItem('nexsus.accessToken');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    // Don't set Content-Type for FormData - browser sets it with boundary
    
    const response = await fetch(`${(import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'}/orchestrate`, {
      method: 'POST',
      headers,
      body: form,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(
        errorData.message || `Request failed with status ${response.status}`,
        response.status,
        errorData.errors ?? []
      );
    }
    
    const data = await response.json();
    return data.data;
  },

  /** GET /orchestrate — list recent runs */
  list: (signal?: AbortSignal) => api.get<BackendRun[]>('/orchestrate', signal),

  /** GET /orchestrate/{run_id} — get a specific run */
  get: (runId: string, signal?: AbortSignal) => api.get<BackendRun>(`/orchestrate/${runId}`, signal),

  /** GET /orchestrate/events — SSE stream */
  // Note: SSE is handled via hook, not a simple fetch call

  /** GET /agents — list all agents (from agents endpoint) */
  listAgents: (signal?: AbortSignal) => api.get<BackendAgentSnapshot[]>('/agents', signal),

  /** GET /agents/{agent_type} — get agent detail */
  getAgent: (agentType: string, signal?: AbortSignal) => api.get<BackendAgentDetail>(`/agents/${agentType}`, signal),
};