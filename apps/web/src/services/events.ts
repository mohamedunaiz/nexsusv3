/**
 * Centralized SSE (Server-Sent Events) connection manager.
 *
 * ARCHITECTURE:
 *   Backend AsyncEventBus
 *     ↓
 *   /orchestrate/events (global SSE — the ONLY EventSource)
 *     ↓
 *   events.ts (connection manager, named-event listener)
 *     ↓
 *   eventStore (normalized storage, client-side case filtering)
 *     ↓
 *   hooks (useGlobalEvents, useCaseEvents)
 *     ↓
 *   components
 *
 * There is exactly ONE EventSource per client: the global orchestration
 * stream.  Case-scoped filtering happens client-side via eventStore.
 * This avoids duplicate connections and keeps a single source of truth.
 */

import React from 'react';
import { getAccessToken } from './api';

// ─── Backend event types (as published by orchestrator/pipeline/services) ───
// These are the ACTUAL event names emitted by the backend.
export const BACKEND_EVENT_TYPES = [
  // CEO / orchestrator events
  'ceo.plan_started',
  'ceo.plan_created',
  'ceo.delegated',
  'ceo.synthesis_started',
  'ceo.completed',
  'ceo.failed',
  'ceo_conclusion',
  // Agent / pipeline events
  'agent.started',
  'agent.finished',
  'agent.failed',
  'agent.attempt_failed',
  'pipeline.batch_started',
  'task.state_changed',
  'task_created',
  // Verification events
  'verification.started',
  'verification.passed',
  'verification.failed',
  'verification_completed',
  // Investigation events
  'case_started',
  'threat_level_changed',
  'finding_created',
  'ioc_discovered',
  // Phase 8 events
  'hypothesis_created',
  'hypothesis_updated',
  'conflict_detected',
  'gap_detected',
  'correlation_found',
  'confidence_calculated',
  // Phase 9 events
  'decision_created',
  'decision_updated',
  'action_recommended',
  'action_approved',
  'action_rejected',
  'action_executed',
  'playbook_started',
  'playbook_completed',
  'playbook_failed',
  'response_initiated',
  // Phase 10 events
  'job_queued',
  'job_running',
  'job_completed',
  'job_failed',
  'job_retrying',
  'job_cancelled',
  // Report events
  'report_generated',
  'report_failed',
  // Evidence events
  'evidence_uploaded',
  'evidence_removed',
  // IOC enrichment
  'ioc_enriched',
  // Threat intel
  'threat_intel_enriched',
  // Misc
  'error',
] as const;

export type SSEEventType = (typeof BACKEND_EVENT_TYPES)[number] | string;

export interface SSEEvent<T = unknown> {
  type: SSEEventType;
  data: T;
  timestamp: string;
  case_id?: string;
  run_id?: string;
  task_id?: string;
  agent_type?: string;
}

export interface SSEConnectionOptions {
  /** Called when a valid event is received */
  onEvent?: (event: SSEEvent) => void;
  /** Called on connection open */
  onOpen?: () => void;
  /** Called on connection error */
  onError?: (error: Error) => void;
  /** Called when connection closes (clean or not) */
  onClose?: (wasClean: boolean) => void;
  /** Called on reconnection attempt */
  onReconnect?: (attempt: number, delay: number) => void;
  /** Retry configuration */
  retryConfig?: Partial<RetryConfig>;
}

interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 10,
  baseDelay: 1000,
  maxDelay: 30000,
  backoffMultiplier: 1.5,
};

/**
 * Creates a global SSE connection to /orchestrate/events.
 * This is the SINGLE EventSource for the entire application.
 * Uses addEventListener for named SSE events from the backend.
 * Returns a controller object to manage the connection lifecycle.
 */
