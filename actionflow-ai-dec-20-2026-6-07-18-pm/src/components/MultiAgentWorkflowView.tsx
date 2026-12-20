import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  ListChecks,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Users,
  Workflow,
} from 'lucide-react';
import type {
  AgentStageKey,
  AgentStageStatus,
  PageId,
  ProblemRecord,
} from '../types/actionflow';
import { formatDuration, formatShortDate } from '../utils/export';
import { PriorityText, StatusText } from './PriorityLabel';

interface MultiAgentWorkflowViewProps {
  problems: ProblemRecord[];
  selectedProblemId: string | null;
  onSelectProblem: (problemId: string) => void;
  runningProblemId: string | null;
  activeStage: AgentStageKey | null;
  onRunFullWorkflow: (problemId: string) => void;
  onRetryStage: (problemId: string, stage: AgentStageKey) => void;
  onNavigate: (page: PageId) => void;
  workflowError: string | null;
}

const STAGE_DEFS: Array<{
  key: AgentStageKey;
  index: string;
  title: string;
  role: string;
  Icon: typeof AlertCircle;
}> = [
  {
    key: 'analysis',
    index: '01',
    title: 'Analysis Agent',
    role: 'Root causes, categorization, priority & impact scope',
    Icon: AlertCircle,
  },
  {
    key: 'planning',
    index: '02',
    title: 'Planning Agent',
    role: 'Solution options & sequential execution plan',
    Icon: Workflow,
  },
  {
    key: 'resources',
    index: '03',
    title: 'Resource Allocation Agent',
    role: 'Roles, materials, effort estimates & scheduling',
    Icon: Users,
  },
  {
    key: 'review',
    index: '04',
    title: 'Review Agent',
    role: 'Risk audit, blind spots, metrics & final sign-off',
    Icon: ShieldAlert,
  },
];

function StageStatusLabel({ status, durationMs }: { status: AgentStageStatus; durationMs?: number }) {
  if (status === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 whitespace-nowrap">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        Running with Gemini
      </span>
    );
  }
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap tabular-nums">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        {durationMs && durationMs > 0 ? `Completed · ${formatDuration(durationMs)}` : 'Completed'}
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Needs Retry
      </span>
    );
  }
  return <span className="text-xs text-slate-500 whitespace-nowrap">Pending</span>;
}

