/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  FilePlus2,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Settings,
  Workflow,
  X,
} from 'lucide-react';
import ActionPlanView from './components/ActionPlanView';
import AnalyticsView from './components/AnalyticsView';
import DashboardView from './components/DashboardView';
import MultiAgentWorkflowView from './components/MultiAgentWorkflowView';
import ProblemManagementView from './components/ProblemManagementView';
import ReportsView from './components/ReportsView';
import ReportProblemView from './components/ReportProblemView';
import SettingsView from './components/SettingsView';
import WelcomeScreen from './components/WelcomeScreen';
import type {
  ActionTask,
  ActivityEvent,
  AgentStageKey,
  AppPreferences,
  MultiAgentWorkflowRecord,
  PageId,
  ProblemRecord,
  ProblemStatus,
  UserSession,
} from './types/actionflow';
import {
  runAnalysisAgent,
  runPlanningAgent,
  runResourceAgent,
  runReviewAgent,
} from './utils/api';
import { createExampleWorkspaceData } from './utils/sampleData';
import {
  clearAllWorkspaceData,
  generateId,
  loadActivity,
  loadPreferences,
  loadProblems,
  loadSession,
  loadTasks,
  saveActivity,
  savePreferences,
  saveProblems,
  saveSession,
  saveTasks,
} from './utils/storage';

const NAV_ITEMS: Array<{ id: PageId; label: string; Icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'report', label: 'Report Problem', Icon: FilePlus2 },
  { id: 'workflow', label: 'AI Workflow', Icon: Workflow },
  { id: 'problems', label: 'Problems', Icon: FolderKanban },
  { id: 'actions', label: 'Action Plan', Icon: ListChecks },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { id: 'reports', label: 'Reports', Icon: FileText },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  report: 'Report Problem',
  workflow: 'AI Workflow',
  problems: 'Problem Management',
  actions: 'Action Plan',
  analytics: 'Analytics',
  reports: 'Reports',
  settings: 'Settings',
};

