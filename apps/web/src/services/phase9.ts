import { api } from './api';

/** Phase 9 backend response types */
interface BackendDecision {
  id: string;
  case_id: string;
  decision: string;
  confidence: number;
  reasoning: string;
  created_at: string;
}

interface BackendCaseState {
  status: string;
}

interface BackendOverride {
  id: string;
  case_id: string;
  override_type: string;
  analyst_resolution: string;
}

interface BackendResponseAction {
  id: string;
  case_id: string;
  action: string;
  priority: string;
  status: string;
}

interface BackendPlaybook {
  id: string;
  name: string;
  case_type: string;
  status: string;
  steps: any[];
  description?: string;
  tags?: string[];
  step_count: number;
}

interface BackendPlaybookExecution {
  id: string;
  playbook_id: string;
  case_id: string;
  current_step: number;
  step_status?: any;
  result?: any;
  completed_at?: string;
  started_by?: string;
  started_at?: string;
}

interface BackendEvidenceRequest {
  id: string;
  case_id: string;
  evidence_type: string;
  status: string;
  priority: string;
  reason?: string;
  gap_id?: string;
  decision_id?: string;
  related_ioc_id?: string;
  related_finding_id?: string;
  timeframe_start?: string;
  timeframe_end?: string;
  requested_by: string;
  created_at: string;
}

interface BackendKnowledgeGraph {
  nodes: any[];
  edges: any[];
}

interface BackendCrossCaseHistory {
  ioc_id: string;
  ioc_value: string;
  ioc_type: string;
  prior_cases_count: number;
  prior_verdicts: Record<string, number>;
}

interface BackendCampaignDetection {
  campaigns: any[];
  ioc_clusters: any[];
}

interface BackendAttackChain {
  id: string;
  case_id: string;
  coverage_pct: number;
  observed_count: number;
  inferred_count: number;
  missing_count: number;
  techniques?: any[];
  narrative?: string;
}

interface BackendRiskAssessment {
  id: string;
  case_id: string;
  overall_risk: string;
  risk_score: number;
  requires_escalation: boolean;
  created_at: string;
}

interface BackendReportV2 {
  id: string;
  case_id: string;
  report_version: string;
  generated_at: string;
  author_id: string;
}

