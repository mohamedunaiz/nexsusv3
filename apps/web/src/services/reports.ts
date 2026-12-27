import { api } from './api';

/** Reports backend response types */
interface BackendReport {
  id: string;
  case_id: string;
  title: string;
  status: string;
  author_id: string | null;
  created_at: string;
  updated_at: string;
  content?: Record<string, unknown>;
  report_metadata?: Record<string, unknown>;
}

interface BackendReportV2 {
  report_version: string;
  generated_at: string;
  case_id: string;
  sections: Record<string, unknown>;
}

/** Reports service */
export const reportsService = {
  // List reports
  listReports: (signal?: AbortSignal) =>
    api.get<BackendReport[]>(`/reports`, signal),

  // Generate report v2
  generateReportV2: (caseId: string, signal?: AbortSignal) =>
    api.post<{ report_id: string; report_version: string; case_id: string }>(`/cases/${caseId}/report-v2`, {}, signal),

  // Get report by ID
  getReport: (reportId: string, signal?: AbortSignal) =>
    api.get<BackendReport>(`/reports/${reportId}`, signal),
};