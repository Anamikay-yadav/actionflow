import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';
const MAX_IMAGE_BASE64_LENGTH = 5_600_000; // ~4MB binary
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function requireAiClient() {
  if (!ai) {
    const err = new Error(
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets and restart.'
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'API_KEY_MISSING';
    throw err;
  }
  return ai;
}

// ---------- Request & Output Validation Schemas ----------

const BaseProblemSchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(5000),
  category: z.string().trim().min(2).max(60),
  location: z.string().trim().max(180).optional().default(''),
});

const ProblemInputSchema = BaseProblemSchema.extend({
  imageBase64: z.string().min(4).max(MAX_IMAGE_BASE64_LENGTH).optional(),
  imageMimeType: z.string().optional(),
}).superRefine((val, ctx) => {
  if (val.imageBase64 && (!val.imageMimeType || !ALLOWED_IMAGE_MIME_TYPES.has(val.imageMimeType))) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['imageMimeType'],
      message: 'Unsupported image MIME type. Only image/jpeg, image/png, and image/webp are allowed.',
    });
  }
  if (!val.imageBase64 && val.imageMimeType && !ALLOWED_IMAGE_MIME_TYPES.has(val.imageMimeType)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['imageMimeType'],
      message: 'Unsupported image MIME type. Only image/jpeg, image/png, and image/webp are allowed.',
    });
  }
});

const AnalysisOutputSchema = z.object({
  refinedSummary: z.string().trim().min(1),
  detectedCategory: z.string().trim().min(1),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
  urgencyReasoning: z.string().trim().min(1),
  rootCauses: z.array(z.string().trim().min(1)).min(1).max(12),
  impactAssessment: z.object({
    scope: z.string().trim().min(1),
    estimatedSeverity: z.string().trim().min(1),
    affectedStakeholders: z.array(z.string().trim().min(1)).min(1).max(12),
    timeframe: z.string().trim().min(1),
  }),
  immediateContainment: z.string().trim().min(1),
  confidenceNote: z.string().trim().min(1),
});

const PlanningOutputSchema = z.object({
  strategicApproach: z.string().trim().min(1),
  practicalSolutions: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        description: z.string().trim().min(1),
        pros: z.array(z.string().trim().min(1)).min(1).max(10),
        cons: z.array(z.string().trim().min(1)).min(1).max(10),
        recommended: z.boolean(),
      })
    )
    .min(1)
    .max(8),
  actionSteps: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        description: z.string().trim().min(1),
        phase: z.string().trim().min(1),
        suggestedOwner: z.string().trim().min(1),
        estimatedEffort: z.string().trim().min(1),
        dependencies: z.array(z.string()).max(10),
      })
    )
    .min(1)
    .max(12),
});

