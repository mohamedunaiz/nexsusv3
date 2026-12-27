import type { FindingItem, IOCItem, ThreatLevel, TimelineEventItem, InvestigationTaskItem, VerificationItem } from '../../types';
import type { 
  BackendFinding, 
  BackendIOC, 
  BackendInvestigationTask, 
  BackendThreatLevel, 
  BackendVerificationResult, 
  BackendTimelineEvent 
} from '../investigation';

const FINDING_SEVERITY_MAP: Record<string, FindingItem['severity']> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  informational: 'Low',
};

const FINDING_STATUS_MAP: Record<string, FindingItem['status']> = {
  open: 'Open',
  triaged: 'Triaged',
  verified: 'Verified',
  false_positive: 'False Positive',
  closed: 'Closed',
};

const IOC_TYPE_MAP: Record<string, IOCItem['type']> = {
  ip: 'IP',
  domain: 'Domain',
  url: 'URL',
  file_hash: 'File Hash',
  hash: 'File Hash',
  email: 'Email',
  cidr: 'CIDR',
  mutex: 'Mutex',
  registry: 'Registry',
  filename: 'Filename',
};

const IOC_SEVERITY_MAP: Record<string, IOCItem['severity']> = {
  malicious: 'Malicious',
  suspicious: 'Suspicious',
  clean: 'Clean',
  unknown: 'Unknown',
};

function titleCaseFallback(value: string): string {
  return value
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** Backend FindingRead -> existing UI FindingItem. */
export function mapFindingToFindingItem(f: BackendFinding): FindingItem {
  return {
    id: f.id,
    title: f.title,
    description: f.description ?? '',
    severity: FINDING_SEVERITY_MAP[f.severity] ?? titleCaseFallback(f.severity),
    confidence: f.confidence,
    status: FINDING_STATUS_MAP[f.status] ?? titleCaseFallback(f.status),
    evidenceRefs: f.evidence_refs,
    iocRefs: f.ioc_refs,
    mitreRefs: f.mitre_refs,
    sourceAgent: f.source_agent ?? undefined,
    sourceTaskId: f.source_task_id ?? undefined,
    createdAt: f.created_at,
    updatedAt: f.updated_at,
  };
}

/** Backend IOCRead -> existing UI IOCItem. */
export function mapIOCToIOCItem(i: BackendIOC): IOCItem {
  return {
    id: i.id,
    value: i.value,
    type: IOC_TYPE_MAP[i.ioc_type] ?? titleCaseFallback(i.ioc_type),
    severity: IOC_SEVERITY_MAP[i.reputation] ?? titleCaseFallback(i.reputation),
    confidence: i.confidence ?? 0,
    firstSeen: i.first_seen ?? new Date().toISOString(),
    lastSeen: i.last_seen ?? undefined,
    sourceCount: i.source_count,
    sources: i.sources.map(s => ({
      id: s.id,
      sourceAgent: s.source_agent ?? undefined,
      sourceTaskId: s.source_task_id ?? undefined,
      detail: s.detail ?? undefined,
      createdAt: s.created_at,
    })),
    threatActor: undefined,
    asn: undefined,
    country: undefined,
    description: undefined,
  };
}

/** Backend InvestigationTaskRead -> existing UI InvestigationTaskItem. */
export function mapTaskToInvestigationTaskItem(t: BackendInvestigationTask): InvestigationTaskItem {
  return {
    id: t.id,
    title: t.title,
    description: t.description ?? '',
    assignedAgent: t.assigned_agent ?? 'Unassigned',
    priority: t.priority,
    status: t.status.charAt(0).toUpperCase() + t.status.slice(1),
    progress: t.progress,
    result: t.result ?? undefined,
    error: t.error ?? undefined,
    startedAt: t.started_at ?? undefined,
    completedAt: t.completed_at ?? undefined,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
  };
}

/** Backend ThreatLevelRead -> existing UI ThreatLevel. */
export function mapThreatLevelToThreatLevel(t: BackendThreatLevel): ThreatLevel {
  return {
    id: t.id,
    caseId: t.case_id,
    threatLevel: t.threat_level,
    threatScore: t.threat_score,
    explanation: t.explanation,
    factors: t.factors,
    createdAt: t.created_at,
  };
}

/** Backend VerificationResultRead -> existing UI VerificationItem. */
export function mapVerificationToVerificationItem(v: BackendVerificationResult): VerificationItem {
  return {
    id: v.id,
    caseId: v.case_id,
    taskId: v.task_id ?? undefined,
    findingId: v.finding_id ?? undefined,
    verdict: v.verdict,
    confidence: v.confidence,
    notes: v.notes ?? undefined,
    createdAt: v.created_at,
  };
}

/** Backend TimelineEventRead -> existing UI TimelineEventItem. */
export function mapTimelineToTimelineEventItem(t: BackendTimelineEvent): TimelineEventItem {
  return {
    id: t.id,
    eventType: t.event_type,
    actor: t.actor ?? 'System',
    description: t.description ?? '',
    metadata: t.event_metadata,
    occurredAt: t.occurred_at,
  };
}