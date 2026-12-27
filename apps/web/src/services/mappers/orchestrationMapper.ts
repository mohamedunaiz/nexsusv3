import type { MissionData, MissionPhase, SpecialistAgent } from '../../types';
import type { BackendRun, BackendTask, BackendAgentSnapshot, BackendAgentDetail } from '../orchestration';

const STATUS_MAP: Record<string, MissionData['status']> = {
  running: 'Orchestrating',
  completed: 'Completed',
  failed: 'Failed',
  queued: 'Pending',
};

const TASK_STATUS_MAP: Record<string, MissionPhase['status']> = {
  pending: 'Pending',
  running: 'In Progress',
  completed: 'Completed',
  failed: 'Failed',
};

/** Backend RunRead -> existing UI MissionData. Keeps CurrentMission working. */
export function mapRunToMission(run: BackendRun): MissionData {
  const phases: MissionPhase[] = (run.tasks ?? []).map((t) => ({
    id: t.id,
    name: t.description,
    status: TASK_STATUS_MAP[t.status] ?? 'Pending',
    assignedAgent: t.assigned_agent ?? undefined,
    details: t.error ?? t.result ? JSON.stringify(t.result) : undefined,
  }));

  return {
    id: run.id,
    title: run.objective.slice(0, 80) + (run.objective.length > 80 ? '…' : ''),
    caseId: '', // Not in RunRead
    status: STATUS_MAP[run.status] ?? 'In Progress',
    caseStatus: 'Investigating',
    priority: 'HIGH',
    progress: run.status === 'completed' ? 100 : run.status === 'failed' ? 0 : Math.round((run.tasks?.filter(t => t.status === 'completed').length ?? 0) / Math.max(run.tasks?.length ?? 1, 1) * 100),
    startedAt: run.started_at,
    estimatedCompletion: run.finished_at ?? new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    delegatedBy: 'CEO',
    description: run.objective,
    phases,
  };
}

/** Backend AgentSnapshot -> existing UI SpecialistAgent. Keeps AgentCard/Hierarchy working. */
export function mapAgentSnapshotToSpecialist(a: BackendAgentSnapshot): SpecialistAgent {
  return {
    id: a.agent_type,
    name: a.name,
    category: a.agent_type,
    role: a.name,
    model: a.model,
    currentTask: 'Idle', // BackendAgentSnapshot doesn't have last_task_description
    progress: 0,
    status: a.status.toUpperCase() as SpecialistAgent['status'],
    iconName: 'cpu',
    tasksCompleted: a.run_count,
    successRate: a.run_count > 0 ? 85 : 0, // approximate
    avgTime: '—',
    lastActive: a.last_run_at ?? new Date().toISOString(),
    systemPrompt: '',
    specialization: [],
  };
}

/** Backend AgentDetail -> existing UI SpecialistAgent (detailed). */
export function mapAgentDetailToSpecialist(a: BackendAgentDetail): SpecialistAgent {
  return {
    id: a.agent_type,
    name: a.name,
    category: a.agent_type,
    role: a.description,
    model: a.model,
    currentTask: a.last_task_description ?? 'Idle',
    progress: 0,
    status: a.status.toUpperCase() as SpecialistAgent['status'],
    iconName: 'cpu',
    tasksCompleted: a.run_count,
    successRate: a.run_count > 0 ? 85 : 0,
    avgTime: '—',
    lastActive: a.last_run_at ?? new Date().toISOString(),
    systemPrompt: '',
    specialization: [],
    systemLogs: a.history.map(h => ({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      level: 'INFO' as const,
      message: JSON.stringify(h),
    })),
  };
}