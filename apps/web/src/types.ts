export type ArtifactType = 'file' | 'image' | 'link' | 'pcap' | 'code' | 'log';

export interface EvidenceArtifact {
  id: string;
  name: string;
  type: ArtifactType;
  size?: string;
  url?: string;
  thumbnailUrl?: string;
  mimeType?: string;
  sha256?: string;
  uploadedAt: string;
  uploadedBy: string;
  caseId?: string;
  assignedAgent?: string;
  status: 'Ingested' | 'Analyzing' | 'Parsed' | 'Flagged' | 'Clean';
  tags: string[];
  description?: string;
  extractedIOCsCount?: number;
  previewContent?: string;
}

export type AgentStatus = 'ACTIVE' | 'IDLE' | 'BUSY' | 'OFFLINE' | 'ANALYZING' | 'ERROR' | 'STANDBY';

export interface AgentSystemLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'DEBUG' | 'WARN' | 'EXEC';
  message: string;
}

export interface SpecialistAgent {
  id: string;
  name: string;
  category: string;
  role: string;
  model: string;
  currentTask: string;
  progress: number;
  status: AgentStatus;
  iconName: string;
  tasksCompleted: number;
  successRate: number;
  avgTime: string;
  lastActive: string;
  lastLog?: {
    timestamp: string;
    action: string;
  };
  systemLogs?: AgentSystemLog[];
  systemPrompt?: string;
  specialization: string[];
}

export interface CEONode {
  name: string;
  callsign?: string;
  status?: AgentStatus;
  title?: string;
  tagline?: string;
  description?: string;
  mandate?: string;
  mandateQuote?: string;
  model: string;
  contextWindow: string;
  temperature: number;
  memory?: string;
  memoryMode?: string;
  avatarUrl?: string;
  activeDelegations?: number;
  // Dynamic fields (populated from investigation context)
  currentObjective?: string;
  currentDecision?: string;
  confidence?: number;
  activeTask?: string;
}

export interface MissionPhase {
  id: string;
  name: string;
  status: 'Completed' | 'In Progress' | 'Pending' | 'Failed';
  assignedAgent?: string;
  details?: string;
}

export interface MissionData {
  id: string;
  title: string;
  caseId: string;
  status?: 'Orchestrating' | 'In Progress' | 'Resolved' | 'Completed' | string;
  caseStatus?: 'Investigating' | 'In Progress' | 'Resolved' | 'Closed' | string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | string;
  progress: number;
  startedAt: string;
  estimatedCompletion: string;
  delegatedBy: string;
  description: string;
  phases?: MissionPhase[];
  stages?: { name: string; status: string }[];
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  agent?: string;
  agentName?: string;
  agentType?: string;
  agentId?: string;
  action: string;
  type?: 'delegation' | 'ioc' | 'intel' | 'network' | 'report' | 'malware' | 'alert' | string;
}

export type ActivityItem = ActivityEvent;

export interface IOCItem {
  id: string;
  value: string;
  type: 'IP' | 'Domain' | 'File Hash' | 'URL' | 'CVE' | string;
  severity: 'Malicious' | 'Suspicious' | 'Clean' | 'Unknown' | string;
  confidence: number;
  firstSeen: string;
  threatActor?: string;
  asn?: string;
  country?: string;
  description?: string;
  /** Optional fields from backend mapping */
  lastSeen?: string;
  sourceCount?: number;
  sources?: { id: string; sourceAgent?: string; sourceTaskId?: string; detail?: string; createdAt: string }[];
}

export interface ThreatActor {
  id: string;
  name: string;
  aliases: string[];
  description?: string;
  attributionLevel: 'possible' | 'likely' | 'confirmed';
  techniques: string[];
  infrastructure: string[];
  campaigns: string[];
  sources: string[];
  confidence: number;
  firstSeen?: string;
  lastSeen?: string;
}

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  threatActors: string[];
  malware: string[];
  infrastructure: string[];
  iocs: string[];
  techniques: string[];
  firstSeen?: string;
  lastSeen?: string;
  sources: string[];
  confidence: number;
}

export interface IOCRelationship {
  id: string;
  caseId: string;
  sourceEntity: string;
  targetEntity: string;
  relationshipType: string;
  confidence: number;
  source?: string;
  firstSeen?: string;
  lastSeen?: string;
  metadata?: Record<string, unknown>;
}