export default function MultiAgentWorkflowView({
  problems,
  selectedProblemId,
  onSelectProblem,
  runningProblemId,
  activeStage,
  onRunFullWorkflow,
  onRetryStage,
  onNavigate,
  workflowError,
}: MultiAgentWorkflowViewProps) {
  const [focusedStage, setFocusedStage] = useState<AgentStageKey | 'all'>('all');

  const selected = problems.find((p) => p.id === selectedProblemId) || problems[0] || null;
  const isRunningThis = selected ? runningProblemId === selected.id : false;

  if (problems.length === 0 || !selected) {
    return (
      <div className="animate-fade-in rounded-xl border border-slate-800/80 bg-[#0F1629] p-10 text-center">
        <Workflow className="mx-auto h-10 w-10 text-slate-500" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-semibold text-slate-100">No problems to analyze yet</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          Submit a problem to run all four Gemini specialist agents (Analysis, Planning, Resource
          Allocation, and Review) and inspect every stage's reasoning.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          Report Problem
        </button>
      </div>
    );
  }

  const wf = selected.workflow;
  const getStageMeta = (key: AgentStageKey) => {
    if (isRunningThis && activeStage === key) {
      return { status: 'running' as AgentStageStatus };
    }
    return wf?.stages[key] || { status: 'idle' as AgentStageStatus };
  };

  const completedCount = STAGE_DEFS.filter((s) => getStageMeta(s.key).status === 'completed').length;
  const hasAnyError = STAGE_DEFS.some((s) => getStageMeta(s.key).status === 'error');
  const progressPct = Math.round((completedCount / STAGE_DEFS.length) * 100);

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header + Problem Picker */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Multi-agent orchestration</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
            AI Analysis & Workflow
          </h1>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label htmlFor="workflow-problem-select" className="sr-only">
            Select problem
          </label>
          <select
            id="workflow-problem-select"
            value={selected.id}
            onChange={(e) => onSelectProblem(e.target.value)}
            className="w-full sm:w-72 rounded-lg border border-slate-700/90 bg-[#0F1629] px-3.5 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
          >
            {problems.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title.length > 48 ? `${p.title.slice(0, 48)}…` : p.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={runningProblemId !== null}
            onClick={() => onRunFullWorkflow(selected.id)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            {isRunningThis ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing…</span>
              </>
            ) : completedCount > 0 ? (
              <>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Re-run AI Agents</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Run 4-Agent Workflow</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Selected Problem Context Bar */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span className="font-mono text-slate-500">{selected.id}</span>
              <span aria-hidden="true">·</span>
              <span>{selected.category}</span>
              {selected.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{selected.location}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatShortDate(selected.createdAt)}</span>
              {selected.isExample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300/90">
                    Example template — click Re-run AI Agents for live Gemini output
                  </span>
                </>
              )}
            </div>
            <h2 className="mt-2 text-lg font-semibold text-slate-100">{selected.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{selected.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <PriorityText priority={selected.priority} />
              <StatusText status={selected.status} />
              {wf?.modelUsed && (
                <span className="text-xs text-slate-400">
                  Source: <span className="font-mono text-slate-300">{wf.modelUsed}</span>
                </span>
              )}
            </div>
          </div>

          {selected.image && (
            <div className="h-24 w-36 shrink-0 overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
              <img
                src={selected.image.dataUrl}
                alt={selected.image.fileName}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Stage Progress Strip */}
        <div className="mt-5 border-t border-slate-800/80 pt-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="tabular-nums">
              Workflow progress: {completedCount} of 4 specialist stages completed ({progressPct}%)
            </span>
            {completedCount === 4 && (
              <button
                type="button"
                onClick={() => onNavigate('actions')}
                className="inline-flex items-center gap-1.5 font-medium text-indigo-400 hover:text-indigo-300"
              >
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                Open Action Plan
              </button>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                hasAnyError ? 'bg-rose-500' : completedCount === 4 ? 'bg-emerald-500' : 'bg-indigo-500'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Error Alert */}
      {workflowError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200 flex items-start gap-3"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-medium text-rose-100">AI stage execution interrupted</p>
            <p className="mt-1 text-xs leading-relaxed text-rose-200/90">{workflowError}</p>
          </div>
        </div>
      )}

      {/* Stage Filter Controls */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#0D1424] p-1 border border-slate-800/80 w-fit">
        <button
          type="button"
          onClick={() => setFocusedStage('all')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            focusedStage === 'all'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          All Stages
        </button>
        {STAGE_DEFS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setFocusedStage(s.key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              focusedStage === s.key
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {s.index}. {s.title.replace(' Agent', '')}
          </button>
        ))}
      </div>

      {/* 4 Distinct Specialist Stage Cards */}
      <div className="space-y-5">
        {STAGE_DEFS.filter((s) => focusedStage === 'all' || focusedStage === s.key).map((stage) => {
          const meta = getStageMeta(stage.key);
          const StageIcon = stage.Icon;

          return (
            <section
              key={stage.key}
              className={`rounded-xl border bg-[#0F1629] overflow-hidden transition-colors ${
                meta.status === 'running'
                  ? 'border-indigo-500/60'
                  : meta.status === 'error'
                  ? 'border-rose-500/50'
                  : 'border-slate-800/80'
              }`}
            >
              <header className="flex flex-col gap-3 border-b border-slate-800/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#141E36] text-indigo-300 border border-slate-700/70">
                    <StageIcon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      {stage.index}. {stage.title}
                    </h3>
                    <p className="text-xs text-slate-400">{stage.role}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StageStatusLabel status={meta.status} durationMs={meta.durationMs} />
                  {meta.status === 'error' && runningProblemId === null && (
                    <button
                      type="button"
                      onClick={() => onRetryStage(selected.id, stage.key)}
                      className="rounded-md border border-rose-500/40 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/10 whitespace-nowrap"
                    >
                      Retry Stage
                    </button>
                  )}
                </div>
              </header>

              <div className="p-5">
                {meta.status === 'running' && (
                  <div className="space-y-3 py-2" aria-busy="true">
                    <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-800" />
                    <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-800" />
                    <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-800" />
                  </div>
                )}

                {meta.status === 'error' && (
                  <p className="text-xs text-rose-300 leading-relaxed">
                    {meta.error || 'This stage did not finish cleanly. Click Retry Stage to run it again.'}
                  </p>
                )}

                {meta.status === 'idle' && (
                  <p className="text-xs text-slate-500">
                    Waiting to run. Click <span className="text-slate-300 font-medium">Run 4-Agent Workflow</span> above to execute live Gemini reasoning for this stage.
                  </p>
                )}

                {/* Stage 1 Output */}
                {stage.key === 'analysis' && wf?.analysis && meta.status !== 'running' && (
                  <div className="space-y-5 text-sm">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400">Executive Summary</h4>
                      <p className="mt-1.5 leading-relaxed text-slate-200">{wf.analysis.refinedSummary}</p>
                    </div>
                    <div className="grid grid-cols-1 gap-5 border-t border-slate-800/70 pt-4 md:grid-cols-3">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Assigned Priority</h4>
                        <div className="mt-1.5">
                          <PriorityText priority={wf.analysis.priority} />
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                          {wf.analysis.urgencyReasoning}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Detected Category</h4>
                        <p className="mt-1.5 text-sm font-medium text-slate-100">
                          {wf.analysis.detectedCategory}
                        </p>
                        <h4 className="mt-3 text-xs font-semibold text-slate-400">Timeframe</h4>
                        <p className="mt-1 text-xs text-slate-300">{wf.analysis.impactAssessment.timeframe}</p>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Impact Scope</h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                          {wf.analysis.impactAssessment.scope}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Stakeholders: {wf.analysis.impactAssessment.affectedStakeholders.join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-5 border-t border-slate-800/70 pt-4 md:grid-cols-2">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Possible Root Causes</h4>
                        <ul className="mt-2 space-y-1.5 list-disc pl-4 text-xs leading-relaxed text-slate-200">
                          {wf.analysis.rootCauses.map((cause, idx) => (
                            <li key={idx}>{cause}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Immediate Containment</h4>
                        <p className="mt-2 text-xs leading-relaxed text-slate-200">
                          {wf.analysis.immediateContainment}
                        </p>
                        <p className="mt-3 text-xs text-slate-500">{wf.analysis.confidenceNote}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Stage 2 Output */}
                {stage.key === 'planning' && wf?.planning && meta.status !== 'running' && (
                  <div className="space-y-5 text-sm">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-400">Strategic Approach</h4>
                      <p className="mt-1.5 leading-relaxed text-slate-200">
                        {wf.planning.strategicApproach}
                      </p>
                    </div>

                    <div className="border-t border-slate-800/70 pt-4">
                      <h4 className="text-xs font-semibold text-slate-400">Practical Solutions</h4>
                      <div className="mt-3 divide-y divide-slate-800/70">
                        {wf.planning.practicalSolutions.map((sol, idx) => (
                          <div key={idx} className="py-3 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-slate-100">{sol.title}</span>
                              {sol.recommended && (
                                <span className="text-xs font-medium text-emerald-400">
                                  · Recommended
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                              {sol.description}
                            </p>
                            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                              <p className="text-slate-300">
                                <span className="text-emerald-400 font-medium">Pros:</span>{' '}
                                {sol.pros.join('; ')}
                              </p>
                              <p className="text-slate-300">
                                <span className="text-amber-400 font-medium">Trade-offs:</span>{' '}
                                {sol.cons.join('; ')}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-slate-800/70 pt-4 overflow-x-auto">
                      <h4 className="text-xs font-semibold text-slate-400 mb-3">Draft Action Sequence</h4>
                      <table className="w-full min-w-[600px] text-left text-xs">
                        <thead className="border-b border-slate-800 text-slate-400">
                          <tr>
                            <th className="py-2 pr-4 font-medium">Phase</th>
                            <th className="py-2 pr-4 font-medium">Action Step</th>
                            <th className="py-2 pr-4 font-medium">Suggested Owner</th>
                            <th className="py-2 font-medium text-right">Effort</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {wf.planning.actionSteps.map((step, idx) => (
                            <tr key={idx}>
                              <td className="py-2.5 pr-4 text-indigo-300 whitespace-nowrap">{step.phase}</td>
                              <td className="py-2.5 pr-4">
                                <p className="font-medium text-slate-100">{step.title}</p>
                                <p className="mt-0.5 text-slate-400">{step.description}</p>
                              </td>
                              <td className="py-2.5 pr-4 text-slate-300 whitespace-nowrap">{step.suggestedOwner}</td>
                              <td className="py-2.5 text-right font-mono text-slate-300 whitespace-nowrap tabular-nums">
                                {step.estimatedEffort}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Stage 3 Output */}
                {stage.key === 'resources' && wf?.resources && meta.status !== 'running' && (
                  <div className="space-y-5 text-sm">
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                      <div className="md:col-span-2">
                        <h4 className="text-xs font-semibold text-slate-400">Resource Summary</h4>
                        <p className="mt-1.5 leading-relaxed text-slate-200">
                          {wf.resources.resourceSummary}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Total Effort Estimate</h4>
                        <p className="mt-1.5 font-mono text-base font-semibold text-indigo-300 tabular-nums">
                          {wf.resources.estimatedTotalEffort}
                        </p>
                        <p className="mt-2 text-xs text-slate-400">{wf.resources.budgetGuidance}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 border-t border-slate-800/70 pt-4 md:grid-cols-2">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Role Assignments</h4>
                        <ul className="mt-2 divide-y divide-slate-800/60 text-xs">
                          {wf.resources.roleAssignments.map((r, idx) => (
                            <li key={idx} className="flex items-start justify-between gap-4 py-2">
                              <div>
                                <p className="font-medium text-slate-100">{r.role}</p>
                                <p className="text-slate-400">{r.responsibility}</p>
                              </div>
                              <span className="font-mono text-slate-300 whitespace-nowrap tabular-nums">
                                {r.allocation}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Tools & Materials</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-200">
                          {wf.resources.toolsAndMaterials.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                        <p className="mt-3 text-xs text-slate-400">
                          <span className="font-medium text-slate-300">Scheduling:</span>{' '}
                          {wf.resources.schedulingNotes}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Stage 4 Output */}
                {stage.key === 'review' && wf?.review && meta.status !== 'running' && (
                  <div className="space-y-5 text-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="max-w-2xl">
                        <h4 className="text-xs font-semibold text-slate-400">Quality & Risk Audit</h4>
                        <p className="mt-1.5 leading-relaxed text-slate-200">
                          {wf.review.qualitySummary}
                        </p>
                      </div>
                      <div className="shrink-0 sm:text-right">
                        <h4 className="text-xs font-semibold text-slate-400">Readiness Verdict</h4>
                        <p
                          className={`mt-1 inline-flex items-center gap-1.5 text-sm font-semibold ${
                            wf.review.readinessVerdict === 'Ready to Execute'
                              ? 'text-emerald-400'
                              : wf.review.readinessVerdict === 'Ready with Precautions'
                              ? 'text-amber-300'
                              : 'text-rose-400'
                          }`}
                        >
                          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                          {wf.review.readinessVerdict}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-slate-800/70 pt-4 overflow-x-auto">
                      <h4 className="text-xs font-semibold text-slate-400 mb-3">Potential Risks & Mitigations</h4>
                      <table className="w-full min-w-[540px] text-left text-xs">
                        <thead className="border-b border-slate-800 text-slate-400">
                          <tr>
                            <th className="py-2 pr-4 font-medium">Risk</th>
                            <th className="py-2 pr-4 font-medium">Likelihood</th>
                            <th className="py-2 font-medium">Mitigation</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {wf.review.potentialRisks.map((r, idx) => (
                            <tr key={idx}>
                              <td className="py-2.5 pr-4 font-medium text-slate-100">{r.risk}</td>
                              <td
                                className={`py-2.5 pr-4 font-medium whitespace-nowrap ${
                                  r.likelihood === 'High'
                                    ? 'text-rose-400'
                                    : r.likelihood === 'Medium'
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                                }`}
                              >
                                {r.likelihood}
                              </td>
                              <td className="py-2.5 text-slate-300">{r.mitigation}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid grid-cols-1 gap-5 border-t border-slate-800/70 pt-4 md:grid-cols-2">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Success Metrics</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-200">
                          {wf.review.successMetrics.map((m, idx) => (
                            <li key={idx}>{m}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-400">Blind Spots & Recommendations</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-200">
                          {wf.review.blindSpots.map((b, idx) => (
                            <li key={`b-${idx}`}>{b}</li>
                          ))}
                          {wf.review.finalRecommendations.map((rec, idx) => (
                            <li key={`r-${idx}`}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
