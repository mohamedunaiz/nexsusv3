import { useCallback, useEffect, useState } from 'react';
import { investigationService, type BackendFinding, type BackendIOC, type BackendInvestigationTask, type BackendThreatLevel, type BackendVerificationResult, type BackendTimelineEvent, type BackendInvestigationContext } from '../services/investigation';
import { 
  mapFindingToFindingItem, 
  mapIOCToIOCItem, 
  mapTaskToInvestigationTaskItem, 
  mapThreatLevelToThreatLevel, 
  mapVerificationToVerificationItem, 
  mapTimelineToTimelineEventItem 
} from '../services/mappers/investigationMapper';
import { ApiError } from '../services/api';
import type { FindingItem, IOCItem, ThreatLevel, TimelineEventItem, InvestigationTaskItem, VerificationItem } from '../types';

interface UseCaseDetailResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  isMock: boolean;
  refresh: () => void;
}

interface UseInvestigationContextResult {
  context: {
    case: any;
    evidence: any[];
    tasks: InvestigationTaskItem[];
    agentResults: Record<string, any>;
    findings: FindingItem[];
    iocs: IOCItem[];
    timeline: TimelineEventItem[];
    threatLevel: ThreatLevel | null;
  } | null;
  loading: boolean;
  error: string | null;
  isMock: boolean;
  refresh: () => void;
}

/**
 * Hook for fetching all investigation context for a case (single aggregated call)
 */
export function useInvestigationContext(caseId: string | null): UseInvestigationContextResult {
  const [context, setContext] = useState<UseInvestigationContextResult['context']>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const fetchContext = useCallback(async () => {
    if (!caseId) {
      setContext(null);
      return;
    }
    
    setLoading(true);
    try {
      const backendContext = await investigationService.getContext(caseId);
      setContext({
        case: backendContext.case,
        evidence: backendContext.evidence,
        tasks: backendContext.tasks.map(mapTaskToInvestigationTaskItem),
        agentResults: backendContext.agent_results,
        findings: backendContext.findings.map(mapFindingToFindingItem),
        iocs: backendContext.iocs.map(mapIOCToIOCItem),
        timeline: backendContext.timeline.map(mapTimelineToTimelineEventItem),
        threatLevel: backendContext.threat_level ? mapThreatLevelToThreatLevel(backendContext.threat_level) : null,
      });
      setIsMock(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
        setIsMock(true);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchContext();
  }, [fetchContext, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  return { context, loading, error, isMock, refresh };
}

/**
 * Hook for case findings
 */
export function useCaseFindings(caseId: string | null): UseCaseDetailResult<FindingItem[]> {
  const [findings, setFindings] = useState<FindingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const fetchFindings = useCallback(async () => {
    if (!caseId) {
      setFindings([]);
      return;
    }
    
    setLoading(true);
    try {
      const backendFindings = await investigationService.listFindings(caseId);
      setFindings(backendFindings.map(mapFindingToFindingItem));
      setIsMock(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
        setIsMock(true);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchFindings();
  }, [fetchFindings, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  return { data: findings, loading, error, isMock, refresh };
}

/**
 * Hook for case IOCs
 */
export function useCaseIOCs(caseId: string | null): UseCaseDetailResult<IOCItem[]> {
  const [iocs, setIOCs] = useState<IOCItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const fetchIOCs = useCallback(async () => {
    if (!caseId) {
      setIOCs([]);
      return;
    }
    
    setLoading(true);
    try {
      const backendIOCs = await investigationService.listIOCs(caseId);
      setIOCs(backendIOCs.map(mapIOCToIOCItem));
      setIsMock(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
        setIsMock(true);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchIOCs();
  }, [fetchIOCs, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  return { data: iocs, loading, error, isMock, refresh };
}

/**
 * Hook for investigation tasks
 */
export function useCaseTasks(caseId: string | null): UseCaseDetailResult<InvestigationTaskItem[]> {
  const [tasks, setTasks] = useState<InvestigationTaskItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const fetchTasks = useCallback(async () => {
    if (!caseId) {
      setTasks([]);
      return;
    }
    
    setLoading(true);
    try {
      const backendTasks = await investigationService.listTasks(caseId);
      setTasks(backendTasks.map(mapTaskToInvestigationTaskItem));
      setIsMock(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
        setIsMock(true);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  return { data: tasks, loading, error, isMock, refresh };
}

/**
 * Hook for threat level
 */
export function useCaseThreatLevel(caseId: string | null): UseCaseDetailResult<ThreatLevel> {
  const [threatLevel, setThreatLevel] = useState<ThreatLevel | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const fetchThreatLevel = useCallback(async () => {
    if (!caseId) {
      setThreatLevel(null);
      return;
    }
    
    setLoading(true);
    try {
      const backendThreatLevel = await investigationService.getThreatLevel(caseId);
      setThreatLevel(mapThreatLevelToThreatLevel(backendThreatLevel));
      setIsMock(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
        setIsMock(true);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchThreatLevel();
  }, [fetchThreatLevel, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  return { data: threatLevel, loading, error, isMock, refresh };
}

/**
 * Hook for triggering threat level calculation
 */
export function useCalculateThreatLevel(caseId: string | null) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculate = useCallback(async () => {
    if (!caseId) return;
    
    setLoading(true);
    setError(null);
    try {
      await investigationService.calculateThreatLevel(caseId);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  return { calculate, loading, error };
}

/**
 * Hook for verifications
 */
export function useCaseVerifications(caseId: string | null): UseCaseDetailResult<VerificationItem[]> {
  const [verifications, setVerifications] = useState<VerificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const fetchVerifications = useCallback(async () => {
    if (!caseId) {
      setVerifications([]);
      return;
    }
    
    setLoading(true);
    try {
      const backendVerifications = await investigationService.listVerifications(caseId);
      setVerifications(backendVerifications.map(mapVerificationToVerificationItem));
      setIsMock(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
        setIsMock(true);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchVerifications();
  }, [fetchVerifications, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  return { data: verifications, loading, error, isMock, refresh };
}

/**
 * Hook for timeline events
 */
export function useCaseTimeline(caseId: string | null): UseCaseDetailResult<TimelineEventItem[]> {
  const [timeline, setTimeline] = useState<TimelineEventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const fetchTimeline = useCallback(async () => {
    if (!caseId) {
      setTimeline([]);
      return;
    }
    
    setLoading(true);
    try {
      const backendTimeline = await investigationService.listTimeline(caseId);
      setTimeline(backendTimeline.map(mapTimelineToTimelineEventItem));
      setIsMock(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
        setIsMock(true);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  return { data: timeline, loading, error, isMock, refresh };
}

/**
 * Hook for starting investigation
 */
export function useStartInvestigation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async (caseId: string, objective?: string, ceoProfileId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await investigationService.startInvestigation(caseId, objective, ceoProfileId);
      return result;
    } catch (err) {
      setError((err as Error).message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { start, loading, error };
}