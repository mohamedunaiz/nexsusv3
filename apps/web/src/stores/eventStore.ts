/**
 * Centralized event store for SSE events.
 *
 * This store is the SINGLE source of truth for all real-time events:
 *   Backend AsyncEventBus
 *     → /orchestrate/events (single EventSource)
 *     → events.ts (createSSEConnection singleton)
 *     → processEvent() here
 *     → hooks read from this store
 *
 * All case-scoped filtering happens client-side via `currentCaseId`.
 * There is no second EventSource for case events.
 */

import { createStore } from './createStore';
import type { SSEEvent, SSEEventType } from '../services/events';

export interface EventStoreState {
  /** All events, newest first */
  events: SSEEvent[];
  /** Events filtered by current case */
  caseEvents: SSEEvent[];
  /** Connection status (single global connection) */
  connected: boolean;
  /** Current case ID for client-side filtering */
  currentCaseId: string | null;
  /** Error state */
  error: string | null;
  /** Whether we're currently reconnecting */
  isReconnecting: boolean;
  /** Reconnection attempt count */
  reconnectAttempt: number;
}

const MAX_EVENTS = 1000;
const MAX_CASE_EVENTS = 500;

const initialState: EventStoreState = {
  events: [],
  caseEvents: [],
  connected: false,
  currentCaseId: null,
  error: null,
  isReconnecting: false,
  reconnectAttempt: 0,
};

const eventStore = createStore<EventStoreState>(initialState);

export const useEventStore = eventStore;

/**
 * Process an incoming SSE event and update the store.
 * Handles client-side case filtering.
 */
export function processEvent(event: SSEEvent): void {
  const state = eventStore.getState();

  // Add to global events (newest first)
  const newEvents = [event, ...state.events].slice(0, MAX_EVENTS);

  // If event belongs to current case, add to case events
  let newCaseEvents = state.caseEvents;
  if (state.currentCaseId && event.case_id === state.currentCaseId) {
    newCaseEvents = [event, ...state.caseEvents].slice(0, MAX_CASE_EVENTS);
  }
  // Also check if event data has case_id matching (some events embed it differently)
  else if (
    state.currentCaseId &&
    !event.case_id &&
    (event.data as any)?.case_id === state.currentCaseId
  ) {
    newCaseEvents = [event, ...state.caseEvents].slice(0, MAX_CASE_EVENTS);
  }

  eventStore.setState((prev) => ({
    ...prev,
    events: newEvents,
    caseEvents: newCaseEvents,
  }));
}

/**
 * Set the current case ID for client-side event filtering.
 * Re-filters existing events for the new case.
 */
export function setCurrentCaseId(caseId: string | null): void {
  const state = eventStore.getState();

  const caseEvents = caseId
    ? state.events
        .filter(
          (e) => e.case_id === caseId || (e.data as any)?.case_id === caseId
        )
        .slice(0, MAX_CASE_EVENTS)
    : [];

  eventStore.setState((prev) => ({
    ...prev,
    currentCaseId: caseId,
    caseEvents,
  }));
}

/**
 * Set SSE connection status
 */
export function setConnected(connected: boolean): void {
  eventStore.setState((prev) => ({ ...prev, connected }));
}

/**
 * Set reconnection state
 */
export function setReconnecting(isReconnecting: boolean, attempt: number = 0): void {
  eventStore.setState((prev) => ({ ...prev, isReconnecting, reconnectAttempt: attempt }));
}

/**
 * Set error state
 */
export function setEventError(error: string | null): void {
  eventStore.setState((prev) => ({ ...prev, error }));
}

/**
 * Clear all events (e.g., on logout)
 */
export function clearEvents(): void {
  eventStore.setState({
    ...initialState,
  });
}

// ─── Selectors ───

export function getEventsByType(type: SSEEventType): SSEEvent[] {
  return eventStore.getState().events.filter((e) => e.type === type);
}

export function getCaseEventsByType(type: SSEEventType): SSEEvent[] {
  return eventStore.getState().caseEvents.filter((e) => e.type === type);
}

export function getLatestEvent(type: SSEEventType): SSEEvent | undefined {
  return eventStore.getState().events.find((e) => e.type === type);
}

export function getLatestCaseEvent(type: SSEEventType): SSEEvent | undefined {
  return eventStore.getState().caseEvents.find((e) => e.type === type);
}

/**
 * Get all agent-related events (agent.started, agent.finished, agent.failed)
 */
export function getAgentEvents(): SSEEvent[] {
  const state = eventStore.getState();
  return state.events.filter(
    (e) =>
      e.type === 'agent.started' ||
      e.type === 'agent.finished' ||
      e.type === 'agent.failed' ||
      e.type === 'agent.attempt_failed'
  );
}

/**
 * Get agent states as a map of agent_type → latest event
 */
export function getAgentStates(): Map<string, SSEEvent> {
  const events = getAgentEvents();
  const agentMap = new Map<string, SSEEvent>();

  for (const event of events) {
    if (event.agent_type) {
      const existing = agentMap.get(event.agent_type);
      if (!existing || new Date(event.timestamp) > new Date(existing.timestamp)) {
        agentMap.set(event.agent_type, event);
      }
    }
  }

  return agentMap;
}

/**
 * Get task-related events for the current case
 */
export function getActiveTasks(): SSEEvent[] {
  const state = eventStore.getState();
  const taskEvents = state.caseEvents.filter(
    (e) =>
      e.type === 'task.state_changed' ||
      e.type === 'task_created' ||
      e.type === 'agent.started' ||
      e.type === 'agent.finished' ||
      e.type === 'agent.failed'
  );

  const taskMap = new Map<string, SSEEvent>();
  for (const event of taskEvents) {
    const key = event.task_id || (event.data as any)?.task_id;
    if (key) {
      const existing = taskMap.get(key);
      if (!existing || new Date(event.timestamp) > new Date(existing.timestamp)) {
        taskMap.set(key, event);
      }
    }
  }

  return Array.from(taskMap.values()).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

/**
 * Get the most recent threat level change event
 */
export function getLatestThreatLevel(): SSEEvent | undefined {
  return getLatestCaseEvent('threat_level_changed');
}

/**
 * Get all CEO events
 */
export function getCeoEvents(): SSEEvent[] {
  const state = eventStore.getState();
  const ceoTypes = [
    'ceo.plan_started',
    'ceo.plan_created',
    'ceo.delegated',
    'ceo.synthesis_started',
    'ceo.completed',
    'ceo.failed',
    'ceo_conclusion',
  ];
  return state.events.filter((e) => ceoTypes.includes(e.type as string));
}

/**
 * Get the latest CEO state event
 */
export function getLatestCeoState(): SSEEvent | undefined {
  const ceoEvents = getCeoEvents();
  return ceoEvents.length > 0 ? ceoEvents[0] : undefined;
}
