import { describe, it, expect } from 'vitest';
import { AGENT_REGISTRY, canonicalAgentId, createRegistryAgents } from '../src/data/agentRegistry';
import { calculateAutoAssignment } from '../src/utils/autoAssignAgent';

describe('agent registry', () => {
  it('has all eight specialists with neutral runtime state', () => {
    const agents = createRegistryAgents();
    expect(agents).toHaveLength(8);
    for (const a of agents) {
      expect(a.status).toBe('IDLE');
      expect(a.currentTask).toBe('');
      expect(a.progress).toBe(0);
      expect(a.tasksCompleted).toBe(0);
    }
  });

  it('canonicalises backend ids, aliases, hyphenated and display names', () => {
    expect(canonicalAgentId('malware')).toBe('malware_analysis');
    expect(canonicalAgentId('malware-analysis')).toBe('malware_analysis');
    expect(canonicalAgentId('Threat Intelligence')).toBe('threat_intel');
    expect(canonicalAgentId('ioc')).toBe('ioc_extraction');
    expect(canonicalAgentId('')).toBe('');
    expect(AGENT_REGISTRY.every((d) => canonicalAgentId(d.id) === d.id)).toBe(true);
  });
});

describe('auto-assign on a fresh fleet (no SSE events yet)', () => {
  const agents = createRegistryAgents();
  it('never has an empty candidate list and ranks malware first for a ransomware case', () => {
    const r = calculateAutoAssignment(
      { title: 'LockBit 3.0 Ransomware Binary Ingress', description: 'Obfuscated PE64 dropper', tags: ['ransomware', 'PE64'] },
      agents, []
    );
    expect(r.rankedCandidates).toHaveLength(8);
    expect(r.suggestedAgent.id).toBe('malware_analysis');
  });
  it('uses 45/35/20 composite weighting', () => {
    const r = calculateAutoAssignment({ title: 'pcap beaconing c2' }, agents, []);
    const c = r.rankedCandidates[0];
    expect(c.compositeScore).toBe(Math.round(c.skillFitScore * 0.45 + c.bandwidthScore * 0.35 + c.performanceScore * 0.2));
    expect(r.suggestedAgent.id).toBe('network_analysis');
  });
  it('penalises a busy agent via bandwidth', () => {
    const busy = agents.map((a) => (a.id === 'malware_analysis' ? { ...a, status: 'ANALYZING' as const, progress: 10 } : a));
    const r = calculateAutoAssignment({ title: 'malware' }, busy, []);
    const m = r.rankedCandidates.find((c) => c.agentId === 'malware_analysis')!;
    expect(m.bandwidthScore).toBeLessThan(100);
  });
  it('throws a clear error on an empty fleet', () => {
    expect(() => calculateAutoAssignment({ title: 'x' }, [], [])).toThrow();
  });
});
