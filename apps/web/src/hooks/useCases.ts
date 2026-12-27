import { useCallback, useEffect, useState } from 'react';
import type React from 'react';
import { casesService, type CreateCasePayload, type UploadFileResponse } from '../services/cases';
import { mapCaseToCaseItem } from '../services/mappers/caseMapper';
import { ApiError } from '../services/api';
import type { CaseItem } from '../types';

interface UseCasesResult {
  cases: CaseItem[];
  /** Escape hatch for the existing local-simulation call sites in App.tsx
   * (reassign agent, update status) that don't have a backend endpoint
   * yet — see the integration notes in the final response for exactly
   * which case actions are still client-only. */
  setCases: React.Dispatch<React.SetStateAction<CaseItem[]>>;
  loading: boolean;
  /** Set when the backend call failed and we're showing mock data instead. */
  error: string | null;
  /** True while `cases` is mock data rather than a real backend response. */
  isMock: boolean;
  refresh: () => void;
  createCase: (payload: CreateCasePayload) => Promise<CaseItem>;
  uploadEvidence: (caseId: string, file: File) => Promise<UploadFileResponse>;
  attachEvidence: (caseId: string, fileId: string) => Promise<{ file_id: string; case_id: string }>;
  startInvestigation: (caseId: string, objective?: string, ceoProfileId?: string) => Promise<{ run_id: string; status: string }>;
}

/**
 * Real data source for the Cases list (integration PART 6/7).
 * No longer falls back to mock data - shows empty state if backend unreachable.
 */
export function useCases(): UseCasesResult {
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    casesService
      .list(controller.signal)
      .then((backendCases) => {
        setCases(backendCases.map(mapCaseToCaseItem));
        setIsMock(false);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 0) {
          // Backend unreachable — show empty state with error
          setError(err.message);
          setCases([]);
          setIsMock(false);
        } else {
          setError((err as Error).message);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  const createCase = useCallback(async (payload: CreateCasePayload) => {
    const created = await casesService.create(payload);
    const item = mapCaseToCaseItem(created);
    setCases((prev) => [item, ...prev]);
    return item;
  }, []);

  const uploadEvidence = useCallback(async (caseId: string, file: File) => {
    const response = await casesService.uploadFile(file);
    return response;
  }, []);

  const attachEvidence = useCallback(async (caseId: string, fileId: string) => {
    const response = await casesService.attachEvidence(caseId, fileId);
    return response;
  }, []);

  const startInvestigation = useCallback(async (caseId: string, objective?: string, ceoProfileId?: string) => {
    const response = await casesService.startInvestigation(caseId, objective, ceoProfileId);
    return response;
  }, []);

  return { cases, setCases, loading, error, isMock, refresh, createCase, uploadEvidence, attachEvidence, startInvestigation };
}