const ResourceOutputSchema = z.object({
  resourceSummary: z.string().trim().min(1),
  estimatedTotalEffort: z.string().trim().min(1),
  budgetGuidance: z.string().trim().min(1),
  roleAssignments: z
    .array(
      z.object({
        role: z.string().trim().min(1),
        responsibility: z.string().trim().min(1),
        allocation: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(12),
  toolsAndMaterials: z.array(z.string().trim().min(1)).min(1).max(20),
  taskResources: z
    .array(
      z.object({
        stepTitle: z.string().trim().min(1),
        suggestedResources: z.array(z.string().trim().min(1)).min(1).max(12),
        estimatedHours: z.coerce.number().finite().min(0.1).max(1000),
        priorityOrder: z.coerce
          .number()
          .finite()
          .transform((n) => Math.max(1, Math.min(50, Math.round(n)))),
      })
    )
    .min(1)
    .max(16),
  schedulingNotes: z.string().trim().min(1),
});

const ReviewOutputSchema = z.object({
  qualitySummary: z.string().trim().min(1),
  potentialRisks: z
    .array(
      z.object({
        risk: z.string().trim().min(1),
        likelihood: z.enum(['High', 'Medium', 'Low']),
        mitigation: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(12),
  blindSpots: z.array(z.string().trim().min(1)).min(1).max(12),
  successMetrics: z.array(z.string().trim().min(1)).min(1).max(12),
  readinessVerdict: z.enum([
    'Ready to Execute',
    'Ready with Precautions',
    'Needs More Context',
  ]),
  finalRecommendations: z.array(z.string().trim().min(1)).min(1).max(12),
  approvedActionPlan: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        description: z.string().trim().min(1),
        phase: z.string().trim().min(1),
        suggestedResources: z.array(z.string().trim().min(1)).min(1).max(12),
        estimatedEffort: z.string().trim().min(1),
        estimatedHours: z.coerce.number().finite().min(0.1).max(1000),
      })
    )
    .min(1)
    .max(12),
});

// ---------- JSON Schemas for Gemini response_format ----------

const analysisJsonSchema = {
  type: 'object',
  properties: {
    refinedSummary: { type: 'string', description: 'Clear 2-3 sentence executive summary of the problem.' },
    detectedCategory: { type: 'string', description: 'Best-fit operational category.' },
    priority: { type: 'string', enum: ['Critical', 'High', 'Medium', 'Low'] },
    urgencyReasoning: { type: 'string', description: 'Concise rationale for the assigned priority level.' },
    rootCauses: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 plausible root causes grounded in the report.',
    },
    impactAssessment: {
      type: 'object',
      properties: {
        scope: { type: 'string' },
        estimatedSeverity: { type: 'string' },
        affectedStakeholders: { type: 'array', items: { type: 'string' } },
        timeframe: { type: 'string' },
      },
      required: ['scope', 'estimatedSeverity', 'affectedStakeholders', 'timeframe'],
    },
    immediateContainment: { type: 'string', description: 'Single most important immediate action to limit damage.' },
    confidenceNote: { type: 'string', description: 'What assumptions were made or what extra context would sharpen analysis.' },
  },
  required: [
    'refinedSummary',
    'detectedCategory',
    'priority',
    'urgencyReasoning',
    'rootCauses',
    'impactAssessment',
    'immediateContainment',
    'confidenceNote',
  ],
};

const planningJsonSchema = {
  type: 'object',
  properties: {
    strategicApproach: { type: 'string', description: 'High-level approach to resolving the root causes.' },
    practicalSolutions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          pros: { type: 'array', items: { type: 'string' } },
          cons: { type: 'array', items: { type: 'string' } },
          recommended: { type: 'boolean' },
        },
        required: ['title', 'description', 'pros', 'cons', 'recommended'],
      },
      description: '3 practical solution options with at least one marked recommended.',
    },
    actionSteps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          phase: { type: 'string', description: 'e.g., Immediate, Short-Term, Stabilization, Prevention' },
          suggestedOwner: { type: 'string' },
          estimatedEffort: { type: 'string', description: 'e.g., Low (2 hrs), Medium (1 day), High (3 days)' },
          dependencies: { type: 'array', items: { type: 'string' } },
        },
        required: ['title', 'description', 'phase', 'suggestedOwner', 'estimatedEffort', 'dependencies'],
      },
      description: '4 to 6 sequential, actionable steps.',
    },
  },
  required: ['strategicApproach', 'practicalSolutions', 'actionSteps'],
};

const resourceJsonSchema = {
  type: 'object',
  properties: {
    resourceSummary: { type: 'string' },
    estimatedTotalEffort: { type: 'string', description: 'e.g., 18-24 team hours over 4 days' },
    budgetGuidance: { type: 'string', description: 'Directional, practical cost guidance without inventing fake live vendor quotes.' },
    roleAssignments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          role: { type: 'string' },
          responsibility: { type: 'string' },
          allocation: { type: 'string', description: 'e.g., 6 hrs · Lead' },
        },
        required: ['role', 'responsibility', 'allocation'],
      },
    },
    toolsAndMaterials: { type: 'array', items: { type: 'string' } },
    taskResources: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stepTitle: { type: 'string' },
          suggestedResources: { type: 'array', items: { type: 'string' } },
          estimatedHours: { type: 'number' },
          priorityOrder: { type: 'integer' },
        },
        required: ['stepTitle', 'suggestedResources', 'estimatedHours', 'priorityOrder'],
      },
    },
    schedulingNotes: { type: 'string' },
  },
  required: [
    'resourceSummary',
    'estimatedTotalEffort',
    'budgetGuidance',
    'roleAssignments',
    'toolsAndMaterials',
    'taskResources',
    'schedulingNotes',
  ],
};

