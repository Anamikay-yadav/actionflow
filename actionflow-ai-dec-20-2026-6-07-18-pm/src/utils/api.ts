import { z } from 'zod';
import type {
  AnalysisAgentOutput,
  PlanningAgentOutput,
  ProblemRecord,
  ResourceAgentOutput,
  ReviewAgentOutput,
} from '../types/actionflow';

const AnalysisSchema = z.object({
  refinedSummary: z.string().min(1),
  detectedCategory: z.string().min(1),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
  urgencyReasoning: z.string().min(1),
  rootCauses: z.array(z.string()).min(1),
  impactAssessment: z.object({
    scope: z.string(),
    estimatedSeverity: z.string(),
    affectedStakeholders: z.array(z.string()),
    timeframe: z.string(),
  }),
  immediateContainment: z.string(),
  confidenceNote: z.string(),
});

const PlanningSchema = z.object({
  strategicApproach: z.string(),
  practicalSolutions: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        pros: z.array(z.string()),
        cons: z.array(z.string()),
        recommended: z.boolean(),
      })
    )
    .min(1),
  actionSteps: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        phase: z.string(),
        suggestedOwner: z.string(),
        estimatedEffort: z.string(),
        dependencies: z.array(z.string()),
      })
    )
    .min(1),
});

const ResourceSchema = z.object({
  resourceSummary: z.string(),
  estimatedTotalEffort: z.string(),
  budgetGuidance: z.string(),
  roleAssignments: z.array(
    z.object({
      role: z.string(),
      responsibility: z.string(),
      allocation: z.string(),
    })
  ),
  toolsAndMaterials: z.array(z.string()),
  taskResources: z.array(
    z.object({
      stepTitle: z.string(),
      suggestedResources: z.array(z.string()),
      estimatedHours: z.coerce.number().finite().min(0.1),
      priorityOrder: z.coerce.number().finite(),
    })
  ),
  schedulingNotes: z.string(),
});

const ReviewSchema = z.object({
  qualitySummary: z.string(),
  potentialRisks: z.array(
    z.object({
      risk: z.string(),
      likelihood: z.enum(['High', 'Medium', 'Low']),
      mitigation: z.string(),
    })
  ),
  blindSpots: z.array(z.string()),
  successMetrics: z.array(z.string()),
  readinessVerdict: z.enum([
    'Ready to Execute',
    'Ready with Precautions',
    'Needs More Context',
  ]),
  finalRecommendations: z.array(z.string()),
  approvedActionPlan: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        phase: z.string(),
        suggestedResources: z.array(z.string()),
        estimatedEffort: z.string(),
        estimatedHours: z.coerce.number().finite().min(0.1),
      })
    )
    .min(1),
});

export interface HealthResponse {
  ok: boolean;
  geminiConfigured: boolean;
  model: string;
}

export interface PingResponse {
  ok: boolean;
  connected: boolean;
  model?: string;
  latencyMs?: number;
  reply?: string;
  error?: string;
  code?: string;
}

export interface AgentCallResult<T> {
  output: T;
  durationMs: number;
  model: string;
}

const HEALTH_TIMEOUT_MS = 10_000;
const PING_TIMEOUT_MS = 20_000;
const AGENT_TIMEOUT_MS = 45_000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s. Please try again.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function stripDataUrlPrefix(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  let payload: Record<string, unknown>;
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error(`Unexpected response from server (HTTP ${res.status}).`);
  }
  if (!res.ok || payload.ok === false) {
    throw new Error(
      typeof payload.error === 'string'
        ? payload.error
        : `Request failed with status ${res.status}.`
    );
  }
  return payload as T;
}

export async function fetchHealthStatus(): Promise<HealthResponse> {
  const res = await fetchWithTimeout('/api/health', {}, HEALTH_TIMEOUT_MS);
  return parseJsonResponse<HealthResponse>(res);
}

