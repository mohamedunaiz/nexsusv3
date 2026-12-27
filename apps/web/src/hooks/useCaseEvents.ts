/**
 * SSE event hooks — single connection, client-side case filtering.
 *
 * Architecture:
 *   /orchestrate/events (single EventSource via events.ts singleton)
 *     → eventStore (processEvent, client-side case filtering)
 *     → useGlobalEvents() (all events)
 *     → useCaseEvents() (case-filtered events)
 *
 * There is exactly ONE EventSource. useCaseEvents does NOT create a
 * second connection — it reads from the eventStore with currentCaseId
 * filtering.
 */

import { useCallback, useEffect } from 'react';
import {
  useEventStore,
  processEvent,
  setCurrentCaseId,
  setConnected,
  setReconnecting,
  setEventError,
  clearEvents,
  getAgentStates,
  getActiveTasks,
} from '../stores/eventStore';
import { useGlobalSSE, type SSEEvent } from '../services/events';

/**
 * Hook for the global SSE stream.
 * Creates the singleton connection on first mount, cleans up on last unmount.
 * All events go through eventStore.
 */
export function useGlobalEvents() {
  const state = useEventStore.useStoreState();
  const { events, connected, isReconnecting, reconnectAttempt, error } = state;

  const { isConnected, reconnect } = useGlobalSSE(
    useCallback((event: SSEEvent) => {
      processEvent(event);
    }, []),
    {
      onOpen: useCallback(() => {
        setConnected(true);
        setReconnecting(false, 0);
        setEventError(null);
      }, []),
      onError: useCallback((err: Error) => {
        setEventError(err.message);
      }, []),
      onReconnect: useCallback((attempt: number) => {
        setReconnecting(true, attempt);
      }, []),
    }
  );

  return {
    events,
    isConnected: connected,
    isReconnecting,
    reconnectAttempt,
    error,
    reconnect,
    getEventsByType: (type: string) => events.filter((e) => e.type === type),
    getLatestEvent: (type: string) => events.find((e) => e.type === type),
  };
}

interface UseCaseEventsOptions {
  caseId: string | null;
}

interface UseCaseEventsReturn {
  /** Events for the current case, newest first */
  events: SSEEvent[];
  /** Whether the global SSE connection is active */
  isConnected: boolean;
  /** Whether we're reconnecting */
  isReconnecting: boolean;
  /** Reconnection attempt number */
  reconnectAttempt: number;
  /** Connection error */
  error: string | null;
  /** Manually trigger reconnection */
  reconnect: () => void;
  /** Get events by type for this case */
  getEventsByType: (type: string) => SSEEvent[];
  /** Get latest event of a type for this case */
  getLatestEvent: (type: string) => SSEEvent | undefined;
  /** Get active tasks for this case */
  getActiveTasks: () => SSEEvent[];
  /** Get agent states from global events */
  getAgentStates: () => Map<string, SSEEvent>;
  /** Get latest threat level event for this case */
  getLatestThreatLevel: () => SSEEvent | undefined;
}

/**
 * Hook for case-scoped access to SSE events.
 * Does NOT create a separate SSE connection — reads from the shared
 * eventStore with currentCaseId filtering.
 *
 * Must be used alongside useGlobalEvents() (or after it) so the
 * singleton connection is alive.
 */
export function useCaseEvents({ caseId }: UseCaseEventsOptions): UseCaseEventsReturn {
  const state = useEventStore.useStoreState();
  const { caseEvents, connected, isReconnecting, reconnectAttempt, error } = state;

  // Update current case ID for client-side filtering
  useEffect(() => {
    setCurrentCaseId(caseId);
  }, [caseId]);

  // Stable callbacks for the global SSE connection
  // These use refs to avoid triggering reconnections on render
  const processEventRef = useCallback((event: SSEEvent) => {
    processEvent(event);
  }, []);

  const onOpenRef = useCallback(() => {
    setConnected(true);
    setReconnecting(false, 0);
    setEventError(null);
  }, []);

  const onErrorRef = useCallback((err: Error) => {
    setEventError(err.message);
  }, []);

  const onReconnectRef = useCallback((attempt: number) => {
    setReconnecting(true, attempt);
  }, []);

  // Connect to global SSE with stable callbacks
  const { isConnected, reconnect } = useGlobalSSE(
    processEventRef,
    {
      onOpen: onOpenRef,
      onError: onErrorRef,
      onReconnect: onReconnectRef,
    }
  );

  const getEventsByType = useCallback(
    (type: string) => caseEvents.filter((e) => e.type === type),
    [caseEvents]
  );

  const getLatestEvent = useCallback(
    (type: string) => caseEvents.find((e) => e.type === type),
    [caseEvents]
  );

  const getLatestThreatLevel = useCallback(
    () => caseEvents.find((e) => e.type === 'threat_level_changed'),
    [caseEvents]
  );

  return {
    events: caseEvents,
    isConnected: connected,
    isReconnecting,
    reconnectAttempt,
    error,
    reconnect,
    getEventsByType,
    getLatestEvent,
    getActiveTasks,
    getAgentStates,
    getLatestThreatLevel,
  };
}

/**
 * Clear all events and disconnect — call on logout.
 */
export function useSSECleanup() {
  useEffect(() => {
    return () => {
      clearEvents();
      setConnected(false);
    };
  }, []);
}