export function createSSEConnection(
  options: SSEConnectionOptions,
  retryConfig: Partial<RetryConfig> = {}
): {
  connect: () => void;
  disconnect: () => void;
  isConnected: () => boolean;
} {
  const config = { ...DEFAULT_RETRY_CONFIG, ...retryConfig };
  let eventSource: EventSource | null = null;
  let retryCount = 0;
  let isManuallyClosed = false;
  let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  const eventListeners: Map<string, EventListener> = new Map();

  const baseUrl = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
  const fullUrl = `${baseUrl}/orchestrate/events`;

  function parseEvent(rawData: string | undefined | null, fallbackType: string): SSEEvent | null {
    // Connection-level 'error' events are plain Events with no `data` payload
    if (typeof rawData !== 'string') return null;
    const dataStr = rawData.trim();
    if (!dataStr || dataStr === ': keep-alive') return null;

    let eventData: any = {};
    try {
      eventData = JSON.parse(dataStr);
    } catch {
      eventData = { raw: dataStr };
    }

    return {
      type: fallbackType,
      data: eventData,
      timestamp: eventData.timestamp || new Date().toISOString(),
      case_id: eventData.case_id,
      run_id: eventData.run_id,
      task_id: eventData.task_id,
      agent_type: eventData.agent_type,
    };
  }

  function setupEventListeners(es: EventSource): void {
    // Handle ALL named events from the backend via addEventListener
    for (const eventType of BACKEND_EVENT_TYPES) {
      const handler = (event: MessageEvent) => {
        const sseEvent = parseEvent(event.data, eventType as string);
        if (sseEvent) {
          options.onEvent?.(sseEvent);
        }
      };
      es.addEventListener(eventType as string, handler as EventListener);
      eventListeners.set(eventType as string, handler as EventListener);
    }

    // Fallback for unnamed messages — try to parse event: and data: lines
    // This catches any event types that are NOT in BACKEND_EVENT_TYPES.
    const messageHandler = (event: MessageEvent) => {
      // If this event was already dispatched to a named listener above,
      // the browser won't fire 'message' for it.  This handles truly
      // unnamed events only.
      const sseEvent = parseEvent(event.data, 'message');
      if (sseEvent) {
        // Try to extract a custom event type if the data has one embedded
        const customType = (sseEvent.data as any)?.type;
        if (customType && typeof customType === 'string' && customType !== 'message') {
          sseEvent.type = customType;
        }
        options.onEvent?.(sseEvent);
      }
    };
    es.addEventListener('message', messageHandler as EventListener);
    eventListeners.set('message', messageHandler as EventListener);

    es.onopen = () => {
      retryCount = 0;
      options.onOpen?.();
    };

    es.onerror = () => {
      const isNetworkError = es.readyState === EventSource.CLOSED;

      if (isNetworkError) {
        // Connection lost — attempt reconnection
        cleanupEventListeners();
        eventSource = null;

        if (!isManuallyClosed && retryCount < config.maxRetries) {
          const delay = Math.min(
            config.baseDelay * Math.pow(config.backoffMultiplier, retryCount),
            config.maxDelay
          );
          retryCount++;
          options.onReconnect?.(retryCount, delay);

          reconnectTimeout = setTimeout(() => {
            connect();
          }, delay);
        } else if (retryCount >= config.maxRetries) {
          options.onError?.(new Error('SSE max retries exceeded'));
          options.onClose?.(false);
        }
      } else {
        options.onError?.(new Error('SSE connection error'));
      }
    };
  }

  function cleanupEventListeners(): void {
    if (eventSource) {
      for (const [eventType, handler] of eventListeners) {
        try {
          eventSource.removeEventListener(eventType, handler);
        } catch {
          // Ignore cleanup errors
        }
      }
      eventListeners.clear();
    }
  }

  function connect(): void {
    if (eventSource) return; // Already connected
    if (isManuallyClosed) return;

    const token = getAccessToken();
    const url = token ? `${fullUrl}?token=${encodeURIComponent(token)}` : fullUrl;

    try {
      eventSource = new EventSource(url);
      setupEventListeners(eventSource);
    } catch (err) {
      options.onError?.(err as Error);
    }
  }

  function disconnect(): void {
    isManuallyClosed = true;

    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
      reconnectTimeout = null;
    }

    cleanupEventListeners();

    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }

    options.onClose?.(true);
  }

  function isConnected(): boolean {
    return eventSource?.readyState === EventSource.OPEN;
  }

  return { connect, disconnect, isConnected };
}

// ─── Singleton connection management ───
// The global SSE connection is a single, app-lifetime resource.
// It is created once and shared by all hooks.

let globalConnection: ReturnType<typeof createSSEConnection> | null = null;
const globalEventCallbacks: Set<(event: SSEEvent) => void> = new Set();
let globalOnOpen: (() => void) | null = null;
let globalOnError: ((err: Error) => void) | null = null;
let globalOnReconnect: ((attempt: number, delay: number) => void) | null = null;

function ensureGlobalConnection() {
  if (globalConnection) return;

  globalConnection = createSSEConnection({
    onEvent: (event) => {
      // Dispatch to all registered callbacks
      for (const cb of globalEventCallbacks) {
        try {
          cb(event);
        } catch (e) {
          console.error('[SSE] Event callback error:', e);
        }
      }
    },
    onOpen: () => globalOnOpen?.(),
    onError: (err) => globalOnError?.(err),
    onReconnect: (attempt, delay) => globalOnReconnect?.(attempt, delay),
  });

  globalConnection.connect();
}

/**
 * Hook that subscribes to the global SSE stream.
 * The actual EventSource is a singleton — multiple components
 * can subscribe without creating duplicate connections.
 */
export function useGlobalSSE(
  onEvent: (event: SSEEvent) => void,
  options: {
    onOpen?: () => void;
    onError?: (error: Error) => void;
    onReconnect?: (attempt: number, delay: number) => void;
  } = {}
) {
  const callbackRef = React.useRef(onEvent);
  const optionsRef = React.useRef(options);

  // Update refs on each render so the singleton always calls latest
  React.useEffect(() => {
    callbackRef.current = onEvent;
    optionsRef.current = options;
  });

  React.useEffect(() => {
    // Register this component's callback
    const stableCb = (event: SSEEvent) => callbackRef.current(event);
    globalEventCallbacks.add(stableCb);

    // Set global handlers (first registered wins, or use a merge)
    if (optionsRef.current.onOpen && !globalOnOpen) {
      globalOnOpen = optionsRef.current.onOpen;
    }
    if (optionsRef.current.onError && !globalOnError) {
      globalOnError = optionsRef.current.onError;
    }
    if (optionsRef.current.onReconnect && !globalOnReconnect) {
      globalOnReconnect = optionsRef.current.onReconnect;
    }

    ensureGlobalConnection();

    return () => {
      globalEventCallbacks.delete(stableCb);
      // If no more subscribers, disconnect
      if (globalEventCallbacks.size === 0 && globalConnection) {
        globalConnection.disconnect();
        globalConnection = null;
        globalOnOpen = null;
        globalOnError = null;
        globalOnReconnect = null;
      }
    };
  }, []);

  return {
    isConnected: () => globalConnection?.isConnected() ?? false,
    reconnect: () => {
      if (globalConnection) {
        globalConnection.disconnect();
        globalConnection = null;
      }
      ensureGlobalConnection();
    },
    disconnect: () => {
      if (globalConnection) {
        globalConnection.disconnect();
        globalConnection = null;
      }
    },
  };
}