/** Phase 9 service */
export const phase9Service = {
  // Decisions
  makeDecision: (caseId: string, signal?: AbortSignal) =>
    api.post<{ id: string; decision: string; confidence: number }>(`/cases/${caseId}/decisions`, {}, signal),

  listDecisions: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendDecision[]>(`/cases/${caseId}/decisions`, signal),

  // Case State Machine
  transitionCase: (caseId: string, targetState: string, reason?: string, signal?: AbortSignal) =>
    api.post<BackendCaseState>(`/cases/${caseId}/transition`, { target_state: targetState, reason }, signal),

  resolveCase: (caseId: string, conclusion?: string, signal?: AbortSignal) =>
    api.post<BackendCaseState>(`/cases/${caseId}/resolve`, { conclusion }, signal),

  reopenCase: (caseId: string, signal?: AbortSignal) =>
    api.post<BackendCaseState>(`/cases/${caseId}/reopen`, {}, signal),

  // Analyst Overrides
  createOverride: (caseId: string, payload: {
    analyst_id: string;
    override_type: string;
    analyst_resolution: string;
    reason?: string;
    decision_id?: string;
    original_decision?: string;
    previous_value?: Record<string, unknown>;
    new_value?: Record<string, unknown>;
  }, signal?: AbortSignal) =>
    api.post<{ id: string }>(`/cases/${caseId}/overrides`, payload, signal),

  applyOverride: (caseId: string, overrideId: string, signal?: AbortSignal) =>
    api.post<BackendCaseState>(`/cases/${caseId}/overrides/${overrideId}/apply`, {}, signal),

  listOverrides: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendOverride[]>(`/cases/${caseId}/overrides`, signal),

  // Response Actions
  planResponse: (caseId: string, signal?: AbortSignal) =>
    api.post<BackendResponseAction[]>(`/cases/${caseId}/response/plan`, {}, signal),

  listResponseActions: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendResponseAction[]>(`/cases/${caseId}/response`, signal),

  updateResponseAction: (actionId: string, payload: {
    status: string;
    executed_by?: string;
    execution_result?: Record<string, unknown>;
  }, signal?: AbortSignal) =>
    api.patch<{ id: string; status: string }>(`/response/${actionId}`, payload, signal),

  // Playbooks
  seedPlaybooks: (signal?: AbortSignal) =>
    api.post<{ inserted: number }>(`/playbooks/seed`, {}, signal),

  listPlaybooks: (signal?: AbortSignal) =>
    api.get<BackendPlaybook[]>(`/playbooks`, signal),

  createPlaybook: (payload: {
    name: string;
    case_type: string;
    steps: any[];
    description?: string;
    tags?: string[];
  }, signal?: AbortSignal) =>
    api.post<{ id: string }>(`/playbooks`, payload, signal),

  startPlaybook: (playbookId: string, caseId: string, startedBy?: string, signal?: AbortSignal) =>
    api.post<{
      id: string;
      step_status: any;
      result: any;
      completed_at?: string;
    }>(`/playbooks/${playbookId}/start`, { case_id: caseId, started_by: startedBy }, signal),

  listPlaybookExecutions: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendPlaybookExecution[]>(`/cases/${caseId}/playbook-executions`, signal),

  // Evidence Requests
  createEvidenceRequest: (caseId: string, payload: {
    evidence_type: string;
    source?: string;
    target?: string;
    priority: string;
    reason?: string;
    gap_id?: string;
    decision_id?: string;
    related_ioc_id?: string;
    related_finding_id?: string;
    timeframe_start?: string;
    timeframe_end?: string;
  }, signal?: AbortSignal) =>
    api.post<{ id: string }>(`/cases/${caseId}/evidence-requests`, payload, signal),

  createEvidenceRequestFromGap: (caseId: string, gapId: string, requestedBy?: string, signal?: AbortSignal) =>
    api.post<{ id: string }>(`/cases/${caseId}/evidence-requests/from-gap`, { gap_id: gapId, requested_by: requestedBy }, signal),

  listEvidenceRequests: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendEvidenceRequest[]>(`/cases/${caseId}/evidence-requests`, signal),

  updateEvidenceRequest: (requestId: string, payload: {
    status: string;
    result_summary?: string;
    result_file_id?: string;
  }, signal?: AbortSignal) =>
    api.patch<{ id: string; status: string }>(`/evidence-requests/${requestId}`, payload, signal),

  // Knowledge Graph
  getKnowledgeGraph: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendKnowledgeGraph>(`/cases/${caseId}/knowledge-graph`, signal),

  // Cross-Case Intelligence
  crossCaseScan: (caseId: string, signal?: AbortSignal) =>
    api.post<BackendCrossCaseHistory[]>(`/cases/${caseId}/cross-case-scan`, {}, signal),

  // Campaign Detection
  detectCampaign: (caseId: string, signal?: AbortSignal) =>
    api.post<BackendCampaignDetection>(`/cases/${caseId}/campaigns/detect`, {}, signal),

  listCampaigns: (signal?: AbortSignal) =>
    api.get<{ id: string; name: string; confidence: number; supporting_cases_count: number }[]>(`/campaigns`, signal),

  // Attack Chain
  reconstructAttackChain: (caseId: string, signal?: AbortSignal) =>
    api.post<BackendAttackChain>(`/cases/${caseId}/attack-chain`, {}, signal),

  getAttackChain: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendAttackChain>(`/cases/${caseId}/attack-chain`, signal),

  // Risk Assessment
  assessRisk: (caseId: string, payload: {
    asset_criticality: string;
    exposure: string;
    impact: string;
    impact_description?: string;
  }, signal?: AbortSignal) =>
    api.post<{ id: string; overall_risk: string; risk_score: number; requires_escalation: boolean }>(`/cases/${caseId}/risk`, payload, signal),

  listRiskAssessments: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendRiskAssessment[]>(`/cases/${caseId}/risk`, signal),

  // Final Report v2
  generateReportV2: (caseId: string, signal?: AbortSignal) =>
    api.post<{ report_id: string; report_version: string; case_id: string }>(`/cases/${caseId}/report-v2`, {}, signal),
};