const reviewJsonSchema = {
  type: 'object',
  properties: {
    qualitySummary: { type: 'string' },
    potentialRisks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          risk: { type: 'string' },
          likelihood: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          mitigation: { type: 'string' },
        },
        required: ['risk', 'likelihood', 'mitigation'],
      },
    },
    blindSpots: { type: 'array', items: { type: 'string' } },
    successMetrics: { type: 'array', items: { type: 'string' } },
    readinessVerdict: {
      type: 'string',
      enum: ['Ready to Execute', 'Ready with Precautions', 'Needs More Context'],
    },
    finalRecommendations: { type: 'array', items: { type: 'string' } },
    approvedActionPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          phase: { type: 'string' },
          suggestedResources: { type: 'array', items: { type: 'string' } },
          estimatedEffort: { type: 'string' },
          estimatedHours: { type: 'number' },
        },
        required: ['title', 'description', 'phase', 'suggestedResources', 'estimatedEffort', 'estimatedHours'],
      },
    },
  },
  required: [
    'qualitySummary',
    'potentialRisks',
    'blindSpots',
    'successMetrics',
    'readinessVerdict',
    'finalRecommendations',
    'approvedActionPlan',
  ],
};

// ---------- Helpers ----------

function formatGeminiError(error: unknown): { status: number; message: string; code: string } {
  const err = error as { name?: string; status?: number; statusCode?: number; message?: string; code?: string };
  const rawMessage = err?.message || 'Unexpected server error while calling Gemini AI.';
  const status = err?.statusCode || err?.status || 500;

  if (err?.code === 'API_KEY_MISSING') {
    return { status: 503, message: rawMessage, code: 'API_KEY_MISSING' };
  }
  if (err?.code === 'STAGE_TIMEOUT' || err?.name === 'TimeoutError' || err?.name === 'AbortError') {
    return {
      status: 504,
      message: 'The AI stage timed out while waiting for Gemini. Please click Retry Stage to try again.',
      code: 'STAGE_TIMEOUT',
    };
  }
  if (error instanceof z.ZodError) {
    return {
      status: 502,
      message: 'Gemini returned an incomplete response structure for this stage. Please retry the stage.',
      code: 'INVALID_AI_RESPONSE',
    };
  }
  if (status === 401 || status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
      code: 'API_KEY_INVALID',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again, or check Settings > Secrets.',
      code: 'RESOURCE_EXHAUSTED',
    };
  }
  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Requested model (${MODEL_NAME}) was not found. Please check model availability.`,
      code: 'MODEL_NOT_FOUND',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage.slice(0, 300),
    code: 'GEMINI_ERROR',
  };
}

const STAGE_TIMEOUT_MS = 35_000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${Math.round(ms / 1000)}s.`) as Error & {
        code?: string;
        statusCode?: number;
      };
      err.code = 'STAGE_TIMEOUT';
      err.statusCode = 504;
      reject(err);
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

async function runStructuredInteraction<T>(options: {
  systemInstruction: string;
  input:
    | string
    | Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
      >;
  schema: Record<string, unknown>;
  validator: z.ZodType<T>;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
}): Promise<{ data: T; durationMs: number }> {
  const client = requireAiClient();
  const startedAt = Date.now();

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await withTimeout(
        client.interactions.create({
          model: MODEL_NAME,
          input: options.input,
          system_instruction: options.systemInstruction,
          generation_config: {
            thinking_level: options.thinkingLevel || 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: options.schema,
          },
          store: false,
        }),
        STAGE_TIMEOUT_MS,
        'Gemini stage request'
      );

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty response for this stage.');
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsedJson = JSON.parse(cleaned);
      const validated = options.validator.parse(parsedJson);
      return { data: validated, durationMs: Date.now() - startedAt };
    } catch (err) {
      lastError = err;
      const errObj = err as { status?: number; code?: string };
      const isRetryable =
        attempt === 0 &&
        errObj?.code !== 'STAGE_TIMEOUT' &&
        (errObj?.status === 500 ||
          errObj?.status === 503 ||
          err instanceof SyntaxError ||
          err instanceof z.ZodError);
      if (!isRetryable) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  throw lastError;
}

// ---------- Express App Setup ----------

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '10mb' }));

