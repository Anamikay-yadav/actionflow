export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type ProblemStatus = 'Open' | 'In Progress' | 'Resolved' | 'Archived';

export type ProblemCategory =
  | 'Operations'
  | 'Engineering'
  | 'Infrastructure'
  | 'Security'
  | 'Customer Experience'
  | 'Supply Chain'
  | 'Product'
  | 'Facilities'
  | 'HR & Team'
  | 'Other';

export const PROBLEM_CATEGORIES: ProblemCategory[] = [
  'Operations',
  'Engineering',
  'Infrastructure',
  'Security',
  'Customer Experience',
  'Supply Chain',
  'Product',
  'Facilities',
  'HR & Team',
  'Other',
];

export const PRIORITY_LEVELS: PriorityLevel[] = ['Critical', 'High', 'Medium', 'Low'];

export const PROBLEM_STATUSES: ProblemStatus[] = ['Open', 'In Progress', 'Resolved', 'Archived'];

export interface UploadedImage {
  dataUrl: string;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
}

export interface AnalysisAgentOutput {
  refinedSummary: string;
  detectedCategory: string;
  priority: PriorityLevel;
  urgencyReasoning: string;
  rootCauses: string[];
  impactAssessment: {
    scope: string;
    estimatedSeverity: string;
    affectedStakeholders: string[];
    timeframe: string;
  };
  immediateContainment: string;
  confidenceNote: string;
}

export interface PracticalSolution {
  title: string;
  description: string;
  pros: string[];
  cons: string[];
  recommended: boolean;
}

export interface PlannedStep {
  title: string;
  description: string;
  phase: string;
  suggestedOwner: string;
  estimatedEffort: string;
  dependencies: string[];
}

export interface PlanningAgentOutput {
  strategicApproach: string;
  practicalSolutions: PracticalSolution[];
  actionSteps: PlannedStep[];
}

export interface RoleAssignment {
  role: string;
  responsibility: string;
  allocation: string;
}

export interface TaskResourceAllocation {
  stepTitle: string;
  suggestedResources: string[];
  estimatedHours: number;
  priorityOrder: number;
}

export interface ResourceAgentOutput {
  resourceSummary: string;
  estimatedTotalEffort: string;
  budgetGuidance: string;
  roleAssignments: RoleAssignment[];
  toolsAndMaterials: string[];
  taskResources: TaskResourceAllocation[];
  schedulingNotes: string;
}

export interface PotentialRisk {
  risk: string;
  likelihood: 'High' | 'Medium' | 'Low';
  mitigation: string;
}

export interface ApprovedActionTask {
  title: string;
  description: string;
  phase: string;
  suggestedResources: string[];
  estimatedEffort: string;
  estimatedHours: number;
}

export interface ReviewAgentOutput {
  qualitySummary: string;
  potentialRisks: PotentialRisk[];
  blindSpots: string[];
  successMetrics: string[];
  readinessVerdict: 'Ready to Execute' | 'Ready with Precautions' | 'Needs More Context';
  finalRecommendations: string[];
  approvedActionPlan: ApprovedActionTask[];
}

export type AgentStageKey = 'analysis' | 'planning' | 'resources' | 'review';

export type AgentStageStatus = 'idle' | 'running' | 'completed' | 'error';

export interface AgentStageMeta {
  status: AgentStageStatus;
  durationMs?: number;
  completedAt?: string;
  error?: string;
}

export interface MultiAgentWorkflowRecord {
  analysis?: AnalysisAgentOutput;
  planning?: PlanningAgentOutput;
  resources?: ResourceAgentOutput;
  review?: ReviewAgentOutput;
  stages: Record<AgentStageKey, AgentStageMeta>;
  modelUsed?: string;
  completedAt?: string;
}

export interface ActionTask {
  id: string;
  problemId: string;
  title: string;
  description: string;
  phase: string;
  suggestedResources: string[];
  estimatedEffort: string;
  estimatedHours: number;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  source: 'ai' | 'manual';
}

export interface ProblemRecord {
  id: string;
  title: string;
  description: string;
  category: ProblemCategory;
  location?: string;
  image?: UploadedImage;
  priority: PriorityLevel;
  status: ProblemStatus;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  workflow?: MultiAgentWorkflowRecord;
  isExample?: boolean;
}

export interface ActivityEvent {
  id: string;
  type:
    | 'problem_created'
    | 'analysis_completed'
    | 'status_updated'
    | 'task_completed'
    | 'task_reopened'
    | 'problem_deleted'
    | 'data_reset'
    | 'examples_loaded';
  message: string;
  problemId?: string;
  timestamp: string;
}

export interface UserSession {
  name: string;
  email: string;
  role: string;
  signedInAt: string;
}

export interface AppPreferences {
  defaultCategory: ProblemCategory;
  autoOpenAnalysisAfterSubmit: boolean;
  compactTables: boolean;
  organizationName: string;
}

export type PageId =
  | 'dashboard'
  | 'report'
  | 'workflow'
  | 'problems'
  | 'actions'
  | 'analytics'
  | 'reports'
  | 'settings';
