import { useCallback, useEffect, useRef, useState } from 'react';
import { orchestrationService, type BackendRun, type BackendTask, type BackendAgentSnapshot, type BackendAgentDetail } from '../services/orchestration';
import { mapRunToMission, mapAgentSnapshotToSpecialist } from '../services/mappers/orchestrationMapper';
import { api, ApiError } from '../services/api';
import type { MissionData, SpecialistAgent } from '../types';

interface UseMissionsResult {
  missions: MissionData[];
  loading: boolean;
  error: string | null;
  isMock: boolean;
  refresh: () => void;
  startMission: (objective: string, caseId?: string, file?: File) => Promise<MissionData>;
}

export function useMissions(): UseMissionsResult {
  const [missions, setMissions] = useState<MissionData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const fetchMissions = useCallback(async () => {
    setLoading(true);
    try {
      const backendRuns = await orchestrationService.list();
      setMissions(backendRuns.map(mapRunToMission));
      setIsMock(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        // Backend unreachable
        setError(err.message);
        setIsMock(true);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMissions();
  }, [fetchMissions, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  const startMission = useCallback(async (objective: string, caseId?: string, file?: File) => {
    setLoading(true);
    try {
      const run = await orchestrationService.submit({ objective, case_id: caseId, file });
      const mission = mapRunToMission(run);
      setMissions((prev) => [mission, ...prev]);
      setIsMock(false);
      setError(null);
      return mission;
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
      } else {
        setError((err as Error).message);
      }
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { missions, loading, error, isMock, refresh, startMission };
}

/** Hook for a single mission detail with live updates */
export function useMissionDetail(runId: string | null) {
  const [mission, setMission] = useState<MissionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!runId) {
      setMission(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    orchestrationService.get(runId, controller.signal)
      .then((run) => {
        setMission(mapRunToMission(run));
        setError(null);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 0) {
          setError(err.message);
        } else {
          setError((err as Error).message);
        }
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [runId]);

  return { mission, loading, error };
}