// Return clean JSON on malformed JSON request bodies (no HTML stack traces)
app.use((err: Error & { type?: string; status?: number }, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    res.status(400).json({ ok: false, error: 'Malformed JSON request body.', code: 'INVALID_JSON' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ ok: false, error: 'Request payload is too large (max 10 MB).', code: 'PAYLOAD_TOO_LARGE' });
    return;
  }
  next(err);
});

// Health check (never returns secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(ai),
    model: MODEL_NAME,
  });
});

// Live Gemini connectivity test
app.post('/api/gemini/ping', async (_req, res) => {
  const startedAt = Date.now();
  try {
    const client = requireAiClient();
    const interaction = await withTimeout(
      client.interactions.create({
        model: MODEL_NAME,
        input: 'Reply with the single word READY.',
        generation_config: { thinking_level: 'minimal' },
        store: false,
      }),
      15_000,
      'Gemini connection test'
    );
    const text = interaction.output_text?.trim() || '';
    res.json({
      ok: true,
      connected: true,
      model: MODEL_NAME,
      latencyMs: Date.now() - startedAt,
      reply: text.slice(0, 40),
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      ok: false,
      connected: false,
      error: formatted.message,
      code: formatted.code,
    });
  }
});

// Stage 1: Analysis Agent
app.post('/api/agents/analyze', async (req, res) => {
  const parsed = ProblemInputSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    res.status(400).json({
      ok: false,
      error: firstIssue || 'Invalid problem input. Please provide a valid title (5+ chars) and description (20+ chars).',
      issues: parsed.error.issues.map((i) => i.message),
    });
    return;
  }

  const { title, description, category, location, imageBase64, imageMimeType } = parsed.data;
  const textPrompt = [
    `Analyze the following reported problem as the Analysis Agent.`,
    `Title: ${title}`,
    `User-selected Category: ${category}`,
    location ? `Location / Context: ${location}` : 'Location / Context: Not specified',
    `Description:\n${description}`,
    imageBase64
      ? 'An image attachment is included. Inspect it carefully for visible evidence, severity cues, and root causes.'
      : 'No image was attached.',
    `Return strictly grounded structured JSON. Do not invent fake external live data or telemetry.`,
  ].join('\n\n');

  const inputBlocks:
    | string
    | Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
      > =
    imageBase64 && imageMimeType && ALLOWED_IMAGE_MIME_TYPES.has(imageMimeType)
      ? [
          { type: 'image', mime_type: imageMimeType, data: imageBase64 },
          { type: 'text', text: textPrompt },
        ]
      : textPrompt;

  try {
    const { data, durationMs } = await runStructuredInteraction({
      systemInstruction:
        'You are the Analysis Agent inside ActionFlow AI, a senior operational diagnostics specialist. ' +
        'Your job is to dissect a reported real-world problem objectively: summarize the core issue, validate its category, ' +
        'assign an accurate priority (Critical, High, Medium, or Low) with clear reasoning, uncover plausible root causes, ' +
        'assess real-world impact, and define one immediate containment step. Keep responses crisp, practical, and free of filler.',
      input: inputBlocks,
      schema: analysisJsonSchema,
      validator: AnalysisOutputSchema,
      thinkingLevel: 'minimal',
    });

    res.json({ ok: true, agent: 'analysis', model: MODEL_NAME, durationMs, output: data });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ ok: false, error: formatted.message, code: formatted.code });
  }
});

// Stage 2: Planning Agent
app.post('/api/agents/plan', async (req, res) => {
  const schema = z.object({
    problem: BaseProblemSchema,
    analysis: AnalysisOutputSchema,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Missing valid problem or Analysis Agent output.' });
    return;
  }

  const { problem, analysis } = parsed.data;
  try {
    const { data, durationMs } = await runStructuredInteraction({
      systemInstruction:
        'You are the Planning Agent inside ActionFlow AI, a pragmatic solution architect and execution planner. ' +
        'Based strictly on the reported problem and the Analysis Agent findings, formulate 3 practical solution options ' +
        '(marking the best balanced option as recommended) and construct a crisp 4-to-6 step sequential action plan ' +
        'covering Immediate, Short-Term, Stabilization, and Prevention phases.',
      input: JSON.stringify({ problem, analysis }, null, 2),
      schema: planningJsonSchema,
      validator: PlanningOutputSchema,
      thinkingLevel: 'minimal',
    });

    res.json({ ok: true, agent: 'planning', model: MODEL_NAME, durationMs, output: data });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ ok: false, error: formatted.message, code: formatted.code });
  }
});