export interface ThreatIntelResult {
  id: string;
  iocId: string;
  caseId: string;
  aggregatedVerdict: 'malicious' | 'suspicious' | 'clean' | 'unknown';
  confidence: number;
  supportingSources: number;
  rawResults: Record<string, unknown>[];
  enrichmentData: Record<string, unknown>;
  cached: boolean;
  createdAt: string;
}

export interface FindingItem {
  id: string;
  title: string;
  description: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | string;
  confidence: number;
  status: 'Open' | 'Triaged' | 'Verified' | 'False Positive' | 'Closed' | string;
  evidenceRefs: string[];
  iocRefs: string[];
  mitreRefs: string[];
  sourceAgent?: string;
  sourceTaskId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ThreatLevel {
  id: string;
  caseId: string;
  threatLevel: string;
  threatScore: number;
  explanation: string;
  factors: Record<string, unknown>;
  createdAt: string;
}

export interface TimelineEventItem {
  id: string;
  eventType: string;
  actor: string;
  description: string;
  metadata: Record<string, unknown>;
  occurredAt: string;
}

export interface InvestigationTaskItem {
  id: string;
  title: string;
  description: string;
  assignedAgent: string;
  priority: string;
  status: string;
  progress: number;
  result?: Record<string, unknown>;
  error?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationItem {
  id: string;
  caseId: string;
  taskId?: string;
  findingId?: string;
  verdict: string;
  confidence: number;
  notes?: string;
  createdAt: string;
}

export interface CaseItem {
  id: string;
  caseNumber: string;
  title: string;
  status: 'In Progress' | 'Completed' | 'High' | 'Low' | 'Investigating' | string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | string;
  timestamp: string;
  assignedAgent: string;
  iocCount: number;
  confidence: number;
  description?: string;
  category?: string;
  priority?: string;
  tags?: string[];
}

export interface AIProvider {
  id: string;
  name: string;
  company?: string;
  model?: string;
  availableModels?: string[];
  status?: 'Online' | 'Degraded' | 'Offline' | 'Connected' | 'Ready' | string;
  uptime?: string;
  latency?: string;
  successRate?: number;
  health?: number;
  apiKey?: string;
  isCustomKey?: boolean;
  baseUrl?: string;
  description?: string;
  category?: 'Commercial LLM' | 'Open Weights' | 'Specialized Reasoning' | 'Local / Self-Hosted' | 'Gateway / Router' | string;
  iconColor?: string;
  docsUrl?: string;
  rateLimit?: string;
  contextWindow?: string;
  enabled?: boolean;
  testedAt?: string;
  testStatus?: 'idle' | 'testing' | 'success' | 'failed';
  testMessage?: string;
}

export type ProviderNode = AIProvider;

export interface GraphNode {
  id: string;
  label: string;
  type: 'case' | 'malware' | 'ip' | 'domain' | 'actor' | 'cve' | 'campaign' | string;
  x?: number;
  y?: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  label?: string;
}

export interface ThreatMapPoint {
  id: string;
  lat: number;
  lng: number;
  city: string;
  country: string;
  threatType: string;
  intensity: number;
  targetCity: string;
  targetLat: number;
  targetLng: number;
}

export interface StreamEvent {
  id: string;
  time?: string;
  timestamp?: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'alert' | 'delegate' | 'threat' | string;
  category?: 'threat' | 'delegation' | 'system' | 'general' | string;
  source?: string;
}

// Phase 8 Types
export interface Hypothesis {
  id: string;
  caseId: string;
  title: string;
  description?: string;
  status: 'ACTIVE' | 'SUPPORTED' | 'REJECTED' | 'MERGED' | 'SUPERSEDED';
  confidence: number;
  confidenceFactors: Record<string, unknown>;
  supportingEvidenceIds: string[];
  supportingFindingIds: string[];
  supportingIocIds: string[];
  contradictingEvidenceIds: string[];
  contradictingFindingIds: string[];
  contradictingIocIds: string[];
  mitreTechniqueIds: string[];
  threatActorIds: string[];
  campaignIds: string[];
  confidenceHistory: Array<{
    timestamp: string;
    confidence: number;
    previousConfidence?: number;
    changedBy?: string;
    reason?: string;
  }>;
  resolutionReason?: string;
  supersededById?: string;
  mergedIntoId?: string;
  supportedAt?: string;
  rejectedAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

export interface Correlation {
  id: string;
  caseId: string;
  correlationType: string;
  sourceEntityType: string;
  sourceEntityId: string;
  targetEntityType: string;
  targetEntityId: string;
  confidence: number;
  reason?: string;
  evidence: Record<string, unknown>;
  source: string;
  verified: boolean;
  verifiedAt?: string;
  verifiedBy?: string;
  mitreTechniqueIds: string[];
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Conflict {
  id: string;
  caseId: string;
  conflictType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  description?: string;
  entityAType: string;
  entityAId: string;
  entityBType: string;
  entityBId: string;
  entityAValue?: string;
  entityBValue?: string;
  confidence: number;
  analysis?: string;
  recommendedAction?: string;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Gap {
  id: string;
  caseId: string;
  gapType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  description?: string;
  missingElements: string[];
  impact?: string;
  affectedEntities: string[];
  suggestedActions: string[];
  suggestedTaskTypes: string[];
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationLoop {
  id: string;
  caseId: string;
  findingIntelligenceId: string;
  status: string;
  verdict?: string;
  confidence?: number;
  iteration: number;
  maxIterations: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskDependency {
  id: string;
  caseId: string;
  dependencyType: string;
  sourceTaskId: string;
  targetTaskId: string;
  satisfied: boolean;
  createdAt: string;
}

export interface ConfidenceCalculation {
  id: string;
  caseId: string;
  entityType: string;
  entityId: string;
  confidence: number;
  calculationMethod: string;
  factors: Record<string, unknown>;
  calculatedAt: string;
  calculatedBy?: string;
}

// Phase 9 Types
export interface Decision {
  id: string;
  caseId: string;
  decision: string;
  confidence: number;
  reasoning: string;
  createdAt: string;
}

export interface CaseState {
  status: string;
}

export interface Override {
  id: string;
  caseId: string;
  overrideType: string;
  analystResolution: string;
}

export interface ResponseAction {
  id: string;
  caseId: string;
  action: string;
  priority: string;
  status: string;
}

export interface Playbook {
  id: string;
  name: string;
  caseType: string;
  status: string;
  steps: any[];
  description?: string;
  tags?: string[];
  stepCount: number;
}

export interface PlaybookExecution {
  id: string;
  playbookId: string;
  caseId: string;
  currentStep: number;
  stepStatus?: any;
  result?: any;
  completedAt?: string;
  startedBy?: string;
  startedAt?: string;
}

export interface EvidenceRequest {
  id: string;
  caseId: string;
  evidenceType: string;
  status: string;
  priority: string;
  reason?: string;
  gapId?: string;
  decisionId?: string;
  relatedIocId?: string;
  relatedFindingId?: string;
  timeframeStart?: string;
  timeframeEnd?: string;
  requestedBy: string;
  createdAt: string;
}

export interface KnowledgeGraph {
  nodes: any[];
  edges: any[];
}

export interface CrossCaseHistory {
  iocId: string;
  iocValue: string;
  iocType: string;
  priorCasesCount: number;
  priorVerdicts: Record<string, number>;
}

export interface Campaign {
  id: string;
  name: string;
  confidence: number;
  supportingCasesCount: number;
}

export interface AttackChain {
  id: string;
  caseId: string;
  coveragePct: number;
  observedCount: number;
  inferredCount: number;
  missingCount: number;
  techniques?: any[];
  narrative?: string;
}

export interface RiskAssessment {
  id: string;
  caseId: string;
  overallRisk: string;
  riskScore: number;
  requiresEscalation: boolean;
  createdAt: string;
}

export interface ReportV2 {
  id: string;
  caseId: string;
  reportVersion: string;
  generatedAt: string;
  authorId: string;
}

// Phase 10 Types
export interface Job {
  id: string;
  status: string;
  jobType: string;
  progress: number;
  ownerId: string | null;
  caseId: string | null;
  targetId: string | null;
  error: string | null;
  retryCount: number;
  result: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

// Reports Types
export interface Report {
  id: string;
  caseId: string;
  title: string;
  status: string;
  authorId: string | null;
  createdAt: string;
  updatedAt: string;
  content?: Record<string, unknown>;
  reportMetadata?: Record<string, unknown>;
}

export interface ReportV2 {
  reportVersion: string;
  generatedAt: string;
  caseId: string;
  sections: Record<string, unknown>;
}

export type ThemeMode = 
  | 'cyber-purple' 
  | 'deep-emerald' 
  | 'crimson-alert' 
  | 'electric-cyan' 
  | 'amber-overdrive' 
  | 'tokyo-neon' 
  | 'stealth-monochrome';