function createEmptyWorkflow(): MultiAgentWorkflowRecord {
  return {
    stages: {
      analysis: { status: 'idle' },
      planning: { status: 'idle' },
      resources: { status: 'idle' },
      review: { status: 'idle' },
    },
  };
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => loadSession());
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [problems, setProblems] = useState<ProblemRecord[]>(() => loadProblems());
  const [tasks, setTasks] = useState<ActionTask[]>(() => loadTasks());
  const [activity, setActivity] = useState<ActivityEvent[]>(() => loadActivity());

  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(
    () => loadProblems()[0]?.id || null
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [runningProblemId, setRunningProblemId] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<AgentStageKey | null>(null);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);

  // Keep fresh ref for async sequential agent calls
  const problemsRef = useRef(problems);
  problemsRef.current = problems;

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  // Persist records to LocalStorage
  useEffect(() => {
    const ok = saveProblems(problems);
    if (!ok) {
      showToast('Browser storage limit reached. Try removing large image attachments.', 'error');
    }
  }, [problems, showToast]);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveActivity(activity);
  }, [activity]);

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  const logActivity = useCallback(
    (type: ActivityEvent['type'], message: string, problemId?: string) => {
      const event: ActivityEvent = {
        id: generateId('act'),
        type,
        message,
        problemId,
        timestamp: new Date().toISOString(),
      };
      setActivity((prev) => [event, ...prev].slice(0, 100));
    },
    []
  );

  const updateProblemRecord = useCallback(
    (problemId: string, updater: (record: ProblemRecord) => ProblemRecord) => {
      setProblems((prev) => prev.map((p) => (p.id === problemId ? updater(p) : p)));
    },
    []
  );

  const applyApprovedActionPlan = useCallback(
    (problemId: string, approved: NonNullable<MultiAgentWorkflowRecord['review']>['approvedActionPlan']) => {
      const now = new Date().toISOString();
      const generated: ActionTask[] = approved.map((item) => ({
        id: generateId('task'),
        problemId,
        title: item.title,
        description: item.description,
        phase: item.phase,
        suggestedResources: item.suggestedResources,
        estimatedEffort: item.estimatedEffort,
        estimatedHours: item.estimatedHours,
        completed: false,
        createdAt: now,
        source: 'ai',
      }));
      // Preserve custom manual tasks while replacing previous AI-generated tasks for this problem
      setTasks((prev) => [
        ...generated,
        ...prev.filter((t) => !(t.problemId === problemId && t.source === 'ai')),
      ]);
    },
    []
  );

  // Execute the 4-stage Gemini workflow sequentially starting at a given stage
  const executeWorkflowFromStage = useCallback(
    async (problem: ProblemRecord, startStage: AgentStageKey = 'analysis') => {
      const stageOrder: AgentStageKey[] = ['analysis', 'planning', 'resources', 'review'];
      const startIndex = stageOrder.indexOf(startStage);

      setRunningProblemId(problem.id);
      setWorkflowError(null);

      let workingWorkflow: MultiAgentWorkflowRecord = problem.workflow
        ? {
            ...problem.workflow,
            stages: { ...problem.workflow.stages },
          }
        : createEmptyWorkflow();

      // Clear downstream stages when restarting from an earlier stage
      if (startStage === 'analysis') {
        workingWorkflow = createEmptyWorkflow();
      } else {
        for (let i = startIndex; i < stageOrder.length; i++) {
          workingWorkflow.stages[stageOrder[i]] = { status: 'idle' };
        }
      }

      updateProblemRecord(problem.id, (p) => ({
        ...p,
        isExample: false,
        workflow: { ...workingWorkflow },
        updatedAt: new Date().toISOString(),
      }));

      try {
        // Stage 1: Analysis Agent
        if (startIndex <= 0 || !workingWorkflow.analysis) {
          setActiveStage('analysis');
          workingWorkflow.stages.analysis = { status: 'running' };
          updateProblemRecord(problem.id, (p) => ({
            ...p,
            workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
          }));

          const res = await runAnalysisAgent(problem);
          workingWorkflow.analysis = res.output;
          workingWorkflow.modelUsed = res.model;
          workingWorkflow.stages.analysis = {
            status: 'completed',
            durationMs: res.durationMs,
            completedAt: new Date().toISOString(),
          };
          updateProblemRecord(problem.id, (p) => ({
            ...p,
            priority: res.output.priority,
            isExample: false,
            updatedAt: new Date().toISOString(),
            workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
          }));
          await new Promise((resolve) => setTimeout(resolve, 600));
        }

        // Stage 2: Planning Agent
        if (startIndex <= 1 || !workingWorkflow.planning) {
          if (!workingWorkflow.analysis) {
            throw new Error('Analysis Agent output is required before Planning.');
          }
          setActiveStage('planning');
          workingWorkflow.stages.planning = { status: 'running' };
          updateProblemRecord(problem.id, (p) => ({
            ...p,
            workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
          }));

          const res = await runPlanningAgent(problem, workingWorkflow.analysis);
          workingWorkflow.planning = res.output;
          workingWorkflow.modelUsed = res.model;
          workingWorkflow.stages.planning = {
            status: 'completed',
            durationMs: res.durationMs,
            completedAt: new Date().toISOString(),
          };
          updateProblemRecord(problem.id, (p) => ({
            ...p,
            updatedAt: new Date().toISOString(),
            workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
          }));
          await new Promise((resolve) => setTimeout(resolve, 600));
        }

        // Stage 3: Resource Allocation Agent
        if (startIndex <= 2 || !workingWorkflow.resources) {
          if (!workingWorkflow.analysis || !workingWorkflow.planning) {
            throw new Error('Analysis and Planning outputs are required before Resource Allocation.');
          }
          setActiveStage('resources');
          workingWorkflow.stages.resources = { status: 'running' };
          updateProblemRecord(problem.id, (p) => ({
            ...p,
            workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
          }));

          const res = await runResourceAgent(
            problem,
            workingWorkflow.analysis,
            workingWorkflow.planning
          );
          workingWorkflow.resources = res.output;
          workingWorkflow.modelUsed = res.model;
          workingWorkflow.stages.resources = {
            status: 'completed',
            durationMs: res.durationMs,
            completedAt: new Date().toISOString(),
          };
          updateProblemRecord(problem.id, (p) => ({
            ...p,
            updatedAt: new Date().toISOString(),
            workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
          }));
          await new Promise((resolve) => setTimeout(resolve, 600));
        }

        // Stage 4: Review Agent
        if (startIndex <= 3 || !workingWorkflow.review) {
          if (!workingWorkflow.analysis || !workingWorkflow.planning || !workingWorkflow.resources) {
            throw new Error('Prior stage outputs are required before Review.');
          }
          setActiveStage('review');
          workingWorkflow.stages.review = { status: 'running' };
          updateProblemRecord(problem.id, (p) => ({
            ...p,
            workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
          }));

          const res = await runReviewAgent(
            problem,
            workingWorkflow.analysis,
            workingWorkflow.planning,
            workingWorkflow.resources
          );
          workingWorkflow.review = res.output;
          workingWorkflow.modelUsed = res.model;
          const completedAt = new Date().toISOString();
          workingWorkflow.completedAt = completedAt;
          workingWorkflow.stages.review = {
            status: 'completed',
            durationMs: res.durationMs,
            completedAt,
          };

          updateProblemRecord(problem.id, (p) => ({
            ...p,
            updatedAt: completedAt,
            workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
          }));

          applyApprovedActionPlan(problem.id, res.output.approvedActionPlan);
        }

        logActivity(
          'analysis_completed',
          `Completed 4-agent Gemini workflow for "${problem.title}"`,
          problem.id
        );
        showToast('All 4 AI specialist stages completed and action plan created.');
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unexpected error during AI workflow execution.';
        setWorkflowError(message);

        const failedStage: AgentStageKey =
          (Object.keys(workingWorkflow.stages) as AgentStageKey[]).find(
            (key) => workingWorkflow.stages[key].status === 'running'
          ) || startStage;

        workingWorkflow.stages[failedStage] = {
          status: 'error',
          error: message,
        };
        updateProblemRecord(problem.id, (p) => ({
          ...p,
          updatedAt: new Date().toISOString(),
          workflow: { ...workingWorkflow, stages: { ...workingWorkflow.stages } },
        }));
        showToast(message, 'error');
      } finally {
        setRunningProblemId(null);
        setActiveStage(null);
      }
    },
    [applyApprovedActionPlan, logActivity, showToast, updateProblemRecord]
  );

  const handleSignIn = (nextSession: UserSession) => {
    saveSession(nextSession);
    setSession(nextSession);
    setCurrentPage('dashboard');
  };

  const handleSignOut = () => {
    saveSession(null);
    setSession(null);
  };

  const handleCreateProblem = (record: ProblemRecord, runAgentsNow: boolean) => {
    setProblems((prev) => [record, ...prev]);
    setSelectedProblemId(record.id);
    logActivity('problem_created', `Reported problem "${record.title}"`, record.id);

    if (runAgentsNow) {
      if (preferences.autoOpenAnalysisAfterSubmit) {
        setCurrentPage('workflow');
      }
      void executeWorkflowFromStage(record, 'analysis');
    } else {
      showToast('Problem saved to local storage.');
      setCurrentPage('problems');
    }
  };

  const handleRunFullWorkflow = (problemId: string) => {
    const target = problemsRef.current.find((p) => p.id === problemId);
    if (!target || runningProblemId !== null) return;
    void executeWorkflowFromStage(target, 'analysis');
  };

  const handleRetryStage = (problemId: string, stage: AgentStageKey) => {
    const target = problemsRef.current.find((p) => p.id === problemId);
    if (!target || runningProblemId !== null) return;
    void executeWorkflowFromStage(target, stage);
  };

  const handleUpdateStatus = (problemId: string, status: ProblemStatus) => {
    const target = problems.find((p) => p.id === problemId);
    if (!target) return;
    const now = new Date().toISOString();
    updateProblemRecord(problemId, (p) => ({
      ...p,
      status,
      updatedAt: now,
      resolvedAt: status === 'Resolved' ? p.resolvedAt || now : undefined,
    }));
    logActivity('status_updated', `Updated "${target.title}" status to ${status}`, problemId);
    showToast(`Status updated to ${status}.`);
  };

  const handleDeleteProblem = (problemId: string) => {
    const target = problems.find((p) => p.id === problemId);
    setProblems((prev) => {
      const next = prev.filter((p) => p.id !== problemId);
      if (selectedProblemId === problemId) {
        setSelectedProblemId(next[0]?.id || null);
      }
      return next;
    });
    setTasks((prev) => prev.filter((t) => t.problemId !== problemId));
    if (target) {
      logActivity('problem_deleted', `Deleted problem "${target.title}"`);
    }
    showToast('Problem record deleted.');
  };

  const handleToggleTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.completed;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : undefined,
            }
          : t
      )
    );
    logActivity(
      nextCompleted ? 'task_completed' : 'task_reopened',
      `${nextCompleted ? 'Completed' : 'Reopened'} task "${target.title}"`,
      target.problemId
    );
  };

  const handleAddTask = (task: ActionTask) => {
    setTasks((prev) => [task, ...prev]);
    showToast('Custom action task added.');
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    showToast('Action task removed.');
  };

  const handleLoadExamples = () => {
    const sample = createExampleWorkspaceData();
    setProblems((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const fresh = sample.problems.filter((p) => !existingIds.has(p.id));
      return [...fresh, ...prev];
    });
    setTasks((prev) => {
      const existingIds = new Set(prev.map((t) => t.id));
      const fresh = sample.tasks.filter((t) => !existingIds.has(t.id));
      return [...fresh, ...prev];
    });
    setActivity((prev) => {
      const existingIds = new Set(prev.map((a) => a.id));
      const fresh = sample.activity.filter((a) => !existingIds.has(a.id));
      return [...fresh, ...prev].slice(0, 100);
    });
    setSelectedProblemId(sample.problems[0].id);
    showToast('Loaded optional example cases for exploration.');
  };

  const handleResetAllData = () => {
    clearAllWorkspaceData();
    setProblems([]);
    setTasks([]);
    setActivity([]);
    setSelectedProblemId(null);
    setWorkflowError(null);
    showToast('All local workspace data has been reset.');
  };

  const handleSelectProblemAndNavigate = (
    problemId: string,
    targetPage: 'workflow' | 'problems'
  ) => {
    setSelectedProblemId(problemId);
    setWorkflowError(null);
    setCurrentPage(targetPage);
  };

  const navigate = (page: PageId) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
  };

  if (!session) {
    return (
      <WelcomeScreen
        onSignIn={handleSignIn}
        existingProblemsCount={problems.length}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#090E1A] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#0D1424]">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-800/80 px-5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Workflow className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-slate-50 whitespace-nowrap">
            ActionFlow AI
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = currentPage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600/15 text-indigo-200 border border-indigo-500/25'
                    : 'text-slate-400 border border-transparent hover:bg-slate-800/50 hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-indigo-400' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-200">{session.name}</p>
              <p className="truncate text-[11px] text-slate-500">{session.role}</p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 shrink-0"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#04070F]/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-slate-800 bg-[#0D1424]">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Workflow className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="font-display text-base font-bold text-slate-50">ActionFlow AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const active = currentPage === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigate(id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-indigo-600/15 text-indigo-200 border border-indigo-500/25'
                        : 'text-slate-400 border border-transparent hover:bg-slate-800/50 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-slate-800 p-4 flex items-center justify-between">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-200">{session.name}</p>
                <p className="truncate text-[11px] text-slate-500">{session.role}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#090E1A]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="hidden sm:inline text-slate-500 truncate max-w-[180px]">
                {preferences.organizationName}
              </span>
              <span className="hidden sm:inline text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-100 truncate">
                {PAGE_TITLES[currentPage]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {currentPage !== 'report' && (
              <button
                type="button"
                onClick={() => navigate('report')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Report Problem</span>
              </button>
            )}
          </div>
        </header>

        {/* Active Page Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1360px] w-full mx-auto">
          {currentPage === 'dashboard' && (
            <DashboardView
              problems={problems}
              tasks={tasks}
              activity={activity}
              userName={session.name}
              onNavigate={navigate}
              onSelectProblem={handleSelectProblemAndNavigate}
              onLoadExamples={handleLoadExamples}
            />
          )}

          {currentPage === 'report' && (
            <ReportProblemView
              defaultCategory={preferences.defaultCategory}
              onCreateProblem={handleCreateProblem}
            />
          )}

          {currentPage === 'workflow' && (
            <MultiAgentWorkflowView
              problems={problems}
              selectedProblemId={selectedProblemId}
              onSelectProblem={(id) => {
                setSelectedProblemId(id);
                setWorkflowError(null);
              }}
              runningProblemId={runningProblemId}
              activeStage={activeStage}
              onRunFullWorkflow={handleRunFullWorkflow}
              onRetryStage={handleRetryStage}
              onNavigate={navigate}
              workflowError={workflowError}
            />
          )}

          {currentPage === 'problems' && (
            <ProblemManagementView
              problems={problems}
              compactTables={preferences.compactTables}
              onUpdateStatus={handleUpdateStatus}
              onDeleteProblem={handleDeleteProblem}
              onViewAnalysis={(id) => handleSelectProblemAndNavigate(id, 'workflow')}
              onNavigateReport={() => navigate('report')}
            />
          )}

          {currentPage === 'actions' && (
            <ActionPlanView
              problems={problems}
              tasks={tasks}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onViewProblemWorkflow={(id) => handleSelectProblemAndNavigate(id, 'workflow')}
            />
          )}

          {currentPage === 'analytics' && (
            <AnalyticsView
              problems={problems}
              tasks={tasks}
              onNavigate={navigate}
              onLoadExamples={handleLoadExamples}
            />
          )}

          {currentPage === 'reports' && (
            <ReportsView
              problems={problems}
              tasks={tasks}
              organizationName={preferences.organizationName}
            />
          )}

          {currentPage === 'settings' && (
            <SettingsView
              preferences={preferences}
              session={session}
              problemsCount={problems.length}
              tasksCount={tasks.length}
              onUpdatePreferences={setPreferences}
              onLoadExamples={handleLoadExamples}
              onResetAllData={handleResetAllData}
              onSignOut={handleSignOut}
            />
          )}
        </main>
      </div>

      {/* Transient Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-xs font-medium shadow-xl animate-fade-in max-w-sm ${
            toast.tone === 'error'
              ? 'border-rose-500/40 bg-[#1B1220] text-rose-200'
              : 'border-slate-700 bg-[#10192E] text-slate-100'
          }`}
        >
          {toast.tone === 'info' && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 text-slate-400 hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
