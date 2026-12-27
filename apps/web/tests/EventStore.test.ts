import { describe, it, expect, beforeEach, vi } from 'vitest';
import { processEvent, setCurrentCaseId, clearEvents, useEventStore } from '../src/stores/eventStore';
import type { SSEEvent } from '../src/services/events';

describe('EventStore — SSE Architecture', () => {
  beforeEach(() => {
    clearEvents();
  });

  it('stores events and filters by case ID', () => {
    const eventA: SSEEvent = {
      type: 'agent.started',
      data: { task_id: 'task-1' },
      timestamp: '2026-01-01T00:00:00Z',
      case_id: 'case-A',
      agent_type: 'malware_analysis',
    };

    const eventB: SSEEvent = {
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
    const events: SSEEvent[] = [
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
