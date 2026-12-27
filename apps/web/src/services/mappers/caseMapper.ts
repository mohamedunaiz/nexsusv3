import type { CaseItem } from '../../types';
import type { BackendCase } from '../cases';

const STATUS_MAP: Record<string, CaseItem['status']> = {
  open: 'Investigating',
  investigating: 'Investigating',
  in_progress: 'In Progress',
  resolved: 'Completed',
  closed: 'Completed',
};

const SEVERITY_MAP: Record<string, CaseItem['severity']> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

function titleCaseFallback(value: string): string {
  return value
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Backend CaseRead -> existing UI CaseItem. Keeps every existing
 * component (RecentCases, etc.) working against its current type
 * instead of rewriting components around the backend schema — per the
 * integration brief's mapper pattern.
 *
 * Known gap: CaseRead doesn't carry an IOC count or an aggregate
 * confidence score (those live behind separate /cases/{id}/iocs and
 * /cases/{id}/context calls). Rather than silently guessing a number,
 * this maps them to 0 / undefined and callers that need the real values
 * should fetch them via useCaseDetail for a single case. Do not
 * interpret 0 as "confirmed zero IOCs" for a case in a list view.
 */
export function mapCaseToCaseItem(c: BackendCase): CaseItem {
  return {
    id: c.id,
    caseNumber: c.case_number,
    title: c.title,
    status: STATUS_MAP[c.status] ?? titleCaseFallback(c.status),
    severity: SEVERITY_MAP[c.severity] ?? titleCaseFallback(c.severity),
    timestamp: c.created_at,
    assignedAgent: c.ceo_model ? `${c.ceo_provider ?? ''}:${c.ceo_model}` : 'Unassigned',
    iocCount: 0, // see doc comment above — not present on CaseRead
    confidence: 0, // see doc comment above — not present on CaseRead
  };
}