export async function testGeminiConnection(): Promise<PingResponse> {
  try {
    const res = await fetchWithTimeout(
      '/api/gemini/ping',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      PING_TIMEOUT_MS
    );
    let payload: PingResponse;
    try {
      payload = (await res.json()) as PingResponse;
    } catch {
      return {
        ok: false,
        connected: false,
        error: `Server returned an invalid response (HTTP ${res.status}).`,
      };
    }
    return payload;
  } catch (err) {
    return {
      ok: false,
      connected: false,
      error: err instanceof Error ? err.message : 'Unable to reach Gemini API.',
    };
  }
}

function toProblemPayload(problem: ProblemRecord) {
  return {
    title: problem.title,
    description: problem.description,
    category: problem.category,
    location: problem.location || '',
  };
}

export async function runAnalysisAgent(
  problem: ProblemRecord
): Promise<AgentCallResult<AnalysisAgentOutput>> {
  const body: Record<string, unknown> = toProblemPayload(problem);
  if (problem.image) {
    body.imageBase64 = stripDataUrlPrefix(problem.image.dataUrl);
    body.imageMimeType = problem.image.mimeType;
  }

  const res = await fetchWithTimeout(
    '/api/agents/analyze',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    AGENT_TIMEOUT_MS
  );
  const payload = await parseJsonResponse<{
    ok: true;
    output: unknown;
    durationMs: number;
    model: string;
  }>(res);

  const validated = AnalysisSchema.safeParse(payload.output);
  if (!validated.success) {
    throw new Error('Analysis Agent returned an invalid response structure.');
  }
  return {
    output: validated.data,
    durationMs: payload.durationMs,
    model: payload.model,
  };
}

export async function runPlanningAgent(
  problem: ProblemRecord,
  analysis: AnalysisAgentOutput
): Promise<AgentCallResult<PlanningAgentOutput>> {
  const res = await fetchWithTimeout(
    '/api/agents/plan',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ problem: toProblemPayload(problem), analysis }),
    },
    AGENT_TIMEOUT_MS
  );
  const payload = await parseJsonResponse<{
    ok: true;
    output: unknown;
    durationMs: number;
    model: string;
  }>(res);

  const validated = PlanningSchema.safeParse(payload.output);
  if (!validated.success) {
    throw new Error('Planning Agent returned an invalid response structure.');
  }
  return {
    output: validated.data,
    durationMs: payload.durationMs,
    model: payload.model,
  };
}

export async function runResourceAgent(
  problem: ProblemRecord,
  analysis: AnalysisAgentOutput,
  planning: PlanningAgentOutput
): Promise<AgentCallResult<ResourceAgentOutput>> {
  const res = await fetchWithTimeout(
    '/api/agents/allocate',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problem: toProblemPayload(problem),
        analysis,
        planning,
      }),
    },
    AGENT_TIMEOUT_MS
  );
  const payload = await parseJsonResponse<{
    ok: true;
    output: unknown;
    durationMs: number;
    model: string;
  }>(res);

  const validated = ResourceSchema.safeParse(payload.output);
  if (!validated.success) {
    throw new Error('Resource Allocation Agent returned an invalid response structure.');
  }
  return {
    output: validated.data,
    durationMs: payload.durationMs,
    model: payload.model,
  };
}

export async function runReviewAgent(
  problem: ProblemRecord,
  analysis: AnalysisAgentOutput,
  planning: PlanningAgentOutput,
  resources: ResourceAgentOutput
): Promise<AgentCallResult<ReviewAgentOutput>> {
  const res = await fetchWithTimeout(
    '/api/agents/review',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problem: toProblemPayload(problem),
        analysis,
        planning,
        resources,
      }),
    },
    AGENT_TIMEOUT_MS
  );
  const payload = await parseJsonResponse<{
    ok: true;
    output: unknown;
    durationMs: number;
    model: string;
  }>(res);

  const validated = ReviewSchema.safeParse(payload.output);
  if (!validated.success) {
    throw new Error('Review Agent returned an invalid response structure.');
  }
  return {
    output: validated.data,
    durationMs: payload.durationMs,
    model: payload.model,
  };
}
