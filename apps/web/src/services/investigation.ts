import { api } from './api';

/** Mirrors app.schemas.investigation.FindingRead on the backend exactly. */
export interface BackendFinding {
  id: string;
  case_id: string;
  title: string;
  description: string | null;
  severity: string;
  confidence: number;
  status: string;
  evidence_refs: string[];
  ioc_refs: string[];
  mitre_refs: string[];
  source_agent: string | null;
  source_task_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateFindingPayload {
  title: string;
  description?: string;
  severity: string;
  confidence: number;
  evidence_refs?: string[];
  ioc_refs?: string[];
  mitre_refs?: string[];
  source_agent?: string;
}

export interface UpdateFindingPayload {
  title?: string;
  description?: string;
  severity?: string;
  confidence?: number;
  status?: string;
  evidence_refs?: string[];
  ioc_refs?: string[];
  mitre_refs?: string[];
}

/** Mirrors app.schemas.investigation.IOCRead on the backend exactly. */
export interface BackendIOC {
  id: string;
  case_id: string;
  ioc_type: string;
  value: string;
  normalized_value: string;
  reputation: string;
  confidence: number | null;
  first_seen: string | null;
  last_seen: string | null;
  source_count: number;
  sources: BackendIOCSource[];
}

export interface BackendIOCSource {
  id: string;
  source_agent: string | null;
  source_task_id: string | null;
  detail: string | null;
  created_at: string;
}

/** Mirrors app.schemas.investigation.InvestigationTaskRead on the backend exactly. */
export interface BackendInvestigationTask {
  id: string;
  case_id: string;
  parent_task_id: string | null;
  pipeline_task_id: string | null;
  assigned_agent: string | null;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  progress: number;
  result: Record<string, unknown> | null;
  error: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Mirrors app.schemas.investigation.ThreatLevelRead on the backend exactly. */
export interface BackendThreatLevel {
  id: string;
  case_id: string;
  threat_level: string;
  threat_score: number;
  explanation: string;
  factors: Record<string, unknown>;
  created_at: string;
}

/** Mirrors app.schemas.investigation.VerificationResultRead on the backend exactly. */
export interface BackendVerificationResult {
  id: string;
  case_id: string;
  task_id: string | null;
  finding_id: string | null;
  verdict: string;
  confidence: number;
  notes: string | null;
  created_at: string;
}

/** Mirrors app.schemas.investigation.TimelineEventRead on the backend exactly. */
export interface BackendTimelineEvent {
  id: string;
  case_id: string;
  event_type: string;
  actor: string | null;
  description: string | null;
  event_metadata: Record<string, unknown>;
  occurred_at: string;
}

/** Mirrors app.schemas.investigation.InvestigationContext on the backend exactly. */
export interface BackendInvestigationContext {
  case: Record<string, unknown>;
  evidence: Record<string, unknown>[];
  tasks: BackendInvestigationTask[];
  agent_results: Record<string, unknown>;
  findings: BackendFinding[];
  iocs: BackendIOC[];
  timeline: BackendTimelineEvent[];
  threat_level: BackendThreatLevel | null;
}

export const investigationService = {
  // Findings
  listFindings: (caseId: string, signal?: AbortSignal) => 
    api.get<BackendFinding[]>(`/cases/${caseId}/findings`, signal),
  
  getFinding: (caseId: string, findingId: string, signal?: AbortSignal) =>
    api.get<BackendFinding>(`/cases/${caseId}/findings/${findingId}`, signal),
  
  createFinding: (caseId: string, payload: CreateFindingPayload) =>
    api.post<BackendFinding>(`/cases/${caseId}/findings`, payload),
  
  updateFinding: (caseId: string, findingId: string, payload: UpdateFindingPayload) =>
    api.patch<BackendFinding>(`/cases/${caseId}/findings/${findingId}`, payload),
  
  deleteFinding: (caseId: string, findingId: string) =>
    api.delete<void>(`/cases/${caseId}/findings/${findingId}`),

  // IOCs
  listIOCs: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendIOC[]>(`/cases/${caseId}/iocs`, signal),
  
  getIOC: (caseId: string, iocId: string, signal?: AbortSignal) =>
    api.get<BackendIOC>(`/cases/${caseId}/iocs/${iocId}`, signal),

  // Investigation Tasks
  listTasks: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendInvestigationTask[]>(`/cases/${caseId}/tasks`, signal),
  
  getTask: (caseId: string, taskId: string, signal?: AbortSignal) =>
    api.get<BackendInvestigationTask>(`/cases/${caseId}/tasks/${taskId}`, signal),

  // Threat Level
  getThreatLevel: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendThreatLevel>(`/cases/${caseId}/threat-level`, signal),
  
  calculateThreatLevel: (caseId: string) =>
    api.post<BackendThreatLevel>(`/cases/${caseId}/threat-level/calculate`, {}),

  // Verification
  listVerifications: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendVerificationResult[]>(`/cases/${caseId}/verifications`, signal),
  
  createVerification: (caseId: string, payload: { 
    task_id?: string; 
    finding_id?: string; 
    verdict: string; 
    confidence: number; 
    notes?: string 
  }) => api.post<BackendVerificationResult>(`/cases/${caseId}/verifications`, payload),

  // Timeline
  listTimeline: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendTimelineEvent[]>(`/cases/${caseId}/timeline`, signal),

  // Investigation Context (aggregated view)
  getContext: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendInvestigationContext>(`/cases/${caseId}/context`, signal),

  // Start Investigation
  startInvestigation: (caseId: string, objective?: string, ceoProfileId?: string) =>
    api.post<{ run_id: string; status: string }>(`/cases/${caseId}/start`, {
      objective,
      ceo_profile_id: ceoProfileId,
    }),
};