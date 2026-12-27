import { api } from './api';

/** Phase 8 backend response types (snake_case) */
interface BackendHypothesis {
  id: string;
  case_id: string;
  title: string;
  description: string | null;
  status: string;
  confidence: number;
  confidence_factors: Record<string, unknown>;
  supporting_evidence_ids: string[];
  supporting_finding_ids: string[];
  supporting_ioc_ids: string[];
  contradicting_evidence_ids: string[];
  contradicting_finding_ids: string[];
  contradicting_ioc_ids: string[];
  mitre_technique_ids: string[];
  threat_actor_ids: string[];
  campaign_ids: string[];
  confidence_history: Array<{
    timestamp: string;
    confidence: number;
    previous_confidence?: number;
    changed_by?: string;
    reason?: string;
  }>;
  resolution_reason: string | null;
  superseded_by_id: string | null;
  merged_into_id: string | null;
  supported_at: string | null;
  rejected_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

interface BackendCorrelation {
  id: string;
  case_id: string;
  correlation_type: string;
  source_entity_type: string;
  source_entity_id: string;
  target_entity_type: string;
  target_entity_id: string;
  confidence: number;
  reason: string | null;
  evidence: Record<string, unknown>;
  source: string;
  verified: boolean;
  verified_at: string | null;
  verified_by: string | null;
  mitre_technique_ids: string[];
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface BackendConflict {
  id: string;
  case_id: string;
  conflict_type: string;
  severity: string;
  title: string;
  description: string | null;
  entity_a_type: string;
  entity_a_id: string;
  entity_b_type: string;
  entity_b_id: string;
  entity_a_value: string | null;
  entity_b_value: string | null;
  confidence: number;
  analysis: string | null;
  recommended_action: string | null;
  resolved: boolean;
  resolved_at: string | null;
  resolved_by: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

interface BackendGap {
  id: string;
  case_id: string;
  gap_type: string;
  severity: string;
  title: string;
  description: string | null;
  missing_elements: string[];
  impact: string | null;
  affected_entities: string[];
  suggested_actions: string[];
  suggested_task_types: string[];
  resolved: boolean;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
  updated_at: string;
}

interface BackendVerificationLoop {
  id: string;
  case_id: string;
  finding_intelligence_id: string;
  status: string;
  verdict: string | null;
  confidence: number | null;
  iteration: number;
  max_iterations: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface BackendTaskDependency {
  id: string;
  case_id: string;
  dependency_type: string;
  source_task_id: string;
  target_task_id: string;
  satisfied: boolean;
  created_at: string;
}

interface BackendConfidenceCalculation {
  id: string;
  case_id: string;
  entity_type: string;
  entity_id: string;
  confidence: number;
  calculation_method: string;
  factors: Record<string, unknown>;
  calculated_at: string;
  calculated_by: string | null;
}

/** Phase 8 service */
export const phase8Service = {
  // Hypotheses
  listHypotheses: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendHypothesis[]>(`/cases/${caseId}/hypotheses`, signal),

  getHypothesis: (caseId: string, hypothesisId: string, signal?: AbortSignal) =>
    api.get<BackendHypothesis>(`/cases/${caseId}/hypotheses/${hypothesisId}`, signal),

  createHypothesis: (caseId: string, payload: {
    title: string;
    description?: string;
    confidence?: number;
    confidence_factors?: Record<string, unknown>;
    supporting_evidence_ids?: string[];
    supporting_finding_ids?: string[];
    supporting_ioc_ids?: string[];
    contradicting_evidence_ids?: string[];
    contradicting_finding_ids?: string[];
    contradicting_ioc_ids?: string[];
    mitre_technique_ids?: string[];
    threat_actor_ids?: string[];
    campaign_ids?: string[];
  }, signal?: AbortSignal) =>
    api.post<BackendHypothesis>(`/cases/${caseId}/hypotheses`, payload, signal),

  updateHypothesisConfidence: (caseId: string, hypothesisId: string, payload: {
    confidence: number;
    factors?: Record<string, unknown>;
    reason?: string;
  }, signal?: AbortSignal) =>
    api.patch<BackendHypothesis>(`/cases/${caseId}/hypotheses/${hypothesisId}/confidence`, payload, signal),

  addSupportingEvidence: (caseId: string, hypothesisId: string, payload: {
    evidence_ids?: string[];
    finding_ids?: string[];
    ioc_ids?: string[];
  }, signal?: AbortSignal) =>
    api.post<BackendHypothesis>(`/cases/${caseId}/hypotheses/${hypothesisId}/evidence`, payload, signal),

  addContradictingEvidence: (caseId: string, hypothesisId: string, payload: {
    evidence_ids?: string[];
    finding_ids?: string[];
    ioc_ids?: string[];
  }, signal?: AbortSignal) =>
    api.post<BackendHypothesis>(`/cases/${caseId}/hypotheses/${hypothesisId}/contradicting`, payload, signal),

  updateHypothesisStatus: (caseId: string, hypothesisId: string, payload: {
    status: string;
    reason?: string;
    superseded_by_id?: string;
    merged_into_id?: string;
  }, signal?: AbortSignal) =>
    api.patch<BackendHypothesis>(`/cases/${caseId}/hypotheses/${hypothesisId}/status`, payload, signal),

  mergeHypotheses: (caseId: string, primaryId: string, mergeId: string, reason: string, signal?: AbortSignal) =>
    api.post<BackendHypothesis>(`/cases/${caseId}/hypotheses/${primaryId}/merge`, { merge_hypothesis_id: mergeId, reason }, signal),

  // Correlations
  listCorrelations: (caseId: string, correlationType?: string, signal?: AbortSignal) =>
    api.get<BackendCorrelation[]>(`/cases/${caseId}/correlations${correlationType ? `?type=${correlationType}` : ''}`, signal),

  getCorrelationsForEntity: (caseId: string, entityType: string, entityId: string, signal?: AbortSignal) =>
    api.get<BackendCorrelation[]>(`/cases/${caseId}/correlations/entity/${entityType}/${entityId}`, signal),

  createCorrelation: (caseId: string, payload: {
    correlation_type: string;
    source_entity_type: string;
    source_entity_id: string;
    target_entity_type: string;
    target_entity_id: string;
    confidence?: number;
    reason?: string;
    evidence?: Record<string, unknown>;
    source?: string;
    mitre_technique_ids?: string[];
  }, signal?: AbortSignal) =>
    api.post<BackendCorrelation>(`/cases/${caseId}/correlations`, payload, signal),

  verifyCorrelation: (caseId: string, correlationId: string, verifiedBy: string, signal?: AbortSignal) =>
    api.post<BackendCorrelation>(`/cases/${caseId}/correlations/${correlationId}/verify`, { verified_by: verifiedBy }, signal),

  autoCorrelateIOCs: (caseId: string, minConfidence: number = 0.7, signal?: AbortSignal) =>
    api.post<BackendCorrelation[]>(`/cases/${caseId}/correlations/auto`, { min_confidence: minConfidence }, signal),

  // Conflicts
  listConflicts: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendConflict[]>(`/cases/${caseId}/conflicts`, signal),

  runConflictDetection: (caseId: string, signal?: AbortSignal) =>
    api.post<{ total: number; ioc_reputation: any[]; finding_severity: any[]; hypothesis: any[] }>(`/cases/${caseId}/conflicts/detect`, {}, signal),

  resolveConflict: (caseId: string, conflictId: string, payload: {
    resolved_by: string;
    resolution_notes?: string;
  }, signal?: AbortSignal) =>
    api.post<BackendConflict>(`/cases/${caseId}/conflicts/${conflictId}/resolve`, payload, signal),

  // Gaps
  listGaps: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendGap[]>(`/cases/${caseId}/gaps`, signal),

  runGapDetection: (caseId: string, signal?: AbortSignal) =>
    api.post<BackendGap[]>(`/cases/${caseId}/gaps/detect`, {}, signal),

  resolveGap: (caseId: string, gapId: string, payload: {
    resolved_by: string;
    resolution_notes?: string;
  }, signal?: AbortSignal) =>
    api.post<BackendGap>(`/cases/${caseId}/gaps/${gapId}/resolve`, payload, signal),

  // Verification Loops
  listVerificationLoops: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendVerificationLoop[]>(`/cases/${caseId}/verification-loops`, signal),

  createVerificationLoop: (caseId: string, payload: {
    finding_intelligence_id: string;
    max_iterations?: number;
  }, signal?: AbortSignal) =>
    api.post<BackendVerificationLoop>(`/cases/${caseId}/verification-loops`, payload, signal),

  // Task Dependencies
  listTaskDependencies: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendTaskDependency[]>(`/cases/${caseId}/task-dependencies`, signal),

  createTaskDependency: (caseId: string, payload: {
    dependency_type: string;
    source_task_id: string;
    target_task_id: string;
  }, signal?: AbortSignal) =>
    api.post<BackendTaskDependency>(`/cases/${caseId}/task-dependencies`, payload, signal),

  // Confidence Calculations
  listConfidenceCalculations: (caseId: string, signal?: AbortSignal) =>
    api.get<BackendConfidenceCalculation[]>(`/cases/${caseId}/confidence-calculations`, signal),

  createConfidenceCalculation: (caseId: string, payload: {
    entity_type: string;
    entity_id: string;
    confidence: number;
    calculation_method: string;
    factors: Record<string, unknown>;
  }, signal?: AbortSignal) =>
    api.post<BackendConfidenceCalculation>(`/cases/${caseId}/confidence-calculations`, payload, signal),

  // Phase 8 Run All
  runAll: (caseId: string, signal?: AbortSignal) =>
    api.post<{
      hypotheses: number;
      correlations: number;
      conflicts: number;
      gaps: number;
      verification_loops: number;
    }>(`/cases/${caseId}/phase8/run-all`, {}, signal),
};