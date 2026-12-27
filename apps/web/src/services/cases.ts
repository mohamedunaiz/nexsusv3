import { api } from './api';

/** Mirrors app.schemas.case.CaseRead on the backend exactly. */
export interface BackendCase {
  id: string;
  case_number: string;
  title: string;
  description: string | null;
  case_type: string;
  severity: string;
  priority: string;
  status: string;
  tags: string[];
  owner_id: string | null;
  threat_level: string;
  threat_score: number;
  ceo_provider: string | null;
  ceo_model: string | null;
  ceo_conclusion: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCasePayload {
  title: string;
  description?: string;
  case_type: string;
  severity: string;
  priority: string;
  tags?: string[];
}

/** Mirrors app.schemas.file.FileRead (evidence file) on the backend. */
export interface BackendFile {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  sha256: string;
  uploader_id: string | null;
  created_at: string;
}

export interface UploadFileResponse {
  id: string;
  filename: string;
  size_bytes: number;
  sha256: string;
  content_type: string;
  text_preview: string;
  binary_only: boolean;
}

export const casesService = {
  list: (signal?: AbortSignal) => api.get<BackendCase[]>('/cases', signal),
  get: (caseId: string, signal?: AbortSignal) => api.get<BackendCase>(`/cases/${caseId}`, signal),
  create: (payload: CreateCasePayload) => api.post<BackendCase>('/cases', payload),
  update: (caseId: string, payload: Partial<CreateCasePayload>) =>
    api.patch<BackendCase>(`/cases/${caseId}`, payload),
  remove: (caseId: string) => api.delete<void>(`/cases/${caseId}`),
  
  // Evidence workflow: first upload file, then attach to case
  uploadFile: (file: File, signal?: AbortSignal) => {
    const form = new FormData();
    form.append('file', file);
    return api.upload<UploadFileResponse>('/files/analyze', form, signal);
  },
  
  attachEvidence: (caseId: string, fileId: string) =>
    api.post<{ file_id: string; case_id: string }>(`/cases/${caseId}/evidence`, { file_id: fileId }),
  
  detachEvidence: (caseId: string, fileId: string) =>
    api.delete<void>(`/cases/${caseId}/evidence/${fileId}`),
  
  // Start investigation
  startInvestigation: (caseId: string, objective?: string, ceoProfileId?: string) =>
    api.post<{ run_id: string; status: string }>(`/cases/${caseId}/start`, {
      objective,
      ceo_profile_id: ceoProfileId,
    }),
};