// Stage 3: Resource Allocation Agent
app.post('/api/agents/allocate', async (req, res) => {
  const schema = z.object({
    problem: BaseProblemSchema,
    analysis: AnalysisOutputSchema,
    planning: PlanningOutputSchema,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Missing valid prior agent outputs for Resource Allocation.' });
    return;
  }

  const { problem, analysis, planning } = parsed.data;
  try {
    const { data, durationMs } = await runStructuredInteraction({
      systemInstruction:
        'You are the Resource Allocation Agent inside ActionFlow AI, specializing in staffing, tooling, effort estimation, and sequencing. ' +
        'Review the Planning Agent action steps and assign realistic role ownership (up to 6 key roles), concrete tools/materials (up to 10 items), ' +
        'effort hours per step (at least 0.25 hrs), integer priorityOrder starting at 1, and directional budget guidance ' +
        '(qualitative or clearly framed as rough planning estimates—never claim live vendor quotes). ' +
        'Ensure taskResources maps directly to the actionSteps.',
      input: JSON.stringify({ problem, analysis, planning }, null, 2),
      schema: resourceJsonSchema,
      validator: ResourceOutputSchema,
      thinkingLevel: 'minimal',
    });

    res.json({ ok: true, agent: 'resources', model: MODEL_NAME, durationMs, output: data });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ ok: false, error: formatted.message, code: formatted.code });
  }
});

// Stage 4: Review Agent
app.post('/api/agents/review', async (req, res) => {
  const schema = z.object({
    problem: BaseProblemSchema,
    analysis: AnalysisOutputSchema,
    planning: PlanningOutputSchema,
    resources: ResourceOutputSchema,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Missing valid prior agent outputs for Review stage.' });
    return;
  }

  const { problem, analysis, planning, resources } = parsed.data;
  try {
    const { data, durationMs } = await runStructuredInteraction({
      systemInstruction:
        'You are the Review Agent inside ActionFlow AI, an independent quality assurance and risk auditor. ' +
        'Critically evaluate the Analysis, Planning, and Resource Allocation outputs for execution risks, blind spots, ' +
        'missing verification criteria, and sequencing hazards. Provide clear mitigations, measurable success metrics, ' +
        'a readiness verdict, and the finalized approvedActionPlan (4 to 6 refined executable tasks combining plan steps, ' +
        'suggested resources, effort labels, and realistic hour estimates).',
      input: JSON.stringify({ problem, analysis, planning, resources }, null, 2),
      schema: reviewJsonSchema,
      validator: ReviewOutputSchema,
      thinkingLevel: 'minimal',
    });

    res.json({ ok: true, agent: 'review', model: MODEL_NAME, durationMs, output: data });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ ok: false, error: formatted.message, code: formatted.code });
  }
});

// Return JSON 404 for unknown /api routes instead of falling through to SPA HTML
app.all('/api/*', (_req, res) => {
  res.status(404).json({ ok: false, error: 'API endpoint not found.', code: 'NOT_FOUND' });
});

// ---------- Vite Middleware / Static Production Serving ----------

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      app.use(express.static(distPath, { maxAge: '1h', index: false }));
      app.get('*', (_req, res) => {
        res.sendFile(indexPath);
      });
    } else {
      app.get('*', (_req, res) => {
        res.status(503).json({
          ok: false,
          error: 'Production frontend build not found. Run npm run build before starting.',
        });
      });
    }
  }

  // Global error handler — never leak stack traces in production responses
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled server error:', err?.message || err);
    if (res.headersSent) return;
    res.status(500).json({
      ok: false,
      error: 'An unexpected server error occurred. Please try again.',
      code: 'INTERNAL_ERROR',
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ActionFlow AI server listening on http://0.0.0.0:${PORT} (env: ${isProd ? 'production' : 'development'}, Gemini configured: ${Boolean(ai)})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ActionFlow AI server:', err);
  process.exit(1);
});
