import type {
  ActivityEvent,
  AIProvider,
  CaseItem,
  CEONode,
  EvidenceArtifact,
  GraphEdge,
  GraphNode,
  IOCItem,
  MissionData,
  SpecialistAgent,
  StreamEvent,
} from '../types';

export const INITIAL_CEO: CEONode = {
  name: 'ARCHON',
  callsign: 'ORCHESTRATOR',
  status: 'ACTIVE',
  title: 'CEO / Master Orchestrator',
  model: 'NEXSUS Archon Core',
  contextWindow: 'Current investigation context',
  temperature: 0,
  activeDelegations: 0,
};

export const INITIAL_AGENTS: SpecialistAgent[] = [
  ['malware-analysis', 'Malware Analysis', 'Malware', 'Malware Analysis Specialist'],
  ['ioc-extraction', 'IOC Extraction', 'IOC', 'Indicator Extraction Specialist'],
  ['network-analysis', 'Network Analysis', 'Network', 'Network Evidence Specialist'],
  ['threat-intel', 'Threat Intelligence', 'Threat Intelligence', 'Threat Intelligence Specialist'],
  ['code-review', 'Code Review', 'Code', 'Security Code Review Specialist'],
  ['memory-agent', 'Memory', 'Memory', 'Investigation Memory Specialist'],
  ['verification-agent', 'Verification', 'Verification', 'Finding Verification Specialist'],
  ['report-generator', 'Report Generation', 'Reporting', 'Investigation Reporting Specialist'],
].map(([id, name, category, role]) => ({
  id,
  name,
  category,
  role,
  model: 'NEXSUS Specialist Core',
  currentTask: 'Waiting for investigation',
  progress: 0,
  status: 'IDLE',
  iconName: id,
  tasksCompleted: 0,
  successRate: 0,
  avgTime: 'Unavailable',
  lastActive: 'Waiting',
  specialization: [category],
}));

export const INITIAL_MISSION: MissionData = {
  id: 'mission-standby',
  title: 'No active investigation',
  caseId: '',
  status: 'Orchestrating',
  priority: 'LOW',
  progress: 0,
  startedAt: new Date(0).toISOString(),
  estimatedCompletion: 'Pending',
  delegatedBy: 'ARCHON',
  description: 'Waiting for an investigation to be created.',
  phases: [],
};

export const INITIAL_ACTIVITIES: ActivityEvent[] = [];
export const INITIAL_IOCS: IOCItem[] = [];
export const INITIAL_CASES: CaseItem[] = [];
export const INITIAL_STREAM_EVENTS: StreamEvent[] = [];
export const INITIAL_ARTIFACTS: EvidenceArtifact[] = [];

export const INITIAL_PROVIDERS: AIProvider[] = [
  {
    id: 'google',
    name: 'Google Gemini',
    company: 'Google',
    model: 'gemini-2.5-flash',
    status: 'Online',
    enabled: true,
  },
];

export const INITIAL_GRAPH_NODES: GraphNode[] = [];
export const INITIAL_GRAPH_EDGES: GraphEdge[] = [];
