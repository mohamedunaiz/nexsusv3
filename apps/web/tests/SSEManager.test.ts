/**
 * Comprehensive SSE Manager Tests
 * Tests the centralized SSE connection manager (events.ts)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock EventSource globally
class MockEventSource {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 2;

  readyState = MockEventSource.CONNECTING;
  url: string;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  listeners: Map<string, Set<EventListener>> = new Map();

  constructor(url: string) {
    this.url = url;
    // Simulate async connection
    setTimeout(() => {
      if (this.readyState !== MockEventSource.CLOSED) {
        this.readyState = MockEventSource.OPEN;
        this.onopen?.(new Event('open'));
      }
    }, 0);
  }

  addEventListener(type: string, listener: EventListener): void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: EventListener): void {
    this.listeners.get(type)?.delete(listener);
  }

  dispatchEvent(type: string, data: string): void {
    const event = new MessageEvent('message', { data });
    const typedEvent = { ...event, data } as MessageEvent;

    // Call named event listeners
    this.listeners.get(type)?.forEach((listener) => listener(typedEvent));
    // Also call onmessage for unnamed events
    this.onmessage?.(event);
  }

  close(): void {
    this.readyState = MockEventSource.CLOSED;
    this.onclose?.(new Event('close'));
  }

  onclose: ((event: Event) => void) | null = null;
}

// Replace global EventSource
const OriginalEventSource = global.EventSource;
let mockEventSource: MockEventSource | null = null;

describe('SSE Manager — Centralized Connection', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    global.EventSource = class extends MockEventSource {
      constructor(url: string) {
        super(url);
        mockEventSource = this;
      }
    } as any;
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    global.EventSource = OriginalEventSource;
    mockEventSource = null;
  });

  it('creates a single EventSource connection', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const connection = createSSEConnection({
      onEvent: vi.fn(),
      onOpen: vi.fn(),
    });

    expect(mockEventSource).toBeNull();

    connection.connect();

    expect(mockEventSource).not.toBeNull();
    expect(mockEventSource!.url).toContain('/orchestrate/events');
  });

  it('registers addEventListener for all backend event types', async () => {
    const { createSSEConnection, BACKEND_EVENT_TYPES } = await import('../src/services/events');

    const onEvent = vi.fn();
    const connection = createSSEConnection({ onEvent });
    connection.connect();

    // Advance timers to let connection open
    await vi.runAllTimersAsync();

    // Check that addEventListener was called for each backend event type
    for (const eventType of BACKEND_EVENT_TYPES) {
      expect(mockEventSource!.listeners.has(eventType)).toBe(true);
    }
  });

  it('receives and parses named SSE events correctly', async () => {
    const { createSSEConnection, BACKEND_EVENT_TYPES } = await import('../src/services/events');

    const onEvent = vi.fn();
    const connection = createSSEConnection({ onEvent });
    connection.connect();

    await vi.runAllTimersAsync();

    // Simulate a named event from backend
    const eventData = JSON.stringify({
      task_id: 'task-123',
      case_id: 'case-456',
      agent_type: 'malware_analysis',
    });

    // Dispatch a named event
    if (mockEventSource) {
      mockEventSource.dispatchEvent('agent.started', eventData);
    }

    await vi.runAllTimersAsync();

    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'agent.started',
        data: expect.objectContaining({
          task_id: 'task-123',
          case_id: 'case-456',
          agent_type: 'malware_analysis',
        }),
      })
    );
  });

  it('does not throw on data-less connection-level error events', async () => {
    const { createSSEConnection } = await import('../src/services/events');
    const onEvent = vi.fn();
    createSSEConnection({ onEvent }).connect();
    await vi.runAllTimersAsync();
    expect(() => mockEventSource!.dispatchEvent('error', undefined as any)).not.toThrow();
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('handles JSON payload in named events', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const onEvent = vi.fn();
    const connection = createSSEConnection({ onEvent });
    connection.connect();
    await vi.runAllTimersAsync();

    const payload = {
      finding_id: 'finding-789',
      title: 'Suspicious process detected',
      severity: 'high',
      timestamp: '2026-01-01T12:00:00Z',
    };

    if (mockEventSource) {
      mockEventSource.dispatchEvent('finding_created', JSON.stringify(payload));
    }

    await vi.runAllTimersAsync();

    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'finding_created',
        data: expect.objectContaining(payload),
      })
    );
  });

  it('handles multiline data events', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const onEvent = vi.fn();
    const connection = createSSEConnection({ onEvent });
    connection.connect();
    await vi.runAllTimersAsync();

    // Multiline JSON (common in some SSE implementations)
    const multilineData = `{\n  "task_id": "task-multiline",\n  "progress": 50\n}`;

    if (mockEventSource) {
      mockEventSource.dispatchEvent('agent.started', multilineData);
    }

    await vi.runAllTimersAsync();

    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'agent.started',
        data: expect.objectContaining({
          task_id: 'task-multiline',
          progress: 50,
        }),
      })
    );
  });

  it('handles malformed JSON gracefully', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const onEvent = vi.fn();
    const connection = createSSEConnection({ onEvent });
    connection.connect();
    await vi.runAllTimersAsync();

    // Malformed JSON
    if (mockEventSource) {
      mockEventSource.dispatchEvent('agent.failed', 'not valid json {{{');
    }

    await vi.runAllTimersAsync();

    expect(onEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'agent.failed',
        data: expect.objectContaining({ raw: 'not valid json {{{' }),
      })
    );
  });

  it('ignores keep-alive messages', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const onEvent = vi.fn();
    const connection = createSSEConnection({ onEvent });
    connection.connect();
    await vi.runAllTimersAsync();

    // Keep-alive message (common SSE pattern)
    if (mockEventSource) {
      mockEventSource.dispatchEvent('message', ': keep-alive');
    }

    await vi.runAllTimersAsync();

    // Should not call onEvent for keep-alive
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('calls onOpen when connection opens', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const onOpen = vi.fn();
    const connection = createSSEConnection({ onOpen });
    connection.connect();
    await vi.runAllTimersAsync();

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('reconnects on network failure with exponential backoff', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const onReconnect = vi.fn();
    const onError = vi.fn();
    const connection = createSSEConnection({
      onReconnect,
      onError,
      retryConfig: { maxRetries: 3, baseDelay: 1000, maxDelay: 5000, backoffMultiplier: 2 },
    });
    connection.connect();
    await vi.runAllTimersAsync();

    // Simulate network error (readyState = CLOSED)
    if (mockEventSource) {
      mockEventSource.readyState = MockEventSource.CLOSED;
      mockEventSource.onerror?.(new Event('error'));
    }

    await vi.runAllTimersAsync();

    // First reconnect attempt
    expect(onReconnect).toHaveBeenCalledWith(1, 1000);
    expect(onError).not.toHaveBeenCalled(); // Not an error yet, just reconnecting

    // Advance by first delay
    vi.advanceTimersByTime(1000);
    await vi.runAllTimersAsync();

    // Should have created a new connection
    expect(onReconnect).toHaveBeenCalledTimes(1);
  });

  it('does not reconnect after manual disconnect', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const onReconnect = vi.fn();
    const onClose = vi.fn();
    const connection = createSSEConnection({
      onReconnect,
      onClose,
      retryConfig: { maxRetries: 5, baseDelay: 1000 },
    });
    connection.connect();
    await vi.runAllTimersAsync();

    // Manual disconnect
    connection.disconnect();

    // Simulate network error after manual disconnect
    if (mockEventSource) {
      mockEventSource.readyState = MockEventSource.CLOSED;
      mockEventSource.onerror?.(new Event('error'));
    }

    await vi.runAllTimersAsync();

    // Should not attempt reconnect
    expect(onReconnect).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledWith(true);
  });

  it('isConnected returns correct state', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    const connection = createSSEConnection({});
    expect(connection.isConnected()).toBe(false);

    connection.connect();
    await vi.runAllTimersAsync();
    expect(connection.isConnected()).toBe(true);

    connection.disconnect();
    expect(connection.isConnected()).toBe(false);
  });

  it('includes auth token in URL when available', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    // Mock localStorage to return a token
    localStorage.setItem('nexsus.accessToken', 'test-jwt-token');

    const connection = createSSEConnection({});
    connection.connect();
    await vi.runAllTimersAsync();

    expect(mockEventSource!.url).toContain('token=test-jwt-token');

    localStorage.removeItem('nexsus.accessToken');
  });

  it('does not include token when not authenticated', async () => {
    const { createSSEConnection } = await import('../src/services/events');

    // Ensure no token in localStorage
    localStorage.removeItem('nexsus.accessToken');

    const connection = createSSEConnection({});
    connection.connect();
    await vi.runAllTimersAsync();

    expect(mockEventSource!.url).not.toContain('token=');
  });
});

// Import EventStore and Events modules for testing
const eventStoreModule = import('../src/stores/eventStore');
const eventsModule = import('../src/services/events');

describe('EventStore — SSE Event Processing', () => {
  let processEvent: any;
  let setCurrentCaseId: any;
  let clearEvents: any;
  let useEventStore: any;
  let SSEEvent: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await import('../src/stores/eventStore');
    processEvent = module.processEvent;
    setCurrentCaseId = module.setCurrentCaseId;
    clearEvents = module.clearEvents;
    useEventStore = module.useEventStore;
  });

  it('stores events and filters by case ID', () => {
    clearEvents();

    const eventA: any = {
      type: 'agent.started',
      data: { task_id: 'task-1' },
      timestamp: '2026-01-01T00:00:00Z',
      case_id: 'case-A',
      agent_type: 'malware_analysis',
    };

    const eventB: any = {
      type: 'agent.finished',
      data: { task_id: 'task-2' },
      timestamp: '2026-01-01T00:01:00Z',
      case_id: 'case-B',
      agent_type: 'ioc_enrichment',
    };

    processEvent(eventA);
    processEvent(eventB);

    const state = useEventStore.getState();
    expect(state.events).toHaveLength(2);

    // Set current case to A
    setCurrentCaseId('case-A');
    const stateA = useEventStore.getState();
    expect(stateA.caseEvents).toHaveLength(1);
    expect(stateA.caseEvents[0].case_id).toBe('case-A');

    // Switch to case B
    setCurrentCaseId('case-B');
    const stateB = useEventStore.getState();
    expect(stateB.caseEvents).toHaveLength(1);
    expect(stateB.caseEvents[0].case_id).toBe('case-B');

    // Clear case filter
    setCurrentCaseId(null);
    const stateNull = useEventStore.getState();
    expect(stateNull.caseEvents).toHaveLength(0);
  });

  it('handles backend event types correctly', () => {
    clearEvents();

    const events: any[] = [
      { type: 'agent.started', data: {}, timestamp: '2026-01-01T00:00:00Z', case_id: 'c1', agent_type: 'malware' },
      { type: 'agent.finished', data: {}, timestamp: '2026-01-01T00:01:00Z', case_id: 'c1', agent_type: 'malware' },
      { type: 'agent.failed', data: {}, timestamp: '2026-01-01T00:02:00Z', case_id: 'c1', agent_type: 'network' },
      { type: 'ceo.delegated', data: {}, timestamp: '2026-01-01T00:00:05Z', case_id: 'c1' },
      { type: 'ceo.completed', data: { final_report: 'Done' }, timestamp: '2026-01-01T00:05:00Z', case_id: 'c1' },
      { type: 'threat_level_changed', data: { threat_score: 0.85 }, timestamp: '2026-01-01T00:03:00Z', case_id: 'c1' },
      { type: 'finding_created', data: {}, timestamp: '2026-01-01T00:04:00Z', case_id: 'c1' },
      { type: 'ioc_discovered', data: { count: 3 }, timestamp: '2026-01-01T00:04:30Z', case_id: 'c1' },
    ];

    for (const event of events) {
      processEvent(event);
    }

    const state = useEventStore.getState();
    expect(state.events).toHaveLength(8);

    // Test filtering by type
    setCurrentCaseId('c1');
    const caseState = useEventStore.getState();

    const agentStarted = caseState.caseEvents.filter(e => e.type === 'agent.started');
    expect(agentStarted).toHaveLength(1);

    const ceoEvents = caseState.caseEvents.filter(e => e.type.startsWith('ceo.'));
    expect(ceoEvents).toHaveLength(2);

    const threatEvents = caseState.caseEvents.filter(e => e.type === 'threat_level_changed');
    expect(threatEvents).toHaveLength(1);
  });

  it('clearEvents resets the store', () => {
    clearEvents();

    processEvent({
      type: 'agent.started',
      data: {},
      timestamp: '2026-01-01T00:00:00Z',
      case_id: 'c1',
    });

    expect(useEventStore.getState().events).toHaveLength(1);

    clearEvents();

    expect(useEventStore.getState().events).toHaveLength(0);
    expect(useEventStore.getState().caseEvents).toHaveLength(0);
    expect(useEventStore.getState().currentCaseId).toBeNull();
  });
});